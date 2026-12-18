import React from "react";
import { requireUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/db/connect";
import { Application } from "@/models/Application";
import { SavedJobsClient } from "@/components/applications/saved-jobs-client";

export const dynamic = "force-dynamic";

export default async function SavedJobsPage() {
  const user = await requireUser();
  await connectDB();

  const docs = await Application.find({
    userId: user._id,
    status: "Saved",
    deletedAt: null,
    isArchived: false,
  })
    .sort({ deadlineAt: 1, createdAt: -1 })
    .lean();

  const jobs = docs.map((d) => ({
    _id: d._id.toString(),
    companyName: d.companyName,
    jobTitle: d.jobTitle,
    location: d.location || "",
    workMode: d.workMode || "Remote",
    jobSource: d.jobSource || "LinkedIn",
    jobUrl: d.jobUrl || "",
    deadlineAt: d.deadlineAt ? new Date(d.deadlineAt).toISOString() : null,
    priority: d.priority || "Medium",
    notes: d.notes || "",
  }));

  return (
    <SavedJobsClient
      jobs={jobs}
      timezone={user.preferences?.timezone || "Asia/Dhaka"}
      dateFormat={user.preferences?.dateFormat || "dd MMM yyyy"}
      defaultCurrency={user.preferences?.currency || "BDT"}
    />
  );
}
