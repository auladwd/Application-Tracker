import React from "react";
import { requireUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/db/connect";
import { FollowUp } from "@/models/FollowUp";
import { Interview } from "@/models/Interview";
import { Notification } from "@/models/Notification";
import { syncInAppNotifications } from "@/services/notification.service";
import { AppShell } from "@/components/layout/app-shell";
import { startOfDay } from "date-fns";

export const dynamic = "force-dynamic";

export default async function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  await connectDB();

  await syncInAppNotifications(user);

  const now = new Date();
  const todayStart = startOfDay(now);

  const [overdueFollowUpsCount, upcomingInterviewsCount, notifications] =
    await Promise.all([
      FollowUp.countDocuments({
        userId: user._id,
        status: "Pending",
        dueAt: { $lt: todayStart },
      }),
      Interview.countDocuments({
        userId: user._id,
        status: { $in: ["Scheduled", "Rescheduled"] },
        startAt: { $gte: now },
      }),
      Notification.find({ userId: user._id })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
    ]);

  return (
    <AppShell
      user={{
        name: user.name,
        email: user.email,
        image: user.image,
        defaultCurrency: user.preferences?.currency || "BDT",
      }}
      overdueFollowUpsCount={overdueFollowUpsCount}
      upcomingInterviewsCount={upcomingInterviewsCount}
      notifications={notifications.map((n) => ({
        _id: n._id.toString(),
        type: n.type,
        title: n.title,
        message: n.message,
        link: n.link || "/dashboard",
        readAt: n.readAt ? new Date(n.readAt).toISOString() : null,
        createdAt: new Date(n.createdAt).toISOString(),
      }))}
    >
      {children}
    </AppShell>
  );
}
