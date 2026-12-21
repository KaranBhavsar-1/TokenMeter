# Meterline Product Metrics

## Purpose

Define the product metrics that can help evaluate Meterline's usage, reliability, security, and report-sharing experience.

**Implementation status:** This document is a metrics specification. It does not mean that analytics or event tracking has already been implemented.

## 1. Report metrics

| Metric | Definition |
|---|---|
| Reports saved | Number of successfully persisted reports |
| Report save failure rate | Failed report-save requests divided by total save attempts |
| Public sharing enabled | Number of reports made public |
| Public sharing disabled | Number of reports made private |
| Public report views | Successful public report retrievals |

## 2. Lead and email metrics

| Metric | Definition |
|---|---|
| Lead submissions | Successfully stored lead records |
| Lead validation failures | Rejected lead submissions |
| Email delivery success rate | Successful Resend deliveries divided by attempted deliveries |
| Email delivery failures | Failed transactional email attempts |

A saved lead and a successfully delivered email are separate outcomes and must be measured independently.

## 3. Reliability and security metrics

| Metric | Definition |
|---|---|
| API error rate | Failed API requests divided by total requests |
| Rate-limit rejections | Requests rejected with HTTP 429 |
| Request-size rejections | Requests rejected for exceeding configured body limits |
| Invalid authentication attempts | Failed report-management token validations |
| Database failures | Failed database operations |
| Redis availability | Successful versus unsuccessful Redis operations |

## 4. AI intake metrics

| Metric | Definition |
|---|---|
| Intake requests | Number of Gemini intake attempts |
| Intake success rate | Successfully processed intake requests divided by total attempts |
| Intake validation failures | Invalid or rejected extraction results |
| Gemini usage | Tracked input and output token consumption |
| Estimated Gemini spend | Estimated provider cost based on configured pricing |
| Daily budget rejections | Requests rejected by the usage guard |

## 5. Privacy and logging requirements

- Do not log management tokens, API keys, authorization headers, or secret credentials.
- Avoid logging lead email addresses, company names, or other personally identifiable information.
- Do not log complete workload descriptions or report contents unnecessarily.
- Prefer aggregated counts and operational measurements.
- Apply appropriate access controls and retention periods to logs.
- Keep public report analytics separate from lead contact information.

## 6. Measurement principles

- Distinguish attempted operations from successful operations.
- Distinguish database persistence from external email delivery.
- Measure rate-limit rejections separately from application errors.
- Use consistent time windows when calculating rates.
- Avoid treating estimated savings as verified financial savings.
- Do not present unimplemented analytics as measured product results.

## 7. Current implementation status

The application currently implements report persistence, sharing controls, public report retrieval, lead capture, Resend email delivery, and Redis-backed rate limiting.

Dedicated product analytics instrumentation, dashboards, and automated metric aggregation are not yet implemented.
