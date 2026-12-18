import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IEmailTemplate extends Document {
  userId: mongoose.Types.ObjectId;
  key: string;
  name: string;
  subject: string;
  body: string;
  isCustom: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const EmailTemplateSchema = new Schema<IEmailTemplate>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    key: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    subject: { type: String, required: true },
    body: { type: String, required: true },
    isCustom: { type: Boolean, default: false },
  },
  { timestamps: true }
);

EmailTemplateSchema.index({ userId: 1, key: 1 });

export const EmailTemplate: Model<IEmailTemplate> =
  mongoose.models.EmailTemplate ||
  mongoose.model<IEmailTemplate>("EmailTemplate", EmailTemplateSchema);
