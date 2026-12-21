# Meterline Pricing Sources

**Catalog checked date:** 2026-12-17
**Currency:** USD
**Unit:** USD per 1 million input or output tokens unless otherwise stated.

The application uses its static catalog as the deterministic calculation source. These values document what the catalog contains; they are not a guarantee that a provider will keep the same prices.

## Official provider pricing pages

| Provider | Official pricing source |
|---|---|
| OpenAI | https://developers.openai.com/api/docs/pricing |
| Anthropic | https://platform.claude.com/docs/en/about-claude/pricing |
| Google Gemini | https://ai.google.dev/gemini-api/docs/pricing |
| Mistral | https://docs.mistral.ai/inference/pricing |
| DeepSeek | https://api-docs.deepseek.com/quick_start/pricing/ |
| Together AI | https://www.together.ai/pricing |

## Catalog base prices

All prices below are USD per million tokens. DeepSeek base prices are its catalog off-peak rates.

| Provider | Model | Tier | Input | Output |
|---|---|---:|---:|---:|
| OpenAI | GPT-6.3 Astra | Flagship | $8.00 | $40.00 |
| OpenAI | GPT-6.2 Sol | Mid | $2.00 | $10.00 |
| OpenAI | GPT-6 Luna | Small | $0.10 | $0.50 |
| Anthropic | Claude Opus 5.5 | Flagship | $4.00 | $20.00 |
| Anthropic | Claude Sonnet 5.5 | Mid | $2.00 | $10.00 |
| Anthropic | Claude Haiku 5.5 | Small | $0.10 | $0.50 |
| Google | Gemini 4 Carbon | Flagship | $4.00 | $20.00 |
| Google | Gemini 4 Neon | Mid | $3.00 | $15.00 |
| Google | Gemini 4 Hydrogen | Small | $1.50 | $7.50 |
| Mistral | Mistral Large 4 | Flagship | $0.70 | $2.10 |
| Mistral | Mistral Small 4 | Mid | $0.15 | $0.60 |
| Mistral | Ministral 3 (3B) | Small | $0.10 | $0.10 |
| DeepSeek | DeepSeek V4 Pro | Flagship | $0.66 | $1.98 |
| DeepSeek | DeepSeek V4 Flash | Small | $0.15 | $0.60 |
| Together AI | GLM-5.3 | Flagship | $1.26 | $3.96 |
| Together AI | Inkling 2 Small | Mid | $0.30 | $1.00 |
| Together AI | Qwen3.8 Flash | Small | $0.15 | $0.47 |

## Cache pricing

Cache prices are not universally available. The catalog distinguishes cached-input reads, cache writes, and storage rather than assuming one generic cache discount.

- Anthropic Claude Haiku 5.5 has catalogued cache input/output values of $0.50/$2.50 and cached-input reads at $0.05 per million tokens.
- Gemini 4 models use implicit caching. The catalog records a published cached-input rate reflecting a 95% read discount. The catalog notes that cache-write pricing is scheduled from 2027-01-12 and records a future write multiplier of 1.25x base input pricing; this future rate must not be treated as already active on the checked date.
- DeepSeek V4 Pro: off-peak input/output $0.66/$1.98; peak input/output $1.32/$3.96; cached-input read $0.044.
- DeepSeek V4 Flash: off-peak input/output $0.15/$0.60; peak input/output $0.30/$1.20; cached-input read $0.006.
- Other cache prices are only used when the catalog has the required published values. Missing cache-write or storage prices are not invented.

DeepSeek peak/off-peak scheduling is represented in the catalog. Its off-peak window is weekdays 01:00–04:00 and 06:00–10:00 UTC, excluding Chinese public holidays. Users should verify current provider terms before relying on a time-dependent estimate.

## Batch pricing

The catalog applies a 50% batch discount only to models for which it records a published 50% Batch API discount:

- OpenAI models in this catalog.
- Anthropic models in this catalog.
- Google Gemini models in this catalog.

Mistral, DeepSeek, and Together AI models have no separate batch token discount recorded in this catalog. Meterline does not assume a batch discount for them.

## Calculation and interpretation rules

1. Published input and output prices are the basis for token cost estimates.
2. Unknown or unpublished prices do not create a savings opportunity.
3. Batch estimates require a published batch input and output price.
4. Cache estimates require the relevant published read/write prices.
5. Storage pricing with an unknown billing unit is not estimated.
6. Committed-capacity discounts are an explicit 20% assignment assumption, not a universal provider quote.
7. Prices and availability can change; recheck the official provider pages before production decisions.
8. Unit tests may use synthetic prices to test formulas. Synthetic test fixtures are not production catalog prices.

## Limitations

Prices do not include every possible charge, such as taxes, infrastructure, networking, tools, image/audio tokens, or contract-specific discounts unless explicitly represented by the catalog. Actual provider bills may differ.
