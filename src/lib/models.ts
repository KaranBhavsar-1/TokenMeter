
export type Provider = {
  id: string;
  name: string;
};

export type Model = {
  id: string;
  providerId: string;
  name: string;
  tier: "flagship" | "mid" | "small";
};

export const providers: Provider[] = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google Gemini" },
  { id: "mistral", name: "Mistral" },
  { id: "deepseek", name: "DeepSeek" },
  { id: "together", name: "Together AI" },
];

// IDs and tiers must match src/lib/pricing/catalog.ts.
export const models: Model[] = [
  // OpenAI
  { id: "openai-gpt-6-3-astra", providerId: "openai", name: "GPT-6.3 Astra", tier: "flagship" },
  { id: "openai-gpt-6-2-sol", providerId: "openai", name: "GPT-6.2 Sol", tier: "mid" },
  { id: "openai-gpt-6-luna", providerId: "openai", name: "GPT-6 Luna", tier: "small" },

  // Anthropic
  { id: "anthropic-claude-opus-5-5", providerId: "anthropic", name: "Claude Opus 5.5", tier: "flagship" },
  { id: "anthropic-claude-sonnet-5-5", providerId: "anthropic", name: "Claude Sonnet 5.5", tier: "mid" },
  { id: "anthropic-claude-haiku-5-5", providerId: "anthropic", name: "Claude Haiku 5.5", tier: "small" },

  // Google Gemini
  { id: "google-gemini-4-carbon", providerId: "google", name: "Gemini 4 Carbon", tier: "flagship" },
  { id: "google-gemini-4-neon", providerId: "google", name: "Gemini 4 Neon", tier: "mid" },
  { id: "google-gemini-4-hydrogen", providerId: "google", name: "Gemini 4 Hydrogen", tier: "small" },

  // Mistral
  { id: "mistral-large-4", providerId: "mistral", name: "Mistral Large 4", tier: "flagship" },
  { id: "mistral-small-4", providerId: "mistral", name: "Mistral Small 4", tier: "mid" },
  { id: "mistral-ministral-3-3b", providerId: "mistral", name: "Ministral 3 (3B)", tier: "small" },

  // DeepSeek
  { id: "deepseek-v4-pro", providerId: "deepseek", name: "DeepSeek V4 Pro", tier: "flagship" },
  { id: "deepseek-v4-flash", providerId: "deepseek", name: "DeepSeek V4 Flash", tier: "small" },

  // Together AI
  { id: "together-glm-5-3", providerId: "together", name: "GLM-5.3 (Together AI)", tier: "flagship" },
  { id: "together-inkling-2-small", providerId: "together", name: "Inkling 2 Small (Together AI)", tier: "mid" },
  { id: "together-qwen-3-8-flash", providerId: "together", name: "Qwen3.8 Flash (Together AI)", tier: "small" },
];

export function getModelsForProvider(providerId: string) {
  return models.filter((model) => model.providerId === providerId);
}

export function isValidProviderModel(
  providerId: string,
  modelId: string
) {
  return models.some(
    (model) => model.id === modelId && model.providerId === providerId
  );
}
