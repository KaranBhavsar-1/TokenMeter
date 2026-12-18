
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

const redis =
  url && token
    ? new Redis({ url, token })
    : null;

const limiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "1 h"),
      prefix: "meterline:intake",
    })
  : null;

export async function checkIntakeRateLimit(ip: string) {
  // Local development only: allow repeated testing.
  // Production always uses Redis rate limiting.
  if (process.env.NODE_ENV === "development") {
    return {
      success: true,
      limit: 5,
      remaining: 5,
      reset: Date.now() + 60_000,
    };
  }

  if (!limiter) {
    throw new Error("RATE_LIMIT_NOT_CONFIGURED");
  }

  return limiter.limit(ip);
}
