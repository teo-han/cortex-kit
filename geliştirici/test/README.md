# Test Suite — Cortex-Kit

Cortex-Kit is a framework of skill/persona/orchestrator definitions, not an
executable application — so "testing" means validating structure, reference
integrity, and the functional chain, not running unit tests against code.
This suite automates the checks that would otherwise be manual review.

## How to Run

```bash
# Full validation suite (everything below in one command)
bash geliştirici/scripts/validate.sh

# Quiet mode — only print failures
bash geliştirici/scripts/validate.sh --quiet

# Individual sub-suites
bash geliştirici/scripts/test-adapters.sh       # adapter tool-mapping coverage
bash geliştirici/scripts/test-references.sh     # broken file-reference scan
bash geliştirici/scripts/test-hooks.sh          # hook + script syntax smoke test
```

All scripts exit `0` on success, `1` on any failure. They resolve the repo
root from their own location, so they can be run from any directory.

## What Each Script Tests

### `geliştirici/scripts/validate.sh` — main runner

Combines structural assertions with the three sub-suites. Checks:

- **12.1** — no `.agent/` references remain (Vibe path rewrite complete)
- **12.2** — no `guidance/adapters` references (path consolidated to
  `adapters/<platform>/`)
- **12.4** — all 11 guidance files referenced by `orchestrator.md` exist
- **12.5** — `persona-routing.md` is hooked into `orchestrator.md`
- **12.6** — `code-minimalism.md` rule exists and is referenced by both
  `skills/implement/SKILL.md` and `sdd/implementer-prompt.md`
- **12.7** — `project-context-primer` is referenced by `using-cortex/SKILL.md`
- **Structural** — `core/` has SKILLS/SCHEMA/GLOSSARY; every skill dir has a
  SKILL.md; all 7 personas present; all 4 rules present; all 4 adapters have
  tool-mapping + INSTALL

Then runs `test-adapters.sh`, `test-references.sh`, `test-hooks.sh` in turn.

### `geliştirici/scripts/test-adapters.sh` — adapter coverage

For each of the 4 platform adapters (`pi`, `opencode`, `claude-code`,
`codex`), verifies that `tool-mapping.md` covers all 12 core actions defined
in `core/SKILLS.md` (`read file`, `create file`, `edit file`, `run shell`,
`search content`, `find files`, `dispatch subagent`, `track tasks`,
`invoke skill`, `ask user`, `web fetch`, `web search`). A missing mapping
means a skill using that action breaks on that platform.

### `geliştirici/scripts/test-references.sh` — reference integrity

Scans every `.md` file for references to repo-internal paths
(`skills/.../SKILL.md`, `guidance/...md`, `personas/...md`, `agents/...md`,
`rules/...md`, `docs/...md`, `core/...md`, `adapters/...`, `knowledge/...md`,
`thoughts/templates/...md`) and checks they resolve. Skips:

- **Runtime artifacts** — `thoughts/shared/<timestamped>.md` and similar
  (created during sessions, not shipped with the repo)
- **Example/illustrative refs** — `docs/<example>.md` referenced from
  `agents/` or `skills/` as an illustration rather than a real file
- **Conditional refs** — lines containing "if present", "example", "e.g.",
  "such as"

A broken mandatory reference means a skill points to a file that does not
exist — a user following the skill will hit a dead link.

### `geliştirici/scripts/test-hooks.sh` — hook smoke test

- `node -c` syntax check on every `hooks/*.js`
- `bash -n` syntax check on every `hooks/*.sh` and `scripts/*.sh`
- `pwsh` parse check on `hooks/ponytail-statusline.ps1` (if `pwsh` is
  available; otherwise just confirms the file is present and non-empty)
- JSON validity check on `hooks/claude-codex-hooks.json` and
  `hooks/copilot-hooks.json`

## Functional Walkthroughs

`geliştirici/test/walkthroughs/` contains manual, end-to-end scenarios that simulate a
real task flowing through the orchestrator pipeline. These are not automated
— they are run by a human or an AI agent reading the walkthrough and
verifying each step behaves as the framework specifies.

- `flutter-login.md` — "Add a Flutter login screen" → orchestrator scores →
  persona-routing dispatches `flutter-dev` → implement + code-minimalism →
  TDD (Risk > 70 mandatory) → verification → review.
- `python-ml-model.md` — "Add an ML training script" → Standard/High
  Assurance path → `data-scientist` persona → leakage-aware feature
  engineering → MLflow tracking.
- `legacy-refactor.md` — "Refactor auth module in a legacy codebase" →
  Critical Path → research + `precedent-locator` + SDD two-stage review.

Run a walkthrough by reading the file and simulating the task with an AI
agent, checking at each checkpoint that the framework's behavior matches
what the walkthrough describes.

## CI

`.github/workflows/validate.yml` runs `geliştirici/scripts/validate.sh` on every push
and pull request. The workflow fails if any check fails, so a broken
reference or missing adapter mapping cannot merge.

## Known Limitations

- The reference scanner uses regex heuristics to skip example/conditional
  refs. A real broken ref that happens to look like an example may slip
  through; conversely a creative phrasing may flag a false positive. Review
  the "skipped" count when investigating.
- PowerShell hooks cannot be syntax-checked without `pwsh`; the suite falls
  back to a presence + non-empty check.
