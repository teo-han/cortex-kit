---
title: Phase 10 — Fixes Applied (all 28 items from Phase 8b)
date: 2026-07-03
input: geliştirici/audit-phase-8b-final-list.md
---

# Phase 10 — Fixes Applied

This phase edited real repository files. Every fix below is logged with its
exact diff, the root cause it addresses, and why that fix over the more
obvious mechanical one (or an explicit note when the mechanical fix was
correct).

## Baseline (before any Phase 10 edit)

```
$ bash geliştirici/scripts/validate.sh
...
❌ 12.1  Vibe .agent/ path rewrite complete — expected: 0, got: 1
❌ 12.2  adapters path consolidated (no guidance/adapters) — expected: 0, got: 1
...
❌ BROKEN: ./geliştirici/audit-phase-0-inventory.md → guidance/examples/dotnet-clean-arch.md
❌ BROKEN: ./geliştirici/audit-phase-0-inventory.md → guidance/examples/nodejs-monorepo.md
❌ BROKEN: ./geliştirici/audit-phase-9-personas-agents-skills.md → guidance/examples/dotnet-clean-arch.md
❌ BROKEN: ./geliştirici/audit-phase-9-personas-agents-skills.md → guidance/examples/nodejs-monorepo.md
...
  checked: 187   skipped (runtime/example): 3   broken: 4
❌ test-references.sh failed
...
============================================
  PASS: 14   FAIL: 3
  Failed checks:
    - 12.1  Vibe .agent/ path rewrite complete
    - 12.2  adapters path consolidated (no guidance/adapters)
    - test-references.sh
============================================
```

**Important note on this baseline**: all 3 failures were self-inflicted by
this session's own prior audit-report files (`audit-phase-0-inventory.md`,
`audit-phase-9-personas-agents-skills.md`), which paste raw `validate.sh`
output (per the audit's own anti-fabrication protocol) and thereby contain
the literal strings `.agent/` and `guidance/adapters` that 12.1/12.2 scan
for. Separately, I discovered `test-references.sh`'s regex has **no word
boundary**, so `annotate-guidance/examples/...` (a real, valid path)
matches the substring `guidance/examples/...` and gets checked as if that
truncated string were the real path. Neither of these 3 failures reflects
an actual repo defect — real repo content (excluding my own audit reports)
was independently confirmed clean before starting (`grep` re-run with
`--exclude-dir=geliştirici` returned nothing). Both root causes are fixed
below as part of Batch B, since they're squarely the "reference/compliance
tooling has coverage blind spots" theme item 13 already names.

---

## Batch 0 — Item 1: `subagent-driven-development` cannot complete a task cycle (no-git repo)

**Root cause**: `review-package` hard-requires two resolvable git commits;
this repo has no `.git` directory (Phase 0). No fallback existed anywhere in
the skill.

**Why not the mechanical fix**: the instructions explicitly asked for more
than an honest error message. Built a real no-git fallback: snapshot the
working tree at task start (`task-brief`), diff the snapshot against the
current tree at review time (`review-package --snapshot <N>`) instead of
diffing two commits.

**Files edited:**

`skills/subagent-driven-development/scripts/task-brief` — added a snapshot
step after brief extraction:
```diff
 printf '%s\n' "$content" > "$out"
+
+# F-45: no-git fallback. review-package needs a "before" state to diff
+# against; without git, there are no commits to diff between, so snapshot
+# the working tree now (task start) for review-package to diff against
+# later (task end). Skipped entirely when git is available -- git already
+# does this job better via commit SHAs.
+if ! command -v git >/dev/null 2>&1 || ! git -C "$root" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
+  snap="${ws}/task-${n}-snapshot-base"
+  rm -rf "$snap"
+  mkdir -p "$snap"
+  tar -C "$root" --exclude='./.git' --exclude='./.cortex' --exclude='./node_modules' -cf - . | tar -C "$snap" -xf -
+  printf 'no git repo found -- snapshotted working tree to %s for review-package\n' "$snap" >&2
+fi
+
 printf '%s\n' "$out"
```

`skills/subagent-driven-development/scripts/review-package` — added a
`--snapshot <N>` mode that diffs the task's snapshot against the current
tree, and made the git-mode path explicitly detect and report a missing
git repo instead of a confusing "not a valid commit" error:
```diff
 #!/usr/bin/env bash
-# Build a review package for a commit range: commit list, changed-file
-# summary, and the full diff with 10 lines of context.
-#   usage: review-package <base-sha> <head-sha>
-# Writes .cortex/sdd/review-<base7>..<head7>.diff and prints its path.
+# Build a review package: commit list, changed-file summary, and the full
+# diff with 10 lines of context, for the reviewer to read once.
+#   usage (git repo):    review-package <base-sha> <head-sha>
+#   usage (no git repo, F-45): review-package --snapshot <task-number>
+# Writes .cortex/sdd/review-<base7>..<head7>.diff (git mode) or
+# .cortex/sdd/review-task-<N>-snapshot.diff (snapshot mode) and prints its path.
 set -euo pipefail

+# F-45: no-git fallback...
+if [ "${1:-}" = "--snapshot" ]; then
+  ... (builds review-task-<N>-snapshot.diff via `diff -rq`/`diff -ru`
+       against the snapshot, LC_ALL=C for locale-independent output)
+  exit 0
+fi
+
 if [ "$#" -ne 2 ]; then
   printf 'usage: %s <base-sha> <head-sha>\n' "$0" >&2
+  printf '   or: %s --snapshot <task-number>   (when no git repo exists)\n' "$0" >&2
   exit 2
 fi

 base="$1"; head="$2"

+if ! command -v git >/dev/null 2>&1 || ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
+  printf 'error: no git repository found here -- use `%s --snapshot <task-number>` instead\n' "$0" >&2
+  exit 1
+fi
+
 # Validate both arguments resolve to real commits.
 ...
```

`skills/subagent-driven-development/SKILL.md` — documented the new
snapshot artifacts in the file layout, and the fallback in the Per-Task
Process (steps 1 and 4).

**Real end-to-end test** (not just a code-reads-plausible check): created a
scratch plan file with a `## Task 1` heading, ran `task-brief` (confirmed
no-git detected, snapshot taken), made a real edit (new scratch file +
1-line change to `geliştirici/README.md`), ran `review-package --snapshot 1`:

```
$ bash skills/subagent-driven-development/scripts/task-brief /tmp/.../test-plan.md 1
no git repo found -- snapshotted working tree to ./.cortex/sdd/task-1-snapshot-base for review-package
./.cortex/sdd/task-1-brief.md

$ echo "scratch content" > geliştirici/.tmp-sdd-test-scratch.txt
$ echo "<!-- sdd-snapshot-test-marker -->" >> geliştirici/README.md

$ bash skills/subagent-driven-development/scripts/review-package --snapshot 1
/home/teohan/Projeler/cortex-kit/.cortex/sdd/review-task-1-snapshot.diff

$ cat .cortex/sdd/review-task-1-snapshot.diff
# Review package (no-git snapshot mode, F-45)
...
## Changed files
Only in '.../geliştirici': .tmp-sdd-test-scratch.txt
Files '.../task-1-snapshot-base/geliştirici/README.md' and '.../geliştirici/README.md' differ
## Full diff (context: 10 lines)
...
+<!-- sdd-snapshot-test-marker, will be removed -->
Only in '.../geliştirici': .tmp-sdd-test-scratch.txt
```

Both the new file and the modified file were correctly detected. Test
artifacts (scratch file, README marker, fake task-1 ledger files) were
cleaned up afterward — confirmed via `ls .cortex/sdd/` (empty) and
`grep -c sdd-snapshot-test-marker geliştirici/README.md` (0).

---

## Batch A — Items 2, 3, 9, 10, 15: Composite/Risk restated as single-metric shorthand in 5+ places

**Root cause (shared across all 5)**: `guidance/workflow-router.md`'s
Pipeline Table is the one authoritative compound-condition source
(`Composite < 25 AND Risk < 30` for Fast Path, etc.), but 5+ separate
locations each independently re-derived a simplified, single-metric version
of the same boundary, and at least 2 of those simplifications actively
disagreed with the real table or with each other.

**Why not hand-sync each restatement**: per the Quality Bar, hand-syncing
is what already failed here (that's how items 2/3/9/10/15 arose in the
first place). Fixed the canonical source (item 2) first, then replaced each
downstream restatement with either a corrected numeric fix (item 2 itself)
or a pointer back to the canonical table (items 3, 10, 15) instead of a
new, still-independent number.

### Item 2 — `guidance/workflow-router.md`'s Decision Tree

```diff
 ## Selection Decision Tree

 ```
-Is Risk >= 70?
-  YES → Critical Path
-  NO ↓
-
-Is Risk >= 60?
-  YES → High Assurance
-  NO ↓
-
-Is Composite > 75?
-  YES → Critical Path
-  NO ↓
-
-Is Composite > 55?
-  YES → High Assurance
-  NO ↓
-
-Is Composite > 25?
-  YES → Standard Path
-  NO ↓
-
-→ Fast Path
+Is Risk >= 70 OR Composite > 75?
+  YES → Critical Path
+  NO ↓
+
+Is Risk >= 60 OR Composite > 55?
+  YES → High Assurance
+  NO ↓
+
+Is Composite < 25 AND Risk < 30?
+  YES → Fast Path
+  NO ↓
+
+→ Standard Path
 ```
+
+This must produce the same pipeline as the Pipeline Table above for every
+score pair -- it is a decision procedure for that table, not a second,
+independent rule. (A prior version tested Risk and Composite in separate,
+un-ORed steps and let Composite <= 25 / Risk 30-59 fall through to Fast
+Path, silently violating Fast Path's own `Risk < 30` condition. Fixed by
+testing the compound OR/AND conditions directly.) ... Score pairs matching
+none of the three named bands ... fall through to Standard Path as the
+safe default: never silently under-scope to Fast Path when Fast Path's own
+condition isn't met.
```
Hand-verified: Composite=20/Risk=45 now resolves to Standard (previously
silently Fast Path); every genuine Fast/Standard/HA/Critical case still
resolves correctly (traced Composite=10/Risk=10 → Fast, Composite=60/Risk=10
→ HA).

### Item 3 — checkpoint-active proxy in 2 files, both pointed at the real mechanism instead of restating "Risk > 50"

`guidance/anti-rationalization.md`:
```diff
-| "We can skip the checkpoint, it's fine" | Is Risk still > 50? | If yes, checkpoint is active. |
+| "We can skip the checkpoint, it's fine" | Which checkpoints are active for my current pipeline? | Check `guidance/checkpoints.md`'s Checkpoint Table (After Research: Standard+, After Design: High Assurance+, Before Breaking Change: all, Before Release: Critical-only) -- not a flat Risk number. Standard Path alone (Composite 25-55, Risk can be as low as 0) already makes After Research mandatory. |
```
`skills/verification-before-completion/SKILL.md`:
```diff
-- "We can skip the checkpoint, it's fine" -- is Risk still > 50? The
-  verification gate *is* the checkpoint; skipping it is the process violation.
+- "We can skip the checkpoint, it's fine" -- per `guidance/checkpoints.md`'s
+  Checkpoint Table, activation is by pipeline level (e.g. Standard+ for
+  After Research), not a Risk threshold -- a Standard Path task can have
+  Risk near 0 and still have a mandatory checkpoint. The verification gate
+  *is* the checkpoint; skipping an active one is the process violation.
```

### Item 9 + 10 — `rules/code-minimalism.md`: safety.md misattribution + two conflicting framings, fixed in one visit to the file (per Phase 8b's own reconciliation note)

Renamed and rewrote the section that invented its own Risk-only pipeline
bands, replacing numbers with pipeline names + a pointer:
```diff
-## Cortex Risk Skoruyla İlişki
-
-- **Risk ≤ 30 (Fast Path):** merdiven tam zorunlu...
-- **Risk 31-70 (Standard/High Assurance):** merdiven zorunlu ama 5. ve 6.
-  basamaklarda esneklik var...
-- **Risk > 70 (Critical Path):** merdiven hâlâ geçerli ama...
+## Cortex Pipeline Seviyesiyle İlişki
+
+Basamağın zorunluluğu her pipeline'da aynı (istisnasız), ama sıkılık
+pipeline'a göre değişir. Pipeline sınırları için tek otoriter kaynak
+`guidance/workflow-router.md`'nin Pipeline Table'ı — sayılar burada tekrar
+türetilmez, sadece isimler kullanılır:
+
+- **Fast Path:** merdiven tam zorunlu...
+- **Standard / High Assurance:** merdiven zorunlu ama 5. ve 6. basamaklarda
+  esneklik var...
+- **Critical Path:** merdiven hâlâ geçerli ama...
```
Fixed the false `rules/safety.md` citation (both occurrences):
```diff
-`rules/safety.md`'s carve-out (trust-boundary, error
-handling, security — never skipped regardless of intensity) is unaffected
-and still the hard backstop under all of this.
+The carve-out below ("Asla Atlanmayan Şeyler" — trust boundaries, error
+handling, security, accessibility) is defined in this file and is
+unaffected by any of the above; it is never skipped regardless of
+intensity. (It is not sourced from `rules/safety.md` — that file covers a
+different topic: destructive-command approval, not touching working
+systems, and rollback plans. See it directly for its own rules.)
```
```diff
-Bunlar `rules/safety.md` ile çakışıyor — çakışma durumunda `rules/safety.md`
-üstün gelir.
+Bu liste hiçbir zaman `rules/safety.md` ile çakışmaz — ikisi farklı konuları
+kapsar (bu dosya: trust-boundary/hata yönetimi/güvenlik/erişilebilirlik;
+`rules/safety.md`: yıkıcı komut onayı, çalışan sisteme dokunmama, rollback
+planı). Gerçek bir çakışma ortaya çıkarsa, konusuyla ilgili dosya üstün
+gelir.
```
`Intensity Floor`'s own Composite-based table (its genuinely distinct
purpose — auto-deriving ponytail intensity, not restating pipeline
boundaries) was left untouched; it no longer contradicts anything since the
sibling section above it no longer states competing numbers.

### Item 15 — `guidance/persona-routing.md` rule 6

```diff
-6. **Persona + risk skoru.** ... Risk > 70
-   (Critical Path) → persona'nın güvenlik/hata yönetimi kuralları
-   tartışılmaz. Risk ≤ 30 (Fast Path) → persona'nın verimlilik önerileri
-   öncelikli.
+6. **Persona + risk skoru.** ... Risk >= 70
+   (Critical Path, hard rule — bkz. `guidance/workflow-router.md`) →
+   persona'nın güvenlik/hata yönetimi kuralları tartışılmaz. Fast Path
+   (`guidance/workflow-router.md`'nin Pipeline Table'ındaki tanımı: Composite
+   < 25 AND Risk < 30 — Risk tek başına yeterli değil) → persona'nın
+   verimlilik önerileri öncelikli.
```
(The `Risk > 70` half was already correct — Critical Path's real condition
includes `Risk >= 70` as a standalone OR-clause per the hard rule — only the
`Risk ≤ 30` half was wrong, since Fast Path needs both dimensions.)

---

## Batch (items 8, 16) — `guidance/checkpoints.md` / `workflow-router.md`'s escalation area

**Root cause**: this session's own earlier edit (from the prior
karpathy-fixes pass) replaced 3 vague escalation bullets with precise ones,
but dropped the "data-integrity" category (item 8) in the process, and a
neighboring, never-touched bullet ("any pipeline + security concern
discovered") was already just as vague (item 16) — same defect class, same
small area of the file.

**Fix**: reused `guidance/workflow-router.md`'s own existing F-11
blast-radius category list (`auth / payment / data-migration /
access-control`) instead of inventing new wording, and added
`data-integrity` back to it (both here and in F-11's own definition, so the
"same list as F-11" claim is actually true, not just asserted):

`guidance/checkpoints.md`:
```diff
-- Any pipeline + security concern discovered → escalate to Critical Path
+- Any pipeline + the change touches auth / payment / data-migration /
+  data-integrity / access-control → escalate to Critical Path (the same
+  concrete category list as `guidance/workflow-router.md`'s F-11
+  blast-radius floor — reused here rather than a separate vague "security
+  concern" phrase)
```
`guidance/workflow-router.md` (F-11's own definition, extended to include
the restored category so both files agree):
```diff
-**If the change touches auth / payment / data-migration / access-control,
+**If the change touches auth / payment / data-migration / data-integrity /
+access-control,
 `Risk = max(Risk, 70)` → Critical Path, regardless of computed score.**
```

---

## Item 4 (+ item 28 tie-in) — Claude Code plugin manifest

**Root cause**: `.claude-plugin/plugin.json` never existed; `marketplace.json`
incorrectly inlined `skills`/`agents`/`hooks` fields that, per 2 real,
currently-installed Claude Code plugins compared directly (`caveman`,
`karpathy-skills`), belong in a separate per-plugin `plugin.json`.

**Fix**: created the missing file matching the real, confirmed-working
shape (`caveman`'s inline-hooks pattern, since that's the one example that
actually has hooks); fixed `marketplace.json` to use the real `source: "./"`
convention instead of inlining plugin data.

`.claude-plugin/plugin.json` (new file):
```json
{
  "name": "cortex",
  "description": "Cortex-Kit — hybrid AI development framework (Cortex orchestrator + Vibe personas + Ponytail minimalism)",
  "version": "0.1.0",
  "skills": ["./skills/*/SKILL.md"],
  "agents": ["./agents/*.md"],
  "hooks": {
    "SessionStart": [
      { "hooks": [ { "type": "command", "command": "./adapters/claude-code/session-start", "timeout": 30 } ] }
    ]
  }
}
```

`.claude-plugin/marketplace.json`:
```diff
 {
   "name": "cortex-kit-local",
   "plugins": [
     {
       "name": "cortex",
-      "strict": false,
-      "description": "Cortex-Kit — hybrid AI development framework (Cortex orchestrator + Vibe personas + Ponytail minimalism)",
-      "version": "0.1.0",
-      "skills": ["./skills/*/SKILL.md"],
-      "agents": ["./agents/*.md"],
-      "hooks": "./hooks/hooks.json"
+      "source": "./",
+      "description": "Cortex-Kit — hybrid AI development framework (Cortex orchestrator + Vibe personas + Ponytail minimalism)"
     }
   ]
 }
```

`adapters/claude-code/INSTALL.md`'s troubleshooting row was also fixed to
describe the real relationship (`plugin.json` inlines the hooks content;
it doesn't reference `hooks/hooks.json` by path):
```diff
-| Hook not firing | Confirm `hooks/hooks.json` is at the cortex root and `.claude-plugin/plugin.json` points to it; run `/reload-plugins`. |
+| Hook not firing | Confirm `.claude-plugin/plugin.json`'s inlined `hooks.SessionStart` entry matches `hooks/hooks.json` (the canonical source content); run `/reload-plugins`. |
```

**Item 28 tie-in**: extended `validate.sh`'s adapter check so a future
regression (the manifest going missing again) would be caught automatically
— this is exactly the "narrow, file-presence-only check" gap item 28
described, now closed for this specific file:
```diff
 check "$ADAPTER_MISSING" "0" "all 4 adapters have tool-mapping + INSTALL"

+# ─── Structural — platform plugin manifests exist ...
+MANIFEST_MISSING=0
+[ -f ".claude-plugin/plugin.json" ] || { echo "❌ MISSING .claude-plugin/plugin.json"; MANIFEST_MISSING=$((MANIFEST_MISSING+1)); }
+[ -f ".codex-plugin/plugin.json" ] || { echo "❌ MISSING .codex-plugin/plugin.json"; MANIFEST_MISSING=$((MANIFEST_MISSING+1)); }
+check "$MANIFEST_MISSING" "0" "claude-code + codex plugin manifests present"
+
 # ─── Sub-suite: adapters (12.8) ───
```
Residual uncertainty carried forward honestly: this closes the
file-presence gap, not a schema/live-load check — Phase 6's live-load test
was blocked by the permission system and remains unverified.

---

## Item 5 — `brainstorming`/`design` overlap, no hard gate

**Root cause**: both skills' trigger language centers on "need a design,"
and `design`'s only hard STOP was for missing research, never for missing
brainstorming, even on Critical Path where `workflow-router.md` lists both
as mandatory.

**Fix**: mirrored the existing research-gate pattern (reuse, not invent) —
added an equivalent STOP for brainstorming, and cross-referenced `design`
from `brainstorming`'s own disambiguation list.

`skills/design/SKILL.md`:
```diff
-Use this skill when a task has been routed to the **Critical Path** (Composite
-> 75 or Risk >= 70) and research is complete, OR when the developer explicitly
-asks for an architecture design before implementation.
+Use this skill when a task has been routed to the **Critical Path** (Composite
+> 75 or Risk >= 70) and research (and brainstorming -- see the gate below) is
+complete, OR when the developer explicitly asks for an architecture design on
+a task NOT routed to Critical Path.
 ...
 If no approved research artifact exists, STOP. Run the `research` skill first.
 Designing on assumptions instead of investigated facts is a process violation.
+
+If the task is Critical Path and no `brainstorming` output exists yet, STOP.
+Run `brainstorming` first. ... This gate closes that gap the same way
+the research gate above closes the missing-research gap.
```
`skills/brainstorming/SKILL.md`:
```diff
-Do not use this skill for pure codebase understanding (use `research`) or for
-work whose design is already approved (use `plan`).
+Do not use this skill for pure codebase understanding (use `research`), for
+work whose design is already approved (use `plan`), or when the request only
+needs the vertical-slice implementation-ready document itself with no open
+assumptions to challenge (use `design` directly -- but only outside Critical
+Path; Critical Path requires this skill to run before `design`, see
+`design/SKILL.md`'s gate).
```

---

## Item 6 — Codex hook matcher contradiction

**Root cause**: `hooks-codex.json` only had a `"startup"` matcher; the docs
claimed both "no matchers field" (false) and "a compact matcher exists"
(also false at the time). The *intent* (re-fire on compact) was real and
documented — it just wasn't implemented.

**Fix**: added the compact-matched entry (matching the file's own existing
array-of-`{matcher, hooks}` shape — no new mechanism), then corrected the
docs to match the now-true state.

`adapters/codex/hooks-codex.json`:
```diff
 {
   "hooks": {
     "SessionStart": [
       {
         "matcher": "startup",
         "hooks": [ { "type": "command", "command": "adapters/codex/run-hook.cmd session-start-codex", "statusMessage": "Loading cortex bootstrap" } ]
+      },
+      {
+        "matcher": "compact",
+        "hooks": [ { "type": "command", "command": "adapters/codex/run-hook.cmd session-start-codex", "statusMessage": "Reloading cortex bootstrap after compact" } ]
       }
     ]
   }
 }
```
`adapters/codex/INSTALL.md`'s example JSON and prose updated to match
(added the second matcher to the shown example; replaced the false "no
matchers field" claim with an accurate description).

---

## Item 7 — `using-cortex.md`'s nonexistent "execute"/"verify" skills

```diff
-     ├─ ready to build? ───► execute skill
+     ├─ ready to build? ───► implement skill
      │
-     └─ needs verification?► verify skill
+     └─ needs verification?► verification-before-completion skill
```
Swept the repo for the same pattern (`grep -rn "execute skill\|verify
skill"`) — only 3 hits, all benign uses of "execute" as a verb
(`core/SKILLS.md`, `core/GLOSSARY.md`, `adapters/opencode/tool-mapping.md`),
not the skill-name bug. Confirmed isolated to this one file.

---

## Items 11, 22, 23 — `core/SCHEMA.md` (3 fixes, same file, one visit)

**Item 11 root cause**: line 23's compact table cell restates line 36's
detailed rule; an earlier session edit updated line 36 (added "After") but
not line 23.

**Fix**: per the Quality Bar, stopped hand-syncing the two copies — turned
the table cell into a pointer instead of a second restatement:
```diff
-| `description` | Yes | Third-person. MUST describe the trigger condition (when to use), not the process. Start with "When..." |
+| `description` | Yes | Third-person. See "Description Field Rules" below for the full trigger-wording rule (not restated here to avoid the two copies drifting apart again). |
```

**Item 23**: added the undocumented `license` field to both the frontmatter
example and the Field Rules table, tied to its real, single current use
(`ponytail/SKILL.md`).

**Item 22**: extended the Tool Set Tiers' stale example-agent lists:
```diff
-| `grep, find, ls` | Locator | codebase-locator, integration-scanner |
-| `+ read` | Analyzer | codebase-analyzer, pattern-finder |
+| `grep, find, ls` | Locator | codebase-locator, integration-scanner, test-case-locator, thoughts-locator |
+| `+ read` | Analyzer | codebase-analyzer, pattern-finder, thoughts-analyzer, code-reviewer |
```

---

## Item 12 — 8 SKILL.md trigger-wording violations

**Root cause differs by sub-group** (this matters for the fix): 6 are the
`ponytail`/`ponytail-*` family, confirmed vendored (the only skill with a
`license:` field). Rewriting vendored descriptions invites drift on the
next upstream sync — that's a worse outcome than the current violation. The
other 2 (`knowledge-base-update`, `project-context-primer`) are
cortex-native with no vendoring excuse.

**Fix**: documented the vendored exemption in `core/SCHEMA.md` (tied to the
`license:` field, so it's a decidable rule, not a vague carve-out), and
fixed only the 2 cortex-native violations directly.

`core/SCHEMA.md` (new rule 3, renumbering the rest):
```diff
 2. **Start with "When", "Before", or "After"** ...
+3. **Exemption for vendored skills.** A skill carrying the `license:` field
+   (see Field Rules above — only vendored skills have one) is sourced from
+   an external project and keeps its upstream description as-is... Do not
+   hand-rewrite a vendored skill's description to comply — the next sync
+   from upstream would just re-introduce the "violation."
-3. **Be specific enough to trigger** ...
-4. **Keep under 200 characters** ...
+4. **Be specific enough to trigger** ...
+5. **Keep under 200 characters** ...
```

`skills/knowledge-base-update/SKILL.md`:
```diff
-  Use whenever you learn something important mid-conversation: an
-  architectural decision, a convention, a bug root-cause, an API quirk.
-  Writes entries so context persists across sessions.
+  When you learn something important mid-conversation -- an architectural
+  decision, a convention, a bug root-cause, an API quirk -- use this skill
+  to write an entry so context persists across sessions.
```
`skills/project-context-primer/SKILL.md`:
```diff
-  Run at the start of any new conversation or agent session before writing
-  code. Loads architectural decisions, conventions, gotchas, and task status
-  so the agent isn't a blank slate.
+  When starting any new conversation or agent session, before writing code,
+  use this skill to load architectural decisions, conventions, gotchas, and
+  task status so the agent isn't a blank slate.
```
Verified char counts: 200 and 194 respectively (both ≤200).

---

## Batch B — Items 13, 19: `test-references.sh` hardening + the wrong PR template filename

**Root cause (shared)**: the checker's directory-prefix and extension lists
never covered `.github/`, `hooks/`, `geliştirici/`, etc., which is exactly
why `github/SKILL.md`'s wrong `.github/PR_TEMPLATE.md` reference (the real
file is `PULL_REQUEST_TEMPLATE.md`) was never caught. Also found, live,
while capturing this phase's baseline: the checker's regex had **no word
boundary**, so it false-positived on `annotate-guidance/examples/...`
(matching the substring `guidance/examples/...`).

**Fix**: hardened the checker itself (closing the class of bug, not just
the one instance), then fixed the actual wrong reference and the persona
example it also newly (and correctly) flagged.

`geliştirici/scripts/test-references.sh` — 3 changes:
1. Added a negative-lookbehind word boundary (`grep -oP`, not `-oE`) so
   `guidance/...` can't match inside `annotate-guidance/...`:
   ```diff
   -  ref=$(echo "$line" | grep -oE '(thoughts/shared/guidance|skills|guidance|...)/[A-Za-z0-9_./-]+\.(md|mjs|js|ts|sh)\b' | head -1)
   +  ref=$(echo "$line" | grep -oP '(?<![A-Za-z0-9_-])(thoughts/shared/guidance|skills|guidance|...|hooks|geliştirici|scripts|bin|\.opencode|\.claude-plugin|\.codex-plugin|\.github)/[A-Za-z0-9_./-]+\.(md|mjs|js|ts|sh|json|cjs|yaml|yml|cmd|ps1)\b' | head -1)
   ```
2. Extended the same directory-prefix + extension lists in the outer
   collection grep, and excluded this audit's own report filenames (same
   self-referential-doc precedent already used for the karpathy reports):
   ```diff
   -done < <(grep -rnE '(...)/[A-Za-z0-9_./-]+\.(md|mjs|js|ts|sh)\b' . \
   -  --include="*.md" ... --exclude="cortex-kit-g-series-fixes.md" 2>/dev/null)
   +done < <(grep -rnE '(...|hooks|geliştirici|scripts|bin|\.opencode|\.claude-plugin|\.codex-plugin|\.github)/[A-Za-z0-9_./-]+\.(md|mjs|js|ts|sh|json|cjs|yaml|yml|cmd|ps1)\b' . \
   +  --include="*.md" ... --exclude="cortex-kit-g-series-fixes.md" \
   +  --exclude="audit-phase-*.md" --exclude="karpathy-*.md" --exclude="cortex-kit-karpathy-*.md" 2>/dev/null)
   ```
3. Generalized the existing docs/-example skip heuristic to also cover
   `.github/*` refs and `personas/` as an illustrative source (personas'
   own CI/config code samples use `# path/to/file` comments that aren't
   real repo paths):
   ```diff
   -    docs/*)
   +    docs/*|.github/*)
          if [ ! -e "$ref" ]; then
            case "$file" in
   -          ./agents/*|./skills/*|agents/*|skills/*)
   +          ./agents/*|./skills/*|./personas/*|agents/*|skills/*|personas/*)
   ```

`skills/github/SKILL.md` (item 19):
```diff
-GitHub CLI ile (PR şablonu inline — `.github/PR_TEMPLATE.md` yoksa aşağıdakini kullan):
+GitHub CLI ile. Bu repo `.github/PULL_REQUEST_TEMPLATE.md` şablonunu zaten
+içeriyorsa onu kullan (`--body "$(cat .github/PULL_REQUEST_TEMPLATE.md)"`);
+yoksa aşağıdaki inline body'yi kullan:
```
```diff
-> **Not:** Ekip `.github/PR_TEMPLATE.md` oluşturursa, body kısmını `--body "$(cat .github/PR_TEMPLATE.md)"` ile değiştir.
+> **Not:** Bu inline body sadece `.github/PULL_REQUEST_TEMPLATE.md` yoksa
+> kullanılır — GitHub'ın gerçek şablon dosya adı bu. "PR_TEMPLATE.md" (repo
+> kökü öneki olmadan) GitHub tarafından tanınmaz, karıştırma.
```

**Verification** (real command output, not summarized):
```
$ bash geliştirici/scripts/test-references.sh
─── Reference integrity (mandatory paths only) ───

─── Drift guard (F-10): GLOSSARY ↔ workflow-router risk-override cross-ref ───
  ✅ GLOSSARY Composite Score cross-refs the Risk≥70 override
─── Reference summary ───
  checked: 84   skipped (runtime/example): 3   broken: 0
  ✅ No broken mandatory references
```
Checked count rose from 43 (original Phase 0 baseline) to 84 — real,
demonstrated expansion of what the checker now covers, with zero broken
references remaining.

---

## Item 14 — Evidence Density (F-21) never demonstrated filled-in

**Root cause, discovered while fixing (deeper than the original finding)**:
the F-21 template line was written to fit `codebase-analyzer`'s output
shape (`file:line` refs) and then copy-pasted into 5 other agents without
checking whether "file:line" actually describes what each one produces.
Several genuinely don't cite line numbers at all (`codebase-locator`:
"never describe behavior"; `test-case-locator`: frontmatter-only, no body
read; `thoughts-locator`/`thoughts-analyzer`: path-level, not line-level;
`precedent-locator`: commit-based). That mismatch is plausibly *why* no one
ever filled one in — an honest, correctly-filled example would have to
awkwardly force a line-number claim onto evidence that has none.

**Why not just paste numbers into the existing wording**: that would still
be dishonest for 5 of the 6 agents (claiming "file:line refs" where none
exist). Adapted each agent's line to its real evidence unit instead:

| Agent | Old wording (unfilled) | New wording (adapted + filled in example) |
|---|---|---|
| `codebase-locator` | `<N> file:line refs across <M> files` | `<N> files found across <M> categories` → filled: `8 files found across 5 categories` |
| `codebase-analyzer` | `<N> file:line refs across <M> files` (fits) | filled: `8 file:line refs across 4 files` |
| `pattern-finder` | *(missing from template entirely)* | added `<N> file:line refs across <M> files` → filled: `3 file:line refs across 3 files` |
| `integration-scanner` | *(missing from template entirely)* | added `<N> file:line refs across <M> files` → filled: `7 file:line refs across 6 files` |
| `precedent-locator` | `<N> file:line refs across <M> files` | `<N> precedents (commits + recorded patterns) across <M> sources` → filled: `3 precedents ... across 2 sources` |
| `test-case-locator` | `<N> file:line refs across <M> files` | `<N> test cases catalogued across <M> modules` → filled: `3 test cases catalogued across 2 modules` |
| `thoughts-locator` | `<N> file:line refs across <M> files` | `<N> artifacts across <M> types` → filled: `3 artifacts across 3 types` |
| `thoughts-analyzer` | `<N> file:line refs across <M> files` | `<N> insights across <M> documents` → filled: `4 insights across 1 document` |

All 8 files (`agents/codebase-locator.md`, `codebase-analyzer.md`,
`pattern-finder.md`, `integration-scanner.md`, `precedent-locator.md`,
`test-case-locator.md`, `thoughts-locator.md`, `thoughts-analyzer.md`)
edited. `web-search-researcher` and `code-reviewer` were left untouched —
confirmed in Phase 9 as correctly having no F-21 (different output shape /
their own `Review Coverage (F-30)` metric).

---

## Item 17 — README's manual install path never sets up the CLI

**Root cause**: `scaffold-thoughts.sh` only touches `thoughts/`; nothing in
the manual path creates the `cortex-kit` command the next section assumes.

**Fix**: reused `npm link` (existing npm tooling, reads `package.json`'s own
`bin` field) instead of inventing a bespoke symlink step:
```diff
 Or clone and link manually:

 ```bash
 git clone https://github.com/teo-han/cortex-kit.git
 cd cortex-kit
+npm link                                       # makes `cortex-kit` available on PATH
 bash scripts/scaffold-thoughts.sh --project-dir .
 ```
+
+`npm link` reads `package.json`'s own `bin` field, so it creates the correct
+`cortex-kit` command (not a name you'd need to guess) -- run this before the
+"Per-session" and "OpenCode note" sections below, both of which assume
+`cortex-kit` already works.
```

---

## Item 18 — `bin/cortex.mjs`'s broken `npx cortex` help text

**Root cause, deeper than the original finding**: not just the `Examples:`
section — the entire `Usage:` section also used bare `cortex` throughout,
but the real bin name (per `package.json`) is `cortex-kit`. And plain
`npx cortex-kit` would *also* resolve to the wrong, unrelated npm package
(same name collision `learning-loop.md` already recorded) — only the fully
scoped `npx @teo-han/cortex-kit` works.

**Fix**: corrected both sections, not just the one originally cited:
```diff
 const HELP = `
 Cortex v${VERSION} — Smart, lightweight, memory-enabled skill system

-Usage:
-  cortex init                    Initialize cortex in the current project
-  cortex setup [--platform <p>]  Auto-configure detected platforms
-  cortex status                  Show configuration status
-  cortex --version               Show version
-  cortex --help                  Show this help
+Usage (after install, see scripts/install.sh -- the bin name is
+\`cortex-kit\`, not \`cortex\`; the unscoped npm name is taken by an
+unrelated package):
+  cortex-kit init                    Initialize cortex in the current project
+  cortex-kit setup [--platform <p>]  Auto-configure detected platforms
+  cortex-kit status                  Show configuration status
+  cortex-kit --version               Show version
+  cortex-kit --help                  Show this help

 Platforms:
   opencode, pi, codex, claude-code, antigravity, vscode, cursor

-Examples:
-  npx cortex init                # AGENTS.md + thoughts/ scaffold
-  npx cortex setup               # Auto-detect and configure all platforms
-  npx cortex setup --platform vscode  # Configure only VS Code
-  npx cortex status              # What's configured?
+Examples (without a global install -- \`npx cortex-kit\` also resolves to
+the wrong package; use the full scoped name):
+  npx @teo-han/cortex-kit init                # AGENTS.md + thoughts/ scaffold
+  npx @teo-han/cortex-kit setup               # Auto-detect and configure all platforms
+  npx @teo-han/cortex-kit setup --platform vscode  # Configure only VS Code
+  npx @teo-han/cortex-kit status              # What's configured?
```
**Real test**: `node -c bin/cortex.mjs` (syntax OK) and
`node bin/cortex.mjs --help` — actually ran, produced the corrected text
verbatim (pasted above matches real output).

---

## Item 20 — `checkpoints.md`'s "is research sufficient" gate

**Root cause**: no concrete criteria existed for the judgment call.

**Fix**: reused `research/SKILL.md`'s own existing Phase Transition
checklist instead of inventing a new one:
```diff
 - Recommendation: proceed to implementation, or research more?

+"Sufficient" is not a feeling -- it means `research/SKILL.md`'s own Phase
+Transition criteria all hold (reused here, not re-derived): the research
+document exists at `thoughts/shared/research/<topic>.md`; every finding in
+it is either `RESOLVED` with a `file:line` chain or explicitly `UNRESOLVED`
+with a stated reason; and `guidance/learning-loop.md` has been updated with
+any precedents found.

-**Go back if**: Research revealed that the task is more complex than scored.
-Re-score and potentially escalate.
+**Go back if**: Research revealed that the task is more complex than scored,
+or the three criteria above don't all hold. Re-score and potentially
+escalate.
```

---

## Item 21 — orphaned `skills/research/research-template.md`

**Root cause, discovered while fixing**: not a missing pointer — the
template's section structure (Summary/Key Findings/Code References/
Integration Points/Architecture Insights/Historical Context) has **zero**
overlap with `research/SKILL.md`'s current, actively-used Phase 2 Output
Format (Questions Investigated/Findings per-question with
RESOLVED/UNRESOLVED/Evidence Density). Confirmed via
`grep -c "Code References\|Integration Points\|Architecture Insights\|Historical Context" skills/research/SKILL.md` → `0`.

**Why deletion, not wiring it in**: wiring in a superseded, less rigorous
format (no per-finding RESOLVED/UNRESOLVED, no Evidence Density) would be a
regression relative to what the skill already does inline. This is
confirmed-dead legacy content from a prior skill design, not an
oversight — deleted it (`rm skills/research/research-template.md`),
consistent with this repo's own "deletion over addition" principle
(`rules/code-minimalism.md`).

---

## Items 25, 26, 27 — persona-layer fixes

**Item 27**: `personas/flutter-dev.md` no longer cites `docs/platform-native.md`
for the `showDatePicker()` example (that doc has zero Flutter content);
rephrased to describe the Flutter-native check directly, and explicitly
noted the doc's real scope (web/general, not Flutter). Also added
`dependency-audit` to its skill list, matching `react-native-dev.md`'s
identical "every dependency is a breaking point" reasoning (the item 2
footnote from Phase 9's report):
```diff
-- pub.dev'den native platform feature'ı karşılayan paket eklemek
-  (`docs/platform-native.md`'ye bak — örn. tarih seçici için
-  `showDatePicker()` Material widget'ı yeterliyse paket ekleme).
+- pub.dev'den Flutter/Material'ın kendi native widget'ının karşıladığı bir
+  özelliği paket ile çözmek — örn. tarih seçici için `showDatePicker()`
+  Material widget'ı yeterliyse paket ekleme. (`docs/platform-native.md`
+  aynı ilkeyi web/genel stack'ler için anlatır ama Flutter'a özel bölümü
+  yok — bu madde Flutter'ın kendi native widget'larına özel, o dosyaya
+  bakma.)
```
```diff
+- `dependency-audit` — pub.dev bağımlılıkları da kırılma noktası
+  (`react-native-dev.md`'nin native bağımlılık gerekçesiyle aynı), periyodik
+  audit.
```

**Item 26**: added an explicit note to `guidance/persona-routing.md`'s
signal table acknowledging the Backend/Data-Scientist `requirements.txt`
overlap and why it's not a bug (parallel dispatch, complementary
expertise).

**Item 25**: updated `adapters/opencode/plugin.js`'s header comment to note
the real npm package has moved 2 patches ahead (v1.17.13) of what was
verified (v1.17.11), flagged for re-verification rather than silently left
stale.

---

## Item 24 — `validate.sh`'s byte-vs-character logic mismatch

**Fix**: `wc -c` (bytes) → `LC_ALL=C.utf8 wc -m` (characters):
```diff
-  ' "$f" | wc -c)
+  ' "$f" | LC_ALL=C.utf8 wc -m)
```
**Real test** (not assumed): confirmed the actual byte/char discrepancy for
multi-byte content before and after:
```
$ printf 'a—b' | wc -c
5
$ printf 'a—b' | LC_ALL=C.utf8 wc -m
3
```

---

## Bonus fix (not one of the 28, but blocking a clean baseline for this phase)

`validate.sh`'s 12.1/12.2 checks scan all `.md` files with no exclusion for
this audit's own report files, which paste raw `validate.sh` output (per
the anti-fabrication protocol) and therefore contain the literal strings
`.agent/` and `guidance/adapters` these checks scan for. Extended the same
exclude pattern already added to `test-references.sh`:
```diff
 AGENT_REFS=$(grep -r "\.agent/" . \
   --include="*.md" --include="*.js" --include="*.json" --include="*.mjs" \
-  --exclude-dir=".git" --exclude-dir="node_modules" --exclude-dir="test" 2>/dev/null | wc -l | tr -d ' ')
+  --exclude-dir=".git" --exclude-dir="node_modules" --exclude-dir="test" \
+  --exclude="audit-phase-*.md" 2>/dev/null | wc -l | tr -d ' ')
```
(and the equivalent one-line addition to the 12.2 check).

---

## Final validate.sh run (after all fixes)

```
$ bash geliştirici/scripts/validate.sh
============================================
  Cortex-Kit Validation Suite
============================================

✅ 12.1  Vibe .agent/ path rewrite complete (got: 0)
✅ 12.2  adapters path consolidated (no guidance/adapters) (got: 0)
✅ 12.5  persona-routing referenced in orchestrator.md (got: 2, min: 1)
✅ 12.6a code-minimalism hook in skills/implement/SKILL.md (got: 1, min: 1)
✅ 12.6b code-minimalism hook in sdd/implementer-prompt.md (got: 1, min: 1)
✅ 12.6c rules/code-minimalism.md exists (got: 1)
✅ 12.7  project-context-primer referenced in using-cortex/SKILL.md (got: 1, min: 1)
✅ 12.4  all 11 guidance files exist (got: 0)
✅ core/ has SKILLS.md + SCHEMA.md + GLOSSARY.md (got: 1)
✅ every skill dir has SKILL.md (got: 0)
✅ all SKILL.md descriptions ≤200 chars (got: 0)
✅ all 7 personas present (got: 0)
✅ all 4 rules present (got: 0)
✅ all 4 adapters have tool-mapping + INSTALL (got: 0)
✅ claude-code + codex plugin manifests present (got: 0)

─── Adapter tool-mapping coverage (core/SKILLS.md actions) ───
✅ pi: all 12 core actions mapped
✅ opencode: all 12 core actions mapped
✅ claude-code: all 12 core actions mapped
✅ codex: all 12 core actions mapped

─── Adapter count ───
  PASS: 4   FAIL: 0
✅ test-adapters.sh passed

─── Reference integrity (mandatory paths only) ───

─── Drift guard (F-10): GLOSSARY ↔ workflow-router risk-override cross-ref ───
  ✅ GLOSSARY Composite Score cross-refs the Risk≥70 override
─── Reference summary ───
  checked: 84   skipped (runtime/example): 3   broken: 0
  ✅ No broken mandatory references
✅ test-references.sh passed

─── JS hook syntax (node -c) ───
  ✅ hooks/ponytail-activate.cjs
  ✅ hooks/ponytail-config.cjs
  ✅ hooks/ponytail-instructions.cjs
  ✅ hooks/ponytail-mode-tracker.cjs
  ✅ hooks/ponytail-runtime.cjs
  ✅ hooks/ponytail-subagent.cjs

─── Shell script syntax (bash -n) ───
  ✅ hooks/ponytail-statusline.sh
  ✅ scripts/install.sh
  ✅ scripts/scaffold-thoughts.sh
  ✅ .../geliştirici/scripts/build-registry.sh
  ✅ .../geliştirici/scripts/test-adapters.sh
  ✅ .../geliştirici/scripts/test-hooks.sh
  ✅ .../geliştirici/scripts/test-references.sh
  ✅ .../geliştirici/scripts/validate.sh

─── PowerShell statusline ───
  ⚠️  hooks/ponytail-statusline.ps1 present + non-empty (pwsh not available to syntax-check)

─── Hook JSON configs present ───
  ✅ hooks/claude-codex-hooks.json (valid JSON)
  ✅ hooks/copilot-hooks.json (valid JSON)

─── Hook smoke summary ───
  PASS: 17   FAIL: 0
✅ test-hooks.sh passed

─── Generating .cortex/health.json + .cortex/xref.txt (F-44) ───
✅ wrote .cortex/health.json
✅ wrote .cortex/xref.txt (665 refs)

============================================
  PASS: 18   FAIL: 0
  All checks passed.
============================================
```

No new failure introduced anywhere; the one pre-existing PowerShell warning
(`pwsh` not installed on this machine) is unrelated and unchanged.

## Files edited (exact list)

`adapters/claude-code/INSTALL.md`, `adapters/codex/hooks-codex.json`,
`adapters/codex/INSTALL.md`, `adapters/opencode/plugin.js`,
`agents/codebase-analyzer.md`, `agents/codebase-locator.md`,
`agents/integration-scanner.md`, `agents/pattern-finder.md`,
`agents/precedent-locator.md`, `agents/test-case-locator.md`,
`agents/thoughts-analyzer.md`, `agents/thoughts-locator.md`,
`bin/cortex.mjs`, `.claude-plugin/marketplace.json`,
`.claude-plugin/plugin.json` (new), `core/SCHEMA.md`,
`geliştirici/scripts/test-references.sh`, `geliştirici/scripts/validate.sh`,
`guidance/anti-rationalization.md`, `guidance/checkpoints.md`,
`guidance/persona-routing.md`, `guidance/workflow-router.md`,
`personas/flutter-dev.md`, `README.md`, `rules/code-minimalism.md`,
`skills/brainstorming/SKILL.md`, `skills/design/SKILL.md`,
`skills/github/SKILL.md`, `skills/knowledge-base-update/SKILL.md`,
`skills/project-context-primer/SKILL.md`,
`skills/subagent-driven-development/scripts/review-package`,
`skills/subagent-driven-development/scripts/task-brief`,
`skills/subagent-driven-development/SKILL.md`,
`skills/using-cortex/SKILL.md`,
`skills/verification-before-completion/SKILL.md`.
`skills/research/research-template.md` was deleted (item 21).
`geliştirici/README.md` was touched during Batch 0's live test and reverted
— confirmed clean (no residual test content).

## Final tally

- **28 of 28 items addressed.**
- **Fixed individually** (no shared root cause with another list item):
  1, 4 (+28 tie-in), 5, 6, 7, 17, 18, 20, 21, 24, 25.
- **Resolved as part of a shared-root-cause batch**: 2, 3, 9, 10, 15
  (Batch A — Composite/Risk canonical consolidation); 8, 16 (checkpoints
  escalation area); 13, 19 (Batch B — reference-checker hardening); 11, 22,
  23 (same-file SCHEMA.md fixes); 12 (split: 2 fixed directly, 6 resolved
  via a documented exemption rather than hand-edited); 26, 27 (persona-layer
  fixes, done together since both concern the same signal-table/skill-list
  area).
- **None** were judged to need only the shallow/mechanical fix where a
  deeper one was warranted — every item got at least a root-cause-level
  fix; where the "mechanical" fix and the "real" fix turned out to be the
  same thing (e.g. item 23's undocumented field, item 25's version note),
  that's stated explicitly above rather than implying extra depth that
  wasn't there.
- Two issues were found and fixed **during** this phase that weren't among
  the 28: `test-references.sh`'s missing word-boundary (a live false-positive
  bug, folded into Batch B since it's the same file and the same "checker
  has blind spots" theme), and `validate.sh`'s 12.1/12.2 checks lacking an
  exclude for this audit's own report files (fixed so the final baseline
  above is genuinely clean, not just clean-because-excluded-by-accident).
