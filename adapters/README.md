# Adapters — Platform Tool Mapping

Cortex-Kit runs on multiple AI coding platforms. The `cli/` tooling detects 6
platforms, but not all need a full adapter:

## Full adapters (with `tool-mapping.md`)

These platforms have a native tool surface that differs enough to need an
explicit action→tool translation table (the 12 core actions from
`core/SKILLS.md`):

| Platform | Adapter dir | Native surface |
|----------|-------------|----------------|
| Pi | `adapters/pi/` | read/write/edit/bash + sibling extensions for subagents/ask-user/web |
| OpenCode | `adapters/opencode/` | plugin.js + tool-mapping |
| Claude Code | `adapters/claude-code/` | session-start hook + tool-mapping |
| Codex | `adapters/codex/` | session-start-codex hook + tool-mapping |

## AGENTS.md-only integrations (no adapter dir)

These platforms read `AGENTS.md` (project-root markdown) as their integration
surface — they need **no `tool-mapping.md`** because they do not expose a
translatable tool vocabulary. Cortex skills are read directly via the
`invoke skill` action (read `skills/<name>/SKILL.md`).

| Platform | Integration | Why no adapter |
|----------|-------------|----------------|
| VS Code (+ Copilot) | `AGENTS.md` symlink to project root | Copilot reads AGENTS.md; no tool API to map |
| Antigravity | root `plugin.json` (strict schema) + auto-discovered `skills/`/`agents/` | `agy plugin install` stages the whole cortex root; actions map 1:1 |
| Copilot CLI | `AGENTS.md` | same as VS Code |

`bin/setup.mjs` wires these (symlink AGENTS.md, install root plugin.json);
`bin/status.mjs` reports them with an "AGENTS.md ready" / "configured" label.

## Cursor (covered, no setup needed)

Cursor reads `AGENTS.md` from the project root natively as of 2026 (Cursor
docs: "place it in your project root as an alternative to .cursor/rules")
and can additionally load Claude's `.claude-plugin/marketplace.json`
skills/plugins directly as agent-decided rules. cortex-kit already ships
both — Cursor users get full skill/persona/rule coverage with **zero
cortex-specific setup**. `bin/status.mjs` reports detection only, since
there's nothing to configure.

(Historical note: an earlier version wrote a bespoke
`.cursor/rules/cortex.mdc` file via a `configureCursor` step — removed as
unnecessary once Cursor's native AGENTS.md support made it redundant, not
because Cursor itself was unsupported.)

## Adding a new adapter

1. Create `adapters/<platform>/` with `INSTALL.md` + `tool-mapping.md`
   covering all 12 core actions (validated by
   `geliştirici/scripts/test-adapters.sh`).
2. Add `capabilities.yaml` (F-23) listing native flags
   (`native_web_search`, `native_skill_tool`, `native_ask_user`, `subagent`)
   and `min_version`.
3. Add a `configure<Platform>` branch in `bin/setup.mjs` and an entry in
   `bin/status.mjs`.
4. Run `bash geliştirici/scripts/test-adapters.sh` — must report all 12
   core actions mapped.