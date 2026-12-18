import mongoose from "mongoose";
import { Application } from "@/models/Application";
import { escapeRegex, normalizeJobUrl } from "@/lib/utils";

export interface DuplicateMatch {
  _id: string;
  companyName: string;
  jobTitle: string;
  status: string;
  appliedAt?: string | null;
  reason: string;
}

export async function findDuplicateApplications({
  userId,
  companyName,
  jobTitle,
  jobUrl,
  jobRefId,
  excludeId,
}: {
  userId: mongoose.Types.ObjectId;
  companyName: string;
  jobTitle: string;
  jobUrl?: string;
  jobRefId?: string;
  excludeId?: string;
}): Promise<DuplicateMatch[]> {
  const normalizedUrl = normalizeJobUrl(jobUrl);
  const orConditions: Record<string, unknown>[] = [];

  if (normalizedUrl) {
    orConditions.push({ normalizedJobUrl: normalizedUrl });
  }

  if (jobRefId && jobRefId.trim()) {
    orConditions.push({
      companyName: new RegExp(`^${escapeRegex(companyName.trim())}$`, "i"),
      jobRefId: jobRefId.trim(),
    });
  }

  orConditions.push({
    companyName: new RegExp(`^${escapeRegex(companyName.trim())}$`, "i"),
    jobTitle: new RegExp(`^${escapeRegex(jobTitle.trim())}$`, "i"),
  });

  const query: Record<string, unknown> = {
    userId,
    deletedAt: null,
    $or: orConditions,
  };

  if (excludeId && mongoose.Types.ObjectId.isValid(excludeId)) {
    query._id = { $ne: new mongoose.Types.ObjectId(excludeId) };
  }

  const matches = await Application.find(query)
    .select("companyName jobTitle status appliedAt normalizedJobUrl jobRefId")
    .limit(5)
    .lean();

  return matches.map((m) => {
    let reason = "Similar company and job title";
    if (normalizedUrl && m.normalizedJobUrl === normalizedUrl) {
      reason = "Identical job URL";
    } else if (jobRefId && m.jobRefId === jobRefId.trim()) {
      reason = "Same company and job reference ID";
    }
    return {
      _id: m._id.toString(),
      companyName: m.companyName,
      jobTitle: m.jobTitle,
      status: m.status,
      appliedAt: m.appliedAt ? new Date(m.appliedAt).toISOString() : null,
      reason,
    };
  });
}
