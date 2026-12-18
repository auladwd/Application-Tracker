import mongoose, { Schema, type Document, type Model } from "mongoose";

export const DOCUMENT_TYPES = [
  "Resume",
  "Cover Letter",
  "Certificate",
  "Portfolio",
  "GitHub Profile",
  "LinkedIn Profile",
  "Other",
] as const;

export interface IDocumentItem extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  type: (typeof DOCUMENT_TYPES)[number];
  version: string;
  externalUrl: string;
  description?: string;
  isDefault: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentSchema = new Schema<IDocumentItem>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    type: { type: String, enum: DOCUMENT_TYPES, default: "Resume" },
    version: { type: String, default: "v1.0", trim: true },
    externalUrl: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    isDefault: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

DocumentSchema.index({ userId: 1, type: 1 });

export const DocumentItem: Model<IDocumentItem> =
  mongoose.models.DocumentItem ||
  mongoose.model<IDocumentItem>("DocumentItem", DocumentSchema);
