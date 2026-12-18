import mongoose from "mongoose";
import { addDays, addHours } from "date-fns";
import { FollowUp } from "@/models/FollowUp";
import { Application } from "@/models/Application";
import { Activity } from "@/models/Activity";
import { STATUS_CONFIG, type ApplicationStatus } from "@/constants/statuses";
import type { IUserPreferences } from "@/models/User";

/**
 * Add N business days according to the user's configured workingDays (0=Sun..6=Sat).
 */
export function addBusinessDays(
  startDate: Date,
  businessDays: number,
  workingDays: number[] = [0, 1, 2, 3, 4]
): Date {
  const validDays = workingDays.length > 0 ? workingDays : [1, 2, 3, 4, 5];
  let current = new Date(startDate);
  let added = 0;
  let safety = 0;

  while (added < businessDays && safety < 365) {
    current = addDays(current, 1);
    if (validDays.includes(current.getDay())) {
      added++;
    }
    safety++;
  }
  return current;
}

export async function scheduleAutomaticFollowUp({
  userId,
  applicationId,
  companyName,
  jobTitle,
  contactId,
  appliedAt,
  preferences,
  ruleKey = "first_followup",
}: {
  userId: mongoose.Types.ObjectId;
  applicationId: mongoose.Types.ObjectId;
  companyName: string;
  jobTitle: string;
  contactId?: mongoose.Types.ObjectId | null;
  appliedAt: Date;
  preferences?: IUserPreferences;
  ruleKey?: string;
}) {
  if (preferences && !preferences.autoScheduleFollowUps) {
    return null;
  }

  const existing = await FollowUp.findOne({
    userId,
    applicationId,
    ruleKey,
    status: "Pending",
  });
  if (existing) return existing;

  const days = preferences?.reminderRules?.firstFollowUpDays ?? 7;
  const dueAt = addDays(appliedAt, days);

  const followUp = await FollowUp.create({
    userId,
    applicationId,
    contactId: contactId || null,
    companyName,
    jobTitle,
    type: "First Follow-up",
    dueAt,
    method: "Email",
    status: "Pending",
    ruleKey,
  });

  await Application.updateOne(
    { _id: applicationId, userId },
    { $set: { nextFollowUpAt: dueAt } }
  );

  await Activity.create({
    userId,
    applicationId,
    type: "followup_scheduled",
    description: `Automatic first follow-up scheduled for ${dueAt.toISOString().slice(0, 10)}`,
  });

  return followUp;
}

export async function scheduleInterviewFollowUps({
  userId,
  applicationId,
  companyName,
  jobTitle,
  interviewEndAt,
  preferences,
}: {
  userId: mongoose.Types.ObjectId;
  applicationId: mongoose.Types.ObjectId;
  companyName: string;
  jobTitle: string;
  interviewEndAt: Date;
  preferences?: IUserPreferences;
}) {
  if (preferences && !preferences.autoScheduleFollowUps) return;

  const thankYouHours = preferences?.reminderRules?.interviewThankYouHours ?? 24;
  const resultBizDays =
    preferences?.reminderRules?.interviewResultBusinessDays ?? 5;
  const workingDays = preferences?.workingDays ?? [0, 1, 2, 3, 4];

  const thankYouRule = `interview_thankyou_${interviewEndAt.getTime()}`;
  const resultRule = `interview_result_${interviewEndAt.getTime()}`;

  const thankYouDue = addHours(interviewEndAt, thankYouHours);
  const resultDue = addBusinessDays(interviewEndAt, resultBizDays, workingDays);

  const existingThankYou = await FollowUp.findOne({
    userId,
    applicationId,
    ruleKey: thankYouRule,
  });
  if (!existingThankYou) {
    await FollowUp.create({
      userId,
      applicationId,
      companyName,
      jobTitle,
      type: "Interview Thank-You",
      dueAt: thankYouDue,
      method: "Email",
      status: "Pending",
      ruleKey: thankYouRule,
    });
  }

  const existingResult = await FollowUp.findOne({
    userId,
    applicationId,
    ruleKey: resultRule,
  });
  if (!existingResult) {
    await FollowUp.create({
      userId,
      applicationId,
      companyName,
      jobTitle,
      type: "Interview Result Inquiry",
      dueAt: resultDue,
      method: "Email",
      status: "Pending",
      ruleKey: resultRule,
    });
  }
}

export async function cancelIrrelevantFollowUpsIfTerminal(
  userId: mongoose.Types.ObjectId,
  applicationId: mongoose.Types.ObjectId,
  status: ApplicationStatus
) {
  if (!STATUS_CONFIG[status]?.isTerminal) return;

  await FollowUp.updateMany(
    { userId, applicationId, status: "Pending" },
    { $set: { status: "Cancelled" } }
  );

  await Application.updateOne(
    { _id: applicationId, userId },
    { $set: { nextFollowUpAt: null } }
  );
}
