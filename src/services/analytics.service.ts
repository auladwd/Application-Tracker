import mongoose from "mongoose";
import { startOfDay, subDays, endOfDay, startOfMonth, startOfYear } from "date-fns";
import { Application } from "@/models/Application";
import { FollowUp } from "@/models/FollowUp";
import { Interview } from "@/models/Interview";
import { STATUS_CONFIG, type ApplicationStatus } from "@/constants/statuses";
import type { IUserSkill } from "@/models/User";

export type AnalyticsRange =
  | "7d"
  | "30d"
  | "90d"
  | "month"
  | "year"
  | "all"
  | "custom";

export function resolveDateRange(
  range: AnalyticsRange,
  customFrom?: string,
  customTo?: string
): { from: Date | null; to: Date } {
  const now = new Date();
  const to = endOfDay(now);

  switch (range) {
    case "7d":
      return { from: startOfDay(subDays(now, 6)), to };
    case "30d":
      return { from: startOfDay(subDays(now, 29)), to };
    case "90d":
      return { from: startOfDay(subDays(now, 89)), to };
    case "month":
      return { from: startOfMonth(now), to };
    case "year":
      return { from: startOfYear(now), to };
    case "custom": {
      const f = customFrom ? startOfDay(new Date(customFrom)) : null;
      const t = customTo ? endOfDay(new Date(customTo)) : to;
      return { from: f, to: t };
    }
    case "all":
    default:
      return { from: null, to };
  }
}

export async function getDashboardData(userId: mongoose.Types.ObjectId) {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const thirtyDaysAgo = startOfDay(subDays(now, 29));
  const sixtyDaysAgo = startOfDay(subDays(now, 59));
  const ninetyDaysAgo = startOfDay(subDays(now, 89));

  const baseFilter = {
    userId,
    deletedAt: null,
    isArchived: false,
  };

  const submittedStatuses = Object.values(STATUS_CONFIG)
    .filter((s) => s.isSubmitted)
    .map((s) => s.label);

  const activeStatuses = Object.values(STATUS_CONFIG)
    .filter((s) => s.isActive)
    .map((s) => s.label);

  const [
    totalSubmitted,
    prevSubmitted,
    activeCount,
    interviewsScheduledCount,
    offersCount,
    rejectedCount,
    pendingFollowUpsCount,
    todaySubmittedCount,
    statusBreakdown,
    activitySeries,
    recentApplications,
    upcomingInterviews,
    overdueFollowUps,
    dueTodayFollowUps,
    upcomingDeadlines,
    pendingAssessments,
  ] = await Promise.all([
    Application.countDocuments({
      ...baseFilter,
      status: { $in: submittedStatuses },
    }),
    Application.countDocuments({
      ...baseFilter,
      status: { $in: submittedStatuses },
      appliedAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo },
    }),
    Application.countDocuments({
      ...baseFilter,
      status: { $in: activeStatuses },
    }),
    Interview.countDocuments({
      userId,
      status: { $in: ["Scheduled", "Rescheduled"] },
      startAt: { $gte: now },
    }),
    Application.countDocuments({
      ...baseFilter,
      status: { $in: ["Offered", "Accepted", "Joined"] },
    }),
    Application.countDocuments({
      ...baseFilter,
      status: "Rejected",
    }),
    FollowUp.countDocuments({
      userId,
      status: "Pending",
    }),
    Application.countDocuments({
      ...baseFilter,
      status: { $in: submittedStatuses },
      appliedAt: { $gte: todayStart, $lte: todayEnd },
    }),
    Application.aggregate<{ _id: ApplicationStatus; count: number }>([
      { $match: baseFilter },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Application.aggregate<{ _id: string; count: number }>([
      {
        $match: {
          ...baseFilter,
          status: { $in: submittedStatuses },
          appliedAt: { $gte: ninetyDaysAgo, $lte: todayEnd },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$appliedAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Application.find(baseFilter)
      .sort({ createdAt: -1 })
      .limit(5)
      .select("companyName jobTitle status appliedAt createdAt priority")
      .lean(),
    Interview.find({
      userId,
      status: { $in: ["Scheduled", "Rescheduled"] },
      startAt: { $gte: todayStart },
    })
      .sort({ startAt: 1 })
      .limit(5)
      .lean(),
    FollowUp.find({
      userId,
      status: "Pending",
      dueAt: { $lt: todayStart },
    })
      .sort({ dueAt: 1 })
      .limit(8)
      .lean(),
    FollowUp.find({
      userId,
      status: "Pending",
      dueAt: { $gte: todayStart, $lte: todayEnd },
    })
      .sort({ dueAt: 1 })
      .limit(8)
      .lean(),
    Application.find({
      ...baseFilter,
      status: "Saved",
      deadlineAt: { $gte: todayStart, $lte: endOfDay(subDays(now, -7)) },
    })
      .sort({ deadlineAt: 1 })
      .limit(5)
      .select("companyName jobTitle deadlineAt")
      .lean(),
    Application.find({
      ...baseFilter,
      status: "Assessment",
    })
      .sort({ updatedAt: -1 })
      .limit(5)
      .select("companyName jobTitle deadlineAt")
      .lean(),
  ]);

  const current30dSubmitted = await Application.countDocuments({
    ...baseFilter,
    status: { $in: submittedStatuses },
    appliedAt: { $gte: thirtyDaysAgo, $lte: todayEnd },
  });

  return {
    summary: {
      totalSubmitted,
      current30dSubmitted,
      prev30dSubmitted: prevSubmitted,
      activeCount,
      interviewsScheduledCount,
      offersCount,
      pendingFollowUpsCount,
      rejectedCount,
      todaySubmittedCount,
    },
    statusBreakdown: statusBreakdown.map((item) => ({
      status: item._id,
      count: item.count,
      color: STATUS_CONFIG[item._id]?.chartColor ?? "#64748b",
    })),
    activitySeries: activitySeries.map((item) => ({
      date: item._id,
      count: item.count,
    })),
    recentApplications: recentApplications.map((a) => ({
      _id: a._id.toString(),
      companyName: a.companyName,
      jobTitle: a.jobTitle,
      status: a.status,
      priority: a.priority,
      appliedAt: a.appliedAt ? new Date(a.appliedAt).toISOString() : null,
      createdAt: new Date(a.createdAt).toISOString(),
    })),
    upcomingInterviews: upcomingInterviews.map((iv) => ({
      _id: iv._id.toString(),
      applicationId: iv.applicationId.toString(),
      companyName: iv.companyName,
      jobTitle: iv.jobTitle,
      type: iv.type,
      round: iv.round,
      startAt: new Date(iv.startAt).toISOString(),
      endAt: new Date(iv.endAt).toISOString(),
      meetingUrl: iv.meetingUrl || "",
    })),
    tasks: {
      overdueFollowUps: overdueFollowUps.map((f) => ({
        _id: f._id.toString(),
        applicationId: f.applicationId.toString(),
        companyName: f.companyName,
        jobTitle: f.jobTitle,
        type: f.type,
        dueAt: new Date(f.dueAt).toISOString(),
        method: f.method,
      })),
      dueTodayFollowUps: dueTodayFollowUps.map((f) => ({
        _id: f._id.toString(),
        applicationId: f.applicationId.toString(),
        companyName: f.companyName,
        jobTitle: f.jobTitle,
        type: f.type,
        dueAt: new Date(f.dueAt).toISOString(),
        method: f.method,
      })),
      upcomingDeadlines: upcomingDeadlines.map((d) => ({
        _id: d._id.toString(),
        companyName: d.companyName,
        jobTitle: d.jobTitle,
        deadlineAt: d.deadlineAt ? new Date(d.deadlineAt).toISOString() : null,
      })),
      pendingAssessments: pendingAssessments.map((a) => ({
        _id: a._id.toString(),
        companyName: a.companyName,
        jobTitle: a.jobTitle,
        deadlineAt: a.deadlineAt ? new Date(a.deadlineAt).toISOString() : null,
      })),
    },
  };
}

export async function getAnalyticsData({
  userId,
  range,
  customFrom,
  customTo,
  userSkills = [],
}: {
  userId: mongoose.Types.ObjectId;
  range: AnalyticsRange;
  customFrom?: string;
  customTo?: string;
  userSkills?: IUserSkill[];
}) {
  const { from, to } = resolveDateRange(range, customFrom, customTo);

  const submittedStatuses = Object.values(STATUS_CONFIG)
    .filter((s) => s.isSubmitted)
    .map((s) => s.label);
  const activeStatuses = Object.values(STATUS_CONFIG)
    .filter((s) => s.isActive)
    .map((s) => s.label);

  const dateFilter = from ? { $gte: from, $lte: to } : { $lte: to };

  const submittedMatch: Record<string, unknown> = {
    userId,
    deletedAt: null,
    status: { $in: submittedStatuses },
    appliedAt: dateFilter,
  };

  const savedMatch: Record<string, unknown> = {
    userId,
    deletedAt: null,
    status: "Saved",
    ...(from ? { createdAt: { $gte: from, $lte: to } } : {}),
  };

  const [
    submittedApps,
    savedCount,
    followUpStats,
    trendSeries,
    sourceStats,
    workModeStats,
    skillStats,
    followUpTrends,
  ] = await Promise.all([
    Application.find(submittedMatch)
      .select(
        "status hadResponse hadInterview hadOffer appliedAt firstResponseAt jobSource workMode requiredSkills"
      )
      .lean(),
    Application.countDocuments(savedMatch),
    FollowUp.aggregate<{ _id: string; count: number }>([
      {
        $match: {
          userId,
          ...(from ? { dueAt: { $gte: from, $lte: to } } : {}),
        },
      },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Application.aggregate<{ _id: string; count: number }>([
      { $match: submittedMatch },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$appliedAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Application.aggregate<{
      _id: string;
      total: number;
      responses: number;
      interviews: number;
      offers: number;
    }>([
      { $match: submittedMatch },
      {
        $group: {
          _id: { $ifNull: ["$jobSource", "Other"] },
          total: { $sum: 1 },
          responses: { $sum: { $cond: ["$hadResponse", 1, 0] } },
          interviews: { $sum: { $cond: ["$hadInterview", 1, 0] } },
          offers: { $sum: { $cond: ["$hadOffer", 1, 0] } },
        },
      },
      { $sort: { total: -1 } },
    ]),
    Application.aggregate<{ _id: string; count: number }>([
      { $match: submittedMatch },
      {
        $group: {
          _id: { $ifNull: ["$workMode", "Remote"] },
          count: { $sum: 1 },
        },
      },
    ]),
    Application.aggregate<{ _id: string; count: number }>([
      {
        $match: {
          userId,
          deletedAt: null,
          ...(from ? { createdAt: { $gte: from, $lte: to } } : {}),
        },
      },
      { $unwind: "$requiredSkills" },
      {
        $group: {
          _id: "$requiredSkills",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 15 },
    ]),
    FollowUp.aggregate<{ _id: string; completed: number; total: number }>([
      {
        $match: {
          userId,
          ...(from ? { dueAt: { $gte: from, $lte: to } } : {}),
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$dueAt" } },
          completed: {
            $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
          },
          total: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const totalSubmitted = submittedApps.length;
  const activeApplications = submittedApps.filter((a) =>
    activeStatuses.includes(a.status as ApplicationStatus)
  ).length;
  const responsesReceived = submittedApps.filter((a) => a.hadResponse).length;
  const interviewInvitations = submittedApps.filter((a) => a.hadInterview).length;
  const jobOffers = submittedApps.filter((a) => a.hadOffer).length;
  const rejections = submittedApps.filter((a) => a.status === "Rejected").length;

  const responseRate =
    totalSubmitted > 0 ? Math.round((responsesReceived / totalSubmitted) * 1000) / 10 : 0;
  const interviewRate =
    totalSubmitted > 0 ? Math.round((interviewInvitations / totalSubmitted) * 1000) / 10 : 0;
  const offerRate =
    totalSubmitted > 0 ? Math.round((jobOffers / totalSubmitted) * 1000) / 10 : 0;

  const responseDurations = submittedApps
    .filter((a) => a.appliedAt && a.firstResponseAt)
    .map((a) => {
      const diffMs =
        new Date(a.firstResponseAt!).getTime() - new Date(a.appliedAt!).getTime();
      return Math.max(0, diffMs / (1000 * 60 * 60 * 24));
    });
  const avgResponseDays =
    responseDurations.length > 0
      ? Math.round(
          (responseDurations.reduce((acc, v) => acc + v, 0) / responseDurations.length) * 10
        ) / 10
      : 0;

  const completedFu = followUpStats.find((s) => s._id === "Completed")?.count ?? 0;
  const pendingFu = followUpStats.find((s) => s._id === "Pending")?.count ?? 0;
  const totalActionableFu = completedFu + pendingFu;
  const followUpCompletionRate =
    totalActionableFu > 0
      ? Math.round((completedFu / totalActionableFu) * 1000) / 10
      : 0;

  const statusMap = new Map<string, number>();
  for (const app of submittedApps) {
    statusMap.set(app.status, (statusMap.get(app.status) ?? 0) + 1);
  }
  const statusDistribution = Array.from(statusMap.entries()).map(([status, count]) => ({
    status,
    count,
    color: STATUS_CONFIG[status as ApplicationStatus]?.chartColor ?? "#64748b",
  }));

  const userSkillSet = new Set(userSkills.map((s) => s.name.toLowerCase()));
  const totalJobsWithSkills = await Application.countDocuments({
    userId,
    deletedAt: null,
    requiredSkills: { $exists: true, $ne: [] },
    ...(from ? { createdAt: { $gte: from, $lte: to } } : {}),
  });

  const skillsAnalysis = skillStats.map((s) => ({
    skill: s._id,
    count: s.count,
    demandPercentage:
      totalJobsWithSkills > 0
        ? Math.round((s.count / totalJobsWithSkills) * 1000) / 10
        : 0,
    inUserProfile: userSkillSet.has(s._id.toLowerCase()),
  }));

  return {
    metrics: {
      totalSubmitted,
      activeApplications,
      savedCount,
      responsesReceived,
      interviewInvitations,
      jobOffers,
      rejections,
      responseRate,
      interviewRate,
      offerRate,
      avgResponseDays,
      followUpCompletionRate,
    },
    funnel: [
      { stage: "Submitted", count: totalSubmitted },
      { stage: "Responses", count: responsesReceived },
      { stage: "Interviews", count: interviewInvitations },
      { stage: "Offers", count: jobOffers },
    ],
    trends: trendSeries.map((t) => ({ date: t._id, count: t.count })),
    statusDistribution,
    sourcePerformance: sourceStats.map((s) => ({
      source: s._id,
      total: s.total,
      responses: s.responses,
      interviews: s.interviews,
      offers: s.offers,
      interviewRate: s.total > 0 ? Math.round((s.interviews / s.total) * 100) : 0,
    })),
    workModeBreakdown: workModeStats.map((w) => ({
      workMode: w._id,
      count: w.count,
    })),
    skillsAnalysis,
    skillsSampleSize: totalJobsWithSkills,
    followUpTrends: followUpTrends.map((f) => ({
      date: f._id,
      completed: f.completed,
      total: f.total,
    })),
  };
}
