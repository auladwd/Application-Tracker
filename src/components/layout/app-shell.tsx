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

  const mainNav = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Applications", href: "/applications", icon: Briefcase },
    { label: "Saved Jobs", href: "/saved-jobs", icon: Bookmark },
    {
      label: "Follow-ups",
      href: "/follow-ups",
      icon: CalendarClock,
      badge: overdueFollowUpsCount > 0 ? overdueFollowUpsCount : undefined,
      badgeTone: "danger" as const,
    },
    {
      label: "Interviews",
      href: "/interviews",
      icon: UserCheck,
      badge: upcomingInterviewsCount > 0 ? upcomingInterviewsCount : undefined,
      badgeTone: "primary" as const,
    },
    { label: "Calendar", href: "/calendar", icon: Calendar },
  ];

  const managementNav = [
    { label: "Contacts", href: "/contacts", icon: Users },
    { label: "Documents", href: "/documents", icon: FileText },
    { label: "Analytics", href: "/analytics", icon: TrendingUp },
  ];

  const pageTitle =
    Object.entries(PAGE_TITLES).find(([k]) => pathname.startsWith(k))?.[1] ||
    "ApplyFlow";

  const renderNavLink = (
    item: {
      label: string;
      href: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
      badgeTone?: "danger" | "primary";
    },
    isCollapsed: boolean
  ) => {
    const active =
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname.startsWith(item.href);

    const linkContent = (
      <Link
        href={item.href}
        onClick={() => setMobileOpen(false)}
        className={cn(
          "group flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
          active
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-surface-elevated hover:text-foreground",
          isCollapsed && "justify-center px-2"
        )}
      >
        <item.icon className="h-4 w-4 shrink-0" />
        {!isCollapsed && <span className="flex-1 truncate">{item.label}</span>}
        {!isCollapsed && item.badge !== undefined && (
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none",
              item.badgeTone === "danger"
                ? "bg-danger/15 text-danger"
                : "bg-primary/15 text-primary"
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
      <div className="flex min-h-screen w-full bg-background text-foreground">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "hidden md:flex flex-col border-r border-border bg-surface transition-all duration-200 shrink-0 sticky top-0 h-screen",
            collapsed ? "w-[68px]" : "w-[240px]"
          )}
        >
          <div className="flex h-14 items-center justify-between border-b border-border px-3">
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
                <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Main
                </p>
              )}
              {mainNav.map((item) => renderNavLink(item, collapsed))}
            </div>

            <div className="space-y-1">
              {!collapsed && (
                <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Management
                </p>
              )}
              {managementNav.map((item) => renderNavLink(item, collapsed))}
            </div>
          </nav>

          <div className="border-t border-border p-3 space-y-1">
            {renderNavLink(
              { label: "Settings", href: "/settings", icon: Settings },
              collapsed
            )}
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium text-muted-foreground hover:bg-surface-elevated hover:text-danger transition-colors cursor-pointer",
                collapsed && "justify-center px-2"
              )}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Logout</span>}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 flex w-64 flex-col bg-surface border-r border-border h-full">
              <div className="flex h-14 items-center justify-between border-b border-border px-4">
                <ApplyFlowLogo />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="p-1 text-muted-foreground"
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
                  <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Management
                  </p>
                  {managementNav.map((item) => renderNavLink(item, false))}
                </div>
              </nav>
              <div className="border-t border-border p-3 space-y-1">
                {renderNavLink(
                  { label: "Settings", href: "/settings", icon: Settings },
                  false
                )}
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium text-muted-foreground hover:bg-surface-elevated hover:text-danger cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Navigation Bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-surface/90 px-4 backdrop-blur-sm sm:px-6">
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
              <h1 className="truncate text-sm font-semibold text-foreground sm:text-base">
                {pageTitle}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden sm:flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground transition-colors cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Search...</span>
                <kbd className="ml-2 rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] font-mono">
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
              >
                <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                    aria-label="User menu"
                  >
                    {getInitials(user.name)}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-0.5">
                      <p className="text-sm font-medium text-foreground truncate">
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
          className="fixed bottom-5 right-5 z-40 h-12 w-12 rounded-full shadow-lg md:hidden"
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
