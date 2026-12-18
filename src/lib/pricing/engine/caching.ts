
import type { WorkloadLine } from "../../workload-schema";
import type { ModelRecord } from "../types";
import { calculateTokenVolumes } from "./calculations";

const DEFAULT_CACHE_HIT_RATE = 0.80;

export interface CacheResult {
  supported: boolean;
  baselineCost: number;
  optimizedCost: number;
  savings: number;
  repeatedTokens: number;
  cachedReadTokens: number;
  cacheWriteTokens: number;
  assumptions: string[];
  reason?: string;
}

export function calculateCachingScenario(
  workload: WorkloadLine,
  model: ModelRecord
): CacheResult {
  const tokens = calculateTokenVolumes(workload);
  const pricing = model.pricing;
  const cache = pricing.cache;

  const unsupported = (reason: string): CacheResult => ({
    supported: false,
    baselineCost: 0,
    optimizedCost: 0,
    savings: 0,
    repeatedTokens: 0,
    cachedReadTokens: 0,
    cacheWriteTokens: 0,
    assumptions: [],
    reason,
  });

  if (!cache.explicitCachingSupported) {
    return unsupported("Explicit caching is not supported.");
  }

  if (
    cache.cachedInputRead.status !== "published" ||
    cache.cacheWrite.status !== "published"
  ) {
    return unsupported("Published cache read/write prices are required.");
  }

  if (cache.storage.status !== "unsupported") {
    return unsupported(
      "Storage pricing cannot safely be calculated from the catalog's available units."
    );
  }

  const repeatedTokens =
    tokens.monthlyInputTokens *
    (workload.repeatedPrefixPercent / 100);

  if (repeatedTokens <= 0) {
    return unsupported("No repeated-prefix tokens were declared.");
  }

  const hitRate = DEFAULT_CACHE_HIT_RATE;
  const cachedReadTokens = repeatedTokens * hitRate;
  const cacheWriteTokens = repeatedTokens * (1 - hitRate);

  const normalInputTokens =
    tokens.monthlyInputTokens - repeatedTokens;

  const baselineInputCost =
    (tokens.monthlyInputTokens / 1_000_000) *
    pricing.inputPricePerMillion;

  const optimizedInputCost =
    (normalInputTokens / 1_000_000) *
      pricing.inputPricePerMillion +
    (cachedReadTokens / 1_000_000) *
      cache.cachedInputRead.usdPerMillionTokens +
    (cacheWriteTokens / 1_000_000) *
      cache.cacheWrite.usdPerMillionTokens;

  const outputCost =
    (tokens.monthlyOutputTokens / 1_000_000) *
    pricing.outputPricePerMillion;

  const baselineCost =
    baselineInputCost + outputCost;

  const optimizedCost =
    optimizedInputCost + outputCost;

  // Do not recommend caching when published cache prices
  // make the workload more expensive than standard pricing.
  if (optimizedCost >= baselineCost) {
    return unsupported(
      "Published cache pricing does not reduce the estimated workload cost."
    );
  }

  return {
    supported: true,
    baselineCost,
    optimizedCost,
    savings: Math.max(0, baselineCost - optimizedCost),
    repeatedTokens,
    cachedReadTokens,
    cacheWriteTokens,
    assumptions: [
      "80% cache hit rate; this is an estimate, not measured performance.",
      "Only the declared repeated-prefix percentage is eligible.",
      "Storage pricing is not separately applied because the catalog does not provide a usable published storage rate.",
    ],
  };
}
