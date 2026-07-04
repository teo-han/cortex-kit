# Anti-Rationalization — Orchestrator Bypass Prevention

## Purpose

A lightweight defense against the most common reason agents skip the
orchestrator or pipeline steps: rationalization. This is not an exhaustive
table — it's a quick-check reference. The orchestrator itself is the primary
gate; this table catches the "I don't need to" moments.

## Rationalization Table

| The agent says... | The real question... | Action |
|---|---|---|
| "This is simple, no need to score it" | Is Risk truly < 30? Verify. | If Risk unknown, score it. |
| "Tests aren't needed, it already works" | Risk > 70 (mandatory) or 31-70 (recommended — needs a stated reason to skip)? | Apply `test-driven-development/SKILL.md`'s tier; never skip silently above 30. |
| "Research isn't needed, I know this codebase" | Is Novelty > 50? | If yes, dispatch research. |
| "We can skip the checkpoint, it's fine" | Which checkpoints are active for my current pipeline? | Check `guidance/checkpoints.md`'s Checkpoint Table (After Research: Standard+, After Design: High Assurance+, Before Breaking Change: all, Before Release: Critical-only) -- not a flat Risk number. Standard Path alone (Composite 25-55, Risk can be as low as 0) already makes After Research mandatory. |
| "Not worth recording in the learning loop" | Is this a recurring pattern? | Check learning-loop.md for similar tasks. |
| "The plan is clear, skip to implementation" | Is this High Assurance or Critical Path? | If yes, plan review is mandatory. |
| "Code review can happen later" | Is Risk > 40? | If yes, review before merge. |
| "I've done this before, no need for subagents" | Is Complexity > 60? | If yes, fresh-context subagents add value. |
| "Minimalizm gereksiz, bu zaten basit" | `rules/code-minimalism.md` merdivenini atladın mı? (YAGNI → codebase → stdlib → native → installed dep → one-liner) | Hayır ise, merdiveni uygula — "basit" kanıt değil, iddia. |
| "Persona gerek yok, generic kod bu" | `guidance/persona-routing.md` sinyal eşleşmesi var mı? | Evet ise, persona dispatch — domain bilgisi generic kodu da iyileştirir. |

## How to Use This Table

Before skipping any orchestrator step or pipeline phase, scan this table. If
your reason for skipping matches a row, answer the "real question" honestly.

If you cannot answer the real question with confidence, **do not skip**. Run
the step.

## Design Note

This table is deliberately short (8 rows). The orchestrator's scoring and
routing system is the primary defense against skipped steps. This table catches
the moments between scoring and execution where an agent might rationalize
skipping a recommended step. It does not need to be exhaustive — it needs to
catch the top rationalizations that lead to process violations.