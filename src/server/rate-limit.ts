import "server-only";
import type { AuthContext } from "./auth";
import { ApiError } from "./http";

/** 30 requests per minute per user by default (Postgres counter, see 0011_rate_limits.sql). */
export async function rateLimit(ctx: AuthContext, bucket: string, max = 30, windowSeconds = 60): Promise<void> {
  const { data, error } = await ctx.db.rpc("hit_rate_limit", { bucket, max_hits: max, window_seconds: windowSeconds });
  if (error) return; // never block publishing because the limiter itself failed
  if (data === false) throw new ApiError(429, "rate_limited", "Too many requests. Wait a minute and try again");
}
