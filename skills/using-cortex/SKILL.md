---
name: using-cortex
description: When starting any session or receiving any task, load this bootstrap skill first to route work through the orchestrator and apply the correct process and implementation skills.
---

<subagent-stop>
This skill is the session bootstrap and gateway controller. Subagents MUST NOT
load this skill — it is reserved for the orchestrator/context layer only. If you
are operating inside a dispatched subagent, stop reading now and follow the
dispatching skill's instructions directly.
</subagent-stop>

# using-cortex

The bootstrap skill for the cortex framework. Loaded automatically at session
start to establish the gateway rule, skill access conventions, and the priority
order that governs every subsequent decision.

## Gateway Rule

Every task — without exception — enters through the orchestrator before any
response is produced.

1. On receiving a user message, do not answer or act immediately.
2. **Load project context first** — run the `project-context-primer` skill
   (Step 1) to load the project README, `knowledge/INDEX.md`, and recent
   documents under `thoughts/shared/`. Orchestrator scoring is incomplete
   without this context.
3. Consult `guidance/orchestrator.md` to classify the task and select the
   appropriate skill chain (and, via `guidance/persona-routing.md`, any
   domain personas to dispatch).
4. Only after the orchestrator has selected a skill (or explicitly delegated)
   may work begin.

Bypassing the gateway produces unstructured, skill-less responses and is a
framework violation. Even a one-line question is classified first.

## Accessing Skills

Skills are accessed through the host platform's adapter tool-mapping. Each
platform exposes cortex skills via a different tool surface:

- Platforms with a `skill` tool: call it with the skill `name` from the
  frontmatter.
- Platforms with a `read`-only interface: read the skill file at
  `skills/<name>/SKILL.md` directly.
- Platforms with custom adapters: follow the adapter's documented mapping in
  `adapters/<platform>/tool-mapping.md`.

Never hardcode a tool name. Resolve the access method per-platform at session
start and reuse it for the session. If a platform exposes no skill access at
all, fall back to reading `skills/<name>/SKILL.md` directly.

## Skill Priority

When multiple skills could apply, order them as:

1. **Process skills** — research, brainstorming, plan, execute, verify. These
   shape *how* work is done and gate the transitions between phases.
2. **Implementation skills** — language/domain skills, refactors, patterns.
   These shape *what* is produced within a phase.

Process first, implementation second. A process skill may dispatch an
implementation skill; an implementation skill never overrides an active
process or jumps a gate.

## Instruction Priority

When instructions conflict, resolve by source:

1. **User** — the current, explicit request. Highest authority.
2. **cortex** — this skill, the orchestrator, and the active process skills.
3. **default** — host model defaults and generic behavior.

User overrides cortex; cortex overrides default. When a user instruction is
ambiguous, ask rather than assume a lower-priority default. Never silently
substitute a cortex convention for an explicit user instruction.

## Skill-Check Workflow

```
user message
     │
     ▼
[orchestrator: classify task]
     │
     ├─ needs discovery? ──► research skill
     │
     ├─ needs design? ─────► brainstorming skill
     │
     ├─ needs planning? ───► plan skill
     │
     ├─ ready to build? ───► implement skill
     │
     └─ needs verification?► verification-before-completion skill
     │
     ▼
[apply implementation skills as dispatched]
     │
     ▼
[respond to user]
```

The orchestrator may chain skills (e.g. research → brainstorming → plan →
execute → verify). Each transition passes through a developer checkpoint; no
skill auto-advances to the next without confirmation.

## Entry Point

All routing decisions flow from `guidance/orchestrator.md`. If you are unsure
where to start, read that file first — it defines task classification, skill
selection, and the gates between phases. This skill tells you *that* you must
route; the orchestrator tells you *how*.
