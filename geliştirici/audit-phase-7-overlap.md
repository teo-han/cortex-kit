---
title: Phase 7 — Persona / Skill / Agent Scope Overlap
date: 2026-07-03
input: 9-phase cortex-kit audit; Phase 0-6 outputs
---

# Phase 7 — Persona / Skill / Agent Scope Overlap

## Files opened this phase

- `skills/design/SKILL.md` (lines 1-35 read fresh this phase; other sections
  already sampled in Phases 1/4 via grep)
- `skills/brainstorming/SKILL.md` (lines 1-45 read fresh this phase; frontmatter
  already checked in Phase 2)
- `guidance/persona-routing.md` (already read in full in Phase 5; re-cited)
- `guidance/workflow-router.md`'s Critical Path skill list (already read in
  full in Phase 3; re-cited: `research, brainstorming, design, plan,
  subagent-driven-development, code-review, test-driven-development,
  verification-before-completion`)
- `README.md`'s Workflow diagram (already read in full in Phase 3; re-cited:
  `TASARIM → design → [checkpoint: After Design] → architecture-review`,
  `FİKİR → brainstorming`)
- `rules/code-minimalism.md`'s dependency-audit pairing note (already read in
  full in Phase 1; re-cited)
- `guidance/skill-recommendations.md`'s ponytail-debt row (already read in
  full in Phase 3; re-cited)

Given the combinatorial size of a full pairwise matrix (7 personas × 29
skills × 10 agents), this phase prioritized checking pairs with genuinely
similar trigger language or adjacent pipeline position over exhaustively
diffing every possible pair — flagged explicitly in Not checked.

## Finding 1 — CONFIRMED, real overlap — `brainstorming` and `design` have near-identical trigger language, and `design` doesn't gate on brainstorming even where the pipeline requires both

`skills/design/SKILL.md:3` (description): *"When you need to **architect** a
feature or system, use this skill to produce a vertical-slice **design
document**..."*

`skills/brainstorming/SKILL.md:3-6` (description): *"When a new feature or
subsystem needs a **design** before code is written, use this skill to
produce a written **design doc**..."*

Both descriptions center on the same trigger concept ("need a design for a
feature/system") and the same output noun ("design document" / "design
doc"). Checked each skill's own "When to Use" section for a disambiguator:

`design/SKILL.md:10-13`:
```
Use this skill when a task has been routed to the Critical Path (Composite
> 75 or Risk >= 70) and research is complete, OR when the developer
explicitly asks for an architecture design before implementation.
```
The **"OR... explicitly asks for an architecture design"** clause is broad
and pipeline-independent — it fires regardless of Composite/Risk, and
regardless of whether `brainstorming` has run.

`brainstorming/SKILL.md:25-31`:
```
- A new feature or subsystem needs a design before code is written.
- The user asks to "design", "figure out how", or "explore options for" something.
...
Do not use this skill for pure codebase understanding (use `research`) or
for work whose design is already approved (use `plan`).
```
This explicitly disambiguates from `research` and `plan`, but **never
mentions `design`** as the thing it's distinct from — despite `design` being
the one skill whose name and description most overlap with its own.

**Concrete overlap scenario**: a user says "Can you design how we should
build the new payment retry feature?" — a request that satisfies
`design/SKILL.md`'s "explicitly asks for an architecture design" clause
*and* `brainstorming/SKILL.md`'s "user asks to 'design'... something"
clause, verbatim, simultaneously. Nothing in either file's trigger language
tells the orchestrator which one to pick, or that they're meant to run
**sequentially** rather than as alternatives — that sequencing only exists
in `design/SKILL.md:16`'s pipeline diagram (`research → brainstorm → design
→ plan → ...`) and in `README.md`'s workflow diagram, neither of which is
part of either skill's own trigger-matching text.

**Structural consequence, not just wording**: `design/SKILL.md`'s own hard
prerequisite check (line 19: *"If no approved research artifact exists,
STOP. Run the `research` skill first."*) enforces **research** as a gate,
but has **no equivalent STOP for brainstorming** — even though
`guidance/workflow-router.md`'s Critical Path Pipeline explicitly lists
`brainstorming` as one of the pipeline's skills (*"Skills: `research`,
`brainstorming`, `design`, ...`"*) and `README.md`'s own workflow diagram
shows `brainstorming` (FİKİR) strictly before `design` (TASARIM). An agent
that reaches `design` directly via its own "explicitly asks for architecture
design" trigger — which, per Finding above, is indistinguishable from
`brainstorming`'s own trigger — can proceed with a real research artifact in
hand but **no brainstorming step ever having run**, on a Critical Path task
where the pipeline's own skill list says it should have. This is a genuine
process-integrity gap stemming directly from the two skills' overlapping
trigger language, not merely an academic naming coincidence.

## Finding 2 — checked, light overlap, already mitigated by design — `backend-dev` and `data-scientist` persona signals can both match the same file

`guidance/persona-routing.md`'s Signal Table (already read Phase 5):
```
| `*.sql`, `requirements.txt` (Django/FastAPI), ... | Backend (Bora) | ...
| `*.ipynb`, `requirements.txt` (pandas/numpy/sklearn/torch/tensorflow), ... | Data Scientist (Selin) | ...
```
Both rows partially key on the same file, `requirements.txt`, distinguished
only by *which libraries* it lists. A common real-world project shape — an
ML model served behind a FastAPI endpoint — would have a single
`requirements.txt` containing **both** `fastapi` and `scikit-learn`/`torch`,
satisfying both personas' signals on the same file simultaneously. Checked
whether this is actually a problem: `persona-routing.md`'s own rule 1
("Birden fazla sinyal → paralel persona") explicitly handles multi-signal
cases by dispatching personas **in parallel**, not by picking one
incorrectly or producing contradictory guidance — so this is a real,
foreseeable overlap that the routing mechanism already has a designed
answer for. **Downgraded from "bug" to "worth naming"**: unlike Finding 1,
there is no missing-gate consequence here, just a common case worth the
persona-routing.md table acknowledging explicitly (e.g., a note that
FastAPI+ML-serving repos commonly trigger both Backend and Data Scientist
personas together) rather than leaving it to be inferred from the general
rule.

## Finding 3 — checked, no problem — `thoughts-locator`/`thoughts-analyzer` and `codebase-locator`/`codebase-analyzer` are correctly sequential, not competing

Both locator/analyzer pairs follow the same intentional pattern seen
throughout `agents/`: the locator (grep/find/ls only) finds candidates, the
analyzer (+read) extracts depth from what the locator found. `research/SKILL.md`
(read in full this phase) dispatches exactly this way — `codebase-locator`
in Phase 1, `codebase-analyzer` in Phase 2, never both at the same step for
the same purpose. No overlap; this is the designed division of labor per
`core/SCHEMA.md`'s Tool Set Tiers, working as intended.

## Finding 4 — checked, no problem — `ponytail-review` vs `code-review`, and `ponytail-audit`/`ponytail-debt` vs `dependency-audit`

- `ponytail-review` is explicitly scoped to "over-engineering only" and is
  invoked by an explicit slash command or explicit phrase ("review for
  over-engineering") — it does not compete with `code-review`'s general
  trigger ("When you need to review code changes"); a user who wants the
  narrow ponytail lens asks for it by name.
- `ponytail-debt` and `dependency-audit` are **intentionally paired**, not
  overlapping: `rules/code-minimalism.md` (Phase 1, read in full) states
  *"`skills/dependency-audit/SKILL.md` ile birlikte aylık rutine eklenir"*
  ("added to the monthly routine together with dependency-audit"), and
  `guidance/skill-recommendations.md`'s row for `ponytail-debt` literally
  says *"monthly with dependency-audit."* Both skills' outputs are
  complementary (code-minimalism debt vs. dependency debt), and the repo
  documents the pairing explicitly rather than leaving it implicit. This is
  a positive example, not a finding.

## Efficiency observation (lighter depth, per brief)

`research/SKILL.md`'s own design already minimizes redundant work: it
dispatches 3 agents in one parallel round for Phase 1 (`codebase-locator`,
`thoughts-locator`, `integration-scanner`) and 2 more in one parallel round
for Phase 2 (`codebase-analyzer`, `precedent-locator`), explicitly warning
against serial dispatch as a "Common Failure Mode." This is the strongest
efficiency design found in this audit — noted as a positive pattern other
multi-agent skills could be compared against, not as a defect elsewhere.

## Coverage receipt

- [x] `skills/design/SKILL.md`, `skills/brainstorming/SKILL.md` — read fresh
      this phase (design's opening 35 lines; brainstorming's opening 45
      lines)
- [x] `skills/research/SKILL.md` — already read in full in this phase's
      preparatory work (see Phase 7's own investigation), used for Finding 3
      and the efficiency observation
- [x] `guidance/persona-routing.md` — re-analyzed (already read in full,
      Phase 5)
- [x] All 10 `agents/*.md` tool tiers — already fully catalogued in Phase 1
      Finding 3; reused here for Finding 3's locator/analyzer pairing
      argument rather than re-read
- [~] Full pairwise comparison across 7 personas, 29 skills, 10 agents — not
      performed exhaustively; targeted at pairs with adjacent pipeline
      position or genuinely similar trigger wording (identified via this
      audit's cumulative reading across Phases 0-6, not a fresh blind
      pairwise pass)

## Not checked

- **A true exhaustive pairwise matrix** (7×6/2 = 21 persona pairs, 29×28/2 =
  406 skill pairs, 10×9/2 = 45 agent pairs, plus cross-category
  combinations) was not performed — this would require reading every file's
  full body in detail and cross-referencing each against every other, which
  was judged disproportionate given the strength of the 2 real, concrete
  findings this targeted pass already surfaced (Finding 1 especially).
  Personas beyond `backend-dev` (already flagged as under-read in Phase 5)
  remain the least-covered category if a deeper overlap pass is wanted
  later.
- **`personas/designer.md` vs `personas/frontend-dev.md`** overlap (both
  touch UI/CSS territory) was not individually checked — `persona-routing.md`'s
  own "Never route for" column already explicitly separates them (Designer:
  never DB/migrations/infra/build; Frontend: never DB/migrations/infra/ML),
  which is a stronger existing safeguard than the backend/data-scientist
  case in Finding 2, so it was judged lower priority to re-verify by hand.
- **Skill-vs-persona cross-category overlap** beyond the one instance
  checked (agents vs. research skill) — e.g., whether `personas/backend-dev.md`'s
  own "Test-First Implementation" section duplicates
  `skills/test-driven-development/SKILL.md`'s guidance in a way that could
  drift out of sync — was not checked. This is a plausible candidate for a
  future pass given personas embed code examples that skills also govern
  generically.
