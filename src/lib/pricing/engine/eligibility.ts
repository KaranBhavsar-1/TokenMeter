
import type { WorkloadLine, QualityRequirement } from "../../workload-schema";
import type { ValidatedModelCatalog } from "../schema";
// import { calculateTokenVolumes, calculateCost } from "./calculations";

const eligibleTiers: Record<QualityRequirement, string[]> = {
  frontier: ["flagship"],
  good_enough: ["flagship", "mid"],
  cheapest_that_works: ["flagship", "mid", "small"],
};

export function getEligibleModels(
  workload: WorkloadLine,
  catalog: ValidatedModelCatalog
) {
  return catalog.models.filter(
    (model) =>
      model.status === "active" &&
      eligibleTiers[workload.qualityRequirement].includes(model.tier)
  );
}

export function getEligibleModelsForTask(
  workload: WorkloadLine,
  catalog: ValidatedModelCatalog
) {
  // The catalog has no task-specific benchmark data.
  // This function enforces quality tier only.
  return getEligibleModels(workload, catalog);
}

export function meetsQualityRequirement(
  tier: string,
  requirement: QualityRequirement
): boolean {
  return eligibleTiers[requirement].includes(tier);
}

export function getQualityPolicyDescription(
  requirement: QualityRequirement
): string {
  return `Required tier: ${eligibleTiers[requirement].join(" or ")}. This is a catalog-tier proxy, not a task-specific benchmark guarantee.`;
}
