import React from "react";
import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { verifyEmailAction } from "@/actions/auth.actions";
import { Button } from "@/components/ui/button";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const result = token
    ? await verifyEmailAction(token)
    : { ok: false, error: "Missing verification token." };

  return (
    <div className="space-y-4 text-center">
      {result.ok ? (
        <>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold">Email verified</h1>
          <p className="text-xs text-muted-foreground">
            Your email has been verified. You can now sign in to ApplyFlow.
          </p>
        </>
      ) : (
        <>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <XCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold">Verification failed</h1>
          <p className="text-xs text-muted-foreground">{result.error}</p>
        </>
      )}
      <Button asChild className="w-full">
        <Link href="/login">Go to Sign in</Link>
      </Button>
    </div>
  );
}
