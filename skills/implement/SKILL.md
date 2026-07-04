---
name: implement
description: "When executing an approved implementation plan, use this skill to implement phases sequentially with verification."
---

# Implement Skill

## When to Use

Use this skill when an `approved` plan exists at `thoughts/shared/plans/` and
the task is being executed directly (High Assurance) or the developer chose
`implement` over `subagent-driven-development` (Critical Path). Position:

```
... plan → implement → review → TDD → verify
```

If no approved plan exists, STOP. Return to `plan`. Implementing without a plan
breaks the audit chain — every edit must trace to a phase.

## Inputs

1. **Plan artifact** — `read file` on `thoughts/shared/plans/[slug].md`,
   status `approved`. If status is not `approved`, STOP.
2. **Design artifact** — follow the plan's `upstream` for context on ADs and
   risks. Read only what the plan doesn't already surface.
3. **Orchestrator scores** — to set verification rigor (TDD mandatory if
   Risk > 70; see `skill-recommendations.md`).

## Step 1 — Build the Todo List

`track tasks` to create a todo list from the plan's phases. One task per phase,
ordered as the plan specifies. Each task's content is the phase's file set and
success criteria, so verification is always in view.

## Step 2 — Implement Each Phase Sequentially

**Minimalism filter (her kod yazma adımından önce, istisnasız):** Her phase'in
kod bloklarını uygulamadan önce `rules/code-minimalism.md` merdivenini çalıştır
— YAGNI → codebase'de var mı → stdlib → native platform feature → yüklü
bağımlılık → tek satır → minimum kod. Cortex "ne kadar süreç" gerektiğini
belirledi, minimalism "ne kadar kod" gerektiğini belirler. Phase'in kod
bloğu zaten minimal ise merdiven hızlıca geçer; değilse phase'i sorgula
(planı aşma, plana geri dön).

For each phase, in order:

1. Mark the task in-progress.
2. Apply the phase's code blocks exactly as written: `edit file` for changes,
   `create file` for new files. Do not invent behavior beyond the plan. Do not
   refactor neighboring code "while you're here" — that's scope creep.
3. Run the phase's **automated** success criteria (`run shell`). Fix until
   green. Do not mark the phase done on red.
4. Run the **manual** criteria; state what you checked and the result.
5. If both pass, update the plan's phase checkbox to `[x]` and mark the task
   done. Move to the next phase.

Phases marked parallelizable may be implemented in sequence by you (the safe
default) or handed to `subagent-driven-development` for parallel dispatch.

## Step 3 — Handle Plan/Reality Mismatch

When the plan's code doesn't match reality (a file moved, a signature differs,
a test framework changed), STOP before improvising. Present the mismatch and
offer resolution options:

1. **Adjust the plan** — update the affected phase(s) to match reality, then
   continue. (Preferred for small, local mismatches.)
2. **Return to design** — the mismatch reveals a wrong assumption; the design
   needs an AD update. (Required for mismatches that change behavior or
   contracts.)
3. **Ask the developer** — the mismatch is a genuine ambiguity neither the
   plan nor the design anticipated.

Never silently "fix" the plan to match what you find. The mismatch is a
signal; resolving it without recording it hides a design gap.

## Step 4 — When to Stop

Stop and surface the situation immediately if any of these occur:

- **Blocker** — a phase cannot be completed (missing dependency, environment
  failure, broken upstream phase). Do not skip ahead.
- **Unclear instructions** — the plan's code block is ambiguous or
  contradictory and you cannot resolve it with the design. This is a NO
  PLACEHOLDERS violation upstream; return to `plan`/`design`.
- **Failing verification** — automated criteria fail and the fix is not in the
  plan. Do not mark the phase done. Present the failure and the diff.

Stopping is correct behavior, not failure. A stopped implementer with a clear
mismatch report is more valuable than a green checkbox built on a guess.

## Step 5 — Hand Off

After the last phase is verified, the `implement` skill's job is done. Recommend
the inherent next steps in the pipeline — `code-review` (Standard+) and
`test-driven-development` (High Assurance+), then
`verification-before-completion`. Update the plan's `status` to `archived`
once verification fully passes.
