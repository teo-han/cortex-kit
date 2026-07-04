---
name: systematic-debugging
description: "When debugging an issue, use this skill to follow a structured 4-phase approach: root cause investigation, pattern analysis, hypothesis testing, and implementation."
---

# Systematic Debugging

## Purpose

Turn a bug from a panic into a procedure. Debugging fails when it becomes
guess-and-check: you change something, run it, hope, and repeat. This skill
imposes a 4-phase sequence that forces **understanding before change** -- the
same discipline the `test-driven-development` skill enforces for new code,
applied here to broken code.

Use this skill whenever a failure is not trivially explained. A typo you can
see and fix in one read does not need it. Anything that requires you to form
a hypothesis does.

## The Core Discipline

Two rules govern every phase:

1. **Understand before you change.** A fix applied to a symptom you do not
   understand is a guess. Guesses that happen to work teach nothing and leave
   the root cause in place to resurface later.
2. **One cause, one change.** Each cycle investigates one hypothesis and makes
   one change. Stacking multiple "maybe this" edits at once makes it
   impossible to tell which one mattered, and hides which one was actually
   irrelevant.

## Phase 1 -- Root Cause Investigation

Before forming any hypothesis, gather evidence. Do not skip to fixes.

1. **Read the error.** Read the full error message and stack trace, not just
   the first line. The first line is the symptom; the frames below it are the
   path that got there. Copy the exact text -- paraphrasing an error strips
   the detail that identifies the cause.
2. **Reproduce consistently.** Turn the failure into a command or test you can
   run on demand. A bug you can reproduce is a bug you can fix; a bug that
   happens "sometimes" stays a bug. If you cannot reproduce it, your first
   task is to build a reproducer, not to fix anything.
3. **Check recent changes.** Run `git log` and `git diff` on the files in the
   stack trace. Most bugs are recent -- introduced in the last few commits. If
   a regression, bisect to the commit that introduced it (see
   `root-cause-tracing.md`).
4. **Gather evidence.** Capture state at the point of failure: inputs,
   intermediate values, environment. Add a log or breakpoint at the failing
   line and record what is actually there, not what you assume is there.
5. **Trace the data flow.** Follow the bad value backward: where did it enter,
   what transformed it, where did it diverge from what you expect? A bug is
   usually a value that is wrong by the time it reaches the line that breaks.
   The line that breaks is rarely the line that is wrong.

Output of Phase 1: a written symptom statement ("X fails with Y when Z") and a
reproducer. Do not proceed to Phase 2 without both.

## Phase 2 -- Pattern Analysis

Now compare the failing case against things that work.

1. **Find a working example.** Locate a code path, input, or test that does
   the same kind of thing and succeeds. If the bug is "uploads fail," find a
   successful upload path through the same code.
2. **Compare the two.** What differs between the working case and the failing
   one? Inputs, types, state, order of operations, environment, permissions,
   size, timing. List every difference you can observe.
3. **Identify the meaningful difference.** Most differences are noise
   (cosmetic, environmental). One of them is the cause. Eliminate differences
   one at a time from the failing reproducer -- when removing a difference
   makes the bug disappear, you have a candidate cause.

This phase turns "it doesn't work" into "it works when A but fails when B,"
which is the smallest possible distance between working and broken. The cause
lives in that distance.

## Phase 3 -- Hypothesis and Testing

Form a single, falsifiable hypothesis and test it in isolation.

**When multiple hypotheses are alive (F-28)** — order them by **cheapest-to-
falsify first**, not by gut likelihood. The hypothesis that takes the least
effort to eliminate (a `console.log`, a one-line guard, a check against an
existing test) goes first: discarding it cheaply is maximum information per
unit effort. Expensive hypotheses (a full repro build, an integration harness)
are deferred until the cheap ones are exhausted. Do NOT rank by "most likely"
— gut likelihood is a fabricated confidence score; test-cost is objective.

1. **State one hypothesis.** Write it as a sentence: "The bug occurs because
   `parseConfig` receives `null` when the file is missing, and the null path
   is unhandled." One cause, stated concretely.
2. **Predict the consequence.** "If this is right, then adding a null check at
   `parseConfig` line 42 will make the reproducer pass, and nothing else I
   change will be necessary."
3. **Make the minimal change.** The smallest edit that tests the hypothesis --
   not a comprehensive rewrite, not "while I'm here" cleanups. You are testing
   a hypothesis, not shipping a fix yet.
4. **Verify before continuing.** Run the reproducer. If it passes, you have
   evidence for the hypothesis -- not proof yet (see Phase 4). If it fails,
   your hypothesis is wrong: revert the change, return to Phase 2, and form a
   new hypothesis. Do not pile a second change on top of a failed first one.

A hypothesis that fails is data, not a setback. It eliminates one cause and
narrows the search. Stacking changes on a failed hypothesis turns data into
noise.

## Phase 4 -- Implementation

You have a change that makes the reproducer pass and a hypothesis it supports.
Now make it a real fix.

1. **Create a failing test.** Write a test that captures the bug and fails
   against the original (unfixed) code. This is the regression test. Apply the
   `test-driven-development` skill's RED step: confirm it fails for the right
   reason.
2. **Apply the single fix.** Re-apply (or keep) the minimal change from
   Phase 3. The failing test should now pass (GREEN).
3. **Verify the full suite.** Run the entire test suite, not just the new
   test. A fix that breaks another test has not fixed the bug -- it has
   relocated it. Investigate any new failure with the same process; do not
   dismiss it as "unrelated."
4. **Confirm root cause, not symptom.** Re-read your hypothesis and the
   evidence. Does the fix address why the bad value existed, or does it merely
   paper over the line that broke? A fix at the symptom line that leaves the
   upstream cause intact is a future bug. If you fixed a symptom, continue
   tracing upward using `root-cause-tracing.md`.

Only after the suite is green and the root cause is confirmed is the bug
closed. Then harden the code so this class of bug cannot recur -- see
`defense-in-depth.md`.

## The 3+ Failed Fixes Rule

If you apply three fixes and the bug persists (or moves), **stop fixing.**
Three failed fixes is a signal that your mental model of the system is wrong,
not that you need a fourth attempt. Continued guessing at that point is pure
trial-and-error and will make the code worse -- each failed fix leaves stray
edits that obscure the real cause.

Instead, question the architecture of your understanding:

- Is the bug actually where the stack trace points? Stack traces show where
  the failure surfaced, not where the cause originated.
- Are you debugging the right layer? A "database bug" that is really a caching
  bug will never yield to database fixes.
- Is there a hidden second bug masking the first? Two bugs can interact so
  that fixing one reveals (or hides) the other.
- Is the reproducer actually exercising the failing path? A reproducer that
  passes through different code than the production failure proves nothing.

Return to Phase 1 with these questions. Re-gather evidence from scratch; do
not build on the contaminated state of three partial fixes. Revert your
experimental changes first so you are debugging the real system, not your
attempts to fix it.

## Red Flags

| Signal | What it usually means | Do this instead |
|---|---|---|
| "It works on my machine" | Environment or state differs from production | Capture the exact environment and inputs; reproduce in the failing environment, not yours |
| Fixing the same bug a third time | You fixed a symptom, not the cause | Trace to the root cause (`root-cause-tracing.md`) before the next fix |
| A fix that introduces a new failure | The fix changed behavior something depended on | Treat the new failure as part of the same investigation, not separate |
| "I'll just add a try/catch" | You don't understand the failure, so you'll silence it | Investigate first; catching an error you don't understand hides the cause |
| Tests pass but production breaks | The tests don't exercise the failing path | Write a reproducer from the production failure, then a test from that |

## Integration with `test-driven-development`

`systematic-debugging` and `test-driven-development` share one discipline:
specify the behavior before you change the code. In TDD the spec is a failing
test written before the implementation; in debugging the spec is a reproducer
written before the fix. Both forbid the same anti-pattern -- changing code
before you can state what it should do and prove it doesn't.

Concretely:

- A failing test that reveals a bug is already a reproducer. Start
  `systematic-debugging` at Phase 2 (you have reproduction and recent-change
  context from the test).
- Phase 4's "create a failing test" step **is** TDD's RED, applied to
  regression. The skills hand off cleanly -- debugging ends by producing the
  regression test that TDD would have wanted.
- Do not ad-hoc patch a failing test to green. That is the debugging
  equivalent of writing the test after the implementation: it lets the bug
  conform to whatever the code happens to do. See
  `skills/test-driven-development` -- "jumping straight to a fix during TDD is
  the same anti-pattern as jumping straight to a fix during debugging."

## Verification Checklist

Before declaring the bug fixed under this skill:

- [ ] The bug has a reproducer that fails on the original code.
- [ ] A single hypothesis was stated and tested in isolation.
- [ ] No more than one fix was applied per hypothesis cycle.
- [ ] A regression test exists that fails without the fix and passes with it.
- [ ] The full test suite is green -- no new failures introduced.
- [ ] The fix addresses the root cause, not the symptom line (confirmed by
      re-reading the hypothesis and evidence).
- [ ] If the same class of bug could recur, `defense-in-depth.md` guards were
      added at the appropriate layers.

## Reference

- `skills/systematic-debugging/root-cause-tracing.md` -- trace a bug backward
  through the call chain to the originating trigger, when the failing line is
  not the guilty line.
- `skills/systematic-debugging/defense-in-depth.md` -- after the fix, add
  validation at every layer the bad data passed through so the class of bug
  cannot recur.
- `skills/test-driven-development` -- the sibling discipline; Phase 4's
  regression test is TDD's RED applied to a bug.
- `guidance/task-scoring.md` -- the Risk score that sets how much rigor this
  debugging session demands.
