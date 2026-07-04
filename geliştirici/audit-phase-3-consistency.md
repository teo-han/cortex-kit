---
title: Phase 3 — Cross-File Consistency + Documentation-vs-Behavior Truth
date: 2026-07-03
input: 9-phase cortex-kit audit; Phase 0/1/2 outputs
---

# Phase 3 — Cross-File Consistency + Documentation-vs-Behavior Truth

## Files opened this phase

- `guidance/task-scoring.md` (full read, 109 lines)
- `guidance/workflow-router.md` (full read, 123 lines)
- `guidance/checkpoints.md` (full read, 97 lines)
- `guidance/review-selection.md` (full read, 65 lines)
- `guidance/agent-selection.md` (full read, 86 lines)
- `guidance/skill-recommendations.md` (full read, 66 lines)
- `guidance/anti-rationalization.md` (full read, 39 lines)
- `guidance/cost-awareness.md` (full read, 69 lines)
- `guidance/learning-loop.md` (full read, 73 lines)
- `guidance/calibration-rules.md` (full read, 81 lines)
- `skills/test-driven-development/SKILL.md` (full read, 249 lines)
- `README.md` (full read, 169 lines)
- `package.json` (full read, 57 lines)
- `scripts/install.sh` (full read, 56 lines)
- `scripts/scaffold-thoughts.sh` (full read, 44 lines)
- `bin/cortex.mjs` (full read, 75 lines)
- `bin/init.mjs` (first 20 lines only, plus `wc -l` for total length — used to
  confirm `cortex-kit init` is a real, substantial script, not a stub)
- `rules/code-minimalism.md` (already read in full in Phase 1; re-cited here,
  not re-opened)
- `guidance/orchestrator.md` (already in session context via `CLAUDE.md`
  import; its Step 2/3/5/6 tables re-checked against this phase's findings,
  not re-read from disk since it was already loaded verbatim)

## (a) Cross-file consistency registry

### Finding 1 — CONFIRMED, high severity — `workflow-router.md`'s Decision Tree contradicts its own Pipeline Table, and mis-routes real cases

`guidance/workflow-router.md` states the Fast→Critical routing rule **twice**
in the same file: once as a compound-condition **Pipeline Table** (lines
27-34), once as a sequential **Decision Tree** (lines 99-123). These are
presented as two views of the same rule, but they disagree.

Pipeline Table (verbatim, lines 29-34):
```
| Fast Path | Composite < 25 AND Risk < 30 | ...
| Standard Path | Composite 25-55 AND Risk < 60 | ...
| High Assurance | Composite 55-75 OR Risk 60-70 | ...
| Critical Path | Composite > 75 OR Risk >= 70 | ...
```
Decision Tree (verbatim, lines 99-123):
```
Is Risk >= 70?     YES → Critical Path
Is Risk >= 60?     YES → High Assurance
Is Composite > 75? YES → Critical Path
Is Composite > 55? YES → High Assurance
Is Composite > 25? YES → Standard Path
→ Fast Path
```
Hand-traced the Tree, step by step, for **Composite = 20, Risk = 45** (a
concrete, realistic score — e.g. task-scoring.md's own Risk 41-60 example is
literally "Bug fix in business logic"):
```
Risk >= 70?  45 >= 70 → False
Risk >= 60?  45 >= 60 → False
Composite > 75?  20 > 75 → False
Composite > 55?  20 > 55 → False
Composite > 25?  20 > 25 → False
→ falls through to Fast Path
```
The Tree assigns **Fast Path**. But the Pipeline Table's own stated Fast Path
condition is `Composite < 25 AND Risk < 30` — and Risk = 45 fails that
condition outright. **The Decision Tree routes a task to a pipeline whose own
definition (in the same file, 70 lines above) that task does not satisfy.**
This is not a documentation nit; Fast Path means "no checkpoints, no review
(Risk < 30), 1 agent" (lines 44-47) — a Risk-45 "bug fix in business logic"
task silently getting zero review and zero checkpoints because of a decision
tree bug is a real process-integrity gap.

Traced a second point to confirm this isn't an isolated single-cell bug but a
systematic gap: **any (Composite <= 25, Risk in [30, 59])** falls through
every branch of the Tree the same way, because the Tree has no branch that
tests "Risk >= 30" — it only tests Risk >= 70 and Risk >= 60, skipping the
30-59 band entirely and relying on the Composite branches to catch it, which
they can't when Composite is also low. This is a non-trivial region of the
scoring space (Risk 30-59 is explicitly `test-driven-development/SKILL.md`'s
own "recommended" TDD tier — real, common work), not an edge case.

Checked whether this was already a known, tracked issue before flagging it as
new: `guidance/learning-loop.md` (73 lines, read in full) and
`guidance/calibration-rules.md` (81 lines, read in full) contain no mention
of this Table/Tree discrepancy, no `F-`/`G-`/`H-` ID for it, and no learning
record about mis-routing. **This is a fresh finding, not a previously-logged
issue.**

(Cross-reference: a related but distinct observation — some score
combinations satisfy *none* of the Pipeline Table's four named conditions at
all, e.g. Composite=20/Risk=45 also fails Standard's `Composite 25-55`
clause — was already noted as an out-of-scope observation in the prior
session's karpathy-fixes work. This finding is stronger: it's not just "the
Table has a gap," it's "the Tree fills that gap with a wrong, unsafe
answer.")

### Finding 2 — CONFIRMED — `rules/code-minimalism.md` states the same 3-tier pipeline mapping two different ways, with different boundaries, in the same file

Already partially surfaced in Phase 1; restated here in full as the
cross-file (here, intra-file) consistency finding it primarily is. Two
sections of `rules/code-minimalism.md`:

**"## Cortex Risk Skoruyla İlişki" (lines 88-96)** — Risk-only framing:
```
- Risk ≤ 30 (Fast Path): ...
- Risk 31-70 (Standard/High Assurance): ...
- Risk > 70 (Critical Path): ...
```
**"## Intensity Floor" (lines 98-122)** — Composite-only framing:
```
| < 25 (Fast Path) | lite |
| 25–75 (Standard / High Assurance) | full |
| > 75 (Critical Path) | ultra |
```
These use **different metrics** (Risk vs. Composite) and **different
boundary numbers** (30 vs 25, 70 vs 75) to name the identical three pipeline
tiers, in the same file, 2 sections apart. Concrete case: Risk=32,
Composite=20 is "Standard/High Assurance" under the first framing (Risk
31-70) but "Fast Path" under the second (Composite < 25). Neither framing
matches the *actual* authoritative Pipeline Table in `workflow-router.md`
either (which requires compound AND/OR conditions across both metrics, not
either one alone).

Also relevant: this session's earlier work (visible in this conversation's
own history) fixed `skills/ponytail/ponytail-help/SKILL.md` to describe the
Composite-based "Intensity Floor" framing specifically — which means that
fix correctly propagated **one** of code-minimalism.md's two internally
conflicting framings outward, but did not (and was not asked to) reconcile
the other framing still sitting in the same source file. The
`ponytail-help` fix is internally correct relative to what it cited; the
underlying two-framings-in-one-file problem in `code-minimalism.md` remains,
unresolved, pre-existing this session's edits.

### Finding 3 — CONFIRMED, minor — `calibration-rules.md`'s "Threshold Reference" table omits half of each compound condition

`guidance/calibration-rules.md:68-81`, the "Threshold Reference (Default
Values)" table:
```
| Fast Path Composite | < 25 | Yes (Trigger 2) |
| Standard Path Composite | 25-55 | No |
| High Assurance Composite | 55-75 | Yes (Trigger 3) |
| Critical Path Composite | > 75 | No |
| Risk override for Critical | >= 70 | No (hard rule) |
| Risk override for High Assurance | >= 60 | No |
```
This table presents Composite bands and Risk overrides as if they were
independent, separately-adjustable knobs. But the real Pipeline Table
requires them jointly (`Composite < 25 AND Risk < 30` for Fast Path,
`Composite 25-55 AND Risk < 60` for Standard) — this reference table never
mentions the `Risk < 30` co-condition for Fast Path or the `Risk < 60`
co-condition for Standard Path at all. A calibration change to "Fast Path
Composite" alone (Trigger 2: lower from 25 to 20) would not, by this table's
own framing, alert whoever applies it that Fast Path also depends on a Risk
ceiling that this table never lists. Not a contradiction so much as an
incomplete restatement — the fourth (or fifth, counting Findings 1-2's two
extra copies) simplified restatement of the same underlying compound rule
found in this audit, none of which is a verbatim reuse of the canonical
Pipeline Table.

**Summary of how many places restate the Fast/Standard/HA/Critical
boundaries, and how each restates them:**

| Source | Fast Path | Standard | High Assurance | Critical | Matches Pipeline Table? |
|---|---|---|---|---|---|
| `workflow-router.md` Pipeline Table (authoritative) | Composite<25 AND Risk<30 | Composite 25-55 AND Risk<60 | Composite 55-75 OR Risk 60-70 | Composite>75 OR Risk>=70 | — (is the source) |
| `workflow-router.md` Decision Tree | (falls through, no explicit Risk<30 check) | Composite>25 (Risk untested below 60) | Risk>=60 OR Composite>55 | Risk>=70 OR Composite>75 | **No — Finding 1** |
| `code-minimalism.md` "Risk İlişkisi" | Risk≤30 | Risk 31-70 (merged w/ HA) | (merged with Standard) | Risk>70 | **No — Finding 2** |
| `code-minimalism.md` "Intensity Floor" | Composite<25 | Composite 25-75 (merged w/ HA) | (merged with Standard) | Composite>75 | **No — Finding 2** |
| `calibration-rules.md` Threshold Reference | Composite<25 (Risk<30 omitted) | Composite 25-55 (Risk<60 omitted) | Composite 55-75 OR Risk>=60 | Composite>75 OR Risk>=70 | **Partial — Finding 3** |
| `guidance/orchestrator.md` Step 2 table (in `CLAUDE.md` import) | Composite<25 AND Risk<30 | Composite 25-55 AND Risk<60 | Composite 55-75 OR Risk 60-70 | Composite>75 OR Risk>=70 | Yes — exact match |

Everything else checked **does** match the authoritative table exactly:
`guidance/orchestrator.md`'s own restated Pipeline Table (Step 2, already in
session context), `guidance/agent-selection.md`'s Complexity→agent-count
table vs. `orchestrator.md`'s Step 3 table (both: 0-29→1, 30-59→2, 60-79→3,
80-100→subagent tree — exact match), `guidance/review-selection.md`'s
Risk→review-type table vs. `orchestrator.md`'s Step 6 table (both: 0-20→No
review, 21-40→Quick, 41-70→Code Review, 71-100→Full Audit — exact match),
and `guidance/checkpoints.md`'s Checkpoint Table vs. `orchestrator.md`'s Step
5 table (Standard+/High Assurance+/All/Critical-only — exact match). TDD
tiers are also now consistent across `skills/test-driven-development/SKILL.md`
(<=30 optional / 31-70 recommended / >70 mandatory),
`guidance/anti-rationalization.md`, `skills/verification-before-completion/SKILL.md`,
and `guidance/skill-recommendations.md`'s "Risk > 70 → test-driven-development"
row — this consistency is a direct result of this session's earlier fixes
(visible in this conversation's history) and was re-verified fresh here, not
assumed.

### Finding 4 — noted, relevant to Phase 5 too — vague escalation trigger survives in `checkpoints.md`

`guidance/checkpoints.md:29-35`, "## Escalation at Checkpoints":
```
- Standard Path + new Risk >= 60 → escalate to High Assurance
- High Assurance + new Risk >= 70 → escalate to Critical Path
- Any pipeline + security concern discovered → escalate to Critical Path
```
The first two lines are precise numeric triggers (and, per Finding 3's
table, these are the ones `workflow-router.md`'s current "## Escalation"
section — edited earlier this session — correctly points to and defers to).
The third line, "Any pipeline + security concern discovered," is exactly the
kind of ambiguous, unscored trigger this session's earlier work removed from
`workflow-router.md`'s own Escalation section ("hidden complexity," "risk
profile changes," "security... concerns emerge" were all deleted from that
file). The same style of vague trigger still lives here, undisturbed,
governing the same escalation concept. Not re-derived in depth here since
Phase 5's brief is specifically ambiguous-quantifier language — flagged here
for cross-reference and left to Phase 5 for full treatment.

### Terminology map (brief, no drift found)

Checked whether the same concept is named differently across files:
"Composite score" / "Risk score" are used identically everywhere checked
(`task-scoring.md`, `workflow-router.md`, `checkpoints.md`,
`review-selection.md`, `agent-selection.md`, `cost-awareness.md`,
`calibration-rules.md`, `code-minimalism.md`) — no synonym drift (no file
calls it "priority score," "severity score," etc.). Pipeline names (Fast
Path, Standard Path, High Assurance, Critical Path) are also stable
everywhere checked. No terminology drift found in this pass.

## (b) Documentation-vs-behavior truth

### Finding 5 — CONFIRMED, high severity — `bin/cortex.mjs`'s own `--help` text recommends a command the repo already knows is broken

`bin/cortex.mjs:25-30` (its literal `--help` output):
```
Examples:
  npx cortex init                # AGENTS.md + thoughts/ scaffold
  npx cortex setup               # Auto-detect and configure all platforms
  npx cortex setup --platform vscode  # Configure only VS Code
  npx cortex status              # What's configured?
```
`package.json:2,22-24` — the real package name and bin command:
```
"name": "@teo-han/cortex-kit",
"bin": { "cortex-kit": "./bin/cortex.mjs" }
```
There is no unscoped `cortex` package published from this repo — the bin
command is `cortex-kit`, and the package name is scoped
`@teo-han/cortex-kit`. `npx cortex ...` would resolve to a **different,
unrelated npm package**, not this tool.

This exact problem is already self-documented, in this repo, by this repo:
`guidance/learning-loop.md:54-56`:
```
- npm names `cortex` (v6.2.3) and `cortex-kit` (v1.1.0) are BOTH taken by
  unrelated packages → `npx cortex` / `npm i -g cortex` in README is
  impossible as written. Distribution must use a free scoped name or a
  GitHub install script.
```
Checked whether the fix implied by that learning-loop record was actually
applied everywhere it needed to be: **`README.md` was fixed** — confirmed by
direct grep, `README.md` contains zero occurrences of `npx` anywhere (it now
uses the `curl | sh` installer and manual git-clone instead, matching the
learning-loop record's own recommendation, "GitHub install script"). **But
`bin/cortex.mjs`'s own `--help` text was never updated** — it still
literally prints `npx cortex init` / `npx cortex setup` / `npx cortex
status`, the exact broken form the learning-loop record names. A user who
runs `cortex-kit --help` (or `node bin/cortex.mjs --help`) today is told to
type a command that this repo's own prior research proved does not resolve
to this tool.

```
$ grep -rn "npx cortex\b" --include="*.md" --include="*.mjs" . --exclude-dir=.git --exclude-dir=thoughts --exclude-dir=knowledge
./guidance/learning-loop.md:55: (the record documenting the problem)
./bin/cortex.mjs:26,27,28,29: (the still-broken --help text)
```
This is a "fix applied in one place, identical problem left unfixed in a
sibling location" defect — directly relevant to Phase 4's capability/recency
lens too, flagged here and cross-referenced there.

### Finding 6 — checked, no bug found — `scripts/install.sh` matches its own documented behavior

Read in full (56 lines). Its header comment and README's citation of it both
describe: clone/update `~/.cortex-kit`, run `cortex-kit setup` to
auto-configure platforms, then symlink `bin/cortex.mjs` to
`~/.local/bin/cortex-kit` if that directory exists and is writable (falling
back to a manual PATH instruction otherwise). The script's actual logic
(lines 24-52) does exactly this — `git clone`/`git fetch`+`reset --hard`,
`node bin/cortex.mjs setup`, then the `ln -sf` symlink step. **Confirmed
accurate; no discrepancy.**

## (c) First-run truth — tracing README's Quick Start literally

Traced both of README's two offered install paths as a brand-new user would
follow them, against the actual scripts.

**Path 1 — `curl -fsSL .../scripts/install.sh | sh`:** Runs
`scripts/install.sh` (read in full, Finding 6) → clones to `~/.cortex-kit` →
runs `cortex-kit setup` → symlinks `cortex-kit` onto PATH. **This path is
internally consistent — a user who takes it ends up with a working
`cortex-kit` command,** which the very next README sections (`Per-session`,
`OpenCode note`) assume exists.

**Path 2 — "Or clone and link manually":**
```
git clone https://github.com/teo-han/cortex-kit.git
cd cortex-kit
bash scripts/scaffold-thoughts.sh --project-dir .
```
`scripts/scaffold-thoughts.sh` was read in full (44 lines) — it does exactly
one thing: creates `thoughts/shared/<category>/` directories and
`.gitkeep`/template scaffolding. It never touches `bin/`, never symlinks or
installs anything onto PATH, and never invokes `cortex.mjs` in any way.

**Finding 7 — CONFIRMED — README's second documented install path never
produces a working `cortex-kit` command, but the very next section assumes
one exists.** Following Path 2 exactly as written, then reaching the
"OpenCode note" section's instruction — "clone → `cortex-kit init` → start
your OpenCode session" — a user would get `command not found: cortex-kit`
(or, at best, need to know unprompted to run `node bin/cortex.mjs init`
directly from inside the cloned repo, which README never states as the
Path-2 equivalent). Confirmed `bin/init.mjs` is a real, substantial script
(178 lines, not a stub) — so the missing piece is purely the
binary-availability step, not a missing feature. This is a genuine
first-run-truth break for anyone who picks the second of README's two
official install options.

## Coverage receipt

- [x] `guidance/task-scoring.md`, `workflow-router.md`, `checkpoints.md`,
      `review-selection.md`, `agent-selection.md`, `skill-recommendations.md`,
      `anti-rationalization.md`, `cost-awareness.md`, `learning-loop.md`,
      `calibration-rules.md` — all 10 read in full
- [x] `skills/test-driven-development/SKILL.md` — read in full
- [x] `README.md`, `package.json`, `scripts/install.sh`,
      `scripts/scaffold-thoughts.sh`, `bin/cortex.mjs` — all read in full
- [~] `bin/init.mjs` — partial read (first 20 lines + line count only,
      enough to confirm it's a real implementation, not its full logic)
- [ ] `bin/setup.mjs`, `bin/status.mjs`, `bin/lib/which.mjs` — not opened
      this phase (setup.mjs's behavior is indirectly evidenced via
      `install.sh`'s successful call-through and Phase 6's planned adapter
      checks; not independently read here)
- [x] `guidance/orchestrator.md`'s Step 2/3/5/6 tables — cross-checked
      against this phase's findings using the copy already loaded in session
      context (via `CLAUDE.md`'s import), not re-read from disk since no
      difference was expected or found

## Not checked

- `bin/setup.mjs` (333 lines) and `bin/status.mjs` were not opened this
  phase. `install.sh`'s successful delegation to `cortex-kit setup` was
  taken on faith for Path 1's trace rather than independently verified
  line-by-line; if Phase 6 (external reality) finds a live-tool discrepancy
  in platform auto-detection, it should open these files directly rather
  than relying on this phase's pass-through assumption.
- Whether **every** guidance file with a numeric threshold was captured in
  the cross-file registry — the registry above focuses on the
  Composite/Risk pipeline-boundary numbers specifically (the highest-traffic
  shared fact) plus the 200-char SKILL.md limit (already fully covered in
  Phases 1-2). Smaller one-off numbers (e.g. `calibration-rules.md`'s
  "3+ pattern repetitions," "5 consecutive Fast Path failures," "50+ records")
  were read but not cross-checked against other files, because a targeted
  grep for these specific numbers elsewhere in the repo turned up no other
  restatement to compare against — they appear to be single-source, not
  duplicated, so there was nothing to reconcile.
- `docs/platform-native.md` was not opened this phase — Phase 1's orphan
  sweep confirmed it is referenced from elsewhere, but its content (a
  reference doc for "does the platform already do this") was not checked
  against actual current platform capabilities in this phase; that
  cross-check belongs more naturally to Phase 6's external-reality lens and
  is deferred there.
