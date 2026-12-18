import { z } from "zod";
import { INTERVIEW_STATUSES, INTERVIEW_TYPES } from "@/constants/statuses";
import { isSafeUrl } from "@/lib/utils";

export const interviewSchema = z
  .object({
    applicationId: z.string().min(1, "Application is required"),
    round: z.string().trim().min(1).max(60).default("Round 1"),
    type: z.enum(INTERVIEW_TYPES).default("Technical Interview"),
    startAt: z.string().min(1, "Start date & time is required"),
    endAt: z.string().min(1, "End date & time is required"),
    timezone: z.string().default("Asia/Dhaka"),
    interviewerName: z.string().trim().max(120).optional().default(""),
    interviewerEmail: z
      .string()
      .trim()
      .email("Invalid interviewer email")
      .optional()
      .or(z.literal("")),
    meetingUrl: z
      .string()
      .trim()
      .optional()
      .default("")
      .refine((v) => !v || isSafeUrl(v), {
        message: "Meeting URL must start with http:// or https://",
      }),
    location: z.string().trim().max(200).optional().default(""),
    prepNotes: z.string().max(5000).optional().default(""),
    questionsAsked: z.string().max(5000).optional().default(""),
    experience: z.string().max(3000).optional().default(""),
    result: z.string().max(1000).optional().default(""),
    nextAction: z.string().max(1000).optional().default(""),
    status: z.enum(INTERVIEW_STATUSES).default("Scheduled"),
  })
  .refine((data) => new Date(data.endAt) > new Date(data.startAt), {
    message: "End time must be after start time",
    path: ["endAt"],
  });

export type InterviewInput = z.infer<typeof interviewSchema>;
