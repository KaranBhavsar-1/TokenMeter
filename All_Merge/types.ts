
export type ModelTier = "flagship" | "mid" | "small";

export type ModelStatus = "active" | "preview" | "deprecated";

export type PricingRateBasis = "standard" | "off_peak";

export interface ProviderRecord {
  id: string;
  name: string;
  officialDocsUrl: string;
}

export type PriceAvailability =
  | {
      status: "published";
      usdPerMillionTokens: number;
    }
  | {
      status: "unsupported" | "unpublished";
      notes: string;
    };

export interface FutureCacheWritePricing {
  effectiveFrom: string;
  multiplierOfInputPrice: number;
  minimumTtlSeconds: number;
  notes: string;
}

export interface CachePricing {
  cachedInputRead: PriceAvailability;
  cacheWrite: PriceAvailability;
  storage: PriceAvailability;
  explicitCachingSupported: boolean;
  futureWritePricing?: FutureCacheWritePricing;
  notes?: string;
}

export interface BatchPricing {
  status: "supported" | "unsupported" | "unpublished";
  inputPricePerMillion?: number;
  outputPricePerMillion?: number;
  discountPercent?: number;
  notes?: string;
}

export interface PricingRateVariant {
  id: string;
  label: string;
  description: string;
  inputPricePerMillion: number;
  outputPricePerMillion: number;
  cachedInputReadPricePerMillion?: number;
}

export interface ModelPricing {
  currency: "USD";
  unit: "USD_PER_1M_TOKENS";
  rateBasis?: PricingRateBasis;
  inputPricePerMillion: number;
  outputPricePerMillion: number;
  alternateRates?: PricingRateVariant[];
  cache: CachePricing;
  batch: BatchPricing;
}

export interface ModelRecord {
  id: string;
  providerId: string;
  apiModelId: string;
  displayName: string;
  tier: ModelTier;
  status: ModelStatus;
  pricing: ModelPricing;
  officialPricingUrl: string;
  dateChecked: string;
  notes: string[];
}

export interface ModelCatalog {
  version: number;
  checkedAt: string;
  providers: ProviderRecord[];
  models: ModelRecord[];
}
