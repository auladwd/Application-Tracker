# ApplyFlow – Implementation Tasks

## Phase 1: Foundation
- [x] Inspect workspace and initialize Next.js 16 + TypeScript + Tailwind CSS v4
- [x] Install core dependencies (Mongoose, Auth.js, Zod, Recharts, dnd-kit, Lucide, etc.)
- [x] Create `ARCHITECTURE.md`, `DATABASE.md`, `.env.example`, `.gitignore`
- [x] Configure TypeScript strict mode, `package.json` scripts (`typecheck`, `test`, `test:e2e`, `seed`)
- [x] Configure design tokens, theme provider (`next-themes`), and shadcn/ui base components
- [x] Implement cached MongoDB connection utility (`src/lib/db/connect.ts`)
- [x] Create all Mongoose models with indexes and strict ownership fields
- [x] Configure Auth.js (Credentials + optional Google OAuth, JWT session handling, rate limiting)

## Phase 2: Core Application
- [x] Build authentication pages (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`)
- [x] Build protected `(dashboard)` layout with responsive Sidebar, Topbar, Mobile Drawer, and Command Palette (`Ctrl+K`)
- [x] Build Dashboard page with dynamic stats, daily goal, activity & status charts, today's tasks, recent applications, upcoming interviews
- [x] Build Application CRUD (Add/Edit dialog, duplicate detection, bulk actions, archive/restore/delete)
- [x] Build Applications Table view (server-side pagination, search, filters, quick filters, column visibility, inline status)
- [x] Build Application Details page (`/applications/[id]`) with full info, notes, and automatic activity timeline
- [x] Build Saved Jobs page (`/saved-jobs`) with one-click conversion to Applied

## Phase 3: Productivity Features
- [x] Build Smart Follow-up Management (`/follow-ups`) with auto-scheduling rules, Overdue/Today/Upcoming/Completed/Cancelled tabs
- [x] Build Email Template Management with dynamic variables, preview, copy, mailto, and Gmail compose
- [x] Build Interview Management (`/interviews`) with timezone-aware scheduling, overlap detection, `.ics` export, and DevOps Question Bank
- [x] Build Calendar view (`/calendar`) with Month/Agenda views, filters, event detail dialog, and reschedule
- [x] Build Notification Center (in-app notifications, bell dropdown, read/unread, preferences) + Vercel Cron reminder endpoint
- [x] Build Kanban Board view for Applications using `dnd-kit` with optimistic updates and status picker

## Phase 4: Management and Analytics
- [x] Build Contact Management (`/contacts`) with company/application linking
- [x] Build Document Management (`/documents`) with external URLs, default resume, and version history
- [x] Build Analytics & Reporting (`/analytics`) with date filters, conversion rates, funnel, source performance, and Recharts visualizations
- [x] Build DevOps Skill Tracking (user skill profile, demand %, missing skills, learning priorities)
- [x] Build User Settings (`/settings`) with Profile, Preferences, Notifications, Security (change password, delete account), and Data Management (CSV/JSON import & export)

## Phase 5: Production Readiness
- [x] Security review (Zod validation, ownership checks, formula injection prevention, security headers, rate limiting)
- [x] Responsive & Accessibility review (mobile cards, drawer, focus states, reduced motion, Light/Dark mode)
- [x] Write Unit & E2E tests (Vitest, Playwright)
- [x] Create `vercel.json`, GitHub Actions CI workflow (`.github/workflows/ci.yml`), and `scripts/seed.ts`
- [x] Create `README.md` (with Mermaid diagram) and `DEPLOYMENT.md`
- [x] Run `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` and verify all pass
