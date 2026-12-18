import mongoose, { Schema, type Document, type Model } from "mongoose";
import { SKILL_PROFICIENCY_LEVELS, type SkillProficiency } from "@/constants/skills";

export interface IUserSkill {
  name: string;
  level: SkillProficiency;
}

export interface IUserPreferences {
  theme: "light" | "dark" | "system";
  timezone: string;
  currency: string;
  dateFormat: string;
  dailyGoal: number;
  defaultView: "table" | "kanban";
  followUpIntervalDays: number;
  workingDays: number[]; // 0=Sun .. 6=Sat (default: Sun-Thu [0,1,2,3,4] or Mon-Fri [1,2,3,4,5])
  autoScheduleFollowUps: boolean;
  reminderRules: {
    firstFollowUpDays: number;
    secondFollowUpDays: number;
    interviewThankYouHours: number;
    interviewResultBusinessDays: number;
    noResponseReviewDays: number;
    deadlineReminderDays: number;
  };
  notificationPrefs: {
    inApp: boolean;
    emailReminders: boolean;
    interviewReminders: boolean;
    followUpReminders: boolean;
    deadlineReminders: boolean;
    dailyDigest: boolean;
  };
}

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash?: string;
  emailVerified?: Date | null;
  image?: string;
  phone?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  provider: "credentials" | "google";
  tokenVersion: number;
  preferences: IUserPreferences;
  skills: IUserSkill[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, select: false },
    emailVerified: { type: Date, default: null },
    image: { type: String, default: "" },
    phone: { type: String, default: "" },
    linkedinUrl: { type: String, default: "" },
    githubUrl: { type: String, default: "" },
    portfolioUrl: { type: String, default: "" },
    provider: {
      type: String,
      enum: ["credentials", "google"],
      default: "credentials",
    },
    tokenVersion: { type: Number, default: 0 },
    preferences: {
      theme: {
        type: String,
        enum: ["light", "dark", "system"],
        default: "system",
      },
      timezone: { type: String, default: "Asia/Dhaka" },
      currency: { type: String, default: "BDT" },
      dateFormat: { type: String, default: "dd MMM yyyy" },
      dailyGoal: { type: Number, default: 5, min: 1, max: 50 },
      defaultView: {
        type: String,
        enum: ["table", "kanban"],
        default: "table",
      },
      followUpIntervalDays: { type: Number, default: 7, min: 1, max: 60 },
      workingDays: { type: [Number], default: [0, 1, 2, 3, 4] },
      autoScheduleFollowUps: { type: Boolean, default: true },
      reminderRules: {
        firstFollowUpDays: { type: Number, default: 7, min: 1, max: 60 },
        secondFollowUpDays: { type: Number, default: 7, min: 1, max: 60 },
        interviewThankYouHours: { type: Number, default: 24, min: 1, max: 168 },
        interviewResultBusinessDays: { type: Number, default: 5, min: 1, max: 30 },
        noResponseReviewDays: { type: Number, default: 21, min: 7, max: 90 },
        deadlineReminderDays: { type: Number, default: 1, min: 1, max: 14 },
      },
      notificationPrefs: {
        inApp: { type: Boolean, default: true },
        emailReminders: { type: Boolean, default: true },
        interviewReminders: { type: Boolean, default: true },
        followUpReminders: { type: Boolean, default: true },
        deadlineReminders: { type: Boolean, default: true },
        dailyDigest: { type: Boolean, default: false },
      },
    },
    skills: [
      {
        name: { type: String, required: true, trim: true },
        level: {
          type: String,
          enum: SKILL_PROFICIENCY_LEVELS,
          default: "Intermediate",
        },
      },
    ],
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
