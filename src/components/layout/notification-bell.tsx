"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  deleteNotificationAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/actions/settings.actions";

export interface NotificationItemDTO {
  _id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  readAt: string | null;
  createdAt: string;
}

export function NotificationBell({
  notifications,
}: {
  notifications: NotificationItemDTO[];
}) {
  const router = useRouter();
  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-3 py-2.5">
          <DropdownMenuLabel className="p-0 text-xs font-semibold text-foreground">
            Notifications ({unreadCount} unread)
          </DropdownMenuLabel>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={async () => {
                await markAllNotificationsReadAction();
                router.refresh();
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>
        <DropdownMenuSeparator className="m-0" />
        <div className="max-h-80 overflow-y-auto divide-y divide-border">
          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-muted-foreground">
              You&apos;re all caught up!
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n._id}
                className={`flex items-start gap-2 px-3 py-2.5 text-xs ${
                  n.readAt ? "opacity-70" : "bg-primary/5"
                }`}
              >
                <Link
                  href={n.link || "/dashboard"}
                  onClick={async () => {
                    if (!n.readAt) {
                      await markNotificationReadAction(n._id);
                      router.refresh();
                    }
                  }}
                  className="flex-1 space-y-0.5"
                >
                  <p className="font-medium text-foreground">{n.title}</p>
                  <p className="text-muted-foreground line-clamp-2">
                    {n.message}
                  </p>
                </Link>
                <button
                  type="button"
                  aria-label="Delete notification"
                  onClick={async () => {
                    await deleteNotificationAction(n._id);
                    router.refresh();
                  }}
                  className="p-1 text-muted-foreground hover:text-danger cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
