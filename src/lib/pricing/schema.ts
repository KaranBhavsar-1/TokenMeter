
import { z } from "zod";

const nonNegativePrice = z.number().finite().nonnegative();

const urlSchema = z.string().url();

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Date must be a valid calendar date");

const providerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  officialDocsUrl: urlSchema,
});

const cacheSchema = z.discriminatedUnion("supported", [
  z.object({
    supported: z.literal(true),
    cachedInputReadPricePerMillion: nonNegativePrice,
    cacheWritePricePerMillion: nonNegativePrice.optional(),
    cacheStoragePricePerMillionTokenHour: nonNegativePrice.optional(),
    notes: z.string().optional(),
  }),
  z.object({
    supported: z.literal(false),
    notes: z.string().min(1),
  }),
]);

const batchSchema = z.discriminatedUnion("supported", [
  z.object({
    supported: z.literal(true),
    inputPricePerMillion: nonNegativePrice,
    outputPricePerMillion: nonNegativePrice,
    discountPercent: z.number().min(0).max(100).optional(),
    notes: z.string().optional(),
  }),
  z.object({
    supported: z.literal(false),
    notes: z.string().min(1),
  }),
]);

const alternateRateSchema = z.object({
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
  alternateRates: z.array(alternateRateSchema).optional(),
  cache: cacheSchema,
  batch: batchSchema,
});

const modelSchema = z.object({
  id: z.string().min(1),
  providerId: z.string().min(1),
  apiModelId: z.string().min(1),
  displayName: z.string().min(1),
  tier: z.enum(["flagship", "mid", "small"]),
  status: z.enum(["active", "preview", "deprecated"]),
  pricing: modelPricingSchema,
  officialPricingUrl: urlSchema,
  dateChecked: dateSchema,
  notes: z.array(z.string()),
});

export const catalogSchema = z
  .object({
    version: z.number().int().positive(),
    checkedAt: dateSchema,
    providers: z.array(providerSchema).min(1),
    models: z.array(modelSchema).min(1),
  })
  .superRefine((catalog, context) => {
    const providerIds = new Set<string>();
    const modelIds = new Set<string>();

    for (const provider of catalog.providers) {
      if (providerIds.has(provider.id)) {
        context.addIssue({
          code: "custom",
          message: `Duplicate provider ID: ${provider.id}`,
        });
      }

      providerIds.add(provider.id);
    }

    for (const model of catalog.models) {
      if (modelIds.has(model.id)) {
        context.addIssue({
          code: "custom",
          message: `Duplicate model ID: ${model.id}`,
        });
      }

      modelIds.add(model.id);

      if (!providerIds.has(model.providerId)) {
        context.addIssue({
          code: "custom",
          message: `Unknown provider ID "${model.providerId}" for model "${model.id}"`,
        });
      }

      if (model.dateChecked > catalog.checkedAt) {
        context.addIssue({
          code: "custom",
          message: `Model "${model.id}" has a dateChecked later than catalog.checkedAt`,
        });
      }

      const alternateRateIds = new Set<string>();

      for (const rate of model.pricing.alternateRates ?? []) {
        if (alternateRateIds.has(rate.id)) {
          context.addIssue({
            code: "custom",
            message: `Duplicate alternate rate ID "${rate.id}" for model "${model.id}"`,
          });
        }

        alternateRateIds.add(rate.id);
      }
    }
  });
