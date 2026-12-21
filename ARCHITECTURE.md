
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

## Phase 6: Results dashboard

### Optimization API

The manual workload form submits validated workload lines to:

`POST /api/optimize`

The API validates the request using the workload schema and invokes the deterministic optimization engine with the validated pricing catalog.

The response contains the optimization result, including:

- Current and optimized monthly spend.
- Monthly and annual estimated savings.
- Savings percentage.
- Selected optimization scenario.
- Per-workload recommendations.
- Top model alternatives.
- Savings attributed to optimization levers.
- Pricing metadata and assumptions.
- Unsupported optimizations.

### Results flow

1. User submits workloads from the analysis form.
2. The form sends the workloads to `/api/optimize`.
3. The server validates and calculates the result.
4. The client stores the result and original workloads in session storage.
5. The client navigates to `/results`.
6. The results dashboard reads the stored data and displays the report.

Session storage key:

`meterline-optimization-result`

The result is scoped to the browser tab session and is not a persistent database record.

### Dashboard components

The results dashboard displays:

- Current monthly spend.
- Optimized monthly spend.
- Monthly savings and savings percentage.
- Projected annual savings.
- Per-workload model recommendations.
- Alternative model options.
- Savings breakdown chart.
- Pricing metadata, assumptions, and limitations.
- Savings-based recommendation messaging.

### Savings chart

The chart displays four optimization levers:

- Model changes.
- Caching.
- Batch.
- Routing.

Committed capacity is deliberately excluded because it is a separate hypothetical scenario and is not part of the selected savings breakdown.

Zero-value categories remain visible. The chart is informational and does not independently calculate optimization savings.

### Client-side result handling

The dashboard handles:

- Loading state.
- Missing session results.
- Invalid stored result structure.
- JSON parsing failures.
- Empty or unavailable result states.

The dashboard does not treat session storage as a trusted source of financial calculations. Cost calculations are performed by the server-side optimization engine.

### Limitations

- Results are temporary browser-session data.
- Refreshing or opening the results route in a different session may result in unavailable results.
- Persistent saved reports are supported, but user accounts and authenticated report history are not implemented.
- Savings are estimates and require production validation.
- The dashboard does not configure automated provider price alerts.

## Phase 7: Report persistence, public sharing, and lead capture

### Data storage

Meterline uses Supabase PostgreSQL for persistent reports and lead records.

- `reports` stores workload data, server-calculated results, pricing metadata, public identifiers, sharing status, and a hashed management token.
- `leads` stores contact information separately and references its report through a foreign key with cascade deletion.
- Row Level Security (RLS) is enabled on both tables.
- No anonymous or authenticated client policies expose report or lead tables directly.
- Database access uses the server-only Supabase secret key.

### Report creation

`POST /api/reports`

1. The request body is limited to 64 KB using a streaming reader.
2. The workload is validated using the shared Zod schema.
3. The report-save endpoint applies a Redis-backed limit of 5 requests per hour.
4. The server recalculates the optimization result rather than trusting client-submitted calculations.
5. A cryptographically random public identifier and management token are generated.
6. Only the SHA-256 hash of the management token is stored.
7. The report is initially saved as private.

The management token is returned to the client for the current session. It is not included in public report data.

### Sharing controls

`POST /api/reports/[publicId]/share`

- Requires a valid bearer management token.
- Limits request bodies to 1 KB.
- Validates the token by comparing its SHA-256 hash with the stored hash using a constant-time comparison.
- Applies the report-management rate limiter.
- Allows the report owner to enable or disable public sharing.

### Public report retrieval

`GET /api/reports/[publicId]`

- Applies a Redis-backed limit of 60 requests per hour.
- Returns data only when the report exists and public sharing is enabled.
- Uses an explicit field allowlist.
- Never returns lead contact details or the management-token hash.
- Returns the same unavailable response for private and nonexistent reports.

The public report page is read-only and retrieves its data through this API.

### Lead capture and email delivery

`POST /api/reports/[publicId]/lead`

- Accepts leads only for publicly shared reports.
- Limits request bodies to 4 KB.
- Validates email, optional company and role fields, monthly spend band, and mandatory consent using Zod.
- Applies a Redis-backed limit of 3 submissions per hour.
- Stores lead information separately from public report data.
- Sends a transactional email through Resend containing the public report URL.

A Resend delivery failure does not delete the saved report or lead. The API reports the email-delivery outcome separately from the database-save outcome.

Consent is required for this transactional report email. It is not treated as marketing consent.

### Request-body protection

The shared request-body utility reads incoming bodies as streams and enforces byte limits even when a request does not provide a Content-Length header.

It also rejects invalid Content-Length values and malformed UTF-8.

### Rate limiting and environment security

- Report creation and sharing: 5 requests per hour.
- Public report retrieval: 60 requests per hour.
- Lead submission: 3 requests per hour.
- Development mode bypasses these rate limits.
- Production mode fails closed if the Redis configuration is unavailable.

Supabase secret credentials, Resend credentials, and Redis credentials are server-only environment variables. They must never be exposed through client-side code.

### Public metadata

Public report pages include social-sharing metadata and a generated Open
## System architecture overview

```mermaid
flowchart TD
    U[User] --> W[Next.js workload form]
    W -->|Optional natural-language intake| I[Gemini intake API]
    I --> G[Gemini structured extraction]
    G --> V[Strict schema validation]
    V --> W
    W --> O[Optimization API]
    O --> E[Deterministic cost engine]
    E --> D[Results dashboard]
    D --> R[Report API]
    R --> S[(Supabase)]
    D --> P[Public report page]
    P --> L[Lead capture API]
    L --> S
    L --> M[Resend email]
    I --> RL[(Upstash Redis rate limit)]
    O --> RL
    R --> RL
    L --> RL
```

This diagram describes the application flow at a component level. It does not imply that Gemini performs cost calculations or that the metrics specification is an implemented analytics system.

## Input-to-report data flow

1. A user enters workload fields manually or supplies a natural-language description.
2. Optional Gemini intake extracts candidate workload fields into structured JSON.
3. The response is validated against the extraction schema and mapped to known provider/model catalog entries. Missing or uncertain values remain reviewable.
4. The user submits the workload to the optimization API.
5. The deterministic engine evaluates workload costs and eligible optimization levers using the static pricing catalog.
6. The dashboard displays the result and potential savings estimate.
7. A user may save a report. Report data is persisted through the report API and Supabase.
8. A public report page retrieves only the public report representation. Lead contact information is handled separately and is not exposed in public report metadata.
9. Optional lead capture can trigger a transactional email through Resend.

## Stack choices

| Technology | Responsibility |
|---|---|
| Next.js and React | Application routes, pages, and interactive UI |
| TypeScript | Shared application types and safer data handling |
| Zod | Runtime validation of workload and AI extraction data |
| Gemini API | Optional natural-language workload extraction |
| Supabase | Persistent report and lead-related data |
| Upstash Redis | Distributed rate limiting and usage guard support |
| Resend | Transactional report email |
| Vitest | Unit and component-level tests |
| Playwright | Browser end-to-end tests |
| GitHub Actions | Automated CI checks |

The deterministic engine is kept separate from Gemini so that a generative model cannot directly determine the cost arithmetic.

## LLM cost and latency boundaries

Gemini is called only for optional intake. The configured model is supplied through `GEMINI_MODEL`; the API key is held server-side. The extraction request uses temperature 0, JSON response mode, a structured response schema, and `maxOutputTokens: 1500`.

Usage metadata is read where the provider returns it. The application has configurable environment variables for a daily budget and input/output price assumptions:

- `GEMINI_DAILY_BUDGET_USD`
- `GEMINI_INPUT_USD_PER_MILLION`
- `GEMINI_OUTPUT_USD_PER_MILLION`

The configured budget guard is intended to bound aggregate intake spend. Actual spend depends on the configured model, provider pricing, prompt size, generated tokens, and request volume.

There is no documented hard latency SLA in this repository. Network conditions, provider load, rate limits, and model response time affect intake latency. Manual entry remains the fallback when AI intake is unavailable.

## Scaling considerations: 10,000 reports per day

10,000 reports/day averages approximately 0.116 reports/second, but actual traffic may arrive in bursts. This is a planning target, not a tested capacity claim.

Recommended steps before claiming this scale:

1. Load-test report creation, public retrieval, lead submission, and optimization APIs with realistic payloads and burst patterns.
2. Measure p50/p95/p99 latency, error rates, Redis operations, database query time, and email delivery outcomes.
3. Add database indexes based on observed query patterns, and use pagination for administrative/report listing queries.
4. Keep public report reads narrow: retrieve only fields required by the public page and never join or expose private lead details.
5. Use Redis-backed distributed rate limits and review limits per route and per IP under burst load.
6. Keep email delivery resilient to provider delays; use a durable queue if delivery volume or retry requirements outgrow synchronous handling.
7. Monitor Supabase connection and query limits, Redis availability, serverless concurrency, provider quotas, and Gemini spend.
8. Add retention cleanup and operational alerting, and test backup/restore procedures.
9. Re-run load and security tests after infrastructure or schema changes.

No benchmark in the current project proves that the deployed stack can already sustain 10,000 reports/day. These are scaling recommendations, not measured performance results.
