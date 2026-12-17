
import type { WorkloadLine } from "../../workload-schema";
import type { ValidatedModelCatalog } from "../schema";
import { calculateTokenVolumes, calculateCost } from "./calculations";
import { getEligibleModels } from "./eligibility";

export interface ModelOption {
  modelId: string;
  modelName: string;
  providerId: string;
  tier: string;
  monthlyCost: number;
  monthlySavings: number;
  tradeOff: string;
}

export function getTopModelOptions(
  workload: WorkloadLine,
  catalog: ValidatedModelCatalog
): ModelOption[] {
  const current = catalog.models.find(
    (m) => m.id === workload.modelId && m.providerId === workload.providerId
  );

  if (!current) {
    throw new Error(`Current model not found: ${workload.modelId}`);
  }

  const tokens = calculateTokenVolumes(workload);

  const currentCost = calculateCost(
    tokens,
    current.pricing.inputPricePerMillion,
    current.pricing.outputPricePerMillion
  ).totalCost;

  return getEligibleModels(workload, catalog)
    .map((model) => {
      const cost = calculateCost(
        tokens,
        model.pricing.inputPricePerMillion,
        model.pricing.outputPricePerMillion
      ).totalCost;

      return {
        modelId: model.id,
        modelName: model.displayName,
        providerId: model.providerId,
        tier: model.tier,
        monthlyCost: cost,
        monthlySavings: currentCost - cost,
        tradeOff:
          model.tier === current.tier
            ? "Same catalog tier; compare task performance before switching."
            : `Changes from ${current.tier} to ${model.tier}; validate quality on representative tasks.`,
      };
    })
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);
}
