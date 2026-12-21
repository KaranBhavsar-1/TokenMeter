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
      limiter: Ratelimit.slidingWindow(30, "1 h"),
      prefix: "meterline:share-settings",
    })
  : null;

export async function checkShareRateLimit(ip: string) {
  if (process.env.NODE_ENV === "development") {
    return { success: true };
  }

  if (!limiter) {
    throw new Error("SHARE_RATE_LIMIT_NOT_CONFIGURED");
  }

  return limiter.limit(ip);
}
