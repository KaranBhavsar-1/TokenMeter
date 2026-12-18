
import { describe, expect, it } from "vitest";
import { extractionResponseSchema } from "../output-schema";

const validWorkload = {
  name: { value: "Customer Support", inferred: false },
  providerName: { value: "OpenAI", inferred: true },
  modelName: { value: "GPT-4.1 mini", inferred: false },
  monthlyRequests: { value: 50000, inferred: false },
  averageInputTokens: { value: 1000, inferred: false },
  averageOutputTokens: { value: 300, inferred: false },
  taskType: { value: "chat", inferred: true },
  qualityRequirement: { value: null, inferred: false },
  repeatedPrefixPercent: { value: null, inferred: false },
  batchEligiblePercent: { value: null, inferred: false },
};

describe("extractionResponseSchema", () => {
  it("accepts a valid workload", () => {
    expect(
      extractionResponseSchema.safeParse({
        workloads: [validWorkload],
      }).success
    ).toBe(true);
  });

  it("accepts multiple workloads", () => {
    expect(
      extractionResponseSchema.safeParse({
        workloads: [validWorkload, validWorkload],
      }).success
    ).toBe(true);
  });

  it("rejects an empty workloads array", () => {
    expect(
      extractionResponseSchema.safeParse({ workloads: [] }).success
    ).toBe(false);
  });

  it("rejects more than ten workloads", () => {
    expect(
      extractionResponseSchema.safeParse({
        workloads: Array(11).fill(validWorkload),
      }).success
    ).toBe(false);
  });

  it("rejects a missing required field", () => {
    const incomplete = Object.fromEntries(
      Object.entries(validWorkload).filter(([key]) => key !== "modelName")
    );

    expect(
      extractionResponseSchema.safeParse({
        workloads: [incomplete],
      }).success
    ).toBe(false);
  });

  it("rejects an invalid task type", () => {
    expect(
      extractionResponseSchema.safeParse({
        workloads: [{
          ...validWorkload,
          taskType: { value: "unknown_task", inferred: false },
        }],
      }).success
    ).toBe(false);
  });

  it("rejects an invalid quality requirement", () => {
    expect(
      extractionResponseSchema.safeParse({
        workloads: [{
          ...validWorkload,
          qualityRequirement: { value: "medium", inferred: false },
        }],
      }).success
    ).toBe(false);
  });

  it("rejects a non-numeric token count", () => {
    expect(
      extractionResponseSchema.safeParse({
        workloads: [{
          ...validWorkload,
          averageInputTokens: { value: "1000", inferred: false },
        }],
      }).success
    ).toBe(false);
  });

  it("rejects a missing inferred flag", () => {
    expect(
      extractionResponseSchema.safeParse({
        workloads: [{
          ...validWorkload,
          name: { value: "Customer Support" },
        }],
      }).success
    ).toBe(false);
  });

  it("rejects an unexpected top-level property", () => {
    expect(
      extractionResponseSchema.safeParse({
        workloads: [validWorkload],
        extra: true,
      }).success
    ).toBe(false);
  });
});
