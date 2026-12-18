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

export const contactSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(120),
  company: z.string().trim().min(1, "Company is required").max(150),
  designation: z.string().trim().max(120).optional().default(""),
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .optional()
    .or(z.literal("")),
  phone: z.string().trim().max(40).optional().default(""),
  linkedinUrl: optionalUrl,
  companyWebsite: optionalUrl,
  careerPage: optionalUrl,
  lastContactAt: z.string().optional().nullable(),
  nextContactAt: z.string().optional().nullable(),
  notes: z.string().max(5000).optional().default(""),
});

export type ContactInput = z.infer<typeof contactSchema>;
