import { NextResponse } from "next/server";
import { endOfDay, startOfDay } from "date-fns";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/models/User";
import { FollowUp } from "@/models/FollowUp";
import { Interview } from "@/models/Interview";
import { ReminderLog } from "@/models/Notification";
import { sendEmail } from "@/lib/email/resend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const todayKey = now.toISOString().slice(0, 10);

  const users = await User.find({
    "preferences.notificationPrefs.emailReminders": true,
  }).lean();

  let sentCount = 0;
  let skippedCount = 0;

  for (const user of users) {
    const dedupeKey = `daily_digest_${user._id.toString()}_${todayKey}`;
    const alreadySent = await ReminderLog.findOne({ dedupeKey }).lean();
    if (alreadySent) {
      skippedCount++;
      continue;
    }

    const [dueFollowUps, upcomingInterviews] = await Promise.all([
      FollowUp.find({
        userId: user._id,
        status: "Pending",
        dueAt: { $lte: todayEnd },
      })
        .limit(10)
        .lean(),
      Interview.find({
        userId: user._id,
        status: { $in: ["Scheduled", "Rescheduled"] },
        startAt: { $gte: todayStart, $lte: todayEnd },
      })
        .limit(10)
        .lean(),
    ]);

    if (dueFollowUps.length === 0 && upcomingInterviews.length === 0) {
      continue;
    }

    const fuList = dueFollowUps
      .map((f) => `<li><strong>${f.companyName}</strong> – ${f.jobTitle} (${f.type})</li>`)
      .join("");
    const ivList = upcomingInterviews
      .map((i) => `<li><strong>${i.companyName}</strong> – ${i.jobTitle} (${i.type})</li>`)
      .join("");

    const html = `
      <h2>ApplyFlow Daily Reminder (${todayKey})</h2>
      <p>Hi ${user.name}, here is your job search summary for today:</p>
      ${dueFollowUps.length > 0 ? `<h3>Follow-ups Due / Overdue (${dueFollowUps.length})</h3><ul>${fuList}</ul>` : ""}
      ${upcomingInterviews.length > 0 ? `<h3>Today's Interviews (${upcomingInterviews.length})</h3><ul>${ivList}</ul>` : ""}
      <p><a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/dashboard">Open ApplyFlow Dashboard</a></p>
    `;

    const result = await sendEmail({
      to: user.email,
      subject: `ApplyFlow Daily Reminder: ${dueFollowUps.length} follow-up(s), ${upcomingInterviews.length} interview(s)`,
      html,
    });

    await ReminderLog.create({
      userId: user._id,
      dedupeKey,
      channel: "email",
      status: result.ok ? "sent" : "failed",
      error: result.error || "",
    }).catch(() => null);

    if (result.ok) sentCount++;
  }

  return NextResponse.json({
    ok: true,
    processedUsers: users.length,
    sentCount,
    skippedCount,
  });
}
