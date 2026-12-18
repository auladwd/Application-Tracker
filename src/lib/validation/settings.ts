import { z } from "zod";
import { isSafeUrl } from "@/lib/utils";

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine((v) => !v || isSafeUrl(v), {
    message: "URL must start with http:// or https://",
  });

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  phone: z.string().trim().max(40).optional().default(""),
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  portfolioUrl: optionalUrl,
});

export const preferencesSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).default("system"),
  timezone: z.string().min(1).default("Asia/Dhaka"),
  currency: z.string().min(1).default("BDT"),
  dateFormat: z.string().min(1).default("dd MMM yyyy"),
  dailyGoal: z.coerce.number().int().min(1).max(50).default(5),
  defaultView: z.enum(["table", "kanban"]).default("table"),
  followUpIntervalDays: z.coerce.number().int().min(1).max(60).default(7),
  workingDays: z.array(z.number().int().min(0).max(6)).min(1),
  autoScheduleFollowUps: z.boolean().default(true),
  reminderRules: z.object({
    firstFollowUpDays: z.coerce.number().int().min(1).max(60).default(7),
    secondFollowUpDays: z.coerce.number().int().min(1).max(60).default(7),
    interviewThankYouHours: z.coerce.number().int().min(1).max(168).default(24),
    interviewResultBusinessDays: z.coerce.number().int().min(1).max(30).default(5),
    noResponseReviewDays: z.coerce.number().int().min(7).max(90).default(21),
    deadlineReminderDays: z.coerce.number().int().min(1).max(14).default(1),
  }),
  notificationPrefs: z.object({
    inApp: z.boolean().default(true),
    emailReminders: z.boolean().default(true),
    interviewReminders: z.boolean().default(true),
    followUpReminders: z.boolean().default(true),
    deadlineReminders: z.boolean().default(true),
    dailyDigest: z.boolean().default(false),
  }),
});
