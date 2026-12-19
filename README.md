
@'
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
'@ | Set-Content README.md -Encoding utf8
