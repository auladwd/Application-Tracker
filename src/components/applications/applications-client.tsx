"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Archive,
  Briefcase,
  Columns3,
  Copy,
  Download,
  ExternalLink,
  Kanban,
  MoreHorizontal,
  Plus,
  Search,
  Table as TableIcon,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ApplicationFormDialog } from "@/components/applications/application-form-dialog";
import {
  KanbanBoard,
  type ApplicationRowDTO,
} from "@/components/applications/kanban-board";
import {
  APPLICATION_STATUSES,
  JOB_SOURCES,
  PRIORITIES,
  WORK_MODES,
  type ApplicationStatus,
} from "@/constants/statuses";
import {
  archiveApplicationAction,
  bulkArchiveAction,
  bulkDeleteAction,
  bulkUpdateStatusAction,
  duplicateApplicationAction,
  permanentDeleteApplicationAction,
  restoreDeletedApplicationAction,
  softDeleteApplicationAction,
  updateApplicationStatusAction,
} from "@/actions/application.actions";
import { formatDateInTz, isSafeUrl } from "@/lib/utils";

export function ApplicationsClient({
  items,
  total,
  page,
  totalPages,
  defaultView,
  timezone,
  dateFormat,
  defaultCurrency,
}: {
  items: ApplicationRowDTO[];
  total: number;
  page: number;
  totalPages: number;
  defaultView: "table" | "kanban";
  timezone: string;
  dateFormat: string;
  defaultCurrency: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [view, setView] = useState<"table" | "kanban">(
    (searchParams.get("view") as "table" | "kanban") || defaultView
  );
  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [showLocationCol, setShowLocationCol] = useState(true);
  const [showSourceCol, setShowSourceCol] = useState(true);
  const [showFollowUpCol, setShowFollowUpCol] = useState(true);

  function updateParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    if (!("page" in updates)) {
      params.delete("page");
    }
    router.push(`/applications?${params.toString()}`);
  }

  function toggleSelectAll() {
    if (selectedIds.length === items.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((i) => i._id));
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  const quickFilters = [
    { key: "all", label: "All" },
    { key: "today", label: "Applied Today" },
    { key: "week", label: "This Week" },
    { key: "month", label: "This Month" },
    { key: "active", label: "Active" },
    { key: "overdue", label: "Overdue" },
    { key: "interviews", label: "Interviews" },
    { key: "offers", label: "Offers" },
  ];

  const activeQuick = searchParams.get("quick") || "all";
  const activeScope = searchParams.get("scope") || "active";

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Applications</h2>
          <p className="text-xs text-muted-foreground">
            {total} application{total === 1 ? "" : "s"} matching current filters
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-border bg-surface p-1 shadow-xs">
            <button
              type="button"
              onClick={() => {
                setView("table");
                updateParams({ view: "table" });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                view === "table"
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => {
                setView("kanban");
                updateParams({ view: "kanban" });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                view === "kanban"
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Kanban
            </button>
          </div>

          <Button variant="outline" size="sm" asChild>
            <a
              href={`/api/export?format=csv&status=${encodeURIComponent(
                searchParams.get("status") || "all"
              )}`}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </a>
          </Button>

          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Application
          </Button>
        </div>
      </div>

      {/* Quick Filters & Scope */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {quickFilters.map((qf) => (
            <button
              key={qf.key}
              type="button"
              onClick={() => updateParams({ quick: qf.key })}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                activeQuick === qf.key
                  ? "border-transparent bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs shadow-indigo-500/25"
                  : "border-border bg-surface text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {qf.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-border bg-surface p-0.5 text-xs">
          {(
            [
              { key: "active", label: "Active" },
              { key: "archived", label: "Archived" },
              { key: "trash", label: "Trash" },
            ] as const
          ).map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => updateParams({ scope: s.key === "active" ? null : s.key })}
              className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                activeScope === s.key
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParams({ q: searchInput });
          }}
          className="relative lg:col-span-2"
        >
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search company, role, location..."
            className="pl-8"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </form>

        <Select
          value={searchParams.get("status") || "all"}
          onValueChange={(v) => updateParams({ status: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {APPLICATION_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={searchParams.get("workMode") || "all"}
          onValueChange={(v) => updateParams({ workMode: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Work Mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Work Modes</SelectItem>
            {WORK_MODES.map((m) => (
              <SelectItem key={m} value={m}>
                {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={searchParams.get("source") || "all"}
          onValueChange={(v) => updateParams({ source: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            {JOB_SOURCES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex gap-2">
          <Select
            value={searchParams.get("priority") || "all"}
            onValueChange={(v) => updateParams({ priority: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {view === "table" && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Column visibility">
                  <Columns3 className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setShowLocationCol(!showLocationCol)}>
                  {showLocationCol ? "✓ " : ""}Location
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShowSourceCol(!showSourceCol)}>
                  {showSourceCol ? "✓ " : ""}Source
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShowFollowUpCol(!showFollowUpCol)}>
                  {showFollowUpCol ? "✓ " : ""}Next Follow-up
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && view === "table" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2.5 text-xs">
          <span className="font-medium">
            {selectedIds.length} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              onValueChange={async (st) => {
                await bulkUpdateStatusAction(
                  selectedIds,
                  st as ApplicationStatus
                );
                setSelectedIds([]);
                toast.success("Bulk status updated");
                router.refresh();
              }}
            >
              <SelectTrigger className="h-8 w-40 text-xs">
                <SelectValue placeholder="Set Status..." />
              </SelectTrigger>
              <SelectContent>
                {APPLICATION_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                await bulkArchiveAction(selectedIds);
                setSelectedIds([]);
                toast.success("Archived selected");
                router.refresh();
              }}
            >
              <Archive className="h-3.5 w-3.5" />
              Archive
            </Button>

            <Button
              size="sm"
              variant="destructive"
              onClick={() => setBulkDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      )}

      {/* Main Content */}
      {items.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No applications found"
          description="Try adjusting your filters or add a new job application."
          action={
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Application
            </Button>
          }
        />
      ) : view === "kanban" ? (
        <KanbanBoard
          initialItems={items}
          timezone={timezone}
          dateFormat={dateFormat}
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                <tr>
                  <th className="w-10 px-3 py-3">
                    <Checkbox
                      checked={
                        items.length > 0 && selectedIds.length === items.length
                      }
                      onCheckedChange={toggleSelectAll}
                      aria-label="Select all"
                    />
                  </th>
                  <th className="px-3 py-3">Company</th>
                  <th className="px-3 py-3">Job Title</th>
                  {showLocationCol && <th className="px-3 py-3">Location</th>}
                  {showSourceCol && <th className="px-3 py-3">Source</th>}
                  <th className="px-3 py-3">Applied</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Priority</th>
                  {showFollowUpCol && (
                    <th className="px-3 py-3">Next Follow-up</th>
                  )}
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((app) => (
                  <tr
                    key={app._id}
                    className="hover:bg-surface-elevated/50 transition-colors"
                  >
                    <td className="px-3 py-3">
                      <Checkbox
                        checked={selectedIds.includes(app._id)}
                        onCheckedChange={() => toggleSelect(app._id)}
                        aria-label={`Select ${app.companyName}`}
                      />
                    </td>
                    <td className="px-3 py-3 font-medium">
                      <Link
                        href={`/applications/${app._id}`}
                        className="hover:text-primary hover:underline"
                      >
                        {app.companyName}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <Link
                        href={`/applications/${app._id}`}
                        className="text-foreground hover:underline"
                      >
                        {app.jobTitle}
                      </Link>
                    </td>
                    {showLocationCol && (
                      <td className="px-3 py-3 text-xs text-muted-foreground">
                        {app.location || app.workMode || "—"}
                      </td>
                    )}
                    {showSourceCol && (
                      <td className="px-3 py-3 text-xs text-muted-foreground">
                        {app.jobSource || "—"}
                      </td>
                    )}
                    <td className="px-3 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateInTz(app.appliedAt, timezone, dateFormat)}
                    </td>
                    <td className="px-3 py-3">
                      <Select
                        value={app.status}
                        onValueChange={async (val) => {
                          const res = await updateApplicationStatusAction(
                            app._id,
                            val as ApplicationStatus
                          );
                          if (res.ok) {
                            toast.success(`Status updated to ${val}`);
                            router.refresh();
                          }
                        }}
                      >
                        <SelectTrigger className="h-7 w-auto border-0 bg-transparent p-0 shadow-none focus:ring-0">
                          <StatusBadge status={app.status} />
                        </SelectTrigger>
                        <SelectContent>
                          {APPLICATION_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-3 py-3 text-xs">{app.priority}</td>
                    {showFollowUpCol && (
                      <td className="px-3 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDateInTz(
                          app.nextFollowUpAt,
                          timezone,
                          dateFormat
                        )}
                      </td>
                    )}
                    <td className="px-3 py-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/applications/${app._id}`}>
                              View Details
                            </Link>
                          </DropdownMenuItem>
                          {app.jobUrl && isSafeUrl(app.jobUrl) && (
                            <DropdownMenuItem asChild>
                              <a
                                href={app.jobUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="h-4 w-4" />
                                Open Job Link
                              </a>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={async () => {
                              await duplicateApplicationAction(app._id);
                              toast.success("Application duplicated to Saved Jobs");
                              router.refresh();
                            }}
                          >
                            <Copy className="h-4 w-4" />
                            Duplicate
                          </DropdownMenuItem>
                          {activeScope === "archived" ? (
                            <DropdownMenuItem
                              onClick={async () => {
                                await archiveApplicationAction(app._id, false);
                                toast.success("Application restored from archive");
                                router.refresh();
                              }}
                            >
                              <Archive className="h-4 w-4" />
                              Restore from Archive
                            </DropdownMenuItem>
                          ) : activeScope === "trash" ? (
                            <DropdownMenuItem
                              onClick={async () => {
                                await restoreDeletedApplicationAction(app._id);
                                toast.success("Application restored");
                                router.refresh();
                              }}
                            >
                              <Archive className="h-4 w-4" />
                              Restore
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={async () => {
                                await archiveApplicationAction(app._id, true);
                                toast.success("Application archived");
                                router.refresh();
                              }}
                            >
                              <Archive className="h-4 w-4" />
                              Archive
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-danger focus:text-danger"
                            onClick={() => setDeleteTarget(app._id)}
                          >
                            <Trash2 className="h-4 w-4" />
                            {activeScope === "trash" ? "Delete Permanently" : "Delete"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {items.map((app) => (
              <div
                key={app._id}
                className="rounded-xl border border-border bg-surface p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/applications/${app._id}`} className="min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {app.jobTitle}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {app.companyName} · {app.location || app.workMode}
                    </p>
                  </Link>
                  <StatusBadge status={app.status} />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Applied: {formatDateInTz(app.appliedAt, timezone, dateFormat)}
                  </span>
                  <span>{app.priority}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => updateParams({ page: String(page - 1) })}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => updateParams({ page: String(page + 1) })}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <ApplicationFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        defaultCurrency={defaultCurrency}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={
          activeScope === "trash"
            ? "Permanently delete application?"
            : "Delete application?"
        }
        description={
          activeScope === "trash"
            ? "This action cannot be undone. All activity logs and follow-ups for this application will be permanently removed."
            : "This application will be moved to trash and its pending follow-ups will be cancelled."
        }
        confirmLabel={
          activeScope === "trash" ? "Delete Permanently" : "Delete"
        }
        onConfirm={async () => {
          if (!deleteTarget) return;
          if (activeScope === "trash") {
            await permanentDeleteApplicationAction(deleteTarget);
            toast.success("Application permanently deleted");
          } else {
            await softDeleteApplicationAction(deleteTarget);
            toast.success("Application moved to trash");
          }
          setDeleteTarget(null);
          router.refresh();
        }}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`Delete ${selectedIds.length} applications?`}
        description="Selected applications will be deleted and their pending follow-ups cancelled."
        confirmLabel="Delete All"
        onConfirm={async () => {
          await bulkDeleteAction(selectedIds);
          setSelectedIds([]);
          setBulkDeleteOpen(false);
          toast.success("Selected applications deleted");
          router.refresh();
        }}
      />
    </div>
  );
}
