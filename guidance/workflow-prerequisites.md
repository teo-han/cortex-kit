# Workflow Prerequisites — Shared Pre-Conditions (F-35)

The pre-phase skills in the pipeline (`research`, `brainstorming`, `design`,
`plan`, `architecture-review`) each repeat a chunk of identical setup logic:
which artifact must exist upstream, which orchestrator score gates entry,
which project context must be loaded first. Extracted here so the rule has
**one** source, with a 1-line inline pointer in each skill (full DRY-out
hurts skill self-containment when loaded standalone — so each keeps a
one-liner summary, the detail lives here).

## The Shared Pre-Conditions

Every pre-phase workflow skill assumes these three hold on entry:

1. **Project context loaded.** `project-context-primer` has run — README,
   `knowledge/INDEX.md`, and recent `thoughts/shared/` artifacts are in
   context. The orchestrator's scores are unreliable without this; a skill
   that starts scoring blind re-derives what the primer already surfaced.
2. **Orchestrator has routed you HERE.** You are not in this skill because of
   a guess — the orchestrator's Step 4 recommended you (and, via
   `persona-routing.md`, may have attached a domain persona). Re-read the
   routing trace line (`Pipeline: ... | Override: ... | Reason: ...`) before
   proceeding; if the scores don't match the skill's stated "When to Use"
   gate, STOP and surface the mismatch.
3. **Upstream artifact exists and is approved**, where applicable:
   - `research` → entry needs no upstream artifact (it is the entry).
   - `brainstorming` → needs a research artifact OR a raw idea (Phase 1
     discover handles missing context).
   - `design` → needs an approved research artifact at
     `thoughts/shared/research/<slug>.md`. STOP and run research if absent.
   - `plan` → needs an `approved` design (Critical Path) or research
     `Recommendations` (High Assurance). If neither, STOP.
   - `architecture-review` → runs *after* `plan` self-review, needs the
     plan at `thoughts/shared/plans/<slug>.md`. STOP if absent.

## Why a Shared File

Audit C-WORKFLOW-PREREQS confirmed the preconditions are restated across
skills. A full extraction (move all setup prose here, skills just point)
would break each skill's standalone-load property — a skill read in
isolation should still make sense. The compromise: the **detailed rule**
lives here; each skill keeps a 1-line pointer + its skill-specific "When to
Use" gate (which is genuinely different per skill — that part stays).

## Inline Pointer (each skill adds this near its "When to Use")

> Pre-conditions (shared): see `guidance/workflow-prerequisites.md`. In short:
> primer has loaded context, orchestrator routed you here, and the upstream
> artifact your skill requires is present and approved.