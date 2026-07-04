---
name: code-review
description: "When you need to review code changes, use this skill for structured review with severity classification and evidence-based feedback before merging."
---

# Code Review

## Purpose

Examine a change for correctness, quality, and risk before it merges -- with
the same skeptical rigor as `verification-before-completion`, applied to
someone else's (or your own past) code rather than to a completion claim.
Review is where unverified assumptions, spec drift, and pattern violations get
caught before they become tomorrow's bugs.

This skill runs in **two modes** depending on who is doing the review and
where the change came from. Determine your mode first.

## Determine Your Mode

```
Are YOU the reviewer of an already-written change?
  NO  -> REQUESTING mode. You have a change and want it reviewed; dispatch
         a reviewer and handle the feedback.
  YES -> REVIEWING mode. You have been asked to review a change (by the
         orchestrator, a pipeline phase, or a user); perform the review.
```

The two modes share the same standard of evidence -- every issue cited with
`file:line`, every verdict justified -- but the actions differ. REQUESTING
mode produces a review package and dispatches a subagent; REVIEWING mode
decomposes the diff and analyzes it directly.

Her iki mod da Vibe'ın pre-commit checklist'indeki somut komutları kullanır —
soyut "security/performance" maddelerine somut karşılık.

---

## REQUESTING Mode

You have a change (your own, or a task you orchestrated) and need it reviewed
before merge. You do not review it yourself in this mode -- you prepare the
evidence and hand it to a fresh-context reviewer, then handle the verdict.

### Step 1 -- Get the diff

Capture the exact change range. Record the base and head SHAs:

```bash
git log --oneline <base>..<head>
git diff --stat <base> <head>
```

The base is the merge target (main, or the branch point). The head is the
last commit of the change. Without a precise range the reviewer sees either
too little (missing context) or too much (unrelated commits) -- both ruin the
review.

### Step 2 -- Generate the review package

Build a single file the reviewer can read once, containing the commit list,
changed-file summary, and the full diff with context:

```bash
scripts/review-package <base-sha> <head-sha>
```

This writes the review package and prints its path. The package is the
reviewer's complete view of the change -- it does not run git itself, does not
re-derive the diff, and reads only this file plus the codebase for surrounding
context. Passing a prepared package (not pasted diff text) is what keeps the
reviewer's context clean and its attention on the change.

### Step 3 -- Dispatch the code-reviewer subagent

Dispatch a fresh-context subagent using
`skills/code-review/reviewer-prompt.md` as its instructions. Pass it **paths,
not contents**:

- the review package path,
- the spec the change should satisfy (plan, design, or task brief path),
- the risk score (sets review depth, per `guidance/review-selection.md`).

Do **not** pre-judge ("this looks good, just confirm"), do **not** paste the
implementer's self-report into the prompt, do **not** paste session history.
Pre-judging anchors the reviewer toward your conclusion; pasting the report
turns the review into "confirm the claim" instead of "verify the diff." See
the reviewer prompt's construction rules -- they exist because these mistakes
are the most common cause of useless reviews.

### Step 4 -- Evaluate the feedback

When the reviewer returns, apply `skills/code-review/receiving-review-guide.md`
to handle the feedback with technical rigor. In particular:

- Verify each issue the reviewer raises before acting on it -- reviewers can
  be wrong, and acting on an unverified review note is the mirror of acting on
  an unverified completion claim.
- Push back where the reviewer is wrong, with evidence; agree where right,
  without performative language.
- Distinguish critical/important issues (must fix before merge) from
  suggestions/discussion (can merge, address later).

REQUESTING mode does not end at "reviewer responded." It ends when the change
either merges with all critical/important issues resolved, or is explicitly
blocked with a stated reason.

---

## REVIEWING Mode

You are the reviewer. You have a change (as a review package, a diff, or a
PR) and a spec it should satisfy. Your job is to produce an evidence-based
review document with a clear verdict.

### Step 1 -- Read the diff and the spec

Read the review package once. Read the spec (plan/design/brief) it should
satisfy. Note the risk score -- it sets your depth (see Integration below).
Before decomposing, form an honest one-sentence summary of what the change
claims to do, so you can later check whether it actually does that.

### Step 2 -- Decompose the change into reviewable areas

Break the diff into independent areas, each reviewable on its own:

- spec compliance (does it do what was asked, and only that?),
- correctness of new logic,
- tests (coverage, behavior vs. implementation, failure paths),
- edge cases and error handling,
- pattern adherence (does it follow neighboring conventions?),
- risk-gated concerns (security, performance, rollback) for Risk > 70.

Decomposing prevents the common failure where a reviewer gets distracted by
clean formatting in one area and never checks correctness in another. Each
area gets its own pass.

Her area için somut kontrol komutları (Vibe pre-commit checklist'inden
adapte — soyut "security" maddesine somut karşılık):

#### 🔴 Kritik alan kontrolleri (bunlar varsa merge yok)

- Hardcoded secret, API key, password, token:
  ```bash
  git grep -i "password\|secret\|api_key\|token" -- '*.ts' '*.js' '*.py' '*.env'
  ```
- SQL injection vektörü — raw query + user input (diff'te `execute(` /
  `query(` + string interpolation ara).
- Authentication/authorization bypass riski.
- Testler geçiyor mu:
  ```bash
  npm test || pytest || make test
  ```
- Build kırılıyor mu:
  ```bash
  npm run build || cargo build || go build ./...
  ```
- Başka modülleri kıran breaking change (callers'ı `codebase-locator` ile
  bul, etkilenen her caller'ı not et).

#### 🟡 Önemli alan kontrolleri (düzelt veya bilinçli geç)

- Yeni public fonksiyon/endpoint'in JSDoc/tipi var mı?
- Hata yönetimi — try-catch, error boundary, 404/500 handling.
- Debug log kalmış mı:
  ```bash
  # run the check command from `rules/code-hygiene.md` §2 against the changed files
  ```
- Yeni env variable varsa `.env.example`'a eklendi mi?
- TODO/FIXME bırakıldı mı (bilinçliyse ticket numarası ekle):
  ```bash
  git grep -nE "TODO|FIXME|XXX|HACK" -- '*.ts' '*.js' '*.py'
  ```
- Yeni bağımlılık güvenlik kontrolü:
  ```bash
  npm audit || pip-audit || cargo audit
  ```
- Code coverage düştü mü (mevcut baseline ile karşılaştır).

#### 🔵 Kalite alan kontrolleri (mükemmel kod için)

- Fonksiyon isimleri ne yaptıklarını anlatıyor mu?
- Bir fonksiyon birden fazla şey yapıyor mu? (bölmeli — `rules/code-quality.md`)
- Kod kopyalandı mı? (3+ tekrar → extract, `rules/code-quality.md`)
- Magic number/string var mı? (constant'a extract).
- Tip kullanımı yeterince katı mı? (`any` / `object` / unchecked cast var mı).

### Step 3 -- Dispatch parallel investigation

For changes above Risk 20 (i.e., anything past "No review" in
`guidance/review-selection.md`), dispatch the locator/analyzer agents in
parallel to gather context the diff alone doesn't show:

- **`codebase-locator`** -- find where the changed symbols are defined and
  called, so you can judge impact beyond the diff's 10-line context.
- **`codebase-analyzer`** -- understand how the touched modules work, so you
  can tell whether the change breaks an invariant the diff doesn't mention.
- **`pattern-finder`** -- find similar existing implementations, to judge
  whether the change follows convention or invents a novel pattern.
- **`precedent-locator`** -- mine git history for similar past changes and
  the issues they caused (historical context; see Step 6).

Dispatch in parallel -- they are independent. Collect their outputs, treat each
as a report (useful, to be verified against the codebase), not as verdicts.

### Step 4 -- Classify issues by severity

Every issue you find gets exactly one severity. Severity drives the verdict,
not the count of comments.

| Severity | Meaning | Effect on verdict |
|---|---|---|
| **critical** | Correctness/security/data-loss bug; will break in production | Blocks merge until fixed |
| **important** | Likely bug, missing test for risky behavior, spec drift, pattern violation that misleads | Blocks merge until fixed or explicitly waived |
| **suggestion** | Cleaner way to do it; not wrong | Merge is fine; address when convenient |
| **discussion** | Architectural or scope question; not a defect | Merge is fine; note for future, do not block |

Vibe'ın review kartı formatı (PR açıklamasına/self-review özetine eklenecek):

```markdown
## Self-Review Özeti
**Değişiklik:** <ne yaptım, neden>
**Test Durumu:** ✅ Tüm testler geçiyor / ⚠️ X test skip edildi (gerekçe: ...)
**Checklist:**
  - 🔴 Kritik: Temiz
  - 🟡 Önemli: [varsa not]
  - 🔵 Kalite: [varsa not]
**Bilinçli atlanan kısayollar:** <varsa gerekçesiyle>
```

Ten suggestions do not block a merge; one critical does. Do not let comment
volume substitute for severity judgment -- that is how trivial-clean code with
a real bug gets approved.

### Step 5 -- Generate the review document

Write the review to `thoughts/shared/reviews/<slug>.md` using the artifact
frontmatter (`type: review`, `date`, `status`, `upstream` pointing at the
plan/design). Structure (mirrors `reviewer-prompt.md`'s output format):

- **Strengths** -- what the change does well (be honest; not every change is
  bad, and naming the good prevents a purely adversarial review).
- **Issues by severity** -- critical, important, suggestion, discussion, each
  with `file:line`, a description, and a concrete suggested fix.
- **Review coverage (F-30)** -- objective counts, not a fabricated %:
  `Reviewed: <n>/<total> changed files, <k> hunks; Unreviewed: <list|none>`.
  The "Unreviewed" list is the actually-useful part — it tells the author
  exactly what was NOT looked at, so they can either request coverage or
  accept the gap. Counts are uncheatable; a % could be inflated.
- **Recommendations** -- the minimal set of changes that would resolve the
  blocking issues.
- **Assessment** -- a one-paragraph summary with an explicit merge-readiness
  verdict.

The document is the durable artifact. A review that lives only in chat is lost
to the next session; `thoughts/shared/reviews/` makes it findable by the
learning loop and by future similar changes.

### Step 6 -- Pattern analysis, impact, historical context

Three checks that turn a line-by-line review into a systemic one:

- **Pattern analysis.** Does the change repeat a pattern the codebase already
  has (good), or introduce a divergent one (needs justification)? Use the
  `pattern-finder` output. Divergence is not automatically wrong, but an
  unexplained second way to do something is a maintenance hazard.
- **Impact assessment.** What depends on the changed symbols? Use the
  `codebase-locator` output to list callers. A change to a shared helper
  affects every caller; the review must say so, not just judge the helper in
  isolation.
- **Historical context.** Use the `precedent-locator` output: have similar
  past changes caused issues recorded in the learning loop? If the change
  repeats a pattern that failed before, name the precedent and the failure.
  This is institutional memory -- the point of the `precedent-locator` agent.

A review that skips these three is a diff comment dump. A review that includes
them tells the author not just "this line is wrong" but "this line is wrong in
a way this codebase has been wrong before."

### Step 7 -- Clear recommendation

End with one of three verdicts, stated unambiguously:

- **MERGE** -- no critical or important issues; suggestions/discussion noted
  for later.
- **REVISE** -- important (not critical) issues that need fixing before merge;
  the change is close, list the required revisions.
- **BLOCK** -- critical issue(s); do not merge until these are resolved and
  re-reviewed.

A review that ends "looks mostly fine, maybe address a few things" has no
verdict and forces the author to guess. Pick one. If you cannot pick, the
issue is your own uncertainty -- say so explicitly and name what you could not
verify (per the reviewer prompt's calibration rule on honest uncertainty)
rather than hedging into a non-verdict.

---

## Integration with `review-selection.md`

Review depth is proportional to Risk, not constant. `guidance/review-selection.md`
maps Risk to a review type; this skill executes whichever type the risk calls
for:

| Risk | Review type (from review-selection.md) | What this skill does |
|---|---|---|
| 0-20 | No review | Not invoked; `verification-before-completion` suffices |
| 21-40 | Quick Review | REVIEWING mode, self-review the diff for logic errors only (🔴 Kritik alan) |
| 41-70 | Code Review | Full REVIEWING or dispatch `code-reviewer` subagent; spec + tests + patterns (🔴 + 🟡 + 🔵) |
| 71-100 | Full Audit | REVIEWING mode with risk-gated scope: security, perf, architecture, rollback (tüm alanlar + risk-gated concerns) |

The orchestrator may upgrade the review type if the Risk score is higher than
the pipeline default. When Risk > 70, do not downgrade -- the security/perf/
rollback checks are the entire point of reviewing high-risk work.

## Relationship to Other Skills

- **`subagent-driven-development`** -- uses its own `task-reviewer-prompt.md`
  for per-task two-stage review; this skill is for non-SDD pipelines and
  whole-branch review. The two share the skeptical-rigor standard but differ
  in structure (per-task spec compliance vs. general severity classification).
- **`verification-before-completion`** -- review is the *team* version of
  verification; completion verification is the *self* version. Both reject
  unverified claims.
- **`systematic-debugging`** -- when review finds a bug, hand off to debugging
  rather than ad-hoc fixing in the review.
- **`test-driven-development`** -- review checks tests assert behavior not
  implementation, per `testing-anti-patterns.md`.
- **`rules/code-quality.md`** -- 🔵 Kalite alanı kontrolleri bu kurala dayanır
  (3+ tekrar → extract, tek sorumluluk).
- **`rules/safety.md`** -- 🔴 Kritik alan güvenlik kontrolleri (secret, auth
  bypass) bu kuralın uygulaması.
- **`rules/code-minimalism.md`** -- review aşamasında over-engineering tespiti
  (gereksiz soyutlama, speculative config).

## Kurallar

- **Kırmızı item varsa merge yok.** İstisna yok.
- **"Sonra düzeltilir" yasak.** Ya şimdi düzelt ya da ticket aç, ticket
  numarasını koda ekle.
- **Her review yorumu yanıtlanır.** "Tamam" veya sessizlik kabul edilmez —
  ya "düzelttim" ya "katılmıyorum, çünkü..." (`receiving-review-guide.md`).
- **Review kendini kandırmak için değil, kodu korumak için.** Checklist'i
  hızlıca geçiştirme.
- **Gelen feedback kişisel değil.** Yorum koda yapılıyor, sana değil.

## Reference

- `skills/code-review/reviewer-prompt.md` -- the subagent prompt template for
  REQUESTING mode dispatch.
- `skills/code-review/receiving-review-guide.md` -- how to handle the feedback
  REQUESTING mode receives.
- `guidance/review-selection.md` -- Risk to review type mapping.
- `guidance/anti-rationalization.md` -- "Code review can happen later" is a
  rationalization this skill exists to refuse when Risk > 40.
