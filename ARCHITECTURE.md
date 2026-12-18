# ApplyFlow – System Architecture

## 1. Overview

ApplyFlow is a full-stack personal job application tracking and career management system built with **Next.js App Router**, **TypeScript (strict)**, **MongoDB Atlas (Mongoose)**, and **Auth.js**. It is designed for serverless deployment on **Vercel** with zero persistent local state and strict per-user data isolation.

```mermaid
flowchart TB
    User["User Browser (Desktop / Mobile)"] -->|"HTTPS"| NextApp["Next.js App Router (Vercel)"]
    NextApp -->|"Auth.js v5"| Auth["Auth Middleware & Session"]
    NextApp -->|"Server Components & Actions"| Services["Domain Services & Zod Validation"]
    Services -->|"Mongoose (Cached Pool)"| MongoDB["MongoDB Atlas"]
    Services -->|"Optional Transactional Email"| Resend["Resend API"]
    VercelCron["Vercel Cron Jobs"] -->|"GET /api/cron/reminders (CRON_SECRET)"| Services
```

## 2. Architectural Principles

1. **Server-First Rendering**: Pages under `src/app/(dashboard)/` are React Server Components by default. Client Components are isolated to interactive UI (forms, tables, charts, Kanban, calendar, command palette).
2. **Strict Multi-Tenant Isolation**: Every user-owned document stores `userId: ObjectId`. Server Actions and Route Handlers derive `userId` exclusively from the server-side Auth.js session and scope every query/mutation with `{ _id, userId }`.
3. **Centralized Domain Logic**:
   - `src/constants/statuses.ts`: Single source of truth for all 15 application statuses, Kanban column mappings, colors, and icons.
   - `src/lib/validation/`: Zod schemas shared between forms and Server Actions.
   - `src/services/`: Business logic for follow-up scheduling, duplicate detection, analytics aggregations, CSV/JSON import-export, and notification generation.
4. **Serverless MongoDB Connection**: `src/lib/db/connect.ts` caches the Mongoose connection across hot reloads and serverless invocations using `globalThis`.
5. **Security by Default**:
   - Passwords hashed with `bcryptjs` (cost 12).
   - Verification & password reset tokens stored as SHA-256 hashes with single-use expiration.
   - Persistent MongoDB-backed rate limiting on auth endpoints.
   - CSV export sanitization against spreadsheet formula injection (`=`, `+`, `-`, `@`).
   - Strict security headers configured in `next.config.ts`.

## 3. Folder Structure

- `src/app/(auth)/` — Login, Register, Forgot Password, Reset Password, Verify Email
- `src/app/(dashboard)/` — Protected application shell and all feature pages
- `src/app/api/` — Auth.js handler, Vercel Cron reminders, CSV/JSON export & import endpoints
- `src/actions/` — Next.js Server Actions for mutations
- `src/models/` — Mongoose schemas and indexes
- `src/services/` — Server-side domain logic and aggregations
- `src/components/` — Modular UI components grouped by domain
- `src/lib/` — DB connection, validation, email, security, date/timezone helpers
- `src/constants/` — Statuses, DevOps skills, default email templates
- `tests/` — Unit, integration, and Playwright E2E tests
