import React from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ApplyFlowLogo } from "@/components/shared/logo";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (session?.user?.id) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="mb-6 flex flex-col items-center gap-2">
        <ApplyFlowLogo />
        <p className="text-xs text-muted-foreground">
          Track Applications. Stay Organized. Get Hired.
        </p>
      </div>
      <div className="w-full max-w-[420px] rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        {children}
      </div>
    </div>
  );
}
