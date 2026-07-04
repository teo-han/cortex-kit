---
title: Phase 4 — Capability Preservation + Recency Coverage
date: 2026-07-03
input: 9-phase cortex-kit audit; Phase 0-3 outputs
---

# Phase 4 — Capability Preservation + Recency Coverage

## Files opened this phase

- Recency established via `find core guidance rules personas agents skills docs CLAUDE.md AGENTS.md README.md -type f -name "*.md" -printf '%T@ %p\n' | sort -rn` (mtime-based, no content read by this command itself)
- `guidance/workflow-router.md` (already read in full in Phase 3; re-cited for
  its Escalation section specifically)
- `guidance/checkpoints.md` (already read in full in Phase 3; re-cited)
- `skills/architecture-review/SKILL.md` (grepped for 5 specific terms:
  over-engineering, circular dependencies, failure modes, security gaps,
  scalability — to check body vs. old description)
- `skills/prompt-enhancer/SKILL.md` (full read, 213 lines — to check whether
  the trimmed description's content survives in the body)
- `skills/dependency-audit/SKILL.md` (grepped for "prioritized")
- `agents/code-reviewer.md` (grepped for "Do Not Trust the Report" heading +
  3 lines of context — confirming Fix 10's pointer target is intact)
- Repo-wide grep across `core/ guidance/ rules/ personas/ agents/ skills/`
  for `TODO|FIXME|DEPRECATED|no longer used|removed for now` — a sweep for
  visible markers of an incomplete or abandoned prior simplification
- Repo-wide grep for `data-integrity|data integrity` across
  `guidance/ core/ rules/ skills/` — 0 hits, confirming a phrase's complete
  disappearance (see Finding 1)

## Establishing recency (no git available — mtime fallback, as flagged in Phase 0)

Per Phase 0's finding that this is not a git repository, recency uses
filesystem mtimes instead of `git log`. Top of the mtime-sorted list (most
recent first):

```
skills/subagent-driven-development/task-reviewer-prompt.md
skills/annotate-guidance/SKILL.md
core/SCHEMA.md
skills/ponytail/ponytail-help/SKILL.md
skills/knowledge-base-update/SKILL.md
skills/documentation-sync/SKILL.md
skills/architecture-review/SKILL.md
skills/dependency-audit/SKILL.md
skills/prompt-enhancer/SKILL.md
skills/github/SKILL.md
skills/brainstorming/SKILL.md
skills/code-review/SKILL.md
guidance/workflow-router.md
skills/verification-before-completion/SKILL.md
guidance/anti-rationalization.md
skills/finishing-branch/SKILL.md
rules/code-hygiene.md
--- (older files below this line) ---
skills/ponytail/SKILL.md
rules/code-minimalism.md
agents/integration-scanner.md
...
```

**These top 17 files are exactly the edits applied earlier in this same
session**, as a direct application of `geliştirici/karpathy-fixes-plan-2026-07-03.md`
(itself derived from `geliştirici/cortex-kit-karpathy-fixes-applied.md`).
This is the "last audit round" the Phase 4 brief asks to establish a baseline
against — there is no earlier `F-`/`G-`/`H-` series audit-round file to use
instead; the karpathy-fixes work *is* the most recent round, and it is fully
in scope for this phase's "was anything shortened/removed" check, since it
was itself billed as a compression-and-fix pass.

## Capability-preservation check on the 17 most-recently-touched files

Went through each of this session's own 17 edits individually, comparing the
recorded BEFORE text (from this conversation's own history and
`geliştirici/karpathy-fixes-plan-2026-07-03.md`) against the current file
content, specifically asking "did the new version drop something the old
version guaranteed."

### Finding 1 — CONFIRMED, real capability loss — the "data-integrity" escalation trigger was silently dropped

`guidance/workflow-router.md`'s Escalation section, **before** this session's
edit (quoted from this conversation's own record of the change):
```
- Fast → Standard: If research reveals hidden complexity.
- Standard → High Assurance: If risk profile changes during implementation.
- High Assurance → Critical: If security or data-integrity concerns emerge.
```
**After** (current file content, confirmed via Phase 3's fresh read):
```
Numeric triggers for Standard→High Assurance and High Assurance→Critical
live in `guidance/checkpoints.md` ("Escalation at Checkpoints") — this
section only adds the one transition that file doesn't cover:

- Fast → Standard: if research reveals the task no longer satisfies Fast
  Path's own entry condition (Composite < 25 AND Risk < 30 ...) ...
```
The edit correctly improved the Fast→Standard trigger (vague "hidden
complexity" → precise Composite/Risk condition) and correctly deferred the
other two transitions to `guidance/checkpoints.md`, which does cover them
with real numeric thresholds:
```
- Standard Path + new Risk >= 60 → escalate to High Assurance
- High Assurance + new Risk >= 70 → escalate to Critical Path
- Any pipeline + security concern discovered → escalate to Critical Path
```
This correctly preserves "risk profile changes" (now `Risk >= 60`, an
improvement) and "security concerns emerge" (now named directly). **But the
old text's "or data-integrity concerns emerge" clause has no counterpart
anywhere in the new text.** Checkpoints.md's escalation list says "security
concern," not "security or data-integrity concern." Confirmed by direct
repo-wide search:
```
$ grep -rniE "data.integrity" guidance/ core/ rules/ skills/
(no output)
```
**The literal phrase "data-integrity" no longer exists anywhere in the
instruction layer.** This is a genuine instance of exactly what Phase 4's
brief warns about — a compliance/precision fix (replacing vague prose with
numeric triggers) that silently dropped a named category the old prose
covered. Mitigating factor, stated honestly rather than used to wave the
finding away: a real data-integrity concern would likely also drive the Risk
score toward the >=70 Critical threshold anyway, per `task-scoring.md`'s own
Risk rubric ("81-100: Critical, irreversible damage... data migration"), so
the *numeric* safety net probably still catches most real cases. But the
explicit, named tripwire phrase that let an agent (or a future reader
scanning for "what should make me escalate") specifically recognize a
data-integrity issue as an escalation trigger — independent of whether they'd
already scored Risk high enough — is gone. Recommend re-adding "or
data-integrity" to `checkpoints.md`'s third escalation bullet
("Any pipeline + security or data-integrity concern discovered → escalate to
Critical Path").

### Checked and cleared — 3 of the 5 SCHEMA-description rewrites initially looked like possible detail loss; all 3 confirmed fine on inspection

- **`architecture-review/SKILL.md`**: old description enumerated 5 stress-test
  categories ("over-engineering, circular deps, missing failure modes,
  security gaps, scalability cliffs"); new description doesn't name any of
  them. Checked the body: `grep -niE "circular dep|failure mode|scalability"
  skills/architecture-review/SKILL.md` → hits at lines 61 ("circular
  dependencies"), 71 ("#### D. Failure Modes"), 85 ("#### F. Scalability"),
  133, 162 — **all 5 categories (reorganized into checkpoints.md's own-cited
  8-category checklist) are still present in the body.** Per `core/SCHEMA.md`
  rule 1 ("MUST describe the trigger... not the process"), these categories
  are process detail that correctly belongs in the body, not the
  trigger-only description. **Not a capability loss — correct SCHEMA
  compliance.**
- **`prompt-enhancer/SKILL.md`**: old description named 3 dimensions
  ("why, success criteria, constraints"); new description just says "surface
  missing dimensions." Read the body in full (213 lines): it defines a
  richer **6-dimension** framework at lines 66-71 (`WHAT/WHY/WHO/WHEN/HOW/DONE`)
  — `WHY` maps to the old "why," `DONE` ("Başarı Kriteri ne?") maps to
  "success criteria," `HOW` ("Kısıt var mı?") maps to "constraints." An
  English-only grep for the literal strings "success criteria"/"constraints"
  found nothing because the body is written in Turkish — a language
  mismatch in my own first check, not a real gap. **Not a capability loss —
  the body's framework is a superset of what the old description named.**
- **`dependency-audit/SKILL.md`**: old description said "Produces a
  prioritized action report"; new description doesn't. Checked:
  `grep -ni "prioritized" skills/dependency-audit/SKILL.md` → hits at lines
  187-188, inside the skill's actual output template
  (`1. <prioritized action>` / `2. <prioritized action>`). **Not a capability
  loss — preserved in the body's output format.**

### Checked and cleared — the other 12 of the 17 recent edits

- `rules/code-hygiene.md` (regex union add) — pure addition (added `debug`
  alternative), no removal.
- `skills/finishing-branch/SKILL.md`, `skills/code-review/SKILL.md` (debug-log
  grep → pointer) — both replaced with a regex that is a strict superset of
  what each file's own prior regex covered (confirmed in Phase 1's Finding 5
  cross-check and this session's own live regex test); no coverage lost, net
  gain (finishing-branch's old regex was provably broken — 0 real matches
  ever — so this is a pure capability *gain*).
- `guidance/anti-rationalization.md`, `skills/verification-before-completion/SKILL.md`
  (TDD threshold rewording) — old vague "Risk > 50" replaced with the real,
  more granular tiers (>70 mandatory / 31-70 recommended); strictly more
  information, not less.
- `skills/knowledge-base-update/SKILL.md` (new "3b. Verify Before Persisting"
  section) — pure addition.
- `skills/documentation-sync/SKILL.md` ("top 5 most-used" → "every file this
  change touched") — scope widened (every touched file vs. a fixed top-5),
  not narrowed.
- `skills/ponytail/ponytail-help/SKILL.md` (stale "inert" note → accurate
  auto-derive description) — checked whether the old text's other content
  (the `stop ponytail`/`normal mode` deactivation command) survived: yes,
  it's in the file's separate, untouched "## Deactivate" section
  ("Say 'stop ponytail' or 'normal mode'... `/ponytail off` also works.").
  Not lost, was never part of the edited paragraph to begin with.
- `core/SCHEMA.md` ("When/Before" → "When/Before/After") — pure addition (see
  Phase 2 Finding A for the *separate*, still-open issue that the summary
  table at line 23 wasn't updated to match — that's a self-compliance gap,
  not a capability loss, already logged in Phase 2).
- `skills/annotate-guidance/SKILL.md` (fresh-context dispatch note for root
  `architecture.md`) — pure addition.
- `skills/subagent-driven-development/task-reviewer-prompt.md` ("Do Not Trust
  the Report" 11 lines → 5-line capsule, "Fix 10") — the 3 old worked-example
  bullets were condensed into 1 generalized sentence that still names 2 of
  the 3 original concrete phrases ("no tests needed," "DONE status"). The
  third example (the `foo.ts:42` acceptance-criterion walkthrough) isn't
  repeated verbatim, but the capsule's generalized instruction ("verify each
  cited claim against its exact `file:line`") covers the same underlying
  behavior more broadly than that one worked example did, and explicitly
  points to `agents/code-reviewer.md:18-31` for the fuller version. Confirmed
  that canonical section is still intact and untouched:
  `grep -n "Do Not Trust the Report" -A3 agents/code-reviewer.md` → present,
  unchanged. **Not a capability loss** — this is the repo's own validated
  capsule+pointer pattern (see the prior session's Declined-A analysis),
  correctly applied.

## Lighter-depth sweep of the rest of the repository

Searched broadly for visible markers of an incomplete or abandoned past
simplification:
```
$ grep -rniE "TODO|FIXME|DEPRECATED|no longer used|removed for now" core/ guidance/ rules/ personas/ agents/ skills/
```
All hits found (full list in "Files opened" above) are **legitimate,
intentional uses** — rules that tell the agent how to handle TODO/FIXME
markers *in code it writes for users* (`rules/code-hygiene.md`,
`skills/plan/plan-review-prompt.md`, `skills/code-review/SKILL.md`, etc.), or
status-enum values (`TODO -> IN_PROGRESS -> ...` in
`subagent-driven-development/SKILL.md`), or persona methodology section
headers (Turkish "Metodoloji" — a false-positive match on "method," not an
actual TODO marker). **No abandoned/incomplete simplification markers found**
in this sweep. This is a shallow keyword sweep, not a full re-read of every
non-recent file's substance — see "Not checked."

## Coverage receipt

- [x] All 17 of the session's own most-recently-touched files — individually
      diffed against their recorded BEFORE text (this conversation's own
      history + `karpathy-fixes-plan-2026-07-03.md`)
- [x] `skills/prompt-enhancer/SKILL.md` — read in full to verify body content
- [x] `skills/architecture-review/SKILL.md`, `skills/dependency-audit/SKILL.md`
      — grepped for specific terms to verify body content (not fully re-read
      beyond the grepped sections, since Phase 1/2 already read/verified
      other parts of these files)
- [x] `agents/code-reviewer.md` — spot-checked the specific section Fix 10
      depends on
- [x] Repo-wide TODO/FIXME/deprecated sweep — all `core/ guidance/ rules/
      personas/ agents/ skills/` covered by the grep
- [~] "Lighter depth for the rest of the repository" — performed as a
      keyword sweep only, not a full read of every non-recent file; see Not
      checked below

## Not checked

- **No file-by-file re-read of the ~150+ files that are *not* among the 17
  most-recently-touched.** Phase 4's brief asks for "lighter depth" on the
  rest of the repo, which was interpreted as a targeted keyword sweep
  (TODO/FIXME/deprecated) rather than a full read of every file — a full
  re-read of the entire repo's history of simplifications, without git
  history to diff against, would require re-deriving "what it used to say"
  from nothing, which isn't practical without a version-control baseline.
  This is the single biggest limitation of this phase, directly caused by
  Phase 0's finding that there is no `.git` directory.
- **No git-history diff was possible anywhere in this phase** (confirmed
  no-git in Phase 0) — every "before" comparison in this phase relies on
  either (a) this conversation's own record of edits it made earlier this
  session, or (b) prior audit docs' quoted BEFORE text
  (`geliştirici/karpathy-fixes-plan-2026-07-03.md`,
  `geliştirici/cortex-kit-karpathy-fixes-applied.md`). Any capability that
  was silently removed **before** either of those two documents existed is
  invisible to this audit — there is no way to recover it without an
  external backup or the original repo history.
- Whether `agents/code-reviewer.md`'s full "Do Not Trust the Report" section
  (beyond the 3 lines re-confirmed here) still matches what it said when
  Fix 10 was written was not re-verified in full — only the heading + 3
  lines were spot-checked; Phase 1/2 did not flag this file, and it was not
  part of this session's edit set, so full re-verification was judged low
  value.
