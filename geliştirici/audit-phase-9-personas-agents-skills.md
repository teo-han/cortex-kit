---
title: Phase 9 — Personas, Agents, Skills (closing Phase 8's coverage gaps)
date: 2026-07-03
input: geliştirici/audit-phase-8-synthesis.md part (a) coverage proof
---

# Phase 9 — Personas, Agents, Skills Deep Read

## Files opened this phase

**Personas (6, full read; `backend-dev.md` re-cited from Phase 5/7, not re-read):**
`personas/designer.md`, `personas/frontend-dev.md`, `personas/devops.md`,
`personas/flutter-dev.md`, `personas/react-native-dev.md`,
`personas/data-scientist.md`

**Agents (10, full read — Phase 1 only checked frontmatter):**
`agents/codebase-locator.md`, `agents/codebase-analyzer.md`,
`agents/pattern-finder.md`, `agents/integration-scanner.md`,
`agents/precedent-locator.md`, `agents/test-case-locator.md`,
`agents/thoughts-locator.md`, `agents/thoughts-analyzer.md`,
`agents/web-search-researcher.md`, `agents/code-reviewer.md`

**Skills (full read):**
`skills/github/SKILL.md`, `skills/systematic-debugging/SKILL.md`,
`skills/systematic-debugging/defense-in-depth.md`,
`skills/systematic-debugging/root-cause-tracing.md`,
`skills/incident-response/SKILL.md`, `skills/handoffs/SKILL.md`,
`skills/handoffs/create-handoff-template.md`,
`skills/handoffs/resume-handoff-checklist.md`, `skills/implement/SKILL.md`,
`skills/using-cortex/SKILL.md`,
`skills/subagent-driven-development/SKILL.md` (main body — its two prompt
files were already read pre-Phase-0 and are cited, not re-read),
`skills/subagent-driven-development/scripts/sdd-workspace`,
`skills/subagent-driven-development/scripts/task-brief`,
`skills/subagent-driven-development/scripts/review-package`,
`skills/test-case-management/SKILL.md`,
`skills/test-case-management/templates/test-case.md`,
`skills/test-case-management/templates/feature-meta.md`,
`skills/test-case-management/templates/coverage-map.md`,
`skills/test-case-management/templates/regression-suite.md`,
`skills/test-case-management/examples/auth-flow.md`,
`skills/test-case-management/examples/order-placement.md`,
`skills/annotate-guidance/templates/root-architecture.md`,
`skills/annotate-guidance/templates/subfolder-architecture.md`,
`skills/annotate-guidance/examples/dotnet-clean-arch.md`,
`skills/annotate-guidance/examples/nodejs-monorepo.md`

**Cross-reference documents (re-read/grepped for verification):**
`docs/platform-native.md` (re-checked for Flutter content),
`.github/PULL_REQUEST_TEMPLATE.md` (existence check only),
`guidance/task-scoring.md`, `guidance/cost-awareness.md`,
`guidance/agent-selection.md`, `core/SCHEMA.md`,
`skills/test-driven-development/SKILL.md` (all already read in full in
earlier phases, re-cited for cross-checks, not re-opened)

---

## Part (a) — Persona findings

### Finding 1 — CONFIRMED — `flutter-dev.md` cites `docs/platform-native.md` for a claim that document does not contain

`personas/flutter-dev.md:90-92` ("Asla Yapma"):
```
- pub.dev'den native platform feature'ı karşılayan paket eklemek
  (`docs/platform-native.md`'ye bak — örn. tarih seçici için
  `showDatePicker()` Material widget'ı yeterliyse paket ekleme).
```
Direct check of the cited document:
```
$ grep -niE "flutter|dart|showDatePicker" docs/platform-native.md
(no output)
```
`docs/platform-native.md` (read in full) covers HTML elements, CSS, browser
JS APIs, Swift/SwiftUI, Node.js stdlib, Python stdlib, and Database
patterns — it has **zero** Flutter, Dart, or `showDatePicker()` content.
`flutter-dev.md` cites this file by name for a specific, named example that
the file simply does not contain. An agent following this persona and
opening the cited doc to check "is there a native alternative" would find
nothing for Flutter at all, undermining the persona's own instruction to
"look here first."

### Finding 2 — checked, minor — `flutter-dev` and `react-native-dev` apply identical reasoning but only one cites `dependency-audit`

Both personas' own bodies state the same principle almost verbatim:
`flutter-dev.md:77-78` ("Standartlar"): *"`pubspec.yaml` bağımlılıkları
minimum tut — her bağımlılık bir kırılma noktası."* ("keep pubspec.yaml
dependencies minimal — every dependency is a breaking point").
`react-native-dev.md:107-108`: *"`package.json` bağımlılıkları minimum —
her bağımlılık native kırılma noktası olabilir."* (same claim, "native
breaking point").

Yet only `react-native-dev.md`'s "Kullanılan Skiller" list includes
`dependency-audit` (*"native bağımlılıklar kırılma riski yüksek, periyodik
audit"*); `flutter-dev.md`'s skill list (5 items: `test-driven-development`,
`rules/code-minimalism.md`, `architecture-review`, `knowledge-base-update`,
`systematic-debugging`) omits it entirely, despite making the identical
"every dependency is a breaking point" argument in its own Standartlar
section. Minor, low-severity — both personas' actual guidance content is
otherwise sound; this is a one-line omission, not a functional gap (nothing
stops an agent from applying `dependency-audit` to a Flutter project
anyway, since `guidance/skill-recommendations.md`'s own trigger table is
persona-independent).

### Finding 3 — full pairwise re-check (7×6/2 = 21 pairs) — Phase 7's finding is confirmed as the only real overlap

Redid the pairwise comparison with all 7 persona bodies now read in full
(Phase 7 had only `backend-dev.md`). Checked every persona against
`persona-routing.md`'s Signal Table and "Never route for" column:

- **designer × frontend-dev**: signals can co-occur (a CSS+component task);
  neither's "Never route for" column excludes the other's territory — this
  is intentional complementary dispatch per `persona-routing.md` rule 1
  ("İkisi dışlayıcı değil, tamamlayıcı"), not an overlap bug.
- **frontend-dev × flutter-dev / react-native-dev**: mutually exclusive tech
  stacks (React/Vue web vs. Dart/Flutter vs. RN) — the `package.json` signal
  is disambiguated by dependency content (`react-native` present or not);
  clean in practice.
- **backend-dev × data-scientist**: **confirmed, the same finding as Phase
  7** — both signal on `requirements.txt`, differentiated only by which
  libraries it lists (Django/FastAPI vs. pandas/sklearn/torch). A
  FastAPI-serving-an-ML-model stack satisfies both. Reading both personas'
  full bodies now confirms their actual expertise is genuinely
  **complementary, not redundant** (backend-dev: API/DB/auth layer;
  data-scientist: model/training/reproducibility layer) — strengthens
  Phase 7's "mitigated by parallel dispatch" conclusion rather than
  overturning it.
- **backend-dev × devops**: `devops`'s "Never route for" column explicitly
  excludes "data-model decisions" — read as devops correctly deferring
  schema/data-model calls to backend-dev. A clean, intentional boundary.
- **flutter-dev × react-native-dev**: disjoint frameworks solving the same
  problem; a project is essentially never both. Bodies confirm disjoint
  technical vocabulary (Riverpod/Bloc/platform-channels vs.
  Redux/Zustand/Metro/bridge) — no redundancy risk.
- **devops × flutter-dev/react-native-dev**: can co-occur for "add CI to my
  Flutter app" — legitimate complementary dispatch (devops: pipeline
  mechanics; mobile persona: platform-specific build/test steps), not a
  bug.
- All other 15 pairs: no signal overlap found (disjoint file/keyword
  signals per `persona-routing.md`'s table).

**Conclusion: reading the remaining 6 personas surfaced no new overlap
beyond Phase 7's Finding 2.** That finding stands, now with stronger
evidence (full-body comparison, not just the signal-table row).

### Finding 4 — positive, no defect — every persona's "Asla Yapma" list is concrete, not vague

Applying Phase 5's hallucination-loophole lens to all 6 newly-read personas'
prohibition lists (46 total items across designer, frontend-dev, devops,
flutter-dev, react-native-dev, data-scientist): every single item names a
specific, checkable pattern (e.g. `!important`, `setTimeout` state sync,
missing event-listener cleanup, `any` type, hardcoded secrets, `latest`
Docker tag, `setState` for shared state, unguarded `BuildContext` after an
async gap, blind `df.fillna(0)`, target leakage before train/test split).
**None** of the 46 items is a vague, unfalsifiable prohibition of the kind
Phase 5 found in the guidance layer (e.g. "any pipeline + security concern
discovered"). This is a genuine strength of the persona layer worth stating
explicitly rather than passing over silently.

### Finding 5 — reconfirmed, no defect — no SCHEMA rule governs persona file shape

Re-checked (already established in Phase 2): `grep -n "Persona" core/SCHEMA.md`
returns no output. Personas correctly have no frontmatter and no shape rule
to comply with — confirmed again with all 7 bodies now read; none of the 6
newly-read personas has frontmatter either (all start directly with a
Turkish HTML comment block, matching `backend-dev.md`'s pattern).

---

## Part (b) — Agent findings

### Finding 6 — CONFIRMED, systemic — the "Evidence Density (F-21)" footer is inconsistently templated, and zero agents demonstrate it filled-in

The brief asked to confirm whether a prior finding ("only 6 of 10 have it")
still holds. Re-verified directly against all 10 full bodies:

**Output Format template includes "### Evidence Density (F-21)":**
`codebase-locator` (line 76), `codebase-analyzer` (67), `precedent-locator`
(81), `test-case-locator` (66), `thoughts-locator` (93),
`thoughts-analyzer` (67) — **exactly 6 of 10**, confirming the prior "6 of
10" figure is still accurate.

**Template omits it, but the worked Example adds it anyway (2 agents,
previously uncounted nuance):** `pattern-finder` (Output Format ends at "No
Pattern Found", no F-21 line — but its Example, lines 121-122, adds
`### Evidence Density (F-21)` anyway) and `integration-scanner` (same
pattern: Output Format has no F-21 line; Example, lines 102-103, adds it).

**Correctly has no F-21 by design (different output shape):**
`web-search-researcher` (URL-based findings, not file:line evidence-density
— appropriately different) and `code-reviewer` (uses its own distinct
`## Review Coverage (F-30)` metric instead — see Finding 8).

**New finding this phase, deeper than the prior "6 of 10" count**: of the 6
agents whose template *does* include Evidence Density, **not one** of their
own worked Examples demonstrates a filled-in version. Checked all 6:
`codebase-locator`'s example ends at "### Ecosystem\nJS/TS" with no F-21
line at all; `codebase-analyzer`'s ends at "### Unresolved\nnone" with none;
`precedent-locator`'s, `test-case-locator`'s, and `thoughts-locator`'s
examples all likewise omit it entirely. And the 2 agents that DO show the
line in their example (`pattern-finder`, `integration-scanner`) show only
the **literal unfilled placeholder text** — `Evidence: <N> file:line refs
across <M> files | Open questions: <list|none> | Suggested next:
<agent|skill>` — copy-pasted verbatim rather than synthesized with real
numbers the way every other part of those same examples is (e.g.
`pattern-finder`'s example fills in real category counts but leaves the
Evidence Density line as bare template tokens).

**Net result: 10 of 10 agents fail to model what a correctly-filled Evidence
Density footer looks like**, even the 6 whose format requires one. An
implementer or subagent author copying "the example" as a guide has no
worked reference for this specific field anywhere in the repo.

### Finding 7 — CONFIRMED, positive — `agents/code-reviewer.md`'s full "Do Not Trust the Report" section still accurately matches Fix 10's capsule

Read `code-reviewer.md:18-31` in full (only 3 lines were spot-checked in
Phase 4). Full text:
```
The implementer's report describes the work as the implementer believed it
to be. Your job is to verify that belief against the diff and the codebase:
- If the report says "criterion X satisfied at foo.ts:42", open that
  location and confirm it does what X requires.
- If the report says "no tests needed, risk is low", check the risk score
  and decide yourself.
- If the report says `DONE` but the diff is empty or touches unrelated
  files, that is a failed review regardless of the status word.
A review that restates the report has added nothing. You are being
independent, not adversarial.
```
Compared against `skills/subagent-driven-development/task-reviewer-prompt.md`'s
"Fix 10" capsule (applied earlier this session): *"...verify each cited
claim against its exact `file:line` in the diff/codebase (don't accept 'no
tests needed' or a `DONE` status at face value) rather than restating it. A
review that merely restates the report has added nothing."* Every element
of the capsule (verify-against-file:line, the "no tests needed" example,
the `DONE`-status example, and the closing "restates the report has added
nothing" line — nearly verbatim) is still accurately represented in the
canonical source. **Confirmed no drift; the capsule remains an accurate
compression of its cited source.**

### Finding 8 — checked, positive — `code-reviewer`'s `Review Coverage (F-30)` is a distinct, correctly-scoped mechanism, not a missing F-21

`code-reviewer.md:90-94`:
```
## Review Coverage (F-30)
**Reviewed**: <n>/<total> changed files, <k> hunks
**Unreviewed**: <list of files NOT examined, or "none">
[reads-the-diff counts, not a fabricated % — the Unreviewed list lets the
author knowingly accept coverage gaps]
```
This is a different, appropriately-scoped metric for a different job
(review coverage vs. research evidence-density) with its own ID (F-30, not
F-21) — a correct design choice, not an oversight. Noted since Phase 1
Finding 3 already flagged `code-reviewer` as missing from SCHEMA's Analyzer
tier example list; this confirms the agent itself is well-designed even
though SCHEMA's documentation of it is stale.

### Finding 9 — checked, positive — `precedent-locator`'s git-availability pre-flight is directly relevant to this repo's actual state

`agents/precedent-locator.md:18-30` ("Pre-flight: Git Availability Check")
explicitly runs `git rev-parse --is-inside-work-tree` before any git
command and, on failure, falls back to consulting
`guidance/learning-loop.md` and `thoughts/` only, **never retrying git**.
Given Phase 0's confirmed finding that this exact repo has no `.git`
directory, this agent is the **one component in the entire repo that
correctly anticipates and handles that exact condition**. Contrast with
Finding 14 below (`review-package`), which does not.

### Finding 10 — checked, positive — SCHEMA's Tool Set Tiers are behaviorally accurate (only the example lists are stale, per Phase 1)

Cross-checked each agent's actual body logic against its tier: all 4
Locator-tier agents (`codebase-locator`, `integration-scanner`,
`test-case-locator`, `thoughts-locator`) genuinely never read file content
for interpretation — confirmed by their own explicit rules ("Never read
file contents to analyze them," "Grep-only depth," "Read frontmatter only,"
"Discover, don't analyze"). All 4 Analyzer-tier agents (`codebase-analyzer`,
`pattern-finder`, `thoughts-analyzer`, `code-reviewer`) genuinely read and
interpret content. `precedent-locator`'s bash use is exclusively read-only
git. `web-search-researcher` is the only non-isolated, web-capable agent.
**No agent's actual behavior contradicts its documented tier** — Phase 1's
finding (stale example-agent lists in the tier table) stands as the only
defect here; the tier assignments themselves are accurate.

### Finding 11 — checked, positive — no hallucination-loophole pattern found in any of the 10 agent bodies

Applying Phase 5's lens across all 10: every agent explicitly instructs
"never guess," "cite real paths only... do not invent plausible-looking
paths," "if a search returns nothing, say 'no matches'," and provides an
explicit `UNRESOLVED`/"none found" state for every output format. No vague
quantifier governing a real decision was found (the one soft number,
`precedent-locator`'s "cap at ~10," is an explicit non-binding ranking cap,
not a gating decision). This is a consistently well-designed layer.

---

## Part (c) — Skill findings + cross-consistency with (a)/(b)

### Finding 12 — CONFIRMED — `skills/github/SKILL.md` cites a PR template filename that doesn't match what's shipped

`skills/github/SKILL.md:193` and `:219` both reference
`` `.github/PR_TEMPLATE.md` ``. Checked what actually exists:
```
$ ls .github/*.md
.github/PULL_REQUEST_TEMPLATE.md
```
The real, shipped file is named `PULL_REQUEST_TEMPLATE.md` (the standard
GitHub-recognized name) — not `PR_TEMPLATE.md`. Since the skill's own logic
is "if `.github/PR_TEMPLATE.md` doesn't exist, use the inline template
below," and that exact filename will never exist (a differently-named file
does), the skill will **always** fall through to its own generic inline PR
body template, even though this repo already ships a real, correctly-named
team template that should take precedence. This is a genuine, currently-live
defect (not hypothetical) — confirmed the mismatch causes the "check if it
exists" branch to always take the wrong path today.

### Finding 13 — CONFIRMED — `using-cortex/SKILL.md`'s own bootstrap diagram names two skills that don't exist

`skills/using-cortex/SKILL.md:93,95` (the "Skill-Check Workflow" diagram,
part of the file loaded into **every session** via `CLAUDE.md`/`AGENTS.md`'s
bootstrap):
```
├─ ready to build? ───► execute skill
└─ needs verification?► verify skill
```
Checked:
```
$ ls skills/ | grep -iE "^execute$|^verify$"
(no output)
```
Neither `skills/execute/` nor `skills/verify/` exists. The real,
corresponding skills are `implement` (execution) and
`verification-before-completion` (verification) — both of which are used
correctly, by their real names, everywhere else in this repo (`workflow-router.md`'s
Pipeline Details, `skill-recommendations.md`'s Pipeline-Bound Skills table,
`implement/SKILL.md` and `verification-before-completion/SKILL.md`
themselves). This specific diagram, in the one file every session bootstrap
loads first, is the only place in the repo using the wrong, non-existent
names for these two skills.

### Finding 14 — CONFIRMED, high relevance to this repo's actual state — `review-package`'s hard git dependency has no fallback, unlike `precedent-locator`'s

Read `skills/subagent-driven-development/scripts/review-package` in full.
Lines 16-21:
```bash
for rev in "$base" "$head"; do
  if ! git rev-parse --verify --quiet "$rev^{commit}" >/dev/null; then
    printf 'error: not a valid commit: %s\n' "$rev" >&2
    exit 1
  fi
done
```
This requires two real, resolvable git commits — inherent to the script's
purpose (building a diff between two SHAs is meaningless without git
history). Given Phase 0's confirmed finding that **this exact repository has
no `.git` directory**, running `review-package` here today would produce
`error: not a valid commit: <sha>` — a misleading message (it implies the
SHA name was wrong, not that there is no git repository at all to resolve
it against). Compare to `agents/precedent-locator.md` (Finding 9), which
explicitly checks git availability first and gives an accurate, honest
fallback message. **Neither `review-package` nor
`subagent-driven-development/SKILL.md` (read in full; no mention of git
being optional or any non-git fallback anywhere in the file) anticipates
this.** `sdd-workspace` and `task-brief` (also read in full) both use a
softer `git rev-parse --show-toplevel 2>/dev/null || echo .` pattern for
locating the repo root only — they don't fail on non-git, but they don't
need real commits either, so this doesn't extend to `review-package`'s
harder requirement. **Practical consequence: subagent-driven-development,
as currently written, cannot complete a single task cycle in this exact
repository** — the ledger's own required fields (`Base SHA`, `Commits: [sha
range]`) and the mandatory per-task review package both assume git exists.

### Finding 15 — checked, positive — `systematic-debugging` + `defense-in-depth` + `root-cause-tracing` are a tightly consistent trio

All three cross-reference each other correctly and without drift:
`systematic-debugging/SKILL.md` Phase 4 correctly hands off to
`root-cause-tracing.md` when the failing line isn't the guilty line, and to
`defense-in-depth.md` after the fix; `root-cause-tracing.md`'s Step 4
correctly points to `defense-in-depth.md` Layer 1 for boundary-value fixes;
`defense-in-depth.md`'s opening correctly frames itself as "the final step
of `systematic-debugging`." The RED-GREEN handoff to
`test-driven-development` (Phase 4, "Apply the RED step") was cross-checked
against `test-driven-development/SKILL.md` (already read in full, Phase 5)
and is consistent — no threshold or terminology drift found.

### Finding 16 — checked, positive — `handoffs` + its two companion files are exactly consistent

`skills/handoffs/SKILL.md`'s 7 CREATE-mode sections (Tasks, Critical
References, Recent Changes, Learnings, Artifacts, Action Items, Other
Notes) match `create-handoff-template.md`'s section order and headings
exactly. The RESUME-mode 8-step procedure in `SKILL.md` matches
`resume-handoff-checklist.md`'s 8 steps one-to-one, including the identical
"F-37" ID for the comprehension self-check and the identical
"C-HANDOFF-RESUME-VALIDATION" audit citation in both files. No drift found.

### Finding 17 — checked, positive — `test-case-management` and its 6 templates/examples are exactly consistent

`SKILL.md`'s Phase 1/Phase 2 field lists match their respective templates
field-for-field: `_meta.md`'s described fields (routes, endpoints, scope
decisions, domain context, test data requirements, checkpoint history)
match `templates/feature-meta.md`'s actual structure and the
`examples/auth-flow.md`... (actually the meta example wasn't separately
named — the `feature-meta.md` template's own worked content doubles as the
example). `templates/test-case.md`'s frontmatter fields
(`id/title/feature/priority/type/status/tags/generated_at_commit`) match
both `examples/auth-flow.md` and `examples/order-placement.md` exactly.
`templates/regression-suite.md`'s smoke/full-regression/gaps structure
matches `SKILL.md`'s Step 2.5 description. `templates/coverage-map.md`'s
7 sections match `SKILL.md`'s description of what the coverage map
aggregates. No inconsistency found anywhere in this 7-file family.

### Finding 18 — checked, positive — `annotate-guidance`'s templates and examples are consistent

`templates/root-architecture.md`'s "≤ ~80 lines" guidance and
`templates/subfolder-architecture.md`'s "≤100 lines" guidance are both
respected by their corresponding worked examples
(`examples/dotnet-clean-arch.md` is 58 lines; `examples/nodejs-monorepo.md`
is 58 lines) — both comfortably under their respective caps. Both examples
follow their template's exact section structure (Overview/Architecture/
Commands/Business Context/Cross-Cutting Conventions). No drift found.

### Finding 19 — checked, positive — `devops.md`'s incident-response cross-reference is accurate

`personas/devops.md`'s Runbook example, Step 1: *"[ ] Incident declare et
(incident-response skill)"* — checked against
`skills/incident-response/SKILL.md`'s actual Step 1, "Declare and Classify
the Incident." The persona's cross-reference correctly names the real first
step of the real skill. Consistent.

---

## Coverage receipt (this phase's assigned scope, per Phase 8 part (a))

- [x] `personas/designer.md`, `frontend-dev.md`, `devops.md`, `flutter-dev.md`,
      `react-native-dev.md`, `data-scientist.md` — all 6 read in full
- [x] `personas/backend-dev.md` — re-cited from Phase 5/7 (not re-read, per
      the brief's explicit instruction)
- [x] Full pairwise persona overlap (21 pairs) — completed, see Finding 3
- [x] All 10 `agents/*.md` — full bodies read (frontmatter already covered
      Phase 1)
- [x] `agents/code-reviewer.md`'s full "Do Not Trust the Report" section —
      read in full, cross-checked against Fix 10's capsule
- [x] Evidence Density (F-21) footer presence across all 10 agents —
      re-verified with more precision than the prior "6 of 10" figure
- [x] `core/SCHEMA.md`'s Tool Set Tiers vs. actual agent behavior — cross-checked
- [x] `skills/github/SKILL.md` — read in full
- [x] `skills/systematic-debugging/SKILL.md` + both companions — read in full
- [x] `skills/incident-response/SKILL.md` — read in full
- [x] `skills/test-case-management/SKILL.md` + all 4 templates + both
      examples — read in full
- [x] `skills/handoffs/SKILL.md` + both companions — read in full
- [x] `skills/implement/SKILL.md` — read in full
- [x] `skills/subagent-driven-development/SKILL.md` + all 3 scripts — read
      in full (its 2 prompt files were already read pre-audit and are cited,
      not re-read, consistent with the brief's framing)
- [x] `skills/using-cortex/SKILL.md` — read in full
- [x] `skills/annotate-guidance/templates/*.md` (2) and `examples/*.md` (2)
      — read in full
- [x] `docs/platform-native.md` — re-checked (closes the gap Phase 8 flagged
      as having fallen through in Phases 3/6)

## Not checked

- **`skills/subagent-driven-development/implementer-prompt.md` and
  `task-reviewer-prompt.md`** were not re-read this phase — both were read
  in full earlier in this session (before this 9-phase audit began) and are
  cited from memory of that reading (confirmed still accurate via the
  cross-check in Finding 7, which quotes `task-reviewer-prompt.md`'s current
  capsule text correctly). If a future pass wants a fully independent
  re-verification, these 2 files should be re-opened fresh.
- **`skills/subagent-driven-development/scripts/*`'s actual execution** —
  read for logic only; none of the 3 scripts was actually executed this
  phase to observe real output (e.g., running `review-package` against two
  fake SHAs to see the literal error text). Finding 14's conclusion rests on
  reading the script's logic and cross-referencing Phase 0's confirmed
  no-git finding, not on an observed live failure.
- **Whether any other skill bodies beyond this phase's assigned list
  reference `execute`/`verify` as skill names** (Finding 13's pattern) — not
  swept repo-wide; only `using-cortex/SKILL.md` was checked since it was in
  this phase's explicit scope. A `grep -rn "execute skill\|verify skill"`
  across the full repo was not run; if this phrasing appears elsewhere, it
  would strengthen Finding 13 further.
- **`.github/PR_TEMPLATE.md` vs `PULL_REQUEST_TEMPLATE.md`** — only checked
  for existence and naming; the actual *content* of
  `.github/PULL_REQUEST_TEMPLATE.md` was not compared against
  `github/SKILL.md`'s inline fallback template to see how different the two
  bodies are, since the finding (wrong filename, so the real file is never
  even reached) doesn't depend on that comparison.

## Updated coverage table (personas/agents/skills only, superseding Phase 8's rows for these 3 categories)

| Category | Phase 8 status | Phase 9 status |
|---|---|---|
| `personas/` | 1 of 7 read (`backend-dev.md` only) | **7 of 7 read.** Full pairwise overlap check completed (21 pairs). 2 new findings (Findings 1-2), 1 overlap re-confirmed (Finding 3), 2 positive confirmations (Findings 4-5). |
| `agents/` | 10/10 frontmatter checked; 0/10 bodies read | **10 of 10 bodies read in full.** 1 systemic finding (Finding 6, Evidence Density), 4 positive confirmations (Findings 7-11). |
| `skills/` (bodies) | ~11 of 56 files fully or partially read | **+22 more files read in full this phase** (github, systematic-debugging trio, incident-response, handoffs trio, implement, using-cortex, subagent-driven-development main body + 3 scripts, test-case-management + 6 templates/examples, annotate-guidance 4 templates/examples). 3 new findings (Findings 12, 13, 14), 5 positive confirmations (Findings 15-19). Remaining unread: `skills/plan/SKILL.md` full body (only grepped in Phase 3), `skills/design/SKILL.md` full body (only partially read in Phase 7), `skills/code-review/SKILL.md` full body (only grepped sections across Phases 1/3), and template/example files under `skills/research/`, `skills/design/`, `skills/brainstorming/`, `skills/plan/`, `skills/code-review/`. |
