import type {
  BatchPricing,
  CachePricing,
  ModelCatalog,
  ModelRecord,
  PriceAvailability,
} from "./types";
import { modelCatalogSchema } from "./schema";

const checkedAt = "2026-12-17";

const published = (usdPerMillionTokens: number): PriceAvailability => ({
  status: "published",
  usdPerMillionTokens,
});

const unpublished = (notes: string): PriceAvailability => ({
  status: "unpublished",
  notes,
});

// const unsupported = (notes: string): PriceAvailability => ({
//   status: "unsupported",
//   notes,
// });

const batch50 = (input: number, output: number): BatchPricing => ({
  status: "supported",
  inputPricePerMillion: input * 0.5,
  outputPricePerMillion: output * 0.5,
  discountPercent: 50,
  notes: "Calculated from the provider's published 50% Batch API discount.",
});

const noPublishedBatch = (notes: string): BatchPricing => ({
  status: "unpublished",
  notes,
});

function cachePricing(options: {
  read?: number;
  write?: PriceAvailability;
  storage?: PriceAvailability;
  explicit?: boolean;
  notes?: string;
  futureWritePricing?: CachePricing["futureWritePricing"];
}): CachePricing {
  return {
    cachedInputRead:
      options.read === undefined
        ? unpublished("A cached-input read price was not found in the checked pricing source.")
        : published(options.read),
    cacheWrite:
      options.write ??
      unpublished("A single cache-write price is not listed; see the model notes."),
    storage:
      options.storage ??
      unpublished("A separate cache-storage price was not listed in the checked source."),
    explicitCachingSupported: options.explicit ?? true,
    ...(options.futureWritePricing
      ? { futureWritePricing: options.futureWritePricing }
      : {}),
    ...(options.notes ? { notes: options.notes } : {}),
  };
}

function makeModel(options: {
  id: string;
  providerId: string;
  apiModelId: string;
  displayName: string;
  tier: ModelRecord["tier"];
  status?: ModelRecord["status"];
  input: number;
  output: number;
  cache: CachePricing;
  batch: BatchPricing;
  officialPricingUrl: string;
  notes?: string[];
  rateBasis?: ModelRecord["pricing"]["rateBasis"];
  alternateRates?: ModelRecord["pricing"]["alternateRates"];
}): ModelRecord {
  return {
    id: options.id,
    providerId: options.providerId,
    apiModelId: options.apiModelId,
    displayName: options.displayName,
    tier: options.tier,
    status: options.status ?? "active",
    pricing: {
      currency: "USD",
      unit: "USD_PER_1M_TOKENS",
      ...(options.rateBasis ? { rateBasis: options.rateBasis } : {}),
      inputPricePerMillion: options.input,
      outputPricePerMillion: options.output,
      ...(options.alternateRates
        ? { alternateRates: options.alternateRates }
        : {}),
      cache: options.cache,
      batch: options.batch,
    },
    officialPricingUrl: options.officialPricingUrl,
    dateChecked: checkedAt,
    notes: options.notes ?? [],
  };
}

const openAiPricingUrl =
  "https://developers.openai.com/api/docs/pricing";
const anthropicPricingUrl =
  "https://platform.claude.com/docs/en/about-claude/pricing";
const googlePricingUrl =
  "https://ai.google.dev/gemini-api/docs/pricing";
const mistralPricingUrl =
  "https://docs.mistral.ai/inference/pricing";
const deepseekPricingUrl =
  "https://api-docs.deepseek.com/quick_start/pricing/";
const togetherPricingUrl = "https://www.together.ai/pricing";

export const catalog: ModelCatalog = {
  version: 3,
  checkedAt,

  providers: [
    {
      id: "openai",
      name: "OpenAI",
      officialDocsUrl: openAiPricingUrl,
    },
    {
      id: "anthropic",
      name: "Anthropic",
      officialDocsUrl: anthropicPricingUrl,
    },
    {
      id: "google",
      name: "Google Gemini",
      officialDocsUrl: googlePricingUrl,
    },
    {
      id: "mistral",
      name: "Mistral",
      officialDocsUrl: mistralPricingUrl,
    },
    {
      id: "deepseek",
      name: "DeepSeek",
      officialDocsUrl: deepseekPricingUrl,
    },
    {
      id: "together",
      name: "Together AI",
      officialDocsUrl: togetherPricingUrl,
    },
  ],

  models: [
    // OPENAI
    makeModel({
      id: "openai-gpt-6-3-astra",
      providerId: "openai",
      apiModelId: "gpt-6.3-astra",
      displayName: "GPT-6.3 Astra",
      tier: "flagship",
      input: 8,
      output: 40,
      cache: cachePricing({
        read: 0.4,
        write: published(10),
        notes:
          "The published 30-minute cache-write rate is $10/MTok. The 12-hour rate is $20/MTok.",
      }),
      batch: batch50(8, 40),
      officialPricingUrl: openAiPricingUrl,
      notes: [
        "Standard API rates.",
        "Long-context pricing differs for requests above 272,000 input tokens.",
      ],
    }),
    makeModel({
      id: "openai-gpt-6-2-sol",
      providerId: "openai",
      apiModelId: "gpt-6.2-sol",
      displayName: "GPT-6.2 Sol",
      tier: "mid",
      input: 2,
      output: 10,
      cache: cachePricing({
        read: 0.1,
        write: published(2.5),
        notes:
          "The published 30-minute cache-write rate is $2.50/MTok. The 12-hour rate is $5/MTok.",
      }),
      batch: batch50(2, 10),
      officialPricingUrl: openAiPricingUrl,
      notes: ["Standard API rates."],
    }),
    makeModel({
      id: "openai-gpt-6-luna",
      providerId: "openai",
      apiModelId: "gpt-6-luna",
      displayName: "GPT-6 Luna",
      tier: "small",
      input: 0.1,
      output: 0.5,
      cache: cachePricing({
        read: 0.01,
        write: published(0.125),
        notes:
          "The published 30-minute cache-write rate is $0.125/MTok. The 12-hour rate is $0.25/MTok.",
      }),
      batch: batch50(0.1, 0.5),
      officialPricingUrl: openAiPricingUrl,
      notes: ["Standard API rates."],
    }),

    // ANTHROPIC
    makeModel({
      id: "anthropic-claude-opus-5-5",
      providerId: "anthropic",
      apiModelId: "claude-opus-5-5",
      displayName: "Claude Opus 5.5",
      tier: "flagship",
      input: 4,
      output: 20,
      cache: cachePricing({
        read: 0.2,
        write: unpublished(
          "Two write durations are published: $5/MTok for 5-minute writes and $8/MTok for 1-hour writes.",
        ),
        notes:
          "Cache reads cost $0.20/MTok. The two write durations are intentionally not collapsed into one rate.",
      }),
      batch: batch50(4, 20),
      officialPricingUrl: anthropicPricingUrl,
      notes: ["Standard Claude API rates."],
    }),
    makeModel({
      id: "anthropic-claude-sonnet-5-5",
      providerId: "anthropic",
      apiModelId: "claude-sonnet-5-5",
      displayName: "Claude Sonnet 5.5",
      tier: "mid",
      input: 2,
      output: 10,
      cache: cachePricing({
        read: 0.1,
        write: unpublished(
          "Two write durations are published: $2.50/MTok for 5-minute writes and $4/MTok for 1-hour writes.",
        ),
        notes:
          "Cache reads cost $0.10/MTok. The two write durations are intentionally not collapsed into one rate.",
      }),
      batch: batch50(2, 10),
      officialPricingUrl: anthropicPricingUrl,
      notes: ["Standard Claude API rates."],
    }),
    makeModel({
      id: "anthropic-claude-haiku-5-5",
      providerId: "anthropic",
      apiModelId: "claude-haiku-5-5",
      displayName: "Claude Haiku 5.5",
      tier: "small",
      input: 0.1,
      output: 0.5,
      alternateRates: [
        {
          id: "long-context",
          label: "Long context",
          description:
            "Applies when the prompt exceeds 100,000 input tokens.",
          inputPricePerMillion: 0.5,
          outputPricePerMillion: 2.5,
          cachedInputReadPricePerMillion: 0.05,
        },
      ],
      cache: cachePricing({
        read: 0.01,
        write: unpublished(
          "The 5-minute write rate is $0.125/MTok. The 1-hour write rate is $0.20/MTok for prompts up to 100,000 tokens.",
        ),
        notes:
          "Baseline cache read rate is $0.01/MTok. Long-context pricing has separate rates.",
      }),
      batch: batch50(0.1, 0.5),
      officialPricingUrl: anthropicPricingUrl,
      notes: [
        "Baseline rates apply to prompts up to 100,000 tokens.",
        "Prompts over 100,000 tokens use higher rates; batch rates are also separately published.",
      ],
    }),

    // GOOGLE GEMINI
    makeModel({
      id: "google-gemini-4-carbon",
      providerId: "google",
      apiModelId: "gemini-4-carbon",
      displayName: "Gemini 4 Carbon",
      tier: "flagship",
      input: 4,
      output: 20,
      cache: cachePricing({
        read: 0.2,
        write: unpublished(
          "Gemini 4 cache writes are scheduled to be priced from January 12, 2027.",
        ),
        explicit: false,
        futureWritePricing: {
          effectiveFrom: "2027-01-12",
          multiplierOfInputPrice: 1.25,
          minimumTtlSeconds: 300,
          notes:
            "Future cache-write rate is 1.25x the base input rate. Gemini 4 uses implicit caching; explicit caching is not supported. The published cached-input rate reflects a 95% read discount.",
        },
        notes:
          "Implicit caching only. Explicit context caching is not supported.",
      }),
      batch: batch50(4, 20),
      officialPricingUrl: googlePricingUrl,
      notes: [
        "Paid-tier text token rates.",
        "Most capable Gemini 4 reasoning model.",
        "No free tier for this model.",
      ],
    }),
    makeModel({
      id: "google-gemini-4-neon",
      providerId: "google",
      apiModelId: "gemini-4-neon",
      displayName: "Gemini 4 Neon",
      tier: "mid",
      input: 3,
      output: 15,
      cache: cachePricing({
        read: 0.15,
        write: unpublished(
          "Gemini 4 cache writes are scheduled to be priced from January 12, 2027.",
        ),
        explicit: false,
        futureWritePricing: {
          effectiveFrom: "2027-01-12",
          multiplierOfInputPrice: 1.25,
          minimumTtlSeconds: 300,
          notes:
            "Future cache-write rate is 1.25x the base input rate. Gemini 4 uses implicit caching; explicit caching is not supported. The published cached-input rate reflects a 95% read discount.",
        },
        notes:
          "Implicit caching only. Explicit context caching is not supported.",
      }),
      batch: batch50(3, 15),
      officialPricingUrl: googlePricingUrl,
      notes: ["Paid-tier text token rates.", "No free tier for this model."],
    }),
    makeModel({
      id: "google-gemini-4-hydrogen",
      providerId: "google",
      apiModelId: "gemini-4-hydrogen",
      displayName: "Gemini 4 Hydrogen",
      tier: "small",
      input: 1.5,
      output: 7.5,
      cache: cachePricing({
        read: 0.075,
        write: unpublished(
          "Gemini 4 cache writes are scheduled to be priced from January 12, 2027.",
        ),
        explicit: false,
        futureWritePricing: {
          effectiveFrom: "2027-01-12",
          multiplierOfInputPrice: 1.25,
          minimumTtlSeconds: 300,
          notes:
            "Future cache-write rate is 1.25x the base input rate. Gemini 4 uses implicit caching; explicit caching is not supported. The published cached-input rate reflects a 95% read discount.",
        },
        notes:
          "Implicit caching only. Explicit context caching is not supported.",
      }),
      batch: batch50(1.5, 7.5),
      officialPricingUrl: googlePricingUrl,
      notes: [
        "Paid-tier text token rates are used for cost comparisons.",
        "A free tier is also available.",
      ],
    }),

    // MISTRAL
    makeModel({
      id: "mistral-large-4",
      providerId: "mistral",
      apiModelId: "mistral-large",
      displayName: "Mistral Large 4",
      tier: "flagship",
      input: 0.7,
      output: 2.1,
      cache: cachePricing({
        read: 0.07,
        write: unpublished(
          "A separate cache-write price was not identified in the pricing table.",
        ),
      }),
      batch: noPublishedBatch(
        "No separate batch token price is included in this catalog.",
      ),
      officialPricingUrl: mistralPricingUrl,
      notes: ["Global standard API rates."],
    }),
    makeModel({
      id: "mistral-small-4",
      providerId: "mistral",
      apiModelId: "mistral-small-latest",
      displayName: "Mistral Small 4",
      tier: "mid",
      input: 0.15,
      output: 0.6,
      cache: cachePricing({
        read: 0.015,
        write: unpublished(
          "A separate cache-write price was not identified in the pricing table.",
        ),
      }),
      batch: noPublishedBatch(
        "No separate batch token price is included in this catalog.",
      ),
      officialPricingUrl: mistralPricingUrl,
      notes: ["Global standard API rates."],
    }),
    makeModel({
      id: "mistral-ministral-3-3b",
      providerId: "mistral",
      apiModelId: "ministral-3b-latest",
      displayName: "Ministral 3 (3B)",
      tier: "small",
      input: 0.1,
      output: 0.1,
      cache: cachePricing({
        read: 0.01,
        write: unpublished(
          "A separate cache-write price was not identified in the pricing table.",
        ),
      }),
      batch: noPublishedBatch(
        "No separate batch token price is included in this catalog.",
      ),
      officialPricingUrl: mistralPricingUrl,
      notes: [
        "Global standard API rates.",
        "Verify the API model identifier against the current Mistral model list before live API integration.",
      ],
    }),

    // DEEPSEEK
    makeModel({
      id: "deepseek-v4-pro",
      providerId: "deepseek",
      apiModelId: "deepseek-v4-pro",
      displayName: "DeepSeek V4 Pro",
      tier: "flagship",
      rateBasis: "off_peak",
      input: 0.66,
      output: 1.98,
      alternateRates: [
        {
          id: "peak",
          label: "Peak hours",
          description:
            "Weekdays 01:00–04:00 and 06:00–10:00 UTC, excluding Chinese public holidays.",
          inputPricePerMillion: 1.32,
          outputPricePerMillion: 3.96,
          cachedInputReadPricePerMillion: 0.044,
        },
      ],
      cache: cachePricing({
        read: 0.022,
        write: unpublished(
          "Automatic prefix caching is documented; a separate cache-write rate is not listed.",
        ),
        notes: "Cached-input rate shown is for off-peak cache hits.",
      }),
      batch: noPublishedBatch(
        "No Batch API token discount was identified in the pricing source.",
      ),
      officialPricingUrl: deepseekPricingUrl,
      notes: [
        "Baseline uses off-peak pricing.",
        "Peak rates are double the off-peak rates.",
      ],
    }),
    makeModel({
      id: "deepseek-v4-flash",
      providerId: "deepseek",
      apiModelId: "deepseek-flash",
      displayName: "DeepSeek V4 Flash",
      tier: "small",
      rateBasis: "off_peak",
      input: 0.15,
      output: 0.6,
      alternateRates: [
        {
          id: "peak",
          label: "Peak hours",
          description:
            "Weekdays 01:00–04:00 and 06:00–10:00 UTC, excluding Chinese public holidays.",
          inputPricePerMillion: 0.3,
          outputPricePerMillion: 1.2,
          cachedInputReadPricePerMillion: 0.006,
        },
      ],
      cache: cachePricing({
        read: 0.003,
        write: unpublished(
          "Automatic prefix caching is documented; a separate cache-write rate is not listed.",
        ),
        notes: "Cached-input rate shown is for off-peak cache hits.",
      }),
      batch: noPublishedBatch(
        "No Batch API token discount was identified in the pricing source.",
      ),
      officialPricingUrl: deepseekPricingUrl,
      notes: [
        "Baseline uses off-peak pricing.",
        "Peak rates are double the off-peak rates.",
        "DeepSeek's currently selected catalog has no separate mid-tier model.",
      ],
    }),

    // TOGETHER AI
    makeModel({
      id: "together-glm-5-3",
      providerId: "together",
      apiModelId: "zai-org/GLM-5.3",
      displayName: "GLM-5.3 (Together AI)",
      tier: "flagship",
      input: 1.26,
      output: 3.96,
      cache: cachePricing({
        read: 0.234,
        write: unpublished(
          "A separate cache-write price was not listed for this model.",
        ),
      }),
      batch: noPublishedBatch(
        "A separate batch token price was not identified for this model.",
      ),
      officialPricingUrl: togetherPricingUrl,
      notes: ["Together AI serverless inference rates."],
    }),
    makeModel({
      id: "together-inkling-2-small",
      providerId: "together",
      apiModelId: "thinkingmachines/Inkling-2-Small",
      displayName: "Inkling 2 Small (Together AI)",
      tier: "mid",
      input: 0.3,
      output: 1,
      cache: cachePricing({
        read: 0.03,
        write: unpublished(
          "A separate cache-write price was not listed for this model.",
        ),
      }),
      batch: noPublishedBatch(
        "A separate batch token price was not identified for this model.",
      ),
      officialPricingUrl: togetherPricingUrl,
      notes: ["Together AI serverless inference rates."],
    }),
    makeModel({
      id: "together-qwen-3-8-flash",
      providerId: "together",
      apiModelId: "Qwen/Qwen3.8-Flash",
      displayName: "Qwen3.8 Flash (Together AI)",
      tier: "small",
      input: 0.15,
      output: 0.47,
      cache: cachePricing({
        write: unpublished(
          "A cached-input read price and cache-write price were not listed for this model.",
        ),
      }),
      batch: noPublishedBatch(
        "A separate batch token price was not identified for this model.",
      ),
      officialPricingUrl: togetherPricingUrl,
      notes: ["Together AI serverless inference rates."],
    }),
  ],
};

export const validatedCatalog = modelCatalogSchema.parse(catalog);