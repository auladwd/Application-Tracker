"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db/connect";
import { requireUser } from "@/lib/auth-helpers";
import { Interview } from "@/models/Interview";
import { Application } from "@/models/Application";
import { Activity } from "@/models/Activity";
import { InterviewQuestion } from "@/models/InterviewQuestion";
import { interviewSchema } from "@/lib/validation/interview";
import { scheduleInterviewFollowUps } from "@/services/followup.service";
import { z } from "zod";
import {
  INTERVIEW_QUESTION_TOPICS,
  QUESTION_DIFFICULTIES,
} from "@/constants/skills";

export async function createInterviewAction(input: unknown, forceOverlap = false) {
  const user = await requireUser();
  const parsed = interviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid interview data",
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

  const startAt = new Date(data.startAt);
  const endAt = new Date(data.endAt);

  if (!forceOverlap) {
    const overlapping = await Interview.findOne({
      userId,
      status: { $in: ["Scheduled", "Rescheduled"] },
      startAt: { $lt: endAt },
      endAt: { $gt: startAt },
    }).lean();

    if (overlapping) {
      return {
        ok: false,
        overlapWarning: `Overlaps with ${overlapping.companyName} (${overlapping.type})`,
      };
    }
  }

  const interview = await Interview.create({
    userId,
    applicationId: app._id,
    companyName: app.companyName,
    jobTitle: app.jobTitle,
    round: data.round,
    type: data.type,
    startAt,
    endAt,
    timezone: data.timezone,
    interviewerName: data.interviewerName,
    interviewerEmail: data.interviewerEmail,
    meetingUrl: data.meetingUrl,
    location: data.location,
    prepNotes: data.prepNotes,
    questionsAsked: data.questionsAsked,
    experience: data.experience,
    result: data.result,
    nextAction: data.nextAction,
    status: data.status,
  });

  app.hadResponse = true;
  app.hadInterview = true;
  if (!app.firstResponseAt) app.firstResponseAt = new Date();
  await app.save();

  await Activity.create({
    userId,
    applicationId: app._id,
    type: "interview_scheduled",
    description: `Scheduled ${data.type} (${data.round})`,
  });

  await scheduleInterviewFollowUps({
    userId,
    applicationId: app._id as mongoose.Types.ObjectId,
    companyName: app.companyName,
    jobTitle: app.jobTitle,
    interviewEndAt: endAt,
    preferences: user.preferences,
  });

  revalidatePath("/dashboard");
  revalidatePath("/interviews");
  revalidatePath("/calendar");
  revalidatePath("/follow-ups");
  revalidatePath(`/applications/${app._id.toString()}`);
  return { ok: true, id: interview._id.toString() };
}

export async function updateInterviewAction(id: string, input: unknown) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid interview ID" };
  }

  const parsed = interviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid interview data",
    };
  }

  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  const existing = await Interview.findOne({ _id: id, userId });
  if (!existing) return { ok: false, error: "Interview not found" };

  const data = parsed.data;
  const prevStatus = existing.status;

  existing.round = data.round;
  existing.type = data.type;
  existing.startAt = new Date(data.startAt);
  existing.endAt = new Date(data.endAt);
  existing.timezone = data.timezone;
  existing.interviewerName = data.interviewerName;
  existing.interviewerEmail = data.interviewerEmail;
  existing.meetingUrl = data.meetingUrl;
  existing.location = data.location;
  existing.prepNotes = data.prepNotes;
  existing.questionsAsked = data.questionsAsked;
  existing.experience = data.experience;
  existing.result = data.result;
  existing.nextAction = data.nextAction;
  existing.status = data.status;

  await existing.save();

  if (prevStatus !== data.status && data.status === "Completed") {
    await Activity.create({
      userId,
      applicationId: existing.applicationId,
      type: "interview_completed",
      description: `Completed ${existing.type} (${existing.round})`,
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/interviews");
  revalidatePath("/calendar");
  revalidatePath(`/applications/${existing.applicationId.toString()}`);
  return { ok: true };
}

export async function updateInterviewStatusAction(
  id: string,
  status: "Scheduled" | "Completed" | "Rescheduled" | "Cancelled" | "Passed" | "Failed"
) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid interview ID" };
  }
  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  const iv = await Interview.findOneAndUpdate(
    { _id: id, userId },
    { $set: { status } },
    { new: true }
  );
  if (!iv) return { ok: false, error: "Interview not found" };

  if (status === "Completed" || status === "Passed" || status === "Failed") {
    await Activity.create({
      userId,
      applicationId: iv.applicationId,
      type: "interview_completed",
      description: `${iv.type} (${iv.round}) marked as ${status}`,
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/interviews");
  revalidatePath("/calendar");
  return { ok: true };
}

export async function deleteInterviewAction(id: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid interview ID" };
  }
  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  await Interview.deleteOne({ _id: id, userId });
  revalidatePath("/dashboard");
  revalidatePath("/interviews");
  revalidatePath("/calendar");
  return { ok: true };
}

const questionSchema = z.object({
  question: z.string().trim().min(3, "Question is required").max(2000),
  answer: z.string().max(5000).optional().default(""),
  topic: z.enum(INTERVIEW_QUESTION_TOPICS).default("Kubernetes"),
  difficulty: z.enum(QUESTION_DIFFICULTIES).default("Medium"),
  company: z.string().trim().max(150).optional().default(""),
  notes: z.string().max(2000).optional().default(""),
});

export async function createQuestionAction(input: unknown) {
  const user = await requireUser();
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid question",
    };
  }
  await connectDB();
  await InterviewQuestion.create({
    userId: user._id,
    ...parsed.data,
  });
  revalidatePath("/interviews");
  return { ok: true };
}

export async function deleteQuestionAction(id: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid question ID" };
  }
  await connectDB();
  await InterviewQuestion.deleteOne({ _id: id, userId: user._id });
  revalidatePath("/interviews");
  return { ok: true };
}
