import mongoose, { Schema, type Document, type Model } from "mongoose";

export const NOTIFICATION_TYPES = [
  "followup_due",
  "followup_overdue",
  "upcoming_interview",
  "application_deadline",
  "pending_assessment",
  "daily_goal_achieved",
  "offer_received",
] as const;

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  type: (typeof NOTIFICATION_TYPES)[number];
  title: string;
  message: string;
  link?: string;
  dedupeKey: string;
  readAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, default: "/dashboard" },
    dedupeKey: { type: String, required: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

NotificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 });
NotificationSchema.index({ userId: 1, dedupeKey: 1 }, { unique: true });

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);

export interface IReminderLog extends Document {
  userId: mongoose.Types.ObjectId;
  dedupeKey: string;
  channel: "email" | "in_app";
  status: "sent" | "failed";
  sentAt: Date;
  error?: string;
}

const ReminderLogSchema = new Schema<IReminderLog>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  dedupeKey: { type: String, required: true, unique: true },
  channel: { type: String, enum: ["email", "in_app"], default: "email" },
  status: { type: String, enum: ["sent", "failed"], default: "sent" },
  sentAt: { type: Date, default: Date.now },
  error: { type: String, default: "" },
});

ReminderLogSchema.index({ sentAt: 1 });

export const ReminderLog: Model<IReminderLog> =
  mongoose.models.ReminderLog ||
  mongoose.model<IReminderLog>("ReminderLog", ReminderLogSchema);
