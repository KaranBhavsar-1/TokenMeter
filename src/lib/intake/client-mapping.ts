
import {
  providers,
  models,
} from "@/lib/models";

import type {
  ExtractedWorkload,
} from "./output-schema";

import type {
  WorkloadLine,
} from "@/lib/workload-schema";

export type WorkloadField = Exclude<keyof WorkloadLine, "id">;

export type WorkloadMeta = {
  label?: string;
  inferred: WorkloadField[];
  missing: WorkloadField[];
};

export type ClientExtractedWorkload = ExtractedWorkload & {
  inferredFields?: string[];
  missingFields?: string[];
};


function normalizeName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findProviderId(value: string | null): string | null {
  if (!value) return null;

  const normalized = normalizeName(value);

  const aliases: Record<string, string> = {
    google: "google",
    gemini: "google",
    googlegemini: "google",
    openai: "openai",
    anthropic: "anthropic",
    claude: "anthropic",
    mistral: "mistral",
    deepseek: "deepseek",
    groq: "groq",
  };

  if (aliases[normalized]) {
    return providers.some(
      (provider) => provider.id === aliases[normalized]
    )
      ? aliases[normalized]
      : null;
  }

  const match = providers.find(
    (provider) =>
      normalizeName(provider.id) === normalized ||
      normalizeName(provider.name) === normalized
  );

  return match?.id ?? null;
}

function findModel(value: string | null) {
  if (!value) return null;

  const normalized = normalizeName(value);

  return (
    models.find(
      (model) =>
        normalizeName(model.id) === normalized ||
        normalizeName(model.name) === normalized
    ) ?? null
  );
}

export function mapExtractedWorkload(
  extracted: ClientExtractedWorkload,
  index: number
): {
  workload: WorkloadLine;
  metadata: WorkloadMeta;
} {
  const matchedModel = findModel(extracted.modelName.value);
  const namedProvider = findProviderId(extracted.providerName.value);

  const providerMatchesModel =
    !namedProvider ||
    !matchedModel ||
    namedProvider === matchedModel.providerId;

  let providerId = "";
  let modelId = "";

  if (matchedModel && providerMatchesModel) {
    modelId = matchedModel.id;
    providerId = matchedModel.providerId;
  } else if (namedProvider && !extracted.modelName.value) {
    providerId = namedProvider;
  } else if (namedProvider && !matchedModel) {
    providerId = namedProvider;
  }

  const inferred = new Set<WorkloadField>();
  const missing = new Set<WorkloadField>();

  const fieldMap: Record<string, WorkloadField> = {
    providerName: "providerId",
    modelName: "modelId",
    monthlyRequests: "monthlyRequests",
    averageInputTokens: "averageInputTokens",
    averageOutputTokens: "averageOutputTokens",
    taskType: "taskType",
    qualityRequirement: "qualityRequirement",
    repeatedPrefixPercent: "repeatedPrefixPercent",
    batchEligiblePercent: "batchEligiblePercent",
  };

  for (const field of extracted.inferredFields ?? []) {
    const mappedField = fieldMap[field];
    if (mappedField) inferred.add(mappedField);
  }

  const fields = [
    "providerName",
    "modelName",
    "monthlyRequests",
    "averageInputTokens",
    "averageOutputTokens",
    "taskType",
    "qualityRequirement",
    "repeatedPrefixPercent",
    "batchEligiblePercent",
  ] as const;

  for (const field of fields) {
    if (extracted[field].inferred && fieldMap[field]) {
      inferred.add(fieldMap[field]);
    }
  }

  for (const field of extracted.missingFields ?? []) {
    const mappedField = fieldMap[field];
    if (mappedField) missing.add(mappedField);
  }

  if (!providerId) missing.add("providerId");
  if (!modelId) missing.add("modelId");

  if (matchedModel && !namedProvider) {
    inferred.add("providerId");
    missing.delete("providerId");
  }

  if (!providerMatchesModel) {
    providerId = "";
    modelId = "";
    missing.add("providerId");
    missing.add("modelId");
  }

  const workload: WorkloadLine = {
    id: crypto.randomUUID(),
    providerId,
    modelId,
    monthlyRequests: extracted.monthlyRequests.value ?? 1,
    averageInputTokens: extracted.averageInputTokens.value ?? 0,
    averageOutputTokens: extracted.averageOutputTokens.value ?? 0,
    taskType: extracted.taskType.value ?? "chat",
    qualityRequirement:
      extracted.qualityRequirement.value ?? "good_enough",
    repeatedPrefixPercent:
      extracted.repeatedPrefixPercent.value ?? 0,
    batchEligiblePercent:
      extracted.batchEligiblePercent.value ?? 0,
  };

  return {
    workload,
    metadata: {
      label: extracted.name.value ?? `Extracted workload ${index + 1}`,
      inferred: [...inferred],
      missing: [...missing],
    },
  };
}


