# Codex CLI Tool Mapping

Cortex skills use a platform-agnostic action vocabulary (see `core/SKILLS.md`).
This adapter translates each action into the Codex CLI tool surface. Codex
exposes a small set of primitives — most file operations go through the
`shell` tool.

## Action Translation

| Cortex Action | Codex Tool | Notes |
|---|---|---|
| `read file` | `shell` (`cat`) | `cat <path>` |
| `create file` | `shell` (`cat >`) | heredoc: `cat > path <<'EOF' … EOF` |
| `edit file` | `apply_patch` | Native patch tool for surgical edits |
| `run shell` | `shell` | Direct command execution |
| `search content` | `shell` (`rg`) | `rg <pattern> <path>` |
| `find files` | `shell` (`find`) | `find <path> -name '<glob>'` |
| `dispatch subagent` | `spawn_agent` | Isolated subagent for a sub-task |
| `track tasks` | `update_plan` | Update the running task plan |
| `invoke skill` | read `SKILL.md` (via `shell`/`cat`) | No native skill tool |
| `ask user` | *(no native)* | Emit a message and pause |
| `web fetch` | *(no native)* | Use `shell` with `curl` if network is permitted |
| `web search` | *(no native)* | Dispatch a research subagent or ask the user |

## AGENTS.md Conventions

Codex reads `AGENTS.md` from the project root and follows `@import`
directives. Cortex's `AGENTS.md` imports the orchestrator, the `using-cortex`
skill, and the core docs, delivering the gateway rule and action vocabulary
without extra config.

## Skills Directory

Cortex skills live in `skills/<name>/SKILL.md`. Codex has no native `skill`
tool, so skills are loaded by reading the file with `shell` (`cat
skills/<name>/SKILL.md`). The plugin manifest (`adapters/codex/plugin.json`)
declares `"skills": "./skills/"` for marketplace discovery.

## Multi-Agent Support

`dispatch subagent` maps to `spawn_agent`. Configure multi-agent support in
your Codex config so `spawn_agent` is permitted. Cortex's
`subagent-driven-development` skill fans out slices to fresh-context
subagents and integrates the results.

## Bootstrap

The `session-start-codex` hook (launched via `run-hook.cmd`) reads
`skills/using-cortex/SKILL.md` and this file, wraps them in
`<EXTREMELY_IMPORTANT>` tags, and emits them as
`hookSpecificOutput.additionalContext` at session start.
