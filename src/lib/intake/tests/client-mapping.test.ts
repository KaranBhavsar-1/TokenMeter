import { describe, expect, it } from "vitest";

import { models } from "@/lib/models";
import {
  mapExtractedWorkload,
  type ClientExtractedWorkload,
} from "../client-mapping";
import type { ExtractedWorkload } from "../output-schema";

const openAiModel = models.find((model) => model.providerId === "openai");
const anthropicModel = models.find(
  (model) => model.providerId === "anthropic"
);

if (!openAiModel || !anthropicModel) {
  throw new Error("Test models for OpenAI and Anthropic were not found.");
}

const validOpenAiModel = openAiModel;
const validAnthropicModel = anthropicModel;

function makeExtracted(
  overrides: Partial<ExtractedWorkload> = {},
  extra: Pick<ClientExtractedWorkload, "inferredFields" | "missingFields"> = {}
): ClientExtractedWorkload {
  const base: ExtractedWorkload = {
    name: { value: "Customer support", inferred: false },
    providerName: { value: "OpenAI", inferred: false },
    modelName: { value: validOpenAiModel.name, inferred: false },
    monthlyRequests: { value: 50000, inferred: false },
    averageInputTokens: { value: 1000, inferred: false },
    averageOutputTokens: { value: 300, inferred: false },
    taskType: { value: "chat", inferred: false },
    qualityRequirement: { value: "good_enough", inferred: false },
    repeatedPrefixPercent: { value: 0, inferred: false },
    batchEligiblePercent: { value: 0, inferred: false },
  };

  return {
    ...base,
    ...overrides,
    ...extra,
  };
}

describe("mapExtractedWorkload", () => {
  it("maps a recognized provider and model", () => {
    const result = mapExtractedWorkload(makeExtracted(), 0);

    expect(result.workload.providerId).toBe("openai");
    expect(result.workload.modelId).toBe(validOpenAiModel.id);
    expect(result.metadata.missing).not.toContain("providerId");
    expect(result.metadata.missing).not.toContain("modelId");
  });

  it("infers the provider when the model is recognized", () => {
    const extracted = makeExtracted({
      providerName: { value: null, inferred: false },
    });

    const result = mapExtractedWorkload(extracted, 0);

    expect(result.workload.providerId).toBe(validOpenAiModel.providerId);
    expect(result.workload.modelId).toBe(validOpenAiModel.id);
    expect(result.metadata.inferred).toContain("providerId");
    expect(result.metadata.missing).not.toContain("providerId");
  });

  it("keeps a recognized provider when the model is unknown", () => {
    const extracted = makeExtracted({
      modelName: { value: "Unknown model", inferred: false },
    });

    const result = mapExtractedWorkload(extracted, 0);

    expect(result.workload.providerId).toBe("openai");
    expect(result.workload.modelId).toBe("");
    expect(result.metadata.missing).toContain("modelId");
  });

  it("clears both selections when provider and model conflict", () => {
    const extracted = makeExtracted({
      modelName: { value: validAnthropicModel.name, inferred: false },
    });

    const result = mapExtractedWorkload(extracted, 0);

    expect(result.workload.providerId).toBe("");
    expect(result.workload.modelId).toBe("");
    expect(result.metadata.missing).toContain("providerId");
    expect(result.metadata.missing).toContain("modelId");
  });

  it("uses safe defaults when extracted values are missing", () => {
    const extracted = makeExtracted({
      monthlyRequests: { value: null, inferred: false },
      averageInputTokens: { value: null, inferred: false },
      averageOutputTokens: { value: null, inferred: false },
      repeatedPrefixPercent: { value: null, inferred: false },
      batchEligiblePercent: { value: null, inferred: false },
    });

    const result = mapExtractedWorkload(extracted, 0);

    expect(result.workload.monthlyRequests).toBe(1);
    expect(result.workload.averageInputTokens).toBe(0);
    expect(result.workload.averageOutputTokens).toBe(0);
    expect(result.workload.repeatedPrefixPercent).toBe(0);
    expect(result.workload.batchEligiblePercent).toBe(0);
  });

  it("maps inferred and missing field metadata", () => {
    const extracted = makeExtracted(
      {
        monthlyRequests: { value: 50000, inferred: true },
      },
      {
        inferredFields: ["averageInputTokens"],
        missingFields: ["averageOutputTokens"],
      }
    );

    const result = mapExtractedWorkload(extracted, 0);

    expect(result.metadata.inferred).toContain("monthlyRequests");
    expect(result.metadata.inferred).toContain("averageInputTokens");
    expect(result.metadata.missing).toContain("averageOutputTokens");
  });

  it("uses the extracted workload name as its label", () => {
    const result = mapExtractedWorkload(makeExtracted(), 0);

    expect(result.metadata.label).toBe("Customer support");
  });

  it("generates a fallback label when the name is absent", () => {
    const extracted = makeExtracted({
      name: { value: null, inferred: false },
    });

    const result = mapExtractedWorkload(extracted, 1);

    expect(result.metadata.label).toBe("Extracted workload 2");
  });
});