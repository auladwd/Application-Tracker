"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarClock,
  Edit,
  ExternalLink,
  MessageSquarePlus,
  Trash2,
  UserCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/shared/status-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  ApplicationFormDialog,
  type ApplicationFormValues,
} from "@/components/applications/application-form-dialog";
import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
} from "@/constants/statuses";
import {
  addApplicationNoteAction,
  softDeleteApplicationAction,
  updateApplicationStatusAction,
} from "@/actions/application.actions";
import {
  formatCurrency,
  formatDateInTz,
  formatDateTimeInTz,
  isSafeUrl,
  toDateInputValue,
} from "@/lib/utils";

interface DetailProps {
  application: {
    _id: string;
    companyName: string;
    companyWebsite: string;
    jobTitle: string;
    jobUrl: string;
    jobRefId: string;
    jobDescription: string;
    location: string;
    country: string;
    workMode: string;
    jobType: string;
    jobSource: string;
    requiredExperience: string;
    requiredSkills: string[];
    deadlineAt: string | null;
    priority: string;
    status: ApplicationStatus;
    appliedAt: string | null;
    expectedSalary: number | null;
    offeredSalary: number | null;
    salaryCurrency: string;
    salaryPeriod: string;
    noticePeriod: string;
    resumeVersionSnapshot: string;
    nextFollowUpAt: string | null;
    notes: string;
    createdAt: string;
  };
  activities: Array<{
    _id: string;
    type: string;
    description: string;
    previousValue?: string;
    newValue?: string;
    createdAt: string;
  }>;
  followUps: Array<{
    _id: string;
    type: string;
    dueAt: string;
    method: string;
    status: string;
  }>;
  interviews: Array<{
    _id: string;
    round: string;
    type: string;
    startAt: string;
    status: string;
    meetingUrl: string;
  }>;
  timezone: string;
  dateFormat: string;
}

export function ApplicationDetailClient({
  application,
  activities,
  followUps,
  interviews,
  timezone,
  dateFormat,
}: DetailProps) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const formInitial: ApplicationFormValues = {
    _id: application._id,
    companyName: application.companyName,
    companyWebsite: application.companyWebsite,
    jobTitle: application.jobTitle,
    jobUrl: application.jobUrl,
    jobRefId: application.jobRefId,
    jobDescription: application.jobDescription,
    location: application.location,
    country: application.country,
    workMode: application.workMode as ApplicationFormValues["workMode"],
    jobType: application.jobType as ApplicationFormValues["jobType"],
    jobSource: application.jobSource as ApplicationFormValues["jobSource"],
    requiredExperience: application.requiredExperience,
    requiredSkills: application.requiredSkills,
    deadlineAt: toDateInputValue(application.deadlineAt),
    priority: application.priority as ApplicationFormValues["priority"],
    status: application.status,
    appliedAt: toDateInputValue(application.appliedAt),
    expectedSalary: application.expectedSalary ?? "",
    offeredSalary: application.offeredSalary ?? "",
    salaryCurrency:
      application.salaryCurrency as ApplicationFormValues["salaryCurrency"],
    salaryPeriod:
      application.salaryPeriod as ApplicationFormValues["salaryPeriod"],
    noticePeriod: application.noticePeriod,
    nextFollowUpAt: toDateInputValue(application.nextFollowUpAt),
    notes: application.notes,
  };

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteInput.trim()) return;
    setSavingNote(true);
    try {
      const res = await addApplicationNoteAction(application._id, noteInput);
      if (res.ok) {
        setNoteInput("");
        toast.success("Note added");
        router.refresh();
      }
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon-sm" asChild>
            <Link href="/applications" aria-label="Back to applications">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 dark:from-indigo-400 dark:via-violet-400 dark:to-fuchsia-400 bg-clip-text text-xl font-bold tracking-tight text-transparent">
                {application.jobTitle}
              </h2>
              <StatusBadge status={application.status} />
            </div>
            <p className="text-xs font-medium text-muted-foreground">
              {application.companyName} · {application.location || application.workMode}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={application.status}
            onValueChange={async (v) => {
              const res = await updateApplicationStatusAction(
                application._id,
                v as ApplicationStatus
              );
              if (res.ok) {
                toast.success(`Status changed to ${v}`);
                router.refresh();
              }
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {APPLICATION_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {application.jobUrl && isSafeUrl(application.jobUrl) && (
            <Button variant="outline" size="sm" asChild>
              <a
                href={application.jobUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Job Link <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
          )}

          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Edit className="h-3.5 w-3.5" />
            Edit
          </Button>

          <Button
            variant="destructive"
            size="sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Job & Application Details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Applied Date</p>
                <p className="mt-0.5 font-medium">
                  {formatDateInTz(application.appliedAt, timezone, dateFormat)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Source</p>
                <p className="mt-0.5 font-medium">{application.jobSource}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Work Mode / Type</p>
                <p className="mt-0.5 font-medium">
                  {application.workMode} · {application.jobType}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Expected Salary</p>
                <p className="mt-0.5 font-medium">
                  {application.expectedSalary
                    ? `${formatCurrency(application.expectedSalary, application.salaryCurrency)} / ${application.salaryPeriod}`
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Offered Salary</p>
                <p className="mt-0.5 font-medium">
                  {application.offeredSalary
                    ? `${formatCurrency(application.offeredSalary, application.salaryCurrency)} / ${application.salaryPeriod}`
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Priority</p>
                <p className="mt-0.5 font-medium">{application.priority}</p>
              </div>
              {application.resumeVersionSnapshot && (
                <div className="col-span-2 sm:col-span-3">
                  <p className="text-muted-foreground">Resume Used</p>
                  <p className="mt-0.5 font-medium">
                    {application.resumeVersionSnapshot}
                  </p>
                </div>
              )}
              {application.requiredSkills.length > 0 && (
                <div className="col-span-2 sm:col-span-3">
                  <p className="text-muted-foreground mb-1.5">Required Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {application.requiredSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {application.jobDescription && (
            <Card>
              <CardHeader>
                <CardTitle>Job Description Snapshot</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-muted-foreground">
                  {application.jobDescription}
                </pre>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {application.notes ? (
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-foreground bg-muted/40 rounded-lg p-3 border border-border">
                  {application.notes}
                </pre>
              ) : (
                <p className="text-xs text-muted-foreground">No notes yet.</p>
              )}

              <form onSubmit={handleAddNote} className="space-y-2">
                <Textarea
                  rows={2}
                  placeholder="Add a timestamped note..."
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                />
                <Button type="submit" size="sm" disabled={savingNote}>
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Add Note
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Follow-ups, Interviews, Timeline */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-primary" />
                Follow-ups
              </CardTitle>
              <Link
                href="/follow-ups"
                className="text-xs text-primary hover:underline"
              >
                Manage
              </Link>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {followUps.length === 0 ? (
                <p className="text-muted-foreground">No follow-ups scheduled.</p>
              ) : (
                followUps.map((f) => (
                  <div
                    key={f._id}
                    className="flex items-center justify-between rounded-lg border border-border p-2.5"
                  >
                    <div>
                      <p className="font-medium">{f.type}</p>
                      <p className="text-muted-foreground">
                        {formatDateInTz(f.dueAt, timezone, dateFormat)} · {f.method}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium">{f.status}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-accent" />
                Interviews
              </CardTitle>
              <Link
                href="/interviews"
                className="text-xs text-primary hover:underline"
              >
                Manage
              </Link>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {interviews.length === 0 ? (
                <p className="text-muted-foreground">No interviews recorded.</p>
              ) : (
                interviews.map((iv) => (
                  <div
                    key={iv._id}
                    className="flex items-center justify-between rounded-lg border border-border p-2.5"
                  >
                    <div>
                      <p className="font-medium">
                        {iv.type} ({iv.round})
                      </p>
                      <p className="text-muted-foreground">
                        {formatDateTimeInTz(iv.startAt, timezone)}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium">{iv.status}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Activity Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {activities.length === 0 ? (
                <p className="text-xs text-muted-foreground">No activity yet.</p>
              ) : (
                <div className="relative space-y-4 pl-4 before:absolute before:left-1.5 before:top-1.5 before:bottom-1.5 before:w-px before:bg-border">
                  {activities.map((act) => (
                    <div key={act._id} className="relative text-xs">
                      <span className="absolute -left-[13px] top-1 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-primary ring-2 ring-surface" />
                      <p className="font-medium text-foreground">
                        {act.description}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDateTimeInTz(act.createdAt, timezone)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ApplicationFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initialData={formInitial}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete application?"
        description="This application will be deleted and pending follow-ups cancelled."
        confirmLabel="Delete"
        onConfirm={async () => {
          await softDeleteApplicationAction(application._id);
          toast.success("Application deleted");
          router.push("/applications");
        }}
      />
    </div>
  );
}
