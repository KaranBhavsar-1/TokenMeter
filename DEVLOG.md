
# Development Log

## Phase 2 — Workload Input System

### Schema decisions
- Created a typed WorkloadLine structure using TypeScript and Zod.
- Required at least one workload.
- Monthly requests must be an integer greater than zero.
- Token counts must be finite, non-negative numbers.
- Percentages must be between 0 and 100.
- Provider and model combinations are checked against the model catalog.
- Added upper bounds to protect against unreasonable inputs.

### Persistence decisions
- Drafts are saved in browser localStorage.
- Draft data includes a version number.
- Invalid or unsupported saved data is discarded safely.
- Reset requires user confirmation.

### Edge cases considered
- Empty numeric inputs.
- Negative numbers.
- NaN and Infinity.
- Invalid provider/model combinations.
- Percentages outside the allowed range.
- Malformed or outdated localStorage data.
- Removing the final workload.
- Browser storage being unavailable or full.

### Current limitations
- Model catalog is a starter catalog and requires verification.
- No backend persistence yet.
- No Gemini integration.
- Cost calculations will be implemented in a later phase.
