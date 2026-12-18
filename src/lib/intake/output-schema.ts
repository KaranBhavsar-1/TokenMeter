
import { z } from "zod";

const inferredNumber = z.object({
  value: z.number().finite().nullable(),
  inferred: z.boolean(),
});

const inferredString = z.object({
  value: z.string().nullable(),
  inferred: z.boolean(),
});

export const extractedWorkloadSchema = z.object({
  name: inferredString,
  providerName: inferredString,
  modelName: inferredString,

  monthlyRequests: inferredNumber,
  averageInputTokens: inferredNumber,
  averageOutputTokens: inferredNumber,

  taskType: z.object({
    value: z.enum([
      "chat",
      "classification_extraction",
      "summarization",
      "code_generation",
      "rag_qa",
      "agentic_multi_step",
    ]).nullable(),
    inferred: z.boolean(),
  }),

  qualityRequirement: z.object({
    value: z.enum([
      "frontier",
      "good_enough",
      "cheapest_that_works",
    ]).nullable(),
    inferred: z.boolean(),
  }),

  repeatedPrefixPercent: inferredNumber,
  batchEligiblePercent: inferredNumber,
}).strict();

export const extractionResponseSchema = z.object({
  workloads: z.array(extractedWorkloadSchema).min(1).max(10),
}).strict();

export type ExtractionResponse = z.infer<
  typeof extractionResponseSchema
>;

export type ExtractedWorkload = z.infer<
  typeof extractedWorkloadSchema
>;
