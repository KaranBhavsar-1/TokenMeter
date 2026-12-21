# Meterline Test Inventory

## Automated test summary

Latest verified local run: 103 unit/component tests across 13 files, plus 4 Playwright end-to-end tests. Re-run the commands below after any code changes.

| Test file | Tests | Main coverage |
|---|---:|---|
| `src/components/results-dashboard.test.tsx` | 4 | Dashboard states, recommendations, zero savings, malformed session data |
| `src/components/save-report-button.test.tsx` | 5 | Private save, sharing, errors, consent, public URL copy |
| `src/components/workload-form.test.tsx` | 8 | Accessible form, add/remove, 10-workload cap, AI fallback, validation, draft persistence |
| `src/lib/workload-schema.test.ts` | 11 | Valid workloads, numeric boundaries, provider/model matching, invalid values |
| `src/lib/intake/tests/client-mapping.test.ts` | 8 | Provider/model mapping, unknown models, safe defaults, inferred metadata |
| `src/lib/intake/tests/output-schema.test.ts` | 10 | Gemini output structure, required fields, workload count, invalid values |
| `src/lib/intake/tests/request-schema.test.ts` | 5 | Intake request validation and description size limits |
| `src/lib/pricing/schema.test.ts` | 10 | Catalog integrity, six providers, 17 models, pricing and date validation |
| `src/lib/pricing/engine/calculations.test.ts` | 7 | Token volumes, input/output cost, multiple workloads, rounding |
| `src/lib/pricing/engine/optimizations.test.ts` | 14 | Model selection, caching, batch, routing, committed capacity, no double-counting |
| `src/lib/reports/request-body.test.ts` | 6 | Body-size limits, malformed UTF-8, empty and invalid requests |
| `src/lib/results/dashboard-utils.test.ts` | 8 | Optimization categories, savings thresholds and dashboard labels |
| `src/lib/security/client-ip.test.ts` | 7 | IPv4/IPv6, malformed and missing IPs, forwarded-chain rejection |

## Cost engine coverage

The deterministic engine tests cover baseline token-cost calculations and optimization scenarios. They verify quality-tier eligibility, caching and batch pricing availability, routing assumptions, committed-capacity discounts, zero-spend handling, multiple workloads, and that optimization contributions are not double-counted.

Test pricing fixtures are synthetic. Passing tests proves calculation behavior against those fixtures; it does not independently verify live provider prices or real-world model quality.

## AI intake validation

Gemini is used to extract workload details. The application validates the returned structure before mapping it into editable form fields. Tests cover missing fields, invalid values, unsupported or unknown models, excessive workload counts, and safe fallback behavior. Cost calculations remain deterministic and are not delegated to Gemini.

## End-to-end tests

Playwright covers the primary browser flow and should be run against the local application. The current suite contains four E2E tests. These tests do not replace live integration checks against configured Supabase, Gemini, Resend, or Redis services.

## Security and request validation

Automated coverage includes request-body limits, client-IP parsing, and a post-build scan for configured server secrets in `.next/static`. The secret scan only checks values available in the local environment; it is not a substitute for reviewing Git history, deployment settings, or provider key rotation.

## Commands

```bash
npm run lint
npx tsc --noEmit
npm test
npm run test:e2e
npm run build
npm run check:client-secrets
```

## CI

GitHub Actions is configured to install dependencies, run linting and TypeScript checks, execute unit tests and Playwright, build the application, and scan the client bundle. A local pass does not prove that the remote GitHub Actions workflow has passed; verify the workflow after pushing.

## Manual integration checks still required

- Verify Gemini extraction with a real configured API key and confirm manual editing remains available after failure.
- Verify Supabase report save, private/public access, and management-token behavior.
- Verify Resend delivery using a verified sender.
- Verify Redis-backed rate limits and daily Gemini usage protection.
- Verify public report privacy, lead consent, and social preview metadata.
- Verify the deployed application in a fresh browser session.

## Current limitations

No automated test suite can prove the accuracy of provider pricing, model quality for a customer's task, successful third-party delivery under all conditions, or production deployment configuration. These require source verification and manual integration testing.
