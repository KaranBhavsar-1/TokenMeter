
# Meterline Engine Tests

## Run commands

Run all tests:

npm test

Run engine tests:

npx vitest run src/lib/pricing/engine

TypeScript validation:

npx tsc --noEmit

## Coverage

| Test file | Coverage |
|---|---|
| calculations.test.ts | Token volume, cost, rounding, multiple lines |
| optimizations.test.ts | Eligibility, downgrade, caching, batch, routing, committed capacity, zero spend, double counting |

## Required scenarios

1. Input and output token calculations.
2. Baseline pricing.
3. Quality eligibility.
4. Frontier-only protection.
5. Cache read/write pricing.
6. Batch-eligible request pricing.
7. Routing split.
8. Committed capacity discount.
9. Double-count prevention.
10. Zero-spend handling.
11. Multiple workload lines.

## Test pricing

Synthetic pricing fixtures are used for unit tests.
They must not be interpreted as current provider prices.



## Phase 5 tests

### Request validation
- Valid description accepted.
- Empty description rejected.
- Missing description rejected.
- Description over 3000 characters rejected.
- Unexpected properties rejected.

### Extraction validation
- Valid structured JSON accepted.
- Missing fields represented as null.
- Negative token counts rejected.
- Invalid task types rejected.
- Invalid quality requirements rejected.
- Invalid percentage values rejected.
- More than 10 workloads rejected.

### API tests still required
- Gemini timeout returns fallback.
- Gemini unavailable returns fallback.
- Malformed JSON returns fallback.
- Invalid model requires user selection.
- Rate-limited requests do not call Gemini.
- Daily budget prevents additional AI calls.
- Redis failure prevents AI calls.

### UI tests still required
- Extracted fields are editable.
- Inferred fields are visually identified.
- Missing fields require user attention.
- Manual entry works without Gemini.
- Extraction never automatically triggers calculation.

### Extraction-to-form mapping

- Recognized provider and model mapping.
- Provider inference from a recognized model.
- Unknown model handling.
- Provider/model mismatch handling.
- Safe defaults for missing extracted values.
- Inferred and missing field metadata.
- Extracted and fallback workload labels.


@'

## Phase 5: Natural-language intake validation

The intake test suite covers:

- Request schema validation.
- Structured extraction output validation.
- Client mapping of extracted fields.
- Provider and model mapping.
- Unknown model handling.
- Missing and inferred field handling.

## Phase 6: Results dashboard utilities

`src/lib/results/dashboard-utils.test.ts` covers:

- All four savings chart categories are included.
- Committed capacity is excluded from chart data.
- Positive savings detection.
- Zero-savings detection.
- High-savings CTA classification.
- Low-savings CTA classification.
- No-bill CTA classification.
- Standard CTA classification.

## Current unit test inventory

| Test file | Tests |
|---|---:|
| calculations.test.ts | 7 |
| optimizations.test.ts | 14 |
| pricing/schema.test.ts | 10 |
| workload-schema.test.ts | 9 |
| intake/request-schema.test.ts | 5 |
| intake/output-schema.test.ts | 10 |
| intake/client-mapping.test.ts | 8 |
| results/dashboard-utils.test.ts | 8 |
| **Total** | **71** |

## Outstanding integration and manual checks

The following are not established by the current unit test suite:

- Actual Gemini extraction with configured credentials.
- Redis-backed rate limiting and daily usage enforcement.
- Gemini timeout and unavailable-service behavior.
- Browser-level extracted-field editing and manual fallback.
- Full browser workflow across different workloads.
- Production provider pricing and billing verification.
- Real-world model quality and performance validation.

A successful production build and unit test run do not replace these operational checks.
'@ | Add-Content TESTS.md -Encoding utf8
