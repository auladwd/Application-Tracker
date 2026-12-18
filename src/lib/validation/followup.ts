import { z } from "zod";
import { COMMUNICATION_METHODS, FOLLOWUP_TYPES } from "@/constants/statuses";

export const followUpSchema = z.object({
  applicationId: z.string().min(1, "Application is required"),
  contactId: z.string().optional().nullable(),
  type: z.enum(FOLLOWUP_TYPES).default("First Follow-up"),
  dueAt: z.string().min(1, "Due date is required"),
  method: z.enum(COMMUNICATION_METHODS).default("Email"),
  notes: z.string().max(3000).optional().default(""),
});

export type FollowUpInput = z.infer<typeof followUpSchema>;
