"use server";

import mongoose from "mongoose";
import { addDays, startOfDay } from "date-fns";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db/connect";
import { requireUser } from "@/lib/auth-helpers";
import { FollowUp } from "@/models/FollowUp";
import { Application } from "@/models/Application";
import { Activity } from "@/models/Activity";
import { followUpSchema } from "@/lib/validation/followup";
import { parseDateOnly } from "@/lib/utils";

export async function createFollowUpAction(input: unknown) {
  const user = await requireUser();
  const parsed = followUpSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid follow-up data",
    };
  }

  const data = parsed.data;
  if (!mongoose.Types.ObjectId.isValid(data.applicationId)) {
    return { ok: false, error: "Invalid application selected" };
  }

  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  const app = await Application.findOne({
    _id: data.applicationId,
    userId,
    deletedAt: null,
  });
  if (!app) return { ok: false, error: "Application not found" };

  const dueAt = parseDateOnly(data.dueAt) ?? new Date();
  const followUp = await FollowUp.create({
    userId,
    applicationId: app._id,
    contactId:
      data.contactId && mongoose.Types.ObjectId.isValid(data.contactId)
        ? new mongoose.Types.ObjectId(data.contactId)
        : app.contactId || null,
    companyName: app.companyName,
    jobTitle: app.jobTitle,
    type: data.type,
    dueAt,
    method: data.method,
    status: "Pending",
    notes: data.notes,
  });

  app.nextFollowUpAt = dueAt;
  await app.save();

  await Activity.create({
    userId,
    applicationId: app._id,
    type: "followup_scheduled",
    description: `${data.type} scheduled via ${data.method} for ${dueAt.toISOString().slice(0, 10)}`,
  });

  revalidatePath("/dashboard");
  revalidatePath("/follow-ups");
  revalidatePath("/calendar");
  revalidatePath(`/applications/${app._id.toString()}`);
  return { ok: true, id: followUp._id.toString() };
}

export async function completeFollowUpAction(
  id: string,
  responseReceived = false,
  scheduleSecond = false
) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid follow-up ID" };
  }

  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  const fu = await FollowUp.findOne({ _id: id, userId });
  if (!fu) return { ok: false, error: "Follow-up not found" };

  fu.status = "Completed";
  fu.completedAt = new Date();
  fu.responseReceived = responseReceived;
  await fu.save();

  await Activity.create({
    userId,
    applicationId: fu.applicationId,
    type: "followup_completed",
    description: `Completed ${fu.type} (${responseReceived ? "response received" : "no response yet"})`,
  });

  if (responseReceived) {
    await Application.updateOne(
      { _id: fu.applicationId, userId },
      { $set: { hadResponse: true } }
    );
  } else if (
    scheduleSecond &&
    fu.type === "First Follow-up" &&
    user.preferences?.autoScheduleFollowUps !== false
  ) {
    const days = user.preferences?.reminderRules?.secondFollowUpDays ?? 7;
    const nextDue = addDays(new Date(), days);
    await FollowUp.create({
      userId,
      applicationId: fu.applicationId,
      contactId: fu.contactId,
      companyName: fu.companyName,
      jobTitle: fu.jobTitle,
      type: "Second Follow-up",
      dueAt: nextDue,
      method: fu.method,
      status: "Pending",
      ruleKey: `second_followup_${fu._id.toString()}`,
    });
    await Application.updateOne(
      { _id: fu.applicationId, userId },
      { $set: { nextFollowUpAt: nextDue } }
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/follow-ups");
  revalidatePath("/calendar");
  revalidatePath(`/applications/${fu.applicationId.toString()}`);
  return { ok: true };
}

export async function snoozeFollowUpAction(id: string, days: number) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid follow-up ID" };
  }

  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  const newDue = addDays(startOfDay(new Date()), days);
  newDue.setHours(9, 0, 0, 0);

  const fu = await FollowUp.findOneAndUpdate(
    { _id: id, userId, status: "Pending" },
    { $set: { dueAt: newDue } },
    { new: true }
  );
  if (!fu) return { ok: false, error: "Follow-up not found" };

  await Application.updateOne(
    { _id: fu.applicationId, userId },
    { $set: { nextFollowUpAt: newDue } }
  );

  revalidatePath("/dashboard");
  revalidatePath("/follow-ups");
  revalidatePath("/calendar");
  return { ok: true };
}

export async function rescheduleFollowUpAction(id: string, dueAtStr: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid follow-up ID" };
  }
  const dueAt = parseDateOnly(dueAtStr);
  if (!dueAt) return { ok: false, error: "Invalid date" };

  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  const fu = await FollowUp.findOneAndUpdate(
    { _id: id, userId },
    { $set: { dueAt, status: "Pending" } },
    { new: true }
  );
  if (!fu) return { ok: false, error: "Follow-up not found" };

  await Application.updateOne(
    { _id: fu.applicationId, userId },
    { $set: { nextFollowUpAt: dueAt } }
  );

  revalidatePath("/dashboard");
  revalidatePath("/follow-ups");
  revalidatePath("/calendar");
  return { ok: true };
}

export async function cancelFollowUpAction(id: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid follow-up ID" };
  }
  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  await FollowUp.updateOne(
    { _id: id, userId },
    { $set: { status: "Cancelled" } }
  );

  revalidatePath("/dashboard");
  revalidatePath("/follow-ups");
  revalidatePath("/calendar");
  return { ok: true };
}

export async function updateFollowUpNotesAction(id: string, notes: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid follow-up ID" };
  }
  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  await FollowUp.updateOne({ _id: id, userId }, { $set: { notes } });
  revalidatePath("/follow-ups");
  return { ok: true };
}
