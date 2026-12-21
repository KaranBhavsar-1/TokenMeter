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
      limiter: Ratelimit.slidingWindow(60, "1 h"),
      prefix: "meterline:public-reports",
    })
  : null;

export async function checkPublicReportRateLimit(ip: string) {
  if (process.env.NODE_ENV === "development") {
    return { success: true };
  }

  if (!limiter) {
    throw new Error("PUBLIC_REPORT_RATE_LIMIT_NOT_CONFIGURED");
  }

  return limiter.limit(ip);
}