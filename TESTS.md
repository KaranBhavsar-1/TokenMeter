
# Test Log

## Phase 2 — Workload Form

### Automated schema tests
- [ ] Valid workload accepted.
- [ ] Multiple workloads accepted.
- [ ] Empty workload array rejected.
- [ ] Negative monthly requests rejected.
- [ ] Negative input tokens rejected.
- [ ] Percentages above 100 rejected.
- [ ] Percentages below 0 rejected.
- [ ] Incorrect provider/model combination rejected.
- [ ] NaN and Infinity rejected.

### Manual browser tests
- [ ] Add multiple workload lines.
- [ ] Remove a workload without changing other entries.
- [ ] Change provider and verify model filtering.
- [ ] Refresh and verify draft restoration.
- [ ] Reset draft and verify saved data is cleared.
- [ ] Invalid fields display validation messages.
- [ ] Form works without a Gemini API key.
- [ ] Test at mobile and desktop widths.
