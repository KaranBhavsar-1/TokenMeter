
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
      reason: "This task is not enabled for the illustrative routing scenario.",
    };
  }

  const smallModels = getEligibleModels(
    {
      ...workload,
      qualityRequirement: "cheapest_that_works",
    },
    catalog
  ).filter(
    (m) => m.tier === "small" && m.id !== current.id
  );

  if (smallModels.length === 0) {
    return {
      supported: false,
      optimizedCost: 0,
      savings: 0,
      easyShare: EASY_REQUEST_SHARE,
      reason: "No eligible small model is available.",
    };
  }

  const tokens = calculateTokenVolumes(workload);

  const easyModel = smallModels
    .map((model) => ({
      model,
      cost: calculateCost(
        tokens,
        model.pricing.inputPricePerMillion,
        model.pricing.outputPricePerMillion
      ).totalCost,
    }))
    .sort((a, b) => a.cost - b.cost)[0].model;

  const currentCost = calculateCost(
    tokens,
    current.pricing.inputPricePerMillion,
    current.pricing.outputPricePerMillion
  ).totalCost;

  const easyCost = calculateCost(
    {
      monthlyInputTokens:
        tokens.monthlyInputTokens * EASY_REQUEST_SHARE,
      monthlyOutputTokens:
        tokens.monthlyOutputTokens * EASY_REQUEST_SHARE,
      monthlyTotalTokens:
        tokens.monthlyTotalTokens * EASY_REQUEST_SHARE,
    },
    easyModel.pricing.inputPricePerMillion,
    easyModel.pricing.outputPricePerMillion
  ).totalCost;

  const hardCost = currentCost * (1 - EASY_REQUEST_SHARE);

  const optimizedCost = easyCost + hardCost;

  return {
    supported: true,
    optimizedCost,
    savings: Math.max(0, currentCost - optimizedCost),
    easyShare: EASY_REQUEST_SHARE,
    easyModelId: easyModel.id,
    hardShare: 1 - EASY_REQUEST_SHARE,
    assumptions: [
      "30% of requests are assumed to be easy.",
      "70% remain on the current model.",
      "Routing is an alternative to global model downgrade.",
      "Actual routing requires request classification and quality validation.",
    ],
  };
}
