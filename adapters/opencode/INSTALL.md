# Installing Cortex for OpenCode

Cortex ships a thin opencode plugin that injects the session bootstrap, plus a
skill-discovery wiring step that exposes all cortex skills to opencode's native
`skill` tool.

## 1. Add the plugin

opencode's config field is `plugin` (singular), and entries are npm specs or
`file://` URLs to a plugin JS file. Add cortex to `~/.config/opencode/opencode.json`
(global) or `./opencode.json` (project):

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["file:///path/to/cortex/adapters/opencode/plugin.js"]
}
```

Or run `cortex setup --platform opencode`, which writes this config for you.

> A bare directory path (`"plugin": ["/path/to/cortex"]`) is **not** accepted —
> opencode silently ignores it. Use the `file://` URL to the plugin JS file.

## 2. Wire skill discovery

opencode discovers skills from the project's `.opencode/skills/<name>/SKILL.md`
directory tree (opencode's `Config` has no `skills` field — there is no plugin
`config` hook that can register them). Run `cortex init` in your project; it
symlinks each cortex skill under `.opencode/skills/` so all 16 cortex skills
appear in opencode's `skill` tool:

```bash
cd my-project
cortex init        # creates AGENTS.md, thoughts/, AND .opencode/skills/ wiring
```

## 3. Restart opencode

opencode loads config and scans skills at startup. Quit and restart opencode
for the plugin and skills to register.

## 4. Verify

- Run `/skills` (or ask the agent to list available skills). Cortex skills
  (`using-cortex`, `research`, `plan`, `implement`, `code-review`, …) should
  appear alongside opencode's built-in skills.
- Send any task. The first user message carries the
  `# Cortex Session Bootstrap` block (injected via the plugin's
  `experimental.chat.messages.transform` hook) and the agent routes through the
  orchestrator before acting.

## Usage

- **Skills**: opencode's native `skill` tool loads cortex skills by name, e.g.
  `skill research`. No `config` hook is involved — skills are discovered from
  `.opencode/skills/` (wired by `cortex init`).
- **Tool mapping**: see `tool-mapping.md` for how cortex actions translate to
  opencode tools.
- **Agents**: cortex agent profiles live in `agents/`. Register them via the
  `agent` block in `opencode.json`, or drop matching `.md` files in
  `.opencode/agents/`.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Plugin not loading | Confirm the `plugin` entry is a `file://` URL to `adapters/opencode/plugin.js`; restart opencode. A bare directory path is ignored. |
| Cortex skills missing from `/skills` | Run `cortex init` in the project (wires `.opencode/skills/`); restart opencode. The plugin cannot register skills via a config hook. |
| `skill` tool not found | opencode filters skills without a `description`. Every cortex skill has one; if you copied a skill, ensure its frontmatter is intact. |
| Bootstrap injected every turn | The `# Cortex Session Bootstrap` block header dedup-guards this. If it recurs, another plugin is rewriting message content — check other `experimental.chat.messages.transform` consumers. |
| Windows install | Use a forward-slash `file://` URL (`file:///C:/Repos/cortex/adapters/opencode/plugin.js`). Avoid backslashes. |
| Config won't start | opencode hard-fails on invalid config. Add `"$schema": "https://opencode.ai/config.json"` and fix the reported fields. Recover with `OPENCODE_DISABLE_PROJECT_CONFIG=1`. |
