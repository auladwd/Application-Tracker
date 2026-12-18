import { z } from "zod";
import { DOCUMENT_TYPES } from "@/models/Document";
import { isSafeUrl } from "@/lib/utils";

export const documentSchema = z.object({
  name: z.string().trim().min(1, "Document name is required").max(150),
  type: z.enum(DOCUMENT_TYPES).default("Resume"),
  version: z.string().trim().min(1).max(40).default("v1.0"),
  externalUrl: z
    .string()
    .trim()
    .min(1, "Document URL is required")
    .refine((v) => isSafeUrl(v), {
      message: "URL must start with http:// or https://",
    }),
  description: z.string().max(1000).optional().default(""),
  isDefault: z.boolean().default(false),
});

export type DocumentInput = z.infer<typeof documentSchema>;
