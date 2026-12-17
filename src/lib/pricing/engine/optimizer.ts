
import type { WorkloadLine } from "../../workload-schema";
import type { ValidatedModelCatalog } from "../schema";

import { calculateBaseline, calculateTokenVolumes, calculateCost } from "./calculations";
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
  ];

  const unsupportedOptimizations: string[] = [];

  const workloadResults: OptimizerResult["workloads"] = [];

  let modelScenarioTotal = 0;
  let routingScenarioTotal = 0;
  let routingAvailable = false;

  for (const workload of workloads) {
    const currentModel = catalog.models.find(
      (m) =>
        m.id === workload.modelId &&
        m.providerId === workload.providerId
    );

    if (!currentModel) {
      throw new Error(`Model not found: ${workload.modelId}`);
    }

    const currentCost = baseline.workloads.find(
      (w) => w.workloadId === workload.id
    )!.costs.totalCost;

    const options = getTopModelOptions(workload, catalog);

    if (options.length === 0) {
      throw new Error(
        `No eligible model for workload ${workload.id}`
      );
    }

    const recommended = catalog.models.find(
      (m) => m.id === options[0].modelId
    )!;

    const tokens = calculateTokenVolumes(workload);

    const recommendedFullCost = calculateCost(
      tokens,
      recommended.pricing.inputPricePerMillion,
      recommended.pricing.outputPricePerMillion
    ).totalCost;

    const modelChangeSavings = currentCost - recommendedFullCost;

    // Split requests into non-overlapping synchronous and batch segments.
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

    // Cache applies only to synchronous requests.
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

    // Batch applies only to the separate asynchronous request segment.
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

    // Record lever savings for this model-based scenario.
    savingsByLever.modelChange += modelChangeSavings;
    savingsByLever.caching += cache.supported ? cache.savings : 0;
    savingsByLever.batch += batch.supported ? batch.savings : 0;

    // Routing is calculated independently from model downgrade,
    // caching and batch to avoid overlapping savings.
    const routing = calculateRoutingScenario(workload, catalog);

    if (routing.supported) {
      routingAvailable = true;
      routingScenarioTotal += routing.optimizedCost;
    } else {
      routingScenarioTotal += currentCost;
    }

    assumptions.push(
      `${workload.id}: recommended model ${recommended.id} selected from eligible tiers.`
    );

    if (cache.supported) {
      assumptions.push(...cache.assumptions);
    }

    if (batch.supported && batch.assumptions) {
      assumptions.push(...batch.assumptions);
    }

    workloadResults.push({
      workloadId: workload.id,
      currentCost,
      optimizedCost: modelOptimizedCost,
      recommendedModel: recommended.id,
      recommendationReason:
        `Cheapest eligible model under the ${workload.qualityRequirement} tier policy.`,
      topModelOptions: options,
    });
  }

  // Keep baseline as a valid alternative.
  const routingChosen =
    routingAvailable && routingScenarioTotal < Math.min(
      baseline.totalMonthlyCost,
      modelScenarioTotal
    );

  const preCapacityCost = Math.min(
    baseline.totalMonthlyCost,
    modelScenarioTotal,
    routingScenarioTotal
  );

  if (routingChosen) {
    savingsByLever.modelChange = 0;
    savingsByLever.caching = 0;
    savingsByLever.batch = 0;
    savingsByLever.routing =
      baseline.totalMonthlyCost - routingScenarioTotal;

    assumptions.push(
      "Routing was selected as an alternative scenario; global downgrade, caching and batch savings were not stacked."
    );
  } else if (modelScenarioTotal >= baseline.totalMonthlyCost) {
    savingsByLever.modelChange = 0;
    savingsByLever.caching = 0;
    savingsByLever.batch = 0;
  } else {
    savingsByLever.routing = 0;
  }

  const committed = calculateCommittedCapacityScenario(
    preCapacityCost
  );

  savingsByLever.committedCapacity = committed.savings;

  assumptions.push(committed.assumption);

  const optimizedMonthlySpend = committed.optimizedCost;
  const monthlySavings =
    baseline.totalMonthlyCost - optimizedMonthlySpend;

  const savingsPercentage =
    baseline.totalMonthlyCost > 0
      ? (monthlySavings / baseline.totalMonthlyCost) * 100
      : 0;

  if (baseline.totalMonthlyCost === 0) {
    assumptions.push("No bill to optimize: current monthly spend is zero.");
  }

  const operationalSavings =
  savingsByLever.modelChange +
  savingsByLever.caching +
  savingsByLever.batch +
  savingsByLever.routing;

let productGuidance: string;

if (monthlySavings > 1000) {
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
    selectedScenario: routingChosen
      ? "routing"
      : "model-change-caching-batch",
    catalogVersion: catalog.version,
    pricingCheckedAt: catalog.checkedAt,
    workloads: workloadResults,
    savingsByLever,
    assumptions,
    unsupportedOptimizations,
    productGuidance,
  };
}
