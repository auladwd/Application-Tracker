# ApplyFlow – Personal Job Application Tracker

**Tagline:** Track Applications. Stay Organized. Get Hired.

ApplyFlow is a production-ready personal job application tracking and career management web application built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **MongoDB Atlas (Mongoose)**, and **Auth.js**. Designed primarily for DevOps and software engineers applying across LinkedIn, Bdjobs, Indeed, company career portals, referrals, and email, while supporting multiple isolated user accounts.

## Architecture Overview

```mermaid
flowchart TB
    Client["Browser (Desktop / Mobile / Light & Dark)"] -->|"HTTPS"| NextApp["Next.js App Router (Vercel)"]
    NextApp -->|"Auth.js v5"| Auth["Auth Middleware & Session"]
    NextApp -->|"Server Components & Actions"| Services["Zod Validation & Domain Services"]
    Services -->|"Mongoose (Cached Pool)"| MongoDB["MongoDB Atlas"]
    Services -->|"Transactional Email"| Resend["Resend API"]
    Cron["Vercel Cron (Daily 03:00 UTC)"] -->|"CRON_SECRET"| NextApp
```

## Key Features

- **Authentication & Data Isolation**: Registration, email/password login, optional Google OAuth, email verification, password reset, change password, account deletion, and per-user MongoDB isolation.
- **Actionable Dashboard**: Personalized greeting, dynamic KPI cards, daily application goal progress, Recharts activity & status distribution charts, today's tasks, recent applications, and upcoming interviews.
- **Application Management**: Quick-add & advanced form, duplicate detection (URL, Ref ID, Company + Role), 15 centralized statuses, Table View (pagination, filters, bulk actions, inline status) & Drag-and-Drop Kanban Board (`dnd-kit`), and detailed Activity Timeline.
- **Saved Jobs**: Track deadlines and convert saved opportunities to Applied with one click.
- **Smart Follow-ups & Email Templates**: Automatic follow-up scheduling, business-day rules, Overdue/Today/Upcoming/Completed/Cancelled tabs, snooze/reschedule, and customizable email templates with `mailto:` and Gmail compose.
- **Interviews & DevOps Question Bank**: Timezone-aware scheduling, overlap warnings, `.ics` calendar export, and a searchable DevOps interview question bank.
- **Calendar, Contacts & Documents**: Unified Month/Agenda calendar, recruiter contact manager, and resume/portfolio version tracking.
- **Analytics & DevOps Skill Tracking**: Conversion funnel, source performance, response/interview/offer rates, and personal skill gap analysis.
- **Command Palette (`Ctrl+K` / `Cmd+K`)**, **Notifications**, **CSV/JSON Import & Export** (with spreadsheet formula injection protection), and **Light/Dark/System Themes**.

## Technology Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript (strict)
- **Styling & UI**: Tailwind CSS v4, Radix UI primitives (shadcn/ui pattern), Lucide React, Recharts, dnd-kit, Sonner, next-themes
- **Backend & Database**: Next.js Server Actions & Route Handlers, MongoDB Atlas, Mongoose
- **Auth & Email**: Auth.js (`next-auth@beta`), `bcryptjs`, Resend
- **Testing**: Vitest, React Testing Library, Playwright

## Prerequisites

- Node.js 20+ (Node 22 recommended)
- npm
- A MongoDB Atlas cluster (or local MongoDB for development)

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in `MONGODB_URI`, `AUTH_SECRET`, `AUTH_URL`, and `NEXT_PUBLIC_APP_URL`.
3. **Optional development seed**:
   ```bash
   npm run seed
   ```
   *(Creates fictional demo data for `demo@applyflow.local` / `DemoPass123!` and refuses to run in production.)*
4. **Start the development server**:
   ```bash
   npm run dev
   ```

## Available npm Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Build production bundle
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript compiler check (`tsc --noEmit`)
- `npm run test` — Run Vitest unit tests
- `npm run test:e2e` — Run Playwright end-to-end tests
- `npm run seed` — Populate fictional demo data in development

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System design and folder structure
- [DATABASE.md](./DATABASE.md) — MongoDB collections and indexes
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Step-by-step Vercel & MongoDB Atlas deployment guide
- [TASKS.md](./TASKS.md) — Implementation checklist

## Security Considerations

- All inputs validated server-side with Zod.
- Every database query and mutation is scoped by the authenticated server-side `userId`.
- Passwords hashed with `bcryptjs` (cost 12); verification/reset tokens stored as SHA-256 hashes.
- Persistent MongoDB-backed rate limiting on authentication routes.
- CSV exports sanitize leading `=`, `+`, `-`, `@` characters against formula injection.
- Security headers configured in `next.config.ts`.
