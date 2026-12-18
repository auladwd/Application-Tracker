import { connectDB } from "@/lib/db/connect";
import { RateLimit } from "@/models/Token";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

/**
 * Persistent distributed rate limiter backed by MongoDB.
 */
export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  await connectDB();
  const now = new Date();
  const existing = await RateLimit.findOne({ key });

  if (!existing || existing.resetAt <= now) {
    const resetAt = new Date(now.getTime() + windowMs);
    await RateLimit.findOneAndUpdate(
      { key },
      { $set: { count: 1, resetAt } },
      { upsert: true, new: true }
    );
    return { allowed: true, remaining: maxRequests - 1, resetAt };
  }

  if (existing.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  const updated = await RateLimit.findOneAndUpdate(
    { key },
    { $inc: { count: 1 } },
    { new: true }
  );

  const count = updated?.count ?? existing.count + 1;
  return {
    allowed: count <= maxRequests,
    remaining: Math.max(0, maxRequests - count),
    resetAt: existing.resetAt,
  };
}
