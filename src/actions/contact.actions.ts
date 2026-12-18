"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db/connect";
import { requireUser } from "@/lib/auth-helpers";
import { Contact } from "@/models/Contact";
import { Application } from "@/models/Application";
import { contactSchema } from "@/lib/validation/contact";
import { parseDateOnly } from "@/lib/utils";

export async function createContactAction(input: unknown) {
  const user = await requireUser();
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid contact data",
    };
  }

  await connectDB();
  const data = parsed.data;
  const contact = await Contact.create({
    userId: user._id,
    fullName: data.fullName,
    company: data.company,
    designation: data.designation,
    email: data.email,
    phone: data.phone,
    linkedinUrl: data.linkedinUrl,
    companyWebsite: data.companyWebsite,
    careerPage: data.careerPage,
    lastContactAt: parseDateOnly(data.lastContactAt) ?? null,
    nextContactAt: parseDateOnly(data.nextContactAt) ?? null,
    notes: data.notes,
  });

  revalidatePath("/contacts");
  return { ok: true, id: contact._id.toString() };
}

export async function updateContactAction(id: string, input: unknown) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid contact ID" };
  }
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid contact data",
    };
  }

  await connectDB();
  const data = parsed.data;
  await Contact.updateOne(
    { _id: id, userId: user._id },
    {
      $set: {
        fullName: data.fullName,
        company: data.company,
        designation: data.designation,
        email: data.email,
        phone: data.phone,
        linkedinUrl: data.linkedinUrl,
        companyWebsite: data.companyWebsite,
        careerPage: data.careerPage,
        lastContactAt: parseDateOnly(data.lastContactAt) ?? null,
        nextContactAt: parseDateOnly(data.nextContactAt) ?? null,
        notes: data.notes,
      },
    }
  );

  revalidatePath("/contacts");
  return { ok: true };
}

export async function deleteContactAction(id: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid contact ID" };
  }
  await connectDB();
  await Promise.all([
    Contact.deleteOne({ _id: id, userId: user._id }),
    Application.updateMany(
      { userId: user._id, contactId: id },
      { $set: { contactId: null } }
    ),
  ]);
  revalidatePath("/contacts");
  return { ok: true };
}
