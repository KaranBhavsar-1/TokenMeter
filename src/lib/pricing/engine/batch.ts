
import type { WorkloadLine } from "../../workload-schema";
import type { ModelRecord } from "../types";
import { calculateTokenVolumes } from "./calculations";

export function calculateBatchScenario(
  workload: WorkloadLine,
  model: ModelRecord
) {
  const tokens = calculateTokenVolumes(workload);
  const percentage = workload.batchEligiblePercent / 100;

  const eligibleInput = tokens.monthlyInputTokens * percentage;
  const eligibleOutput = tokens.monthlyOutputTokens * percentage;

  // const normalInput = tokens.monthlyInputTokens - eligibleInput;
  // const normalOutput = tokens.monthlyOutputTokens - eligibleOutput;

  const pricing = model.pricing;
  const batch = pricing.batch;

  if (
    batch.status !== "supported" ||
    batch.inputPricePerMillion === undefined ||
    batch.outputPricePerMillion === undefined ||
    percentage <= 0
  ) {
    return {
      supported: false,
      baselineCost: 0,
      optimizedCost: 0,
      savings: 0,
      eligibleRequestsPercent: workload.batchEligiblePercent,
      reason: "Published batch pricing is unavailable or no requests are eligible.",
    };
  }

  const baselineCost =
    (eligibleInput / 1_000_000) * pricing.inputPricePerMillion +
    (eligibleOutput / 1_000_000) * pricing.outputPricePerMillion;

  const optimizedCost =
    (eligibleInput / 1_000_000) * batch.inputPricePerMillion +
    (eligibleOutput / 1_000_000) * batch.outputPricePerMillion;

  // Do not recommend batch processing when its published
  // prices are not cheaper than standard list pricing.
  if (optimizedCost >= baselineCost) {
    return {
      supported: false,
      baselineCost: 0,
      optimizedCost: 0,
      savings: 0,
      eligibleRequestsPercent: workload.batchEligiblePercent,
      reason:
        "Published batch pricing does not reduce the estimated eligible workload cost.",
    };
  }

  return {
    supported: true,
    baselineCost,
    optimizedCost,
    savings: Math.max(0, baselineCost - optimizedCost),
    eligibleRequestsPercent: workload.batchEligiblePercent,
    assumptions: [
      "Only the user-declared batch-eligible request percentage is included.",
      "Remaining requests retain standard list pricing.",
      "Batch requests may take up to the provider's documented batch processing window.",
    ],
  };
}
