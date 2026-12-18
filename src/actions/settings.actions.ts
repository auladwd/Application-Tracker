"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db/connect";
import { requireUser } from "@/lib/auth-helpers";
import { User } from "@/models/User";
import { EmailTemplate } from "@/models/EmailTemplate";
import { Notification } from "@/models/Notification";
import { Application } from "@/models/Application";
import { Activity } from "@/models/Activity";
import { FollowUp } from "@/models/FollowUp";
import { Interview } from "@/models/Interview";
import { preferencesSchema, profileSchema } from "@/lib/validation/settings";
import { SKILL_PROFICIENCY_LEVELS } from "@/constants/skills";
import { z } from "zod";

export async function updateProfileAction(input: unknown) {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid profile data",
    };
  }

  await connectDB();
  await User.updateOne({ _id: user._id }, { $set: parsed.data });
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updatePreferencesAction(input: unknown) {
  const user = await requireUser();
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid preferences",
    };
  }

  await connectDB();
  await User.updateOne(
    { _id: user._id },
    { $set: { preferences: parsed.data } }
  );
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/applications");
  return { ok: true };
}

const skillsPayloadSchema = z.array(
  z.object({
    name: z.string().trim().min(1).max(50),
    level: z.enum(SKILL_PROFICIENCY_LEVELS),
  })
);

export async function updateUserSkillsAction(input: unknown) {
  const user = await requireUser();
  const parsed = skillsPayloadSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid skills payload" };
  }

  await connectDB();
  await User.updateOne(
    { _id: user._id },
    { $set: { skills: parsed.data } }
  );
  revalidatePath("/analytics");
  revalidatePath("/settings");
  return { ok: true };
}

const templateSchema = z.object({
  key: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  subject: z.string().trim().min(1).max(250),
  body: z.string().trim().min(1).max(10000),
});

export async function saveEmailTemplateAction(input: unknown) {
  const user = await requireUser();
  const parsed = templateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid template",
    };
  }

  await connectDB();
  await EmailTemplate.findOneAndUpdate(
    { userId: user._id, key: parsed.data.key },
    {
      $set: {
        ...parsed.data,
        isCustom: true,
      },
    },
    { upsert: true }
  );
  revalidatePath("/follow-ups");
  return { ok: true };
}

export async function markNotificationReadAction(id: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) return { ok: false };
  await connectDB();
  await Notification.updateOne(
    { _id: id, userId: user._id },
    { $set: { readAt: new Date() } }
  );
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function markAllNotificationsReadAction() {
  const user = await requireUser();
  await connectDB();
  await Notification.updateMany(
    { userId: user._id, readAt: null },
    { $set: { readAt: new Date() } }
  );
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteNotificationAction(id: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) return { ok: false };
  await connectDB();
  await Notification.deleteOne({ _id: id, userId: user._id });
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function clearApplicationDataAction() {
  const user = await requireUser();
  await connectDB();
  const userId = user._id;
  await Promise.all([
    Application.deleteMany({ userId }),
    Activity.deleteMany({ userId }),
    FollowUp.deleteMany({ userId }),
    Interview.deleteMany({ userId }),
  ]);
  revalidatePath("/dashboard");
  revalidatePath("/applications");
  revalidatePath("/saved-jobs");
  revalidatePath("/follow-ups");
  revalidatePath("/interviews");
  revalidatePath("/analytics");
  return { ok: true };
}
