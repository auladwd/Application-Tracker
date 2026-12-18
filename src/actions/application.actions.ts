"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db/connect";
import { requireUser } from "@/lib/auth-helpers";
import { Application } from "@/models/Application";
import { Activity } from "@/models/Activity";
import { DocumentItem } from "@/models/Document";
import { FollowUp } from "@/models/FollowUp";
import { applicationSchema } from "@/lib/validation/application";
import { normalizeJobUrl, parseDateOnly } from "@/lib/utils";
import { STATUS_CONFIG, type ApplicationStatus } from "@/constants/statuses";
import { findDuplicateApplications } from "@/services/duplicate.service";
import {
  cancelIrrelevantFollowUpsIfTerminal,
  scheduleAutomaticFollowUp,
} from "@/services/followup.service";

export async function createApplicationAction(input: unknown) {
  const user = await requireUser();
  const parsed = applicationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid application data",
    };
  }

  const data = parsed.data;
  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  if (!data.forceCreate) {
    const duplicates = await findDuplicateApplications({
      userId,
      companyName: data.companyName,
      jobTitle: data.jobTitle,
      jobUrl: data.jobUrl,
      jobRefId: data.jobRefId,
    });
    if (duplicates.length > 0) {
      return { ok: false, duplicates };
    }
  }

  const statusCfg = STATUS_CONFIG[data.status];
  const appliedAt =
    statusCfg.isSubmitted
      ? parseDateOnly(data.appliedAt) ?? new Date()
      : null;

  let resumeSnapshot = "";
  let resumeObjectId: mongoose.Types.ObjectId | null = null;
  if (
    data.resumeVersionId &&
    mongoose.Types.ObjectId.isValid(data.resumeVersionId)
  ) {
    const doc = await DocumentItem.findOne({
      _id: data.resumeVersionId,
      userId,
      deletedAt: null,
    }).lean();
    if (doc) {
      resumeObjectId = doc._id as mongoose.Types.ObjectId;
      resumeSnapshot = `${doc.name} (${doc.version})`;
    }
  }

  const contactObjectId =
    data.contactId && mongoose.Types.ObjectId.isValid(data.contactId)
      ? new mongoose.Types.ObjectId(data.contactId)
      : null;

  const app = await Application.create({
    userId,
    companyName: data.companyName,
    companyWebsite: data.companyWebsite,
    jobTitle: data.jobTitle,
    jobUrl: data.jobUrl,
    normalizedJobUrl: normalizeJobUrl(data.jobUrl),
    jobRefId: data.jobRefId,
    jobDescription: data.jobDescription,
    location: data.location,
    country: data.country,
    workMode: data.workMode,
    jobType: data.jobType,
    jobSource: data.jobSource,
    requiredExperience: data.requiredExperience,
    requiredSkills: data.requiredSkills,
    deadlineAt: parseDateOnly(data.deadlineAt) ?? null,
    priority: data.priority,
    status: data.status,
    appliedAt,
    expectedSalary: data.expectedSalary ?? null,
    offeredSalary: data.offeredSalary ?? null,
    salaryCurrency: data.salaryCurrency,
    salaryPeriod: data.salaryPeriod,
    noticePeriod: data.noticePeriod,
    resumeVersionId: resumeObjectId,
    resumeVersionSnapshot: resumeSnapshot,
    coverLetter: data.coverLetter,
    contactId: contactObjectId,
    nextFollowUpAt: parseDateOnly(data.nextFollowUpAt) ?? null,
    notes: data.notes,
    tags: data.tags,
    hadResponse: statusCfg.countsAsResponse,
    hadInterview: statusCfg.countsAsInterview,
    hadOffer: statusCfg.countsAsOffer,
    firstResponseAt: statusCfg.countsAsResponse ? new Date() : null,
  });

  await Activity.create({
    userId,
    applicationId: app._id,
    type: statusCfg.isSubmitted ? "submitted" : "created",
    description: statusCfg.isSubmitted
      ? `Submitted application for ${data.jobTitle} at ${data.companyName}`
      : `Saved job opportunity: ${data.jobTitle} at ${data.companyName}`,
    newValue: data.status,
  });

  if (statusCfg.isSubmitted && appliedAt) {
    if (data.nextFollowUpAt) {
      const customDue = parseDateOnly(data.nextFollowUpAt);
      if (customDue) {
        await FollowUp.create({
          userId,
          applicationId: app._id,
          contactId: contactObjectId,
          companyName: data.companyName,
          jobTitle: data.jobTitle,
          type: "First Follow-up",
          dueAt: customDue,
          method: "Email",
          status: "Pending",
          ruleKey: "manual_initial",
        });
      }
    } else {
      await scheduleAutomaticFollowUp({
        userId,
        applicationId: app._id as mongoose.Types.ObjectId,
        companyName: data.companyName,
        jobTitle: data.jobTitle,
        contactId: contactObjectId,
        appliedAt,
        preferences: user.preferences,
      });
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/applications");
  revalidatePath("/saved-jobs");
  revalidatePath("/follow-ups");
  return { ok: true, id: app._id.toString() };
}

export async function updateApplicationAction(id: string, input: unknown) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid application ID" };
  }

  const parsed = applicationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid application data",
    };
  }

  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  const existing = await Application.findOne({ _id: id, userId, deletedAt: null });
  if (!existing) {
    return { ok: false, error: "Application not found" };
  }

  const data = parsed.data;
  const prevStatus = existing.status;
  const nextStatusCfg = STATUS_CONFIG[data.status];

  let resumeSnapshot = existing.resumeVersionSnapshot || "";
  let resumeObjectId = existing.resumeVersionId || null;
  if (
    data.resumeVersionId &&
    mongoose.Types.ObjectId.isValid(data.resumeVersionId)
  ) {
    const doc = await DocumentItem.findOne({
      _id: data.resumeVersionId,
      userId,
      deletedAt: null,
    }).lean();
    if (doc) {
      resumeObjectId = doc._id as mongoose.Types.ObjectId;
      resumeSnapshot = `${doc.name} (${doc.version})`;
    }
  }

  const contactObjectId =
    data.contactId && mongoose.Types.ObjectId.isValid(data.contactId)
      ? new mongoose.Types.ObjectId(data.contactId)
      : null;

  const appliedAt =
    parseDateOnly(data.appliedAt) ??
    (nextStatusCfg.isSubmitted && !existing.appliedAt
      ? new Date()
      : existing.appliedAt);

  existing.companyName = data.companyName;
  existing.companyWebsite = data.companyWebsite;
  existing.jobTitle = data.jobTitle;
  existing.jobUrl = data.jobUrl;
  existing.normalizedJobUrl = normalizeJobUrl(data.jobUrl);
  existing.jobRefId = data.jobRefId;
  existing.jobDescription = data.jobDescription;
  existing.location = data.location;
  existing.country = data.country;
  existing.workMode = data.workMode;
  existing.jobType = data.jobType;
  existing.jobSource = data.jobSource;
  existing.requiredExperience = data.requiredExperience;
  existing.requiredSkills = data.requiredSkills;
  existing.deadlineAt = parseDateOnly(data.deadlineAt) ?? null;
  existing.priority = data.priority;
  existing.status = data.status;
  existing.appliedAt = appliedAt;
  existing.expectedSalary = data.expectedSalary ?? null;
  existing.offeredSalary = data.offeredSalary ?? null;
  existing.salaryCurrency = data.salaryCurrency;
  existing.salaryPeriod = data.salaryPeriod;
  existing.noticePeriod = data.noticePeriod;
  existing.resumeVersionId = resumeObjectId;
  existing.resumeVersionSnapshot = resumeSnapshot;
  existing.coverLetter = data.coverLetter;
  existing.contactId = contactObjectId;
  existing.nextFollowUpAt = parseDateOnly(data.nextFollowUpAt) ?? existing.nextFollowUpAt;
  existing.notes = data.notes;
  existing.tags = data.tags;

  if (nextStatusCfg.countsAsResponse) {
    existing.hadResponse = true;
    if (!existing.firstResponseAt) existing.firstResponseAt = new Date();
  }
  if (nextStatusCfg.countsAsInterview) existing.hadInterview = true;
  if (nextStatusCfg.countsAsOffer) existing.hadOffer = true;

  await existing.save();

  if (prevStatus !== data.status) {
    await Activity.create({
      userId,
      applicationId: existing._id,
      type: data.status === "Offered" ? "offer_received" : "status_changed",
      description: `Status changed from ${prevStatus} to ${data.status}`,
      previousValue: prevStatus,
      newValue: data.status,
    });
    await cancelIrrelevantFollowUpsIfTerminal(
      userId,
      existing._id as mongoose.Types.ObjectId,
      data.status
    );
  } else {
    await Activity.create({
      userId,
      applicationId: existing._id,
      type: "updated",
      description: `Updated application details`,
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/applications");
  revalidatePath(`/applications/${id}`);
  revalidatePath("/saved-jobs");
  return { ok: true };
}

export async function updateApplicationStatusAction(
  id: string,
  newStatus: ApplicationStatus
) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid application ID" };
  }
  if (!STATUS_CONFIG[newStatus]) {
    return { ok: false, error: "Invalid status" };
  }

  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  const app = await Application.findOne({ _id: id, userId, deletedAt: null });
  if (!app) return { ok: false, error: "Application not found" };

  const prevStatus = app.status;
  if (prevStatus === newStatus) return { ok: true };

  const cfg = STATUS_CONFIG[newStatus];
  app.status = newStatus;
  if (cfg.isSubmitted && !app.appliedAt) {
    app.appliedAt = new Date();
  }
  if (cfg.countsAsResponse) {
    app.hadResponse = true;
    if (!app.firstResponseAt) app.firstResponseAt = new Date();
  }
  if (cfg.countsAsInterview) app.hadInterview = true;
  if (cfg.countsAsOffer) app.hadOffer = true;

  await app.save();

  await Activity.create({
    userId,
    applicationId: app._id,
    type: newStatus === "Offered" ? "offer_received" : "status_changed",
    description: `Status changed from ${prevStatus} to ${newStatus}`,
    previousValue: prevStatus,
    newValue: newStatus,
  });

  if (prevStatus === "Saved" && cfg.isSubmitted && app.appliedAt) {
    await scheduleAutomaticFollowUp({
      userId,
      applicationId: app._id as mongoose.Types.ObjectId,
      companyName: app.companyName,
      jobTitle: app.jobTitle,
      contactId: app.contactId,
      appliedAt: app.appliedAt,
      preferences: user.preferences,
    });
  }

  await cancelIrrelevantFollowUpsIfTerminal(
    userId,
    app._id as mongoose.Types.ObjectId,
    newStatus
  );

  revalidatePath("/dashboard");
  revalidatePath("/applications");
  revalidatePath(`/applications/${id}`);
  revalidatePath("/saved-jobs");
  revalidatePath("/follow-ups");
  return { ok: true };
}

export async function convertSavedToAppliedAction(id: string) {
  return updateApplicationStatusAction(id, "Applied");
}

export async function duplicateApplicationAction(id: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid application ID" };
  }
  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  const source = await Application.findOne({
    _id: id,
    userId,
    deletedAt: null,
  }).lean();
  if (!source) return { ok: false, error: "Application not found" };

  const copy = await Application.create({
    userId,
    companyName: source.companyName,
    companyWebsite: source.companyWebsite,
    jobTitle: `${source.jobTitle} (Copy)`,
    jobUrl: source.jobUrl,
    normalizedJobUrl: source.normalizedJobUrl,
    jobRefId: source.jobRefId,
    jobDescription: source.jobDescription,
    location: source.location,
    country: source.country,
    workMode: source.workMode,
    jobType: source.jobType,
    jobSource: source.jobSource,
    requiredExperience: source.requiredExperience,
    requiredSkills: source.requiredSkills,
    priority: source.priority,
    status: "Saved",
    salaryCurrency: source.salaryCurrency,
    salaryPeriod: source.salaryPeriod,
    notes: source.notes,
    tags: source.tags,
  });

  await Activity.create({
    userId,
    applicationId: copy._id,
    type: "created",
    description: `Duplicated from ${source.companyName} – ${source.jobTitle}`,
    newValue: "Saved",
  });

  revalidatePath("/applications");
  revalidatePath("/saved-jobs");
  return { ok: true, id: copy._id.toString() };
}

export async function archiveApplicationAction(id: string, archive = true) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid application ID" };
  }
  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  const app = await Application.findOneAndUpdate(
    { _id: id, userId, deletedAt: null },
    { $set: { isArchived: archive } },
    { new: true }
  );
  if (!app) return { ok: false, error: "Application not found" };

  if (archive) {
    await FollowUp.updateMany(
      { userId, applicationId: app._id, status: "Pending" },
      { $set: { status: "Cancelled" } }
    );
  }

  await Activity.create({
    userId,
    applicationId: app._id,
    type: archive ? "archived" : "restored",
    description: archive ? "Application archived" : "Application restored from archive",
  });

  revalidatePath("/dashboard");
  revalidatePath("/applications");
  revalidatePath("/saved-jobs");
  return { ok: true };
}

export async function softDeleteApplicationAction(id: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid application ID" };
  }
  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  const app = await Application.findOneAndUpdate(
    { _id: id, userId },
    { $set: { deletedAt: new Date() } },
    { new: true }
  );
  if (!app) return { ok: false, error: "Application not found" };

  await FollowUp.updateMany(
    { userId, applicationId: app._id, status: "Pending" },
    { $set: { status: "Cancelled" } }
  );

  revalidatePath("/dashboard");
  revalidatePath("/applications");
  revalidatePath("/saved-jobs");
  revalidatePath("/follow-ups");
  return { ok: true };
}

export async function restoreDeletedApplicationAction(id: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid application ID" };
  }
  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  await Application.updateOne(
    { _id: id, userId },
    { $set: { deletedAt: null } }
  );

  revalidatePath("/dashboard");
  revalidatePath("/applications");
  revalidatePath("/saved-jobs");
  return { ok: true };
}

export async function permanentDeleteApplicationAction(id: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid application ID" };
  }
  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  await Promise.all([
    Application.deleteOne({ _id: id, userId }),
    Activity.deleteMany({ applicationId: id, userId }),
    FollowUp.deleteMany({ applicationId: id, userId }),
  ]);

  revalidatePath("/dashboard");
  revalidatePath("/applications");
  revalidatePath("/saved-jobs");
  return { ok: true };
}

export async function bulkUpdateStatusAction(
  ids: string[],
  status: ApplicationStatus
) {
  const user = await requireUser();
  const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
  if (validIds.length === 0) return { ok: false, error: "No applications selected" };

  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();
  const cfg = STATUS_CONFIG[status];

  const updateFields: Record<string, unknown> = { status };
  if (cfg.countsAsResponse) updateFields.hadResponse = true;
  if (cfg.countsAsInterview) updateFields.hadInterview = true;
  if (cfg.countsAsOffer) updateFields.hadOffer = true;

  await Application.updateMany(
    { _id: { $in: validIds }, userId, deletedAt: null },
    { $set: updateFields }
  );

  if (cfg.isTerminal) {
    await FollowUp.updateMany(
      { userId, applicationId: { $in: validIds }, status: "Pending" },
      { $set: { status: "Cancelled" } }
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/applications");
  return { ok: true };
}

export async function bulkArchiveAction(ids: string[]) {
  const user = await requireUser();
  const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
  if (validIds.length === 0) return { ok: false, error: "No applications selected" };

  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  await Application.updateMany(
    { _id: { $in: validIds }, userId },
    { $set: { isArchived: true } }
  );

  await FollowUp.updateMany(
    { userId, applicationId: { $in: validIds }, status: "Pending" },
    { $set: { status: "Cancelled" } }
  );

  revalidatePath("/dashboard");
  revalidatePath("/applications");
  return { ok: true };
}

export async function bulkDeleteAction(ids: string[]) {
  const user = await requireUser();
  const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
  if (validIds.length === 0) return { ok: false, error: "No applications selected" };

  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  await Application.updateMany(
    { _id: { $in: validIds }, userId },
    { $set: { deletedAt: new Date() } }
  );

  await FollowUp.updateMany(
    { userId, applicationId: { $in: validIds }, status: "Pending" },
    { $set: { status: "Cancelled" } }
  );

  revalidatePath("/dashboard");
  revalidatePath("/applications");
  return { ok: true };
}

export async function addApplicationNoteAction(id: string, note: string) {
  const user = await requireUser();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid application ID" };
  }
  const trimmed = note.trim();
  if (!trimmed) return { ok: false, error: "Note cannot be empty" };

  const userId = user._id as mongoose.Types.ObjectId;
  await connectDB();

  const app = await Application.findOne({ _id: id, userId, deletedAt: null });
  if (!app) return { ok: false, error: "Application not found" };

  const timestamp = new Date().toISOString().slice(0, 10);
  app.notes = app.notes
    ? `${app.notes}\n\n[${timestamp}] ${trimmed}`
    : `[${timestamp}] ${trimmed}`;
  await app.save();

  await Activity.create({
    userId,
    applicationId: app._id,
    type: "note_added",
    description: trimmed.slice(0, 140),
  });

  revalidatePath(`/applications/${id}`);
  return { ok: true };
}
