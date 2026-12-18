"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import {
  Bookmark,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  CalendarClock,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { ApplyFlowLogo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  NotificationBell,
  type NotificationItemDTO,
} from "@/components/layout/notification-bell";
import { CommandPalette } from "@/components/layout/command-palette";
import { ApplicationFormDialog } from "@/components/applications/application-form-dialog";
import { cn, getInitials } from "@/lib/utils";

interface AppShellProps {
  children: React.ReactNode;
  user: {
    name: string;
    email: string;
    image?: string;
    defaultCurrency: string;
  };
  overdueFollowUpsCount: number;
  upcomingInterviewsCount: number;
  notifications: NotificationItemDTO[];
}

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/applications": "Applications",
  "/saved-jobs": "Saved Jobs",
  "/follow-ups": "Follow-ups",
  "/interviews": "Interviews",
  "/calendar": "Calendar",
  "/contacts": "Contacts",
  "/documents": "Documents",
  "/analytics": "Analytics",
  "/settings": "Settings",
};

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeTone?: "danger" | "primary";
  accentBg: string;
  accentText: string;
  activePill: string;
}

export function AppShell({
  children,
  user,
  overdueFollowUpsCount,
  upcomingInterviewsCount,
  notifications,
}: AppShellProps) {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [addAppOpen, setAddAppOpen] = useState(false);

  useEffect(() => {
    let rafId = 0;
    try {
      const saved = window.localStorage.getItem("applyflow_sidebar_collapsed");
      if (saved === "true") {
        rafId = window.requestAnimationFrame(() => setCollapsed(true));
      }
    } catch {
      // ignore
    }
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem("applyflow_sidebar_collapsed", String(next));
    } catch {
      // ignore
    }
  }

  const mainNav: NavItem[] = [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      accentBg: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400",
      accentText: "text-indigo-600 dark:text-indigo-400",
      activePill:
        "bg-gradient-to-r from-indigo-500/15 via-violet-500/10 to-transparent text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-500/20",
    },
    {
      label: "Applications",
      href: "/applications",
      icon: Briefcase,
      accentBg: "bg-blue-500/12 text-blue-600 dark:text-blue-400",
      accentText: "text-blue-600 dark:text-blue-400",
      activePill:
        "bg-gradient-to-r from-blue-500/15 via-cyan-500/10 to-transparent text-blue-700 dark:text-blue-300 ring-1 ring-blue-500/20",
    },
    {
      label: "Saved Jobs",
      href: "/saved-jobs",
      icon: Bookmark,
      accentBg: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
      accentText: "text-amber-600 dark:text-amber-400",
      activePill:
        "bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-transparent text-amber-700 dark:text-amber-300 ring-1 ring-amber-500/20",
    },
    {
      label: "Follow-ups",
      href: "/follow-ups",
      icon: CalendarClock,
      badge: overdueFollowUpsCount > 0 ? overdueFollowUpsCount : undefined,
      badgeTone: "danger" as const,
      accentBg: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
      accentText: "text-rose-600 dark:text-rose-400",
      activePill:
        "bg-gradient-to-r from-rose-500/15 via-pink-500/10 to-transparent text-rose-700 dark:text-rose-300 ring-1 ring-rose-500/20",
    },
    {
      label: "Interviews",
      href: "/interviews",
      icon: UserCheck,
      badge: upcomingInterviewsCount > 0 ? upcomingInterviewsCount : undefined,
      badgeTone: "primary" as const,
      accentBg: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
      accentText: "text-emerald-600 dark:text-emerald-400",
      activePill:
        "bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-transparent text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/20",
    },
    {
      label: "Calendar",
      href: "/calendar",
      icon: Calendar,
      accentBg: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
      accentText: "text-sky-600 dark:text-sky-400",
      activePill:
        "bg-gradient-to-r from-sky-500/15 via-indigo-500/10 to-transparent text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/20",
    },
  ];

  const managementNav: NavItem[] = [
    {
      label: "Contacts",
      href: "/contacts",
      icon: Users,
      accentBg: "bg-fuchsia-500/12 text-fuchsia-600 dark:text-fuchsia-400",
      accentText: "text-fuchsia-600 dark:text-fuchsia-400",
      activePill:
        "bg-gradient-to-r from-fuchsia-500/15 via-purple-500/10 to-transparent text-fuchsia-700 dark:text-fuchsia-300 ring-1 ring-fuchsia-500/20",
    },
    {
      label: "Documents",
      href: "/documents",
      icon: FileText,
      accentBg: "bg-teal-500/12 text-teal-600 dark:text-teal-400",
      accentText: "text-teal-600 dark:text-teal-400",
      activePill:
        "bg-gradient-to-r from-teal-500/15 via-emerald-500/10 to-transparent text-teal-700 dark:text-teal-300 ring-1 ring-teal-500/20",
    },
    {
      label: "Analytics",
      href: "/analytics",
      icon: TrendingUp,
      accentBg: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
      accentText: "text-violet-600 dark:text-violet-400",
      activePill:
        "bg-gradient-to-r from-violet-500/15 via-fuchsia-500/10 to-transparent text-violet-700 dark:text-violet-300 ring-1 ring-violet-500/20",
    },
  ];

  const settingsItem: NavItem = {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    accentBg: "bg-slate-500/12 text-slate-600 dark:text-slate-300",
    accentText: "text-slate-600 dark:text-slate-300",
    activePill:
      "bg-gradient-to-r from-slate-500/15 via-indigo-500/10 to-transparent text-foreground ring-1 ring-border",
  };

  const pageTitle =
    Object.entries(PAGE_TITLES).find(([k]) => pathname.startsWith(k))?.[1] ||
    "ApplyFlow";

  const renderNavLink = (item: NavItem, isCollapsed: boolean) => {
    const active =
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname.startsWith(item.href);

    const linkContent = (
      <Link
        href={item.href}
        onClick={() => setMobileOpen(false)}
        className={cn(
          "group flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-all duration-150",
          active
            ? item.activePill
            : "text-muted-foreground hover:bg-surface-elevated/90 hover:text-foreground",
          isCollapsed && "justify-center px-2"
        )}
      >
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105",
            active ? item.accentBg : "bg-muted/70 text-muted-foreground group-hover:" + item.accentText
          )}
        >
          <item.icon className="h-4 w-4" />
        </span>
        {!isCollapsed && (
          <span className="flex-1 truncate font-medium">{item.label}</span>
        )}
        {!isCollapsed && item.badge !== undefined && (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-bold leading-none",
              item.badgeTone === "danger"
                ? "bg-rose-500 text-white shadow-xs shadow-rose-500/30"
                : "bg-emerald-500 text-white shadow-xs shadow-emerald-500/30"
            )}
          >
            {item.badge}
          </span>
        )}
      </Link>
    );

    if (isCollapsed) {
      return (
        <Tooltip key={item.href}>
          <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
          <TooltipContent side="right">
            {item.label}
            {item.badge !== undefined ? ` (${item.badge})` : ""}
          </TooltipContent>
        </Tooltip>
      );
    }

    return <React.Fragment key={item.href}>{linkContent}</React.Fragment>;
  };

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex min-h-screen w-full text-foreground">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "hidden md:flex flex-col border-r border-border/80 bg-surface/90 backdrop-blur-md transition-all duration-200 shrink-0 sticky top-0 h-screen",
            collapsed ? "w-[72px]" : "w-[248px]"
          )}
        >
          <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />
          <div className="flex h-14 items-center justify-between border-b border-border/70 px-3.5">
            <Link href="/dashboard" className="overflow-hidden">
              <ApplyFlowLogo collapsed={collapsed} />
            </Link>
          </div>

          <div className="p-3">
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    className="w-full"
                    onClick={() => setAddAppOpen(true)}
                    aria-label="Add Application"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">Add Application</TooltipContent>
              </Tooltip>
            ) : (
              <Button
                className="w-full justify-start gap-2"
                onClick={() => setAddAppOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Add Application
              </Button>
            )}
          </div>

          <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-1">
            <div className="space-y-1">
              {!collapsed && (
                <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/80">
                  Workspace
                </p>
              )}
              {mainNav.map((item) => renderNavLink(item, collapsed))}
            </div>

            <div className="space-y-1">
              {!collapsed && (
                <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/80">
                  Insights & Tools
                </p>
              )}
              {managementNav.map((item) => renderNavLink(item, collapsed))}
            </div>
          </nav>

          <div className="border-t border-border/70 p-3 space-y-1">
            {renderNavLink(settingsItem, collapsed)}
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className={cn(
                "group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] font-medium text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer",
                collapsed && "justify-center px-2"
              )}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground group-hover:bg-rose-500/15 group-hover:text-rose-600 dark:group-hover:text-rose-400">
                <LogOut className="h-4 w-4" />
              </span>
              {!collapsed && <span>Logout</span>}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 flex w-68 flex-col bg-surface border-r border-border h-full shadow-2xl">
              <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />
              <div className="flex h-14 items-center justify-between border-b border-border px-4">
                <ApplyFlowLogo />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-elevated"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="p-3">
                <Button
                  className="w-full justify-start gap-2"
                  onClick={() => {
                    setMobileOpen(false);
                    setAddAppOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Add Application
                </Button>
              </div>
              <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-1">
                <div className="space-y-1">
                  {mainNav.map((item) => renderNavLink(item, false))}
                </div>
                <div className="space-y-1">
                  <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/80">
                    Insights & Tools
                  </p>
                  {managementNav.map((item) => renderNavLink(item, false))}
                </div>
              </nav>
              <div className="border-t border-border p-3 space-y-1">
                {renderNavLink(settingsItem, false)}
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] font-medium text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted/70">
                    <LogOut className="h-4 w-4" />
                  </span>
                  <span>Logout</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Navigation Bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border/70 bg-surface/80 px-4 backdrop-blur-md sm:px-6">
            <div className="flex items-center gap-2.5 min-w-0">
              <Button
                variant="ghost"
                size="icon-sm"
                className="md:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="hidden md:inline-flex"
                onClick={toggleCollapsed}
                aria-label="Toggle sidebar"
              >
                {collapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </Button>
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2 w-2 rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 shrink-0" />
                <h1 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
                  {pageTitle}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden sm:flex items-center gap-2 rounded-xl border border-border/80 bg-surface-elevated/60 px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground transition-all cursor-pointer"
              >
                <Search className="h-3.5 w-3.5 text-primary" />
                <span>Search...</span>
                <kbd className="ml-2 rounded-md border border-border bg-surface px-1.5 py-0.5 text-[10px] font-mono">
                  Ctrl+K
                </kbd>
              </button>

              <Button
                variant="ghost"
                size="icon"
                className="sm:hidden"
                onClick={() => setCmdOpen(true)}
                aria-label="Search"
              >
                <Search className="h-4 w-4" />
              </Button>

              <Button
                size="sm"
                className="hidden sm:inline-flex"
                onClick={() => setAddAppOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Quick Add
              </Button>

              <NotificationBell notifications={notifications} />

              <Button
                variant="ghost"
                size="icon"
                onClick={() =>
                  setTheme(resolvedTheme === "dark" ? "light" : "dark")
                }
                aria-label="Toggle theme"
                className="rounded-xl"
              >
                <Sun className="h-4 w-4 rotate-0 scale-100 text-amber-500 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-4 w-4 rotate-90 scale-0 text-indigo-400 transition-all dark:rotate-0 dark:scale-100" />
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-xs font-bold text-white shadow-sm ring-2 ring-primary/20 hover:ring-primary/40 transition-all cursor-pointer"
                    aria-label="User menu"
                  >
                    {getInitials(user.name)}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-0.5">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {user.name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/settings">
                      <Settings className="h-4 w-4" />
                      Settings & Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-danger focus:text-danger"
                    onClick={() => signOut({ callbackUrl: "/login" })}
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {/* Main Workspace */}
          <main className="flex-1 p-4 pb-24 sm:p-6 md:pb-8 max-w-[1440px] w-full mx-auto">
            {children}
          </main>
        </div>

        {/* Mobile Floating Add Application Button */}
        <Button
          size="icon"
          onClick={() => setAddAppOpen(true)}
          aria-label="Add Application"
          className="fixed bottom-5 right-5 z-40 h-12 w-12 rounded-full shadow-lg shadow-indigo-500/35 md:hidden"
        >
          <Plus className="h-5 w-5" />
        </Button>

        <CommandPalette
          open={cmdOpen}
          onOpenChange={setCmdOpen}
          onAddApplication={() => setAddAppOpen(true)}
        />

        <ApplicationFormDialog
          open={addAppOpen}
          onOpenChange={setAddAppOpen}
          defaultCurrency={user.defaultCurrency}
        />
      </div>
    </TooltipProvider>
  );
}
