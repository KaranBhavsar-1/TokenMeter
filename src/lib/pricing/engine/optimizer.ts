
import type { WorkloadLine } from "../../workload-schema";
import type { ValidatedModelCatalog } from "../schema";

import {
  calculateBaseline,
  calculateTokenVolumes,
  calculateCost,
} from "./calculations";

import { getTopModelOptions } from "./downgrade";
import { calculateCachingScenario } from "./caching";
import { calculateBatchScenario } from "./batch";
import { calculateRoutingScenario } from "./routing";
import { calculateCommittedCapacityScenario } from "./committed-capacity";

export interface OptimizerResult {
  productGuidance: string;
  status: "optimized" | "no_bill_to_optimize";
  currency: "USD";
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySavings: number;
  savingsPercentage: number;
  annualSavings: number;
  selectedScenario: string;
  catalogVersion: number;
  pricingCheckedAt: string;

  committedCapacityScenario: ReturnType<
    typeof calculateCommittedCapacityScenario
  >;

  workloads: Array<{
    workloadId: string;
    currentCost: number;
    optimizedCost: number;
    recommendedModel: string;
    recommendationReason: string;
    topModelOptions: ReturnType<typeof getTopModelOptions>;
  }>;

  savingsByLever: {
    modelChange: number;
    caching: number;
    batch: number;
    routing: number;
    committedCapacity: number;
  };

  assumptions: string[];
  unsupportedOptimizations: string[];
}

export function optimizeWorkloads(
  workloads: WorkloadLine[],
  catalog: ValidatedModelCatalog
): OptimizerResult {
  const baseline = calculateBaseline(workloads, catalog);

  const savingsByLever = {
    modelChange: 0,
    caching: 0,
    batch: 0,
    routing: 0,
    committedCapacity: 0,
  };

  const assumptions: string[] = [
    "All calculations use the supplied validated pricing catalog.",
    "The engine performs deterministic calculations and does not call an LLM.",
    "Money is rounded only for display.",
    "Quality eligibility uses catalog tiers, not task-specific benchmark scores.",
    "Committed capacity is a separate hypothetical scenario and is not automatically applied.",
  ];

  const unsupportedOptimizations: string[] = [];

  const workloadResults: OptimizerResult["workloads"] = [];

  let modelScenarioTotal = 0;
  let routingScenarioTotal = 0;

  let modelChangeSavings = 0;
  let cachingSavings = 0;
  let batchSavings = 0;

  const routingResults = new Map<
    string,
    ReturnType<typeof calculateRoutingScenario>
  >();

  const modelScenarioCosts = new Map<string, number>();
  const routingScenarioCosts = new Map<string, number>();

  for (const workload of workloads) {
    const currentModel = catalog.models.find(
      (m) =>
        m.id === workload.modelId &&
        m.providerId === workload.providerId
    );

    if (!currentModel) {
      throw new Error(`Model not found: ${workload.modelId}`);
    }

    const baselineWorkload = baseline.workloads.find(
      (w) => w.workloadId === workload.id
    );

    if (!baselineWorkload) {
      throw new Error(`Baseline not found for workload: ${workload.id}`);
    }

    const currentCost = baselineWorkload.costs.totalCost;

    const options = getTopModelOptions(workload, catalog);

    if (options.length === 0) {
      throw new Error(
        `No eligible model for workload ${workload.id}`
      );
    }

    const tokens = calculateTokenVolumes(workload);

    // Only recommend a model if it is cheaper than the current model.
    const cheaperOption = options.find(
      (option) => option.monthlyCost < currentCost
    );

    const recommended = cheaperOption
      ? catalog.models.find(
          (m) =>
            m.id === cheaperOption.modelId &&
            m.providerId === cheaperOption.providerId
        ) ?? currentModel
      : currentModel;

    const recommendedFullCost = calculateCost(
      tokens,
      recommended.pricing.inputPricePerMillion,
      recommended.pricing.outputPricePerMillion
    ).totalCost;

    const modelSavings = Math.max(
      0,
      currentCost - recommendedFullCost
    );

    // Separate synchronous and batch requests.
    const batchShare = workload.batchEligiblePercent / 100;
    const syncShare = 1 - batchShare;

    const syncWorkload = {
      ...workload,
      monthlyRequests: workload.monthlyRequests * syncShare,
      batchEligiblePercent: 0,
    };

    const batchWorkload = {
      ...workload,
      monthlyRequests: workload.monthlyRequests * batchShare,
      repeatedPrefixPercent: 0,
    };

    // Caching only applies to synchronous requests.
    const cache = calculateCachingScenario(
      syncWorkload,
      recommended
    );

    const syncTokens = calculateTokenVolumes(syncWorkload);

    const normalSyncCost = calculateCost(
      syncTokens,
      recommended.pricing.inputPricePerMillion,
      recommended.pricing.outputPricePerMillion
    ).totalCost;

    const syncCost =
      cache.supported && cache.savings > 0
        ? cache.optimizedCost
        : normalSyncCost;

    if (!cache.supported && workload.repeatedPrefixPercent > 0) {
      unsupportedOptimizations.push(
        `${workload.id}: caching unavailable — ${cache.reason}`
      );
    }

    // Batch applies to a separate asynchronous request segment.
    const batch = calculateBatchScenario(
      batchWorkload,
      recommended
    );

    const batchTokens = calculateTokenVolumes(batchWorkload);

    const normalBatchCost = calculateCost(
      batchTokens,
      recommended.pricing.inputPricePerMillion,
      recommended.pricing.outputPricePerMillion
    ).totalCost;

    const batchCost =
      batch.supported && batch.savings > 0
        ? batch.optimizedCost
        : normalBatchCost;

    if (!batch.supported && workload.batchEligiblePercent > 0) {
      unsupportedOptimizations.push(
        `${workload.id}: batch unavailable — ${batch.reason}`
      );
    }

    const modelOptimizedCost = syncCost + batchCost;

    modelScenarioTotal += modelOptimizedCost;

    modelScenarioCosts.set(workload.id, modelOptimizedCost);

    // Accumulate savings for the model-based scenario.
    modelChangeSavings += modelSavings;

    if (cache.supported && cache.savings > 0) {
      cachingSavings += cache.savings;
    }

    if (batch.supported && batch.savings > 0) {
      batchSavings += batch.savings;
    }

    // Routing is evaluated independently.
    const routing = calculateRoutingScenario(workload, catalog);

    routingResults.set(workload.id, routing);

    const routingCost = routing.supported
      ? routing.optimizedCost
      : currentCost;

    routingScenarioCosts.set(workload.id, routingCost);
    routingScenarioTotal += routingCost;

    assumptions.push(
      `${workload.id}: ${
        recommended.id === currentModel.id
          ? "Current model retained because no cheaper eligible option was found."
          : `Recommended model ${recommended.id} because it is cheaper and eligible.`
      }`
    );

    if (cache.supported) {
      assumptions.push(...cache.assumptions);
    }

    if (batch.supported && batch.assumptions) {
      assumptions.push(...batch.assumptions);
    }

    if (routing.supported) {
      assumptions.push(...routing.assumptions);
    } else {
      unsupportedOptimizations.push(
        `${workload.id}: routing unavailable — ${routing.reason}`
      );
    }

    workloadResults.push({
      workloadId: workload.id,
      currentCost,
      optimizedCost: modelOptimizedCost,
      recommendedModel: recommended.id,
      recommendationReason:
        recommended.id === currentModel.id
          ? "Current model retained because no cheaper eligible model was found."
          : `Cheaper model selected under the ${workload.qualityRequirement} quality policy.`,
      topModelOptions: options,
    });
  }

  // Compare three mutually exclusive portfolio scenarios.
  const routingChosen =
    routingScenarioTotal < Math.min(
      baseline.totalMonthlyCost,
      modelScenarioTotal
    );

  const modelChosen =
    !routingChosen &&
    modelScenarioTotal < baseline.totalMonthlyCost;

  let optimizedMonthlySpend: number;
  let selectedScenario: string;

  if (routingChosen) {
    optimizedMonthlySpend = routingScenarioTotal;
    selectedScenario = "routing";

    savingsByLever.routing =
      baseline.totalMonthlyCost - routingScenarioTotal;

  } else if (modelChosen) {
    optimizedMonthlySpend = modelScenarioTotal;
    selectedScenario = "model-change-caching-batch";

    savingsByLever.modelChange = modelChangeSavings;
    savingsByLever.caching = cachingSavings;
    savingsByLever.batch = batchSavings;

  } else {
    optimizedMonthlySpend = baseline.totalMonthlyCost;
    selectedScenario = "baseline";
  }

  // Update each workload to reflect the scenario actually selected.
  for (const result of workloadResults) {
    if (routingChosen) {
      const routing = routingResults.get(result.workloadId)!;

      result.optimizedCost =
        routingScenarioCosts.get(result.workloadId)!;

      if (routing.supported) {
        result.recommendedModel =
          `${routing.easyModelId} + current model`;

        result.recommendationReason =
          "Illustrative routing scenario selected.";
      } else {
        result.recommendationReason =
          "Routing unavailable; current model retained.";
      }

    } else if (modelChosen) {
      result.optimizedCost =
        modelScenarioCosts.get(result.workloadId)!;

    } else {
      result.optimizedCost = result.currentCost;

      result.recommendedModel =
        catalog.models.find(
          (m) => m.id === workloads.find(
            (w) => w.id === result.workloadId
          )?.modelId
        )?.id ?? result.recommendedModel;

      result.recommendationReason =
        "Baseline selected because no alternative produced lower total spend.";
    }
  }

  // Calculate committed capacity separately.
  // It must never silently reduce the primary optimized spend.
  const committedCapacityScenario =
    calculateCommittedCapacityScenario(optimizedMonthlySpend);

  assumptions.push(
    committedCapacityScenario.assumption
  );

  const monthlySavings =
    baseline.totalMonthlyCost - optimizedMonthlySpend;

  const savingsPercentage =
    baseline.totalMonthlyCost > 0
      ? (monthlySavings / baseline.totalMonthlyCost) * 100
      : 0;

  if (baseline.totalMonthlyCost === 0) {
    assumptions.push(
      "No bill to optimize: current monthly spend is zero."
    );
  }

  const operationalSavings =
    savingsByLever.modelChange +
    savingsByLever.caching +
    savingsByLever.batch +
    savingsByLever.routing;

  let productGuidance: string;

  if (baseline.totalMonthlyCost === 0) {
    productGuidance =
      "There is currently no monthly spend to optimize.";
  } else if (monthlySavings > 1000) {
    productGuidance =
      "Estimated savings exceed $1,000/month. Meterline may help capture additional savings.";
  } else if (operationalSavings < 50) {
    productGuidance =
      "Estimated operational savings are below $50/month or the workload is already efficient. Tell me when prices drop for my stack.";
  } else {
    productGuidance =
      "Optimization opportunities identified. Validate the estimated savings before implementation.";
  }

  return {
    status:
      baseline.totalMonthlyCost === 0
        ? "no_bill_to_optimize"
        : "optimized",

    currency: "USD",
    currentMonthlySpend: baseline.totalMonthlyCost,
    optimizedMonthlySpend,
    monthlySavings,
    savingsPercentage,
    annualSavings: monthlySavings * 12,
    selectedScenario,
    catalogVersion: catalog.version,
    pricingCheckedAt: catalog.checkedAt,

    committedCapacityScenario,

    workloads: workloadResults,
    savingsByLever,
    assumptions,
    unsupportedOptimizations,
    productGuidance,
  };
}
