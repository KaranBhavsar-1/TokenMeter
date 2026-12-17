
import { describe, expect, it } from "vitest";
import { modelCatalogSchema } from "./schema";
import { catalog } from "./catalog";

describe("modelCatalogSchema", () => {
  it("accepts the current model catalog", () => {
    expect(() => modelCatalogSchema.parse(catalog)).not.toThrow();
  });

  it("contains all six providers", () => {
    const result = modelCatalogSchema.parse(catalog);
    expect(result.providers).toHaveLength(6);
  });

  it("contains the expected model count", () => {
    const result = modelCatalogSchema.parse(catalog);
    expect(result.models).toHaveLength(17);
  });

  it("rejects duplicate provider IDs", () => {
    const invalid = {
      ...catalog,
      providers: [...catalog.providers, catalog.providers[0]],
    };

    expect(() => modelCatalogSchema.parse(invalid)).toThrow();
  });

  it("rejects duplicate model IDs", () => {
    const invalid = {
      ...catalog,
      models: [...catalog.models, catalog.models[0]],
    };

    expect(() => modelCatalogSchema.parse(invalid)).toThrow();
  });

  it("rejects a model with an unknown provider", () => {
    const invalid = {
      ...catalog,
      models: catalog.models.map((model, index) =>
        index === 0 ? { ...model, providerId: "unknown-provider" } : model
      ),
    };

    expect(() => modelCatalogSchema.parse(invalid)).toThrow();
  });

  it("rejects negative input pricing", () => {
    const invalid = {
      ...catalog,
      models: catalog.models.map((model, index) =>
        index === 0
          ? {
              ...model,
              pricing: {
                ...model.pricing,
                inputPricePerMillion: -1,
              },
            }
          : model
      ),
    };

    expect(() => modelCatalogSchema.parse(invalid)).toThrow();
  });

  it("rejects invalid date values", () => {
    const invalid = {
      ...catalog,
      checkedAt: "not-a-date",
    };

    expect(() => modelCatalogSchema.parse(invalid)).toThrow();
  });

//   it("does not treat unsupported caching as free caching", () => {
//     const invalid = {
//       ...catalog,
//       models: catalog.models.map((model, index) =>
//         index === 0
//           ? {
//               ...model,
//               pricing: {
//                 ...model.pricing,
//                 cache: {
//                   ...model.pricing.cache,
//                   cachedInputRead: {
//                     status: "unsupported" as const,
//                     notes: "Caching is unsupported.",
//                     usdPerMillionTokens: 0,
//                   },
//                 },
//               },
//             }
//           : model
//       ),
//     };

//     expect(() => modelCatalogSchema.parse(invalid)).toThrow();
//   });


it("keeps unsupported caching distinct from published zero pricing", () => {
  const input = {
    ...catalog,
    models: catalog.models.map((model, index) =>
      index === 0
        ? {
            ...model,
            pricing: {
              ...model.pricing,
              cache: {
                ...model.pricing.cache,
                cachedInputRead: {
                  status: "unsupported" as const,
                  notes: "Caching is unsupported.",
                },
              },
            },
          }
        : model
    ),
  };

  const result = modelCatalogSchema.parse(input);
  const cache = result.models[0].pricing.cache.cachedInputRead;

  expect(cache.status).toBe("unsupported");
  expect("usdPerMillionTokens" in cache).toBe(false);
});


  it("rejects a future dateChecked value", () => {
    const invalid = {
      ...catalog,
      models: catalog.models.map((model, index) =>
        index === 0
          ? { ...model, dateChecked: "2099-01-01" }
          : model
      ),
    };

    expect(() => modelCatalogSchema.parse(invalid)).toThrow();
  });
});
