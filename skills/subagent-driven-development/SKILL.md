---
name: subagent-driven-development
description: "When executing a plan with high complexity or risk, use this skill to dispatch fresh-context subagents per task with two-stage review."
---

# Subagent-Driven Development (SDD)

## Purpose

Execute an implementation plan task-by-task by dispatching each task to a
**fresh-context subagent**, then reviewing the result through a two-stage
review (spec compliance, then code quality). Each subagent starts with a
clean context window and receives only what it needs through files — never
pasted conversation history.

SDD is the execution method for the **Critical Path** pipeline and the
preferred method for **High Assurance** when the plan decomposes into three
or more independent tasks. It trades orchestration overhead for reviewable,
isolated, low-context-bloat work units.

## When to Use This Skill

SDD is appropriate when a plan already exists and its tasks are numerous or
risky enough that doing them all in one context would produce bloat, lost
detail, or unreviewed changes.

### Decision: SDD vs. the `implement` skill

```
Is there an approved plan with enumerated tasks (Task 1, Task 2, ...)?
  NO  -> Use the `plan` skill first, or `implement` if the change is small.
  YES |
       v
How many tasks does the plan contain?
  1-2 -> Use the `implement` skill. SDD overhead is not justified.
  3+  |
       v
Is the Risk score >= 60 OR Composite >= 55?
  NO  -> Use the `implement` skill with the `code-review` skill afterward.
  YES |
       v
Do the tasks share files or have ordering dependencies?
  YES -> SDD still applies, but sequence the dispatches and note the
        dependency in each task brief (see "Ordering and Dependencies").
  NO  |
       v
       -> Use Subagent-Driven Development.
```

If you are unsure, prefer `implement` for a single cohesive change and SDD
for a plan that is genuinely a list of separable tasks. SDD's value comes
from isolation and per-task review; a single tangled change gains little
from being sliced into fake tasks.

## Core Principles

1. **One task, one fresh subagent.** Never carry an implementer's context
   into the next task. Each dispatch is a clean process with only the task
   brief, the relevant plan/design files, and the codebase.
2. **Two-stage review, not one.** Spec compliance is checked first, against
   the task brief. Only then is code quality assessed. Confusing the two
   produces reviews that praise clean code for the wrong feature.
3. **Communicate through files, not pasted text.** The orchestrator writes
   a task brief to disk; the implementer writes a report to disk; the
   reviewer reads a review package from disk. No one pastes a subagent's
   output into the next subagent's prompt.
4. **The ledger is the source of truth.** Progress lives in
   `.cortex/sdd/ledger.md`, not in the orchestrator's memory. If the
   session dies, the ledger tells the next session exactly where to resume.
5. **Review is mandatory, never skipped.** Even a "trivial" task gets the
   spec-compliance pass. Skipping review because the task looked easy is the
   most common SDD failure mode.
6. **Do not trust the report.** The implementer's self-report is a claim,
   not evidence. The reviewer verifies against the diff and the codebase.

## Workspace and File Layout

All SDD artifacts live under `.cortex/sdd/` in the repo root. Ensure the
directory exists before starting:

```bash
scripts/sdd-workspace      # prints the absolute path, creates the dir
```

Layout:

```
.cortex/sdd/
|-- .gitignore          # self-ignoring: contains "*" so artifacts aren't committed
|-- ledger.md           # durable progress record (the source of truth)
|-- task-<N>-brief.md   # one per task: extracted from the plan
|-- task-<N>-report.md  # one per task: implementer's full report
|-- task-<N>-review.md  # one per task: reviewer's verdict
|-- review-<base7>..<head7>.diff        # review package for a commit range (git repos)
|-- task-<N>-snapshot-base/             # F-45: no-git fallback only, see below
`-- review-task-<N>-snapshot.diff       # F-45: no-git fallback review package
```

**F-45 -- no-git fallback.** SDD's diffing normally relies on commit SHAs.
When no `.git` directory exists (`task-brief` detects this automatically),
`task-brief` snapshots the working tree to `task-<N>-snapshot-base/` at task
start instead of recording a base SHA, and `review-package --snapshot <N>`
diffs that snapshot against the current tree at review time instead of
diffing two commits. Everything else in this skill (ledger, two-stage
review, implementer/reviewer prompts) is unchanged -- only how the "what
changed" evidence is produced differs. Record `Base SHA: n/a (snapshot)` in
the ledger for tasks run this way.

The `.gitignore` inside `.cortex/sdd/` contains a single `*` entry so the
workspace and its transient artifacts are never committed, while `.cortex/`
itself may still be tracked. The `sdd-workspace` script creates this
self-ignoring file automatically.

## The Ledger

`.cortex/sdd/ledger.md` is the durable progress record. Update it after
every state change. It is the first thing a resumed session reads.

Format:

```markdown
# SDD Ledger -- [branch name]

Plan: [path to plan file]
Base SHA: [sha]
Started: [timestamp]

## Task 1: [title]
- Status: TODO | IN_PROGRESS | REVIEW | FIX | DONE | BLOCKED
- Implementer: [model id]
- Reviewer: [model id]
- Commits: [sha range]
- Review package: .cortex/sdd/review-<base7>..<head7>.diff
- Notes: [free text]
```

State transitions: `TODO -> IN_PROGRESS -> REVIEW -> (FIX -> REVIEW)* -> DONE`.
`BLOCKED` and `NEEDS_CONTEXT` are terminal-for-now states that pause the
task and surface the problem to the user (see "Implementer Status").

Never rewrite history in the ledger — append a `Notes` line when a task
re-enters FIX or is unblocked. The ledger is an audit trail, not a scratch
pad.

## Model Selection

Match the model to the work, per `guidance/cost-awareness.md`. SDD spends
tokens on many small dispatches, so model choice dominates cost.

For how many subagents to dispatch in parallel (as opposed to which model
tier per subagent, below), see `guidance/agent-selection.md` — the criteria
is already defined there by Complexity score; SDD does not duplicate it.

| Work | Model tier | Rationale |
|---|---|---|
| Mechanical tasks (rename, single-function add, formatting, generated boilerplate) | Cheapest available | Follows an explicit spec; little judgment. |
| Multi-file implementation with connected logic | Mid-tier | Must hold several files in mind and follow codebase patterns. |
| Review (spec compliance + code quality) | Most capable available | Review is judgment work; errors here defeat the purpose of SDD. |
| Orchestrator (this skill's driver) | Mid-tier or capable | Coordinates dispatches, reads reports, updates ledger. |

When a task's Risk > 70, do not downgrade the implementer below mid-tier
even if it looks mechanical — the cost of a subtle error is too high. When
in doubt, spend the marginal tokens on the reviewer, not the implementer; a
good reviewer catches a weak implementer, but not the reverse.

## File-Based Communication

Three artifacts flow between orchestrator and subagents. All are files on
disk. **Never paste one subagent's output text into another subagent's
prompt** — this re-introduces the context bloat and hidden assumptions that
fresh-context dispatch is meant to avoid.

1. **Task brief** (`task-<N>-brief.md`) — extracted from the plan by
   `scripts/task-brief`. The implementer's only spec. Contains the task
   heading, acceptance criteria, and any files/precedents the orchestrator
   added.
2. **Review package** (`review-<base7>..<head7>.diff`) — generated by
   `scripts/review-package`. Contains the commit list, changed-file
   summary, and full diff with 10 lines of context. The reviewer reads this
   file once.
3. **Report** (`task-<N>-report.md`) — written by the implementer. The full
   self-report: what changed, files touched, tests written, concerns. The
   reviewer treats this as **unverified claims** (see the reviewer prompt).

If a subagent needs more than the brief/package, the orchestrator writes
the extra context to a file and references the path — it does not inline
the content into the prompt.

## The Implementer Subagent

Dispatched with `skills/subagent-driven-development/implementer-prompt.md`
as its instructions. The implementer:

1. Reads only its task brief (and any file paths the brief references).
2. Asks clarifying questions **before** writing code if the brief is
   ambiguous — it does not guess and proceed.
3. Implements exactly what the brief specifies — no scope creep, no
   "while I'm here" refactors.
4. Writes tests, applying the `test-driven-development` skill proportional
   to the task's risk (see that skill's thresholds).
5. Self-reviews its own diff before reporting.
6. Writes a full report to `task-<N>-report.md`.
7. Returns a one-line status to the orchestrator.

The implementer must NOT see other tasks' briefs, the reviewer's notes, or
the orchestrator's session history. Isolation is the point.

## Implementer Status

The implementer returns exactly one status. The orchestrator acts on it
without re-reading the full report unless the status demands it.

| Status | Meaning | Orchestrator action |
|---|---|---|
| `DONE` | Implementation complete, self-reviewed, tests pass. | Dispatch reviewer. |
| `DONE_WITH_CONCERNS` | Complete, but the implementer flagged something (perf, a TODO, an untested edge). | Dispatch reviewer; pass concerns into the review package's cover note so the reviewer checks them. |
| `NEEDS_CONTEXT` | The brief is missing information required to proceed. | Do NOT guess. Read the report, resolve the gap (ask the user or extend the brief), then re-dispatch the same task. |
| `BLOCKED` | Hit a hard obstacle (failing build not caused by this task, conflicting uncommitted change, missing dependency). | Stop the pipeline. Surface the blocker to the user with the report. Do not dispatch more tasks until resolved. |

`NEEDS_CONTEXT` and `BLOCKED` are not failures — they are the implementer
correctly refusing to proceed on bad ground. Punishing them (by re-prompting
"just try anyway") defeats the safety property SDD is meant to provide.

## Per-Task Process

For each task in the plan, run this loop exactly:

1. **Prepare.** Run `scripts/task-brief <plan-file> <N>` to extract the
   brief. Append the task to the ledger as `TODO` with the implementer model
   chosen per "Model Selection". Record the base SHA (current HEAD) -- or,
   if `task-brief` reports "no git repo found", it already snapshotted the
   tree (F-45); record `Base SHA: n/a (snapshot)` instead.
2. **Dispatch implementer.** Send `implementer-prompt.md` plus the brief
   path. Mark the ledger `IN_PROGRESS`.
3. **Receive status.** Read the one-line status.
   - `NEEDS_CONTEXT` -> resolve and re-dispatch from step 2.
   - `BLOCKED` -> halt and surface to user.
   - `DONE` / `DONE_WITH_CONCERNS` -> continue.
4. **Build review package.** Run `scripts/review-package <base-sha> <head-sha>`
   using the base SHA from step 1 and the new HEAD -- or, in a no-git repo,
   `scripts/review-package --snapshot <N>` to diff against step 1's snapshot
   (F-45). Mark ledger `REVIEW`.
5. **Dispatch reviewer.** Send `task-reviewer-prompt.md` plus the review
   package path and the brief path. The reviewer reads the package once.
6. **Act on verdict.**
   - Spec compliance fails -> mark ledger `FIX`, write a fix brief (the
     spec gaps as a new task brief addendum), re-dispatch the implementer
     with the fix brief, then re-review (back to step 5). Loop until spec
     compliance passes.
   - Spec compliance passes, quality issues -> mark `FIX`, re-dispatch for
     quality fixes, re-review. A quality-only fix does not need a full
     spec re-review, but the reviewer must confirm the fix didn't break
     spec compliance.
   - Both pass -> mark `DONE` in the ledger. Record the commit range.
7. **Commit boundary.** Each task should land as one or more commits on the
   working branch. The review package captures the range. Do not squash
   across task boundaries until the final whole-branch review.

The implement -> review -> fix -> re-review loop is **bounded by the
reviewer**, not by a retry counter. Stop looping only when the reviewer
returns a clear pass on both stages. If a task loops more than three times,
treat it as a `BLOCKED`-equivalent: the brief or the task decomposition is
wrong, and the orchestrator should revise the plan rather than keep
re-dispatching.

## Two-Stage Review

Stage 1 — **Spec compliance.** Does the diff do what the task brief
required, and only that? The reviewer lists, with `file:line` references:
missing requirements, extra/out-of-scope changes, and misunderstood
requirements. This stage is independent of code quality — ugly code that
meets spec passes stage 1; beautiful code that implements the wrong thing
fails it.

Stage 2 — **Code quality.** Only assessed after stage 1 passes (or its
gaps are enumerated). Checks: correctness of the new logic, edge cases,
test coverage proportionate to risk, adherence to codebase patterns,
naming, error handling, and (for Risk > 70) security/perf/rollback.

Separating the stages prevents the common failure where a reviewer is
distracted by clean formatting and never checks whether the feature is
actually correct. See `task-reviewer-prompt.md` for the exact prompt.

## Reviewer Prompt Construction Rules

The reviewer is the most error-sensitive role in SDD. Construct its prompt
carefully:

- **Do not pre-judge.** Never tell the reviewer "this looks good" or "check
  the bug in auth.ts". Give it the brief and the package; let it find
  issues. Pre-judging anchors the reviewer toward your conclusion and
  suppresses the issues you didn't anticipate.
- **Do not paste session history.** The reviewer gets the review package
  file and the task brief file — nothing else. It does not see the
  orchestrator's reasoning, the implementer's chat, or other tasks. Pasting
  history re-introduces the orchestrator's biases.
- **Do not paste the implementer's report into the prompt.** The reviewer
  reads the report file itself, knowing its claims are unverified. Inlining
  it would frame the review as "confirm the report" rather than "verify the
  diff".
- **Pass paths, not contents.** "Read `.cortex/sdd/review-<...>.diff`" —
  not the diff text. This keeps the reviewer's context to exactly what it
  reads, and lets it re-open the file if needed.
- **Name the two stages explicitly.** Tell the reviewer to do spec
  compliance first and code quality second, and to return them as separate
  sections. Conflating them in the prompt conflates them in the output.

## Final Whole-Branch Review

After every task is `DONE`, run one final review across the **entire
branch** — not per-task. Per-task review checks each task in isolation; the
whole-branch review checks their integration.

1. Run `scripts/review-package <branch-base-sha> <final-head-sha>` for the
   full range.
2. Dispatch the reviewer (capable model) with the whole-branch package and
   the full plan, asking specifically about: cross-task interactions,
   integration seams, shared-state conflicts, duplicated logic introduced by
   separate tasks, and whether the branch as a whole satisfies the plan's
   goal (not just each task's sub-goal).
3. Fix any integration issues as a final `FIX` cycle.
4. Only then hand off to `verification-before-completion` and (if the
   pipeline includes it) `finishing-branch`.

The whole-branch review is not optional even if every per-task review
passed. Per-task isolation is a strength for correctness of each unit and a
blind spot for their composition.

## Ordering and Dependencies

When tasks depend on each other (Task 2 builds on Task 1's files), dispatch
them in order and never in parallel. Note the dependency in the later
task's brief: "Depends on Task 1 (commits <range>); file X now exports Y."

When tasks are independent, you may dispatch them in parallel up to the
platform's subagent concurrency limit. Each parallel task must have its own
base SHA recorded in the ledger so its review package is scoped correctly.
Parallel tasks that touch the same files are **not** independent — sequence
them.

## Cost Awareness

SDD is the most token-intensive execution method. Before starting, estimate
cost per `guidance/cost-awareness.md`:

```
Est. cost ~= (tasks x 2 dispatches) x avg-tokens-per-dispatch x model-price
```

The x2 accounts for implementer + reviewer (plus fix cycles). Present the
nonblocking offer from `cost-awareness.md` if the estimate reaches Standard
Path or above. Specifically:

- Prefer the cheapest viable implementer model to keep the dominant cost
  (many implementer dispatches) down.
- Spend the savings on the capable reviewer model — review quality is where
  SDD earns its keep.
- If the user downgrades, the most likely acceptable downgrade is to run
  per-task review only on Risk > 60 tasks and skip the final whole-branch
  review for Risk < 60. Never skip per-task review for Risk > 70.

## Scripts

| Script | Purpose |
|---|---|
| `scripts/sdd-workspace` | Ensure `.cortex/sdd/` exists; create the self-ignoring `.gitignore`; print absolute path. |
| `scripts/task-brief` | Extract one task's markdown from a plan file into `.cortex/sdd/task-<N>-brief.md`. |
| `scripts/review-package` | Build `.cortex/sdd/review-<base7>..<head7>.diff` from a commit range. |

Run `sdd-workspace` once at the start of SDD. Run `task-brief` per task.
Run `review-package` per task (and once more for the whole-branch review).

## Relationship to Other Skills

- **`plan`** — produces the input SDD consumes. SDD does not plan; it
  executes an existing plan.
- **`implement`** — the lighter alternative for single cohesive changes
  (see the decision flowchart above).
- **`test-driven-development`** — the implementer applies it proportionally
  to each task's risk.
- **`code-review`** — for non-SDD pipelines; SDD uses its own
  `task-reviewer-prompt.md` because the two-stage, file-based review is
  specific to per-task dispatch.
- **`systematic-debugging`** — when a reviewer or implementer finds a bug,
  hand off to this skill rather than ad-hoc fixing.
- **`verification-before-completion`** — runs after the whole-branch review.
- **`finishing-branch`** — the final step when the branch is ready to merge.

## Checklist Before You Start

- [ ] An approved plan with enumerated tasks exists.
- [ ] `.cortex/sdd/` workspace created (`sdd-workspace`).
- [ ] Ledger initialized with plan path, branch, and base SHA.
- [ ] Model tiers chosen per task (implementer/reviewer).
- [ ] Task ordering and dependencies identified.
- [ ] Cost estimate produced and (if heavy) the nonblocking offer made.
