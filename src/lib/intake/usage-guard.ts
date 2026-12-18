import { Redis } from "@upstash/redis";

const redis =
  process.env.UPSTASH_REDIS_REST_URL &&
  process.env.UPSTASH_REDIS_REST_TOKEN
    ? Redis.fromEnv()
    : null;

const DAILY_BUDGET = Number(
  process.env.GEMINI_DAILY_BUDGET_USD ?? 5
);

const INPUT_RATE = Number(
  process.env.GEMINI_INPUT_USD_PER_MILLION
);

const OUTPUT_RATE = Number(
  process.env.GEMINI_OUTPUT_USD_PER_MILLION
);

export function estimateGeminiSpend(
  inputTokens: number,
  outputTokens: number
) {
  if (
    !Number.isFinite(INPUT_RATE) ||
    !Number.isFinite(OUTPUT_RATE) ||
    INPUT_RATE < 0 ||
    OUTPUT_RATE < 0
  ) {
    throw new Error("GEMINI_PRICING_NOT_CONFIGURED");
  }

  return (
    (inputTokens / 1_000_000) * INPUT_RATE +
    (outputTokens / 1_000_000) * OUTPUT_RATE
  );
}

export async function canUseGemini() {
  if (!redis) {
    throw new Error("USAGE_GUARD_NOT_CONFIGURED");
  }

  if (
    !Number.isFinite(DAILY_BUDGET) ||
    DAILY_BUDGET <= 0
  ) {
    throw new Error("INVALID_DAILY_BUDGET");
  }

  const day = new Date().toISOString().slice(0, 10);

  const spent = Number(
    await redis.get(`meterline:gemini:spend:${day}`) ?? 0
  );

  return spent < DAILY_BUDGET;
}

export async function recordGeminiSpend(
  amount: number
) {
  if (!redis || !Number.isFinite(amount) || amount < 0) {
    throw new Error("USAGE_GUARD_UNAVAILABLE");
  }

  const day = new Date().toISOString().slice(0, 10);

  const key = `meterline:gemini:spend:${day}`;

  await redis.incrbyfloat(key, amount);

  await redis.expire(key, 60 * 60 * 48);
}