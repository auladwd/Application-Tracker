"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import { Calendar, GripVertical } from "lucide-react";
import {
  KANBAN_COLUMNS,
  STATUS_CONFIG,
  type ApplicationStatus,
  type KanbanColumnId,
} from "@/constants/statuses";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { updateApplicationStatusAction } from "@/actions/application.actions";
import { formatDateInTz } from "@/lib/utils";

export interface ApplicationRowDTO {
  _id: string;
  companyName: string;
  jobTitle: string;
  location: string;
  workMode: string;
  jobType: string;
  jobSource: string;
  appliedAt: string | null;
  status: ApplicationStatus;
  priority: string;
  nextFollowUpAt: string | null;
  jobUrl: string;
  requiredSkills: string[];
  expectedSalary: number | null;
  salaryCurrency: string;
  createdAt: string;
}

function DraggableCard({
  app,
  timezone,
  dateFormat,
  onQuickStatus,
}: {
  app: ApplicationRowDTO;
  timezone: string;
  dateFormat: string;
  onQuickStatus: (app: ApplicationRowDTO) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: app._id,
      data: { app },
    });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  const priorityClass =
    app.priority === "High"
      ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
      : app.priority === "Medium"
        ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
        : "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group rounded-xl border border-border/80 bg-surface p-3.5 shadow-xs transition-all duration-150 hover:border-primary/40 hover:shadow-md ${
        isDragging ? "opacity-70 shadow-xl ring-2 ring-primary rotate-1" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/applications/${app._id}`}
          className="min-w-0 flex-1 hover:text-primary transition-colors"
        >
          <p className="text-sm font-semibold text-foreground truncate">
            {app.jobTitle}
          </p>
          <p className="text-xs font-medium text-muted-foreground truncate">
            {app.companyName}
          </p>
        </Link>
        <button
          type="button"
          {...listeners}
          {...attributes}
          aria-label="Drag application"
          className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
        <StatusBadge status={app.status} />
        <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${priorityClass}`}>
          {app.priority}
        </span>
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3 w-3 text-primary/70" />
          {formatDateInTz(app.appliedAt || app.createdAt, timezone, dateFormat)}
        </span>
        <button
          type="button"
          onClick={() => onQuickStatus(app)}
          className="font-semibold text-primary hover:underline cursor-pointer"
        >
          Move
        </button>
      </div>
    </div>
  );
}

const COLUMN_THEMES: Record<
  KanbanColumnId,
  { bar: string; bg: string; badge: string }
> = {
  saved: {
    bar: "from-slate-400 to-slate-500",
    bg: "bg-slate-500/[0.04]",
    badge: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  },
  applied: {
    bar: "from-indigo-500 to-blue-500",
    bg: "bg-indigo-500/[0.04]",
    badge: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  },
  screening: {
    bar: "from-cyan-500 to-amber-500",
    bg: "bg-cyan-500/[0.04]",
    badge: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
  },
  interview: {
    bar: "from-violet-500 to-fuchsia-500",
    bg: "bg-violet-500/[0.04]",
    badge: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  },
  offered: {
    bar: "from-emerald-500 to-teal-500",
    bg: "bg-emerald-500/[0.04]",
    badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  closed: {
    bar: "from-rose-500 to-orange-500",
    bg: "bg-rose-500/[0.04]",
    badge: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
};

function DroppableColumn({
  id,
  title,
  count,
  children,
}: {
  id: KanbanColumnId;
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const theme = COLUMN_THEMES[id];

  return (
    <div
      ref={setNodeRef}
      className={`flex min-w-[270px] flex-1 flex-col overflow-hidden rounded-2xl border border-border/80 ${theme.bg} transition-all ${
        isOver ? "border-primary ring-2 ring-primary/25 bg-primary/5" : ""
      }`}
    >
      <div className={`h-1.5 w-full bg-gradient-to-r ${theme.bar}`} />
      <div className="p-3 flex-1 flex flex-col">
        <div className="mb-3 flex items-center justify-between px-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            {title}
          </h3>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${theme.badge}`}>
            {count}
          </span>
        </div>
        <div className="flex-1 space-y-2.5">{children}</div>
      </div>
    </div>
  );
}

export function KanbanBoard({
  initialItems,
  timezone,
  dateFormat,
}: {
  initialItems: ApplicationRowDTO[];
  timezone: string;
  dateFormat: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<ApplicationRowDTO[]>(initialItems);
  const [pendingMove, setPendingMove] = useState<{
    app: ApplicationRowDTO;
    statuses: ApplicationStatus[];
    columnTitle: string;
  } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  async function applyStatusChange(appId: string, newStatus: ApplicationStatus) {
    const previous = items;
    setItems((prev) =>
      prev.map((a) => (a._id === appId ? { ...a, status: newStatus } : a))
    );
    const res = await updateApplicationStatusAction(appId, newStatus);
    if (!res.ok) {
      setItems(previous);
      toast.error(res.error || "Failed to update status");
      return;
    }
    toast.success(`Moved to ${newStatus}`);
    router.refresh();
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const appId = String(active.id);
    const targetColId = String(over.id) as KanbanColumnId;
    const col = KANBAN_COLUMNS.find((c) => c.id === targetColId);
    const app = items.find((i) => i._id === appId);
    if (!col || !app) return;

    if (STATUS_CONFIG[app.status]?.kanbanColumn === targetColId) return;

    if (col.statuses.length === 1) {
      applyStatusChange(appId, col.statuses[0]);
    } else {
      setPendingMove({
        app,
        statuses: col.statuses,
        columnTitle: col.title,
      });
    }
  }

  return (
    <>
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="flex gap-3 overflow-x-auto pb-4">
          {KANBAN_COLUMNS.map((col) => {
            const colItems = items.filter(
              (item) => STATUS_CONFIG[item.status]?.kanbanColumn === col.id
            );
            return (
              <DroppableColumn
                key={col.id}
                id={col.id}
                title={col.title}
                count={colItems.length}
              >
                {colItems.map((app) => (
                  <DraggableCard
                    key={app._id}
                    app={app}
                    timezone={timezone}
                    dateFormat={dateFormat}
                    onQuickStatus={(a) =>
                      setPendingMove({
                        app: a,
                        statuses: Object.keys(STATUS_CONFIG) as ApplicationStatus[],
                        columnTitle: "Select Status",
                      })
                    }
                  />
                ))}
              </DroppableColumn>
            );
          })}
        </div>
      </DndContext>

      <Dialog
        open={Boolean(pendingMove)}
        onOpenChange={(o) => !o && setPendingMove(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{pendingMove?.columnTitle}</DialogTitle>
            <DialogDescription>
              Choose the exact status for {pendingMove?.app.companyName} –{" "}
              {pendingMove?.app.jobTitle}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-2 pt-2">
            {pendingMove?.statuses.map((st) => (
              <Button
                key={st}
                variant={pendingMove.app.status === st ? "default" : "outline"}
                className="justify-start"
                onClick={() => {
                  const id = pendingMove.app._id;
                  setPendingMove(null);
                  applyStatusChange(id, st);
                }}
              >
                <StatusBadge status={st} />
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
