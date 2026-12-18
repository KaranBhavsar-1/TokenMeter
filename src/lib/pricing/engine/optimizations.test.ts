
import { describe, expect, it } from "vitest";

import type { WorkloadLine } from "../../workload-schema";
import type { ValidatedModelCatalog } from "../schema";

import { getEligibleModels } from "./eligibility";
import { getTopModelOptions } from "./downgrade";
import { calculateCachingScenario } from "./caching";
import { calculateBatchScenario } from "./batch";
import { calculateRoutingScenario } from "./routing";
import { calculateCommittedCapacityScenario } from "./committed-capacity";
import { optimizeWorkloads } from "./optimizer";

const workload: WorkloadLine = {
  id: "work-1",
  providerId: "openai",
  modelId: "gpt-4.1",
  monthlyRequests: 1000,
  averageInputTokens: 1000,
  averageOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "cheapest_that_works",
  repeatedPrefixPercent: 50,
  batchEligiblePercent: 50,
};

const catalog = {
  version: 1,
  checkedAt: "2026-12-17",
  providers: [{
    id: "openai",
    name: "OpenAI",
    officialDocsUrl: "https://openai.com",
  }],
  models: [
    {
      id: "gpt-4.1",
      providerId: "openai",
      apiModelId: "gpt-4.1",
      displayName: "GPT-4.1",
      tier: "flagship",
      status: "active",
      officialPricingUrl: "https://openai.com",
      dateChecked: "2026-12-17",
      notes: [],
      pricing: {
        currency: "USD",
        unit: "USD_PER_1M_TOKENS",
        inputPricePerMillion: 10,
        outputPricePerMillion: 20,
        cache: {
          cachedInputRead: {
            status: "published",
            usdPerMillionTokens: 0.1,
          },
          cacheWrite: {
            status: "published",
            usdPerMillionTokens: 12,
          },
          storage: {
            status: "unsupported",
            notes: "No separately priced storage in this fixture.",
          },
          explicitCachingSupported: true,
        },
        batch: {
          status: "supported",
          inputPricePerMillion: 5,
          outputPricePerMillion: 10,
        },
      },
    },
    {
      id: "gpt-4.1-nano",
      providerId: "openai",
      apiModelId: "gpt-4.1-nano",
      displayName: "GPT-4.1 nano",
      tier: "small",
      status: "active",
      officialPricingUrl: "https://openai.com",
      dateChecked: "2026-12-17",
      notes: [],
      pricing: {
        currency: "USD",
        unit: "USD_PER_1M_TOKENS",
        inputPricePerMillion: 1,
        outputPricePerMillion: 2,
        cache: {
          cachedInputRead: {
            status: "unsupported",
            notes: "Not supported.",
          },
          cacheWrite: {
            status: "unsupported",
            notes: "Not supported.",
          },
          storage: {
            status: "unsupported",
            notes: "Not supported.",
          },
          explicitCachingSupported: false,
        },
        batch: {
          status: "unsupported",
        },
      },
    },
  ],
} satisfies ValidatedModelCatalog;

describe("Model eligibility", () => {
  it("selects only models meeting the quality requirement", () => {
    const result = getEligibleModels(
      { ...workload, qualityRequirement: "good_enough" },
      catalog
    );

    expect(result.every((m) => m.tier !== "small")).toBe(true);
  });

  it("does not downgrade frontier workloads", () => {
    const result = getEligibleModels(
      { ...workload, qualityRequirement: "frontier" },
      catalog
    );

    expect(result.map((m) => m.id)).toEqual(["gpt-4.1"]);
  });

  it("returns the cheapest eligible models first", () => {
    const result = getTopModelOptions(workload, catalog);

    expect(result[0].modelId).toBe("gpt-4.1-nano");
    expect(result.length).toBeLessThanOrEqual(3);
  });
});

describe("Caching", () => {
  it("uses cache read/write prices and only repeated-prefix tokens", () => {
    const model = catalog.models[0];

    const result = calculateCachingScenario(
      workload,
      model
    );

    expect(result.supported).toBe(true);
    expect(result.repeatedTokens).toBe(500_000);
    expect(result.cachedReadTokens).toBe(400_000);
    expect(result.cacheWriteTokens).toBeCloseTo(100_000, 8);
    expect(result.savings).toBeGreaterThan(0);
  });

  it("rejects caching without explicit support", () => {
    const model = catalog.models[1];

    const result = calculateCachingScenario(
      workload,
      model
    );

    expect(result.supported).toBe(false);
  });
  it("does not recommend caching when cache pricing is more expensive", () => {
  const model = catalog.models[0];

  const expensiveCacheModel = {
    ...model,
    pricing: {
      ...model.pricing,
      cache: {
        ...model.pricing.cache,
        cachedInputRead: {
          status: "published" as const,
          usdPerMillionTokens: 15,
        },
        cacheWrite: {
          status: "published" as const,
          usdPerMillionTokens: 20,
        },
      },
    },
  };

  const result = calculateCachingScenario(
    workload,
    expensiveCacheModel
  );

  expect(result.supported).toBe(false);
  expect(result.savings).toBe(0);
});
});


describe("Batch", () => {
  it("applies batch prices to only eligible requests", () => {
    const model = catalog.models[0];

    const result = calculateBatchScenario(
      workload,
      model
    );

    expect(result.supported).toBe(true);
    expect(result.eligibleRequestsPercent).toBe(50);
    expect(result.savings).toBeGreaterThan(0);
  });

  it("does not apply batch pricing when unsupported", () => {
    const model = catalog.models[1];

    const result = calculateBatchScenario(
      workload,
      model
    );

    expect(result.supported).toBe(false);
  });
  it("does not recommend batch when batch pricing is more expensive", () => {
  const model = catalog.models[0];

  const expensiveBatchModel = {
    ...model,
    pricing: {
      ...model.pricing,
      batch: {
        status: "supported" as const,
        inputPricePerMillion: 15,
        outputPricePerMillion: 25,
      },
    },
  };

  const result = calculateBatchScenario(
    workload,
    expensiveBatchModel
  );

  expect(result.supported).toBe(false);
  expect(result.savings).toBe(0);
});
});

describe("Routing", () => {
  it("uses an explicit 30/70 routing split", () => {
    const result = calculateRoutingScenario(
      workload,
      catalog
    );

    expect(result.supported).toBe(true);

if (!result.supported) {
  throw new Error(`Routing unavailable: ${result.reason}`);
}

expect(result.easyShare).toBe(0.30);
expect(result.hardShare).toBe(0.70);
expect(result.easyModelId).toBe("gpt-4.1-nano");
  });
});

describe("Committed capacity", () => {
  it("applies exactly 20 percent once", () => {
    const result = calculateCommittedCapacityScenario(100);

    expect(result.savings).toBe(20);
    expect(result.optimizedCost).toBe(80);
  });
});

describe("Full optimizer", () => {
  it("does not return NaN or Infinity for zero spend", () => {
    const zeroWorkload = {
      ...workload,
      averageInputTokens: 0,
      averageOutputTokens: 0,
    };

    const result = optimizeWorkloads(
      [zeroWorkload],
      catalog
    );

    expect(result.status).toBe("no_bill_to_optimize");
    expect(result.monthlySavings).toBe(0);
    expect(Number.isFinite(result.savingsPercentage)).toBe(true);
    expect(Number.isFinite(result.annualSavings)).toBe(true);
  });

  it("does not double-count optimization contributions", () => {
    const result = optimizeWorkloads(
      [workload],
      catalog
    );

    const totalContributions =
      Object.values(result.savingsByLever)
        .reduce((sum, value) => sum + value, 0);

    expect(totalContributions).toBeCloseTo(
      result.monthlySavings,
      8
    );
  });

  it("sums multiple workload lines", () => {
    const second = {
      ...workload,
      id: "work-2",
    };

    const result = optimizeWorkloads(
      [workload, second],
      catalog
    );

    expect(result.currentMonthlySpend).toBeGreaterThan(0);
    expect(result.workloads).toHaveLength(2);
  });
});
