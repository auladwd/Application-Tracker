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

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-xl border border-border bg-surface p-3 shadow-xs transition-shadow ${
        isDragging ? "opacity-60 shadow-md ring-2 ring-primary" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/applications/${app._id}`}
          className="min-w-0 flex-1 hover:underline"
        >
          <p className="text-sm font-medium text-foreground truncate">
            {app.jobTitle}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {app.companyName}
          </p>
        </Link>
        <button
          type="button"
          {...listeners}
          {...attributes}
          aria-label="Drag application"
          className="p-1 text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
        <StatusBadge status={app.status} />
        <span className="text-[11px] font-medium text-muted-foreground">
          {app.priority}
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3 w-3" />
          {formatDateInTz(app.appliedAt || app.createdAt, timezone, dateFormat)}
        </span>
        <button
          type="button"
          onClick={() => onQuickStatus(app)}
          className="text-primary hover:underline cursor-pointer"
        >
          Move
        </button>
      </div>
    </div>
  );
}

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

  return (
    <div
      ref={setNodeRef}
      className={`flex min-w-[260px] flex-1 flex-col rounded-xl border border-border bg-muted/40 p-3 transition-colors ${
        isOver ? "border-primary bg-primary/5" : ""
      }`}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
          {title}
        </h3>
        <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted-foreground border border-border">
          {count}
        </span>
      </div>
      <div className="flex-1 space-y-2.5">{children}</div>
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
