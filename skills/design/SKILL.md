---
name: design
description: "When you need to architect a feature or system, use this skill to produce a vertical-slice design document with implementation-ready code."
---

# Design Skill

## When to Use

Use this skill when a task has been routed to the **Critical Path** (Composite
> 75 or Risk >= 70) and research (and brainstorming -- see the gate below) is
complete, OR when the developer explicitly asks for an architecture design on
a task NOT routed to Critical Path. The `design` skill sits between
`research`/`brainstorming` and `plan` in the Critical Path pipeline:

```
research → brainstorm → design → plan → SDD → review → TDD → verify
```

If no approved research artifact exists, STOP. Run the `research` skill first.
Designing on assumptions instead of investigated facts is a process violation.

If the task is Critical Path and no `brainstorming` output exists yet, STOP.
Run `brainstorming` first. `guidance/workflow-router.md`'s Critical Path
Pipeline lists `brainstorming` as a mandatory skill; `design`'s own trigger
wording ("design a feature or system") is close enough to `brainstorming`'s
that a request can reach here directly without brainstorming's Socratic
assumption-challenging ever running. This gate closes that gap the same way
the research gate above closes the missing-research gap.

## Purpose

Turn an approved research artifact into a **vertical-slice design document**:
one artifact that captures the architectural decisions AND the
implementation-ready code for each slice. The output is consumed by the `plan`
skill, which sequences the slices into parallelizable phases.

The design document is the contract. `plan` must not invent code that isn't in
the design; `implement` must not invent behavior that isn't in the plan. That
chain is what makes the pipeline auditable.

## What This Skill Is NOT

- NOT a code-writing session. Code in the design is a specification, not the
  final edit — `implement` applies it. You are not "done" when code is written;
  you are done when the document is approved.
- NOT a place to defer decisions. "TBD during implementation" is a design
  failure. If you can't decide it now, it's a blocking question for Step 3.
- NOT a free-form architecture essay. Use `design-template.md`'s sections.
  Off-template content has nowhere to live downstream.

## Inputs

1. **Research artifact** — `read file` on the approved document in
   `thoughts/shared/research/`. The design's `upstream` field MUST point at it.
2. **Task brief** — the original task and its orchestrator scores
   (Complexity, Risk, Scope, Novelty, Reversibility, Composite).
3. **Checkpoint record** — the After Research checkpoint decision authorizing
   the move to design.

If the research artifact is missing, in `draft` status, or lacks `Code
References` and `Historical Context`, do not proceed. Return to `research`.

**Pre-conditions (shared): see `guidance/workflow-prerequisites.md`.** The
list above IS the skill-specific gate; the shared file covers the primer +
orchestrator-routing assumptions.

## Step 1 — Dispatch Parallel Investigation

Before forming any architecture, gather ground truth from four angles at once.
`dispatch subagent` for each of the following **in parallel** (fresh context
each). Pass each subagent the research artifact path and the task brief; do
not paste the conversation history.

| Subagent | Question It Answers | Output You Need |
|---|---|---|
| `pattern-finder` | Is there an existing implementation of this shape I should mirror? | Pattern + `file:line` exemplars |
| `codebase-analyzer` | How do the modules I'll touch actually work today? | Mechanism notes with `file:line` |
| `integration-scanner` | What is wired to what, and what breaks if I change it? | A dependency/wiring map |
| `precedent-locator` | What did past commits do here, and what broke? | Commit list + lessons |

Why parallel: the investigations are independent, and the complexity that
triggers Critical Path justifies the token cost (see `agent-selection.md` —
Complexity 80-100 uses a subagent tree). Collect all four reports before
moving on; do not let an early report bias the framing of the others.

Record each subagent's findings with attribution. You will cite them in the
design's `Historical Context` and `Code References`.

## Step 2 — Identify Architectural Ambiguities (6 Dimensions)

Every design has decisions under-specified by the research. Surface them
explicitly across six dimensions before proposing answers. For each, state the
**ambiguity** (the question) and the **options** (the realistic choices). Do
not pick yet — picking happens at the Step 3 checkpoint.

1. **Data model** — What entities, fields, types, and invariants are involved?
   Are there migrations, persistence format changes, or schema compatibility
   concerns? What must stay backward compatible?
2. **API surface** — What signatures, contracts, error cases, and ordering
   guarantees are exposed? What changes for existing callers? New surface or
   modification of an existing one?
3. **Integration wiring** — How does the new code connect to existing modules,
   services, config, and tests? Which seams does it use, which must it create?
   (Use the `integration-scanner` map here.)
4. **Scope** — What is explicitly IN scope and OUT of scope? Which slices are
   required for the feature to be useful, and which are deferrable? Scope creep
   here guarantees plan failure later.
5. **Verification** — How will each slice be proven correct? Which automated
   checks exist (tests, types, linters, build) and what needs manual
   verification? Name the specific test files or new tests required.
6. **Performance** — Latency, throughput, memory, or cost budgets? What are
   the N+1 risks, hot paths, and data-volume assumptions? Is there a measured
   baseline to compare against?

Any ambiguity that cannot be resolved from the research artifact and the four
subagent reports is a **blocking question** for the developer.

## Step 3 — Resolve Ambiguities (Checkpoint)

This is the **After Design** micro-gate, run BEFORE writing the design
document. Follow the checkpoint protocol from `checkpoints.md`:

1. **State**: "Checkpoint: After Design — ambiguity resolution."
2. **Present**: the six-dimension ambiguity list, each with options and your
   recommended choice + rationale.
3. **Ask**: which option to take for each blocking question. Group trivial
   ones; highlight any that change the risk score.
4. **Wait**: the developer decides per question — accept your recommendation,
   choose another option, or send you back for more research.

Rules:
- If a resolution raises Risk to >= 70 or reveals a security concern, flag it
  for the Before Breaking Change checkpoint (we're already in Critical Path,
  so no further escalation is possible).
- If a resolution invalidates the research artifact (e.g., the data-model
  assumption was wrong), STOP and return to `research`. Do not design on a
  broken premise.
- Do not proceed to Step 4 with unresolved blocking questions. "I'll figure it
  out during implementation" is a design failure.

Record the accepted resolutions as numbered **Architecture Decisions**
(AD-1, AD-2, ...). These IDs are referenced by slices, the file map, and the
plan.

## Step 3.5 — Rejected Alternatives (High Assurance+ only — F-27)

**Fast/Standard Path skip this entire sub-step.** Audit C-DESIGN-ALT found
the skill already has "options" for *ambiguity resolution* (which interpretation
of a requirement), but not for *solution alternatives* (different architectural
approaches to the same resolved requirement). Making it always-on violates the
repo's risk-proportional ethos — overhead on trivial designs.

For **High Assurance** and **Critical Path** only: list ≥1 rejected alternative
approach with a one-line tradeoff explaining why the chosen design beats it.

```
## Rejected Alternatives
- <alt approach A> — <one-line why the chosen design wins: cheaper / safer /
  more reversible / less hidden coupling>
```

This is the architecture-level tradeoff analysis, distinct from the
brainstorming-level assumption table (which lives in the design doc via
`Doğrulanmamış Varsayımlar`). One is "why this shape over the alternatives";
the other is "which unproven preconditions this shape rests on."

## Step 4 — Decompose into Vertical Slices

A **vertical slice** is a self-contained unit of functionality that, on its
own, compiles, is wired, and is verifiable. It is NOT a layer (all types, then
all impl, then all wiring) and NOT a horizontal feature slab. Per the glossary:
a slice contains **types + implementation + wiring**.

Decomposition rules:
- Order slices so each builds on the last and leaves the system in a working
  state. After slice N, the system should still build and existing tests pass.
- Prefer **fewer, richer slices** over many thin ones. A slice that only adds
  a type with no behavior or wiring is not vertical — fold it into the slice
  that uses it.
- Each slice must map to a user-observable or test-observable outcome. If you
  cannot state what observable thing changes, the slice is wrong.
- The first slice should be the smallest end-to-end path through the new code.
  The last slice should complete the feature's contract.
- Every slice must be independently reviewable by a `code-reviewer` subagent.

Aim for 2-6 slices. More likely means horizontal slicing; one likely means no
decomposition at all. Justify the count.

## Step 5 — Specify Each Slice

For every slice, write three concrete sections. "Concrete" means a reader can
implement it without asking another question.

### Types
Interfaces, DTOs, error types, and type aliases the slice introduces or
changes. Real signatures in the project's language — not prose. Include
imports where they clarify which existing types are reused.

### Implementation
The actual code that fulfills the slice. **Implementation-ready**: real
function bodies, real error handling, real names. It may be refined during
`plan`/`implement`, but it must not contain `TODO`, `// implement`, `...`, or
placeholder bodies. A placeholder in the design propagates into the plan and
becomes an implementation-time surprise.

### Wiring
Exactly how this slice connects to the rest of the system: which file exports
it, which existing module imports it, which config key it reads, which test
file covers it, and which previous slice it depends on. If the slice touches a
boundary (DB, external API, CLI), name the boundary and the contract.

### Worked Example (Slice shape, not real code)

```
### Slice 2: Token expiry returns 401
Types:
  class SessionExpiredError extends Error { code = "SESSION_EXPIRED" as const }
Implementation:
  // src/auth/session.ts — add inside readSession()
  if (token.exp < Date.now()/1000) throw new SessionExpiredError()
Wiring:
  - Exports SessionExpiredError from src/auth/index.ts
  - src/api/users.controller.ts:120 wraps readSession() in try/catch → 401
  - Depends on Slice 1 (token.exp populated)
  - Test: tests/auth/expiry.test.ts (new) — "expired token → 401"
```

## Step 6 — Micro-Checkpoint Per Slice

After specifying each slice, run a lightweight checkpoint with the developer
(before the next slice or the document):

- State: "Micro-checkpoint: Slice N — [name]"
- Present: the slice's types, implementation summary, and wiring.
- Ask: "Does this slice's shape match your intent? Any missing behavior?"
- Wait: accept, adjust, or rework the slice.

This catches slice-level misunderstandings before they cascade into the plan.
For low-controversy slices you may batch 2-3 into one checkpoint, but the
first slice and any slice touching a breaking-change boundary get their own.

## Step 7 — Write the Design Document

`create file` at `thoughts/shared/designs/[slug].md` using
`design-template.md` (in this skill's directory) as the structure. Fill every
section:

- **Frontmatter**: `type: design`, `date`, `status: draft`, `upstream:` path
  to the research artifact (see `core/SCHEMA.md`).
- **Overview**: one-paragraph architecture + the research headline it rests on.
- **Architecture Decisions**: the AD-N list from Step 3, each with rationale
  and consequence.
- **Vertical Slices**: the Step 5 specifications, one `### Slice N` block each.
- **File Map**: every file the design touches — path, action (create/edit/
  delete), purpose — cross-referenced to the slice that owns it.
- **Risk Mitigation**: every risk carried from research or introduced by an AD,
  with mitigation and the verification that proves the mitigation works.
- **Open Questions**: only questions that genuinely survive design. Everything
  else was resolved at Step 3. An empty list is fine and expected.

Do not leave any template placeholder unfilled. An unfilled section is a design
failure — the downstream `plan` skill has no way to ask you about it.

### File-Map Consistency Check

Before saving, verify the document is internally consistent:
- Every file in the File Map belongs to at least one slice's Wiring.
- Every file named in any slice's Wiring/Implementation appears in the File Map.
- No two slices claim to create the same file (edit conflicts are fine;
  duplicate creates are not).
- Every Architecture Decision is referenced by at least one slice or risk.

If any check fails, fix the document before saving. An inconsistent design
breaks the `plan` skill's extraction step.

## Step 8 — The Hard Gate

> **HARD GATE: No implementation before design approval.**

Implementation (`implement` skill) and subagent dispatch for implementation
(`subagent-driven-development` skill) MUST NOT start until:

1. The design document is written and saved.
2. The After Design checkpoint has passed with explicit developer approval
   (status moves from `draft` → `approved`).
3. The File-Map Consistency Check (Step 7) passes.

If the developer asks to "just start coding" before approval, refuse and
explain the gate. If you are tempted to skip the gate because "the design is
obvious", check `anti-rationalization.md` — the real question is whether Risk
is truly low enough to de-escalate, and de-escalation is not your call
mid-skill.

## Definition of Done

The design is done when ALL hold:
- Document saved to `thoughts/shared/designs/[slug].md` with complete sections.
- All six ambiguity dimensions resolved and recorded as AD-N.
- 2-6 vertical slices specified (types + implementation + wiring, no
  placeholders).
- File Map passes the consistency check.
- After Design checkpoint passed; `status: approved`.
- Research artifact marked `archived` (superseded).

## Step 9 — Hand Off

Once approved:
- Update the research artifact's status to `archived` (it has been superseded).
- Recommend the next skill: `plan` (to sequence slices into phases). For
  Critical Path, `plan` is the inherent next step; for very large designs,
  recommend `subagent-driven-development` after planning.
- Surface the estimated cost of planning (`cost-awareness.md`) — nonblocking.

## Output Location

All design documents live in `thoughts/shared/designs/`. One file per feature.
Filename `[slug].md` matches the upstream research slug where possible so the
`upstream`/`downstream` chain is greppable.

## Anti-Rationalization Checks (Design-Specific)

| You say... | The real question... |
|---|---|
| "The slices are obvious, I'll skip decomposition" | Are you hiding horizontal slicing as one big slice? |
| "I'll decide the data model during implementation" | Is dimension 1 actually resolved, or deferred? |
| "No need for the integration-scanner, I know the wiring" | Did you verify with a subagent, or assume? |
| "This slice doesn't need its own checkpoint" | Does it touch a breaking-change boundary? |
| "The design is clear, let's start coding" | Has the After Design checkpoint actually passed? |

## Reference

- Template: `design-template.md` (same directory as this skill).
- Schema: `core/SCHEMA.md` (artifact frontmatter).
- Pipeline context: `guidance/orchestrator.md`, `guidance/checkpoints.md`.
- Agents: `guidance/agent-selection.md`.
