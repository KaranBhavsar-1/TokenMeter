import { z } from "zod";
import { isValidProviderModel } from "./models";

export const MAX_WORKLOADS = 10;

export const taskTypes = [
  "chat",
  "classification_extraction",
  "summarization",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
] as const;

export const qualityRequirements = [
  "frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

export const workloadLineSchema = z
  .object({
    id: z.string().min(1, "Workload ID is required"),
    providerId: z.string().min(1, "Select a provider"),
    modelId: z.string().min(1, "Select a model"),
    monthlyRequests: z
      .number()
      .finite("Enter a valid number")
      .int("Requests must be a whole number")
      .min(1, "Enter at least 1 request")
      .max(100_000_000, "Maximum is 100 million requests"),
    averageInputTokens: z
      .number()
      .finite("Enter a valid number")
      .min(0, "Cannot be negative")
      .max(10_000_000, "Maximum is 10 million tokens"),
    averageOutputTokens: z
      .number()
      .finite("Enter a valid number")
      .min(0, "Cannot be negative")
      .max(10_000_000, "Maximum is 10 million tokens"),
    taskType: z.enum(taskTypes, {
      error: "Select a task type",
    }),
    qualityRequirement: z.enum(qualityRequirements, {
      error: "Select a quality requirement",
    }),
    repeatedPrefixPercent: z
      .number()
      .finite("Enter a valid percentage")
      .min(0, "Minimum is 0%")
      .max(100, "Maximum is 100%"),
    batchEligiblePercent: z
      .number()
      .finite("Enter a valid percentage")
      .min(0, "Minimum is 0%")
      .max(100, "Maximum is 100%"),
  })
  .superRefine((workload, context) => {
    if (
      workload.providerId &&
      workload.modelId &&
      !isValidProviderModel(workload.providerId, workload.modelId)
    ) {
      context.addIssue({
        code: "custom",
        path: ["modelId"],
        message: "This model does not belong to the selected provider",
      });
    }
  });

export const workloadLinesSchema = z
  .array(workloadLineSchema)
  .min(1, "Add at least one workload")
  .max(MAX_WORKLOADS, `A maximum of ${MAX_WORKLOADS} workloads is allowed`);

export type WorkloadLine = z.infer<typeof workloadLineSchema>;
export type TaskType = (typeof taskTypes)[number];
export type QualityRequirement = (typeof qualityRequirements)[number];

export const workloadFormSchema = z.object({
  workloads: workloadLinesSchema,
});
