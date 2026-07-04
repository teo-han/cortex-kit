---
name: plan
description: "When you need to create an implementation plan from a design document, use this skill to produce phased, placeholder-free plans with success criteria."
---

# Plan Skill

## When to Use

Use this skill after the `design` skill has produced an `approved` design
document (Critical Path) or when a task routed to **High Assurance** (Composite
55-75 or Risk 60-70) needs sequencing before implementation. Position in the
pipelines:

```
High Assurance: research → plan → implement → review → TDD → verify
Critical Path:  research → brainstorm → design → plan → SDD → review → TDD → verify
```

In High Assurance there may be no formal design artifact; the research
artifact's `Recommendations` and `Code References` then stand in as the design
source. In Critical Path, the design document is mandatory.

## Purpose

Turn an approved design (or, for High Assurance, a research artifact with clear
recommendations) into a **phased implementation plan**: one document that
sequences work into parallelizable phases, each with complete code blocks and
explicit success criteria. The plan is the direct input to `implement` or
`subagent-driven-development`.

The plan is a contract with `implement`: every code block is exactly what gets
edited into source files. The plan is a contract with SDD: each phase is a
dispatchable task brief.

## Inputs

1. **Design artifact** — `read file` on `thoughts/shared/designs/[slug].md`,
   status `approved`. If status is not `approved`, STOP and return to `design`.
2. **Research artifact** — follow the design's `upstream` field to
   `thoughts/shared/research/` for context on risks and precedents.
3. **Orchestrator scores** — to set verification rigor per phase.

If running in High Assurance without a design: read the research artifact and
treat its `Recommendations` + `Code References` as the design source. Note this
deviation in the plan's frontmatter so it's auditable.

**Pre-conditions (shared): see `guidance/workflow-prerequisites.md`.** The
inputs list above IS the skill-specific gate; the shared file covers the
primer + orchestrator-routing assumptions. Also see Step 4.5 for the rollback
strategy the plan must produce (the shared file's upstream-artifact rule does
not cover rollback — that is plan's own job).

## Step 1 — Extract Architecture Decisions and File Map

From the design, extract two things verbatim:

1. **Architecture Decisions (AD-N)** — every decision with rationale and
   consequence. The plan must not contradict an AD. If a phase seems to require
   violating an AD, that's a blocker — return to `design`, do not silently
   override.
2. **File Map** — every file the design touches, with action (create/edit/
   delete) and purpose. This is the complete set of files the plan will
   schedule. If a slice's wiring references a file not in the map, the design
   is internally inconsistent — return to `design`.

Record both in working notes. You will reproduce the AD list and an expanded
file map in the plan.

## Step 2 — Decompose into Parallelizable Phases

Group the design's vertical slices and file-map entries into **phases**. A
phase is a set of changes that can be implemented and verified together and
that leaves the system in a working state.

Phase-sizing rules:
- **~3-8 files per phase.** Fewer is fine; more is a smell — split it. A
  15-file phase is not a phase, it's a mini-project that hides risk.
- **Each phase is independently verifiable.** After phase N, the build passes
  and the test suite is green. No phase leaves the tree broken.
- **Maximize intra-phase cohesion, minimize inter-phase coupling.** Files that
  must change atomically go in the same phase; order-independent files go in
  separate phases so they can be parallelized.
- **Respect slice boundaries.** A phase may contain one or more whole slices,
  but never half a slice. Slices are the atomic unit of behavior.
- **Order by dependency.** If phase B's files import phase A's new types, A
  comes first. Mark order-independent phases as parallelizable.
- **Tabularize the dependency graph (D-14 / C-PLAN-DEPGRAPH).** Audit found
  the dependency logic already exists as prose above; make it scannable so
  SDD can dispatch from a machine-readable structure, not a paragraph:

  | Phase | Depends on | Parallel with |
  |-------|------------|---------------|
  | 1: types | none | — |
  | 2: handler | 1 | — |
  | 3: tests | 2 | — |
  | 4: docs | — | 1, 2, 3 |

  One row per phase. "Depends on" = phases that must complete first; "Parallel
  with" = phases it can run alongside (order-independent). Zero new concept
  — same dependency rule, scannable form.

Aim for 2-5 phases. Justify the count and ordering. If two phases are
order-independent, say so explicitly — SDD can dispatch them in parallel.

## Step 3 — Present Structure (Checkpoint)

Before writing any code blocks, present the phase structure to the developer
and get approval. This is a checkpoint (protocol from `checkpoints.md`):

1. **State**: "Checkpoint: Plan structure approval."
2. **Present**: the phase list — for each phase, its name, the files it
   touches, the slices it contains, its dependencies, and whether it's
   parallelizable. No code yet.
3. **Ask**: "Does this sequencing match your intent? Any phase to merge or
   split?"
4. **Wait**: developer approves the structure, or requests changes.

Why before code: reorganizing phases is cheap now and expensive once code
blocks are filled in. Do not skip this checkpoint even if the structure seems
obvious (see `anti-rationalization.md`).

## Step 4 — Write the Plan Skeleton

`create file` at `thoughts/shared/plans/[slug].md` with frontmatter (per
`core/SCHEMA.md`):

```yaml
---
type: plan
date: YYYY-MM-DD
status: draft
upstream: thoughts/shared/designs/[slug].md
---
```

Create the skeleton first: frontmatter, a phase list with checkboxes, and the
AD + file-map sections copied from the design. Then fill each phase (Step 5)
before self-review (Step 6). Do not leave a phase as an empty heading — that is
a placeholder.

## Step 4.5 — Rollback Strategy (F-18, High Assurance+ / Critical Path)

Before filling code blocks, name the rollback path for each phase that touches
persisted state. This is cheaper to produce here than to ask for at review time
(where `checkpoints.md` and `architecture-review/SKILL.md` currently check for
a rollback plan that was never produced).

For each phase that touches **persisted data / external state / access-control**
state:

| Phase | Detection signal | Rollback action (revert / feature-flag / down-migration) | Auto vs manual |
|-------|-------------------|----------------------------------------------------------|----------------|
| <N>   | <how you'll notice it went wrong> | <concrete step> | <auto/manual> |

**Fast/Standard Path** skip this sub-step UNLESS a phase mutates persisted
data — rollback for pure-local mutations is just "revert the commit," which
needs no plan.
implement/review then verify the strategy exists; they do not invent it.

## Step 5 — Fill Code Blocks (NO PLACEHOLDERS)

For each phase, write the **complete** code that `implement` will edit into
source files. Source the code from the design's `Vertical Slices` →
`Implementation` sections. Adapt names and signatures only as needed to fit
phase ordering; do not invent behavior not in the design.

### The NO PLACEHOLDERS Rule

> A plan is a failure if it contains any of:
> - `TODO`, `FIXME`, `TBD`, `???`, `...` as a stand-in for unwritten code.
> - Vague instructions: "add error handling", "wire it up", "implement the
>   service", "handle edge cases", "add tests as needed".
> - Empty code blocks or code blocks containing only comments.
> - References to behavior not defined in the design.

Why: `implement` treats the plan as ground truth. A placeholder becomes either
a silent omission (the implementer skips it) or a guess (the implementer
improvises architecture the design never approved). Both break the audit chain.

If you cannot write the real code for a phase, the design is incomplete for
that phase. STOP and return to `design` to fill the gap. Do not write a
placeholder and hope.

### Per-Phase Success Criteria

Every phase gets **two** kinds of success criteria, written explicitly:

1. **Automated** — concrete, runnable checks. "Tests in
   `tests/auth/session.test.ts` pass", "`tsc --noEmit` exits 0", "`npm run
   lint` is clean", "new test `expiry path returns 401` passes". Name the exact
   command and/or test file.
2. **Manual** — human-judgment checks automation can't cover. "Token expiry log
   line format matches existing entries", "error message reads correctly to a
   user", "no PII in logs". State what to check and how.

A phase with only automated criteria is under-specified (some things need
eyes). A phase with only manual criteria is under-verified. Both are required.

## Step 6 — Self-Review (Dispatch Subagent)

`dispatch subagent` with the prompt from `plan-review-prompt.md` (same
directory as this skill). Give the subagent the plan file path and the upstream
design path; it reviews in fresh context. The subagent checks:

- **Completeness** — any TODO/placeholder/vague instruction? (NO PLACEHOLDERS)
- **Spec alignment** — does every phase trace to a design slice and AD? Any
  invented behavior?
- **Task decomposition** — are phases 3-8 files, independently verifiable,
  correctly ordered?
- **Buildability** — can a competent implementer execute each phase without
  asking a question?

Collect the subagent's `Status`, `Issues`, `Recommendations`. Address every
`Issue` by editing the plan. If the subagent flags an issue you believe is
wrong, state your reasoning in the plan's notes — do not silently ignore it.

Re-dispatch the review if more than minor edits were needed. The plan is not
done until the reviewer returns a clean status or every residual issue is
documented and accepted by the developer.

## Step 7 — Approval and Status

Present the final plan + review result to the developer:

1. **State**: "Checkpoint: Plan approval."
2. **Present**: phase summary, review status, residual issues (if any).
3. **Ask**: approve, revise, or send back to design.
4. On approval, set the plan's `status` to `approved`.

## Step 8 — Offer Transition

Once approved, offer the next step based on the pipeline:

- **High Assurance** → recommend `implement` (you execute phases sequentially
  with verification).
- **Critical Path** → recommend `subagent-driven-development` (each phase
  dispatched to a fresh-context subagent, reviewed, integrated). For smaller
  Critical Path tasks, `implement` is acceptable; let the developer choose.

State the estimated cost of the chosen path (`cost-awareness.md`) — nonblocking.

## Output Location

All plans live in `thoughts/shared/plans/`. Filename `[slug].md` matches the
upstream design/research slug so the chain is greppable.

## When to Stop and Return Upstream

- A phase cannot be filled without design info → return to `design`.
- Two phases contradict each other or an AD → return to `design`.
- The review subagent finds an issue you can't resolve by editing → return to
  `design` (structural) or ask the developer (scope).
- The research/design chain is missing or not approved → return to `research`.

Never paper over a gap with a placeholder. The plan's job is to make the design
executable, not to hide its holes.

## Anti-Rationalization Checks (Plan-Specific)

| You say... | The real question... |
|---|---|
| "I'll leave a TODO for the error path" | Why isn't the error path in the design? |
| "The structure is obvious, skip the checkpoint" | Have you confirmed the phase order with the developer? |
| "This phase is big but it's fine" | Is it really 3-8 files, or are you hiding a split? |
| "Manual criteria aren't needed, tests cover it" | Is there nothing a human should eyeball? |
| "The reviewer was wrong, ignore it" | Did you document your reasoning, or just drop it? |
