import mongoose from "mongoose";
import { addDays, endOfDay, startOfDay } from "date-fns";
import { FollowUp } from "@/models/FollowUp";
import { Interview } from "@/models/Interview";
import { Application } from "@/models/Application";
import { Notification } from "@/models/Notification";
import type { IUser } from "@/models/User";

/**
 * Computes time-sensitive in-app notifications idempotently when the user
 * opens or refreshes the app. Uses unique dedupeKey per user so no duplicates occur.
 */
export async function syncInAppNotifications(user: IUser) {
  if (user.preferences?.notificationPrefs?.inApp === false) {
    return;
  }

  const userId = user._id as mongoose.Types.ObjectId;
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const tomorrowEnd = endOfDay(addDays(now, 1));
  const todayKey = now.toISOString().slice(0, 10);

  const ops: Array<{
    type:
      | "followup_due"
      | "followup_overdue"
      | "upcoming_interview"
      | "application_deadline";
    title: string;
    message: string;
    link: string;
    dedupeKey: string;
  }> = [];

  if (user.preferences?.notificationPrefs?.followUpReminders !== false) {
    const overdueFollowUps = await FollowUp.find({
      userId,
      status: "Pending",
      dueAt: { $lt: todayStart },
    })
      .limit(10)
      .lean();

    for (const fu of overdueFollowUps) {
      ops.push({
        type: "followup_overdue",
        title: `Overdue follow-up: ${fu.companyName}`,
        message: `${fu.type} for ${fu.jobTitle} is overdue.`,
        link: `/follow-ups`,
        dedupeKey: `fu_overdue_${fu._id.toString()}_${todayKey}`,
      });
    }

    const dueTodayFollowUps = await FollowUp.find({
      userId,
      status: "Pending",
      dueAt: { $gte: todayStart, $lte: todayEnd },
    })
      .limit(10)
      .lean();

    for (const fu of dueTodayFollowUps) {
      ops.push({
        type: "followup_due",
        title: `Follow-up due today: ${fu.companyName}`,
        message: `${fu.type} for ${fu.jobTitle} is scheduled for today.`,
        link: `/follow-ups`,
        dedupeKey: `fu_due_${fu._id.toString()}_${todayKey}`,
      });
    }
  }

  if (user.preferences?.notificationPrefs?.interviewReminders !== false) {
    const upcomingInterviews = await Interview.find({
      userId,
      status: { $in: ["Scheduled", "Rescheduled"] },
      startAt: { $gte: now, $lte: tomorrowEnd },
    })
      .limit(10)
      .lean();

    for (const iv of upcomingInterviews) {
      ops.push({
        type: "upcoming_interview",
        title: `Upcoming interview: ${iv.companyName}`,
        message: `${iv.type} (${iv.round}) for ${iv.jobTitle}.`,
        link: `/interviews`,
        dedupeKey: `iv_upcoming_${iv._id.toString()}_${todayKey}`,
      });
    }
  }

  if (user.preferences?.notificationPrefs?.deadlineReminders !== false) {
    const approachingDeadlines = await Application.find({
      userId,
      deletedAt: null,
      isArchived: false,
      status: "Saved",
      deadlineAt: { $gte: todayStart, $lte: tomorrowEnd },
    })
      .limit(10)
      .lean();

    for (const app of approachingDeadlines) {
      ops.push({
        type: "application_deadline",
        title: `Deadline approaching: ${app.companyName}`,
        message: `Application deadline for ${app.jobTitle} is within 24 hours.`,
        link: `/applications/${app._id.toString()}`,
        dedupeKey: `deadline_${app._id.toString()}_${todayKey}`,
      });
    }
  }

  if (ops.length === 0) return;

  await Notification.bulkWrite(
    ops.map((item) => ({
      updateOne: {
        filter: { userId, dedupeKey: item.dedupeKey },
        update: {
          $setOnInsert: {
            userId,
            ...item,
          },
        },
        upsert: true,
      },
    })),
    { ordered: false }
  ).catch(() => {
    // Ignore duplicate key race conditions
  });
}
