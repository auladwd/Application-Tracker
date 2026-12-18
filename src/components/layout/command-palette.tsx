"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Briefcase,
  Calendar,
  FileText,
  LayoutDashboard,
  CalendarClock,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  TrendingUp,
  UserCheck,
  Users,
  Bookmark,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface SearchResults {
  applications: Array<{
    _id: string;
    companyName: string;
    jobTitle: string;
    status: string;
  }>;
  contacts: Array<{
    _id: string;
    fullName: string;
    company: string;
    designation: string;
  }>;
}

export function CommandPalette({
  open,
  onOpenChange,
  onAddApplication,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddApplication: () => void;
}) {
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>({
    applications: [],
    contacts: [],
  });

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!query.trim()) {
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query.trim())}`
        );
        if (res.ok) {
          const data = await res.json();
          setResults(data);
        }
      } catch {
        // ignore
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  function navigate(path: string) {
    onOpenChange(false);
    setQuery("");
    router.push(path);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 overflow-hidden gap-0">
        <DialogTitle className="sr-only">Command Palette</DialogTitle>
        <div className="flex items-center border-b border-border px-3">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <Input
            autoFocus
            placeholder="Search applications, contacts, or jump to a page..."
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              if (!val.trim()) {
                setResults({ applications: [], contacts: [] });
              }
            }}
            className="border-0 shadow-none focus-visible:ring-0 h-11"
          />
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {results.applications.length > 0 && (
            <div>
              <p className="px-2 py-1 text-[11px] font-semibold uppercase text-muted-foreground">
                Applications
              </p>
              {results.applications.map((app) => (
                <button
                  key={app._id}
                  type="button"
                  onClick={() => navigate(`/applications/${app._id}`)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-surface-elevated cursor-pointer"
                >
                  <span>
                    <strong>{app.companyName}</strong> – {app.jobTitle}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {app.status}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.contacts.length > 0 && (
            <div>
              <p className="px-2 py-1 text-[11px] font-semibold uppercase text-muted-foreground">
                Contacts
              </p>
              {results.contacts.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => navigate("/contacts")}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-surface-elevated cursor-pointer"
                >
                  <span>
                    <strong>{c.fullName}</strong> · {c.company}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {c.designation}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div>
            <p className="px-2 py-1 text-[11px] font-semibold uppercase text-muted-foreground">
              Quick Actions
            </p>
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onAddApplication();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-surface-elevated cursor-pointer"
            >
              <Plus className="h-4 w-4 text-primary" />
              Add New Application
            </button>
            <button
              type="button"
              onClick={() => {
                setTheme(resolvedTheme === "dark" ? "light" : "dark");
                onOpenChange(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-surface-elevated cursor-pointer"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 text-warning" />
              ) : (
                <Moon className="h-4 w-4 text-primary" />
              )}
              Switch to {resolvedTheme === "dark" ? "Light" : "Dark"} Theme
            </button>
          </div>

          <div>
            <p className="px-2 py-1 text-[11px] font-semibold uppercase text-muted-foreground">
              Navigation
            </p>
            {[
              { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
              { label: "Applications", href: "/applications", icon: Briefcase },
              { label: "Saved Jobs", href: "/saved-jobs", icon: Bookmark },
              { label: "Follow-ups", href: "/follow-ups", icon: CalendarClock },
              { label: "Interviews", href: "/interviews", icon: UserCheck },
              { label: "Calendar", href: "/calendar", icon: Calendar },
              { label: "Contacts", href: "/contacts", icon: Users },
              { label: "Documents", href: "/documents", icon: FileText },
              { label: "Analytics", href: "/analytics", icon: TrendingUp },
              { label: "Settings", href: "/settings", icon: Settings },
            ].map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => navigate(item.href)}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-surface-elevated cursor-pointer"
              >
                <item.icon className="h-4 w-4 text-muted-foreground" />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
