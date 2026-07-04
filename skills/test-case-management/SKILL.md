---
name: test-case-management
description: "When you need to create or manage manual test cases for a feature, use this skill to discover testable features and generate structured test case specifications."
---

# Test Case Management

## When to Use

Use this skill when a feature (or a whole project) needs manual test cases —
structured specifications of how a feature should behave, including flows that
automated tests miss: cross-device usage, email delivery, session persistence,
payment webhooks, inventory side effects. Trigger conditions:

- A feature is about to ship and needs a manual test plan.
- The user asks to "write test cases", "build a regression suite", or "map test
  coverage".
- A project has no `.cortex/test-cases/` directory and needs one.
- Existing test cases are stale relative to the code (routes/endpoint changes).

Do not use this skill for automated unit/integration tests (use
`test-driven-development`) or for design documents (use `design`). This skill
produces structured manual test case documents, regression suites, and a
project-wide coverage map.

## Purpose

Manual test cases capture observable behavior a human can execute and verify.
This skill runs in two phases:

- **Phase 1 — Outline:** discover testable features from the codebase,
  cross-reference them against existing coverage, checkpoint with the
  developer, and write a per-feature `_meta.md` plus an outline README. Output
  lives under `.cortex/test-cases/`.
- **Phase 2 — Write Cases:** per feature, derive entry points and
  postconditions from the code, synthesize user flows, checkpoint with the
  developer, and generate test case documents, a per-feature regression suite,
  and a project-wide coverage-map contribution.

Run Phase 1 once per project (or when features change). Run Phase 2 per
feature the user wants covered. The `_meta.md` from Phase 1 is the contract
Phase 2 reads — Phase 2 does not re-discover.

Everything this skill produces must be grounded in the code. A test case whose
postconditions are guesses, not codebase-derived, is fiction that will fail at
execution time.

## Output Location

All test case artifacts live under `.cortex/test-cases/`:

```
.cortex/test-cases/
  README.md                       # outline index (Phase 1)
  coverage-map.md                 # project-wide coverage map (Phase 2)
  <feature-slug>/
    _meta.md                      # per-feature contract (Phase 1)
    regression-suite.md           # per-feature suite (Phase 2)
    TC-001-<slug>.md              # individual test cases (Phase 2)
    TC-002-<slug>.md
```

---

## Phase 1 — Outline

### Goal

Produce a verified list of testable features with enough metadata that Phase 2
can generate cases without re-discovery. The deliverable is a set of
`_meta.md` files plus an outline `README.md` index.

### Step 1.1 — Discover Testable Features

Scan the codebase for user-facing surfaces. Look for:

- **Routes / pages** — web framework route definitions (Express routers, Next
  `app/` routes, ASP.NET controllers, Rails `routes.rb`).
- **API calls** — client-side fetch/axios calls, or backend endpoint handlers.
- **Backend controllers / handlers** — the server-side functions backing routes
  and API calls.
- **CLI commands / scheduled jobs** — entry points that warrant manual testing
  (cron tasks, queue consumers, CLI subcommands).

Record each discovered surface as a candidate feature with: name, module/path,
surface type, and entry-point `file:line` references.

### Step 1.2 — Dispatch Parallel Subagents

`dispatch subagent` for two agents in parallel — fresh context each, passed the
Step 1.1 candidate list and the repo root (not the conversation history):

| Subagent | Question It Answers | Output |
|---|---|---|
| `codebase-locator` | What is the full set of user-facing surfaces in the code? | Structured list with `file:line` references |
| `test-case-locator` | What manual/automated coverage already exists? | Features with existing coverage (`.cortex/test-cases/`, test files, QA docs) |

Run both in parallel; collect both outputs. The `codebase-locator` is a
Locator-tier agent (grep/find/ls); the `test-case-locator` is the same tier
scoped to existing test artifacts.

### Step 1.3 — Cross-Reference Features

Merge the two outputs into a unified feature list:

- **In code, no coverage** → candidates for new test cases.
- **In code, partial/covered** → note the coverage; Phase 2 may extend or
  regenerate.
- **Referenced by tests, not in code** → flag as **phantom** (possibly removed;
  verify before acting — phantom features produce cases that can never pass).

Tag each entry with coverage status: `none | partial | covered | phantom`.

### Step 1.4 — Developer Checkpoint

Present the unified feature list to the user. This is a checkpoint (protocol
from `guidance/checkpoints.md`):

1. **State**: "Checkpoint: test feature outline."
2. **Present**: discovered features with surface type and entry points;
   coverage status per feature; phantom features called out for confirmation.
3. **Ask**: confirm which features proceed to Phase 2; correct any
   misidentified features; supply domain context where the code alone is
   ambiguous (e.g. "this route is internal-only — skip it").
4. **Wait**: do not write `_meta.md` files until the feature set is confirmed.

Generating cases for the wrong features (or for phantom features) wastes a full
Phase 2 pass. The checkpoint catches this cheaply.

### Step 1.5 — Write `_meta.md` per Feature + Outline README

For each confirmed feature, `create file` a `_meta.md` using
`templates/feature-meta.md` at:

```
.cortex/test-cases/<feature-slug>/_meta.md
```

The `_meta.md` captures: routes, endpoints, scope decisions (in/out), domain
context, test data requirements, and checkpoint history. This is the contract
Phase 2 reads — get it right, because Phase 2 trusts it.

Also `create file` an outline README at:

```
.cortex/test-cases/README.md
```

The README lists all features, their slugs, coverage status, and a one-line
scope summary. It is the index for the whole test-cases directory and the first
thing a future session reads.

---

## Phase 2 — Write Cases

### Goal

For one feature (identified by its slug), produce the full set of test case
documents, a per-feature regression suite, and a coverage-map contribution.

### Step 2.1 — Read `_meta.md`

`read file` on `.cortex/test-cases/<feature-slug>/_meta.md` fully. This file
holds the routes, endpoints, scope decisions, domain context, and test data
requirements captured in Phase 1. Do not re-discover; trust the meta unless it
contradicts the current code — then flag the contradiction and update the meta
(append to checkpoint history; do not silently rewrite scope decisions).

### Step 2.2 — Dispatch Codebase-Analyzer

`dispatch subagent` a `codebase-analyzer` (Analyzer-tier: grep/find/ls + read)
scoped to the feature's entry points from `_meta.md`. The agent's job:

- Map each entry point (route / API call / controller) to its handler
  implementation with `file:line` evidence.
- Derive **postconditions** for each entry point: what state changes (DB rows,
  emails sent, webhooks dispatched, cache invalidated, audit log appended),
  what side effects occur, what is returned.
- Identify dependent subsystems (e.g. order placement touches inventory,
  payments, email, audit).

Output: a structured list of entry points, each with its postconditions and
dependent subsystems. Postconditions must trace to code, not guesses.

### Step 2.3 — Synthesize User Flows

From the entry points and postconditions, synthesize realistic user flows. A
flow is a sequence of entry points a real user would perform to accomplish a
goal (e.g. "request magic link → receive email → click link → authenticated →
session persists").

For each flow:
- **Objective** — what the user is trying to do (one sentence).
- **Preconditions** — state required before the steps (account exists? logged
  out? cart populated?).
- **Steps** — action → expected-result pairs.
- **Postconditions** — state that must hold after the flow, each tracing to a
  codebase-derived postcondition from Step 2.2.
- **Edge cases** — expired tokens, last-item-in-stock, back-button, timeouts,
  concurrent actions, cross-device usage.

Group flows into test cases. One test case covers one flow or a focused
subset. **Avoid mega-cases that mix objectives** — they are hard to execute and
harder to triage on failure.

### Step 2.4 — Developer Checkpoint

Present the synthesized flows to the user before generating TC documents. This
is a checkpoint:

1. **State**: "Checkpoint: test case synthesis for <feature-slug>."
2. **Present**: proposed test cases with their objective and step count; edge
   cases identified; test data requirements (do we have fixtures, or does the
   user need to supply accounts/payment tokens/etc.?).
3. **Ask**: confirm the set, drop low-value cases, supply any missing test data
   context.
4. **Wait**: do not write TC documents until confirmed.

### Step 2.5 — Generate TC Documents + Regression Suite + Coverage Map

For each confirmed test case, `create file` a TC document using
`templates/test-case.md` at:

```
.cortex/test-cases/<feature-slug>/TC-<NNN>-<slug>.md
```

Each TC document includes frontmatter (`id`, `title`, `feature`, `priority`,
`type`, `status`, `tags`, `generated_at_commit`), objective, preconditions, a
steps table (action / expected result), postconditions, edge cases, and notes.
Step verbs must be observable actions ("request", "submit", "click"); expected
results are observable outcomes, not "works correctly".

Then `create file` the per-feature regression suite using
`templates/regression-suite.md` at:

```
.cortex/test-cases/<feature-slug>/regression-suite.md
```

The regression suite identifies a **smoke subset** (2-4 critical-path TCs) and
the **full regression** grouped by priority, each with execution time
estimates.

Finally, update (or `create file`) the project-wide coverage map using
`templates/coverage-map.md` at:

```
.cortex/test-cases/coverage-map.md
```

The coverage map aggregates across features: portal summary, project-wide
smoke suite, cross-feature coverage, priority distribution, uncovered areas,
phantom features, and test data requirements.

### Step 2.6 — Update `_meta.md`

After generating TCs, `edit file` the feature's `_meta.md`: set `tc_count`, set
`status` (e.g. `drafted`), and **append** to the checkpoint history (do not
rewrite prior entries — the history is an audit trail).

---

## Quick Reference

| Phase | Step | Output |
|---|---|---|
| 1 | Discover features | Candidate feature list |
| 1 | Dispatch `codebase-locator` + `test-case-locator` | Code surfaces + existing coverage |
| 1 | Cross-reference | Unified feature list with coverage status |
| 1 | Checkpoint | Confirmed feature set |
| 1 | Write `_meta.md` + README | Per-feature meta + outline index |
| 2 | Read `_meta.md` | Feature contract loaded |
| 2 | Dispatch `codebase-analyzer` | Entry points + postconditions |
| 2 | Synthesize flows | Proposed TCs + edge cases |
| 2 | Checkpoint | Confirmed TC set |
| 2 | Generate TCs + suite + map | TC docs, regression suite, coverage map |

## Common Mistakes

- **Skipping Phase 1 and jumping to cases.** Without discovery and the
  `_meta.md` contract, Phase 2 re-derives context inconsistently and misses
  features.
- **Mega-cases mixing objectives.** One test case, one objective. Mixed
  objectives are hard to execute and harder to triage on failure.
- **Vague expected results.** "Works correctly" is not an expected result.
  State the observable outcome (record created, email sent, status 200).
- **Postconditions without sources.** Every postcondition must trace to a
  codebase postcondition from the `codebase-analyzer`, not a guess.
- **Ignoring edge cases.** The happy path is the least valuable manual test.
  Edge cases (expired, last-item, timeout, back-button, cross-device) are where
  manual testing earns its place.
- **Not checkpointing.** Generating TCs for the wrong features or with wrong
  assumptions wastes a generation pass. Both checkpoints exist to catch this.
- **Overwriting `_meta.md` without noting the change.** Append to checkpoint
  history; do not silently rewrite scope decisions — the history is an audit
  trail.
- **Phantom features treated as real.** Verify a feature exists in code before
  writing cases for it; a removed route produces cases that can never pass.
- **Test data assumed available.** Call out required data (accounts, payment
  tokens, inventory state) explicitly; manual execution stalls without it.

## Reference

- Templates: `templates/feature-meta.md`, `templates/test-case.md`,
  `templates/regression-suite.md`, `templates/coverage-map.md` (same
  directory).
- Examples: `examples/auth-flow.md`, `examples/order-placement.md`.
- Checkpoint protocol: `guidance/checkpoints.md`.
- Subagent tiers: `core/SKILLS.md`.
