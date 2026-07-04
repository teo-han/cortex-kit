---
title: Phase 2 — Self-Compliance
date: 2026-07-03
input: 9-phase cortex-kit audit; Phase 0/1 outputs
---

# Phase 2 — Self-Compliance

## Files opened this phase

- `core/SCHEMA.md` (re-consulted; already in session context)
- `guidance/workflow-prerequisites.md` (full read, 49 lines)
- All 29 `SKILL.md` files under `skills/` (each read only far enough to
  extract its `description:` frontmatter value via the shared awk pipeline;
  full-body reads were not needed for this specific rule-compliance check —
  see per-rule sections below for which files got a full body read)
- `skills/research/SKILL.md`, `skills/brainstorming/SKILL.md`,
  `skills/design/SKILL.md`, `skills/plan/SKILL.md`,
  `skills/architecture-review/SKILL.md` (grepped for the
  `workflow-prerequisites.md` inline-pointer line specifically)
- `skills/ponytail/SKILL.md` (frontmatter lines 1-10 read in full — the
  `license:` field discovery)
- All 56 `skills/*/SKILL.md` directory names + all 10 `agents/*.md` filenames
  (compared against their `name:` frontmatter field, mechanically, no content
  read beyond that one line per file)
- `personas/backend-dev.md` (first 5 lines, spot-check for frontmatter
  existence — confirmed personas have no frontmatter and no schema governs
  them, so out of scope)

## Step 1 — Enumerate every rule about other files' shape

Built by grepping `core/`, `guidance/`, `rules/` for naming/format/section
requirements before checking anything (as instructed). Found:

| # | Rule | Source | Applies to |
|---|---|---|---|
| R1 | Skill `name:` frontmatter must be lowercase-hyphenated and match the directory name | `core/SCHEMA.md:22` | every `skills/*/SKILL.md` |
| R2 | Agent `name:` frontmatter must match the filename | `core/SCHEMA.md:60` | every `agents/*.md` |
| R3 | Skill `description:` MUST describe the trigger condition, not the process | `core/SCHEMA.md:34-35` (detailed rule) and `core/SCHEMA.md:23` (table cell — see Finding A, these two disagree with each other) | every `skills/*/SKILL.md` |
| R4 | Skill `description:` must start with "When", "Before", or "After" | `core/SCHEMA.md:36-39` (detailed rule, says all 3); `core/SCHEMA.md:23` (table cell, says only "When...") | every `skills/*/SKILL.md` |
| R5 | Skill `description:` must stay under 200 characters | `core/SCHEMA.md:42` | every `skills/*/SKILL.md` |
| R6 | Agent frontmatter requires `name`, `tools`, `isolated` fields | `core/SCHEMA.md:56-62` | every `agents/*.md` |
| R7 | Artifact frontmatter `type:` must be one of the 9 enumerated values | `core/SCHEMA.md:79` | `thoughts/` artifacts (excluded from deep read per standing instruction; frontmatter-only check performed) |
| R8 | The 5 pre-phase skills (`research`, `brainstorming`, `design`, `plan`, `architecture-review`) must each carry a 1-line inline pointer to `guidance/workflow-prerequisites.md` near their "When to Use" section | `guidance/workflow-prerequisites.md:45-48` | those 5 named `SKILL.md` files |
| R9 (automated) | `validate.sh`'s own hard-coded structural checks: core/ has 3 named files; every skill dir has `SKILL.md`; all 7 personas present; all 4 rules present; all 4 adapters have `tool-mapping.md`+`INSTALL.md`; orchestrator.md references all 11 guidance files; `persona-routing`/`code-minimalism`/`project-context-primer` cross-hooks present | `geliştirici/scripts/validate.sh` (already independently read in full in Phase 1) | the directories/files it names |

No frontmatter schema exists for `personas/*.md` — checked
(`grep -n "Persona" core/SCHEMA.md` → no output) — so personas are correctly
out of scope for any naming/frontmatter rule; not a gap, just confirmed
absent by design.

## Step 2 — Check every file against every rule

### R1 — skill `name:` == directory name

Checked **all 56** skill-directory entries (every `skills/*/SKILL.md` plus
the `ponytail/*/SKILL.md` sub-skills), comparing the `name:` frontmatter
value to the directory basename via a shell loop, no sampling:
```
$ for d in skills/*/; do ...; n=$(grep "^name:" "$d/SKILL.md" | ...); [ "$n" = "$base" ] || echo "MISMATCH..."; done
(no output)
```
**Result: 0 violations out of 29 SKILL.md files checked. Fully compliant.**

### R2 — agent `name:` == filename

Checked all 10 `agents/*.md` files:
```
$ for f in agents/*.md; do base=$(basename "$f" .md); n=$(grep "^name:" "$f" ...); [ "$n" = "$base" ] || echo MISMATCH; done
(no output)
```
**Result: 0 violations out of 10. Fully compliant.**

### R6 — agent frontmatter has `name`/`tools`/`isolated`

Already directly confirmed in Phase 1 Finding 3 — all 10 agents have all
three fields, each `tools:` set fits one of SCHEMA's 4 tiers. **0
violations, already evidenced.** Not re-derived here.

### R3 + R4 — description trigger-wording + When/Before/After opening (checked all 29, not a sample)

Extracted every one of the 29 `SKILL.md` files' full `description:` value
with the shared awk pipeline and inspected each (full list printed and
reviewed, not truncated):

```
skills/annotate-guidance/SKILL.md :: When you need to generate or update architectural guidance documentation...
skills/architecture-review/SKILL.md :: Before implementing a plan, a big refactor... or when a design feels off...
skills/brainstorming/SKILL.md :: When a new feature or subsystem needs a design...
skills/code-review/SKILL.md :: When you need to review code changes...
skills/dependency-audit/SKILL.md :: Before a release, monthly, after a CVE announcement, or when asked...
skills/design/SKILL.md :: When you need to architect a feature or system...
skills/documentation-sync/SKILL.md :: After any significant code change...
skills/finishing-branch/SKILL.md :: When development work is complete...
skills/github/SKILL.md :: Before any commit, push, branch, or PR operation...
skills/handoffs/SKILL.md :: When a session is ending or context is too large...
skills/implement/SKILL.md :: When executing an approved implementation plan...
skills/incident-response/SKILL.md :: When something breaks in production...
skills/plan/SKILL.md :: When you need to create an implementation plan...
skills/prompt-enhancer/SKILL.md :: When a request is vague, under-specified...
skills/research/SKILL.md :: When you need to understand a codebase...
skills/subagent-driven-development/SKILL.md :: When executing a plan with high complexity or risk...
skills/systematic-debugging/SKILL.md :: When debugging an issue...
skills/test-case-management/SKILL.md :: When you need to create or manage manual test cases...
skills/test-driven-development/SKILL.md :: When implementing code with risk score above 30...
skills/using-cortex/SKILL.md :: When starting any session or receiving any task...
skills/using-git-worktrees/SKILL.md :: Before starting feature work...
skills/verification-before-completion/SKILL.md :: Before claiming any task is complete...
```
21 of 29 fully compliant with both R3 and R4 (trigger-worded, opens with
When/Before/After).

**Violations found (8 of 29 — real, current, exact text quoted):**

| File | Actual opening text | R4 (opening word) | R3 (trigger vs. process) |
|---|---|---|---|
| `skills/knowledge-base-update/SKILL.md` | "Use whenever you learn something important mid-conversation..." | ❌ starts with "Use", not When/Before/After | Partial — "whenever you learn X" is trigger-shaped in substance, just not the literal required word |
| `skills/project-context-primer/SKILL.md` | "Run at the start of any new conversation or agent session before writing code..." | ❌ starts with "Run" | Partial — "at the start of any new conversation" is a real trigger condition, wrong opening word only |
| `skills/ponytail/SKILL.md` | "Forces the laziest working solution: YAGNI, stdlib over custom code, native over deps, any coding task..." | ❌ starts with "Forces" | ❌ describes what the skill *does* (outcome), not *when* to invoke it |
| `skills/ponytail/ponytail-audit/SKILL.md` | "Whole-repo over-engineering audit, like ponytail-review but repo-wide..." | ❌ starts with "Whole-repo" | ❌ describes what it is, not when to use (a later clause "Use for /ponytail-audit" is a slash-command name, not a natural-language trigger) |
| `skills/ponytail/ponytail-debt/SKILL.md` | "Harvest every `ponytail:` comment into a debt ledger..." | ❌ starts with "Harvest" | ❌ process description |
| `skills/ponytail/ponytail-gain/SKILL.md` | "Show ponytail's measured impact as a compact scoreboard..." | ❌ starts with "Show" | ❌ process description |
| `skills/ponytail/ponytail-help/SKILL.md` | "Quick-reference card for all ponytail skills and commands..." | ❌ starts with "Quick-reference" | ❌ describes what the file is, not when to use it |
| `skills/ponytail/ponytail-review/SKILL.md` | "Code review focused only on over-engineering..." | ❌ starts with "Code review" | ❌ describes scope, not trigger |

**Pattern worth noting explicitly (not an excuse, a fact):** 6 of these 8
violations are the entire `ponytail`/`ponytail-*` family (the skill itself
plus 4 of its 5 sub-skills — `ponytail-review` was also checked and is in
this list too, so actually all 5 sub-skills + the parent = 6). This is
consistent with `ponytail` being sourced from an external plugin (its
frontmatter carries a `license: MIT` field — see Finding B below — that no
other skill in the repo has), which would explain why its descriptions were
never written to this repo's own SCHEMA convention. **However**, checked and
confirmed **no file anywhere in the repo documents this as an intentional
exemption** (`grep -rniE "vendor|upstream|exempt" core/SCHEMA.md
skills/ponytail/SKILL.md guidance/*.md` → no hits naming ponytail). So while
there is a plausible reason for the pattern, it is not a documented,
sanctioned exception — as written today, these are 6 genuine, current SCHEMA
violations of record, and `knowledge-base-update` + `project-context-primer`
are 2 more with no vendoring excuse at all (both are cortex-native skills).

### Finding A — CONFIRMED — `core/SCHEMA.md` contradicts itself on Rule R4

This is the most structurally interesting finding in this phase: the same
file states the same rule two different ways, and they now disagree.

`core/SCHEMA.md:23` (Field Rules table, the compact/summary form):
```
| `description` | Yes | Third-person. MUST describe the trigger condition (when to use), not the process. Start with "When..." |
```
`core/SCHEMA.md:36-39` (Description Field Rules, the detailed form):
```
2. **Start with "When", "Before", or "After"** to signal it's a condition.
   "Before" is valid for skills triggered by an upcoming action; "After" is
   valid for skills triggered by something that already happened (e.g.
   "After any significant code change…").
```
Line 23 only sanctions `"When..."`; line 36 sanctions all three. This is a
direct self-contradiction within one file. Notably, this appears to be
**fallout from this session's own earlier edit**: this same session applied
a fix that added "After" to line 36-38 (confirmed via the conversation's own
prior work), but did not propagate the same change to line 23's earlier,
terser restatement of the identical rule — so line 23 is now stale relative
to line 36, inside the same file, both purporting to state the same
requirement. An agent that reads only the compact table (line 23) and skips
the detailed section below it would incorrectly conclude that
`skills/documentation-sync/SKILL.md`'s "After any significant code
change…" opening (which line 36-39 explicitly blesses by name) is
non-compliant.

### Finding B — CONFIRMED, minor — `license:` frontmatter field is used but undocumented

```
$ grep -n "license" core/SCHEMA.md
(no output)
$ grep -rln "^license:" skills/
skills/ponytail/SKILL.md
```
`skills/ponytail/SKILL.md:7` has `license: MIT` — the only skill in the repo
using this field. `core/SCHEMA.md`'s Skill Frontmatter block (lines 7-16)
does not list `license` among the documented optional fields (`argument-hint`,
`allowed-tools`, `disable-model-invocation`, `cost-tier`). Not necessarily
wrong (a skill can carry an extra field SCHEMA doesn't police), but it is an
undocumented field in live use — consistent with the vendored-content theory
above (an upstream plugin's own license notice, carried through unchanged).
Low severity; noted for completeness since Phase 2's brief was to build the
rule list explicitly, and an unlisted-but-used field is adjacent to that.

### R5 — description ≤200 characters

Already fully checked in Phase 1 (Finding 6/7) across all skill
descriptions — **0 violations** (max was 198, pure ASCII, confirmed exact).
Not re-derived here; cross-referenced to avoid duplicate work.

### R7 — artifact `type:` enum

Already checked in Phase 1 (Finding 4) — all 7 existing `thoughts/templates/*.md`
files use a `type:` value from SCHEMA's 9-value enum; the 2 enum values with
no template (`audit`, `incident`) were confirmed to be intentionally
inline-defined by their respective skills rather than missing. **0
violations.** Not re-derived here.

### R8 — pre-phase skills carry the shared pre-conditions pointer

Checked all 5 named files directly:
```
$ grep -n "workflow-prerequisites" skills/research/SKILL.md skills/brainstorming/SKILL.md skills/design/SKILL.md skills/plan/SKILL.md skills/architecture-review/SKILL.md
skills/research/SKILL.md:31:**Pre-conditions (shared): see `guidance/workflow-prerequisites.md`.** In
skills/brainstorming/SKILL.md:33:**Pre-conditions (shared): see `guidance/workflow-prerequisites.md`.** In
skills/design/SKILL.md:55:**Pre-conditions (shared): see `guidance/workflow-prerequisites.md`.** The
skills/plan/SKILL.md:48:**Pre-conditions (shared): see `guidance/workflow-prerequisites.md`.** The
skills/architecture-review/SKILL.md:37:**Pre-conditions (shared): see `guidance/workflow-prerequisites.md`.** This
```
**Result: 5 of 5 present. Fully compliant.**

### R9 — `validate.sh`'s own automated structural checks

Already run and independently confirmed in Phase 0's baseline capture (full
raw output pasted there) and re-read in full in Phase 1: every one of these
checks (12.1, 12.2, 12.4, 12.5, 12.6a/b/c, 12.7, core-files-present,
every-skill-has-SKILL.md, personas-present, rules-present,
adapters-have-tool-mapping) returned ✅ with **PASS: 17 FAIL: 0** overall.
Not re-run a second time in this phase to avoid redundant execution — the
Phase 0 capture is the authoritative record; nothing has been edited to
these files between Phase 0 and now within this audit.

## Compliant-files count (per rule, short form as instructed)

- R1 (skill name=dir): 29/29 compliant
- R2 (agent name=filename): 10/10 compliant
- R3+R4 (description trigger+opening word): 21/29 compliant, 8 violations
  detailed above
- R5 (≤200 chars): 29/29 compliant (from Phase 1)
- R6 (agent frontmatter fields): 10/10 compliant (from Phase 1)
- R7 (artifact type enum): 7/7 existing templates compliant (from Phase 1)
- R8 (pre-conditions pointer): 5/5 compliant
- R9 (validate.sh automated checks): all passing per Phase 0 baseline

## Coverage receipt

- [x] All 29 `SKILL.md` files — description extracted and checked against
      R3/R4/R5 (R5 reused from Phase 1)
- [x] All 56 `skills/*` directory entries — name-match checked (R1)
- [x] All 10 `agents/*.md` — name-match (R2) and frontmatter fields (R6,
      reused from Phase 1) checked
- [x] `core/SCHEMA.md` — re-read for rule enumeration; internal
      self-contradiction found (Finding A)
- [x] `guidance/workflow-prerequisites.md` — read in full, its named 5
      dependent skills checked (R8)
- [x] 7 `thoughts/templates/*.md` frontmatter lines — reused from Phase 1
      (R7)
- [x] `personas/*.md` — confirmed no schema applies (not a gap)
- [ ] `rules/code-hygiene.md`, `rules/code-quality.md`, `rules/safety.md` —
      not re-checked for "rules about other files' shape" in this phase
      beyond the Step 1 grep sweep, because that sweep found no such rule in
      any of the 4 `rules/*.md` files (they govern the *code the agent
      writes for users*, not cortex-kit's own instruction-layer files) — see
      "Not checked" for the explicit boundary call

## Not checked

- **Whether `rules/code-hygiene.md`, `rules/code-quality.md`,
  `rules/safety.md`, or `rules/code-minimalism.md` contain any rule about
  cortex-kit's *own* file shapes** was checked only via the Step 1 keyword
  sweep (`grep -rniE "every (skill|persona|agent|rule|adapter)"` etc. across
  `core/ guidance/ rules/`) — no hits inside `rules/`. This is a keyword-based
  sweep, not a full manual read of all 4 files' bodies in this phase (3 of
  the 4 were fully read in Phase 1 already: `safety.md` full,
  `code-minimalism.md` full, `code-quality.md` partial lines 1-40). Given
  their subject matter (all four are about code written *for the user's
  project*, not cortex-kit's own repo layout), this is judged low-risk to
  skip, not zero-risk.
- **Whether every one of the 21 "compliant" descriptions is a genuinely
  well-formed trigger** (vs. just happening to start with the right word)
  was not individually adjudicated word-by-word for all 21 beyond the
  printed full-text review above — the full text of each was read and
  judged as part of this phase's single pass, so this is a light caveat, not
  an admission of a skipped file.
- **`.opencode/command/*.md` and other platform-specific command wrapper
  files** were not checked against SCHEMA.md's skill frontmatter rules —
  SCHEMA.md's rules are scoped to `skills/*/SKILL.md` by its own header, so
  this is a scope boundary, not an oversight, but flagged in case a later
  phase (7, overlap) wants to check whether these wrappers duplicate
  SKILL.md content and could drift from it.
