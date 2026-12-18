import React from "react";
import mongoose from "mongoose";
import { requireUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/db/connect";
import { getDashboardData } from "@/services/analytics.service";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  await connectDB();

  const data = await getDashboardData(user._id as mongoose.Types.ObjectId);

  return (
    <DashboardClient
      userName={user.name}
      timezone={user.preferences?.timezone || "Asia/Dhaka"}
      dateFormat={user.preferences?.dateFormat || "dd MMM yyyy"}
      dailyGoal={user.preferences?.dailyGoal || 5}
      defaultCurrency={user.preferences?.currency || "BDT"}
      data={data}
    />
  );
}
