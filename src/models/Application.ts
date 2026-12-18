import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  APPLICATION_STATUSES,
  CURRENCIES,
  JOB_SOURCES,
  JOB_TYPES,
  PRIORITIES,
  SALARY_PERIODS,
  WORK_MODES,
  type ApplicationStatus,
} from "@/constants/statuses";

export interface IApplication extends Document {
  userId: mongoose.Types.ObjectId;
  companyName: string;
  companyWebsite?: string;
  jobTitle: string;
  jobUrl?: string;
  normalizedJobUrl?: string;
  jobRefId?: string;
  jobDescription?: string;
  location?: string;
  country?: string;
  workMode?: (typeof WORK_MODES)[number];
  jobType?: (typeof JOB_TYPES)[number];
  jobSource?: (typeof JOB_SOURCES)[number];
  requiredExperience?: string;
  requiredSkills: string[];
  deadlineAt?: Date | null;
  priority: (typeof PRIORITIES)[number];
  status: ApplicationStatus;
  appliedAt?: Date | null;
  expectedSalary?: number | null;
  offeredSalary?: number | null;
  salaryCurrency: string;
  salaryPeriod: (typeof SALARY_PERIODS)[number];
  noticePeriod?: string;
  resumeVersionId?: mongoose.Types.ObjectId | null;
  resumeVersionSnapshot?: string;
  coverLetter?: string;
  contactId?: mongoose.Types.ObjectId | null;
  nextFollowUpAt?: Date | null;
  notes?: string;
  tags: string[];
  isArchived: boolean;
  deletedAt?: Date | null;
  hadResponse: boolean;
  hadInterview: boolean;
  hadOffer: boolean;
  firstResponseAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ApplicationSchema = new Schema<IApplication>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    companyName: { type: String, required: true, trim: true, maxlength: 150 },
    companyWebsite: { type: String, trim: true, default: "" },
    jobTitle: { type: String, required: true, trim: true, maxlength: 180 },
    jobUrl: { type: String, trim: true, default: "" },
    normalizedJobUrl: { type: String, trim: true, default: "" },
    jobRefId: { type: String, trim: true, default: "" },
    jobDescription: { type: String, default: "" },
    location: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "" },
    workMode: { type: String, enum: WORK_MODES, default: "Remote" },
    jobType: { type: String, enum: JOB_TYPES, default: "Full-time" },
    jobSource: { type: String, enum: JOB_SOURCES, default: "LinkedIn" },
    requiredExperience: { type: String, trim: true, default: "" },
    requiredSkills: { type: [String], default: [] },
    deadlineAt: { type: Date, default: null },
    priority: { type: String, enum: PRIORITIES, default: "Medium" },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: "Applied",
    },
    appliedAt: { type: Date, default: null },
    expectedSalary: { type: Number, default: null },
    offeredSalary: { type: Number, default: null },
    salaryCurrency: { type: String, enum: CURRENCIES, default: "BDT" },
    salaryPeriod: { type: String, enum: SALARY_PERIODS, default: "Monthly" },
    noticePeriod: { type: String, trim: true, default: "" },
    resumeVersionId: {
      type: Schema.Types.ObjectId,
      ref: "DocumentItem",
      default: null,
    },
    resumeVersionSnapshot: { type: String, default: "" },
    coverLetter: { type: String, default: "" },
    contactId: { type: Schema.Types.ObjectId, ref: "Contact", default: null },
    nextFollowUpAt: { type: Date, default: null },
    notes: { type: String, default: "" },
    tags: { type: [String], default: [] },
    isArchived: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    hadResponse: { type: Boolean, default: false },
    hadInterview: { type: Boolean, default: false },
    hadOffer: { type: Boolean, default: false },
    firstResponseAt: { type: Date, default: null },
  },
  { timestamps: true }
);

ApplicationSchema.index({ userId: 1, status: 1, deletedAt: 1, isArchived: 1 });
ApplicationSchema.index({ userId: 1, appliedAt: -1 });
ApplicationSchema.index({ userId: 1, companyName: 1 });
ApplicationSchema.index({ userId: 1, normalizedJobUrl: 1 });
ApplicationSchema.index({ userId: 1, updatedAt: -1 });

export const Application: Model<IApplication> =
  mongoose.models.Application ||
  mongoose.model<IApplication>("Application", ApplicationSchema);
