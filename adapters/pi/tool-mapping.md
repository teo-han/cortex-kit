# Pi Tool Mapping

Cortex skills use a platform-agnostic action vocabulary (see `core/SKILLS.md`).
This adapter translates each action into the Pi Agent tool surface. Several
actions depend on **sibling plugins** — install them via `pi install` (see
`INSTALL.md`).

## Action Translation

| Cortex Action | Pi Tool | Requires |
|---|---|---|
| `read file` | `read` | built-in |
| `create file` | `write` | built-in |
| `edit file` | `edit` | built-in |
| `run shell` | `bash` | built-in |
| `search content` | `grep` | built-in (when active) |
| `find files` | `ls` / `find` (via `bash`) | built-in |
| `dispatch subagent` | `Agent` | `@tintinweb/pi-subagents` |
| `track tasks` | `todo` | `@juicesharp/rpiv-todo` (or markdown checklists) |
| `invoke skill` | read `skills/<name>/SKILL.md` | built-in `read` |
| `ask user` | `ask_user_question` | `@juicesharp/rpiv-ask-user-question` |
| `web fetch` | `web_fetch` | `@juicesharp/rpiv-web-tools` |
| `web search` | `web_search` | `@juicesharp/rpiv-web-tools` |

## Sibling Plugin Notes

Pi's core exposes only file and shell tools. The richer surfaces that cortex
skills need live in sibling extensions:

- **`@tintinweb/pi-subagents`** — provides the `Agent` tool for
  `dispatch subagent`. Without it, skills fall back to serial work in the
  main context. Default concurrency is 4; raise it under
  `/agents → Settings → Max concurrency` for wide fan-outs.
- **`@juicesharp/rpiv-ask-user-question`** — provides `ask_user_question` for
  `ask user`. Without it, the agent emits a plain message and waits.
- **`@juicesharp/rpiv-todo`** — provides the `todo` tool for `track tasks`.
  Fallback: maintain a markdown checklist under `thoughts/`.
- **`@juicesharp/rpiv-web-tools`** — provides `web_fetch` / `web_search`. Needs
  a Brave Search API key (`/web-search-config` or `BRAVE_SEARCH_API_KEY`).

## Skill Loading

Pi discovers skills via `"skills": ["./skills"]` in `package.json` and injects
the `SKILL.md` body as system context on invocation. Cortex skills are invoked
by reading `skills/<name>/SKILL.md` with the `read` tool. The
`resources_discover` hook also advertises the `skills/` and `agents/`
directories to Pi's resource loader.

## Bootstrap

The `session_start` (and `session_compact`) hook injects
`skills/using-cortex/SKILL.md` plus this file as a hidden context message
(`cortex-bootstrap` custom type). The `agent_end` hook clears injection state
so the next session starts clean.
