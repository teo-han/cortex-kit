# Task Scoring — 5 Metrics

## Step 0 — Read-only Gate (F-15)

Score exists to size **RISK**. Zero-mutation work carries none. Before Step 1,
gate:

- If the task changes **no files** (a pure question, lookup, explanation, or
  read-only analysis) → **skip scoring, answer directly**. Scoring a lookup
  adds ceremony without informing the pipeline.
- Else → proceed to Step 1.

The orchestrator still emits the pipeline trace (Step 2) as `Pipeline: direct
answer | Composite=n/a | Override: none | Reason: read-only` for auditability.

## How to Score

Each metric is scored 0-100 based on the agent's judgment. The scores are
subjective but structured — the point is consistent decision-making, not
precision.

## Metric 1: Complexity

**Question**: How complex is this task?

| Score | Description | Example |
|---|---|---|
| 0-20 | Single function, clear solution | Fix a typo, update a constant |
| 21-40 | Single file, straightforward logic | Add a validation check |
| 41-60 | Multiple files, connected logic | New API endpoint with handler + test |
| 61-80 | Multi-layer system change | Refactor data flow across services |
| 81-100 | Complex interconnected system | Redesign authentication architecture |

## Metric 2: Risk

**Question**: What is the cost of getting it wrong?

| Score | Description | Example |
|---|---|---|
| 0-20 | No impact if wrong | Documentation, comments |
| 21-40 | Minor, easily reverted | UI color change, text update |
| 41-60 | Moderate, affects functionality | Bug fix in business logic |
| 61-80 | Significant, affects users | Database schema change |
| 81-100 | Critical, irreversible damage | Payment system, auth, data migration |

## Metric 3: Scope

**Question**: How many files/layers are affected?

| Score | Description |
|---|---|
| 0-20 | 1-2 files |
| 21-40 | 3-5 files, single layer |
| 41-60 | 6-10 files, multiple layers |
| 61-80 | 10+ files, cross-service |
| 81-100 | Entire system, all services |

## Metric 4: Novelty

**Question**: Has this been done before in this codebase?

| Score | Description |
|---|---|
| 0-20 | Copy existing pattern exactly |
| 21-40 | Minor variation of existing pattern |
| 41-60 | New but uses familiar tools/concepts |
| 61-80 | Largely new design, some precedent |
| 81-100 | Completely novel, no existing pattern |

## Metric 5: Reversibility

**Question**: How hard is it to undo?

| Score | Description |
|---|---|
| 0-20 | Single commit revert |
| 21-40 | Multiple commits, clean revert |
| 41-60 | Requires code changes to revert |
| 61-80 | Requires data cleanup to revert |
| 81-100 | Migration required, hard to reverse |

## Composite Score Formula

```
Composite = (Complexity × 0.3) + (Risk × 0.3) + (Scope × 0.2) + (Novelty × 0.1) + (Reversibility × 0.1)
```

Risk and Complexity carry the most weight because they directly determine the
consequences of failure and the likelihood of mistakes.

## Output Format

```
Task         : [task name]
Complexity   : [0-100]
Risk         : [0-100]
Scope        : [0-100]
Novelty      : [0-100]
Reversibility: [0-100]
Composite    : [computed 0-100]
Workflow     : [selected path name]
```

## Notes

- Scores are the agent's best judgment, not precise measurements.
- When uncertain, score slightly higher (bias toward caution).
- The Composite score is a guide; Risk can override it (see workflow-router.md).
- After scoring, proceed to workflow-router.md to select the pipeline.