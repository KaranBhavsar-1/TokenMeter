
import { describe, expect, it } from "vitest";

import type { WorkloadLine } from "../../workload-schema";
import type { ValidatedModelCatalog } from "../schema";

import {
  calculateTokenVolumes,
  calculateCost,
  calculateWorkloadCost,
  calculateBaseline,
  roundCurrency,
} from "./calculations";

const workload: WorkloadLine = {
  id: "test-workload",
  providerId: "openai",
  modelId: "gpt-4.1",
  monthlyRequests: 1000,
  averageInputTokens: 1000,
  averageOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPercent: 0,
  batchEligiblePercent: 0,
};

const catalog = {
  version: 1,
  checkedAt: "2026-12-17",
  providers: [
    {
      id: "openai",
      name: "OpenAI",
      officialDocsUrl: "https://openai.com",
    },
  ],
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
        inputPricePerMillion: 2.5,
        outputPricePerMillion: 10,
        cache: {
          cachedInputRead: {
            status: "unsupported",
            notes: "Test fixture",
          },
          cacheWrite: {
            status: "unsupported",
            notes: "Test fixture",
          },
          storage: {
            status: "unsupported",
            notes: "Test fixture",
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

describe("Token volume calculations", () => {
  it("calculates monthly input and output tokens", () => {
    const result = calculateTokenVolumes(workload);

    expect(result.monthlyInputTokens).toBe(1_000_000);
    expect(result.monthlyOutputTokens).toBe(500_000);
    expect(result.monthlyTotalTokens).toBe(1_500_000);
  });
});

describe("Cost calculations", () => {
  it("calculates input and output costs correctly", () => {
    const tokens = calculateTokenVolumes(workload);

    const result = calculateCost(tokens, 2.5, 10);

    expect(result.inputCost).toBe(2.5);
    expect(result.outputCost).toBe(5);
    expect(result.totalCost).toBe(7.5);
  });

  it("rejects negative pricing", () => {
    const tokens = calculateTokenVolumes(workload);

    expect(() => calculateCost(tokens, -1, 10))
      .toThrow("Invalid pricing values");
  });

  it("calculates an individual workload using its catalog model", () => {
    const result = calculateWorkloadCost(workload, catalog);

    expect(result.modelId).toBe("gpt-4.1");
    expect(result.costs.totalCost).toBe(7.5);
  });

  it("throws when the workload model is missing", () => {
    const invalidWorkload = {
      ...workload,
      modelId: "unknown-model",
    };

    expect(() =>
      calculateWorkloadCost(invalidWorkload, catalog)
    ).toThrow("Pricing model not found");
  });

  it("sums multiple workload lines correctly", () => {
    const secondWorkload = {
      ...workload,
      id: "second-workload",
      monthlyRequests: 2000,
    };

    const result = calculateBaseline(
      [workload, secondWorkload],
      catalog
    );

    expect(result.totalMonthlyCost).toBe(22.5);
    expect(result.workloads).toHaveLength(2);
  });

  it("rounds currency only for display", () => {
    expect(roundCurrency(12.345)).toBe(12.35);
    expect(roundCurrency(12.344)).toBe(12.34);
  });
});
