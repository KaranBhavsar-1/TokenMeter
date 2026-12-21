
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

## Phase 7: Reports, sharing, and lead capture

### Automated request-body tests

File: `src/lib/reports/request-body.test.ts`

Six tests verify:

1. Accepting a request within the configured byte limit.
2. Rejecting a request exceeding its declared Content-Length.
3. Rejecting an oversized streamed body without Content-Length.
4. Rejecting malformed UTF-8.
5. Accepting an empty request body.
6. Rejecting an invalid Content-Length header.

### Full automated test suite

Latest local validation:

- Test files: 9 passed.
- Tests: 77 passed.
- Vitest version: 5.1.2.

Run:

```bash
npx vitest run
```

### Static and build validation

The following checks have previously passed for the Phase 7 implementation:

```bash
npx eslint .
npx tsc --noEmit
npm run build
git diff --check
```

Rerun them after the final documentation and code changes before considering the phase locally complete.

### Manual Phase 7 integration checks

The following workflows have been manually verified:

| Check | Result |
|---|---|
| Save a report to Supabase | Passed |
| Generate a unique public identifier | Passed |
| Store management-token hash rather than raw token | Passed |
| Enable public sharing | Passed |
| Open public report in another browser session | Passed |
| Disable sharing and make the public report unavailable | Passed |
| Reject private report lead submissions | Passed |
| Reject invalid email addresses | Passed |
| Reject missing transactional consent | Passed |
| Store lead linked to the correct report | Passed |
| Record consent and consent timestamp | Passed |
| Deliver transactional email through Resend | Passed |
| Preserve saved lead when email delivery is unsuccessful | Designed into API; failure path still requires explicit testing |

### Database security checks

- RLS enabled on `reports`.
- RLS enabled on `leads`.
- No anonymous or authenticated policies exposing these tables directly.
- Public report API uses an explicit response-field allowlist.
- Public report responses exclude lead contact details and management-token hashes.

### Remaining production checks

The following are not established by local unit tests or development-mode manual testing:

- Production Redis rate-limit enforcement and HTTP 429 responses.
- Production environment-variable configuration.
- Resend delivery from a verified production domain.
- Production deployment and public report behavior.
- Request-size enforcement through the deployed hosting infrastructure.
- Data retention, deletion, and operational monitoring.
- Actual provider billing and real-world model quality validation.

Development mode intentionally bypasses Redis rate limiting. Production behavior must be tested in a production environment.

A passing test suite and successful local build do not replace production integration and operational checks.
