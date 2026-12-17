
import { z } from "zod";

const nonNegativePrice = z.number().finite().nonnegative();

const validDate = z.string().refine((value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}, "Invalid calendar date");

const priceAvailabilitySchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("published"),
    usdPerMillionTokens: nonNegativePrice,
  }),
  z.object({
    status: z.literal("unsupported"),
    notes: z.string().min(1),
  }),
  z.object({
    status: z.literal("unpublished"),
    notes: z.string().min(1),
  }),
]);

const cachePricingSchema = z.object({
  cachedInputRead: priceAvailabilitySchema,
  cacheWrite: priceAvailabilitySchema,
  storage: priceAvailabilitySchema,
  explicitCachingSupported: z.boolean(),
  futureWritePricing: z
    .object({
      effectiveFrom: validDate,
      multiplierOfInputPrice: z.number().finite().positive(),
      minimumTtlSeconds: z.number().int().positive(),
      notes: z.string().min(1),
    })
    .optional(),
  notes: z.string().optional(),
});

const batchPricingSchema = z.object({
  status: z.enum(["supported", "unsupported", "unpublished"]),
  inputPricePerMillion: nonNegativePrice.optional(),
  outputPricePerMillion: nonNegativePrice.optional(),
  discountPercent: z.number().min(0).max(100).optional(),
  notes: z.string().optional(),
}).superRefine((batch, ctx) => {
  if (
    batch.status === "supported" &&
    (batch.inputPricePerMillion === undefined ||
      batch.outputPricePerMillion === undefined)
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Supported batch pricing requires input and output prices",
    });
  }

  if (
    batch.status !== "supported" &&
    (batch.inputPricePerMillion !== undefined ||
      batch.outputPricePerMillion !== undefined)
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Unsupported or unpublished batch pricing must not contain prices",
    });
  }
});

const pricingRateVariantSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().min(1),
  inputPricePerMillion: nonNegativePrice,
  outputPricePerMillion: nonNegativePrice,
  cachedInputReadPricePerMillion: nonNegativePrice.optional(),
});

const modelPricingSchema = z.object({
  currency: z.literal("USD"),
  unit: z.literal("USD_PER_1M_TOKENS"),
  rateBasis: z.enum(["standard", "off_peak"]).optional(),
  inputPricePerMillion: nonNegativePrice,
  outputPricePerMillion: nonNegativePrice,
  alternateRates: z.array(pricingRateVariantSchema).optional(),
  cache: cachePricingSchema,
  batch: batchPricingSchema,
});

const modelSchema = z.object({
  id: z.string().min(1),
  providerId: z.string().min(1),
  apiModelId: z.string().min(1),
  displayName: z.string().min(1),
  tier: z.enum(["flagship", "mid", "small"]),
  status: z.enum(["active", "preview", "deprecated"]),
  pricing: modelPricingSchema,
  officialPricingUrl: z.string().url(),
  dateChecked: validDate,
  notes: z.array(z.string()),
});

export const modelCatalogSchema = z.object({
  version: z.number().int().positive(),
  checkedAt: validDate,
  providers: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      officialDocsUrl: z.string().url(),
    })
  ),
  models: z.array(modelSchema),
}).superRefine((catalog, ctx) => {
  const providerIds = new Set<string>();
  const modelIds = new Set<string>();

  for (const provider of catalog.providers) {
    if (providerIds.has(provider.id)) {
      ctx.addIssue({
        code: "custom",
        message: `Duplicate provider ID: ${provider.id}`,
      });
    }

    providerIds.add(provider.id);
  }

  for (const model of catalog.models) {
    if (modelIds.has(model.id)) {
      ctx.addIssue({
        code: "custom",
        message: `Duplicate model ID: ${model.id}`,
      });
    }

    modelIds.add(model.id);

    if (!providerIds.has(model.providerId)) {
      ctx.addIssue({
        code: "custom",
        message: `Unknown provider ID: ${model.providerId}`,
      });
    }

    if (model.dateChecked > catalog.checkedAt) {
      ctx.addIssue({
        code: "custom",
        message: `Model ${model.id} has a dateChecked later than checkedAt`,
      });
    }

    const alternateRateIds = new Set<string>();

    for (const rate of model.pricing.alternateRates ?? []) {
      if (alternateRateIds.has(rate.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate alternate rate ID "${rate.id}" in ${model.id}`,
        });
      }

      alternateRateIds.add(rate.id);
    }

    const futurePricing = model.pricing.cache.futureWritePricing;

    if (
      futurePricing &&
      futurePricing.effectiveFrom <= catalog.checkedAt
    ) {
      ctx.addIssue({
        code: "custom",
        message: `Future cache pricing for ${model.id} must start after checkedAt`,
      });
    }
  }
});

export type ValidatedModelCatalog = z.infer<typeof modelCatalogSchema>;
