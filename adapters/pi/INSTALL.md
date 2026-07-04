# Installing Cortex for Pi Agent

Cortex ships a Pi extension (`adapters/pi/extension.ts`) that wires session
lifecycle hooks for bootstrap injection, hierarchical guidance, and git
context.

## Prerequisites

- **Node.js** 18+ (TypeScript extension runtime)
- **Pi Agent** (`@mariozechner/pi-coding-agent`)
- A configured model provider

## 1. Install cortex

From the Pi Agent session:

```bash
pi install /path/to/cortex
```

Or add cortex to your project `package.json` under `pi.extensions` and
`pi.skills` (cortex's own `package.json` already declares both).

## 2. Install sibling plugins

Cortex skills need tool surfaces that Pi's core does not provide. Install the
recommended siblings:

```bash
pi install npm:@tintinweb/pi-subagents
pi install npm:@juicesharp/rpiv-ask-user-question
pi install npm:@juicesharp/rpiv-todo
pi install npm:@juicesharp/rpiv-web-tools
```

## 3. Start a session

Cortex auto-loads on `session_start`. The first hidden message contains the
`using-cortex` skill plus the Pi tool mapping; the agent routes every task
through the orchestrator before acting.

## Usage

- **Skills**: read `skills/<name>/SKILL.md` with the `read` tool, or invoke
  via Pi's skill surface. See `tool-mapping.md`.
- **Agents**: cortex agent profiles in `agents/` are dispatched via the
  `Agent` tool (requires `@tintinweb/pi-subagents`).
- **Guidance**: on every `read`/`edit`/`write`, the extension resolves
  hierarchical context `AGENTS.md > CLAUDE.md > .cortex/guidance/<sub>/architecture.md`.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Extension not loaded | Confirm `pi.extensions` points at `./adapters/pi/extension.ts`; restart Pi. |
| `Agent` tool missing | Install `@tintinweb/pi-subagents`; raise concurrency under `/agents`. |
| `web_search` / `web_fetch` errors | Set Brave API key via `/web-search-config` or `BRAVE_SEARCH_API_KEY`. |
| `ask_user_question` missing | Install `@juicesharp/rpiv-ask-user-question`. |
| Bootstrap missing after `/compact` | Expected: `session_compact` re-injects. If not, restart the session. |
