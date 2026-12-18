import React from "react";
import mongoose from "mongoose";
import { requireUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/db/connect";
import {
  getAnalyticsData,
  type AnalyticsRange,
} from "@/services/analytics.service";
import { AnalyticsClient } from "@/components/analytics/analytics-client";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  await connectDB();

  const range = (params.range as AnalyticsRange) || "30d";
  const data = await getAnalyticsData({
    userId: user._id as mongoose.Types.ObjectId,
    range,
    customFrom: params.from,
    customTo: params.to,
    userSkills: user.skills || [],
  });

  return (
    <AnalyticsClient
      range={range}
      userSkills={(user.skills || []).map((s) => ({
        name: s.name,
        level: s.level,
      }))}
      data={data}
    />
  );
}
