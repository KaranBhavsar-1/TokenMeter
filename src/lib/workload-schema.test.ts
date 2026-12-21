
import { describe, expect, it } from "vitest";
import {
  workloadLinesSchema,
  type WorkloadLine,
} from "./workload-schema";

const validWorkload: WorkloadLine = {
  id: "test-workload-1",
  providerId: "openai",
  modelId: "openai-gpt-6-2-sol",
  monthlyRequests: 100000,
  averageInputTokens: 1000,
  averageOutputTokens: 300,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPercent: 40,
  batchEligiblePercent: 20,
};

describe("Workload validation", () => {
    it("accepts exactly 10 valid workloads", () => {
    const workloads = Array.from({ length: 10 }, (_, index) => ({
      ...validWorkload,
      id: `test-workload-${index + 1}`,
    }));

    expect(workloadLinesSchema.safeParse(workloads).success).toBe(true);
  });

  it("rejects more than 10 workloads", () => {
    const workloads = Array.from({ length: 11 }, (_, index) => ({
      ...validWorkload,
      id: `test-workload-${index + 1}`,
    }));

    expect(workloadLinesSchema.safeParse(workloads).success).toBe(false);
  });
  it("accepts a valid workload", () => {
    expect(workloadLinesSchema.safeParse([validWorkload]).success).toBe(true);
  });

  it("accepts multiple valid workloads", () => {
    const second = {
      ...validWorkload,
      id: "test-workload-2",
      providerId: "google",
      modelId: "google-gemini-4-neon",
    };

    expect(
      workloadLinesSchema.safeParse([validWorkload, second]).success
    ).toBe(true);
  });

  it("rejects an empty workload array", () => {
    expect(workloadLinesSchema.safeParse([]).success).toBe(false);
  });

  it("rejects negative monthly requests", () => {
    const result = workloadLinesSchema.safeParse([
      { ...validWorkload, monthlyRequests: -1 },
    ]);

    expect(result.success).toBe(false);
  });

  it("rejects negative input tokens", () => {
    const result = workloadLinesSchema.safeParse([
      { ...validWorkload, averageInputTokens: -10 },
    ]);

    expect(result.success).toBe(false);
  });

  it("rejects percentages above 100", () => {
    const result = workloadLinesSchema.safeParse([
      { ...validWorkload, batchEligiblePercent: 101 },
    ]);

    expect(result.success).toBe(false);
  });

  it("rejects percentages below 0", () => {
    const result = workloadLinesSchema.safeParse([
      { ...validWorkload, repeatedPrefixPercent: -1 },
    ]);

    expect(result.success).toBe(false);
  });

  it("rejects a model belonging to a different provider", () => {
    const result = workloadLinesSchema.safeParse([
      {
        ...validWorkload,
        providerId: "google",
        modelId: "gpt-4.1-mini",
      },
    ]);

    expect(result.success).toBe(false);
  });

  it("rejects Infinity and NaN", () => {
    expect(
      workloadLinesSchema.safeParse([
        { ...validWorkload, monthlyRequests: Infinity },
      ]).success
    ).toBe(false);

    expect(
      workloadLinesSchema.safeParse([
        { ...validWorkload, averageInputTokens: NaN },
      ]).success
    ).toBe(false);
  });
});
