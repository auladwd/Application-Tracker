export const APPLICATION_STATUSES = [
  "Saved",
  "Applied",
  "Under Review",
  "Shortlisted",
  "Screening Call",
  "Assessment",
  "Technical Interview",
  "HR Interview",
  "Final Interview",
  "Offered",
  "Accepted",
  "Rejected",
  "No Response",
  "Withdrawn",
  "Joined",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export type StatusCategory =
  | "saved"
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "closed";

export type KanbanColumnId =
  | "saved"
  | "applied"
  | "screening"
  | "interview"
  | "offered"
  | "closed";

export interface StatusConfig {
  label: ApplicationStatus;
  category: StatusCategory;
  kanbanColumn: KanbanColumnId;
  badgeClass: string;
  dotColor: string;
  chartColor: string;
  isSubmitted: boolean;
  isActive: boolean;
  isTerminal: boolean;
  countsAsResponse: boolean;
  countsAsInterview: boolean;
  countsAsOffer: boolean;
}

export const STATUS_CONFIG: Record<ApplicationStatus, StatusConfig> = {
  Saved: {
    label: "Saved",
    category: "saved",
    kanbanColumn: "saved",
    badgeClass:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    dotColor: "#64748b",
    chartColor: "#64748b",
    isSubmitted: false,
    isActive: false,
    isTerminal: false,
    countsAsResponse: false,
    countsAsInterview: false,
    countsAsOffer: false,
  },
  Applied: {
    label: "Applied",
    category: "applied",
    kanbanColumn: "applied",
    badgeClass:
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800",
    dotColor: "#4f46e5",
    chartColor: "#4f46e5",
    isSubmitted: true,
    isActive: true,
    isTerminal: false,
    countsAsResponse: false,
    countsAsInterview: false,
    countsAsOffer: false,
  },
  "Under Review": {
    label: "Under Review",
    category: "applied",
    kanbanColumn: "applied",
    badgeClass:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
    dotColor: "#2563eb",
    chartColor: "#2563eb",
    isSubmitted: true,
    isActive: true,
    isTerminal: false,
    countsAsResponse: true,
    countsAsInterview: false,
    countsAsOffer: false,
  },
  Shortlisted: {
    label: "Shortlisted",
    category: "screening",
    kanbanColumn: "screening",
    badgeClass:
      "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800",
    dotColor: "#0891b2",
    chartColor: "#0891b2",
    isSubmitted: true,
    isActive: true,
    isTerminal: false,
    countsAsResponse: true,
    countsAsInterview: false,
    countsAsOffer: false,
  },
  "Screening Call": {
    label: "Screening Call",
    category: "screening",
    kanbanColumn: "screening",
    badgeClass:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
    dotColor: "#0284c7",
    chartColor: "#0284c7",
    isSubmitted: true,
    isActive: true,
    isTerminal: false,
    countsAsResponse: true,
    countsAsInterview: true,
    countsAsOffer: false,
  },
  Assessment: {
    label: "Assessment",
    category: "screening",
    kanbanColumn: "screening",
    badgeClass:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    dotColor: "#d97706",
    chartColor: "#d97706",
    isSubmitted: true,
    isActive: true,
    isTerminal: false,
    countsAsResponse: true,
    countsAsInterview: false,
    countsAsOffer: false,
  },
  "Technical Interview": {
    label: "Technical Interview",
    category: "interview",
    kanbanColumn: "interview",
    badgeClass:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800",
    dotColor: "#7c3aed",
    chartColor: "#7c3aed",
    isSubmitted: true,
    isActive: true,
    isTerminal: false,
    countsAsResponse: true,
    countsAsInterview: true,
    countsAsOffer: false,
  },
  "HR Interview": {
    label: "HR Interview",
    category: "interview",
    kanbanColumn: "interview",
    badgeClass:
      "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
    dotColor: "#9333ea",
    chartColor: "#9333ea",
    isSubmitted: true,
    isActive: true,
    isTerminal: false,
    countsAsResponse: true,
    countsAsInterview: true,
    countsAsOffer: false,
  },
  "Final Interview": {
    label: "Final Interview",
    category: "interview",
    kanbanColumn: "interview",
    badgeClass:
      "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 dark:border-fuchsia-800",
    dotColor: "#c026d3",
    chartColor: "#c026d3",
    isSubmitted: true,
    isActive: true,
    isTerminal: false,
    countsAsResponse: true,
    countsAsInterview: true,
    countsAsOffer: false,
  },
  Offered: {
    label: "Offered",
    category: "offer",
    kanbanColumn: "offered",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    dotColor: "#059669",
    chartColor: "#059669",
    isSubmitted: true,
    isActive: true,
    isTerminal: false,
    countsAsResponse: true,
    countsAsInterview: true,
    countsAsOffer: true,
  },
  Accepted: {
    label: "Accepted",
    category: "offer",
    kanbanColumn: "offered",
    badgeClass:
      "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/60 dark:text-green-300 dark:border-green-800",
    dotColor: "#16a34a",
    chartColor: "#16a34a",
    isSubmitted: true,
    isActive: false,
    isTerminal: true,
    countsAsResponse: true,
    countsAsInterview: true,
    countsAsOffer: true,
  },
  Joined: {
    label: "Joined",
    category: "offer",
    kanbanColumn: "offered",
    badgeClass:
      "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800",
    dotColor: "#0d9488",
    chartColor: "#0d9488",
    isSubmitted: true,
    isActive: false,
    isTerminal: true,
    countsAsResponse: true,
    countsAsInterview: true,
    countsAsOffer: true,
  },
  Rejected: {
    label: "Rejected",
    category: "closed",
    kanbanColumn: "closed",
    badgeClass:
      "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800",
    dotColor: "#dc2626",
    chartColor: "#dc2626",
    isSubmitted: true,
    isActive: false,
    isTerminal: true,
    countsAsResponse: true,
    countsAsInterview: false,
    countsAsOffer: false,
  },
  "No Response": {
    label: "No Response",
    category: "closed",
    kanbanColumn: "closed",
    badgeClass:
      "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
    dotColor: "#71717a",
    chartColor: "#71717a",
    isSubmitted: true,
    isActive: false,
    isTerminal: true,
    countsAsResponse: false,
    countsAsInterview: false,
    countsAsOffer: false,
  },
  Withdrawn: {
    label: "Withdrawn",
    category: "closed",
    kanbanColumn: "closed",
    badgeClass:
      "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800",
    dotColor: "#ea580c",
    chartColor: "#ea580c",
    isSubmitted: true,
    isActive: false,
    isTerminal: true,
    countsAsResponse: false,
    countsAsInterview: false,
    countsAsOffer: false,
  },
};

export const KANBAN_COLUMNS: {
  id: KanbanColumnId;
  title: string;
  statuses: ApplicationStatus[];
  defaultStatus: ApplicationStatus;
}[] = [
  {
    id: "saved",
    title: "Saved",
    statuses: ["Saved"],
    defaultStatus: "Saved",
  },
  {
    id: "applied",
    title: "Applied",
    statuses: ["Applied", "Under Review"],
    defaultStatus: "Applied",
  },
  {
    id: "screening",
    title: "Screening",
    statuses: ["Shortlisted", "Screening Call", "Assessment"],
    defaultStatus: "Screening Call",
  },
  {
    id: "interview",
    title: "Interview",
    statuses: ["Technical Interview", "HR Interview", "Final Interview"],
    defaultStatus: "Technical Interview",
  },
  {
    id: "offered",
    title: "Offered",
    statuses: ["Offered", "Accepted", "Joined"],
    defaultStatus: "Offered",
  },
  {
    id: "closed",
    title: "Closed",
    statuses: ["Rejected", "No Response", "Withdrawn"],
    defaultStatus: "Rejected",
  },
];

export const WORK_MODES = ["Remote", "Hybrid", "On-site"] as const;
export const JOB_TYPES = [
  "Full-time",
  "Part-time",
  "Contract",
  "Internship",
  "Freelance",
] as const;
export const JOB_SOURCES = [
  "LinkedIn",
  "Bdjobs",
  "Indeed",
  "Glassdoor",
  "Company Career Website",
  "Email",
  "Referral",
  "Facebook",
  "Other",
] as const;
export const PRIORITIES = ["High", "Medium", "Low"] as const;
export const CURRENCIES = ["BDT", "USD", "EUR", "GBP", "INR", "CAD", "AUD"] as const;
export const SALARY_PERIODS = ["Monthly", "Yearly", "Hourly"] as const;

export const INTERVIEW_STATUSES = [
  "Scheduled",
  "Completed",
  "Rescheduled",
  "Cancelled",
  "Passed",
  "Failed",
] as const;

export const INTERVIEW_TYPES = [
  "Phone Call",
  "HR Screening",
  "Technical Interview",
  "Practical Assessment",
  "System Design",
  "Final Interview",
  "On-site Interview",
  "Other",
] as const;

export const COMMUNICATION_METHODS = [
  "Email",
  "Phone",
  "LinkedIn",
  "WhatsApp",
  "Other",
] as const;

export const FOLLOWUP_TYPES = [
  "First Follow-up",
  "Second Follow-up",
  "Interview Thank-You",
  "Interview Result Inquiry",
  "Deadline Reminder",
  "No-Response Review",
  "Custom",
] as const;
