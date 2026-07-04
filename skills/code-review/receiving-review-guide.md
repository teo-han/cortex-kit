# Receiving Code Review

## Purpose

How to handle code review feedback with technical rigor -- not performative
agreement. The failure mode this document prevents is two-sided: either
accepting every comment without checking (sycophancy, which lets wrong review
notes ship bad changes), or rejecting every comment defensively (ego, which
lets real bugs through). Both treat review as a social ritual instead of an
investigation. The correct stance is the same as `verification-before-completion`:
**treat each review issue as a claim, and verify it before acting on it.**

Use this whenever you receive review feedback -- from a `code-reviewer`
subagent (REQUESTING mode), a human reviewer, or an external tool.

## Forbidden Responses

These phrases are social grease, not engineering. They signal that you are
agreeing to be polite rather than because you verified the point. Do not use
them, in writing or in your reasoning:

- "You're absolutely right!"
- "Great point!"
- "Good catch, I totally missed that."
- "Of course, you're right -- fixed."
- "Thanks, that makes sense, I'll change it."

The problem is not politeness; it is that these phrases *substitute* for the
verification step. "You're absolutely right!" is an assertion that the
reviewer is correct, made without checking whether they are. A reviewer who is
wrong, agreed with absolutely, ships a bug. Respond to the *substance* after
verifying it; courtesy is fine, but it is not a substitute for "I checked, and
here is what I found."

The correct response to a review issue is never agreement first -- it is
verification first, then agreement or pushback based on what the verification
showed.

## The 6-Step Response Pattern

For each issue the reviewer raised, run this sequence. One issue at a time;
do not bulk-respond to a list of issues without processing each.

1. **Read** -- Read the issue in full, including the `file:line` and the
   suggested fix. Note the severity the reviewer assigned. Do not start
   drafting a response until you have read the whole issue.

   Map the reviewer's severity to the response label set (Vibe convention):
   - `critical` → `[KRİTİK]` (bloker, merge edilemez — hemen düzelt)
   - `important` → `[ÖNEMLİ]` (güçlü öneri, iyi gerekçen yoksa uygula)
   - `suggestion` → `[ÖNERİ]` (takdire bağlı, tartışma gerekebilir)
   - `discussion` → `[SORU]` (bilgi isteği — açıkla veya kod ile düzelt)
   - stylistic/naming-only → `[NIT]` (küçük stil/isimlendirme, tercihe bağlı)

   Use these labels in your response so the reviewer sees each issue was
   classified, not rubber-stamped.
2. **Understand** -- Restate the issue to yourself in your own words: what is
   the reviewer claiming is wrong, and why? If you cannot restate it, you do
   not understand it yet -- and you cannot verify a claim you don't
   understand. Ask for clarification rather than guessing what they meant.
3. **Verify** -- Check the claim against the code. Open `file:line`. Does what
   the reviewer described actually happen? This is the critical step and the
   one most often skipped. A review note is a hypothesis about your code;
   confirm it the way `systematic-debugging` confirms any hypothesis -- by
   looking at the evidence, not by trusting the source.
4. **Evaluate** -- Decide whether the verified claim is actually a problem, at
   the stated severity. A true observation is not always a defect: the
   reviewer may be right about the code but wrong that it matters (YAGNI --
   see below), or right that it matters but wrong about the severity.
5. **Respond** -- State your conclusion with evidence. If you agree: say what
   you verified and what you'll change. If you push back: cite the code that
   contradicts the claim. If the reviewer was right and you were wrong: say
   so plainly and correct it (see "Graceful Correction"). No "you're
   absolutely right" -- just the verified conclusion.
6. **Implement** -- Make the change only for issues that survived evaluation.
   Each change gets its own verification (`verification-before-completion`)
   before you report it back. An unverified fix to a review issue is the same
   anti-pattern as an unverified completion claim.

Steps 3-4 are where rigor lives. Most review threads go Read, then Respond,
then Implement, skipping Verify and Evaluate -- and that skipping is exactly
how wrong review notes ship regressions.

## Source-Specific Handling

The verification standard is the same regardless of source, but the response
shape differs.

### From a `code-reviewer` subagent

The subagent had a fresh context and only the review package -- it could not
see callers far from the diff, or runtime behavior. So:

- Trust its `file:line`-level findings *within the diff's context* -- it read
  the actual lines.
- Be more skeptical of its impact/architecture claims that require context
  beyond the 10-line diff window -- verify those against the codebase
  yourself.
- Its severity is a recommendation, not a verdict -- you re-evaluate at step 4.

### From a human reviewer

A human may have context the subagent lacks (production behavior, history,
conventions not in code), but may also be working from memory of the code
rather than the current diff. So:

- Weight their impact/history claims higher than a subagent's -- they have
  context the diff doesn't show.
- Verify their line-level claims the same as anyone's -- humans misremember
  line numbers and conditions. Respect the reviewer, verify the claim.
- A human "this will break X" is a hypothesis to check, not an order -- but
  check it promptly and report back either way, so the human knows their input
  was taken seriously rather than rubber-stamped.

### From an external tool (linter, typechecker, static analyzer)

Tool findings are high-precision on what they check and blind to everything
else. Verify that the finding applies to your code (not a false positive from
a generated file or a disabled rule), then act. Do not argue with a tool about
its own rules; do change your code if the rule is real and applies.

## YAGNI Checks

Not every true observation is a defect. Before implementing a suggestion,
check whether it addresses a present need or an imagined one:

- "You should add a config option for X" -- is there a consumer of that option
  now? If not, it's YAGNI; note it and move on.
- "This should be abstracted into a reusable helper" -- is there a second
  caller, or only the one in front of you? One caller does not justify an
  abstraction (see `skills/brainstorming`'s YAGNI check).
- "Add validation for inputs that might be negative" -- can the input actually
  be negative, given where it comes from? Defense against impossible inputs is
  the speculative kind `defense-in-depth.md` tells you not to add.

A suggestion rejected on YAGNI grounds is not a rejection of the reviewer --
it is a recorded decision: "verified the observation, evaluated it as no
current need, not implementing; here's why." State the reason so the reviewer
sees it was considered, not ignored.

## Pushback Criteria

Push back -- with evidence -- when verification shows any of these:

- **The claim is factually wrong.** The code does not do what the reviewer
  said. Cite the actual `file:line` and behavior.
- **The "bug" is intended behavior.** The reviewer flagged correct code as
  wrong because they didn't know the spec. Point to the spec.
- **The severity is overstated.** The issue is real but is a suggestion, not a
  critical. Say so and downgrade, with reasoning.
- **The fix would break something else.** The suggested fix is worse than the
  issue. Show what it breaks.
- **It's YAGNI.** (See above.) The observation is correct but addresses no
  present need.

Pushback is not defiance -- it is the other half of verification. A reviewer
who is never pushed back on is a reviewer whose wrong notes are shipping. Cite
code, not opinion: "At `auth.ts:42` the value is already non-null because of
the guard at `auth.ts:35`, so the null check the review requests is
unreachable" -- not "I don't think that's an issue."

## Graceful Correction When You Are Wrong

When verification confirms the reviewer is right and you were wrong, correct
it without theater:

- State plainly: "Verified -- `auth.ts:42` can be null when the cache misses.
  Fixing."
- Do not narrate your previous wrongness at length ("I was so sure, I can't
  believe I missed this..."). That centers your feelings, not the fix.
- Do not over-correct into sycophancy ("You're a genius, great catch!"). The
  reviewer did their job; acknowledge it and ship the fix.
- Do make the fix and verify it (step 6), then report the verified result.

The dignified response to being wrong is a correct fix, not a performance of
humility. The reviewer's evidence was right; your code is now right; that is
the complete transaction.

## Checklist

Before responding to a batch of review issues:

- [ ] Every issue was Read and Understood (steps 1-2), not bulk-answered.
- [ ] Every issue was Verified against the code (step 3), not agreed on trust.
- [ ] Every issue was Evaluated for whether it's a real defect at the stated
      severity (step 4), including a YAGNI check.
- [ ] Responses cite evidence (code, spec), not "you're right."
- [ ] Implemented changes were each verified before reporting back.
- [ ] Pushback, where made, cites the contradicting code.
- [ ] Corrections, where made, are stated plainly without sycophancy.

## Reference

- `skills/code-review/SKILL.md` -- REQUESTING mode, where this guide is
  applied to `code-reviewer` subagent feedback.
- `skills/verification-before-completion` -- the same verify-before-claim
  discipline, applied to review fixes.
- `skills/systematic-debugging` -- when a verified review issue reveals a bug,
  hand off here rather than ad-hoc fixing.
- `guidance/anti-rationalization.md` -- "the reviewer is probably right" is a
  rationalization that skips verification; the real question is "did I check?"
