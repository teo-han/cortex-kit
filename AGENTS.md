# Cortex-Kit — Session Bootstrap

This file is read automatically at session start. It bootstraps the gateway
rule, loads project context, and routes every task through the orchestrator.

## Mandatory First Step

1. Read `skills/using-cortex/SKILL.md` — this is the gateway rule. No task
   is processed without passing through it.
2. Inside `using-cortex`, run `skills/project-context-primer/SKILL.md` as
   Step 1 — load the project README, `knowledge/INDEX.md`, and recent
   documents under `thoughts/shared/`. Orchestrator scoring is incomplete
   without this context.
3. Apply the 7 steps of `guidance/orchestrator.md`: score → select workflow →
   determine agent count → recommend skills & personas → set checkpoints →
   set review level → record in learning loop.

## Persona Routing

For every implementation task, consult `guidance/persona-routing.md` —
dispatch the appropriate expert from `personas/` based on file extension
or framework signature. Personas run AFTER `agents/codebase-locator` and
`agents/codebase-analyzer` map the current state — never before.

## Minimalism Filter

Before every code-writing step, apply `rules/code-minimalism.md` — no
exceptions. After Cortex answers "how much process", this rule answers
"how much code". The ladder: YAGNI → exists in codebase → stdlib → native
platform feature → installed dependency → one-liner → minimum code.

## Critical Rules (summary — details in rules/)

- Destructive commands (`DROP`, `DELETE`, `TRUNCATE`, `rm -rf`,
  `git push --force` to main): require confirmation.
- Debug logs (`console.log`, `print`, `debugger`) removed before commit.
- Hardcoded secrets forbidden — `.env` + `.env.example` required.
- Risk ≥ 70 → automatic Critical Path, unskippable
  (`guidance/workflow-router.md`).
- No completion claim without evidence
  (`skills/verification-before-completion`).

## Workflow

```
YENİ OTURUM
  └─ using-cortex (gateway) → project-context-primer → orchestrator

FİKİR      → brainstorming (Cortex skeleton + Vibe assumption table)
TASARIM    → design → [checkpoint: After Design]
PLAN       → plan → plan-review-prompt → architecture-review (High Assurance+)
GELİŞTİRME → implement veya subagent-driven-development
             (her adımda: persona-routing + code-minimalism)
TEST       → test-driven-development (risk-orantılı)
DEBUG      → systematic-debugging (gerekirse)
DOĞRULA    → verification-before-completion
REVIEW     → code-review (Cortex mimari + Vibe checklist komutları)
COMMIT     → github skill (Conventional Commits)
KAPAT      → finishing-branch
OTURUM SONU → handoffs (CREATE mode) + knowledge-base-update
```

## Directory Reference

- `core/`, `guidance/` — Cortex orchestrator core
- `rules/` — mandatory rules (hygiene, quality, safety, minimalism)
- `personas/` — domain experts (design, frontend, backend, devops,
  flutter, react-native, data-science)
- `agents/` — isolated, tool-restricted subagents (locator, analyzer,
  reviewer)
- `skills/` — process skill definitions
- `thoughts/` — persistent artifact chain (research→design→plan→review→
  handoff)
- `knowledge/` — atomic knowledge base (decision/convention/bug/gotcha)
- `docs/platform-native.md` — "does the platform already do this" reference
- `adapters/` — platform adapters (pi, opencode, claude-code, codex)

## Critical Behavior

- When uncertain, ask — use the `prompt-enhancer` skill.
- Do not silently expand scope.
- "It works" ≠ "done" — no completion claim without evidence.
- Do not skip checkpoints when the risk score is high.

## Imported Core Files

The following files are imported as foundational context at session start:

@./guidance/orchestrator.md
@./skills/using-cortex/SKILL.md
@./core/SKILLS.md
@./core/GLOSSARY.md
