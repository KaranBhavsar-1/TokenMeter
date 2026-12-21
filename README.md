# Meterline — LLM Cost Optimizer

Meterline is an LLM workload cost analysis and optimization application. It estimates current monthly AI spending, compares eligible models, and identifies potential savings from optimization strategies.

## Features

- Manual workload entry and validation.
- Natural-language workload intake using Gemini.
- Deterministic cost calculations using a static pricing catalog.
- Model recommendations based on quality requirements.
- Estimated savings from model changes, caching, batch processing, and routing.
- Results dashboard with monthly and annual savings metrics.
- Workload-level recommendations and alternative models.
- Pricing metadata, assumptions, and unsupported optimization reporting.
- Save optimization reports securely in Supabase.
- Enable or disable public report sharing using a private management token.
- View read-only public reports through unique, unguessable links.
- Capture optional business and spending details with explicit consent.
- Send saved report links through transactional Resend emails.
- Generate Open Graph images and social-sharing metadata for public reports.
- Protect report endpoints with request-size limits, validation, and Redis-backed rate limiting.

## Technology

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- Zod
- Recharts
- Vitest
- Google Gemini API for natural-language intake
- Redis for AI intake rate limiting and usage controls
- Supabase PostgreSQL for persistent reports and leads.
- Resend for transactional email delivery.
- Upstash Redis for rate limiting and Gemini usage controls.

## Getting started

Install dependencies:

```bash
npm install
```

Configure the environment variables required by the AI intake and Redis integrations in your local environment files.

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000.

## Application routes

| Route | Purpose |
|---|---|
| `/` | Application landing page |
| `/analyze` | Workload entry and analysis |
| `/results` | Optimization results dashboard |
| `/api/intake` | Natural-language workload extraction |
| `/api/optimize` | Deterministic workload optimization |

## Testing

Run the complete test suite:

```bash
npx vitest run
```

Run linting:

```bash
npx eslint .
```

Run TypeScript validation:

```bash
npx tsc --noEmit
```

Build for production:

```bash
npm run build
```

See [TESTS.md](TESTS.md) for coverage and outstanding integration checks.

## Important limitations

- Cost and savings figures are estimates, not guaranteed savings.
- Model quality tiers are eligibility proxies, not benchmark guarantees.
- Pricing depends on the maintained static catalog.
- Caching, batch, routing, and committed-capacity assumptions may not match actual provider billing.
- The committed-capacity scenario is separate from the selected optimization result.
- Gemini intake requires its configured API credentials and Redis-backed usage controls.
- Actual provider billing and production workload performance must be validated independently.

## Project documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — system design and data flow.
- [TESTS.md](TESTS.md) — test coverage and validation.
- [BUILD_LOG.md](BUILD_LOG.md) — implementation history.

## Reports and sharing

Meterline supports persistent optimization reports.

1. Save a completed optimization report.
2. Receive a private management token for controlling its sharing status.
3. Enable public sharing to create a unique report URL.
4. Submit contact details and consent to receive the report by email.
5. Disable sharing at any time to make the public link unavailable.

Public reports contain workload and optimization information only. Lead contact information and management-token hashes are never included in public report responses.

### API routes

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/reports` | Save an optimization report |
| POST | `/api/reports/[publicId]/share` | Enable or disable public sharing |
| GET | `/api/reports/[publicId]` | Retrieve an enabled public report |
| POST | `/api/reports/[publicId]/lead` | Save a lead and attempt transactional email delivery |

### Report pages

| Route | Purpose |
|---|---|
| `/reports/[publicId]` | Read-only public report |
| `/reports/[publicId]/opengraph-image` | Generated social-sharing image |

### Environment variables

Configure these variables in `.env.local` for local development. Never commit actual credentials.

| Variable | Purpose |
|---|---|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SECRET_KEY` | Server-only Supabase database access |
| `RESEND_API_KEY` | Resend transactional email API key |
| `RESEND_FROM_EMAIL` | Verified or permitted sender address |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token |
| `NEXT_PUBLIC_APP_URL` | Application base URL |

Gemini intake also requires its existing Gemini API and usage-control environment variables. Refer to `.env.example` for the complete configuration.

For Resend testing, `onboarding@resend.dev` is restricted to permitted test recipients. Production delivery requires a verified sender domain and an appropriate sender address.

### Security notes

- Keep all secret credentials server-side.
- Public report links are accessible to anyone who obtains an enabled link.
- Disabling sharing makes the public report unavailable.
- Lead contact details are stored separately from report data.
- Production rate limiting requires a working Upstash Redis configuration.

### Current limitations

- No user accounts or authenticated report history.
- No automated provider price alerts.
- Savings remain estimates and depend on actual workload and provider billing.
- Production deployment, rate-limit behavior, and provider billing require independent verification.

## Project documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) - system design and data flow.
- [TESTS.md](TESTS.md) - test coverage and validation.
- [BUILD_LOG.md](BUILD_LOG.md) - implementation history.
- [METRICS.md](METRICS.md) - product metrics specification.

## Data retention

Meterline's Phase 7 retention policy keeps saved reports for 90 days and lead information for 30 days. See [DATA_RETENTION.md](DATA_RETENTION.md) for the policy and [supabase/operations/retention_cleanup.sql](supabase/operations/retention_cleanup.sql) for the controlled manual cleanup procedure. Scheduled automatic cleanup is deferred until deployment.

## Project overview

Meterline is an LLM cost optimization estimator for developers, founders, and engineering teams that want to compare workload costs across supported model providers. It uses user-supplied workload information and a dated pricing catalog to calculate estimates. It does not connect to provider billing accounts.

## Quick start

Requirements: Node.js 22 and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

On Windows PowerShell, copy the example file with:

```powershell
Copy-Item .env.example .env.local
```

Fill in only the environment variables needed for the features you intend to run. Never commit `.env.local`.

## Environment variables

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Server-side Gemini API key |
| `GEMINI_MODEL` | Gemini model used for workload extraction |
| `GEMINI_DAILY_BUDGET_USD` | Configured daily Gemini spend guard |
| `GEMINI_INPUT_USD_PER_MILLION` | Input token price assumption for usage-cost estimation |
| `GEMINI_OUTPUT_USD_PER_MILLION` | Output token price assumption for usage-cost estimation |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SECRET_KEY` | Server-side Supabase secret key |
| `RESEND_API_KEY` | Server-side Resend API key |
| `RESEND_FROM_EMAIL` | Verified sender address configured in Resend |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token |
| `NEXT_PUBLIC_APP_URL` | Public application origin used for links and metadata |

Do not add real credentials to documentation, screenshots, Git history, or client-side code. `.env.example` contains placeholders only.

## Deployment

The intended deployment platform is Vercel.

1. Push the reviewed project to the public GitHub repository.
2. Import the repository into Vercel.
3. Configure the required environment variables in the Vercel project settings.
4. Apply the Supabase schema and required operational SQL.
5. Configure a verified Resend sender.
6. Configure Upstash Redis.
7. Deploy and verify the production site in a private/incognito browser session.
8. Test manual analysis, optional AI intake, report saving, public sharing, lead submission, and email delivery.

**Live deployment URL:** Pending production deployment and verification.

## Screenshots and demo

Add at least three genuine screenshots after verifying the running application:

- Landing page and workload form.
- Optimization results dashboard.
- Saved/public report page.

**Screenshots:** Pending capture from the actual application.
**Demo video:** Pending recording and upload.

Do not use mockups as evidence of completed application functionality.

## Engineering trade-offs

1. **Deterministic calculations over AI-generated arithmetic:** improves reproducibility and testability, but requires catalog maintenance.
2. **Static pricing catalog:** keeps estimates predictable and avoids runtime pricing dependencies, but prices can become stale between updates.
3. **Optional AI intake:** reduces manual typing, but introduces provider latency, cost, and extraction uncertainty. Manual entry remains available.
4. **Public report sharing:** makes results easy to share, but requires explicit privacy boundaries and separate handling of lead contact data.
5. **Conservative model tiers:** avoids claiming unsupported model equivalence, but does not provide task-specific benchmark recommendations.

## Documentation

See `ARCHITECTURE.md`, `BUILD_LOG.md`, `RETRO.md`, `TESTS.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`, and `METRICS.md` for technical design, testing, market assumptions, and product limitations.
