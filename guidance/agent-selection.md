# Agent Selection — Complexity to Agent Count

## Cross-Domain Signal (F-17, from `guidance/persona-routing.md`)

Complexity is the raw count of files/logic layers. **Cross-domain signal is
orthogonal**: a task spanning two tech domains (e.g. Flutter UI + FastAPI
backend) needs a specialist per domain even if raw Complexity is modest.

- If `persona-routing.md` flagged **≥2 parallel personas** (cross-domain),
  treat as **Complexity ≥ 60 → dispatch ≥2 agents (one per domain)**,
  regardless of the raw Complexity score.
- One persona, or no persona (generic task) → keep the Complexity→agents map
  below as-is.

This wires two existing mechanisms (persona-routing's multi-signal rule and
this file's Complexity bins) rather than inventing new coupling/cross-domain
metrics, per the audit's REUSE-over-NEW principle.

## Rule

The number of agents dispatched is determined by the task's Complexity score.
More complex tasks benefit from parallel investigation; simple tasks waste
tokens on unnecessary agents.

## Selection Table

| Complexity | Agent Count | Pattern |
|---|---|---|
| 0-29 | 1 agent | Single agent does everything |
| 30-59 | 2 agents | Parallel investigation, sequential implementation |
| 60-79 | 3 agents | Parallel investigation + dedicated reviewer |
| 80-100 | Subagent tree | Orchestrator coordinates multiple subagent dispatches |

## Subagent Tree Pattern (Complexity 80-100)

When the task is highly complex, the orchestrator agent coordinates a tree of
subagents:

```
Orchestrator (you)
├── Research Phase: dispatch codebase-locator + codebase-analyzer (parallel)
├── Design Phase: dispatch pattern-finder + integration-scanner (parallel)
├── Implementation Phase: dispatch implementer subagents per task (sequential or parallel)
│   ├── Task 1 implementer
│   ├── Task 2 implementer
│   └── ...
├── Review Phase: dispatch code-reviewer (fresh context)
└── Verify Phase: dispatch verification agent
```

Rules for the subagent tree:
- Each subagent gets a **fresh context** (no inherited conversation history).
- Communication is **file-based** (task briefs, review packages, reports — not pasted text).
- The orchestrator collects each subagent's output and passes it to the next phase.
- Use the `subagent-driven-development` skill for structured subagent coordination.

## Agent Profiles

See the `agents/` directory for available agent profiles:

| Agent | Tools | Best For |
|---|---|---|
| `codebase-locator` | grep, find, ls | Finding where code lives |
| `codebase-analyzer` | + read | Understanding implementation details |
| `pattern-finder` | grep, find, read, ls | Finding similar implementations |
| `integration-scanner` | grep, find, ls | Mapping component connections |
| `precedent-locator` | + bash (git) | Mining git history for lessons |
| `test-case-locator` | grep, find, ls | Cataloging existing test cases |
| `thoughts-locator` | grep, find, ls | Finding historical documents |
| `thoughts-analyzer` | + read | Extracting insights from documents |
| `web-search-researcher` | web_search, web_fetch, + read | External research |
| `code-reviewer` | grep, find, read, ls | Code review with skeptical rigor |

## Model Selection Guidance

When dispatching subagents, choose the model tier based on the task:

| Task Type | Model Tier | Rationale |
|---|---|---|
| Mechanical (typo, rename, format) | Cheap/fast | Low complexity, pattern-following |
| Multi-file implementation | Mid-tier | Needs context across files |
| Architecture/design | Capable | Needs reasoning and tradeoff analysis |
| Code review | Capable | Needs skeptical analysis, not pattern-matching |
| Research/analysis | Mid-tier | Reading and summarizing |

This is guidance, not a hard rule. Use the best model available if unsure.