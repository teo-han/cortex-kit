# Learning Loop — Task Outcome Records

This file accumulates records of completed tasks. Over time, patterns emerge
that calibrate the orchestrator's thresholds. The `calibration-rules.md`
document defines how to extract and apply these patterns.

## How to Add a Record

After a task completes (successfully or not), append a record in this format:

```
## [date] — [task name]

Task     : [task name]
Workflow : [pipeline used]
Scores   : C=[x] R=[x] S=[x] N=[x] Rev=[x] → Composite=[x]
Worked   : [yes/no]
Issue    : [if any: what went wrong]
Fix      : [if issue: what was done to fix]
Pattern  : [for future: what should change in similar tasks]
```

## Extracted Patterns

(After 50+ records, run pattern extraction per `calibration-rules.md`.
Summarize recurring patterns here.)

<!-- Records are appended below this line. Do not edit existing records. -->

## [2026-06-27] — cortex platform-compatibility audit (research)

Task     : investigate why opencode crashes + design single-command install across all CLIs/IDEs
Workflow : research (Standard Path, audit-fed)
Scores   : C=55 R=25 S=60 N=20 Rev=5 → Composite=38.5
Worked   : yes (research complete; fix pending)
Issue    : adapter layer was written against ASSUMED host APIs, not real ones
Fix      : (planned) rewrite each adapter against the real SDK/CLI; fix setup.mjs; fix README/install
Pattern  : **Never trust a plugin API from memory.** Always read the host's
           SDK `.d.ts`/`--help` and conform the adapter to it. Add an API-
           conformance test (export shape, async/Promise return, hook signature)
           — file-existence tests do not catch API drift. The pi adapter is the
           reference: it imports the real `@mariozechner/pi-coding-agent` API.

### Precedents surfaced (single-commit repo; no git history lessons)

- opencode SDK `@opencode-ai/plugin` v1.17.11 — `PluginModule = { id?, server:
  Plugin (async → Promise<Hooks>), tui? }`. Config field is `plugin` (singular),
  entries `string | [string, PluginOptions]`. NOT `plugins` plural / `{source}`.
- codex CLI — `codex plugin add <PLUGIN@MARKETPLACE>` (marketplace only, not
  path); local install needs `codex plugin marketplace add` first.
- claude CLI — `claude plugin install <plugin@marketplace>` (no `add` subcommand);
  local path via `--plugin-dir <path>` flag or `~/.claude/plugins/` dir.
- pi CLI — `pi install <source>` works and is supported (reference adapter).
- npm names `cortex` (v6.2.3) and `cortex-kit` (v1.1.0) are BOTH taken by
  unrelated packages → `npx cortex` / `npm i -g cortex` in README is impossible
  as written. Distribution must use a free scoped name or a GitHub install
  script.

## Record Template

Copy this template for each new record:

```
## [YYYY-MM-DD] — [task name]

Task     : [task name]
Workflow : [pipeline used]
Scores   : C=[x] R=[x] S=[x] N=[x] Rev=[x] → Composite=[x]
Worked   : [yes/no]
Issue    : [if any: what went wrong]
Fix      : [if issue: what was done to fix]
Pattern  : [for future: what should change in similar tasks]
```