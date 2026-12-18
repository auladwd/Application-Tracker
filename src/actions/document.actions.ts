"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db/connect";
import { requireUser } from "@/lib/auth-helpers";
import { DocumentItem } from "@/models/Document";
import { documentSchema } from "@/lib/validation/document";

export async function createDocumentAction(input: unknown) {
  const user = await requireUser();
  const parsed = documentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid document data",
    };
  }

  await connectDB();
  const data = parsed.data;
  if (data.isDefault) {
    await DocumentItem.updateMany(
      { userId: user._id, type: data.type },
      { $set: { isDefault: false } }
    );
  }

  const doc = await DocumentItem.create({
    userId: user._id,
    ...data,
  });

  revalidatePath("/documents");
  return { ok: true, id: doc._id.toString() };
}

export async function updateDocumentAction(id: string, input: unknown) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid document ID" };
  }
  const parsed = documentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid document data",
    };
  }

  await connectDB();
  const data = parsed.data;
  if (data.isDefault) {
    await DocumentItem.updateMany(
      { userId: user._id, type: data.type },
      { $set: { isDefault: false } }
    );
  }

  await DocumentItem.updateOne(
    { _id: id, userId: user._id },
    { $set: data }
  );

  revalidatePath("/documents");
  return { ok: true };
}

export async function setDefaultDocumentAction(id: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid document ID" };
  }
  await connectDB();
  const doc = await DocumentItem.findOne({ _id: id, userId: user._id });
  if (!doc) return { ok: false, error: "Document not found" };

  await DocumentItem.updateMany(
    { userId: user._id, type: doc.type },
    { $set: { isDefault: false } }
  );
  doc.isDefault = true;
  await doc.save();

  revalidatePath("/documents");
  return { ok: true };
}

export async function deleteDocumentAction(id: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid document ID" };
  }
  await connectDB();
  // Soft delete preserves historical resume version references on existing applications
  await DocumentItem.updateOne(
    { _id: id, userId: user._id },
    { $set: { deletedAt: new Date(), isDefault: false } }
  );
  revalidatePath("/documents");
  return { ok: true };
}
