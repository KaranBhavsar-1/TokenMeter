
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
