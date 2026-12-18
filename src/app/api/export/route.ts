import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import { requireApiUser } from "@/lib/auth-helpers";
import { Application } from "@/models/Application";
import { Contact } from "@/models/Contact";
import { DocumentItem } from "@/models/Document";
import { FollowUp } from "@/models/FollowUp";
import { Interview } from "@/models/Interview";
import { sanitizeCsvCell } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") || "csv";
    const statusFilter = searchParams.get("status");

    await connectDB();
    const query: Record<string, unknown> = {
      userId: user._id,
      deletedAt: null,
    };
    if (statusFilter && statusFilter !== "all") {
      query.status = { $in: statusFilter.split(",") };
    }

    const applications = await Application.find(query)
      .sort({ createdAt: -1 })
      .lean();

    if (format === "json") {
      const [contacts, documents, followUps, interviews] = await Promise.all([
        Contact.find({ userId: user._id }).lean(),
        DocumentItem.find({ userId: user._id, deletedAt: null }).lean(),
        FollowUp.find({ userId: user._id }).lean(),
        Interview.find({ userId: user._id }).lean(),
      ]);

      const payload = {
        exportedAt: new Date().toISOString(),
        version: "1.0",
        applications,
        contacts,
        documents,
        followUps,
        interviews,
      };

      return new NextResponse(JSON.stringify(payload, null, 2), {
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": `attachment; filename="applyflow-backup-${new Date().toISOString().slice(0, 10)}.json"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const headers = [
      "Company Name",
      "Job Title",
      "Status",
      "Priority",
      "Applied Date",
      "Location",
      "Work Mode",
      "Job Type",
      "Job Source",
      "Expected Salary",
      "Offered Salary",
      "Currency",
      "Job URL",
      "Required Skills",
      "Notes",
    ];

    const rows = applications.map((app) => [
      sanitizeCsvCell(app.companyName),
      sanitizeCsvCell(app.jobTitle),
      sanitizeCsvCell(app.status),
      sanitizeCsvCell(app.priority),
      sanitizeCsvCell(
        app.appliedAt ? new Date(app.appliedAt).toISOString().slice(0, 10) : ""
      ),
      sanitizeCsvCell(app.location || ""),
      sanitizeCsvCell(app.workMode || ""),
      sanitizeCsvCell(app.jobType || ""),
      sanitizeCsvCell(app.jobSource || ""),
      sanitizeCsvCell(app.expectedSalary ?? ""),
      sanitizeCsvCell(app.offeredSalary ?? ""),
      sanitizeCsvCell(app.salaryCurrency || "BDT"),
      sanitizeCsvCell(app.jobUrl || ""),
      sanitizeCsvCell((app.requiredSkills || []).join("; ")),
      sanitizeCsvCell(app.notes || ""),
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="applyflow-applications-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
