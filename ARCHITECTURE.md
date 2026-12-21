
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