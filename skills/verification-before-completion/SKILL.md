---
name: verification-before-completion
description: "Before claiming any task is complete, use this skill to verify with fresh evidence — no claims without proof."
---

# Verification Before Completion

## Purpose

The last gate before any task is declared done. Every pipeline ends here:
Fast Path, Standard, High Assurance, Critical -- all funnel into this skill
before "complete" may be claimed. Its single rule: **a claim of completion is
only valid if backed by fresh evidence produced after the work was finished.**
Memory of having run something earlier is not evidence. Intention is not
evidence. "It should work" is not evidence.

## The Core Principle

**Claiming work is complete without verification is dishonesty.** Not
optimism, not sloppiness -- dishonesty. "Done" is a factual claim about the
state of the world, and making it without checking the state is asserting a
fact you have not established. The downstream consequences (merge, release,
handoff, another agent building on your output) all trust that "done" means
*verified done*. An unverified "done" propagates a lie into every step that
follows.

This is stated bluntly because the temptation to soften it is the failure
mode. "Essentially done," "should be fine," "I'll verify later" are all
unverified claims wearing polite clothing. They have the same effect as a
bare lie: the next step proceeds on false ground.

## The 5-Step Gate Function

Run this sequence for every completion claim. No step may be skipped.

1. **Identify** -- State precisely what you are about to claim is complete.
   "The bug fix is done" is too vague. "The null-pointer crash in
   `checkout.ts:88` is fixed and no longer reproduces" is a claim you can
   test. If you cannot state it testably, you cannot verify it.
2. **Run** -- Execute the command that produces evidence for that specific
   claim: the test suite, the linter, the build, the reproducer. Run it now,
   after the work -- not from memory of a run before the last edit.
3. **Read** -- Read the actual output. Do not glance and assume green. Read
   the failures if there are any; read the warnings even if the run passed.
   A passing run with a new deprecation warning is not a clean run.
4. **Verify** -- Confirm the output actually supports the claim. "Tests
   passed" supports "the fix doesn't break existing behavior" only if the
   test suite includes the affected behavior. A green run of unrelated tests
   does not verify a checkout fix.
5. **Claim** -- Only now state the claim, and cite the evidence: "Fixed:
   `checkout.ts:88` null crash. Evidence: `npm test` green (248 tests),
   reproducer `repro.js` no longer crashes, `npm run lint` clean." The
   citation is part of the claim -- a claim without its evidence is
   unverified by definition.

Steps 1-4 exist to make step 5 honest. Most "done" claims skip straight to 5
and are worthless; the value is in producing the evidence first.

## Evidence Required Per Claim Type

Different claims need different evidence. Match the proof to the claim.

| Claim | Required evidence | Not sufficient |
|---|---|---|
| "Tests pass" | Full suite run, output shown, count and result stated | "I wrote tests for it" |
| "Lint/typecheck clean" | Linter/typechecker run on changed files, exit code 0 | "It should pass lint" |
| "Build succeeds" | Build command run, artifact produced or exit 0 | "No build errors that I saw" |
| "Bug is fixed" | Reproducer that crashed before, doesn't now; full suite still green | "I changed the line that looked wrong" |
| "No regressions" | Full suite green plus a regression test for the fixed behavior | Only the new test passing |
| "Agent/subagent task complete" | The reviewer's verdict of PASS, plus re-run of the agent's claimed verifications | The agent's own `DONE` report |

The last row is the most violated: an implementer's `DONE` is a claim, not
evidence. Verify it the same way -- re-run, read output, confirm -- or
dispatch a reviewer who does. See `skills/subagent-driven-development` ("Do
not trust the report").

## Red Flags

These phrases in your own thinking mean you are about to claim without
verifying. Stop and run the gate function.

- **"It should work."** "Should" means you have not checked. Run it.
- **"It probably passes."** "Probably" is a guess dressed as confidence. Run
  it and turn probably into does or does not.
- **"I'm pretty sure I ran the tests."** Memory of a past run is not evidence
  of the current state. Run it again, now, after the last edit.
- **Expressing satisfaction before verifying** -- "Looks good!", "That should
  do it." Feeling done is not being done. The feeling is the moment to verify,
  not to declare.
- **Claiming done because the change was small** -- small changes break things
  too, and small changes are the ones most likely to skip verification because
  they "obviously" can't break. Verify regardless of size.

If you notice yourself using "should," "probably," "I think," or "likely" in a
completion claim, that sentence is the signal to stop and run the gate
function. Every one of those words marks the spot where evidence is missing.

## Rationalization Check

Before declaring complete, scan `guidance/anti-rationalization.md`. The
relevant rows for this skill:

- "Tests aren't needed, it already works" -- per `test-driven-development/SKILL.md`'s
  risk tiers, TDD is mandatory above Risk 70 and recommended (skip only with a
  stated, recorded reason) at 31-70; "it already works" is the unverified
  claim this skill rejects either way.
- "We can skip the checkpoint, it's fine" -- per `guidance/checkpoints.md`'s
  Checkpoint Table, activation is by pipeline level (e.g. Standard+ for
  After Research), not a Risk threshold -- a Standard Path task can have
  Risk near 0 and still have a mandatory checkpoint. The verification gate
  *is* the checkpoint; skipping an active one is the process violation.
- "Not worth recording in the learning loop" -- is this a recurring pattern?
  An unrecorded outcome can't feed calibration, and the next task can't learn
  from a verification you didn't document.

If your reason for skipping verification matches a row, you are rationalizing.
Run the gate.

## Checklist

Before stating any task is complete:

- [ ] The claim is stated testably (Step 1).
- [ ] Evidence was produced by a run *after* the last edit (Step 2).
- [ ] The output was actually read, including warnings (Step 3).
- [ ] The output genuinely supports the specific claim (Step 4).
- [ ] The claim cites its evidence (Step 5).
- [ ] No "should" / "probably" / "I think" appears in the completion statement.
- [ ] For subagent work, the reviewer's PASS (not the implementer's DONE) is
      the evidence.

## Reference

- `guidance/anti-rationalization.md` -- the rationalization table to scan
  before skipping this gate.
- `guidance/checkpoints.md` -- this skill implements the Before Release
  checkpoint for Critical Path.
- `skills/systematic-debugging` -- when verification reveals the fix didn't
  hold, hand back to debugging rather than re-declaring done.
- `skills/test-driven-development` -- its Verification Checklist feeds this
  skill's evidence for test-bearing work.
