# Cortex Schema — YAML Frontmatter Definitions

## Skill Frontmatter

Every `SKILL.md` file starts with YAML frontmatter:

```yaml
---
name: skill-name
description: When [trigger condition], use this skill to [what it does].
argument-hint: "[optional: what argument the skill takes]"
allowed-tools: [optional: comma-separated tool restrictions]
disable-model-invocation: [optional: true/false]
cost-tier: [optional: low|medium|high]
license: [optional: SPDX identifier, e.g. MIT -- only present when a skill is vendored from an external project that ships its own license notice]
---
```

### Field Rules

| Field | Required | Description |
|---|---|---|
| `name` | Yes | Lowercase, hyphenated. Must match the directory name. |
| `description` | Yes | Third-person. See "Description Field Rules" below for the full trigger-wording rule (not restated here to avoid the two copies drifting apart again). |
| `argument-hint` | No | Hint text for the argument the skill accepts. |
| `allowed-tools` | No | Comma-separated list of allowed tools. If omitted, all tools allowed. |
| `disable-model-invocation` | No | If true, the skill can only be invoked explicitly, not auto-detected. |
| `cost-tier` | No | Static token-cost hint (`low`/`medium`/`high`) consumed by `guidance/cost-awareness.md`. Do NOT add a `confidence-level` field — a skill's confidence is task-dependent, not static, and `verification-before-completion` already computes it dynamically per task. |
| `license` | No | SPDX identifier. Only present on vendored skills that ship their own license notice (e.g. `ponytail`) — do not add to cortex-native skills. |

### Description Field Rules

The description field is the most important field — it determines when the
skill is triggered. Rules:

1. **MUST describe the trigger**, not the process. "When designing a new
   feature" not "This skill helps you design features."
2. **Start with "When", "Before", or "After"** to signal it's a condition.
   "Before" is valid for skills triggered by an upcoming action; "After" is
   valid for skills triggered by something that already happened (e.g.
   "After any significant code change…").
3. **Exemption for vendored skills.** A skill carrying the `license:` field
   (see Field Rules above — only vendored skills have one) is sourced from
   an external project and keeps its upstream description as-is, even if it
   doesn't follow rules 1-2. Do not hand-rewrite a vendored skill's
   description to comply — the next sync from upstream would just
   re-introduce the "violation," and hand-editing vendored content is how
   it silently drifts from its source. This exemption does not apply to any
   skill without a `license:` field.
4. **Be specific enough to trigger** on the right tasks but not so specific
   that it misses valid cases.
5. **Keep under 200 characters** for token efficiency.

## Agent Frontmatter

Every agent `.md` file starts with YAML frontmatter:

```yaml
---
name: agent-name
tools: comma, separated, tool, list
isolated: true/false
---
```

### Field Rules

| Field | Required | Description |
|---|---|---|
| `name` | Yes | Lowercase, hyphenated. Must match the filename. |
| `tools` | Yes | Comma-separated list of tools this agent can use. Determines capability tier. |
| `isolated` | Yes | If true, the agent has no access to session context (fresh context only). If false, the agent can see the full conversation. |

### Tool Set Tiers

| Tools | Tier | Example Agents |
|---|---|---|
| `grep, find, ls` | Locator | codebase-locator, integration-scanner, test-case-locator, thoughts-locator |
| `+ read` | Analyzer | codebase-analyzer, pattern-finder, thoughts-analyzer, code-reviewer |
| `+ bash` | Git-capable | precedent-locator |
| `+ web_search, web_fetch` | Web-capable | web-search-researcher |

## Artifact Frontmatter

Thoughts artifacts use frontmatter for metadata:

```yaml
---
type: research|design|plan|review|handoff|question|solution|audit|incident
date: YYYY-MM-DD
status: draft|review|approved|archived
upstream: [optional: path to upstream artifact]
---
```