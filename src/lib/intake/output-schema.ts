
import { z } from "zod";

const inferredNumber = z.object({
  value: z.number().finite().nullable(),
  inferred: z.boolean(),
}).strict();

const inferredString = z.object({
  value: z.string().trim().min(1).nullable(),
  inferred: z.boolean(),
}).strict();

const inferredTaskType = z.object({
  value: z.enum([
    "chat",
    "classification_extraction",
    "summarization",
    "code_generation",
    "rag_qa",
    "agentic_multi_step",
  ]).nullable(),
  inferred: z.boolean(),
}).strict();

const inferredQuality = z.object({
  value: z.enum([
    "frontier",
    "good_enough",
    "cheapest_that_works",
  ]).nullable(),
  inferred: z.boolean(),
}).strict();

export const extractedWorkloadSchema = z.object({
  name: inferredString,
  providerName: inferredString,
  modelName: inferredString,

  monthlyRequests: inferredNumber
    .extend({
      value: z.number().finite().int().min(1).max(100_000_000).nullable(),
    }),

  averageInputTokens: inferredNumber
    .extend({
      value: z.number().finite().min(0).max(10_000_000).nullable(),
    }),

  averageOutputTokens: inferredNumber
    .extend({
      value: z.number().finite().min(0).max(10_000_000).nullable(),
    }),

  taskType: inferredTaskType,
  qualityRequirement: inferredQuality,

  repeatedPrefixPercent: inferredNumber
    .extend({
      value: z.number().finite().min(0).max(100).nullable(),
    }),

  batchEligiblePercent: inferredNumber
    .extend({
      value: z.number().finite().min(0).max(100).nullable(),
    }),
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
