import React from "react";
import {
  STATUS_CONFIG,
  type ApplicationStatus,
} from "@/constants/statuses";
import { cn } from "@/lib/utils";

export function StatusBadge({
  status,
  className,
}: {
  status: ApplicationStatus | string;
  className?: string;
}) {
  const cfg =
    STATUS_CONFIG[status as ApplicationStatus] ?? STATUS_CONFIG.Applied;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        cfg.badgeClass,
        className
      )}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: cfg.dotColor }}
      />
      {cfg.label}
    </span>
  );
}
