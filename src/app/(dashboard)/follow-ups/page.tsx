import React from "react";
import { requireUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/db/connect";
import { FollowUp } from "@/models/FollowUp";
import { Application } from "@/models/Application";
import { EmailTemplate } from "@/models/EmailTemplate";
import { DEFAULT_EMAIL_TEMPLATES } from "@/constants/emailTemplates";
import { FollowUpsClient } from "@/components/follow-ups/followups-client";

export const dynamic = "force-dynamic";

export default async function FollowUpsPage() {
  const user = await requireUser();
  await connectDB();

  const [followUpDocs, appDocs, customTemplates] = await Promise.all([
    FollowUp.find({ userId: user._id }).sort({ dueAt: 1 }).lean(),
    Application.find({ userId: user._id, deletedAt: null, isArchived: false })
      .sort({ updatedAt: -1 })
      .select("companyName jobTitle appliedAt")
      .lean(),
    EmailTemplate.find({ userId: user._id }).lean(),
  ]);

  const templateMap = new Map(
    DEFAULT_EMAIL_TEMPLATES.map((t) => [
      t.key,
      { key: t.key, name: t.name, subject: t.subject, body: t.body },
    ])
  );
  for (const ct of customTemplates) {
    templateMap.set(ct.key, {
      key: ct.key,
      name: ct.name,
      subject: ct.subject,
      body: ct.body,
    });
  }

  return (
    <FollowUpsClient
      followUps={followUpDocs.map((f) => ({
        _id: f._id.toString(),
        applicationId: f.applicationId.toString(),
        companyName: f.companyName,
        jobTitle: f.jobTitle,
        type: f.type,
        dueAt: new Date(f.dueAt).toISOString(),
        method: f.method,
        status: f.status,
        notes: f.notes || "",
        responseReceived: f.responseReceived,
      }))}
      applications={appDocs.map((a) => ({
        _id: a._id.toString(),
        companyName: a.companyName,
        jobTitle: a.jobTitle,
      }))}
      templates={Array.from(templateMap.values())}
      candidate={{
        name: user.name,
        email: user.email,
        phone: user.phone || "",
      }}
      timezone={user.preferences?.timezone || "Asia/Dhaka"}
      dateFormat={user.preferences?.dateFormat || "dd MMM yyyy"}
    />
  );
}
