
export type ModelTier = "flagship" | "mid" | "small";

export type ModelStatus = "active" | "preview" | "deprecated";

export type PricingRateBasis = "standard" | "off_peak";

export interface ProviderRecord {
  id: string;
  name: string;
  officialDocsUrl: string;
}

export interface CachePricing {
  supported: true;
  cachedInputReadPricePerMillion: number;
  cacheWritePricePerMillion?: number;
  cacheStoragePricePerMillionTokenHour?: number;
  notes?: string;
}

export interface CacheUnsupported {
  supported: false;
  notes: string;
}

export type CacheSupport = CachePricing | CacheUnsupported;

export interface BatchPricing {
  supported: true;
  inputPricePerMillion: number;
  outputPricePerMillion: number;
  discountPercent?: number;
  notes?: string;
}

export interface BatchUnsupported {
  supported: false;
  notes: string;
}

export type BatchSupport = BatchPricing | BatchUnsupported;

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

  // The main rate used for the baseline estimate.
  rateBasis?: PricingRateBasis;

  inputPricePerMillion: number;
  outputPricePerMillion: number;

  // Optional alternative rates, e.g. peak-hour pricing.
  alternateRates?: PricingRateVariant[];

  cache: CacheSupport;
  batch: BatchSupport;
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
