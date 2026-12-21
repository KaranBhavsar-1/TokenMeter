# Model Quality Tiers

## Purpose

Meterline groups its current catalog into three broad tiers. These are catalog labels used by the deterministic eligibility policy. They are not benchmark rankings and do not prove that models within a tier are interchangeable.

## Catalog models

| Tier | Models |
|---|---|
| Flagship | GPT-6.3 Astra; Claude Opus 5.5; Gemini 4 Carbon; Mistral Large 4; DeepSeek V4 Pro; GLM-5.3 (Together AI) |
| Mid | GPT-6.2 Sol; Claude Sonnet 5.5; Gemini 4 Neon; Mistral Small 4; Inkling 2 Small (Together AI) |
| Small | GPT-6 Luna; Claude Haiku 5.5; Gemini 4 Hydrogen; Ministral 3 (3B); DeepSeek V4 Flash; Qwen3.8 Flash (Together AI) |

**Catalog coverage:** 6 provider groups and 17 model entries.

## How the tiers affect eligibility

| Tier | Eligible optimization strategies |
|---|---|
| Flagship | frontier, good_enough, cheapest_that_works |
| Mid | good_enough, cheapest_that_works |
| Small | cheapest_that_works |

The eligibility rules are conservative filters. They do not establish that a lower tier will meet an application's quality, latency, safety, or reliability requirements.

## Task-specific evaluation policy

The current catalog does not contain task-specific benchmark scores. Meterline therefore must not describe these tiers as measured quality levels for coding, RAG, classification, summarization, or agentic tasks.

Before switching a production workload, evaluate candidate models using representative examples from that workload. Compare:

- Task success and answer quality.
- Structured-output validity where applicable.
- Hallucination and factual-error rates.
- p50 and p95 latency.
- Input/output token consumption.
- Tool-use reliability, if relevant.
- Safety and policy compliance.
- Cost at the expected workload volume.

Use the application's quality requirement as an eligibility constraint, not as a substitute for evaluation.

## Limitations

Provider model names, availability, capabilities, and prices can change. The catalog is a dated snapshot. A model's tier is not a provider endorsement, a benchmark result, or a guarantee of equivalent performance.
