# Installing Cortex for Claude Code

Cortex ships as a Claude Code plugin: a `.claude-plugin/plugin.json` manifest
at the cortex repo root, a `hooks/hooks.json` SessionStart hook that injects
the bootstrap, and the `skills/` tree.

## 1. Add the plugin

Claude Code plugins auto-load from `~/.claude/skills/<name>/` (each with a
`.claude-plugin/plugin.json` at the plugin root) OR load per-session via
`--plugin-dir <path>`. There is **no** `claude plugin add <path>` subcommand —
`claude plugin install` takes a `plugin@marketplace` selector.

**Persistent (recommended) — via `cortex setup`:**

```bash
cortex setup --platform claude-code
```

This symlinks `~/.claude/skills/cortex` → the cortex repo (which ships
`.claude-plugin/plugin.json` + `hooks/hooks.json`), so Claude Code loads cortex
on every session as `cortex@skills-dir`.

**Per-session, manual:**

```bash
claude --plugin-dir /path/to/cortex
```

The manifest lives at `.claude-plugin/plugin.json`; the SessionStart hook at
`hooks/hooks.json`. Claude Code sets the `CLAUDE_PLUGIN_ROOT` env var to the
plugin directory, which the hook scripts use to locate skill files.

## 2. Reload

Run `/reload-plugins` in a running session, or restart Claude Code, so the
plugin and its SessionStart hook register.

## 3. Verify

- `/plugins` lists cortex; `/skills` shows cortex skills as `cortex:<name>`.
- Start a session and send any task. The agent should receive the
  `<EXTREMELY_IMPORTANT>` bootstrap block (injected by
  `adapters/claude-code/session-start` via the SessionStart hook) and route
  through the orchestrator before acting.

## Usage

- **Skills**: use the native `Skill` tool with the skill `name`
  (`research`, `plan`, `implement`, `code-review`, …). See `tool-mapping.md`.
- **Agents**: dispatch via `Task` with a `subagent_type`.
- **Bootstrap**: injected by `session-start` on `startup|clear|compact`.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Hook not firing | Confirm `.claude-plugin/plugin.json`'s inlined `hooks.SessionStart` entry matches `hooks/hooks.json` (the canonical source content); run `/reload-plugins`. |
| `bash not found` on Windows | Install Git for Windows; `run-hook.cmd` exits silently if bash is absent. |
| Skills not listed | Ensure each `SKILL.md` has a `description` in frontmatter (Claude Code filters skills without one). |
| Bootstrap missing after `/compact` | The `compact` matcher re-fires the hook; if not, restart the session. |
| `CLAUDE_PLUGIN_ROOT` unset | Run via the plugin system (`~/.claude/skills/cortex/` or `--plugin-dir`), not a manual hook call; the var is set by the plugin loader. |
