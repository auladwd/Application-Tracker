import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IContact extends Document {
  userId: mongoose.Types.ObjectId;
  fullName: string;
  company: string;
  designation?: string;
  email?: string;
  phone?: string;
  linkedinUrl?: string;
  companyWebsite?: string;
  careerPage?: string;
  lastContactAt?: Date | null;
  nextContactAt?: Date | null;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ContactSchema = new Schema<IContact>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: String, required: true, trim: true, maxlength: 150 },
    designation: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    linkedinUrl: { type: String, trim: true, default: "" },
    companyWebsite: { type: String, trim: true, default: "" },
    careerPage: { type: String, trim: true, default: "" },
    lastContactAt: { type: Date, default: null },
    nextContactAt: { type: Date, default: null },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

ContactSchema.index({ userId: 1, company: 1 });
ContactSchema.index({ userId: 1, fullName: 1 });

export const Contact: Model<IContact> =
  mongoose.models.Contact ||
  mongoose.model<IContact>("Contact", ContactSchema);
