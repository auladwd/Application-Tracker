"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/models/User";
import { PasswordResetToken, VerificationToken } from "@/models/Token";
import { Application } from "@/models/Application";
import { Activity } from "@/models/Activity";
import { FollowUp } from "@/models/FollowUp";
import { Interview } from "@/models/Interview";
import { Contact } from "@/models/Contact";
import { DocumentItem } from "@/models/Document";
import { EmailTemplate } from "@/models/EmailTemplate";
import { InterviewQuestion } from "@/models/InterviewQuestion";
import { Notification } from "@/models/Notification";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation/auth";
import { generateSecureToken, hashToken } from "@/lib/security/tokens";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { sendEmail } from "@/lib/email/resend";
import { requireUser } from "@/lib/auth-helpers";
import { signOut } from "@/auth";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export async function registerAction(input: unknown) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid input",
    };
  }

  const { name, email, password } = parsed.data;
  const rate = await checkRateLimit(`register:${email}`, 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return {
      ok: false,
      error: "Too many registration attempts. Please try again later.",
    };
  }

  await connectDB();
  const existing = await User.findOne({ email });
  if (existing) {
    // Generic message to prevent account enumeration, or prompt to sign in
    return {
      ok: false,
      error: "Unable to create account with this email. Try signing in or resetting your password.",
    };
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    passwordHash,
    provider: "credentials",
  });

  const rawToken = generateSecureToken();
  await VerificationToken.create({
    userId: user._id,
    email,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const verifyUrl = `${APP_URL}/verify-email?token=${rawToken}`;
  await sendEmail({
    to: email,
    subject: "Verify your ApplyFlow email",
    html: `<p>Hi ${name},</p><p>Welcome to ApplyFlow! Please verify your email address by clicking the link below:</p><p><a href="${verifyUrl}">Verify Email</a></p><p>This link expires in 24 hours.</p>`,
    text: `Verify your ApplyFlow email: ${verifyUrl}`,
  });

  return { ok: true };
}

export async function verifyEmailAction(token: string) {
  if (!token) return { ok: false, error: "Invalid verification token." };

  await connectDB();
  const tokenHash = hashToken(token);
  const record = await VerificationToken.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    return { ok: false, error: "Verification link is invalid or has expired." };
  }

  await User.updateOne(
    { _id: record.userId },
    { $set: { emailVerified: new Date() } }
  );
  record.usedAt = new Date();
  await record.save();

  return { ok: true };
}

export async function forgotPasswordAction(input: unknown) {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const { email } = parsed.data;
  const rate = await checkRateLimit(`forgot:${email}`, 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return { ok: true }; // Do not leak rate limit or account existence
  }

  await connectDB();
  const user = await User.findOne({ email });
  if (user && user.provider === "credentials") {
    const rawToken = generateSecureToken();
    await PasswordResetToken.create({
      userId: user._id,
      email,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
    });

    const resetUrl = `${APP_URL}/reset-password?token=${rawToken}`;
    await sendEmail({
      to: email,
      subject: "Reset your ApplyFlow password",
      html: `<p>Hi ${user.name},</p><p>You requested a password reset. Click below to set a new password:</p><p><a href="${resetUrl}">Reset Password</a></p><p>This link expires in 1 hour.</p>`,
      text: `Reset your ApplyFlow password: ${resetUrl}`,
    });
  }

  return { ok: true };
}

export async function resetPasswordAction(input: unknown) {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid input",
    };
  }

  await connectDB();
  const tokenHash = hashToken(parsed.data.token);
  const record = await PasswordResetToken.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    return { ok: false, error: "Reset link is invalid or has expired." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await User.updateOne(
    { _id: record.userId },
    { $set: { passwordHash }, $inc: { tokenVersion: 1 } }
  );

  record.usedAt = new Date();
  await record.save();

  return { ok: true };
}

export async function changePasswordAction(input: unknown) {
  const user = await requireUser();
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid input",
    };
  }

  await connectDB();
  const dbUser = await User.findById(user._id).select("+passwordHash");
  if (!dbUser || !dbUser.passwordHash) {
    return {
      ok: false,
      error: "Password change is only available for email/password accounts.",
    };
  }

  const valid = await bcrypt.compare(
    parsed.data.currentPassword,
    dbUser.passwordHash
  );
  if (!valid) {
    return { ok: false, error: "Current password is incorrect." };
  }

  dbUser.passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  dbUser.tokenVersion += 1;
  await dbUser.save();

  revalidatePath("/settings");
  return { ok: true };
}

export async function deleteAccountAction(password: string) {
  const user = await requireUser();
  await connectDB();

  const dbUser = await User.findById(user._id).select("+passwordHash");
  if (!dbUser) {
    return { ok: false, error: "Account not found." };
  }

  if (dbUser.provider === "credentials") {
    if (!password || !dbUser.passwordHash) {
      return { ok: false, error: "Password confirmation is required." };
    }
    const valid = await bcrypt.compare(password, dbUser.passwordHash);
    if (!valid) {
      return { ok: false, error: "Incorrect password." };
    }
  }

  const userId = dbUser._id;
  await Promise.all([
    Application.deleteMany({ userId }),
    Activity.deleteMany({ userId }),
    FollowUp.deleteMany({ userId }),
    Interview.deleteMany({ userId }),
    Contact.deleteMany({ userId }),
    DocumentItem.deleteMany({ userId }),
    EmailTemplate.deleteMany({ userId }),
    InterviewQuestion.deleteMany({ userId }),
    Notification.deleteMany({ userId }),
    VerificationToken.deleteMany({ userId }),
    PasswordResetToken.deleteMany({ userId }),
    User.deleteOne({ _id: userId }),
  ]);

  await signOut({ redirect: false });
  return { ok: true };
}
