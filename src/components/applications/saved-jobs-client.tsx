"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Archive,
  Bookmark,
  ExternalLink,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ApplicationFormDialog } from "@/components/applications/application-form-dialog";
import {
  archiveApplicationAction,
  convertSavedToAppliedAction,
  softDeleteApplicationAction,
} from "@/actions/application.actions";
import { formatDateInTz, isSafeUrl } from "@/lib/utils";

export interface SavedJobDTO {
  _id: string;
  companyName: string;
  jobTitle: string;
  location: string;
  workMode: string;
  jobSource: string;
  jobUrl: string;
  deadlineAt: string | null;
  priority: string;
  notes: string;
}

export function SavedJobsClient({
  jobs,
  timezone,
  dateFormat,
  defaultCurrency,
}: {
  jobs: SavedJobDTO[];
  timezone: string;
  dateFormat: string;
  defaultCurrency: string;
}) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "soon" | "expired">("all");

  const now = new Date();
  const filteredJobs = jobs.filter((job) => {
    if (filter === "all") return true;
    if (!job.deadlineAt) return false;
    const deadline = new Date(job.deadlineAt);
    const diffDays = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    if (filter === "soon") return diffDays >= 0 && diffDays <= 7;
    return diffDays < 0;
  });

  async function handleMarkApplied(id: string) {
    const res = await convertSavedToAppliedAction(id);
    if (res.ok) {
      toast.success("Marked as Applied! Follow-up scheduled.");
      router.refresh();
    } else {
      toast.error(res.error || "Failed to convert");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Saved Jobs</h2>
          <p className="text-xs text-muted-foreground">
            Track opportunities before applying. Saved jobs are excluded from
            submitted metrics until you apply.
          </p>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Save Job
        </Button>
      </div>

      <div className="flex gap-2">
        {(
          [
            { key: "all", label: `All (${jobs.length})` },
            { key: "soon", label: "Deadline Soon (7d)" },
            { key: "expired", label: "Expired" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
              filter === tab.key
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-surface text-muted-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredJobs.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs"
          description="Save interesting job postings here and convert them to Applied with one click."
          action={
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" />
              Save Job Opportunity
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredJobs.map((job) => {
            const isExpired =
              job.deadlineAt && new Date(job.deadlineAt) < now;
            return (
              <Card key={job._id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/applications/${job._id}`}
                        className="text-sm font-semibold hover:text-primary hover:underline block truncate"
                      >
                        {job.jobTitle}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {job.companyName} · {job.location || job.workMode} ·{" "}
                        {job.jobSource}
                      </p>
                    </div>
                    <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium">
                      {job.priority}
                    </span>
                  </div>

                  {job.deadlineAt && (
                    <p
                      className={`text-xs ${
                        isExpired ? "text-danger font-medium" : "text-muted-foreground"
                      }`}
                    >
                      Deadline:{" "}
                      {formatDateInTz(job.deadlineAt, timezone, dateFormat)}
                      {isExpired ? " (Expired)" : ""}
                    </p>
                  )}

                  {job.notes && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {job.notes}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      size="sm"
                      onClick={() => handleMarkApplied(job._id)}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Mark as Applied
                    </Button>

                    {job.jobUrl && isSafeUrl(job.jobUrl) && (
                      <Button size="sm" variant="outline" asChild>
                        <a
                          href={job.jobUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Circular <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}

                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Archive"
                      onClick={async () => {
                        await archiveApplicationAction(job._id, true);
                        toast.success("Archived saved job");
                        router.refresh();
                      }}
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Delete"
                      onClick={async () => {
                        await softDeleteApplicationAction(job._id);
                        toast.success("Deleted saved job");
                        router.refresh();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ApplicationFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        defaultStatus="Saved"
        defaultCurrency={defaultCurrency}
      />
    </div>
  );
}
