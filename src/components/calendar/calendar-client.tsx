"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { rescheduleFollowUpAction } from "@/actions/followup.actions";
import { formatDateTimeInTz } from "@/lib/utils";

export interface CalendarEventDTO {
  id: string;
  title: string;
  date: string;
  type: "interview" | "followup" | "deadline" | "submission";
  applicationId: string;
  subtitle: string;
  rawId?: string;
}

const EVENT_COLORS: Record<CalendarEventDTO["type"], string> = {
  interview:
    "bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800",
  followup:
    "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800",
  deadline:
    "bg-red-100 text-red-800 border-red-200 dark:bg-red-950/70 dark:text-red-300 dark:border-red-800",
  submission:
    "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800",
};

export function CalendarClient({
  events,
  timezone,
}: {
  events: CalendarEventDTO[];
  timezone: string;
}) {
  const router = useRouter();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [viewMode, setViewMode] = useState<"month" | "agenda">("month");
  const [enabledTypes, setEnabledTypes] = useState<
    Record<CalendarEventDTO["type"], boolean>
  >({
    interview: true,
    followup: true,
    deadline: true,
    submission: true,
  });
  const [selectedEvent, setSelectedEvent] = useState<CalendarEventDTO | null>(
    null
  );
  const [rescheduleDate, setRescheduleDate] = useState("");

  const filteredEvents = useMemo(
    () => events.filter((e) => enabledTypes[e.type]),
    [events, enabledTypes]
  );

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth));
    const end = endOfWeek(endOfMonth(currentMonth));
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const monthEvents = useMemo(() => {
    return filteredEvents
      .filter((e) => isSameMonth(new Date(e.date), currentMonth))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [filteredEvents, currentMonth]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Calendar</h2>
          <p className="text-xs text-muted-foreground">
            Unified view of interviews, follow-ups, deadlines, and submissions (
            {timezone}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setCurrentMonth(new Date())}
          >
            Today
          </Button>
          <div className="flex items-center rounded-lg border border-border bg-surface">
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-3 text-xs font-semibold min-w-28 text-center">
              {format(currentMonth, "MMMM yyyy")}
            </span>
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex rounded-xl border border-border bg-surface p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                viewMode === "month"
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setViewMode("agenda")}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                viewMode === "agenda"
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Agenda
            </button>
          </div>
        </div>
      </div>

      {/* Event Type Filters */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "interview", label: "Interviews" },
            { key: "followup", label: "Follow-ups" },
            { key: "deadline", label: "Deadlines" },
            { key: "submission", label: "Submissions" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() =>
              setEnabledTypes((prev) => ({ ...prev, [t.key]: !prev[t.key] }))
            }
            className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-opacity ${
              EVENT_COLORS[t.key]
            } ${enabledTypes[t.key] ? "opacity-100" : "opacity-40"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {viewMode === "month" ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-7 border-b border-border bg-muted/40 text-center text-xs font-medium text-muted-foreground">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="py-2">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-border">
              {calendarDays.map((day) => {
                const dayEvents = filteredEvents.filter((e) =>
                  isSameDay(new Date(e.date), day)
                );
                const inMonth = isSameMonth(day, currentMonth);
                const isToday = isSameDay(day, new Date());

                return (
                  <div
                    key={day.toISOString()}
                    className={`min-h-[100px] p-1.5 ${
                      inMonth ? "" : "bg-muted/20 opacity-50"
                    }`}
                  >
                    <div className="mb-1 flex justify-end">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                          isToday
                            ? "bg-primary font-semibold text-white"
                            : "text-muted-foreground"
                        }`}
                      >
                        {format(day, "d")}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => {
                            setSelectedEvent(ev);
                            setRescheduleDate(ev.date.slice(0, 10));
                          }}
                          className={`block w-full truncate rounded border px-1.5 py-0.5 text-left text-[11px] font-medium cursor-pointer ${
                            EVENT_COLORS[ev.type]
                          }`}
                        >
                          {ev.title}
                        </button>
                      ))}
                      {dayEvents.length > 3 && (
                        <p className="text-[10px] text-muted-foreground px-1">
                          +{dayEvents.length - 3} more
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {monthEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-10 text-center text-xs text-muted-foreground">
              <CalendarIcon className="mx-auto mb-2 h-6 w-6 opacity-50" />
              No events in {format(currentMonth, "MMMM yyyy")}.
            </div>
          ) : (
            monthEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => {
                  setSelectedEvent(ev);
                  setRescheduleDate(ev.date.slice(0, 10));
                }}
                className="flex w-full items-center justify-between rounded-xl border border-border bg-surface p-3 text-left hover:border-primary/50 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-medium">{ev.title}</p>
                  <p className="text-xs text-muted-foreground">{ev.subtitle}</p>
                </div>
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                    EVENT_COLORS[ev.type]
                  }`}
                >
                  {formatDateTimeInTz(ev.date, timezone)}
                </span>
              </button>
            ))
          )}
        </div>
      )}

      <Dialog
        open={Boolean(selectedEvent)}
        onOpenChange={(o) => !o && setSelectedEvent(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{selectedEvent?.title}</DialogTitle>
          </DialogHeader>
          {selectedEvent && (
            <div className="space-y-4 text-xs">
              <p className="text-muted-foreground">{selectedEvent.subtitle}</p>
              <p>
                <strong>Scheduled:</strong>{" "}
                {formatDateTimeInTz(selectedEvent.date, timezone)}
              </p>

              {selectedEvent.type === "followup" && selectedEvent.rawId && (
                <div className="space-y-2 rounded-lg border border-border p-3">
                  <p className="font-medium">Reschedule Follow-up</p>
                  <div className="flex gap-2">
                    <Input
                      type="date"
                      value={rescheduleDate}
                      onChange={(e) => setRescheduleDate(e.target.value)}
                    />
                    <Button
                      size="sm"
                      onClick={async () => {
                        await rescheduleFollowUpAction(
                          selectedEvent.rawId!,
                          rescheduleDate
                        );
                        toast.success("Follow-up rescheduled");
                        setSelectedEvent(null);
                        router.refresh();
                      }}
                    >
                      Save
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button size="sm" asChild>
                  <Link href={`/applications/${selectedEvent.applicationId}`}>
                    View Application
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
