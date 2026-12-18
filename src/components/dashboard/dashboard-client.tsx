"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gift,
  Plus,
  Send,
  Sparkles,
  Target,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ApplicationFormDialog } from "@/components/applications/application-form-dialog";
import {
  completeFollowUpAction,
  snoozeFollowUpAction,
} from "@/actions/followup.actions";
import { formatInTimeZone } from "date-fns-tz";
import { formatDateInTz, formatDateTimeInTz, getInitials, isSafeUrl } from "@/lib/utils";

interface DashboardProps {
  userName: string;
  timezone: string;
  dateFormat: string;
  dailyGoal: number;
  defaultCurrency: string;
  data: {
    summary: {
      totalSubmitted: number;
      current30dSubmitted: number;
      prev30dSubmitted: number;
      activeCount: number;
      interviewsScheduledCount: number;
      offersCount: number;
      pendingFollowUpsCount: number;
      rejectedCount: number;
      todaySubmittedCount: number;
    };
    statusBreakdown: Array<{ status: string; count: number; color: string }>;
    activitySeries: Array<{ date: string; count: number }>;
    recentApplications: Array<{
      _id: string;
      companyName: string;
      jobTitle: string;
      status: string;
      priority: string;
      appliedAt: string | null;
      createdAt: string;
    }>;
    upcomingInterviews: Array<{
      _id: string;
      applicationId: string;
      companyName: string;
      jobTitle: string;
      type: string;
      round: string;
      startAt: string;
      endAt: string;
      meetingUrl: string;
    }>;
    tasks: {
      overdueFollowUps: Array<{
        _id: string;
        applicationId: string;
        companyName: string;
        jobTitle: string;
        type: string;
        dueAt: string;
        method: string;
      }>;
      dueTodayFollowUps: Array<{
        _id: string;
        applicationId: string;
        companyName: string;
        jobTitle: string;
        type: string;
        dueAt: string;
        method: string;
      }>;
      upcomingDeadlines: Array<{
        _id: string;
        companyName: string;
        jobTitle: string;
        deadlineAt: string | null;
      }>;
      pendingAssessments: Array<{
        _id: string;
        companyName: string;
        jobTitle: string;
        deadlineAt: string | null;
      }>;
    };
  };
}

export function DashboardClient({
  userName,
  timezone,
  dateFormat,
  dailyGoal,
  defaultCurrency,
  data,
}: DashboardProps) {
  const router = useRouter();
  const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(30);
  const [addOpen, setAddOpen] = useState(false);

  const greeting = useMemo(() => {
    let hour = 12;
    try {
      hour = Number(formatInTimeZone(new Date(), timezone, "H"));
    } catch {
      hour = new Date().getUTCHours();
    }
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  }, [timezone]);

  const firstName = userName.split(" ")[0] || userName;
  const todayFollowUpCount =
    data.tasks.overdueFollowUps.length + data.tasks.dueTodayFollowUps.length;
  const todayKey = formatDateInTz(new Date(), timezone, "yyyy-MM-dd");
  const todayInterviewCount = data.upcomingInterviews.filter(
    (iv) => formatDateInTz(iv.startAt, timezone, "yyyy-MM-dd") === todayKey
  ).length;

  const filteredActivity = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - rangeDays);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    return data.activitySeries.filter((d) => d.date >= cutoffStr);
  }, [data.activitySeries, rangeDays]);

  const goalPct = Math.min(
    100,
    Math.round((data.summary.todaySubmittedCount / Math.max(1, dailyGoal)) * 100)
  );

  const delta30d =
    data.summary.current30dSubmitted - data.summary.prev30dSubmitted;

  const summaryCards = [
    {
      title: "Total Submitted",
      value: data.summary.totalSubmitted,
      sub:
        delta30d >= 0
          ? `+${delta30d} vs previous 30d`
          : `${delta30d} vs previous 30d`,
      icon: Send,
      href: "/applications",
      color: "text-primary bg-primary/10",
    },
    {
      title: "Active Applications",
      value: data.summary.activeCount,
      sub: "In progress",
      icon: Briefcase,
      href: "/applications?quick=active",
      color: "text-info bg-info/10",
    },
    {
      title: "Interviews Scheduled",
      value: data.summary.interviewsScheduledCount,
      sub: "Upcoming sessions",
      icon: UserCheck,
      href: "/interviews",
      color: "text-accent bg-accent/10",
    },
    {
      title: "Job Offers",
      value: data.summary.offersCount,
      sub: "Offered / Accepted",
      icon: Gift,
      href: "/applications?quick=offers",
      color: "text-success bg-success/10",
    },
    {
      title: "Pending Follow-ups",
      value: data.summary.pendingFollowUpsCount,
      sub: `${data.tasks.overdueFollowUps.length} overdue`,
      icon: CalendarClock,
      href: "/follow-ups",
      color: "text-warning bg-warning/10",
    },
    {
      title: "Rejected",
      value: data.summary.rejectedCount,
      sub: "Closed applications",
      icon: XCircle,
      href: "/applications?status=Rejected",
      color: "text-danger bg-danger/10",
    },
  ];

  async function handleCompleteFollowUp(id: string) {
    const res = await completeFollowUpAction(id, false, true);
    if (res.ok) {
      toast.success("Follow-up marked completed");
      router.refresh();
    }
  }

  async function handleSnoozeFollowUp(id: string, days: number) {
    const res = await snoozeFollowUpAction(id, days);
    if (res.ok) {
      toast.success(`Snoozed for ${days} day${days > 1 ? "s" : ""}`);
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            {formatDateInTz(new Date(), timezone, "EEEE, dd MMM yyyy")}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            {greeting}, {firstName}
          </h2>
          <p className="text-sm text-muted-foreground">
            You have{" "}
            <span className="font-medium text-foreground">
              {todayFollowUpCount} follow-up{todayFollowUpCount === 1 ? "" : "s"}
            </span>{" "}
            requiring attention and{" "}
            <span className="font-medium text-foreground">
              {todayInterviewCount} interview{todayInterviewCount === 1 ? "" : "s"}
            </span>{" "}
            scheduled today.
          </p>
        </div>

        <Button onClick={() => setAddOpen(true)} className="shrink-0">
          <Plus className="h-4 w-4" />
          Add Application
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {summaryCards.map((card) => (
          <Link key={card.title} href={card.href} className="group block">
            <Card className="h-full transition-colors hover:border-primary/50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    {card.title}
                  </span>
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${card.color}`}
                  >
                    <card.icon className="h-3.5 w-3.5" />
                  </div>
                </div>
                <p className="mt-2 text-2xl font-semibold tracking-tight">
                  {card.value}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground truncate">
                  {card.sub}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Daily Application Goal */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-medium">
                Daily Application Goal ({data.summary.todaySubmittedCount} /{" "}
                {dailyGoal})
              </p>
              <p className="text-xs text-muted-foreground">
                {goalPct >= 100
                  ? "Daily goal achieved! Great momentum."
                  : `${dailyGoal - data.summary.todaySubmittedCount} more application(s) to hit today's target.`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 sm:w-64">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <span className="text-xs font-semibold tabular-nums">{goalPct}%</span>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>Application Activity</CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Submitted applications over time
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
              {([7, 30, 90] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setRangeDays(d)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                    rangeDays === d
                      ? "bg-surface text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            {filteredActivity.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No submitted applications in the last {rangeDays} days.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={filteredActivity}>
                  <defs>
                    <linearGradient id="applyFlowArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    width={28}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--border)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Applications"
                    stroke="#4F46E5"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#applyFlowArea)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Status Distribution</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Breakdown across all active & closed roles
            </p>
          </CardHeader>
          <CardContent className="h-64 flex flex-col justify-between">
            {data.statusBreakdown.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                Add your first application to see status distribution.
              </div>
            ) : (
              <>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.statusBreakdown}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={42}
                        outerRadius={68}
                        paddingAngle={2}
                      >
                        {data.statusBreakdown.map((entry) => (
                          <Cell key={entry.status} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: "var(--surface)",
                          borderColor: "var(--border)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                  {data.statusBreakdown.slice(0, 6).map((item) => (
                    <div key={item.status} className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-muted-foreground">
                        {item.status} ({item.count})
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Today's Tasks & Upcoming Interviews */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Today&apos;s Tasks</CardTitle>
            <Link
              href="/follow-ups"
              className="text-xs font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.tasks.overdueFollowUps.length === 0 &&
            data.tasks.dueTodayFollowUps.length === 0 &&
            data.tasks.upcomingDeadlines.length === 0 &&
            data.tasks.pendingAssessments.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="All caught up"
                description="No overdue follow-ups, deadlines, or pending assessments right now."
                className="py-8"
              />
            ) : (
              <>
                {data.tasks.overdueFollowUps.map((fu) => (
                  <div
                    key={fu._id}
                    className="flex flex-col gap-2 rounded-lg border border-danger/30 bg-danger/5 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-danger">
                        Overdue Follow-up · {fu.companyName}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {fu.jobTitle} ({fu.type})
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSnoozeFollowUp(fu._id, 1)}
                      >
                        Snooze 1d
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleCompleteFollowUp(fu._id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Done
                      </Button>
                    </div>
                  </div>
                ))}

                {data.tasks.dueTodayFollowUps.map((fu) => (
                  <div
                    key={fu._id}
                    className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">
                        Due Today · {fu.companyName}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {fu.jobTitle} ({fu.type})
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSnoozeFollowUp(fu._id, 3)}
                      >
                        Snooze 3d
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleCompleteFollowUp(fu._id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Done
                      </Button>
                    </div>
                  </div>
                ))}

                {data.tasks.upcomingDeadlines.map((d) => (
                  <Link
                    key={d._id}
                    href={`/applications/${d._id}`}
                    className="flex items-center justify-between rounded-lg border border-border p-3 hover:bg-surface-elevated"
                  >
                    <div>
                      <p className="text-xs font-medium">
                        Deadline: {d.companyName} – {d.jobTitle}
                      </p>
                      <p className="text-[11px] text-warning">
                        Due {formatDateInTz(d.deadlineAt, timezone, dateFormat)}
                      </p>
                    </div>
                    <Clock className="h-4 w-4 text-warning shrink-0" />
                  </Link>
                ))}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Upcoming Interviews</CardTitle>
            <Link
              href="/interviews"
              className="text-xs font-medium text-primary hover:underline"
            >
              Manage
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.upcomingInterviews.length === 0 ? (
              <EmptyState
                icon={UserCheck}
                title="No upcoming interviews"
                description="Scheduled interviews will appear here with quick meeting links."
                className="py-8"
              />
            ) : (
              data.upcomingInterviews.map((iv) => (
                <div
                  key={iv._id}
                  className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {iv.companyName} – {iv.jobTitle}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {iv.type} ({iv.round}) ·{" "}
                      {formatDateTimeInTz(iv.startAt, timezone)}
                    </p>
                  </div>
                  {iv.meetingUrl && isSafeUrl(iv.meetingUrl) && (
                    <Button size="sm" asChild className="shrink-0">
                      <a
                        href={iv.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Join <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Applications */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Applications</CardTitle>
          <Link
            href="/applications"
            className="text-xs font-medium text-primary hover:underline"
          >
            View all applications
          </Link>
        </CardHeader>
        <CardContent>
          {data.recentApplications.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No applications yet"
              description="Add your first job application to start tracking your career pipeline."
              action={
                <Button size="sm" onClick={() => setAddOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add Application
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-border">
              {data.recentApplications.map((app) => (
                <Link
                  key={app._id}
                  href={`/applications/${app._id}`}
                  className="flex items-center justify-between gap-3 py-3 hover:bg-surface-elevated/60 rounded-lg px-2 -mx-2 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
                      {getInitials(app.companyName)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {app.jobTitle}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {app.companyName} ·{" "}
                        {formatDateInTz(
                          app.appliedAt || app.createdAt,
                          timezone,
                          dateFormat
                        )}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={app.status} />
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ApplicationFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        defaultCurrency={defaultCurrency}
      />
    </div>
  );
}
