
# Pricing Sources

## Source of truth

The Phase 3 static pricing catalog is the calculation source of truth.

Every model should include:

- Official pricing URL
- Date checked
- Input price per million tokens
- Output price per million tokens
- Cache pricing availability
- Batch pricing availability
- Model status

## Pricing rules

- Only published prices are used for calculations.
- Unsupported and unpublished prices cannot produce savings.
- Batch pricing requires published batch input/output prices.
- Cache read and write pricing must both be published.
- Storage pricing with an unknown billing unit is not estimated.
- Committed capacity uses the assignment's assumed 20% discount.

## Important

Pricing in the unit tests is synthetic.

Verify all production catalog prices against the official provider pricing pages before presenting savings to users.
