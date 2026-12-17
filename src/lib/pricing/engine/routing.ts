
import type { WorkloadLine } from "../../workload-schema";
import type { ValidatedModelCatalog } from "../schema";
import { calculateTokenVolumes, calculateCost } from "./calculations";
import { getEligibleModels } from "./eligibility";

const EASY_REQUEST_SHARE = 0.30;

const ROUTABLE_TASKS = [
  "chat",
  "classification_extraction",
  "summarization",
  "rag_qa",
];

export type RoutingResult =
  | {
      supported: false;
      optimizedCost: 0;
      savings: 0;
      easyShare: number;
      reason: string;
    }
  | {
      supported: true;
      optimizedCost: number;
      savings: number;
      easyShare: number;
      easyModelId: string;
      hardShare: number;
      assumptions: string[];
    };

export function calculateRoutingScenario(
  workload: WorkloadLine,
  catalog: ValidatedModelCatalog
): RoutingResult {
  const current = catalog.models.find(
    (m) =>
      m.id === workload.modelId &&
      m.providerId === workload.providerId
  );

  if (!current) {
    throw new Error(`Model not found: ${workload.modelId}`);
  }

  if (!ROUTABLE_TASKS.includes(workload.taskType)) {
    return {
      supported: false,
      optimizedCost: 0,
      savings: 0,
      easyShare: EASY_REQUEST_SHARE,
      reason:
        "This task is not enabled for the illustrative routing scenario.",
    };
  }

  // IMPORTANT: Preserve the user's original quality requirement.
  // Never replace it with "cheapest_that_works".
  const eligibleModels = getEligibleModels(workload, catalog);

  const tokens = calculateTokenVolumes(workload);

  const currentCost = calculateCost(
    tokens,
    current.pricing.inputPricePerMillion,
    current.pricing.outputPricePerMillion
  ).totalCost;

  const smallModels = eligibleModels
    .filter(
      (model) =>
        model.tier === "small" &&
        model.id !== current.id
    )
    .map((model) => ({
      model,
      cost: calculateCost(
        tokens,
        model.pricing.inputPricePerMillion,
        model.pricing.outputPricePerMillion
      ).totalCost,
    }))
    .filter((option) => option.cost < currentCost)
    .sort((a, b) => a.cost - b.cost);

  if (smallModels.length === 0) {
    return {
      supported: false,
      optimizedCost: 0,
      savings: 0,
      easyShare: EASY_REQUEST_SHARE,
      reason:
        "No cheaper small model satisfies this workload's quality requirement.",
    };
  }

  const easyModel = smallModels[0].model;

  const easyTokens = {
    monthlyInputTokens:
      tokens.monthlyInputTokens * EASY_REQUEST_SHARE,
    monthlyOutputTokens:
      tokens.monthlyOutputTokens * EASY_REQUEST_SHARE,
    monthlyTotalTokens:
      tokens.monthlyTotalTokens * EASY_REQUEST_SHARE,
  };

  const hardTokens = {
    monthlyInputTokens:
      tokens.monthlyInputTokens * (1 - EASY_REQUEST_SHARE),
    monthlyOutputTokens:
      tokens.monthlyOutputTokens * (1 - EASY_REQUEST_SHARE),
    monthlyTotalTokens:
      tokens.monthlyTotalTokens * (1 - EASY_REQUEST_SHARE),
  };

  const easyCost = calculateCost(
    easyTokens,
    easyModel.pricing.inputPricePerMillion,
    easyModel.pricing.outputPricePerMillion
  ).totalCost;

  const hardCost = calculateCost(
    hardTokens,
    current.pricing.inputPricePerMillion,
    current.pricing.outputPricePerMillion
  ).totalCost;

  const optimizedCost = easyCost + hardCost;
  const savings = currentCost - optimizedCost;

  if (savings <= 0) {
    return {
      supported: false,
      optimizedCost: 0,
      savings: 0,
      easyShare: EASY_REQUEST_SHARE,
      reason: "Routing does not produce positive estimated savings.",
    };
  }

  return {
    supported: true,
    optimizedCost,
    savings,
    easyShare: EASY_REQUEST_SHARE,
    easyModelId: easyModel.id,
    hardShare: 1 - EASY_REQUEST_SHARE,
    assumptions: [
      "30% of requests are assumed to be easy.",
      "70% remain on the current model.",
      "The original workload quality requirement is respected.",
      "Routing is an alternative to global model downgrade.",
      "Actual routing requires request classification and quality validation.",
    ],
  };
}
