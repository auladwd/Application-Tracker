# ApplyFlow – Final Engineering & Security Audit

**Audit Date:** 2026-12-18  
**Scope:** Full-stack codebase review against the Master Prompt (Architecture, Database, Auth, UI/UX, Accessibility, Security, Analytics, Tests, and Vercel Deployment).

---

## 1. Issues Discovered & Fixed

| Area | Issue Discovered | Fix Applied | File(s) |
| :--- | :--- | :--- | :--- |
| **Hydration & Timezone** | Dashboard greeting (`new Date().getHours()`) and today's interview count (`toDateString()`) used the runtime's local timezone instead of the user's configured `timezone`, risking SSR/CSR hydration mismatches when server is UTC and browser is `Asia/Dhaka`. | Replaced with `formatInTimeZone(new Date(), timezone, "H")` and `formatDateInTz(..., timezone, "yyyy-MM-dd")`. | [dashboard-client.tsx](file:///d:/application-tracker/src/components/dashboard/dashboard-client.tsx) |
| **Archive & Trash Restore** | Server Actions for restoring archived/deleted applications and permanently deleting them existed, but `/applications` lacked UI controls to view Archived or Trash scopes and trigger Restore / Permanent Delete. | Added `Active / Archived / Trash` scope switcher and scope-aware `Restore from Archive`, `Restore`, and `Delete Permanently` (with confirmation dialog) actions. | [applications/page.tsx](file:///d:/application-tracker/src/app/%28dashboard%29/applications/page.tsx), [applications-client.tsx](file:///d:/application-tracker/src/components/applications/applications-client.tsx) |
| **Follow-up Completion** | Pending follow-ups only exposed a generic `Complete` button without an explicit `Response Received` action. | Added a `Response Received` button that marks the follow-up completed with `responseReceived = true` and updates `hadResponse` on the parent application. | [followups-client.tsx](file:///d:/application-tracker/src/components/follow-ups/followups-client.tsx) |
| **Interview Editing & Feedback** | Interviews could be scheduled, status-changed, and deleted, but lacked an Edit modal to reschedule or record `questionsAsked` and `experience`. | Added `Edit` action button and edit mode in the Interview dialog with `Questions Asked` and `Interview Experience / Feedback` fields. | [interviews-client.tsx](file:///d:/application-tracker/src/components/interviews/interviews-client.tsx) |
| **CSV Import Validation** | Empty string cells (`""`) for enum columns (`status`, `workMode`, `jobType`, `jobSource`, `priority`, `salaryCurrency`, `salaryPeriod`) in imported CSVs failed Zod enum validation instead of falling back to defaults. | Stripped empty/null enum keys before `applicationSchema.safeParse()` in `/api/import`. | [api/import/route.ts](file:///d:/application-tracker/src/app/api/import/route.ts) |
| **Windows Turbopack Build** | `next build` on Windows hit `EACCES` on loopback TCP between worker processes under Turbopack. | Enabled `experimental.turbopackPluginRuntimeStrategy: "workerThreads"` in `next.config.ts`. | [next.config.ts](file:///d:/application-tracker/next.config.ts) |

---

## 2. Verification & Test Results

All automated checks were executed after the final code edits:

| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| **ESLint** | `npm run lint` | **PASSED** | 0 errors, 0 warnings |
| **TypeScript** | `npm run typecheck` | **PASSED** | `tsc --noEmit` exited with code 0 |
| **Unit Tests** | `npm run test` | **PASSED** | 1 test file, 9/9 tests passed ([core.test.ts](file:///d:/application-tracker/tests/unit/core.test.ts)) |
| **Production Build** | `npm run build` | **PASSED** | `next build` compiled all 23 routes cleanly |
| **E2E Tests** | `npm run test:e2e` | **NOT RUN** | Requires live Next.js server + MongoDB Atlas connection |

---

## 3. Architecture & Security Verification

- **Per-User Data Isolation**: Every protected Server Action and Route Handler derives `userId` from `requireUser()` / `requireApiUser()` (backed by Auth.js JWT + `tokenVersion` check against MongoDB `User`) and scopes all queries/mutations by `userId`.
- **Input Validation & XSS/Injection**: All mutations validate payloads with Zod (`src/lib/validation/`). External URLs are restricted to `http:` / `https:` via `isSafeUrl()`. CSV exports neutralize formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) via `sanitizeCsvCell()`.
- **Rate Limiting & Token Security**: Auth endpoints (`login`, `register`, `forgot-password`) use MongoDB-backed distributed rate limiting (`src/lib/security/rateLimit.ts`). Verification and reset tokens are stored as SHA-256 hashes with TTL expiration.
- **Analytics Accuracy**: `hadResponse`, `hadInterview`, and `hadOffer` boolean flags preserve historical conversion counts even if an application later moves to `Rejected` or `Withdrawn`. `Saved` jobs are excluded from submitted metrics.

---

## 4. Remaining Limitations & External Configuration

1. **Playwright E2E & Integration Execution**: End-to-end tests ([auth.spec.ts](file:///d:/application-tracker/tests/e2e/auth.spec.ts)) require a running server and test MongoDB database (`MONGODB_URI`, `AUTH_SECRET`).
2. **External Services Required for Full Production Functionality**:
   - **MongoDB Atlas** (`MONGODB_URI`): Required for all persistence and authentication.
   - **Auth.js Secret** (`AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_APP_URL`): Required for session signing.
   - **Resend** (`RESEND_API_KEY`, `EMAIL_FROM`): Optional in development (logs links to server console), required in production for email verification, password reset, and cron reminder emails.
   - **Google OAuth** (`AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`): Optional; credentials auth works independently.
   - **Vercel Cron** (`CRON_SECRET`): Required in production to authorize `GET /api/cron/reminders` (scheduled daily at `0 3 * * *` UTC in `vercel.json`, compatible with Vercel Hobby tier).

---

## 5. Deployment Readiness Checklist

- [x] `npm run lint` passes with 0 errors
- [x] `npm run typecheck` passes with 0 errors
- [x] `npm run test` passes (9/9 unit tests)
- [x] `npm run build` succeeds cleanly
- [x] `.gitignore` excludes `.env`, `.env.local`, `.env.production`, `.next`, `node_modules`, and test artifacts
- [x] `.env.example` documents all required and optional variables
- [x] `vercel.json` configures Hobby-compatible daily cron job
- [x] `.github/workflows/ci.yml` runs lint, typecheck, unit tests, and build on push/PR
- [x] `DEPLOYMENT.md` and `README.md` provide complete setup and rollback instructions
