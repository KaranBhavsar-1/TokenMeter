
import { randomUUID } from "node:crypto";
import { Redis } from "@upstash/redis";

const redis =
  process.env.UPSTASH_REDIS_REST_URL &&
  process.env.UPSTASH_REDIS_REST_TOKEN
    ? Redis.fromEnv()
    : null;

const DAILY_BUDGET = Number(
  process.env.GEMINI_DAILY_BUDGET_USD ?? 5
);

const inputRateValue = process.env.GEMINI_INPUT_USD_PER_MILLION;
const outputRateValue = process.env.GEMINI_OUTPUT_USD_PER_MILLION;

const INPUT_RATE = inputRateValue?.trim()
  ? Number(inputRateValue)
  : Number.NaN;

const OUTPUT_RATE = outputRateValue?.trim()
  ? Number(outputRateValue)
  : Number.NaN;

const MICRO_DOLLARS = 1_000_000;

const MAX_RESERVED_INPUT_TOKENS = 10_000;
const MAX_RESERVED_OUTPUT_TOKENS = 1_500;

const RESERVATION_TTL_SECONDS = 60 * 60 * 24;
const REDIS_KEY_TTL_SECONDS = 60 * 60 * 48;

export type GeminiBudgetReservation = {
  id: string;
  day: string;
  reservedMicroDollars: number;
};

function validateConfiguration() {
  if (!redis) {
    throw new Error("USAGE_GUARD_NOT_CONFIGURED");
  }

  if (!Number.isFinite(DAILY_BUDGET) || DAILY_BUDGET <= 0) {
    throw new Error("INVALID_DAILY_BUDGET");
  }

  if (
    !Number.isFinite(INPUT_RATE) ||
    !Number.isFinite(OUTPUT_RATE) ||
    INPUT_RATE < 0 ||
    OUTPUT_RATE < 0
  ) {
    throw new Error("GEMINI_PRICING_NOT_CONFIGURED");
  }
}

function toMicroDollars(amount: number) {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("INVALID_GEMINI_SPEND");
  }

  return Math.ceil(amount * MICRO_DOLLARS);
}

export function estimateGeminiSpend(
  inputTokens: number,
  outputTokens: number
) {
  if (
    !Number.isSafeInteger(inputTokens) ||
    !Number.isSafeInteger(outputTokens) ||
    inputTokens < 0 ||
    outputTokens < 0
  ) {
    throw new Error("INVALID_TOKEN_USAGE");
  }

  validateConfiguration();

  return (
    (inputTokens / 1_000_000) * INPUT_RATE +
    (outputTokens / 1_000_000) * OUTPUT_RATE
  );
}

const RESERVE_SCRIPT = `
local now = tonumber(ARGV[1])
local expiresAt = tonumber(ARGV[2])
local amount = tonumber(ARGV[3])
local budget = tonumber(ARGV[4])
local reservationId = ARGV[5]

redis.call('ZREMRANGEBYSCORE', KEYS[2], '-inf', now)

local reservations = redis.call('ZRANGE', KEYS[2], 0, -1)
local reserved = 0

for _, member in ipairs(reservations) do
  local value = string.match(member, ':(%d+)$')
  reserved = reserved + tonumber(value or '0')
end

local spent = tonumber(redis.call('GET', KEYS[1]) or '0')

if spent + reserved + amount > budget then
  return 0
end

redis.call('ZADD', KEYS[2], expiresAt, reservationId .. ':' .. amount)
redis.call('EXPIRE', KEYS[2], ${REDIS_KEY_TTL_SECONDS})

return 1
`;

const SETTLE_SCRIPT = `
local reservationId = ARGV[1]
local reservedAmount = ARGV[2]
local actualAmount = tonumber(ARGV[3])

local removed = redis.call(
  'ZREM',
  KEYS[2],
  reservationId .. ':' .. reservedAmount
)

if removed == 0 then
  return -1
end

local total = redis.call('INCRBY', KEYS[1], actualAmount)
redis.call('EXPIRE', KEYS[1], ${REDIS_KEY_TTL_SECONDS})

return total
`;

const RELEASE_SCRIPT = `
return redis.call(
  'ZREM',
  KEYS[1],
  ARGV[1] .. ':' .. ARGV[2]
)
`;

export async function reserveGeminiBudget():
  Promise<GeminiBudgetReservation | null> {
  validateConfiguration();

  const day = new Date().toISOString().slice(0, 10);

  const spentKey = `meterline:gemini:spend:${day}`;
  const reservationsKey = `meterline:gemini:reservations:${day}`;

  const reservedCost = estimateGeminiSpend(
    MAX_RESERVED_INPUT_TOKENS,
    MAX_RESERVED_OUTPUT_TOKENS
  );

  const reservedMicroDollars = toMicroDollars(reservedCost);
  const id = randomUUID();
  const now = Math.floor(Date.now() / 1000);

  const result = await redis!.eval(
    RESERVE_SCRIPT,
    [spentKey, reservationsKey],
    [
      now,
      now + RESERVATION_TTL_SECONDS,
      reservedMicroDollars,
      toMicroDollars(DAILY_BUDGET),
      id,
    ]
  );

  if (Number(result) !== 1) {
    return null;
  }

  return {
    id,
    day,
    reservedMicroDollars,
  };
}

export async function settleGeminiReservation(
  reservation: GeminiBudgetReservation,
  inputTokens: number,
  outputTokens: number
) {
  validateConfiguration();

  const actualSpend = estimateGeminiSpend(
    inputTokens,
    outputTokens
  );

  const actualMicroDollars = toMicroDollars(actualSpend);

  const spentKey =
    `meterline:gemini:spend:${reservation.day}`;

  const reservationsKey =
    `meterline:gemini:reservations:${reservation.day}`;

  const result = await redis!.eval(
    SETTLE_SCRIPT,
    [spentKey, reservationsKey],
    [
      reservation.id,
      reservation.reservedMicroDollars,
      actualMicroDollars,
    ]
  );

  if (Number(result) === -1) {
    throw new Error("GEMINI_RESERVATION_NOT_FOUND");
  }

  return actualSpend;
}

export async function releaseGeminiReservation(
  reservation: GeminiBudgetReservation
) {
  validateConfiguration();

  const reservationsKey =
    `meterline:gemini:reservations:${reservation.day}`;

  await redis!.eval(
    RELEASE_SCRIPT,
    [reservationsKey],
    [
      reservation.id,
      reservation.reservedMicroDollars,
    ]
  );
}
