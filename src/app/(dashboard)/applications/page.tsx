import React from "react";
import { startOfDay, startOfMonth, startOfWeek } from "date-fns";
import { requireUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/db/connect";
import { Application } from "@/models/Application";
import { STATUS_CONFIG, type ApplicationStatus } from "@/constants/statuses";
import { escapeRegex } from "@/lib/utils";
import { ApplicationsClient } from "@/components/applications/applications-client";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 15;

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    workMode?: string;
    source?: string;
    priority?: string;
    quick?: string;
    page?: string;
    view?: string;
    scope?: string;
  }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  await connectDB();

  const page = Math.max(1, Number(params.page) || 1);
  const scope = params.scope === "archived" ? "archived" : params.scope === "trash" ? "trash" : "active";
  const query: Record<string, unknown> = {
    userId: user._id,
    deletedAt: scope === "trash" ? { $ne: null } : null,
    ...(scope === "archived" ? { isArchived: true } : scope === "active" ? { isArchived: false } : {}),
  };

  if (params.q && params.q.trim()) {
    const regex = new RegExp(escapeRegex(params.q.trim()), "i");
    query.$or = [
      { companyName: regex },
      { jobTitle: regex },
      { location: regex },
      { requiredSkills: regex },
    ];
  }

  if (params.status && params.status !== "all") {
    query.status = params.status;
  }
  if (params.workMode && params.workMode !== "all") {
    query.workMode = params.workMode;
  }
  if (params.source && params.source !== "all") {
    query.jobSource = params.source;
  }
  if (params.priority && params.priority !== "all") {
    query.priority = params.priority;
  }

  const now = new Date();
  if (params.quick === "today") {
    query.appliedAt = { $gte: startOfDay(now) };
  } else if (params.quick === "week") {
    query.appliedAt = { $gte: startOfWeek(now) };
  } else if (params.quick === "month") {
    query.appliedAt = { $gte: startOfMonth(now) };
  } else if (params.quick === "active") {
    query.status = {
      $in: Object.values(STATUS_CONFIG)
        .filter((s) => s.isActive)
        .map((s) => s.label),
    };
  } else if (params.quick === "overdue") {
    query.nextFollowUpAt = { $lt: startOfDay(now) };
  } else if (params.quick === "interviews") {
    query.status = {
      $in: [
        "Screening Call",
        "Technical Interview",
        "HR Interview",
        "Final Interview",
      ],
    };
  } else if (params.quick === "offers") {
    query.status = { $in: ["Offered", "Accepted", "Joined"] };
  }

  const isKanban =
    params.view === "kanban" ||
    (!params.view && user.preferences?.defaultView === "kanban");

  const [docs, total] = await Promise.all([
    Application.find(query)
      .sort({ updatedAt: -1 })
      .skip(isKanban ? 0 : (page - 1) * PAGE_SIZE)
      .limit(isKanban ? 100 : PAGE_SIZE)
      .lean(),
    Application.countDocuments(query),
  ]);

  const items = docs.map((d) => ({
    _id: d._id.toString(),
    companyName: d.companyName,
    jobTitle: d.jobTitle,
    location: d.location || "",
    workMode: d.workMode || "Remote",
    jobType: d.jobType || "Full-time",
    jobSource: d.jobSource || "LinkedIn",
    appliedAt: d.appliedAt ? new Date(d.appliedAt).toISOString() : null,
    status: d.status as ApplicationStatus,
    priority: d.priority || "Medium",
    nextFollowUpAt: d.nextFollowUpAt
      ? new Date(d.nextFollowUpAt).toISOString()
      : null,
    jobUrl: d.jobUrl || "",
    requiredSkills: d.requiredSkills || [],
    expectedSalary: d.expectedSalary ?? null,
    salaryCurrency: d.salaryCurrency || "BDT",
    createdAt: new Date(d.createdAt).toISOString(),
  }));

  return (
    <ApplicationsClient
      items={items}
      total={total}
      page={page}
      totalPages={Math.max(1, Math.ceil(total / PAGE_SIZE))}
      defaultView={user.preferences?.defaultView || "table"}
      timezone={user.preferences?.timezone || "Asia/Dhaka"}
      dateFormat={user.preferences?.dateFormat || "dd MMM yyyy"}
      defaultCurrency={user.preferences?.currency || "BDT"}
    />
  );
}
