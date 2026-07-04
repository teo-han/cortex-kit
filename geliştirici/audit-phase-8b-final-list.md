---
title: Phase 8b — Final Reconciled Priority List (Phase 8 + Phase 9 merged)
date: 2026-07-03
input: geliştirici/audit-phase-8-synthesis.md (23-item list); geliştirici/audit-phase-9-personas-agents-skills.md (19 findings)
---

# Phase 8b — Final Reconciled Priority List

This is a reconciliation pass, not a new content-reading phase. No files were
opened beyond the two inputs named above (both re-read in full this pass to
quote exact text rather than work from memory).

## Step 1 — Extracting real defects from Phase 9

Phase 9's 19 findings split into defects and clean confirmations:

**Real, confirmed defects (candidates for the merged list):** Finding 1
(flutter-dev's wrong `docs/platform-native.md` citation), Finding 2 (minor —
folded into Finding 1, see reasoning below), Finding 6 (Evidence Density
never demonstrated filled-in, 10 agents), Finding 12 (`github/SKILL.md`'s
wrong PR template filename), Finding 13 (`using-cortex.md`'s nonexistent
"execute"/"verify" skill names), Finding 14 (`review-package`'s hard git
dependency, no fallback, blocks SDD in this repo's actual current state).

**Checked-positive / no-defect (do not belong in a fix list — noted here
once, in one line each, per the task's instruction, and not carried into
the merged list below):** Finding 3 (full pairwise persona re-check found
no *new* overlap beyond the existing item already in the list), Finding 4
(all 7 personas' prohibition lists are concrete, no hallucination
loophole), Finding 5 (no SCHEMA rule governs persona shape — confirmed,
not a gap), Finding 7 (code-reviewer.md's "Do Not Trust the Report" section
still accurately matches this session's earlier capsule fix), Finding 8
(code-reviewer's distinct `Review Coverage (F-30)` is correctly scoped, not
a missing F-21), Finding 9 (precedent-locator's git-availability
pre-flight is well-designed — directly relevant context for Finding 14,
see reconciliation below), Finding 10 (SCHEMA's Tool Set Tiers are
behaviorally accurate; only the example lists are stale — already captured
by an existing list item), Finding 11 (no hallucination-loophole pattern in
any of the 10 agents), Finding 15 (systematic-debugging trio internally
consistent), Finding 16 (handoffs trio internally consistent), Finding 17
(test-case-management + templates/examples internally consistent), Finding
18 (annotate-guidance templates/examples internally consistent), Finding 19
(devops.md's incident-response cross-reference is accurate).

### Reasoning on Finding 2 (fold vs. standalone)

Finding 2 (flutter-dev and react-native-dev apply identical "every
dependency is a breaking point" reasoning, but only react-native-dev lists
`dependency-audit` in its "Kullanılan Skiller") is real but Phase 9 itself
already qualified it as "minor, low-severity... not a functional gap
(nothing stops an agent from applying `dependency-audit` to a Flutter
project anyway, since `guidance/skill-recommendations.md`'s own trigger
table is persona-independent)." Comparing against the existing list's
lowest-severity items — e.g. the old Low item about the `backend-dev`/
`data-scientist` signal collision, which is a comparable "persona-layer
completeness nit with no functional consequence" — Finding 2 sits at or
below that bar. Per the task's instruction, it is folded into Finding 1's
entry below as a one-line footnote rather than given its own numbered slot.

## Step 2 — Severity placement reasoning for the 5 new items

**Finding 14 (`review-package`'s git dependency) — placed at the top of
High.** The instruction is explicit: judge this by what it does to the
actual, current repository, not a hypothetical one. Phase 0 confirmed this
repo has no `.git` directory. `review-package` (read in full, Phase 9) hard-requires
`git rev-parse --verify --quiet "$rev^{commit}"` to succeed for both a base
and head SHA — this is not optional plumbing, it is Step 4 of
`subagent-driven-development/SKILL.md`'s own mandatory "Per-Task Process"
loop, run once per task and again for the final whole-branch review. There
is no documented fallback anywhere in `subagent-driven-development/SKILL.md`
(read in full) or in `sdd-workspace`/`task-brief` (which only use git
softly, for root-resolution, and degrade to `.` — a materially easier
requirement than `review-package`'s). **Net effect: an entire, real,
frequently-referenced execution methodology (used for Critical Path and
3+-task High Assurance plans) cannot complete a single task cycle in this
repository today.** That is a complete, unconditional failure of a
documented capability, not a partial degradation — ranked above the
existing High items, which are all partial/probabilistic (some tasks
mis-routed, some checkpoints possibly skipped) rather than total.

**Finding 13 (`using-cortex.md`'s nonexistent "execute"/"verify" skill
names) — placed at the bottom of High, not Medium.** Per the instruction's
explicit steer: this diagram lives in the one file every session bootstraps
through first (`CLAUDE.md`'s "Mandatory First Step" reads
`skills/using-cortex/SKILL.md` before anything else). That is a blast-radius
argument for High regardless of how trivial the fix is (two wrong words).
Weighed against that: the diagram is illustrative, not authoritative —
`using-cortex/SKILL.md`'s own "Entry Point" section says routing decisions
"flow from `guidance/orchestrator.md`," and every phase that checked the
*actual* routing/pipeline-skill tables (`workflow-router.md`'s Pipeline
Details, `skill-recommendations.md`'s Pipeline-Bound Skills table) found
them using the correct names (`implement`, `verification-before-completion`)
throughout. So the practical failure mode is narrower than the other High
items: an agent would have to literally try to invoke a skill named
"execute" or "verify" based on this one diagram and fail to find it, rather
than silently proceeding on wrong information the way the Decision Tree or
checkpoint-proxy bugs do. Ranked last within High: real, maximally exposed,
but the softest direct functional consequence of the 7 items in that band.

**Finding 12 (`github/SKILL.md`'s wrong PR template filename) — placed in
Medium, clustered with the other "wrong reference causes silent fallback to
a lesser mechanism" items.** This is a live, always-triggered logic bug
(confirmed: the checked filename never exists, so the branch always falls
through) with a real but modest consequence — every PR opened via this
skill uses a generic inline body instead of the team's actual, correctly-named
template. No data loss, no safety issue, no misrouted process rigor. This
matches the severity profile of the existing Medium items about README's
broken second install path and `bin/cortex.mjs`'s broken `npx cortex`
help text — all three are "a real, currently-live reference is wrong, so a
lesser fallback silently runs instead."

**Finding 6 (Evidence Density never demonstrated filled-in) — placed in
Medium, clustered with `test-references.sh`'s coverage blind spots.** Both
are systemic (span multiple files: 6-10 agents here, an entire checker
script there) and both are currently dormant/soft in impact (no observed
case of an agent actually failing to fill in the F-21 line correctly — the
placeholder tokens are self-explanatory even without a worked example). Not
High: nothing breaks today. Not Low: it spans the majority of the
locator/analyzer agent family, more systemic than the single-file Low items.

**Finding 1 (flutter-dev's wrong `docs/platform-native.md` citation) —
placed in Low, clustered with the persona signal-collision item.** Single
persona, single citation, no functional block (worst case: the agent finds
nothing at the cited doc and proceeds to evaluate the package on its own
merits — no worse off than if the citation didn't exist). Comparable
severity to the existing Low items about stale/undocumented single-file
references.

## Step 3 — Reconciling Phase 9 against Phases 0-7

The task specifically asks about two pairings Phase 8 could not have made
(Phase 9 didn't exist yet):

**Finding 14 vs. Phase 1/3/6's tooling-assumption findings:** Checked all
three. Phase 1's scope (Finding 5, 6, 7, 8, 9 in that phase) was
`geliştirici/scripts/*` specifically (`validate.sh`, `test-references.sh`,
`test-adapters.sh`, `test-hooks.sh`, `build-registry.sh`) — none of those
scripts invoke git in a way that requires real commits, so Phase 1 never
had occasion to surface a git-dependency problem; its silence on this is a
scope boundary, not a missed contradiction. Phase 3's Finding 7 (README's
"clone and link manually" path) is about `bin/cortex.mjs` CLI availability,
an unrelated tooling gap in a different subsystem. Phase 6's External
Reality Check covered plugin manifests, marketplace files, and hook
schemas — not SDD or git tooling at all. **The actual connective tissue is
Phase 0**, which first established "no `.git` directory" as fact and
explicitly flagged its consequence for Phase 4's *audit methodology*
(forcing an mtime fallback for recency). No phase before 9 connected that
same fact to a concretely **broken shipped capability** — Phase 9's Finding
14 is the first to do so. This is not a contradiction of anything Phase
0/1/3/6 said; it's a deeper, later-discovered consequence of a fact already
on the record, reached only once Phase 9 actually opened the SDD scripts
Phase 1 had scoped out.

**Finding 6 vs. Phase 1 Finding 3 (SCHEMA's stale tier example lists):**
Checked directly. Phase 1 Finding 3 is about `core/SCHEMA.md`'s own summary
table (`Tool Set Tiers`) under-listing which agents exist per tier (missing
`code-reviewer`, `test-case-locator`, `thoughts-analyzer`/`thoughts-locator`
from the example columns) — a defect in **one file** (`core/SCHEMA.md`)
about a documentation index. Finding 6 is about **each agent's own file**
having an Output Format template that requires an Evidence Density footer,
but that same agent's own worked Example never modeling it filled in — a
defect distributed across the 6-10 agent files themselves, not in
SCHEMA.md at all. They are thematically adjacent (both are "the
agent-definition layer's documentation is incomplete in some way") but are
independent defects in different files with no shared fix: correcting
SCHEMA.md's example list does nothing for the agents' own Example sections,
and vice versa. Kept as two separate items in the merged list, not merged
into one, cross-referenced to each other for a future fixer's benefit.

No other conflicts were found between Phase 9's findings and Phases 0-7's.

---

## Final consolidated priority list (Phases 0-9 combined, re-ranked)

**High severity**

1. **`subagent-driven-development` cannot complete a single task cycle in
   this repository's current state.** `skills/subagent-driven-development/scripts/review-package`
   (lines 16-21) hard-requires `git rev-parse --verify --quiet "$rev^{commit}"`
   to resolve two real commits; this repo has no `.git` directory (Phase 0).
   No fallback exists anywhere in `subagent-driven-development/SKILL.md` or
   its 3 scripts for this case — contrast `agents/precedent-locator.md`'s
   explicit git-availability pre-flight check (Phase 9 Finding 9, confirmed
   well-designed), which this script does not share. *(Source: Phase 9,
   Finding 14; reconciled against Phase 0/1/3/6 above.)*
2. **`workflow-router.md`'s Decision Tree (lines 99-123) contradicts its own
   Pipeline Table (lines 27-34) and mis-routes real tasks.** Any
   `Composite <= 25, Risk 30-59` task falls through the Tree to Fast Path
   despite failing Fast Path's own `Risk < 30` condition — silently skipping
   review and checkpoints on real-risk work. *(Source: Phase 3, Finding 1;
   corroborated by Phase 5's systemic-pattern Finding 4.)*
3. **The "is a checkpoint active?" rationalization proxy is wrong.**
   `anti-rationalization.md:17` and `verification-before-completion.md:107`
   both use "Risk > 50" to mean "checkpoint active," but real checkpoint
   activation is pipeline-level (Standard+, i.e. `Composite 25-55 AND Risk <
   60`) — a Composite=35/Risk=20 task is Standard Path (checkpoint
   mandatory) but this proxy says "no" and could cause the agent to skip a
   genuinely active checkpoint. *(Source: Phase 5, Finding 2.)*
4. **cortex-kit's Claude Code plugin is missing `.claude-plugin/plugin.json`
   entirely.** `adapters/claude-code/INSTALL.md` twice claims this file
   exists; it doesn't. Confirmed by direct structural comparison against 2
   real, currently-installed Claude Code plugins, both of which have this
   file with the fields cortex-kit's `marketplace.json` incorrectly inlines
   instead. Live load-test was attempted but blocked by the permission
   system as a persistent config change; this finding carries that stated
   residual uncertainty. *(Source: Phase 6, Finding 1.)*
5. **`brainstorming` and `design` have overlapping trigger language, and
   `design` has no hard gate requiring brainstorming even on Critical Path**,
   where `workflow-router.md`'s own skill list includes both. A user request
   like "design how we should build X" satisfies both skills' trigger text
   verbatim. *(Source: Phase 7, Finding 1.)*
6. **`adapters/codex/hooks-codex.json` has `"matcher": "startup"`**, directly
   contradicting `adapters/codex/INSTALL.md:43`'s claim that Codex's hook
   schema "has no matchers field," and contradicting the same doc's
   troubleshooting table's claim that "the `compact` matcher is in
   `hooks-codex.json`" — no such matcher exists in the real file, meaning
   compact-triggered bootstrap re-injection likely doesn't work for Codex
   as documented. *(Source: Phase 6, Finding 2.)*
7. **`using-cortex/SKILL.md`'s own bootstrap diagram (lines 93, 95) names
   two skills that don't exist** — "execute skill" and "verify skill" —
   in the one file every session's bootstrap reads first
   (`CLAUDE.md`/`AGENTS.md`'s "Mandatory First Step"). Real names:
   `implement` and `verification-before-completion`, both used correctly
   everywhere else in the repo. Ranked here on blast radius (maximal
   exposure, every session) despite the softest direct functional
   consequence of this band — the diagram is illustrative; the real routing
   tables elsewhere are correct — and despite the fix being trivial (two
   words). *(Source: Phase 9, Finding 13.)*

**Medium severity**

8. **The "data-integrity" escalation trigger was silently dropped** from
   `workflow-router.md`'s Escalation section during this session's own
   earlier edit — the phrase no longer exists anywhere in the instruction
   layer. Partially mitigated by the Risk>=70 numeric floor likely catching
   most real cases anyway. *(Source: Phase 4, Finding 1.)*
9. **`rules/code-minimalism.md` misattributes its own carve-out to
   `rules/safety.md`**, which contains no trust-boundary/error-handling/
   security/accessibility language at all — both phrases' only matches in
   the whole non-excluded repo are inside `code-minimalism.md` itself.
   *(Source: Phase 1, Finding 1.)*
10. **`code-minimalism.md` states the same 3-tier pipeline mapping two
    different, disagreeing ways** — "Cortex Risk Skoruyla İlişki" (Risk-only:
    ≤30/31-70/>70) vs. "Intensity Floor" (Composite-only: <25/25-75/>75) —
    in the same file. Same file as item 9 above; a future fix should handle
    both in one editing pass. *(Source: Phase 3, Finding 2.)*
11. **`core/SCHEMA.md` contradicts itself**: line 23's compact table still
    says descriptions must "Start with 'When...'" only, while line 36's fuller
    rule (edited earlier this session) allows "When, Before, or After" —
    direct fallout of an incomplete edit within this same session.
    *(Source: Phase 2, Finding A.)*
12. **8 of 29 `SKILL.md` descriptions violate SCHEMA's own trigger-wording
    rules** — 6 are the `ponytail`/`ponytail-*` family (plausibly vendored,
    but no documented exemption exists anywhere in the repo), 2
    (`knowledge-base-update`, `project-context-primer`) are cortex-native
    with no vendoring excuse. *(Source: Phase 2, "Violations found" table.)*
13. **`test-references.sh` has extension/directory coverage blind spots** —
    `.json`/`.cjs`/`.yaml`/`.cmd`/`.ps1` and `hooks/`/`geliştirici/`/`scripts/`
    are entirely unchecked; currently no broken reference exists among what
    it misses, but the gap is real and would silently pass a future break.
    *(Source: Phase 1, Finding 5.)*
14. **10 of 10 agents fail to demonstrate a filled-in "Evidence Density
    (F-21)" footer in their own worked Example**, even the 6 whose Output
    Format template requires one; 2 more show only the literal unfilled
    placeholder text inside their Example. Distinct from item 21 below
    (that one is about `core/SCHEMA.md`'s summary table under-listing which
    agents belong to which tier; this is about each agent's own worked
    example never modeling the F-21 line) — related in theme, independent
    in fix. *(Source: Phase 9, Finding 6; reconciled against Phase 1
    Finding 3 above.)*
15. **`guidance/persona-routing.md` rule 6 uses the same "Risk ≤ 30 (Fast
    Path)" single-metric shorthand** found in 5 other locations — a 6th
    instance of the systemic Composite/Risk simplification pattern.
    *(Source: Phase 5, Finding 4, itself synthesizing Phase 3's registry.)*
16. **`guidance/checkpoints.md`'s "any pipeline + security concern
    discovered" escalation trigger remains an unscored, ambiguous phrase**,
    the same style already fixed elsewhere in `workflow-router.md` this
    session but not here. *(Source: Phase 3, Finding 4 / Phase 5, Finding 3.)*
17. **README's "clone and link manually" install path never establishes the
    `cortex-kit` CLI**, but the very next section ("OpenCode note") assumes
    it exists and instructs `cortex-kit init`. *(Source: Phase 3, Finding 7.)*
18. **`bin/cortex.mjs`'s own `--help` text recommends `npx cortex init/setup/
    status`** — a command form this repo's own `learning-loop.md` already
    proved impossible (npm name collision), fixed in `README.md` but never
    fixed in the CLI's own help text. *(Source: Phase 3, Finding 5.)*
19. **`skills/github/SKILL.md` checks for `.github/PR_TEMPLATE.md`, but the
    real shipped file is `.github/PULL_REQUEST_TEMPLATE.md`.** The check
    always misses (confirmed: the two names never match), so the skill
    always falls through to its own generic inline PR body, even though a
    real, correctly-named team template exists and should take precedence.
    Same severity family as items 17-18 above — a live, wrong reference
    silently triggering a lesser fallback. *(Source: Phase 9, Finding 12.)*
20. **`guidance/checkpoints.md`'s "Is research sufficient?" gate has no
    concrete sufficiency criteria** — self-graded with no checklist, unlike
    the rigorous, concrete evidence table one step later in
    `verification-before-completion/SKILL.md`. *(Source: Phase 5, Finding 1.)*

**Low severity**

21. `skills/research/research-template.md` is a genuine orphan — nothing
    references it, unlike the sibling `design` skill's properly-wired
    template. *(Phase 1, Finding 2.)*
22. `core/SCHEMA.md`'s "Tool Set Tiers" example-agent lists are stale,
    missing `code-reviewer`, `test-case-locator`, and `thoughts-analyzer`/
    `thoughts-locator` from their tiers' example columns. Related to but
    independent of item 14 above. *(Phase 1, Finding 3.)*
23. `license:` frontmatter field is used (`ponytail/SKILL.md`) but
    undocumented in `core/SCHEMA.md`. *(Phase 2, Finding B.)*
24. `validate.sh`'s description-length check counts bytes (`wc -c`), not
    characters — currently dormant (no file both near the 200 boundary and
    containing multi-byte characters), but the logic mismatch is real.
    *(Phase 1, Finding 6.)*
25. `adapters/opencode/plugin.js` cites SDK v1.17.11; the real npm package
    is now at v1.17.13 — unconfirmed whether the API surface changed.
    *(Phase 6, minor note.)*
26. `backend-dev`/`data-scientist` persona signals can both match the same
    `requirements.txt` (ML-serving-API stacks) — already handled by the
    parallel-dispatch rule, just worth an explicit table note. Reconfirmed
    with full-body evidence, no new overlap found in the other 20 persona
    pairs. *(Source: Phase 7, Finding 2; reconfirmed Phase 9, Finding 3.)*
27. **`personas/flutter-dev.md` cites `docs/platform-native.md` for a
    `showDatePicker()` claim that document doesn't contain** — the doc has
    zero Flutter/Dart content. (Footnote: `flutter-dev.md` also omits
    `dependency-audit` from its skill list despite making the identical
    "every dependency is a breaking point" argument `react-native-dev.md`
    uses to justify listing it — a one-line completeness nit with no
    functional consequence, not broken out separately.) *(Source: Phase 9,
    Finding 1, folding in Finding 2.)*
28. `validate.sh`'s adapter check is file-presence-only and cannot catch
    schema-level problems like item 4 above — a reconciliation point for
    trusting the clean baseline too broadly, not a new defect. *(Phase 8
    part (b), reconciliation #2.)*

## Verified-clean, not carried into the list (for completeness)

Phase 9's positive findings, one line each: personas' full pairwise overlap
re-check surfaced nothing new (Finding 3); all 7 personas' prohibition
lists are concrete, no vague hallucination-loophole language (Finding 4);
no SCHEMA rule governs persona shape, confirmed not a gap (Finding 5);
`code-reviewer.md`'s "Do Not Trust the Report" section still accurately
matches this session's earlier capsule fix (Finding 7); `code-reviewer`'s
`Review Coverage (F-30)` is a correctly-scoped distinct mechanism, not a
missing F-21 (Finding 8); `precedent-locator`'s git-availability pre-flight
is well-designed (Finding 9, directly relevant context for item 1 above);
SCHEMA's Tool Set Tiers are behaviorally accurate, only the example lists
are stale (Finding 10, already captured as item 22); no hallucination-loophole
pattern in any of the 10 agents (Finding 11); `systematic-debugging` +
`defense-in-depth` + `root-cause-tracing` are internally consistent
(Finding 15); `handoffs` + its two companions are internally consistent
(Finding 16); `test-case-management` + its 6 templates/examples are
internally consistent (Finding 17); `annotate-guidance`'s templates and
examples are internally consistent (Finding 18); `devops.md`'s
incident-response cross-reference is accurate (Finding 19).

## What changed from Phase 8

- **Added 5 items**: item 1 (High — `review-package`'s git dependency
  blocking SDD, from Phase 9 Finding 14), item 7 (High — `using-cortex.md`'s
  nonexistent skill names, from Phase 9 Finding 13), item 14 (Medium —
  Evidence Density never demonstrated filled-in, from Phase 9 Finding 6),
  item 19 (Medium — `github/SKILL.md`'s wrong PR template filename, from
  Phase 9 Finding 12), item 27 (Low — flutter-dev's wrong `platform-native.md`
  citation, folding in Finding 2, from Phase 9 Finding 1).
- **Renumbered every item** — this is a full re-rank across the combined
  28-item set, not an append. All 23 original Phase 8 items kept their
  original evidence and source citations verbatim; their relative order to
  each other did **not** change (no reason surfaced to reshuffle them
  against each other), but their absolute numbers shifted because of the 5
  insertions above.
- **Added 2 reconciliation notes** (Step 3) connecting Phase 9 to Phases
  0/1/3/6 (the git-tooling-assumption question) and Phase 1 Finding 3 (the
  Evidence-Density-vs-SCHEMA-tier-list question) — both required by the
  brief, both resolved as "related in theme, independent in fix, no
  contradiction."
- **13 of Phase 9's 19 findings did not enter the list** — they were
  checked-positive confirmations (no defect), listed once above for
  completeness per the task's instruction, not carried as fix items.
