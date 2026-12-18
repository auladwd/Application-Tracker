import mongoose, { Schema, type Document, type Model } from "mongoose";

export const ACTIVITY_TYPES = [
  "created",
  "submitted",
  "status_changed",
  "followup_scheduled",
  "followup_completed",
  "interview_scheduled",
  "interview_completed",
  "note_added",
  "offer_received",
  "archived",
  "restored",
  "updated",
] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export interface IActivity extends Document {
  userId: mongoose.Types.ObjectId;
  applicationId: mongoose.Types.ObjectId;
  type: ActivityType;
  description: string;
  previousValue?: string;
  newValue?: string;
  createdAt: Date;
}

const ActivitySchema = new Schema<IActivity>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    applicationId: {
      type: Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    description: { type: String, required: true },
    previousValue: { type: String, default: "" },
    newValue: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ActivitySchema.index({ userId: 1, applicationId: 1, createdAt: -1 });

export const Activity: Model<IActivity> =
  mongoose.models.Activity ||
  mongoose.model<IActivity>("Activity", ActivitySchema);
