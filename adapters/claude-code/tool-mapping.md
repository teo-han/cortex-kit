# Claude Code Tool Mapping

Cortex skills use a platform-agnostic action vocabulary (see `core/SKILLS.md`).
This adapter translates each action into the Claude Code tool surface.

## Action Translation

| Cortex Action | Claude Code Tool | Notes |
|---|---|---|
| `read file` | `Read` | Supports offset/limit for large files |
| `create file` | `Write` | Writes a new file |
| `edit file` | `Edit` | Exact string replacement; `replaceAll` for all matches |
| `run shell` | `Bash` | Persistent shell; workdir-aware |
| `search content` | `Grep` | Regex search; `include` to filter by extension |
| `find files` | `Glob` | Fast pattern matching (`**/*.ts`) |
| `dispatch subagent` | `Task` | Pass `subagent_type` to select the agent |
| `track tasks` | `TodoWrite` | Structured task list |
| `invoke skill` | `Skill` | Native skill tool — loads `SKILL.md` by name |
| `ask user` | `AskUserQuestion` | Native question tool |
| `web fetch` | `WebFetch` | Fetch and convert a URL |
| `web search` | `WebSearch` | Native web search |

## CLAUDE.md Conventions

Claude Code reads `CLAUDE.md` (and `AGENTS.md`) from the project root and
follows `@import` directives. Cortex's `AGENTS.md` imports the orchestrator,
the `using-cortex` skill, and the core docs — delivering the gateway rule and
action vocabulary automatically.

## Skills Directory

Claude Code has a native `Skill` tool, so `invoke skill` maps directly. The
plugin advertises `skills/` (each `skills/<name>/SKILL.md` is discovered by
its frontmatter `name`). Invoke by name: `Skill("research")`,
`Skill("plan")`, `Skill("implement")`.

## Personal Skills Path

Claude Code also scans personal skill directories:

- `~/.claude/skills/<name>/SKILL.md`
- `~/.agents/skills/<name>/SKILL.md`

Project-level cortex skills (via the plugin) take precedence over personal
skills of the same name. To override a cortex skill globally, place a
same-named `SKILL.md` in `~/.claude/skills/`.

## Bootstrap

The `session-start` hook (launched via `run-hook.cmd`) reads
`skills/using-cortex/SKILL.md` and this file, wraps them in
`<EXTREMELY_IMPORTANT>` tags, and emits them as
`hookSpecificOutput.additionalContext` on startup, clear, and compact.
