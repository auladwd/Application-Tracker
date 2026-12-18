"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  CalendarClock,
  Plus,
  XCircle,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/empty-state";
import {
  COMMUNICATION_METHODS,
  FOLLOWUP_TYPES,
} from "@/constants/statuses";
import {
  DEFAULT_EMAIL_TEMPLATES,
  renderEmailTemplate,
} from "@/constants/emailTemplates";
import {
  cancelFollowUpAction,
  completeFollowUpAction,
  createFollowUpAction,
  snoozeFollowUpAction,
} from "@/actions/followup.actions";
import { saveEmailTemplateAction } from "@/actions/settings.actions";
import { formatDateInTz } from "@/lib/utils";

export interface FollowUpDTO {
  _id: string;
  applicationId: string;
  companyName: string;
  jobTitle: string;
  type: string;
  dueAt: string;
  method: string;
  status: "Pending" | "Completed" | "Cancelled";
  notes: string;
  responseReceived: boolean;
  recruiterName?: string;
  recruiterEmail?: string;
  applicationDate?: string;
}

export interface EmailTemplateDTO {
  key: string;
  name: string;
  subject: string;
  body: string;
}

export function FollowUpsClient({
  followUps,
  applications,
  templates,
  candidate,
  timezone,
  dateFormat,
}: {
  followUps: FollowUpDTO[];
  applications: Array<{ _id: string; companyName: string; jobTitle: string }>;
  templates: EmailTemplateDTO[];
  candidate: { name: string; email: string; phone: string };
  timezone: string;
  dateFormat: string;
}) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [composerFollowUp, setComposerFollowUp] = useState<FollowUpDTO | null>(
    null
  );
  const [selectedTemplateKey, setSelectedTemplateKey] = useState(
    templates[0]?.key || DEFAULT_EMAIL_TEMPLATES[0].key
  );
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");

  // Create form state
  const [appId, setAppId] = useState(applications[0]?._id || "");
  const [fuType, setFuType] = useState<string>("First Follow-up");
  const [dueAt, setDueAt] = useState(new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState<string>("Email");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Template editor state
  const [editTemplate, setEditTemplate] = useState<EmailTemplateDTO | null>(
    null
  );

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  const categorized = useMemo(() => {
    const overdue: FollowUpDTO[] = [];
    const today: FollowUpDTO[] = [];
    const upcoming: FollowUpDTO[] = [];
    const completed: FollowUpDTO[] = [];
    const cancelled: FollowUpDTO[] = [];

    for (const f of followUps) {
      if (f.status === "Completed") {
        completed.push(f);
      } else if (f.status === "Cancelled") {
        cancelled.push(f);
      } else {
        const dStr = f.dueAt.slice(0, 10);
        if (dStr < todayStr) overdue.push(f);
        else if (dStr === todayStr) today.push(f);
        else upcoming.push(f);
      }
    }
    return { overdue, today, upcoming, completed, cancelled };
  }, [followUps, todayStr]);

  function openComposer(fu: FollowUpDTO) {
    setComposerFollowUp(fu);
    const tpl =
      templates.find((t) => t.key === selectedTemplateKey) || templates[0];
    if (tpl) {
      const vars = {
        candidateName: candidate.name,
        candidateEmail: candidate.email,
        candidatePhone: candidate.phone,
        companyName: fu.companyName,
        jobTitle: fu.jobTitle,
        recruiterName: fu.recruiterName || "Hiring Team",
        applicationDate: fu.applicationDate || "recently",
        interviewDate: "our recent interview",
      };
      setEmailSubject(renderEmailTemplate(tpl.subject, vars));
      setEmailBody(renderEmailTemplate(tpl.body, vars));
    }
  }

  function applyTemplateToComposer(key: string) {
    setSelectedTemplateKey(key);
    const tpl = templates.find((t) => t.key === key);
    if (!tpl || !composerFollowUp) return;
    const vars = {
      candidateName: candidate.name,
      candidateEmail: candidate.email,
      candidatePhone: candidate.phone,
      companyName: composerFollowUp.companyName,
      jobTitle: composerFollowUp.jobTitle,
      recruiterName: composerFollowUp.recruiterName || "Hiring Team",
      applicationDate: composerFollowUp.applicationDate || "recently",
      interviewDate: "our recent interview",
    };
    setEmailSubject(renderEmailTemplate(tpl.subject, vars));
    setEmailBody(renderEmailTemplate(tpl.body, vars));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createFollowUpAction({
        applicationId: appId,
        type: fuType,
        dueAt,
        method,
        notes,
      });
      if (!res.ok) {
        toast.error(res.error || "Failed to create follow-up");
        return;
      }
      toast.success("Follow-up scheduled");
      setCreateOpen(false);
      setNotes("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  function renderList(list: FollowUpDTO[], emptyMsg: string) {
    if (list.length === 0) {
      return (
        <EmptyState
          icon={CalendarClock}
          title="Nothing here"
          description={emptyMsg}
        />
      );
    }

    return (
      <div className="space-y-3">
        {list.map((fu) => (
          <Card key={fu._id}>
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/applications/${fu.applicationId}`}
                    className="text-sm font-semibold hover:text-primary hover:underline"
                  >
                    {fu.companyName} – {fu.jobTitle}
                  </Link>
                  <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium">
                    {fu.type}
                  </span>
                  <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                    {fu.method}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Due: {formatDateInTz(fu.dueAt, timezone, dateFormat)}
                  {fu.notes ? ` · ${fu.notes}` : ""}
                </p>
              </div>

              {fu.status === "Pending" && (
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openComposer(fu)}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await snoozeFollowUpAction(fu._id, 1);
                      toast.success("Snoozed until tomorrow");
                      router.refresh();
                    }}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    +1d
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await snoozeFollowUpAction(fu._id, 3);
                      toast.success("Snoozed for 3 days");
                      router.refresh();
                    }}
                  >
                    +3d
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await completeFollowUpAction(fu._id, true, false);
                      toast.success("Marked as response received");
                      router.refresh();
                    }}
                  >
                    Response Received
                  </Button>
                  <Button
                    size="sm"
                    onClick={async () => {
                      await completeFollowUpAction(fu._id, false, true);
                      toast.success("Follow-up completed");
                      router.refresh();
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Complete
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Cancel follow-up"
                    onClick={async () => {
                      await cancelFollowUpAction(fu._id);
                      toast.success("Follow-up cancelled");
                      router.refresh();
                    }}
                  >
                    <XCircle className="h-4 w-4 text-muted-foreground hover:text-danger" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Smart Follow-ups
          </h2>
          <p className="text-xs text-muted-foreground">
            Stay on top of recruiter outreach with automatic reminders and email
            templates.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => setCreateOpen(true)}
          disabled={applications.length === 0}
        >
          <Plus className="h-4 w-4" />
          Schedule Follow-up
        </Button>
      </div>

      <Tabs defaultValue={categorized.overdue.length > 0 ? "overdue" : "today"}>
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="overdue">
            Overdue ({categorized.overdue.length})
          </TabsTrigger>
          <TabsTrigger value="today">
            Today ({categorized.today.length})
          </TabsTrigger>
          <TabsTrigger value="upcoming">
            Upcoming ({categorized.upcoming.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({categorized.completed.length})
          </TabsTrigger>
          <TabsTrigger value="cancelled">
            Cancelled ({categorized.cancelled.length})
          </TabsTrigger>
          <TabsTrigger value="templates">Email Templates</TabsTrigger>
        </TabsList>

        <TabsContent value="overdue">
          {renderList(categorized.overdue, "No overdue follow-ups.")}
        </TabsContent>
        <TabsContent value="today">
          {renderList(categorized.today, "No follow-ups due today.")}
        </TabsContent>
        <TabsContent value="upcoming">
          {renderList(categorized.upcoming, "No upcoming follow-ups scheduled.")}
        </TabsContent>
        <TabsContent value="completed">
          {renderList(categorized.completed, "No completed follow-ups yet.")}
        </TabsContent>
        <TabsContent value="cancelled">
          {renderList(categorized.cancelled, "No cancelled follow-ups.")}
        </TabsContent>

        <TabsContent value="templates">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {templates.map((tpl) => (
              <Card key={tpl.key}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle>{tpl.name}</CardTitle>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditTemplate(tpl)}
                  >
                    Edit
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <p className="font-medium text-foreground">{tpl.subject}</p>
                  <p className="text-muted-foreground line-clamp-4 whitespace-pre-line">
                    {tpl.body}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Schedule Follow-up Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Follow-up</DialogTitle>
            <DialogDescription>
              Create a reminder for an existing application.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Application</Label>
              <Select value={appId} onValueChange={setAppId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {applications.map((a) => (
                    <SelectItem key={a._id} value={a._id}>
                      {a.companyName} – {a.jobTitle}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={fuType} onValueChange={setFuType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FOLLOWUP_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Method</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COMMUNICATION_METHODS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fu-due">Due Date</Label>
              <Input
                id="fu-due"
                type="date"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fu-notes">Notes</Label>
              <Textarea
                id="fu-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                Schedule
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Email Composer Dialog */}
      <Dialog
        open={Boolean(composerFollowUp)}
        onOpenChange={(o) => !o && setComposerFollowUp(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Follow-up Email Composer</DialogTitle>
            <DialogDescription>
              Review and customize before sending. Opening an email client does
              not automatically mark the follow-up completed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Template</Label>
              <Select
                value={selectedTemplateKey}
                onValueChange={applyTemplateToComposer}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((t) => (
                    <SelectItem key={t.key} value={t.key}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Subject</Label>
              <div className="flex gap-2">
                <Input
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    navigator.clipboard.writeText(emailSubject);
                    toast.success("Subject copied");
                  }}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Body</Label>
              <Textarea
                rows={8}
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(emailBody);
                  toast.success("Body copied");
                }}
              >
                <Copy className="h-4 w-4" />
                Copy Body
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" asChild>
                  <a
                    href={`mailto:${encodeURIComponent(
                      composerFollowUp?.recruiterEmail || ""
                    )}?subject=${encodeURIComponent(
                      emailSubject
                    )}&body=${encodeURIComponent(emailBody)}`}
                  >
                    Default Mail
                  </a>
                </Button>
                <Button type="button" asChild>
                  <a
                    href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                      composerFollowUp?.recruiterEmail || ""
                    )}&su=${encodeURIComponent(
                      emailSubject
                    )}&body=${encodeURIComponent(emailBody)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Gmail Compose <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Template Dialog */}
      <Dialog
        open={Boolean(editTemplate)}
        onOpenChange={(o) => !o && setEditTemplate(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Template: {editTemplate?.name}</DialogTitle>
            <DialogDescription>
              Supported variables: {"{{candidateName}}"}, {"{{companyName}}"},{" "}
              {"{{jobTitle}}"}, {"{{recruiterName}}"}, {"{{applicationDate}}"},{" "}
              {"{{interviewDate}}"}
            </DialogDescription>
          </DialogHeader>
          {editTemplate && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveEmailTemplateAction(editTemplate);
                toast.success("Template saved");
                setEditTemplate(null);
                router.refresh();
              }}
              className="space-y-3"
            >
              <div className="space-y-1.5">
                <Label>Subject</Label>
                <Input
                  value={editTemplate.subject}
                  onChange={(e) =>
                    setEditTemplate({
                      ...editTemplate,
                      subject: e.target.value,
                    })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Body</Label>
                <Textarea
                  rows={8}
                  value={editTemplate.body}
                  onChange={(e) =>
                    setEditTemplate({ ...editTemplate, body: e.target.value })
                  }
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditTemplate(null)}
                >
                  Cancel
                </Button>
                <Button type="submit">Save Template</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
