# Workflow Router — Score to Pipeline Selection

## Selection Rules

The router prioritizes **Risk** over Composite. If Risk is high enough, the
task enters a more rigorous pipeline regardless of overall complexity.

### Hard Rule

**Risk >= 70 → Critical Path, no exceptions.**

Even if the task seems simple, high risk means the consequences of failure are
severe enough to warrant full rigor.

### Blast-Radius Floor (F-11)

A small-scope, low-complexity change can still have a catastrophic blast
radius (e.g. a one-line auth-flag flip touches every caller). Compute the
Risk score normally, then floor it:

**If the change touches auth / payment / data-migration / data-integrity /
access-control, `Risk = max(Risk, 70)` → Critical Path, regardless of
computed score.**

Reuses the existing Risk≥70 override machinery — no new metric, no
recalibration of `calibration-rules.md`.

## Pipeline Table

| Workflow | Condition | Example Tasks |
|---|---|---|
| Fast Path | Composite < 25 AND Risk < 30 | README update, typo fix, color change |
| Standard Path | Composite 25-55 AND Risk < 60 | New UI feature, small API endpoint, bug fix |
| High Assurance | Composite 55-75 OR Risk 60-70 | Backend logic change, DB migration, service integration |
| Critical Path | Composite > 75 OR Risk >= 70 | Auth system, payment, security, core architecture change |

## Pipeline Details

### Fast Path Pipeline

```
Discover → Implement → Validate
```

- Minimal ceremony. Get it done, verify it works.
- Skills: `research` (discover mode only), `implement`, `verification-before-completion`
- No checkpoints, no review (Risk < 30).
- 1 agent.

### Standard Path Pipeline

```
Discover → Research → Implement → Review → Validate
```

- Standard development flow with review gate.
- Skills: `research`, `implement`, `code-review`, `verification-before-completion`
- Checkpoint: After Research.
- 1-2 agents.

### High Assurance Pipeline

```
Discover → Research → Plan → Implement → Review → Testing → Validate
```

- Full planning before implementation, TDD included.
- Skills: `research`, `plan`, `implement`, `code-review`, `test-driven-development`, `verification-before-completion`
- Checkpoints: After Research, Before Breaking Change.
- 2-3 agents.

### Critical Path Pipeline

```
Discover → Research → Design → Tradeoff Analysis → Plan
→ Implement (Subagents) → Review → Testing → Verification → Release
```

- Full rigor: design, plan, subagent-driven implementation, multi-stage review.
- Skills: `research`, `brainstorming`, `design`, `plan`, `subagent-driven-development`, `code-review`, `test-driven-development`, `verification-before-completion`
- Checkpoints: All 4 (After Research, After Design, Before Breaking Change, Before Release).
- Subagent tree (orchestrator coordinates).

## Escalation

Workflows can **escalate** (never de-escalate) if new information emerges.
Numeric triggers for Standard→High Assurance and High Assurance→Critical
live in `guidance/checkpoints.md` ("Escalation at Checkpoints") — this
section only adds the one transition that file doesn't cover:

- Fast → Standard: if research reveals the task no longer satisfies Fast
  Path's own entry condition (Composite < 25 AND Risk < 30 — see the
  Pipeline Table above) — i.e. Composite >= 25 OR Risk >= 30 — re-score
  per `guidance/task-scoring.md` and re-route to whichever pipeline the
  new scores land in.

Escalation resets to the new pipeline's current equivalent stage — you don't
restart from the beginning.

## Selection Decision Tree

```
Is Risk >= 70 OR Composite > 75?
  YES → Critical Path
  NO ↓

Is Risk >= 60 OR Composite > 55?
  YES → High Assurance
  NO ↓

Is Composite < 25 AND Risk < 30?
  YES → Fast Path
  NO ↓

→ Standard Path
```

This must produce the same pipeline as the Pipeline Table above for every
score pair -- it is a decision procedure for that table, not a second,
independent rule. (A prior version tested Risk and Composite in separate,
un-ORed steps and let Composite <= 25 / Risk 30-59 fall through to Fast
Path, silently violating Fast Path's own `Risk < 30` condition. Fixed by
testing the compound OR/AND conditions directly.) The Fast Path branch
matches the table's condition exactly, so nothing can reach Fast Path that
the table wouldn't also call Fast Path. Score pairs matching none of the
three named bands (e.g. Composite 20, Risk 45 -- the table itself has this
gap, noted but not resolved here) fall through to Standard Path as the safe
default: never silently under-scope to Fast Path when Fast Path's own
condition isn't met.