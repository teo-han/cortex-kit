---
title: Phase 5 — Anti-Hallucination / Verifiability
date: 2026-07-03
input: 9-phase cortex-kit audit; Phase 0-4 outputs
---

# Phase 5 — Anti-Hallucination / Verifiability

## Files opened this phase

- `guidance/checkpoints.md`, `guidance/anti-rationalization.md` (already read
  in full in Phase 3; re-cited here for the specific findings below)
- `skills/verification-before-completion/SKILL.md` (full read, 139 lines)
- `personas/backend-dev.md` (full read, 223 lines — spot-check of the
  previously-unread `personas/` directory)
- `guidance/persona-routing.md` (full read, 102 lines)
- Repo-wide greps across `core/ guidance/ rules/ personas/ agents/ skills/`
  for ambiguous-quantifier patterns: `as needed`, `if appropriate`, `as
  appropriate`, `sufficient(ly)`, `\bsome \b`

## Verification-gated language / ambiguous quantifiers

Ran broad greps first, then inspected each hit for whether it's a real
finding (vague completion criterion) or a benign use (e.g., a rule that
correctly *forbids* vague language elsewhere, or a low-stakes instruction
where vagueness doesn't gate a decision).

```
$ grep -rniE "as needed|if appropriate|as appropriate" core/ guidance/ rules/ personas/ agents/ skills/
agents/code-reviewer.md:114: "Refer back to it as needed" — benign, re-reading a file, not a completion gate
skills/plan/plan-review-prompt.md:23: flags "add tests as needed" AS a plan FAILURE — this is the rule correctly banning the vague phrase, not using it
skills/plan/SKILL.md:165,173: same — banning the phrase in others' output, not using it
skills/using-git-worktrees/SKILL.md:53: "Skip to Step 2 or Step 3 as appropriate" — branches on conditions stated in the surrounding numbered steps, not a free-floating judgment call
skills/subagent-driven-development/task-reviewer-prompt.md:23: "refer back to it as needed" — benign, same as code-reviewer.md
skills/annotate-guidance/templates/subfolder-architecture.md:47: "<repeat as needed...>" — template placeholder instruction, self-evidently non-gating
```
None of these are real findings — most are either the *opposite* of the
problem (rules correctly banning the phrase in someone else's work) or
genuinely low-stakes.

### Finding 1 — CONFIRMED — `checkpoints.md`'s "After Research" gate has no concrete sufficiency criteria

`guidance/checkpoints.md:12` (Checkpoint Table): `"Is research sufficient?
Any remaining uncertainty?"` and the detail section (lines 42-53) adds:
```
Present:
- Key findings from research
- File:line references for critical code paths
- Any risks or unknowns discovered
- Recommendation: proceed to implementation, or research more?

Go back if: Research revealed that the task is more complex than scored.
```
The *presentation* format is concrete (findings, file:line refs, risks). But
the actual **pass/fail judgment** — "is research sufficient" — has no
checklist, no minimum bar (e.g., "every file the plan will touch was read,"
"the root cause is identified, not just the symptom"), and no requirement
for anything beyond the same agent's own say-so. This is self-graded
completion at exactly the point (a mandatory checkpoint, Standard Path and
above) where independent or checklist-based verification would be
proportionate. Compare to `verification-before-completion/SKILL.md`'s
5-step gate (Identify/Run/Read/Verify/Claim) for completion claims — that
skill has zero ambiguity in what counts as evidence; this checkpoint, one
step earlier in the same pipelines, has none of that rigor for "is research
done."

### Finding 2 — CONFIRMED, high severity — the "checkpoint active?" rationalization-check proxy uses the wrong threshold, and could cause a real active checkpoint to be skipped

Two files state the *identical* rationalization-check row, word for word:

`guidance/anti-rationalization.md:17`:
```
| "We can skip the checkpoint, it's fine" | Is Risk still > 50? | If yes, checkpoint is active. |
```
`skills/verification-before-completion/SKILL.md:107`:
```
- "We can skip the checkpoint, it's fine" -- is Risk still > 50? The
  verification gate *is* the checkpoint; skipping it is the process violation.
```
Both use **"Risk > 50"** as the proxy for "is a checkpoint active." But per
`guidance/checkpoints.md`'s own Checkpoint Table (Phase 3, already
verified), checkpoint activation is keyed to **pipeline level**, not a flat
Risk cutoff: "After Research" is active for "Standard+," and Standard Path's
real definition (`guidance/workflow-router.md`'s Pipeline Table) is
`Composite 25-55 AND Risk < 60` — meaning Standard Path, where the After
Research checkpoint is already mandatory, **explicitly includes tasks with
Risk anywhere from 0 up to 59**, not just Risk > 50.

**Concrete failure scenario:** a task scores Composite = 35, Risk = 20 (e.g.
"new UI feature" per `task-scoring.md`'s own Standard Path example row). This
is squarely Standard Path — After Research checkpoint mandatory. An agent
tempted to skip it consults the rationalization table, asks "Is Risk still >
50?", gets **No** (Risk = 20), and the table's own "If yes, checkpoint is
active" phrasing implies **No means the checkpoint is not active** — leading
the agent to skip a checkpoint that is, per `checkpoints.md`'s actual rule,
mandatory. This is not a hypothetical edge case; it is the common case for
low-risk-but-multi-file Standard Path work, which is a large fraction of
real tasks. This is the single clearest example in this audit of "a numeric
proxy accepted without checking the real components behind it" causing a
concrete, wrong outcome — worse than Finding 1, because it isn't just
under-specified, it's actively **wrong** and both of its two occurrences
agree with each other, so cross-checking one file against the other doesn't
catch it.

### Finding 3 — carried from Phase 3, reframed for this lane — ambiguous escalation trigger

`guidance/checkpoints.md:35`: `"Any pipeline + security concern discovered →
escalate to Critical Path"` has no definition of what qualifies as "a
security concern" — no keyword list, no examples, no minimum bar. Contrast
with the same file's numeric neighbors two lines above it ("new Risk >= 60,"
"new Risk >= 70"), which are unambiguous. This is exactly the "ambiguous
quantifier where a concrete number or list would remove the ambiguity"
pattern Phase 5 is looking for, sitting directly next to two examples of the
fix already applied to sibling rows in the same table.

### Finding 4 — CONFIRMED, systemic pattern — the Composite/Risk compound condition gets re-simplified to a single-metric shorthand in at least 6 separate places, several of which are decision gates

This ties together Phase 3's registry findings with this phase's brief
directly: every restatement below drops the true compound condition
(`Composite < 25 AND Risk < 30` for Fast Path, etc. — see
`workflow-router.md`'s Pipeline Table) down to a single metric, and at least
two of them (Findings 2 above, and this one) are used as actual go/no-go
gates rather than just descriptive color:

1. `workflow-router.md`'s own Decision Tree (Phase 3 Finding 1) — silently
   mis-routes Composite<=25/Risk 30-59 to Fast Path.
2. `code-minimalism.md`'s "Cortex Risk Skoruyla İlişki" section (Phase 3
   Finding 2) — "Risk ≤ 30 (Fast Path)."
3. `code-minimalism.md`'s "Intensity Floor" section (Phase 3 Finding 2) —
   Composite-only, disagreeing with #2 in the same file.
4. `calibration-rules.md`'s Threshold Reference (Phase 3 Finding 3) —
   Composite-only, Risk co-conditions omitted entirely.
5. `anti-rationalization.md:17` / `verification-before-completion.md:107`
   (this phase's Finding 2) — "Risk > 50" as a checkpoint-active proxy,
   demonstrated wrong above.
6. `guidance/persona-routing.md:74-78`, rule 6: `"Risk ≤ 30 (Fast Path) →
   persona'nın verimlilik önerileri öncelikli"` ("Fast Path → the persona's
   efficiency suggestions take priority") — same Risk-only shorthand for
   "Fast Path" found independently in a completely different guidance file,
   governing yet another decision (how strictly a persona's "never do" list
   is enforced).

No single file is "the" bug here — the pattern is that **six different
authors-in-effect** (six different files/sections) each independently
reached for a one-line Risk-only or Composite-only shorthand instead of
citing the compound Pipeline Table, and two of the six shorthands actively
misinform a gating decision. Recommend (for whoever applies fixes later): a
single canonical one-line restatement of "how to tell if a task is Fast
Path" that all six can point to, rather than each re-deriving its own
simplification. This observation is flagged for Phase 8's synthesis as a
cross-cutting theme, not just a per-file nit.

## Self-graded completion

Checked whether the repo's general design relies on independent verification
proportionately. **This is mostly a strength, not a gap**: the "Do Not Trust
the Report" principle (`agents/code-reviewer.md`, reused by
`skills/subagent-driven-development/task-reviewer-prompt.md`) and
`verification-before-completion/SKILL.md`'s evidence-required table
(`"Agent/subagent task complete" → "The reviewer's verdict of PASS... The
agent's own DONE report" is explicitly listed as NOT sufficient`) already
gate self-declared completion behind independent review for anything routed
through SDD. The one place this discipline is missing is Finding 1 above
(the After Research checkpoint's "is it sufficient" judgment, which has no
independent check and no checklist).

## Missing fallback / uncertain-state handling

Spot-checked `verification-before-completion/SKILL.md` (full read) — this
skill explicitly handles the uncertain-state case well: its "Red Flags"
section (lines 77-96) exists specifically to catch hedging language
("should," "probably," "I think," "likely") and forces a stop-and-verify
rather than letting uncertainty pass through as an implicit "good enough."
This is a positive example, not a finding.

Did not find, in the files read this phase, an instruction that only covers
the happy path with a silent gap for the failure/uncertain case — the
skills read this phase (`verification-before-completion`,
`checkpoints`, `anti-rationalization`, `persona-routing`) all have some form
of "if unsure, do X" (e.g., `checkpoints.md`'s "Go back if" rows,
`persona-routing.md` rule 2's explicit "no signal matches → no persona
dispatched" fallback). This check was not exhaustive across all ~90 files in
scope — see Not checked.

## Scope mismatch (description promises vs. body delivers)

Already covered exhaustively for all 29 `SKILL.md` files in Phase 2 (trigger
wording) — no *additional* scope-mismatch defects surfaced this phase beyond
what Phase 1/2 already found and Phase 1's karpathy-fixes batch already
fixed (the `architecture-review` narrow-description issue). `personas/backend-dev.md`
(full read) was checked for this too: its "Uzmanlık Alanları" (expertise
areas) section's claims (API design, DB, auth/security, architecture
patterns, performance) are all backed by concrete, specific content further
down (OpenAPI YAML example, SQL migration example, TDD test skeleton, error
handling pattern, security checklist, "Asla Yapma" never-do list) — no
overpromising found in this one persona file.

## Coverage receipt

- [x] `guidance/checkpoints.md`, `guidance/anti-rationalization.md` — full
      content already read Phase 3, re-analyzed here for this phase's
      specific lens
- [x] `skills/verification-before-completion/SKILL.md` — read in full
- [x] `personas/backend-dev.md` — read in full (1 of 7 personas)
- [x] `guidance/persona-routing.md` — read in full
- [x] Repo-wide ambiguous-quantifier grep sweep across all 6 named
      directories (`core/ guidance/ rules/ personas/ agents/ skills/`)
- [ ] The other 6 of 7 `personas/*.md` files (`designer`, `frontend-dev`,
      `devops`, `flutter-dev`, `react-native-dev`, `data-scientist`) — not
      individually read this phase; `backend-dev.md` was used as a
      representative sample given its length (223 lines) and structural
      similarity (confirmed via Phase 0's file-size listing that all 7
      follow a similar template shape); see Not checked
- [~] Full-repo coverage of "missing fallback/uncertain-state handling" and
      "self-graded completion" — checked in the files opened this phase and
      cross-referenced against Phase 1-4's already-read files, but not
      re-derived fresh against every one of the ~90 remaining files in
      `core/guidance/rules/personas/agents/skills`

## Not checked

- **6 of 7 persona files** (`designer.md`, `frontend-dev.md`, `devops.md`,
  `flutter-dev.md`, `react-native-dev.md`, `data-scientist.md`) were not
  individually read this phase or any prior phase in this audit. This is the
  least-covered category in the entire 9-phase audit — if a future pass
  wants deeper confidence specifically on personas, these 6 are the gap to
  close first.
- A fully exhaustive re-read of all ~90 remaining `skills/`, `agents/`, and
  `rules/` files specifically hunting for ambiguous quantifiers beyond what
  the targeted grep patterns caught (e.g., quantifiers not matching
  `as needed|appropriate|sufficient|some` literally, like "several," "a few,"
  "typically," "usually") was not performed — the grep-first approach
  trades some recall for the ability to actually inspect every hit it did
  find, which was judged the better tradeoff given this phase's time budget
  and the strength of what the targeted sweep already surfaced (Findings
  1-4 above).
- Whether every one of the ~29 skill bodies (beyond their already-checked
  descriptions) contains an unstated happy-path assumption was not checked
  file-by-file; only the 4 files read fresh this phase were examined for
  this specific pattern.
