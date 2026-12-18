import React from "react";
import { requireUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/db/connect";
import { Application } from "@/models/Application";
import { FollowUp } from "@/models/FollowUp";
import { Interview } from "@/models/Interview";
import {
  CalendarClient,
  type CalendarEventDTO,
} from "@/components/calendar/calendar-client";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const user = await requireUser();
  await connectDB();

  const [apps, followUps, interviews] = await Promise.all([
    Application.find({
      userId: user._id,
      deletedAt: null,
      isArchived: false,
    })
      .select("companyName jobTitle appliedAt deadlineAt status")
      .lean(),
    FollowUp.find({ userId: user._id, status: "Pending" }).lean(),
    Interview.find({
      userId: user._id,
      status: { $in: ["Scheduled", "Rescheduled", "Completed"] },
    }).lean(),
  ]);

  const events: CalendarEventDTO[] = [];

  for (const iv of interviews) {
    events.push({
      id: `iv_${iv._id.toString()}`,
      title: `${iv.companyName} (${iv.type})`,
      date: new Date(iv.startAt).toISOString(),
      type: "interview",
      applicationId: iv.applicationId.toString(),
      subtitle: `${iv.jobTitle} · ${iv.round}`,
    });
  }

  for (const fu of followUps) {
    events.push({
      id: `fu_${fu._id.toString()}`,
      rawId: fu._id.toString(),
      title: `Follow-up: ${fu.companyName}`,
      date: new Date(fu.dueAt).toISOString(),
      type: "followup",
      applicationId: fu.applicationId.toString(),
      subtitle: `${fu.jobTitle} · ${fu.type} (${fu.method})`,
    });
  }

  for (const app of apps) {
    if (app.deadlineAt) {
      events.push({
        id: `dl_${app._id.toString()}`,
        title: `Deadline: ${app.companyName}`,
        date: new Date(app.deadlineAt).toISOString(),
        type: "deadline",
        applicationId: app._id.toString(),
        subtitle: `${app.jobTitle} (${app.status})`,
      });
    }
    if (app.appliedAt) {
      events.push({
        id: `sub_${app._id.toString()}`,
        title: `Applied: ${app.companyName}`,
        date: new Date(app.appliedAt).toISOString(),
        type: "submission",
        applicationId: app._id.toString(),
        subtitle: app.jobTitle,
      });
    }
  }

  return (
    <CalendarClient
      events={events}
      timezone={user.preferences?.timezone || "Asia/Dhaka"}
    />
  );
}
