# Installing Cortex for Codex CLI

Cortex ships a Codex plugin manifest plus a session-start hook that injects
the bootstrap context.

## 1. Install the plugin

Codex installs plugins from **marketplaces**, not local paths directly. The
cortex repo ships a marketplace manifest at `.agents/plugins/marketplace.json`
(pointing at itself as a local plugin) and a plugin manifest at
`.codex-plugin/plugin.json`. Register the marketplace, then add the plugin:

```bash
codex plugin marketplace add /path/to/cortex
codex plugin add cortex@cortex
```

Or run `cortex setup --platform codex`, which runs both commands for you.

The plugin manifest lives at `.codex-plugin/plugin.json` and declares the
skills path (`./skills/`), agents (`./agents/`), and hooks
(`./adapters/codex/hooks-codex.json`).

## 2. Configure hooks

Create `adapters/codex/hooks-codex.json` (referenced by the manifest) wiring
session start to the launcher:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup",
        "hooks": [
          { "type": "command", "command": "adapters/codex/run-hook.cmd session-start-codex", "statusMessage": "Loading cortex bootstrap" }
        ]
      },
      {
        "matcher": "compact",
        "hooks": [
          { "type": "command", "command": "adapters/codex/run-hook.cmd session-start-codex", "statusMessage": "Reloading cortex bootstrap after compact" }
        ]
      }
    ]
  }
}
```

codex's SessionStart hook schema **does** have a `matcher` field per entry
(each entry in the array fires only for its named event) -- two entries are
needed to fire on both session start (`startup`) and after context
compaction (`compact`); a single matcherless entry does not cover both. Hook
commands receive `PLUGIN_ROOT` and `PLUGIN_DATA` env vars (and
`CLAUDE_PLUGIN_ROOT`/`CLAUDE_PLUGIN_DATA` for compat).

## 3. Verify

Start a Codex session and send any task. The agent should receive the
`<EXTREMELY_IMPORTANT>` bootstrap block and route through the orchestrator
before acting.

## Usage

- **Skills**: read `skills/<name>/SKILL.md` with `shell` (`cat`). See
  `tool-mapping.md`.
- **Agents**: dispatch via `spawn_agent`.
- **Bootstrap**: injected by `session-start-codex` on startup/clear/compact.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Hook not firing | Confirm `hooks-codex.json` path in `plugin.json`; check the matcher string. |
| `bash not found` on Windows | Install Git for Windows; `run-hook.cmd` exits silently if bash is absent. |
| Bootstrap missing after `/compact` | The `compact` matcher is in `hooks-codex.json`; if still missing, restart the session. |
| Skills not found | Use the absolute path to `skills/<name>/SKILL.md`. |
