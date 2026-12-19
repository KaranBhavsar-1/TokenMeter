
// import type { WorkloadLine } from "../../workload-schema";
// import type { ValidatedModelCatalog } from "../schema";

export interface TokenVolumes {
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  monthlyTotalTokens: number;
}

export interface CostBreakdown {
  inputCost: number;
  outputCost: number;
  totalCost: number;
}

export interface WorkloadCostResult {
  workloadId: string;
  modelId: string;
  modelName: string;
  providerId: string;
  tokens: TokenVolumes;
  costs: CostBreakdown;
}

export interface BaselineResult {
  currency: "USD";
  catalogVersion: number;
  pricingCheckedAt: string;
  totalMonthlyCost: number;
  workloads: WorkloadCostResult[];
}

export interface OptimizationAssumption {
  lever: string;
  description: string;
  applied: boolean;
  reason?: string;
}
