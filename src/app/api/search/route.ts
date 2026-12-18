import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import { requireApiUser } from "@/lib/auth-helpers";
import { Application } from "@/models/Application";
import { Contact } from "@/models/Contact";
import { escapeRegex } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();

    if (!q) {
      return NextResponse.json({ applications: [], contacts: [] });
    }

    await connectDB();
    const regex = new RegExp(escapeRegex(q), "i");

    const [applications, contacts] = await Promise.all([
      Application.find({
        userId: user._id,
        deletedAt: null,
        $or: [{ companyName: regex }, { jobTitle: regex }, { location: regex }],
      })
        .sort({ updatedAt: -1 })
        .limit(8)
        .select("companyName jobTitle status")
        .lean(),
      Contact.find({
        userId: user._id,
        $or: [{ fullName: regex }, { company: regex }, { email: regex }],
      })
        .limit(5)
        .select("fullName company designation")
        .lean(),
    ]);

    return NextResponse.json({
      applications: applications.map((a) => ({
        _id: a._id.toString(),
        companyName: a.companyName,
        jobTitle: a.jobTitle,
        status: a.status,
      })),
      contacts: contacts.map((c) => ({
        _id: c._id.toString(),
        fullName: c.fullName,
        company: c.company,
        designation: c.designation || "",
      })),
    });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
