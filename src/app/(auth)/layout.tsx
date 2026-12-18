import React from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ApplyFlowLogo } from "@/components/shared/logo";
import { Sparkles, CheckCircle2, TrendingUp } from "lucide-react";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (session?.user?.id) {
    redirect("/dashboard");
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      {/* Decorative Ambient Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl dark:bg-indigo-500/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-fuchsia-500/20 blur-3xl dark:bg-fuchsia-500/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/10 blur-3xl"
      />

      <div className="relative z-10 mb-6 flex flex-col items-center gap-3">
        <ApplyFlowLogo />
        <p className="text-xs font-medium text-muted-foreground">
          Track Applications. Stay Organized. Get Hired.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50/90 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:border-indigo-800/80 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Sparkles className="h-3 w-3" /> Kanban Pipeline
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/90 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="h-3 w-3" /> Smart Follow-ups
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50/90 px-2.5 py-0.5 text-[11px] font-medium text-violet-700 dark:border-violet-800/80 dark:bg-violet-950/60 dark:text-violet-300">
            <TrendingUp className="h-3 w-3" /> Insights
          </span>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-[430px] overflow-hidden rounded-2xl border border-border/80 bg-surface/95 shadow-xl shadow-indigo-500/10 backdrop-blur-md">
        <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />
        <div className="p-6 sm:p-8">{children}</div>
      </div>
    </div>
  );
}
