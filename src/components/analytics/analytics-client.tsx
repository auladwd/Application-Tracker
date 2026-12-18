"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";
import {
  SKILL_PROFICIENCY_LEVELS,
  SUGGESTED_DEVOPS_SKILLS,
  type SkillProficiency,
} from "@/constants/skills";
import { updateUserSkillsAction } from "@/actions/settings.actions";

interface AnalyticsProps {
  range: string;
  userSkills: Array<{ name: string; level: SkillProficiency }>;
  data: {
    metrics: {
      totalSubmitted: number;
      activeApplications: number;
      savedCount: number;
      responsesReceived: number;
      interviewInvitations: number;
      jobOffers: number;
      rejections: number;
      responseRate: number;
      interviewRate: number;
      offerRate: number;
      avgResponseDays: number;
      followUpCompletionRate: number;
    };
    funnel: Array<{ stage: string; count: number }>;
    trends: Array<{ date: string; count: number }>;
    statusDistribution: Array<{ status: string; count: number; color: string }>;
    sourcePerformance: Array<{
      source: string;
      total: number;
      responses: number;
      interviews: number;
      offers: number;
      interviewRate: number;
    }>;
    workModeBreakdown: Array<{ workMode: string; count: number }>;
    skillsAnalysis: Array<{
      skill: string;
      count: number;
      demandPercentage: number;
      inUserProfile: boolean;
    }>;
    skillsSampleSize: number;
    followUpTrends: Array<{ date: string; completed: number; total: number }>;
  };
}

export function AnalyticsClient({ range, userSkills, data }: AnalyticsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [skills, setSkills] = useState(userSkills);
  const [newSkill, setNewSkill] = useState("");
  const [newLevel, setNewLevel] = useState<SkillProficiency>("Intermediate");
  const [customFrom, setCustomFrom] = useState(searchParams.get("from") || "");
  const [customTo, setCustomTo] = useState(searchParams.get("to") || "");

  function setRange(nextRange: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("range", nextRange);
    if (nextRange !== "custom") {
      params.delete("from");
      params.delete("to");
    }
    router.push(`/analytics?${params.toString()}`);
  }

  async function saveSkills(next: typeof skills) {
    setSkills(next);
    const res = await updateUserSkillsAction(next);
    if (res.ok) {
      toast.success("Skill profile updated");
      router.refresh();
    }
  }

  function addSkill(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.info("Skill already in your profile");
      return;
    }
    const next = [...skills, { name: trimmed, level: newLevel }];
    setNewSkill("");
    saveSkills(next);
  }

  const metricCards = [
    { label: "Submitted", value: data.metrics.totalSubmitted, accent: "from-indigo-500 to-violet-500", text: "text-indigo-600 dark:text-indigo-400" },
    { label: "Active", value: data.metrics.activeApplications, accent: "from-sky-500 to-blue-500", text: "text-sky-600 dark:text-sky-400" },
    { label: "Saved", value: data.metrics.savedCount, accent: "from-slate-500 to-zinc-500", text: "text-foreground" },
    { label: "Responses", value: data.metrics.responsesReceived, accent: "from-cyan-500 to-teal-500", text: "text-cyan-600 dark:text-cyan-400" },
    { label: "Interviews", value: data.metrics.interviewInvitations, accent: "from-violet-500 to-fuchsia-500", text: "text-violet-600 dark:text-violet-400" },
    { label: "Offers", value: data.metrics.jobOffers, accent: "from-emerald-500 to-teal-500", text: "text-emerald-600 dark:text-emerald-400" },
    { label: "Response Rate", value: `${data.metrics.responseRate}%`, accent: "from-blue-500 to-indigo-500", text: "text-blue-600 dark:text-blue-400" },
    { label: "Interview Rate", value: `${data.metrics.interviewRate}%`, accent: "from-purple-500 to-pink-500", text: "text-purple-600 dark:text-purple-400" },
    { label: "Offer Rate", value: `${data.metrics.offerRate}%`, accent: "from-emerald-500 to-green-500", text: "text-emerald-600 dark:text-emerald-400" },
    { label: "Avg Response", value: `${data.metrics.avgResponseDays}d`, accent: "from-amber-500 to-orange-500", text: "text-amber-600 dark:text-amber-400" },
    {
      label: "Follow-up Rate",
      value: `${data.metrics.followUpCompletionRate}%`,
      accent: "from-teal-500 to-cyan-500",
      text: "text-teal-600 dark:text-teal-400",
    },
    { label: "Rejections", value: data.metrics.rejections, accent: "from-rose-500 to-red-500", text: "text-rose-600 dark:text-rose-400" },
  ];

  const missingSkills = data.skillsAnalysis.filter((s) => !s.inUserProfile);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Analytics & DevOps Skill Insights
          </h2>
          <p className="text-xs text-muted-foreground">
            Calculated exclusively from your stored application history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={range} onValueChange={setRange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 Days</SelectItem>
              <SelectItem value="30d">Last 30 Days</SelectItem>
              <SelectItem value="90d">Last 90 Days</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
              <SelectItem value="all">All Time</SelectItem>
              <SelectItem value="custom">Custom Range</SelectItem>
            </SelectContent>
          </Select>

          {range === "custom" && (
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="w-36"
              />
              <Input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="w-36"
              />
              <Button
                size="sm"
                onClick={() => {
                  const params = new URLSearchParams();
                  params.set("range", "custom");
                  if (customFrom) params.set("from", customFrom);
                  if (customTo) params.set("to", customTo);
                  router.push(`/analytics?${params.toString()}`);
                }}
              >
                Apply
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {metricCards.map((m) => (
          <Card key={m.label} className="overflow-hidden hover:-translate-y-0.5 hover:shadow-md">
            <div className={`h-1 w-full bg-gradient-to-r ${m.accent}`} />
            <CardContent className="p-3.5">
              <p className="text-[11px] font-medium text-muted-foreground">
                {m.label}
              </p>
              <p className={`mt-1 text-xl font-bold tracking-tight tabular-nums ${m.text}`}>
                {m.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {data.metrics.totalSubmitted === 0 && data.metrics.savedCount === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No analytics data for this period"
          description="Submit job applications or expand your date range to view trends, funnel conversion, and skill insights."
        />
      ) : (
        <>
          {/* Row 1: Trends & Funnel */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Application Trends</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                {data.trends.length === 0 ? (
                  <p className="text-xs text-muted-foreground pt-16 text-center">
                    No submissions in selected period.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.trends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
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
                        stroke="#4F46E5"
                        fill="#4F46E5"
                        fillOpacity={0.2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recruitment Conversion Funnel</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.funnel} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="stage"
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      width={80}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                      {data.funnel.map((_, idx) => {
                        const colors = ["#6366f1", "#0ea5e9", "#8b5cf6", "#ec4899", "#10b981"];
                        return <Cell key={idx} fill={colors[idx % colors.length]} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Row 2: Source Performance & Work Mode */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Job Source Performance</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                {data.sourcePerformance.length === 0 ? (
                  <p className="text-xs text-muted-foreground pt-16 text-center">
                    No source data yet.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.sourcePerformance}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis
                        dataKey="source"
                        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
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
                      <Bar dataKey="total" name="Applied" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="interviews" name="Interviews" fill="#059669" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Work Mode Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                {data.workModeBreakdown.length === 0 ? (
                  <p className="text-xs text-muted-foreground pt-16 text-center">
                    No data.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.workModeBreakdown}
                        dataKey="count"
                        nameKey="workMode"
                        innerRadius={40}
                        outerRadius={70}
                      >
                        {data.workModeBreakdown.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={["#4F46E5", "#7C3AED", "#059669"][idx % 3]}
                          />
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
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* DevOps Skill Tracking & Gap Analysis */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              Most Requested Skills (Sample size: {data.skillsSampleSize} jobs)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.skillsAnalysis.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Add required skills to your applications to see personal skill
                demand analysis.
              </p>
            ) : (
              data.skillsAnalysis.map((s) => (
                <div key={s.skill} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">
                      {s.skill}{" "}
                      {!s.inUserProfile && (
                        <span className="ml-1 rounded bg-warning/15 px-1.5 py-0.5 text-[10px] text-warning">
                          Missing from profile
                        </span>
                      )}
                    </span>
                    <span className="text-muted-foreground">
                      {s.count} jobs ({s.demandPercentage}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full ${
                        s.inUserProfile ? "bg-primary" : "bg-warning"
                      }`}
                      style={{ width: `${Math.min(100, s.demandPercentage)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your DevOps Skill Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Input
                placeholder="Add skill (e.g. Kubernetes)"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                className="flex-1 min-w-[140px]"
              />
              <Select
                value={newLevel}
                onValueChange={(v) => setNewLevel(v as SkillProficiency)}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SKILL_PROFICIENCY_LEVELS.map((l) => (
                    <SelectItem key={l} value={l}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" onClick={() => addSkill(newSkill)}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>

            {skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <span
                    key={s.name}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2.5 py-1 text-xs"
                  >
                    <strong>{s.name}</strong>
                    <span className="text-muted-foreground">({s.level})</span>
                    <button
                      type="button"
                      onClick={() =>
                        saveSkills(skills.filter((x) => x.name !== s.name))
                      }
                      className="text-muted-foreground hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div>
              <p className="text-[11px] font-medium text-muted-foreground mb-1.5">
                Suggested DevOps Skills:
              </p>
              <div className="flex flex-wrap gap-1">
                {SUGGESTED_DEVOPS_SKILLS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => addSkill(s)}
                    className="rounded border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:border-primary hover:text-primary cursor-pointer"
                  >
                    + {s}
                  </button>
                ))}
              </div>
            </div>

            {missingSkills.length > 0 && (
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs">
                <p className="font-semibold mb-1">Learning Priorities</p>
                <p className="text-muted-foreground">
                  Top requested skills not yet in your profile:{" "}
                  {missingSkills
                    .slice(0, 5)
                    .map((m) => m.skill)
                    .join(", ")}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
