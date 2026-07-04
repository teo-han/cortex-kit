---
title: Phase 6 — External Reality Check
date: 2026-07-03
input: 9-phase cortex-kit audit; Phase 0-5 outputs
---

# Phase 6 — External Reality Check

## Files opened this phase

- `adapters/claude-code/INSTALL.md` (full read, 63 lines)
- `.claude-plugin/marketplace.json` (full read, 14 lines)
- `plugin.json` (repo root, full read, 5 lines)
- `hooks/hooks.json` (full read, 16 lines)
- `adapters/codex/INSTALL.md` (full read, 69 lines)
- `.agents/plugins/marketplace.json` (full read)
- `.codex-plugin/plugin.json` (full read)
- `adapters/codex/hooks-codex.json` (full read, 17 lines)
- `adapters/opencode/plugin.js` (partial read, first 40 lines — header comment
  and imports)
- Live CLI outputs (all read-only): `claude --version`, `claude plugin --help`,
  `claude --help` (grepped for plugin/marketplace flags), `claude plugin
  marketplace --help`, `claude plugin init --help`, `codex --version`, `codex
  plugin --help`, `opencode --version`, `pi --version`, `npm view
  @opencode-ai/plugin versions`
- **Ground-truth comparison files** (real, currently-installed Claude Code
  plugins on this machine, not part of cortex-kit):
  `/home/teohan/.claude/plugins/cache/caveman/caveman/25d22f864ad6/.claude-plugin/plugin.json`
  and `.../marketplace.json`;
  `/home/teohan/.claude/plugins/cache/karpathy-skills/andrej-karpathy-skills/1.0.0/.claude-plugin/plugin.json`
  and `.../marketplace.json` — all 4 read in full

## Live CLI access confirmed

All four platform CLIs named in the brief are installed and were queried
read-only:
```
$ claude --version    → 2.1.199 (Claude Code)
$ codex --version     → codex-cli 0.142.4
$ opencode --version  → 1.17.11
$ pi --version         → 0.80.3
```

## Attempted live load test — blocked by the permission system, not by choice

Per the brief's instruction to "actually attempt to load/list the plugin"
when live access exists, I ran:
```
$ claude plugin marketplace add .
```
This was **denied by the Claude Code auto-mode permission classifier**, with
the stated reason: it would register cortex-kit as a persistent marketplace
in the user's real, global Claude Code config (`~/.claude/`), a standing
configuration change outside this repo and beyond what "load/list" was
asked to authorize. This is a correct, appropriate block — not something to
work around. As a result, the plugin-loading finding below rests on **direct
static comparison against 2 real, already-installed plugins' actual files**
rather than a live load attempt against cortex-kit itself. This is weaker
evidence than an actual load/error message would have been, and is flagged
as such.

## Finding 1 — CONFIRMED via direct comparison, high severity — cortex-kit's Claude Code plugin manifest does not match the real, installed-plugin file structure

`adapters/claude-code/INSTALL.md` states, twice:
```
Line 3:  "a `.claude-plugin/plugin.json` manifest at the cortex repo root"
Line 30: "The manifest lives at `.claude-plugin/plugin.json`"
```
Checked directly:
```
$ test -f .claude-plugin/plugin.json && echo EXISTS || echo MISSING
MISSING
$ ls -la .claude-plugin/
marketplace.json   (only file)
```
**This file does not exist anywhere in the repo.** `.claude-plugin/` contains
only `marketplace.json`. There is a `plugin.json` at the repo **root**
(outside `.claude-plugin/`), but it's a bare 2-field stub:
```json
{ "name": "cortex-kit", "description": "Cortex-Kit — hybrid AI development framework..." }
```
— no `skills`, `agents`, or `hooks` fields, so it cannot be the manifest
INSTALL.md describes even if the path were right.

Compared directly against 2 real, currently-installed Claude Code plugins on
this machine (read in full):

`caveman`'s real `.claude-plugin/plugin.json` (882 bytes) — has `name`,
`description`, `author`, and a **`hooks` object embedded directly inline**
(`SessionStart`/`UserPromptSubmit` arrays with `{type, command, timeout,
statusMessage}` entries).

`andrej-karpathy-skills`'s real `.claude-plugin/plugin.json` (390 bytes) —
has `name`, `description`, `version`, `author`, `license`, `keywords`, and a
`skills` array (`["./skills/karpathy-guidelines"]`).

Both real examples' `.claude-plugin/marketplace.json` list their plugin
entry with a `"source": "./"` field (pointing to where the plugin's own
`.claude-plugin/plugin.json` lives) and **no** inline `skills`/`agents`/`hooks`
fields in the marketplace entry itself — those live in the separate,
per-plugin `plugin.json`.

cortex-kit's actual `.claude-plugin/marketplace.json`:
```json
{
  "name": "cortex-kit-local",
  "plugins": [{
    "name": "cortex", "strict": false, "description": "...", "version": "0.1.0",
    "skills": ["./skills/*/SKILL.md"], "agents": ["./agents/*.md"],
    "hooks": "./hooks/hooks.json"
  }]
}
```
This inlines `skills`/`agents`/`hooks` directly into the **marketplace**
entry (where the 2 real examples have none of these — only `source`), and
has no `source` field at all. Per both real examples, this data belongs in a
separate `.claude-plugin/plugin.json` that cortex-kit does not have.

**Corroborating evidence this is a real gap, not just a stylistic choice**:
cortex-kit's **own Codex adapter does this correctly** —
`.agents/plugins/marketplace.json` (Codex's marketplace file) has a
`"manifest": "./.codex-plugin/plugin.json"` field pointing to a real,
populated `.codex-plugin/plugin.json` (confirmed present, with `skills`,
`hooks` fields). The Claude Code adapter is the one that skipped this
split. This is a repo-internal inconsistency between two of cortex-kit's own
four adapters, one of which (codex) matches the correct pattern.

**Confidence and residual uncertainty**: this finding is based on direct file
structure comparison, not a live plugin-load attempt (blocked, see above). It
is possible Claude Code's real plugin loader tolerates a missing
`.claude-plugin/plugin.json` by falling back to reading `skills`/`agents`/
`hooks` out of the marketplace entry instead — I did not find documentation
confirming or denying this fallback exists, and could not test it live. What
is certain, without any residual doubt, is that **INSTALL.md's literal claim
that a `.claude-plugin/plugin.json` file exists at the cortex repo root is
false** — regardless of whether the plugin still loads via some undocumented
fallback path.

## Finding 2 — CONFIRMED, functional bug — Codex's `hooks-codex.json` matcher contradicts its own INSTALL.md in two ways

`adapters/codex/INSTALL.md:43`: *"codex's SessionStart hook schema has no
`matchers` field (unlike Claude Code); the hook fires on session start."*

Read the real, shipped `adapters/codex/hooks-codex.json` in full:
```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup",
        "hooks": [ { "type": "command", "command": "...", "statusMessage": "..." } ]
      }
    ]
  }
}
```
**This directly contradicts line 43** — there is a `matcher` field, and its
value is the string `"startup"`, not absent.

Second, independently-confirmed contradiction: `INSTALL.md`'s own
troubleshooting table (lines 65, 67):
```
| Hook not firing | Confirm `hooks-codex.json` path in `plugin.json`; check the matcher string. |
| Bootstrap missing after `/compact` | The `compact` matcher is in `hooks-codex.json`; if still missing, restart the session. |
```
This claims a `"compact"` matcher exists in `hooks-codex.json`. The real
file (quoted above, read in full — all 17 lines shown) has exactly **one**
`SessionStart` entry, with `matcher: "startup"` — there is no second entry
for `compact`, and no matcher value of `"compact"` anywhere in the file.

**Net effect, stated with appropriate confidence**: if Codex's hook-matcher
semantics work the way Claude Code's own hook matchers are commonly
documented to work elsewhere in this repo (an explicit matcher string
restricts the hook to firing only on that named event), then a matcher
value of `"startup"` means this hook does **not** fire on `/compact`, and
the documented "Bootstrap missing after `/compact`" recovery path
(pointing the user at a `compact` matcher that isn't there) cannot work as
written. This is stated as a functional concern, not a fully independently
reproduced live failure — I did not have a live Codex session available to
literally trigger `/compact` and observe whether the bootstrap re-injects;
the evidence is the direct textual contradiction between the doc's claim
and the real shipped file, which is solid on its own regardless of the
runtime behavior theory layered on top.

## Checked and confirmed accurate

- **`claude plugin` subcommands** — live `claude plugin --help` output lists:
  `details, disable, enable, eval, help, init|new, install|i, list,
  marketplace, prune|autoremove` — **no `add` subcommand**, confirming
  `adapters/claude-code/INSTALL.md:11`'s claim ("There is **no** `claude
  plugin add <path>` subcommand — `claude plugin install` takes a
  `plugin@marketplace` selector") is accurate.
- **`--plugin-dir <path>` flag** — confirmed present in live `claude --help`
  output ("Load a plugin from a directory or .zip"), matching
  `INSTALL.md:27`'s documented per-session install command.
- **`codex plugin` subcommands** — live `codex plugin --help` output lists:
  `add, list, marketplace, remove, help` — confirming
  `adapters/codex/INSTALL.md:14-15`'s two-step `codex plugin marketplace add`
  + `codex plugin add cortex@cortex` sequence uses real, existing
  subcommands.
- **`.codex-plugin/plugin.json`** exists and is populated correctly
  (`skills`, `hooks` fields present) — unlike the Claude Code case, Codex's
  manifest split is done correctly end-to-end.
- **The inner hook-entry JSON shape** (`{type: "command", command, timeout,
  statusMessage}`) used by both `hooks/hooks.json` (Claude Code) and
  `adapters/codex/hooks-codex.json` matches the real shape seen in
  `caveman`'s live-installed `plugin.json` hooks exactly — the low-level hook
  entry schema itself is correct in both adapters; only the file-placement
  (Finding 1) and matcher-value (Finding 2) issues are wrong.
- **`guidance/learning-loop.md`'s previously-recorded platform facts** — its
  2026-06-27 precedent notes (`opencode` plugin shape, `codex plugin add`
  syntax, `claude plugin install` syntax, `pi install` support) were all
  re-checked against this phase's live CLI output and **none contradict**
  what I found live — the earlier research holds up.

## Checked, minor/unconfirmed note

`adapters/opencode/plugin.js`'s header comment (lines 3-4) says it was
"verified against `@opencode-ai/plugin` v1.17.11." Live-checked:
```
$ opencode --version
1.17.11
$ npm view @opencode-ai/plugin versions --json
[..., "1.17.10", "1.17.11", "1.17.12", "1.17.13"]
```
The installed `opencode` CLI on this machine is exactly v1.17.11 (matches the
comment), but the published npm package has since moved to 1.17.13 — 2 patch
versions ahead. **Not confirmed broken** — patch versions typically don't
change a plugin API's shape, and I did not diff 1.17.11 vs 1.17.13's actual
type definitions (would require installing/inspecting the newer package,
judged disproportionate for a patch-version gap). Flagged as a low-confidence,
low-severity "worth re-verifying eventually" note, not a defect.

## Coverage receipt

- [x] `adapters/claude-code/INSTALL.md`, `.claude-plugin/marketplace.json`,
      root `plugin.json`, `hooks/hooks.json` — all read in full
- [x] `adapters/codex/INSTALL.md`, `.agents/plugins/marketplace.json`,
      `.codex-plugin/plugin.json`, `adapters/codex/hooks-codex.json` — all
      read in full
- [x] `adapters/opencode/plugin.js` — partial read (header + imports only)
- [x] Live CLI checked for all 4 platforms named in the brief: `claude`,
      `codex`, `opencode`, `pi` — all 4 installed and queried
- [x] Real, live-installed plugin files used as ground truth (2 independent
      examples: caveman, karpathy-skills) — 4 files read in full across both
- [ ] `adapters/pi/tool-mapping.md` / `extension.ts` — not independently
      re-verified against a live `pi` plugin-load test this phase (was
      already read in full in Phase 1 for a different purpose — the
      backtick-matching check — not re-examined here against pi's real
      plugin API)
- [ ] `adapters/opencode/plugin.js` beyond its first 40 lines — not read in
      full this phase

## Not checked

- **Live plugin load/error output for cortex-kit specifically** — blocked by
  the permission system (registering a marketplace is a persistent config
  change outside the scope of "load/list"). Finding 1 rests on static file
  comparison, not an actual load attempt against this repo; flagged with
  explicit residual uncertainty in the finding itself.
- **A live Codex session's actual `/compact` behavior** — not available in
  this environment; Finding 2's "hook doesn't re-fire on compact" conclusion
  is inferred from the matcher-value contradiction, not observed directly.
- **`adapters/pi/extension.ts` against a live `pi` plugin load** — `pi
  --version` was checked, but no live pi session or plugin-install command
  was run against this repo's pi adapter.
- **`@opencode-ai/plugin` v1.17.13's actual type definitions** vs the
  v1.17.11 the repo cites — not diffed; flagged as unconfirmed, not treated
  as a finding.
- **`docs/platform-native.md`** — flagged as deferred to this phase back in
  Phase 3's "Not checked," but not picked up here either; still open for a
  future pass.
