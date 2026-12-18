import React from "react";
import { notFound } from "next/navigation";
import mongoose from "mongoose";
import { requireUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/db/connect";
import { Application } from "@/models/Application";
import { Activity } from "@/models/Activity";
import { FollowUp } from "@/models/FollowUp";
import { Interview } from "@/models/Interview";
import { ApplicationDetailClient } from "@/components/applications/application-detail-client";
import type { ApplicationStatus } from "@/constants/statuses";

export const dynamic = "force-dynamic";

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    notFound();
  }

  await connectDB();
  const app = await Application.findOne({
    _id: id,
    userId: user._id,
    deletedAt: null,
  }).lean();

  if (!app) notFound();

  const [activities, followUps, interviews] = await Promise.all([
    Activity.find({ userId: user._id, applicationId: app._id })
      .sort({ createdAt: -1 })
      .lean(),
    FollowUp.find({ userId: user._id, applicationId: app._id })
      .sort({ dueAt: 1 })
      .lean(),
    Interview.find({ userId: user._id, applicationId: app._id })
      .sort({ startAt: 1 })
      .lean(),
  ]);

  return (
    <ApplicationDetailClient
      application={{
        _id: app._id.toString(),
        companyName: app.companyName,
        companyWebsite: app.companyWebsite || "",
        jobTitle: app.jobTitle,
        jobUrl: app.jobUrl || "",
        jobRefId: app.jobRefId || "",
        jobDescription: app.jobDescription || "",
        location: app.location || "",
        country: app.country || "",
        workMode: app.workMode || "Remote",
        jobType: app.jobType || "Full-time",
        jobSource: app.jobSource || "LinkedIn",
        requiredExperience: app.requiredExperience || "",
        requiredSkills: app.requiredSkills || [],
        deadlineAt: app.deadlineAt ? new Date(app.deadlineAt).toISOString() : null,
        priority: app.priority || "Medium",
        status: app.status as ApplicationStatus,
        appliedAt: app.appliedAt ? new Date(app.appliedAt).toISOString() : null,
        expectedSalary: app.expectedSalary ?? null,
        offeredSalary: app.offeredSalary ?? null,
        salaryCurrency: app.salaryCurrency || "BDT",
        salaryPeriod: app.salaryPeriod || "Monthly",
        noticePeriod: app.noticePeriod || "",
        resumeVersionSnapshot: app.resumeVersionSnapshot || "",
        nextFollowUpAt: app.nextFollowUpAt
          ? new Date(app.nextFollowUpAt).toISOString()
          : null,
        notes: app.notes || "",
        createdAt: new Date(app.createdAt).toISOString(),
      }}
      activities={activities.map((a) => ({
        _id: a._id.toString(),
        type: a.type,
        description: a.description,
        previousValue: a.previousValue,
        newValue: a.newValue,
        createdAt: new Date(a.createdAt).toISOString(),
      }))}
      followUps={followUps.map((f) => ({
        _id: f._id.toString(),
        type: f.type,
        dueAt: new Date(f.dueAt).toISOString(),
        method: f.method,
        status: f.status,
      }))}
      interviews={interviews.map((iv) => ({
        _id: iv._id.toString(),
        round: iv.round,
        type: iv.type,
        startAt: new Date(iv.startAt).toISOString(),
        status: iv.status,
        meetingUrl: iv.meetingUrl || "",
      }))}
      timezone={user.preferences?.timezone || "Asia/Dhaka"}
      dateFormat={user.preferences?.dateFormat || "dd MMM yyyy"}
    />
  );
}
