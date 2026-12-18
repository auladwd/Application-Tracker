import mongoose, { Schema, type Document, type Model } from "mongoose";
import { INTERVIEW_STATUSES, INTERVIEW_TYPES } from "@/constants/statuses";

export interface IInterview extends Document {
  userId: mongoose.Types.ObjectId;
  applicationId: mongoose.Types.ObjectId;
  companyName: string;
  jobTitle: string;
  round: string;
  type: (typeof INTERVIEW_TYPES)[number];
  startAt: Date;
  endAt: Date;
  timezone: string;
  interviewerName?: string;
  interviewerEmail?: string;
  meetingUrl?: string;
  location?: string;
  prepNotes?: string;
  questionsAsked?: string;
  experience?: string;
  result?: string;
  nextAction?: string;
  status: (typeof INTERVIEW_STATUSES)[number];
  createdAt: Date;
  updatedAt: Date;
}

const InterviewSchema = new Schema<IInterview>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    applicationId: {
      type: Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },
    companyName: { type: String, required: true, trim: true },
    jobTitle: { type: String, required: true, trim: true },
    round: { type: String, default: "Round 1", trim: true },
    type: {
      type: String,
      enum: INTERVIEW_TYPES,
      default: "Technical Interview",
    },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    timezone: { type: String, default: "Asia/Dhaka" },
    interviewerName: { type: String, default: "" },
    interviewerEmail: { type: String, default: "" },
    meetingUrl: { type: String, default: "" },
    location: { type: String, default: "" },
    prepNotes: { type: String, default: "" },
    questionsAsked: { type: String, default: "" },
    experience: { type: String, default: "" },
    result: { type: String, default: "" },
    nextAction: { type: String, default: "" },
    status: {
      type: String,
      enum: INTERVIEW_STATUSES,
      default: "Scheduled",
    },
  },
  { timestamps: true }
);

InterviewSchema.index({ userId: 1, startAt: 1 });
InterviewSchema.index({ userId: 1, applicationId: 1 });

export const Interview: Model<IInterview> =
  mongoose.models.Interview ||
  mongoose.model<IInterview>("Interview", InterviewSchema);
