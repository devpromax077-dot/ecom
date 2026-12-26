import "server-only";
import { connectDb } from "@/server/db/connect";
import { RateLimit } from "@/server/models";

export type RateLimitResult = { allowed: boolean; remaining: number; retryAfterSeconds: number };

/**
 * Counts one request against a fixed window. The count and the window reset are updated in a
 * single write, so concurrent requests cannot both reset the same window.
 */
export async function consumeRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
  now: Date = new Date(),
): Promise<RateLimitResult> {
  await connectDb();
  const fresh = new Date(now.getTime() + windowSeconds * 1000);
  const live = { $gt: ["$resetAt", now] };

  const bucket = (await RateLimit.findOneAndUpdate(
    { key },
    [
      {
        $set: {
          count: { $cond: [live, { $add: ["$count", 1] }, 1] },
          resetAt: { $cond: [live, "$resetAt", fresh] },
        },
      },
    ] as never,
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, updatePipeline: true },
  ).lean()) as unknown as { count: number; resetAt: Date };

  const retryAfterSeconds = Math.max(
    0,
    Math.ceil((bucket.resetAt.getTime() - now.getTime()) / 1000),
  );
  return {
    allowed: bucket.count <= limit,
    remaining: Math.max(0, limit - bucket.count),
    retryAfterSeconds,
  };
}
