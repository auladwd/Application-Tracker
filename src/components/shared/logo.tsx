import React from "react";
import { cn } from "@/lib/utils";

export function ApplyFlowLogo({
  collapsed = false,
  className,
}: {
  collapsed?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="#4F46E5" />
        <path
          d="M9.5 21.5L14 10.5H17L22.5 21.5"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11.5 18H20.5"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="23.5" cy="9.5" r="2.5" fill="#A78BFA" />
      </svg>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-tight text-foreground">
            ApplyFlow
          </span>
          <span className="text-[10px] font-medium text-muted-foreground">
            Career Tracker
          </span>
        </div>
      )}
    </div>
  );
}
