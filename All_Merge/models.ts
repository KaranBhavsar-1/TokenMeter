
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
  { id: "groq", name: "Groq (hosted open-weight)" },
];

// Starter catalog for the input form.
// Verify model availability and pricing against official provider pages
// when building the pricing catalog in the next phase.
export const models: Model[] = [
  // OpenAI
  { id: "gpt-4.1", providerId: "openai", name: "GPT-4.1", tier: "flagship" },
  { id: "gpt-4.1-mini", providerId: "openai", name: "GPT-4.1 mini", tier: "mid" },
  { id: "gpt-4.1-nano", providerId: "openai", name: "GPT-4.1 nano", tier: "small" },

  // Anthropic
  { id: "claude-sonnet-4", providerId: "anthropic", name: "Claude Sonnet 4", tier: "flagship" },
  { id: "claude-haiku-3-5", providerId: "anthropic", name: "Claude 3.5 Haiku", tier: "small" },
  { id: "claude-opus-4", providerId: "anthropic", name: "Claude Opus 4", tier: "flagship" },

  // Google Gemini
  { id: "gemini-2.5-pro", providerId: "google", name: "Gemini 2.5 Pro", tier: "flagship" },
  { id: "gemini-2.5-flash", providerId: "google", name: "Gemini 2.5 Flash", tier: "mid" },
  { id: "gemini-2.5-flash-lite", providerId: "google", name: "Gemini 2.5 Flash-Lite", tier: "small" },

  // Mistral
  { id: "mistral-large", providerId: "mistral", name: "Mistral Large", tier: "flagship" },
  { id: "mistral-small", providerId: "mistral", name: "Mistral Small", tier: "mid" },
  { id: "ministral-8b", providerId: "mistral", name: "Ministral 8B", tier: "small" },

  // DeepSeek
  { id: "deepseek-reasoner", providerId: "deepseek", name: "DeepSeek Reasoner", tier: "flagship" },
  { id: "deepseek-chat", providerId: "deepseek", name: "DeepSeek Chat", tier: "mid" },

  // Groq-hosted open-weight models
  { id: "llama-3.3-70b-versatile", providerId: "groq", name: "Llama 3.3 70B", tier: "flagship" },
  { id: "llama-3.1-8b-instant", providerId: "groq", name: "Llama 3.1 8B", tier: "small" },
];

export function getModelsForProvider(providerId: string) {
  return models.filter((model) => model.providerId === providerId);
}

export function isValidProviderModel(
  providerId: string,
  modelId: string
) {
  return models.some(
    (model) =>
      model.id === modelId && model.providerId === providerId
  );
}
