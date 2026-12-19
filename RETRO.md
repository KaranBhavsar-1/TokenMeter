# Phase 5 Retrospective

## Goal

Implement natural-language workload intake using Gemini, with validated structured extraction and an editable manual-review workflow.

## What was implemented

- Server-side Gemini integration.
- Structured extraction with Zod validation.
- Workload extraction prompt and prompt-injection-resistant handling of user descriptions.
- Request validation and extraction limits.
- Rate limiting and daily usage-budget reservation.
- Timeout and failure handling.
- Extraction-to-form mapping, including provider/model matching.
- Inferred and missing-field metadata.
- Manual workload entry remains available when AI extraction fails.
- Extraction does not automatically trigger cost calculations.

## Important design decisions

- Gemini extracts workload facts; it does not calculate costs or savings.
- The deterministic cost engine remains independent of the LLM.
- Extracted values must be reviewed and can be edited before use.
- API credentials and usage controls remain server-side.
- If required usage-protection configuration is unavailable, AI intake should fail safely.

## Remaining limitations

- Gemini output is not guaranteed to be correct; users must review extracted values.
- Daily budget protection depends on the configured Redis service and pricing rates.
- Provider-side billing may continue after a client-side timeout.
- Manual entry remains the fallback when AI intake is unavailable.

## Final validation

- ESLint: passed.
- TypeScript (`tsc --noEmit`): passed.
- Vitest: 63 tests passed across 7 files.
- Production build (`next build`): passed.
- `git diff --check`: passed.
- Vite config warning: non-blocking configuration warning remains.

## Manual verification still required

- Verify Gemini extraction with a configured API key.
- Verify Redis-backed rate limiting and daily budget enforcement.
- Verify the complete browser review and manual-entry workflow.