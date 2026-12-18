import React from "react";
import { requireUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/db/connect";
import { DocumentItem } from "@/models/Document";
import { Application } from "@/models/Application";
import { DocumentsClient } from "@/components/documents/documents-client";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const user = await requireUser();
  await connectDB();

  const [docs, usageCounts] = await Promise.all([
    DocumentItem.find({ userId: user._id, deletedAt: null })
      .sort({ isDefault: -1, createdAt: -1 })
      .lean(),
    Application.aggregate<{ _id: string; count: number }>([
      {
        $match: {
          userId: user._id,
          deletedAt: null,
          resumeVersionId: { $ne: null },
        },
      },
      {
        $group: {
          _id: { $toString: "$resumeVersionId" },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const countMap = new Map(usageCounts.map((u) => [u._id, u.count]));

  return (
    <DocumentsClient
      documents={docs.map((d) => ({
        _id: d._id.toString(),
        name: d.name,
        type: d.type,
        version: d.version,
        externalUrl: d.externalUrl,
        description: d.description || "",
        isDefault: d.isDefault,
        createdAt: new Date(d.createdAt).toISOString(),
        usedCount: countMap.get(d._id.toString()) ?? 0,
      }))}
      timezone={user.preferences?.timezone || "Asia/Dhaka"}
      dateFormat={user.preferences?.dateFormat || "dd MMM yyyy"}
    />
  );
}
