import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { requireApiUser } from "@/lib/auth-helpers";
import { Application } from "@/models/Application";
import { Activity } from "@/models/Activity";
import { applicationSchema } from "@/lib/validation/application";
import { normalizeJobUrl, parseDateOnly } from "@/lib/utils";
import { findDuplicateApplications } from "@/services/duplicate.service";
import { STATUS_CONFIG } from "@/constants/statuses";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await request.json();
    const rows: unknown[] = Array.isArray(body?.rows) ? body.rows : [];
    const skipDuplicates = body?.skipDuplicates !== false;

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "No rows provided for import." },
        { status: 400 }
      );
    }

    if (rows.length > 500) {
      return NextResponse.json(
        { error: "Maximum 500 rows per import." },
        { status: 400 }
      );
    }

    await connectDB();
    const userId = user._id as mongoose.Types.ObjectId;

    let imported = 0;
    let skipped = 0;
    const errors: Array<{ row: number; message: string }> = [];

    for (let i = 0; i < rows.length; i++) {
      const raw = (rows[i] ?? {}) as Record<string, unknown>;
      const cleaned: Record<string, unknown> = { ...raw };
      for (const k of ["status", "workMode", "jobType", "jobSource", "priority", "salaryCurrency", "salaryPeriod"]) {
        if (cleaned[k] === "" || cleaned[k] === null) {
          delete cleaned[k];
        }
      }
      const parsed = applicationSchema.safeParse(cleaned);
      if (!parsed.success) {
        errors.push({
          row: i + 1,
          message: parsed.error.issues[0]?.message || "Invalid row data",
        });
        continue;
      }

      const data = parsed.data;
      if (skipDuplicates) {
        const dupes = await findDuplicateApplications({
          userId,
          companyName: data.companyName,
          jobTitle: data.jobTitle,
          jobUrl: data.jobUrl,
          jobRefId: data.jobRefId,
        });
        if (dupes.length > 0) {
          skipped++;
          continue;
        }
      }

      const cfg = STATUS_CONFIG[data.status];
      const app = await Application.create({
        userId,
        companyName: data.companyName,
        jobTitle: data.jobTitle,
        jobUrl: data.jobUrl,
        normalizedJobUrl: normalizeJobUrl(data.jobUrl),
        location: data.location,
        workMode: data.workMode,
        jobType: data.jobType,
        jobSource: data.jobSource,
        priority: data.priority,
        status: data.status,
        appliedAt: cfg.isSubmitted
          ? parseDateOnly(data.appliedAt) ?? new Date()
          : null,
        expectedSalary: data.expectedSalary ?? null,
        salaryCurrency: data.salaryCurrency,
        requiredSkills: data.requiredSkills,
        notes: data.notes,
        hadResponse: cfg.countsAsResponse,
        hadInterview: cfg.countsAsInterview,
        hadOffer: cfg.countsAsOffer,
      });

      await Activity.create({
        userId,
        applicationId: app._id,
        type: "created",
        description: `Imported ${data.jobTitle} at ${data.companyName}`,
        newValue: data.status,
      });

      imported++;
    }

    return NextResponse.json({
      ok: true,
      imported,
      skipped,
      failed: errors.length,
      errors: errors.slice(0, 25),
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Import failed" }, { status: 500 });
  }
}
