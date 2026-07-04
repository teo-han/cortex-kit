---
name: test-driven-development
description: "When implementing code with risk score above 30, use this skill to apply test-driven development proportional to risk."
---

# Test-Driven Development (Risk-Proportional)

## Purpose

Apply test-driven development in proportion to a task's risk. TDD is **not
an Iron Law** that must be applied to every line — it is a smart gate that
spends the effort where mistakes cost the most. Low-risk work can skip it;
high-risk work cannot proceed without it.

Use this skill when the task's Risk score (see `guidance/task-scoring.md`)
is above 30. Below 30, TDD is optional and this skill need not be invoked.

## The RED-GREEN-REFACTOR Cycle

TDD proceeds in three disciplined steps, repeated for each behavior:

### RED -- Write a failing test first

Write exactly one test that describes the behavior you intend to add. Run
it. It must fail, and it must fail for the **right reason** — the code
doesn't have that behavior yet — not for a trivial reason like a syntax
error, a missing import, or a wrong assertion shape. If the test passes
immediately, it is testing nothing (or the behavior already exists); either
delete it or rewrite it to assert something it can actually fail for.

A RED test that fails for the wrong reason is worse than no test: it gives
the illusion of coverage while proving nothing. Always read the failure
output before moving on.

### GREEN -- Make it pass, minimally

Write the **simplest** code that makes the failing test pass. Do not add
behavior the test doesn't require. Do not generalize, parametrize, or
abstract ahead of the tests. The goal is a passing test, not a beautiful
implementation — beauty comes in the next step.

If you find yourself wanting to add "just in case" handling, write the test
that justifies it first; if you can't write that test, you don't need the
handling yet.

### REFACTOR -- Improve structure with the tests as a safety net

Now that the test passes, improve the code: extract duplication, rename for
clarity, simplify. Run the tests after each change. The tests stay green
throughout; if a refactor turns them red, you broke behavior — revert and
try again. The tests are what makes refactoring safe.

Never refactor during RED or GREEN — mixing behavior change with structural
change hides mistakes behind each other. One behavior change per cycle.

## Risk-Proportional TDD

The Iron Law ("always write the test first, always") produces ceremony on
low-risk work and fatigue that degrades high-risk work. Instead, scale TDD
to the Risk score:

### Risk <= 30 -- TDD optional

You may write tests if you want, but they are **not required**. A typo fix,
a constant update, a documentation change, or a pure formatting change
does not need a failing test first. If you do write tests, write them
after or alongside; the cycle is not mandated.

Why optional: forcing RED-GREEN-REFACTOR on a one-line constant change
costs more attention than the change risks, and trains the habit of writing
trivial tests that assert trivial things. Save the discipline for where it
matters.

### Risk 31-70 -- TDD recommended

Write tests unless you have an **explicit, stated reason not to**. Prefer
the RED-GREEN-REFACTOR cycle for the behavior-bearing parts of the change.
If you skip TDD for part of the work, write down why in the task report
(e.g., "the integration is only exercisable through the live server; unit
tests would mock the thing under test"). An unstated skip is a process
violation.

### Risk > 70 -- TDD mandatory

No production code is written before a failing test that justifies it. This
is a hard rule, not a preference. Auth, payments, data migration, security,
and core architecture changes fall here. If you cannot write a failing
test for a piece of behavior, that is a signal the behavior is
underspecified — resolve the spec gap before writing the code, do not
proceed on intuition.

| Risk | TDD stance | What's required |
|---|---|---|
| <= 30 | Optional | Nothing. Tests welcome but unrequired. |
| 31-70 | Recommended | Tests unless you state a reason to skip. |
| > 70 | Mandatory | Failing test first for every behavior; no exceptions. |

## Good vs. Bad Tests

### Good test

```javascript
describe("transfer", () => {
  it("moves the amount from source to destination", () => {
    const src = account(100);
    const dst = account(0);
    transfer(src, dst, 40);
    expect(src.balance).toBe(60);
    expect(dst.balance).toBe(40);
  });

  it("rejects transfer when source has insufficient funds", () => {
    const src = account(10);
    const dst = account(0);
    expect(() => transfer(src, dst, 40)).toThrow(InsufficientFunds);
    expect(src.balance).toBe(10); // unchanged on failure
  });
});
```

Why good: it asserts **observable behavior** (balances, thrown errors)
through the public interface. It would fail if `transfer` were wrong. It
does not reference internal fields the caller shouldn't know about, and it
checks the failure path leaves state untouched.

### Bad test

```javascript
describe("transfer", () => {
  it("calls source.withdraw then destination.deposit", () => {
    const src = spyOn(account(100), "withdraw");
    const dst = spyOn(account(0), "deposit");
    transfer(src, dst, 40);
    expect(src.withdraw).toHaveBeenCalledWith(40);
    expect(dst.deposit).toHaveBeenCalledWith(40);
  });
});
```

Why bad: it asserts the **implementation's call sequence**, not the
behavior. Refactor `transfer` to compute balances directly without
`withdraw`/`deposit` and this test breaks even though the behavior is
identical. It tests the mock, not the code. This is anti-pattern #1 in
`testing-anti-patterns.md`.

The rule: **a test should fail when behavior is wrong, and pass when the
implementation changes but behavior doesn't.** If your test breaks on a
behavior-preserving refactor, it is testing implementation, not behavior.

## Why Order Matters

Writing the test after the code lets the test conform to whatever the code
happens to do — including its bugs. The test becomes a description of the
current implementation, not a specification of intended behavior. Writing
the test first forces you to specify the behavior before you know how
you'll implement it, which is where the design value of TDD actually
lives. For Risk > 70, this specification-before-implementation discipline
is the entire point; doing it backwards removes the safety property even if
coverage looks the same on paper.

## Integration with `systematic-debugging`

When a RED test reveals a bug, or a GREEN step fails unexpectedly, do not
ad-hoc patch. Hand off to the `systematic-debugging` skill:

1. **Reproduce** -- turn the failing test into a minimal reproducer.
2. **Isolate** -- find the exact change that triggers the failure (bisect
   if needed).
3. **Understand** -- form a hypothesis for *why* it fails; confirm the
   hypothesis explains the symptom before touching code.
4. **Fix** -- make the smallest change that makes the reproducer pass
   without breaking other tests.
5. **Verify** -- re-run the full suite; add a regression test that would
   catch this class of bug in the future.

The RED-GREEN-REFACTOR cycle and `systematic-debugging` share the same
core discipline: understand before you change. Jumping straight to a fix
during TDD is the same anti-pattern as jumping straight to a fix during
debugging — it produces changes that mask the symptom without addressing
the cause.

## Verification Checklist

Before declaring a task done under this skill:

- [ ] Every behavior-bearing change for Risk > 70 has a failing test that
      was written before the implementation.
- [ ] For Risk 31-70, tests exist for the behavior-bearing changes, or an
      explicit reason for skipping is recorded.
- [ ] Each test fails for the right reason when the implementation is
      wrong (verify by temporarily breaking the code, or by reading the
      failure output during RED).
- [ ] Tests assert observable behavior, not implementation structure.
- [ ] Failure paths (errors, empty input, boundary conditions) are tested,
      not just the happy path.
- [ ] Refactoring left all tests green; no behavior changed during
      REFACTOR.
- [ ] No test-only methods were added to production classes (see
      `testing-anti-patterns.md`).
- [ ] Mocks, where used, mock at the right boundary and are complete (see
      `testing-anti-patterns.md`).

## Test Naming Convention

Test isimleri neyi test ettiğini net ifade etsin — "should"/"it" ile
davranışı tanımla, implementation detayını değil:

- ✅ `it("rejects transfer when source has insufficient funds", ...)`
- ✅ `it("moves the amount from source to destination", ...)`
- ❌ `it("works", ...)` — neyi test ettiği belirsiz
- ❌ `it("test1", ...)` — isim bilgi taşımıyor
- ❌ `it("calls withdraw then deposit", ...)` — implementation detayı,
  davranış değil (bkz. testing-anti-patterns.md #1)

Gruplama `describe` ile davranış kümeleri halinde, dosya başına tek bir
birim (sınıf/modül/fonksiyon) test et.

## Task Complete Report Format

TDD altında task tamamlanınca, rapor şu yapıyı izlesin:

```markdown
## Task Complete

**Test Durumu:** ✅ Tüm testler geçiyor / ⚠️ X test skip (gerekçe: ...)
**Coverage:** <etkilenen dosyalar için coverage delta>
**RED-GREEN-REFACTOR:**
  - RED: <kaç test yazıldı, hepsi doğru nedenle fail etti mi>
  - GREEN: <her test minimum implementasyon ile geçti>
  - REFACTOR: <refactor yapıldıysa, testler green kaldı mı>
**Risk-Orantılı Durum:**
  - Risk ≤ 30: TDD opsiyonel — <uygulandı mı>
  - Risk 31-70: TDD önerildi — <uygulandı mı, atlandıysa gerekçe>
  - Risk > 70: TDD zorunlu — <her behavior için failing test var mı>
**Verification Checklist:**
  - [ ] Her behavior-bearing change (Risk > 70) için failing test önce yazıldı
  - [ ] Testler observable behavior test ediyor, implementation değil
  - [ ] Failure path'ler test edildi (sadece happy path değil)
  - [ ] Refactor sonrası tüm testler green
```

## Reference

- `skills/test-driven-development/testing-anti-patterns.md` -- the five
  anti-patterns this skill guards against, each with a gate-function
  checklist.
- `guidance/task-scoring.md` -- how the Risk score is determined.
- `skills/systematic-debugging` -- for when a test reveals a bug.
