
import { describe, expect, it } from "vitest";
import { catalogSchema } from "./schema";
import { catalog } from "./catalog";
import type { ModelCatalog } from "./types";

describe("Model pricing catalog", () => {
  it("accepts the valid starter catalog", () => {
    expect(catalogSchema.safeParse(catalog).success).toBe(true);
  });

  it("rejects negative input prices", () => {
    const invalidCatalog = structuredClone(catalog);

    invalidCatalog.models[0].pricing.inputPricePerMillion = -1;

    expect(
      catalogSchema.safeParse(invalidCatalog).success
    ).toBe(false);
  });

  it("rejects negative output prices", () => {
    const invalidCatalog = structuredClone(catalog);

    invalidCatalog.models[0].pricing.outputPricePerMillion = -1;

    expect(
      catalogSchema.safeParse(invalidCatalog).success
    ).toBe(false);
  });

  it("rejects an unknown provider", () => {
    const invalidCatalog = structuredClone(catalog);

    invalidCatalog.models[0].providerId = "unknown-provider";

    expect(
      catalogSchema.safeParse(invalidCatalog).success
    ).toBe(false);
  });

  it("rejects duplicate model IDs", () => {
    const invalidCatalog = structuredClone(catalog);

    invalidCatalog.models.push({
      ...invalidCatalog.models[0],
      displayName: "Duplicate model",
    });

    expect(
      catalogSchema.safeParse(invalidCatalog).success
    ).toBe(false);
  });

  it("rejects invalid pricing dates", () => {
    const invalidCatalog = structuredClone(catalog);

    invalidCatalog.models[0].dateChecked = "17-12-2026";

    expect(
      catalogSchema.safeParse(invalidCatalog).success
    ).toBe(false);
  });

it("does not treat unsupported caching as free", () => {
  const invalidCatalog = structuredClone(catalog) as ModelCatalog;

    invalidCatalog.models[0].pricing.cache = {
      supported: false,
      notes: "Caching is not supported for this model.",
    };

    const result = catalogSchema.safeParse(invalidCatalog);

    expect(result.success).toBe(true);

    if (result.success) {
      expect(
        result.data.models[0].pricing.cache.supported
      ).toBe(false);
    }
  });
});
