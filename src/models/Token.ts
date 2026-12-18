import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ITokenDoc extends Document {
  userId: mongoose.Types.ObjectId;
  email: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date | null;
  createdAt: Date;
}

const TokenSchema = new Schema<ITokenDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    tokenHash: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const VerificationToken: Model<ITokenDoc> =
  mongoose.models.VerificationToken ||
  mongoose.model<ITokenDoc>("VerificationToken", TokenSchema);

export const PasswordResetToken: Model<ITokenDoc> =
  mongoose.models.PasswordResetToken ||
  mongoose.model<ITokenDoc>("PasswordResetToken", TokenSchema);

export interface IRateLimit extends Document {
  key: string;
  count: number;
  resetAt: Date;
}

const RateLimitSchema = new Schema<IRateLimit>({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 1 },
  resetAt: { type: Date, required: true, index: { expires: 0 } },
});

export const RateLimit: Model<IRateLimit> =
  mongoose.models.RateLimit ||
  mongoose.model<IRateLimit>("RateLimit", RateLimitSchema);
