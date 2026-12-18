"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  BookOpen,
  CalendarPlus,
  Download,
  Edit,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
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
import { INTERVIEW_STATUSES, INTERVIEW_TYPES } from "@/constants/statuses";
import {
  INTERVIEW_QUESTION_TOPICS,
  QUESTION_DIFFICULTIES,
} from "@/constants/skills";
import {
  createInterviewAction,
  createQuestionAction,
  deleteInterviewAction,
  deleteQuestionAction,
  updateInterviewAction,
  updateInterviewStatusAction,
} from "@/actions/interview.actions";
import { formatDateTimeInTz, isSafeUrl } from "@/lib/utils";

export interface InterviewDTO {
  _id: string;
  applicationId: string;
  companyName: string;
  jobTitle: string;
  round: string;
  type: string;
  startAt: string;
  endAt: string;
  timezone: string;
  interviewerName: string;
  meetingUrl: string;
  location: string;
  prepNotes: string;
  questionsAsked: string;
  status: string;
}

export interface QuestionDTO {
  _id: string;
  question: string;
  answer: string;
  topic: string;
  difficulty: string;
  company: string;
}

function downloadIcs(iv: InterviewDTO) {
  const fmt = (iso: string) =>
    new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ApplyFlow//Interview//EN",
    "BEGIN:VEVENT",
    `UID:${iv._id}@applyflow`,
    `DTSTAMP:${fmt(new Date().toISOString())}`,
    `DTSTART:${fmt(iv.startAt)}`,
    `DTEND:${fmt(iv.endAt)}`,
    `SUMMARY:${iv.type} - ${iv.companyName} (${iv.jobTitle})`,
    `DESCRIPTION:${iv.round}${iv.meetingUrl ? `\\nMeeting: ${iv.meetingUrl}` : ""}`,
    `LOCATION:${iv.meetingUrl || iv.location || "Online"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${iv.companyName.toLowerCase().replace(/\s+/g, "-")}-interview.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export function InterviewsClient({
  interviews,
  questions,
  applications,
  timezone,
}: {
  interviews: InterviewDTO[];
  questions: QuestionDTO[];
  applications: Array<{ _id: string; companyName: string; jobTitle: string }>;
  timezone: string;
}) {
  const router = useRouter();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [questionOpen, setQuestionOpen] = useState(false);
  const [overlapWarning, setOverlapWarning] = useState("");
  const [saving, setSaving] = useState(false);

  // Interview form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [appId, setAppId] = useState(applications[0]?._id || "");
  const [round, setRound] = useState("Round 1");
  const [ivType, setIvType] = useState<string>("Technical Interview");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [interviewerName, setInterviewerName] = useState("");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [prepNotes, setPrepNotes] = useState("");
  const [questionsAsked, setQuestionsAsked] = useState("");
  const [experience, setExperience] = useState("");

  function openNewInterview() {
    setEditingId(null);
    setAppId(applications[0]?._id || "");
    setRound("Round 1");
    setIvType("Technical Interview");
    setStartAt("");
    setEndAt("");
    setInterviewerName("");
    setMeetingUrl("");
    setPrepNotes("");
    setQuestionsAsked("");
    setExperience("");
    setOverlapWarning("");
    setScheduleOpen(true);
  }

  function openEditInterview(iv: InterviewDTO) {
    setEditingId(iv._id);
    setAppId(iv.applicationId);
    setRound(iv.round);
    setIvType(iv.type);
    setStartAt(iv.startAt.slice(0, 16));
    setEndAt(iv.endAt.slice(0, 16));
    setInterviewerName(iv.interviewerName || "");
    setMeetingUrl(iv.meetingUrl || "");
    setPrepNotes(iv.prepNotes || "");
    setQuestionsAsked(iv.questionsAsked || "");
    setExperience("");
    setOverlapWarning("");
    setScheduleOpen(true);
  }

  // Question bank state
  const [qSearch, setQSearch] = useState("");
  const [qTopicFilter, setQTopicFilter] = useState("all");
  const [qText, setQText] = useState("");
  const [qAnswer, setQAnswer] = useState("");
  const [qTopic, setQTopic] = useState<string>("Kubernetes");
  const [qDifficulty, setQDifficulty] = useState<string>("Medium");
  const [qCompany, setQCompany] = useState("");

  const { todayList, upcomingList, previousList } = useMemo(() => {
    const now = new Date();
    const todayStr = now.toDateString();
    const todayList: InterviewDTO[] = [];
    const upcomingList: InterviewDTO[] = [];
    const previousList: InterviewDTO[] = [];

    for (const iv of interviews) {
      const start = new Date(iv.startAt);
      if (start.toDateString() === todayStr && iv.status !== "Cancelled") {
        todayList.push(iv);
      } else if (start >= now && iv.status !== "Cancelled") {
        upcomingList.push(iv);
      } else {
        previousList.push(iv);
      }
    }
    return { todayList, upcomingList, previousList };
  }, [interviews]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (qTopicFilter !== "all" && q.topic !== qTopicFilter) return false;
      if (qSearch.trim()) {
        const s = qSearch.toLowerCase();
        return (
          q.question.toLowerCase().includes(s) ||
          q.answer.toLowerCase().includes(s) ||
          q.company.toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [questions, qTopicFilter, qSearch]);

  async function submitInterview(forceOverlap = false) {
    setSaving(true);
    try {
      const payload = {
        applicationId: appId,
        round,
        type: ivType,
        startAt,
        endAt,
        timezone,
        interviewerName,
        meetingUrl,
        prepNotes,
        questionsAsked,
        experience,
      };
      const res = editingId
        ? await updateInterviewAction(editingId, payload)
        : await createInterviewAction(payload, forceOverlap);

      if ("overlapWarning" in res && res.overlapWarning) {
        setOverlapWarning(String(res.overlapWarning));
        return;
      }

      if (!res.ok) {
        toast.error(res.error || "Failed to save interview");
        return;
      }

      toast.success(
        editingId
          ? "Interview updated"
          : "Interview scheduled & follow-up reminders added"
      );
      setOverlapWarning("");
      setEditingId(null);
      setScheduleOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  function renderInterviewList(list: InterviewDTO[], emptyMsg: string) {
    if (list.length === 0) {
      return (
        <EmptyState
          icon={UserCheck}
          title="No interviews"
          description={emptyMsg}
        />
      );
    }

    return (
      <div className="space-y-3">
        {list.map((iv) => (
          <Card key={iv._id}>
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/applications/${iv.applicationId}`}
                    className="text-sm font-semibold hover:text-primary hover:underline"
                  >
                    {iv.companyName} – {iv.jobTitle}
                  </Link>
                  <span className="rounded bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
                    {iv.type} ({iv.round})
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {formatDateTimeInTz(iv.startAt, timezone)}
                  {iv.interviewerName ? ` · With ${iv.interviewerName}` : ""}
                </p>
                {iv.prepNotes && (
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    Prep: {iv.prepNotes}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Select
                  value={iv.status}
                  onValueChange={async (v) => {
                    await updateInterviewStatusAction(
                      iv._id,
                      v as (typeof INTERVIEW_STATUSES)[number]
                    );
                    toast.success(`Interview marked as ${v}`);
                    router.refresh();
                  }}
                >
                  <SelectTrigger className="h-8 w-32 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INTERVIEW_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {iv.meetingUrl && isSafeUrl(iv.meetingUrl) && (
                  <Button size="sm" asChild>
                    <a
                      href={iv.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Join <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                )}

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => downloadIcs(iv)}
                  title="Download .ics calendar event"
                >
                  <Download className="h-3.5 w-3.5" />
                  .ics
                </Button>

                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Edit interview"
                  onClick={() => openEditInterview(iv)}
                >
                  <Edit className="h-4 w-4" />
                </Button>

                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Delete interview"
                  onClick={async () => {
                    await deleteInterviewAction(iv._id);
                    toast.success("Interview deleted");
                    router.refresh();
                  }}
                >
                  <Trash2 className="h-4 w-4 text-danger" />
                </Button>
              </div>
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
            Interviews & Question Bank
          </h2>
          <p className="text-xs text-muted-foreground">
            Timezone-aware interview scheduling with automatic follow-up
            reminders and DevOps prep bank.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setQuestionOpen(true)}
          >
            <BookOpen className="h-4 w-4" />
            Add Question
          </Button>
          <Button
            size="sm"
            onClick={openNewInterview}
            disabled={applications.length === 0}
          >
            <CalendarPlus className="h-4 w-4" />
            Schedule Interview
          </Button>
        </div>
      </div>

      <Tabs defaultValue="upcoming">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="upcoming">
            Upcoming ({upcomingList.length})
          </TabsTrigger>
          <TabsTrigger value="today">Today ({todayList.length})</TabsTrigger>
          <TabsTrigger value="previous">
            Previous ({previousList.length})
          </TabsTrigger>
          <TabsTrigger value="questions">
            DevOps Question Bank ({questions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming">
          {renderInterviewList(
            upcomingList,
            "No upcoming interviews scheduled yet."
          )}
        </TabsContent>
        <TabsContent value="today">
          {renderInterviewList(todayList, "No interviews scheduled for today.")}
        </TabsContent>
        <TabsContent value="previous">
          {renderInterviewList(
            previousList,
            "Past and cancelled interviews will appear here."
          )}
        </TabsContent>

        <TabsContent value="questions" className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search questions, answers, companies..."
                className="pl-8"
                value={qSearch}
                onChange={(e) => setQSearch(e.target.value)}
              />
            </div>
            <Select value={qTopicFilter} onValueChange={setQTopicFilter}>
              <SelectTrigger className="sm:w-48">
                <SelectValue placeholder="All Topics" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Topics</SelectItem>
                {INTERVIEW_QUESTION_TOPICS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {filteredQuestions.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No questions saved"
              description="Build your personal DevOps interview question bank across Kubernetes, AWS, Terraform, CI/CD, and more."
              action={
                <Button size="sm" onClick={() => setQuestionOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add Question
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredQuestions.map((q) => (
                <Card key={q._id}>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                          {q.topic}
                        </span>
                        <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium">
                          {q.difficulty}
                        </span>
                        {q.company && (
                          <span className="text-[11px] text-muted-foreground">
                            · {q.company}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteQuestionAction(q._id);
                          toast.success("Question deleted");
                          router.refresh();
                        }}
                        className="text-muted-foreground hover:text-danger cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-sm font-medium">{q.question}</p>
                    {q.answer && (
                      <p className="text-xs text-muted-foreground whitespace-pre-line">
                        {q.answer}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Schedule Interview Dialog */}
      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Interview & Feedback" : "Schedule Interview"}
            </DialogTitle>
            <DialogDescription>
              Timezone: {timezone}. Thank-you and result follow-up reminders
              will be created automatically.
            </DialogDescription>
          </DialogHeader>

          {overlapWarning && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-warning" />
                Overlapping interview detected: {overlapWarning}
              </div>
              <Button
                size="sm"
                className="mt-2"
                onClick={() => submitInterview(true)}
                disabled={saving}
              >
                Schedule Anyway
              </Button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitInterview(false);
            }}
            className="space-y-3"
          >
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
                <Label>Interview Type</Label>
                <Select value={ivType} onValueChange={setIvType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INTERVIEW_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Round</Label>
                <Input
                  value={round}
                  onChange={(e) => setRound(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start Date & Time</Label>
                <Input
                  type="datetime-local"
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>End Date & Time</Label>
                <Input
                  type="datetime-local"
                  value={endAt}
                  onChange={(e) => setEndAt(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Interviewer Name</Label>
                <Input
                  value={interviewerName}
                  onChange={(e) => setInterviewerName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Meeting URL</Label>
                <Input
                  type="url"
                  placeholder="https://meet.google.com/..."
                  value={meetingUrl}
                  onChange={(e) => setMeetingUrl(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Preparation Notes</Label>
              <Textarea
                rows={2}
                value={prepNotes}
                onChange={(e) => setPrepNotes(e.target.value)}
              />
            </div>

            {editingId && (
              <>
                <div className="space-y-1.5">
                  <Label>Questions Asked</Label>
                  <Textarea
                    rows={2}
                    placeholder="Record questions asked during the interview..."
                    value={questionsAsked}
                    onChange={(e) => setQuestionsAsked(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Interview Experience / Feedback</Label>
                  <Textarea
                    rows={2}
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setScheduleOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {editingId ? "Save Changes" : "Schedule"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Question Dialog */}
      <Dialog open={questionOpen} onOpenChange={setQuestionOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add DevOps Interview Question</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await createQuestionAction({
                question: qText,
                answer: qAnswer,
                topic: qTopic,
                difficulty: qDifficulty,
                company: qCompany,
              });
              if (!res.ok) {
                toast.error(res.error || "Failed to save question");
                return;
              }
              toast.success("Question saved to bank");
              setQText("");
              setQAnswer("");
              setQuestionOpen(false);
              router.refresh();
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Topic</Label>
                <Select value={qTopic} onValueChange={setQTopic}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INTERVIEW_QUESTION_TOPICS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <Select value={qDifficulty} onValueChange={setQDifficulty}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {QUESTION_DIFFICULTIES.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Company (optional)</Label>
              <Input
                value={qCompany}
                onChange={(e) => setQCompany(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Question *</Label>
              <Textarea
                rows={2}
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Answer / Notes</Label>
              <Textarea
                rows={3}
                value={qAnswer}
                onChange={(e) => setQAnswer(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setQuestionOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Question</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
