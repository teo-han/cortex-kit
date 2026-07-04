# Coverage Map — <Project>

> Template for the project-wide test case coverage map. Aggregates per-feature
> regression suites into a single view. Maintained as Phase 2 runs for each
> feature. Lives at `.cortex/test-cases/coverage-map.md`.

## Portal Summary

| Feature | Slug | TCs | Smoke | Status | Last Updated |
|---|---|---|---|---|---|
| <feature> | <slug> | <N> | <M> | ready | <date> |
| <feature> | <slug> | <N> | <M> | drafted | <date> |

## Project-Wide Smoke Suite

The minimal set to run before every release, drawn from each feature's smoke
subset. This is the "did we break anything critical" gate.

| Feature | TC ID | Title | Est. Time |
|---|---|---|---|
| <slug> | TC-001 | <title> | ~2 min |
| <slug> | TC-004 | <title> | ~2 min |

**Total smoke time:** ~<N> min

## Cross-Feature Coverage

Flows that span multiple features and need dedicated cross-feature TCs (not
covered by any single feature's suite).

| Flow | Features Touched | Covered? | TC ID |
|---|---|---|---|
| <e.g., signup → first order> | auth, catalog, checkout | yes | TC-X |

## Priority Distribution

| Priority | Count | % |
|---|---|---|
| P0 | | |
| P1 | | |
| P2 | | |
| P3 | | |

## Uncovered Areas

Features or surfaces with no test cases yet.

- <area> — reason (not yet in Phase 2 / out of scope / awaiting test data)

## Phantom Features

Backend-only surfaces referenced in code but with no user-facing flow to test
manually. Track here to avoid wasting effort writing unreachable manual cases
— these belong to automated coverage, not this map.

- <feature> — backend-only (e.g., internal webhook handler); automated tests
  cover it.

## Test Data Requirements

Data the manual executor must prepare before running the suites. Surface this
prominently — manual execution stalls without it.

- **Accounts:** <e.g., a test shopper with a saved card; an ops admin account>
- **Payments:** <e.g., Stripe test card tokens>
- **Inventory:** <e.g., a product with stock=1 for last-item tests>
- **Email:** <e.g., a mailbox to receive magic-link / order confirmation emails>
