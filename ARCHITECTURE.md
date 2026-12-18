
# Meterline Cost Engine Architecture

## Goal

Calculate deterministic monthly LLM spending and potential savings using a validated static pricing catalog.

## Technologies

- TypeScript
- Zod
- Vitest

## Baseline formula

Monthly input tokens = requests * average input tokens

Monthly output tokens = requests * average output tokens

Input cost = input tokens / 1,000,000 * input price

Output cost = output tokens / 1,000,000 * output price

Total cost = input cost + output cost

## Quality eligibility

- frontier: flagship
- good_enough: flagship or mid
- cheapest_that_works: flagship, mid or small

These tiers are proxies, not benchmark guarantees.

## Optimization sequence

1. Calculate baseline on current model.
2. Select cheapest eligible model.
3. Calculate model-change impact.
4. Apply caching to synchronous repeated-prefix tokens.
5. Apply batch prices to the separate batch-eligible request share.
6. Calculate routing as an alternative scenario.
7. Apply committed capacity as a separate 20% scenario.
8. Select the cheapest valid scenario.

## Double-count prevention

- Synchronous and batch requests are separate segments.
- Caching applies only to synchronous requests.
- Batch applies only to batch-eligible requests.
- Routing is an alternative to global downgrade.
- Committed capacity is applied once.
- Unsupported pricing never creates estimated savings.

## Determinism

No LLM or external API is called by the engine.

The same validated workload and catalog produce the same result.


## Phase 5: Natural-language workload intake

### Data flow

User description
    |
    v
POST /api/intake
    |
    v
Request validation (Zod)
    |
    v
IP rate limit (Redis)
    |
    v
Daily usage guard
    |
    v
Gemini structured extraction
    |
    v
JSON parsing
    |
    v
Independent Zod validation
    |
    v
Reviewable extraction response
    |
    v
User edits manual workload form
    |
    v
Explicit Calculate action
    |
    v
Existing deterministic Phase 4 engine

### AI boundary

Gemini is only responsible for extracting workload information.

Gemini cannot:
- Calculate costs.
- Calculate savings.
- Select optimized models.
- Access the pricing engine.
- Modify the pricing catalog.

### Failure handling

If Gemini fails, the user can continue through manual entry.

If Redis is unavailable, AI intake fails closed.

The manual workflow does not require Gemini credentials.

### Security

- API key stays server-side.
- Input length limited to 3000 characters.
- Maximum 5 AI requests per IP per hour.
- Daily usage tracked in Redis.
- Output validated independently with Zod.
- Sensitive descriptions are not logged.
