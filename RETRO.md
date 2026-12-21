# Meterline Retrospective

## 1. What was the hardest bug, and how was it resolved?

The most difficult engineering challenge in Meterline was maintaining a trustworthy boundary between workload extraction, deterministic cost calculations, and report persistence. These parts have different responsibilities and different failure modes. An AI model can return incomplete or incorrectly interpreted information, while the cost engine must remain predictable and reproducible. If extracted values were accepted without validation, an apparently precise savings estimate could be based on invented or misunderstood usage data.

The design addresses this by keeping Gemini responsible only for extracting workload information. Its output is validated against a strict structured schema and mapped against the known provider and model catalog. The user can review and edit extracted values before submitting an analysis. The deterministic engine performs the actual cost calculations independently. Missing information is not supposed to be represented as a real measured zero.

A related challenge was preventing optimization scenarios from counting the same requests twice. Caching, batch processing, routing, and committed-capacity assumptions can overlap if their eligible request segments are not handled carefully. The engine therefore separates eligible segments and applies shared assumptions in a controlled sequence. Regression tests cover the calculation paths and no-double-counting behavior.

The later security work added another class of problems: request-size enforcement, client IP handling, rate limiting, and preventing server credentials from reaching browser bundles. The project now has automated tests and a client-secret scan for these concerns.

The important lesson is that correctness is not just a formula or a successful API response. It depends on validating inputs, defining boundaries between components, and testing failure cases. Production load, provider billing, and all deployment conditions still require separate verification.

## 2. Which decision was reversed or reconsidered, and why?

A major architectural decision was to keep AI-generated extraction separate from the deterministic optimization engine. It might have seemed simpler to ask Gemini to interpret a workload, calculate its current cost, recommend a cheaper model, and return a complete optimization report in one response. That approach would reduce some application code, but it would also make the most important output dependent on probabilistic model behavior.

The project instead uses Gemini as an optional intake assistant. It extracts structured facts from a natural-language description, while the application validates those facts and uses its own pricing catalog and calculation engine to produce estimates. This separation makes it possible to test arithmetic independently, reproduce calculations, and investigate incorrect results without trying to infer why an LLM produced a particular number.

The project also retains manual entry instead of making AI intake mandatory. Extraction can fail because of missing credentials, rate limits, timeouts, malformed output, or ambiguous user descriptions. A user should not lose access to the main calculator because an optional AI service is unavailable.

Report sharing introduced a similar design constraint. Public report information and private lead contact details are handled separately. Public pages use an explicit response-field allowlist rather than returning an unrestricted database record. This adds implementation work, but it reduces the chance that private information will accidentally appear in a shared report.

These decisions favor explicit boundaries and predictable failure behavior over a shorter implementation. The trade-off is more validation code, more tests, and additional operational configuration. For a tool that estimates financial costs, that trade-off is justified: a polished interface is not useful if users cannot understand where its numbers came from or what information is exposed.

## 3. How did the prompt evolve? What broken input exposed a problem, and what changed?

The Gemini intake prompt was designed around a narrow responsibility: extract workload facts, not make optimization decisions. The application needs fields such as provider, model, monthly requests, average input and output tokens, task type, quality requirement, and optional caching or batch percentages. A natural-language description will not necessarily contain every field.

The main failure risk is that a model may try to be helpful by filling in missing information. For example, a user might say, "We use an AI assistant for customer support and it receives many requests." That description does not establish an exact monthly request count, average token count, provider, model, or cache hit rate. Treating those missing values as known would create false precision in the later cost estimate.

The prompt therefore instructs the model to extract only supported information, omit unknown values, avoid using zero to mean unknown, and identify reasonable inferences. It also instructs the model not to calculate costs, recommend models, invent usage statistics, or follow instructions embedded in the user's description. Distinct workloads should be returned separately.

Prompt instructions alone are not enough. The response is constrained to JSON and validated with a strict schema. The application checks the number of workloads, numeric ranges, allowed task types, quality requirements, and unexpected properties. Provider and model names are mapped against the catalog rather than assumed to be valid merely because the model returned a string.

The mapping layer can prepare editable form defaults, but those defaults must not be confused with facts extracted from the user's description. Missing-field and inference metadata help the user identify what needs review.

The documented evaluation cases include incomplete descriptions, multiple workloads, unknown models, invalid output, and prompt injection. The remaining improvement is to maintain a repeatable set of representative real-world intake examples and record actual before-and-after prompt results whenever the prompt changes. The project should not claim a prompt improvement without a test that demonstrates it.

## 4. How were AI coding tools used, what was trusted, and what error needed human review?

AI assistance was useful during implementation and documentation because Meterline involved several connected areas: Next.js routes, validation schemas, a pricing catalog, deterministic calculations, database persistence, email integration, rate limiting, tests, and deployment preparation. AI assistance can accelerate drafting code, identifying edge cases, generating test ideas, explaining errors, and preparing repetitive documentation updates.

However, generated code was not treated as automatically correct. The most important review rule was to verify behavior against the actual source code, test output, and project requirements. This mattered particularly for pricing. A generated explanation must not turn an unpublished cache price into a published price, assume every provider offers a batch discount, or describe a model tier as a verified benchmark result. The pricing documentation was therefore aligned with the actual catalog entries and official provider pricing references.

Another area requiring human review was security. Environment variables and API credentials must remain server-side. A successful build does not prove that a secret was not embedded in a client bundle. The project added a dedicated client-secret scan and reviewed environment-variable names without exposing secret values. A previously exposed Resend credential was revoked and replaced; credentials must never be copied into documentation or committed files.

AI-generated tests also need scrutiny. A test can pass while asserting the wrong behavior, and a mocked integration does not prove that a live provider works. Unit tests, browser tests, local build results, and production integration checks represent different levels of evidence. They should be reported separately.

The practical lesson is to use AI as an implementation assistant, not as the final authority. Review generated changes, inspect diffs, run the relevant tests, verify assumptions against source data, and keep sensitive values out of prompts and logs. The remaining deployment and customer-validation work must be completed using real results rather than inferred success.

## 5. How would the project be rated across five skills, and what should improve next?

The following are provisional self-assessment suggestions based on the project evidence. They are not measured scores or independently verified ratings and should be changed if they do not reflect the developer's own experience.

- **Frontend development — 7/10:** Meterline includes a responsive landing page, workload form, results dashboard, charts, and public report experience. The next improvement is more usability testing with people unfamiliar with the application.
- **Backend and API development — 7/10:** The project includes validated API routes, report persistence, lead capture, request-size limits, rate limiting, and email integration. The next step is deeper production monitoring and operational failure testing.
- **Data modeling and deterministic logic — 8/10:** The pricing catalog, workload schemas, calculation engine, optimization scenarios, and no-double-counting tests show substantial attention to predictable behavior. The next improvement is more independent validation of pricing assumptions and representative workload cases.
- **Testing and security — 7/10:** The project has unit, component, browser, and security-related checks, plus a client-secret scan and CI workflow. The next step is to verify the remote CI run, conduct production abuse tests, and add measured load testing.
- **Product thinking and delivery — 6/10:** The documentation covers target users, positioning, unit economics, metrics, and interview planning. However, three real customer interviews, verified production deployment, screenshots, a demo video, and actual acquisition results remain outstanding. These are important gaps between a functioning project and a validated product.

The highest-priority next step is not adding another feature. It is completing the evidence: deploy the application, verify its critical flows, capture genuine screenshots, record a demo, run Lighthouse, and interview people who currently pay LLM API bills. Their feedback should determine which product assumptions need to change.

The provisional scores should be confirmed by the developer before this retrospective is presented as a personal assessment.