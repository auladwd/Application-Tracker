import mongoose, { Schema, type Document, type Model } from "mongoose";
import { COMMUNICATION_METHODS, FOLLOWUP_TYPES } from "@/constants/statuses";

export interface IFollowUp extends Document {
  userId: mongoose.Types.ObjectId;
  applicationId: mongoose.Types.ObjectId;
  contactId?: mongoose.Types.ObjectId | null;
  companyName: string;
  jobTitle: string;
  type: (typeof FOLLOWUP_TYPES)[number];
  dueAt: Date;
  method: (typeof COMMUNICATION_METHODS)[number];
  status: "Pending" | "Completed" | "Cancelled";
  notes?: string;
  responseReceived: boolean;
  completedAt?: Date | null;
  ruleKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const FollowUpSchema = new Schema<IFollowUp>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    applicationId: {
      type: Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },
    contactId: { type: Schema.Types.ObjectId, ref: "Contact", default: null },
    companyName: { type: String, required: true, trim: true },
    jobTitle: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: FOLLOWUP_TYPES,
      default: "First Follow-up",
    },
    dueAt: { type: Date, required: true },
    method: {
      type: String,
      enum: COMMUNICATION_METHODS,
      default: "Email",
    },
    status: {
      type: String,
      enum: ["Pending", "Completed", "Cancelled"],
      default: "Pending",
    },
    notes: { type: String, default: "" },
    responseReceived: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    ruleKey: { type: String, default: "" },
  },
  { timestamps: true }
);

FollowUpSchema.index({ userId: 1, status: 1, dueAt: 1 });
FollowUpSchema.index({ userId: 1, applicationId: 1 });

export const FollowUp: Model<IFollowUp> =
  mongoose.models.FollowUp ||
  mongoose.model<IFollowUp>("FollowUp", FollowUpSchema);
