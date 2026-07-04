---
title: Phase 1 — Structural Integrity + Verification Tooling Correctness
date: 2026-07-03
input: 9-phase cortex-kit audit; Phase 0 manifest (geliştirici/audit-phase-0-inventory.md)
---

# Phase 1 — Structural Integrity + Verification Tooling Correctness

## Files opened this phase

- `geliştirici/scripts/validate.sh` (full read, 265 lines)
- `geliştirici/scripts/test-references.sh` (full read, 110 lines)
- `geliştirici/scripts/test-adapters.sh` (full read, 64 lines)
- `geliştirici/scripts/test-hooks.sh` (full read, 107 lines)
- `geliştirici/scripts/build-registry.sh` (full read, 24 lines)
- `rules/safety.md` (full read, 78 lines)
- `rules/code-minimalism.md` (full read, 167 lines)
- `rules/code-quality.md` (partial read, lines 1-40)
- `core/SCHEMA.md` (already open in context from prior session; re-consulted for
  the artifact-type and tool-tier enums)
- `adapters/pi/tool-mapping.md` (full read, 55 lines — spot-check of
  `test-adapters.sh`'s backtick-matching assumption)
- `skills/research/SKILL.md` (grepped for "template", zero hits — orphan
  confirmation)
- `skills/design/SKILL.md` (grepped for "template" — comparison case showing
  the expected wiring pattern)
- `skills/dependency-audit/SKILL.md`, `skills/incident-response/SKILL.md`
  (grepped for their thoughts/shared output paths — confirmed inline-defined
  structure, no missing template)
- `.cortex/xref.txt` (read/grepped — found unreliable for orphan detection,
  see below; not used for final conclusions)
- `knowledge/INDEX.md` (grepped for `type:` line only, 1 line)
- `thoughts/templates/*.md` (grepped for `^type:` lines only, 7 files, no full
  read — templates content excluded per standing instruction, only frontmatter
  checked for enum-completeness purposes)

## (a) Structural integrity

### Finding 1 — CONFIRMED — `rules/code-minimalism.md` misattributes content to `rules/safety.md`

`rules/code-minimalism.md:120-122`:
```
This reuses the exact override mechanism `guidance/workflow-router.md`
already uses for Risk≥70 (F-11's blast-radius floor) — same pattern, applied
one layer down. `rules/safety.md`'s carve-out (trust-boundary, error
handling, security — never skipped regardless of intensity) is unaffected
and still the hard backstop under all of this.
```
and `rules/code-minimalism.md:142`:
```
Bunlar `rules/safety.md` ile çakışıyor — çakışma durumunda `rules/safety.md`
üstün gelir.
```
("These conflict with rules/safety.md — in case of conflict, rules/safety.md
wins.")

Evidence this is false: `rules/safety.md`'s full content (78 lines, read in
full) covers exactly three things — §1 destructive-command approval (lines
20-43), §2 don't-touch-a-working-system (46-63), §3 rollback-plan requirement
(66-78). Direct greps:

```
$ grep -niE "trust.boundary" rules/safety.md   →  (no output, 0 hits)
$ grep -n "error handling\|hata yönetimi" rules/safety.md  →  (no output, 0 hits)
$ grep -rniE "trust.boundary" --include="*.md" . --exclude-dir=thoughts --exclude-dir=knowledge
  ./rules/code-minimalism.md:120:one layer down. `rules/safety.md`'s carve-out (trust-boundary, error
  ./rules/code-minimalism.md:128:- Trust boundary'lerde input validation
```
Both hits for "trust-boundary" in the whole non-excluded repo are inside
`code-minimalism.md` itself — the phrase never appears in `safety.md`.
`safety.md` says nothing about intensity/ponytail/pipeline levels at all (it
predates and is orthogonal to the minimalism ladder); it cannot be a "carve-out
... regardless of intensity" for a concept (intensity) it never mentions.

**What's actually true:** the trust-boundary/error-handling/security/
accessibility "never simplify away" list lives entirely in
`code-minimalism.md`'s own "## Asla Atlanmayan Şeyler" section (lines
124-135) — it is self-contained, not sourced from `safety.md`. The two
`rules/safety.md` citations at lines 120-122 and 142 point to a file that
does not contain the content being attributed to it.

**Impact:** an agent that reads only `code-minimalism.md` still gets the
correct behavioral instruction (the list is inline, not actually missing).
The risk is narrower but real: an agent told to "go check `rules/safety.md`
for the definitive carve-out" (as line 121's phrasing implies) will find
nothing on the topic there, and may wrongly conclude either (a) the
constraint doesn't really exist / isn't authoritative, or (b) `safety.md`
needs updating, when actually `code-minimalism.md`'s own list is already the
complete, correct statement. This is a citation-accuracy defect, not a
missing-behavior defect.

### Finding 2 — CONFIRMED — `skills/research/research-template.md` is an orphan

Command (repo-wide, excluding the file's own path, `thoughts/`, `knowledge/`,
and this session's own audit-output files):
```
$ grep -rl --include="*.md" -F "research-template" . --exclude-dir=.git --exclude-dir=thoughts --exclude-dir=knowledge
(no output)
```
and specifically:
```
$ grep -n "template" skills/research/SKILL.md
(no output — zero mentions of the word "template" anywhere in research/SKILL.md)
```
Compare to the sibling `design` skill, which wires its template in explicitly:
```
$ grep -n "template" skills/design/SKILL.md
40:- NOT a free-form architecture essay. Use `design-template.md`'s sections.
41:  Off-template content has nowhere to live downstream.
237:`design-template.md` (in this skill's directory) as the structure. Fill every
253:Do not leave any template placeholder unfilled. An unfilled section is a design
324:- Template: `design-template.md` (same directory as this skill).
```
`skills/research/research-template.md` is 65 lines (`wc -l`), fully-formed
(frontmatter `type: research`, `date:`, `status: draft`, `upstream:` fields
match `core/SCHEMA.md`'s Artifact Frontmatter schema) — this isn't a stub or
leftover scaffold, it's a complete template that nothing tells the research
skill to use. An agent following `research/SKILL.md` today has no instruction
to open or follow this file's structure.

Other candidate orphans initially flagged via a naive basename search were
re-checked and found to be **false positives** — `agents/web-search-researcher.md`,
`agents/thoughts-analyzer.md`, `agents/precedent-locator.md`,
`agents/test-case-locator.md`, `agents/thoughts-locator.md`, and
`agents/integration-scanner.md` are all genuinely referenced (by name, without
the `.md` extension) in `guidance/agent-selection.md` and various skill files
— confirmed via a second, extension-agnostic grep pass (see "Not checked" for
the caveat on this method's precision). `skills/plan/plan-review-prompt.md`
was also initially miscategorized as unreferenced by a flawed method (see
below) but is genuinely referenced by `skills/plan/SKILL.md`, `README.md`,
`AGENTS.md`, and `CLAUDE.md`.

**Method note (important for reproducibility):** an initial pass used
`.cortex/xref.txt` (the file `validate.sh` regenerates on every run) to find
files whose basename never appears in that index. This produced a **noisy,
unreliable** 33-file list, because `xref.txt`'s lines are
`<source-file>:<line>:<matched-ref-string>` — a file's own path can appear as
the *source* field merely because it internally contains some other path-like
string, which falsely looks like "this file is referenced." Do not reuse
`xref.txt` for orphan detection in later phases without accounting for this;
the direct `grep -rl -F "<basename>" . | grep -v "<own-path>"` method used
above is the reliable one.

### Finding 3 — CONFIRMED (documentation staleness, low severity) — `core/SCHEMA.md`'s "Tool Set Tiers" example-agent lists are incomplete

`core/SCHEMA.md:66-71`:
```
| Tools | Tier | Example Agents |
|---|---|---|
| `grep, find, ls` | Locator | codebase-locator, integration-scanner |
| `+ read` | Analyzer | codebase-analyzer, pattern-finder |
| `+ bash` | Git-capable | precedent-locator |
| `+ web_search, web_fetch` | Web-capable | web-search-researcher |
```
Actual `tools:` frontmatter, all 10 agent files:
```
$ grep -n "^tools:" agents/*.md
agents/codebase-analyzer.md:3:tools: read, grep, find, ls        → Analyzer tier
agents/codebase-locator.md:3:tools: grep, find, ls                → Locator tier
agents/code-reviewer.md:3:tools: grep, find, read, ls             → Analyzer tier
agents/integration-scanner.md:3:tools: grep, find, ls             → Locator tier
agents/pattern-finder.md:3:tools: grep, find, read, ls            → Analyzer tier
agents/precedent-locator.md:3:tools: bash, grep, find, read, ls   → Git-capable tier
agents/test-case-locator.md:3:tools: grep, find, ls               → Locator tier
agents/thoughts-analyzer.md:3:tools: read, grep, find, ls         → Analyzer tier
agents/thoughts-locator.md:3:tools: grep, find, ls                → Locator tier
agents/web-search-researcher.md:3:tools: web_search, web_fetch, read, grep, find, ls → Web-capable tier
```
Every agent's actual tool set correctly fits one of the 4 documented tiers —
no agent uses an undocumented tier, so this is not a broken enum. But the
"Example Agents" column under-lists real membership: `code-reviewer` (Analyzer
tier) is missing from the Analyzer row's examples; `test-case-locator` and
`thoughts-locator` (Locator tier) are missing from the Locator row's examples;
`thoughts-analyzer` (Analyzer tier) is missing from the Analyzer row's
examples. The table reads as if only 2 agents exist per tier when 3-4 now do.
Severity: low — this is an illustrative example list, not a validation
mechanism (nothing in `validate.sh` checks agents against this table), so it
cannot cause a functional break, only under-inform a reader skimming SCHEMA.md
about how many agents exist at each tier.

**Also noted, not a finding**: `agents/web-search-researcher.md:4` sets
`isolated: false` — the only agent of the 10 that is not fresh-context.
SCHEMA.md's Agent Frontmatter section correctly documents `isolated` as a
required field with this exact meaning; this is consistent, not a defect,
just flagged here since it's the one exception a reader should know about.

### Finding 4 — reviewed, not a defect — `audit`/`incident` artifact types have no template file

`core/SCHEMA.md:79` enumerates `type: research|design|plan|review|handoff|question|solution|audit|incident`
— 9 types. `thoughts/templates/` has only 7 template files (one per type
except `audit` and `incident`). Checked whether this is a gap:
```
$ grep -n "template\|thoughts/shared/incidents" skills/incident-response/SKILL.md
18:  ÇIKTI:    thoughts/shared/incidents/INC-<tarih>-<slug>.md — timeline + root cause + action items.
44:Open `thoughts/shared/incidents/INC-<YYYY-MM-DD>-<slug>.md` and write:
132:Within 24h of resolution, write a post-mortem in `thoughts/shared/incidents/INC-<date>-<slug>.md`:
```
```
$ grep -n "thoughts/shared/audits\|template" skills/dependency-audit/SKILL.md
18:  ÇIKTI:    thoughts/shared/audits/dependency-audit-YYYY-MM-DD.md — öncelikli aksiyon raporu.
151:Write findings to `thoughts/shared/audits/dependency-audit-<YYYY-MM-DD>.md`:
```
Both skills define their output structure **inline** in their own body
(confirmed by reading the surrounding sections, not just these grep lines)
rather than delegating to a separate template file. This is a legitimate
design choice, not a broken cross-reference — no file promises a
`thoughts/templates/audit-doc.md` or `incident-doc.md` that fails to exist.
Not counted as a finding.

## (b) Verification tooling correctness

### Finding 5 — CONFIRMED — `test-references.sh`'s reference regex has a coverage blind spot (extensions + directories)

The mandatory-reference regex (both the collection grep at line 93-95 and the
per-line extraction at line 31) is:
```
(thoughts/shared/guidance|skills|guidance|personas|agents|rules|docs|core|adapters|knowledge)/[A-Za-z0-9_./-]+\.(md|mjs|js|ts|sh)\b
```
Two independent gaps, both confirmed by direct testing:

**Gap A — extensions.** The extension alternation is `(md|mjs|js|ts|sh)` —
it does not include `.json`, `.cjs`, `.yaml`, `.yml`, `.cmd`, or `.ps1`. Real,
currently-valid references using these extensions exist and are silently
never checked:
```
$ grep -rn "hooks/[A-Za-z0-9_.-]*\.\(cjs\|json\|sh\|ps1\)" --include="*.md" . --exclude-dir=thoughts --exclude-dir=knowledge --exclude-dir=.git
./adapters/claude-code/INSTALL.md:4,21,31,58: hooks/hooks.json  (4 mentions)
./geliştirici/test/README.md:78: hooks/claude-codex-hooks.json

$ grep -rnoE '(skills|guidance|personas|agents|rules|docs|core|adapters|knowledge)/[A-Za-z0-9_./-]+\.(cjs|json|yaml|yml|ps1|cmd)' --include="*.md" . --exclude-dir=thoughts --exclude-dir=knowledge --exclude-dir=.git
./adapters/codex/INSTALL.md:22,26: adapters/codex/hooks-codex.json
./adapters/codex/INSTALL.md:35: adapters/codex/run-hook.cmd
```
All of these currently resolve (verified with `test -e`):
```
$ for f in "hooks/hooks.json" "hooks/claude-codex-hooks.json" "adapters/codex/hooks-codex.json" "adapters/codex/run-hook.cmd" "adapters/claude-code/run-hook.cmd"; do test -e "$f" && echo "EXISTS: $f" || echo "MISSING: $f"; done
EXISTS: hooks/hooks.json
EXISTS: hooks/claude-codex-hooks.json
EXISTS: adapters/codex/hooks-codex.json
EXISTS: adapters/codex/run-hook.cmd
EXISTS: adapters/claude-code/run-hook.cmd
```
So this is **not a currently-broken reference** — it is a coverage gap: if any
of these 5 references were renamed or deleted tomorrow, `test-references.sh`
would report `PASS` regardless, because its extension list can't even match
the string to attempt a check.

**Gap B — directories.** The directory alternation doesn't include `hooks/`,
`geliştirici/`, `scripts/`, `bin/`, `.opencode/`, `.cortex/`, `.claude-plugin/`,
or `.codex-plugin/`. Every `hooks/*.json` reference above is doubly
unmatched — wrong extension *and* wrong directory prefix.

This is distinct from the two previously-documented live regex bugs in this
repo's audit history (the escaped-pipe `\|` false-negative in the debug-log
grep, and an off-by-line citation in an earlier audit doc) — this is a
coverage/blind-spot bug in the *reference checker itself*, not in the
debug-log checker, and it is a silent gap rather than an active false
positive/negative on any file that exists today. Recommend logging as a
follow-up (not fixed in this audit — Phase 1 is find/report only) to extend
the extension and directory lists, or to note explicitly in the script's
header comment that `.json`/`.cjs`/hooks-etc. references are out of scope by
design (currently the header comment does not say this — it implies all
"repo-internal paths" are covered).

### Finding 6 — CONFIRMED, currently dormant — `validate.sh`'s description-length check counts bytes, not characters

`core/SCHEMA.md:42` states the rule as "**Keep under 200 characters**".
`validate.sh`'s `DESC_VIOLATIONS` loop (lines 126-147) measures length with
`wc -c`, which counts **bytes**, not Unicode characters. Directly
demonstrated:
```
$ printf '—' | wc -c
3
```
A single em-dash (present in at least one real description,
`verification-before-completion/SKILL.md`'s "no claims without proof" line)
costs 3 bytes but is 1 character. Checked whether any real file is currently
close enough to the 200 boundary for this to flip a verdict:
```
$ for f in skills/*/SKILL.md skills/*/*/SKILL.md; do ... wc -c ...; done | sort -rn | head -8
198 skills/ponytail/SKILL.md
187 skills/ponytail/ponytail-review/SKILL.md
186 skills/knowledge-base-update/SKILL.md
184 skills/brainstorming/SKILL.md
182 skills/project-context-primer/SKILL.md
181 skills/ponytail/ponytail-debt/SKILL.md
177 skills/documentation-sync/SKILL.md
176 skills/using-cortex/SKILL.md
```
The closest file, `skills/ponytail/SKILL.md` at 198, was checked directly for
multi-byte characters — confirmed pure ASCII (byte count and `wc -m` character
count both equal 198, no discrepancy). **Currently no file's verdict is
wrong.** But the logic mismatch (byte-count implementation vs. character-count
rule) is real and would misfire — flag a description as a violation when it's
actually ≤200 *characters* — for a hypothetical future description in the
195-199-character range that also contains a multi-byte character (em-dash,
Turkish ı/ş/ğ/ü/ö/ç, etc., all of which this repo's Turkish-language
sub-sections use elsewhere). Recommend `wc -m` (with `LC_ALL` set to a UTF-8
locale) instead of `wc -c` if this is fixed later.

### Finding 7 — checked, no bug found — `DESC_VIOLATIONS` awk block itself (both single-line and multi-line `description:` formats)

`core/SCHEMA.md`'s description field can be written either as a YAML
block-scalar (`description: >` + indented lines) or a single-line quoted
string (`description: "..."`). Confirmed both are in active use:
```
$ grep -rn '^description: "' skills/*/SKILL.md skills/*/*/SKILL.md 2>/dev/null | wc -l
15
```
(15 files use the single-line form; the rest use the `>` block form.) Ran the
exact awk extraction from `validate.sh` against one file of each kind and
compared to a manual character count of the extracted value:
```
$ awk '...' skills/documentation-sync/SKILL.md | wc -c   → 177   (block form)
$ awk '...' skills/code-review/SKILL.md | wc -c           → 147   (single-line form,
                                                              raw line is 162 chars
                                                              including the
                                                              "description: " prefix
                                                              and quotes — 147 is
                                                              correctly just the
                                                              value)
```
Both forms are extracted correctly; no bug found in the awk logic itself
(only in its downstream `wc -c` byte-vs-char choice, Finding 6).

### Finding 8 — checked, no bug found — `test-adapters.sh` backtick-matching assumption

`test-adapters.sh:47` checks `grep -q "\`$act\`" "$mapfile"` for each of the
12 core actions, requiring the adapter doc to wrap the action name in
backticks exactly. Spot-checked `adapters/pi/tool-mapping.md` (read in full):
every one of the 12 actions (`read file`, `create file`, `edit file`, `run
shell`, `search content`, `find files`, `dispatch subagent`, `track tasks`,
`invoke skill`, `ask user`, `web fetch`, `web search`) appears backtick-quoted
in the "Cortex Action" column exactly as the check expects. `validate.sh`'s
own run (Phase 0 baseline) confirms all 4 adapters pass this check
(`✅ pi/opencode/claude-code/codex: all 12 core actions mapped`) — consistent
with what a full read of the pi mapping file shows. No bug found; only one
adapter spot-checked in full (pi) — the other 3 were not individually
line-read in this phase, see "Not checked."

### Finding 9 — checked, no bug found — `build-registry.sh`

24-line wrapper script; delegates all real logic to
`geliştirici/scripts/lib/build-registry.cjs` (not read in this phase — out of
scope, it's a `.cjs` file, not one of the shell scripts the brief specifically
called out as "read the actual source of every script under
geliştirici/scripts/" — the `.sh` wrapper was read; its JS implementation
was not, see "Not checked"). The wrapper's own logic (directory existence
check, delegate to node, propagate exit code) is correct and matches its
header comment.

## (c) Safety invariant enforcement

Already covered under Finding 1 above — the substantive result of this
sub-lane. To restate the specific brief question: "check whether any
instruction elsewhere in the repo could cause an agent to bypass that
carve-out without realizing it applies." Answer: the carve-out (the "never
simplify away" list) is **not actually declared in `rules/safety.md`** as the
brief assumed — it's declared inline in `rules/code-minimalism.md` itself, so
an agent reading the minimalism ladder (which is the file every code-writing
step is required to consult, per `core/SCHEMA.md`'s and `guidance/orchestrator.md`'s
wiring) sees the full carve-out list in the same file, at the same time, with
no separate lookup required. There is no described "fast/lightweight path"
skill or persona that omits a reference back to the carve-out, because the
carve-out's home file (`code-minimalism.md`) is itself unconditionally
consulted "before every code-writing step... no exceptions" per its own
frontmatter and per `CLAUDE.md`'s "Minimalism Filter" section — checked, this
wiring is real (`CLAUDE.md`'s Minimalism Filter section, already in this
session's system context, says exactly this). So the practical bypass risk
the brief worried about is low; the actual defect found is the citation
inaccuracy in Finding 1 (safety.md doesn't contain what's attributed to it),
not a bypassable carve-out.

## Coverage receipt

Phase 1 scope, per the audit brief: every cross-reference between files,
every SCHEMA.md enum, orphaned files, every script under
`geliştirici/scripts/`, and `rules/safety.md`'s carve-out enforcement.

- [x] `geliştirici/scripts/validate.sh` — opened, read in full
- [x] `geliştirici/scripts/test-references.sh` — opened, read in full
- [x] `geliştirici/scripts/test-adapters.sh` — opened, read in full
- [x] `geliştirici/scripts/test-hooks.sh` — opened, read in full
- [x] `geliştirici/scripts/build-registry.sh` — opened, read in full (shell
      wrapper only; see Finding 9 for its `.cjs` delegate, not opened)
- [x] `rules/safety.md` — opened, read in full
- [x] `rules/code-minimalism.md` — opened, read in full
- [~] `rules/code-quality.md` — opened, partial read (lines 1-40 only; not
      central to this phase's findings, DRY rule content deferred to Phase 2's
      self-compliance pass)
- [x] `core/SCHEMA.md` — enums re-checked against real usage (already in
      context from session start)
- [x] Every `skills/*/SKILL.md` and `skills/*/*/SKILL.md` description —
      length-checked via the reused awk/wc pipeline (56 skill dirs' worth,
      not individually enumerated by name here since Phase 0 already lists
      them all)
- [x] All 10 `agents/*.md` — `tools:`/`isolated:` frontmatter lines checked
- [x] `thoughts/templates/*.md` — frontmatter `type:` lines only (7 files)
- [x] `knowledge/INDEX.md` — `type:` line spot-checked
- [~] `adapters/pi/tool-mapping.md` — opened, read in full (only 1 of 4
      adapters individually verified against `test-adapters.sh`'s backtick
      assumption — the other 3 were validated only via `validate.sh`'s own
      pass/fail output, not independently re-read; see Not checked)
- [ ] `geliştirici/scripts/lib/build-registry.cjs` — not opened (JS
      implementation of the registry generator; out of the shell-script
      scope the brief named, and not otherwise implicated by any finding)

## Not checked

- `geliştirici/scripts/lib/build-registry.cjs` — the actual registry-generation
  logic lives here, not in the `.sh` wrapper that was read. Not opened this
  phase; if a future phase needs to verify `.cortex/skill-registry.json`'s
  generation logic specifically, this file should be read directly.
- `adapters/opencode/tool-mapping.md`, `adapters/claude-code/tool-mapping.md`,
  `adapters/codex/tool-mapping.md` — not individually read line-by-line this
  phase; their PASS status in Finding 8 rests on `validate.sh`'s own automated
  check output (which was independently re-confirmed passing at Phase 0's
  baseline run) plus the one fully-read `pi` mapping as a representative
  sample, not on a direct read of all 4.
- The orphan-detection sweep (Finding 2) was run only across
  `core/guidance/rules/personas/agents/skills/docs` — `adapters/`, `hooks/`,
  `bin/`, `.opencode/`, `.claude-plugin/`, `.codex-plugin/` were spot-checked
  separately for adapters only (no orphan found there); `bin/`, `hooks/`,
  `.opencode/`, `.claude-plugin/`, `.codex-plugin/` were not swept for
  orphans in this phase — deferred as lower-priority (these are largely
  machine-consumed config/hook files rather than instruction-layer prose,
  which is this audit's stated focus per `CLAUDE.md`'s scope).
- `rules/code-quality.md` was only partially read (lines 1-40 of an unknown
  total length) — its DRY-duplication rule (the "3+ times" threshold) is
  revisited more fully in Phase 2's self-compliance enumeration and Phase 3's
  threshold registry; not re-read in full here to avoid duplicate work across
  phases.
- Whether `.cortex/skill-registry.json` (a generated artifact) is itself
  internally consistent with the live `skills/` directory was not checked —
  out of scope for structural-reference checking specifically, more of a
  Phase 3 doc-vs-behavior concern; flagged here in case Phase 3 wants to pick
  it up.
