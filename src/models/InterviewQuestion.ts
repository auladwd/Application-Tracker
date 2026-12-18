import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  INTERVIEW_QUESTION_TOPICS,
  QUESTION_DIFFICULTIES,
} from "@/constants/skills";

export interface IInterviewQuestion extends Document {
  userId: mongoose.Types.ObjectId;
  question: string;
  answer?: string;
  topic: (typeof INTERVIEW_QUESTION_TOPICS)[number];
  difficulty: (typeof QUESTION_DIFFICULTIES)[number];
  company?: string;
  interviewId?: mongoose.Types.ObjectId | null;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const InterviewQuestionSchema = new Schema<IInterviewQuestion>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    question: { type: String, required: true, trim: true },
    answer: { type: String, default: "" },
    topic: {
      type: String,
      enum: INTERVIEW_QUESTION_TOPICS,
      default: "Kubernetes",
    },
    difficulty: {
      type: String,
      enum: QUESTION_DIFFICULTIES,
      default: "Medium",
    },
    company: { type: String, trim: true, default: "" },
    interviewId: {
      type: Schema.Types.ObjectId,
      ref: "Interview",
      default: null,
    },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

InterviewQuestionSchema.index({ userId: 1, topic: 1 });

export const InterviewQuestion: Model<IInterviewQuestion> =
  mongoose.models.InterviewQuestion ||
  mongoose.model<IInterviewQuestion>(
    "InterviewQuestion",
    InterviewQuestionSchema
  );
