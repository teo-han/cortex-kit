# OpenCode Tool Mapping

Cortex skills use a platform-agnostic action vocabulary (see `core/SKILLS.md`).
This adapter translates each action into the opencode tool surface so the agent
can execute skills without hardcoding tool names.

## Action Translation

| Cortex Action | OpenCode Tool | Notes |
|---|---|---|
| `read file` | `read` | Full file reads; use offset/limit for large files |
| `create file` | `write` | Writes a new file; fails if the path already exists |
| `edit file` | `apply_patch` | Surgical string replacement; supports `replaceAll` |
| `run shell` | `bash` | Persistent shell session; workdir-aware |
| `search content` | `grep` | Regex over file contents; use `include` to filter |
| `find files` | `glob` | Fast pattern matching (`**/*.ts`) |
| `dispatch subagent` | `task` | Pass `subagent_type` to select the agent profile |
| `track tasks` | `todowrite` | Create/update a structured task list |
| `invoke skill` | `skill` | Native skill tool — loads `SKILL.md` by name |
| `ask user` | *(no native)* | Emit a plain user-facing message instead |
| `web fetch` | `webfetch` | Fetch and convert a URL to markdown/text |
| `web search` | *(no native)* | Dispatch a `web-search-researcher` agent or ask the user |

## Skill Loading

opencode has a **native `skill` tool**, so `invoke skill` maps directly.
Skills are discovered from the project's `skills/` directory tree (opencode
scans for `**/SKILL.md` and exposes each by its frontmatter `name`). To make
cortex skills resolvable, point an opencode `skills` path at the cortex repo's
`skills/` directory (see `INSTALL.md`), or run `cortex init` which symlinks a
project `skills/` entry at the cortex install. Then call the `skill` tool with
the skill `name` (e.g. `research`, `plan`, `implement`, `code-review`).

opencode's `Config` has **no `skills.paths` field mutated by the plugin** —
skill discovery is config-driven, not plugin-hook-driven, so the cortex plugin
does not register a `config` hook.

## Skill Directory Priority

When the same skill name exists in multiple locations, opencode resolves in
this order (project overrides global):

1. **Project skills** — `.opencode/skills/<name>/SKILL.md`
2. **Cortex skills** — the path this adapter registered (a project-level
   `skills.paths` entry pointing at the cortex repo)
3. **Global skills** — `~/.config/opencode/skills/<name>/SKILL.md`
4. **External skills** — `~/.claude/skills/`, `~/.agents/skills/`

Project skills win, so a project can override a cortex skill by placing a
same-named `SKILL.md` in `.opencode/skills/`. Cortex skills take precedence
over global and external defaults.

## Bootstrap

At session start the `experimental.chat.messages.transform` hook prepends a
synthetic text part carrying `skills/using-cortex/SKILL.md` (frontmatter
stripped) and this file to the first user message. A block header
("Cortex Session Bootstrap") deduplicates — the block is injected once and
never re-added on later agent steps (the transform re-runs each step), which
keeps token usage flat across a long conversation.
