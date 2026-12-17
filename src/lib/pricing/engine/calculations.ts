
import type { WorkloadLine } from "../../workload-schema";
import type { ValidatedModelCatalog } from "../schema";

import type {
  TokenVolumes,
  CostBreakdown,
  WorkloadCostResult,
  BaselineResult,
} from "./types";

/**
 * Calculate monthly token consumption.
 */
export function calculateTokenVolumes(
  workload: WorkloadLine
): TokenVolumes {
  const monthlyInputTokens =
    workload.monthlyRequests * workload.averageInputTokens;

  const monthlyOutputTokens =
    workload.monthlyRequests * workload.averageOutputTokens;

  return {
    monthlyInputTokens,
    monthlyOutputTokens,
    monthlyTotalTokens:
      monthlyInputTokens + monthlyOutputTokens,
  };
}

/**
 * Calculate cost using published standard list prices.
 * All calculations retain full JavaScript precision.
 */
export function calculateCost(
  tokens: TokenVolumes,
  inputPricePerMillion: number,
  outputPricePerMillion: number
): CostBreakdown {
  if (
    !Number.isFinite(inputPricePerMillion) ||
    !Number.isFinite(outputPricePerMillion) ||
    inputPricePerMillion < 0 ||
    outputPricePerMillion < 0
  ) {
    throw new Error("Invalid pricing values");
  }

  const inputCost =
    (tokens.monthlyInputTokens / 1_000_000) *
    inputPricePerMillion;

  const outputCost =
    (tokens.monthlyOutputTokens / 1_000_000) *
    outputPricePerMillion;

  return {
    inputCost,
    outputCost,
    totalCost: inputCost + outputCost,
  };
}

/**
 * Calculate baseline cost for one workload.
 */
export function calculateWorkloadCost(
  workload: WorkloadLine,
  catalog: ValidatedModelCatalog
): WorkloadCostResult {
  const model = catalog.models.find(
    (item) =>
      item.id === workload.modelId &&
      item.providerId === workload.providerId
  );

  if (!model) {
    throw new Error(
      `Pricing model not found: ${workload.modelId}`
    );
  }

  const tokens = calculateTokenVolumes(workload);

  const costs = calculateCost(
    tokens,
    model.pricing.inputPricePerMillion,
    model.pricing.outputPricePerMillion
  );

  return {
    workloadId: workload.id,
    modelId: model.id,
    modelName: model.displayName,
    providerId: model.providerId,
    tokens,
    costs,
  };
}

/**
 * Calculate baseline costs across all workload lines.
 */
export function calculateBaseline(
  workloads: WorkloadLine[],
  catalog: ValidatedModelCatalog
): BaselineResult {
  if (workloads.length === 0) {
    throw new Error("At least one workload is required");
  }

  const results = workloads.map((workload) =>
    calculateWorkloadCost(workload, catalog)
  );

  const totalMonthlyCost = results.reduce(
    (total, result) => total + result.costs.totalCost,
    0
  );

  return {
    currency: "USD",
    catalogVersion: catalog.version,
    pricingCheckedAt: catalog.checkedAt,
    totalMonthlyCost,
    workloads: results,
  };
}

/**
 * Round only when displaying monetary values.
 */
export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
