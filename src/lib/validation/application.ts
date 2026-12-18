import { z } from "zod";
import {
  APPLICATION_STATUSES,
  CURRENCIES,
  JOB_SOURCES,
  JOB_TYPES,
  PRIORITIES,
  SALARY_PERIODS,
  WORK_MODES,
} from "@/constants/statuses";
import { isSafeUrl } from "@/lib/utils";

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine((val) => !val || isSafeUrl(val), {
    message: "URL must start with http:// or https://",
  });

export const applicationSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required").max(150),
  companyWebsite: optionalUrl,
  jobTitle: z.string().trim().min(1, "Job title is required").max(180),
  jobUrl: optionalUrl,
  jobRefId: z.string().trim().max(100).optional().default(""),
  jobDescription: z.string().max(25000).optional().default(""),
  location: z.string().trim().max(120).optional().default(""),
  country: z.string().trim().max(80).optional().default(""),
  workMode: z.enum(WORK_MODES).default("Remote"),
  jobType: z.enum(JOB_TYPES).default("Full-time"),
  jobSource: z.enum(JOB_SOURCES).default("LinkedIn"),
  requiredExperience: z.string().trim().max(80).optional().default(""),
  requiredSkills: z.array(z.string().trim().max(50)).default([]),
  deadlineAt: z.string().optional().nullable(),
  priority: z.enum(PRIORITIES).default("Medium"),
  status: z.enum(APPLICATION_STATUSES).default("Applied"),
  appliedAt: z.string().optional().nullable(),
  expectedSalary: z.coerce.number().nonnegative().optional().nullable(),
  offeredSalary: z.coerce.number().nonnegative().optional().nullable(),
  salaryCurrency: z.enum(CURRENCIES).default("BDT"),
  salaryPeriod: z.enum(SALARY_PERIODS).default("Monthly"),
  noticePeriod: z.string().trim().max(60).optional().default(""),
  resumeVersionId: z.string().optional().nullable(),
  coverLetter: z.string().max(10000).optional().default(""),
  contactId: z.string().optional().nullable(),
  nextFollowUpAt: z.string().optional().nullable(),
  notes: z.string().max(10000).optional().default(""),
  tags: z.array(z.string().trim().max(40)).default([]),
  forceCreate: z.boolean().optional().default(false),
});

export type ApplicationInput = z.infer<typeof applicationSchema>;
