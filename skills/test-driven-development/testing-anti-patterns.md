# Testing Anti-Patterns

Companion to `skills/test-driven-development/SKILL.md`. Each anti-pattern
below defeats the purpose of testing: the suite looks green but proves
nothing, or it constrains the implementation without constraining
behavior. Each comes with a **Gate Function** — a checklist you run before
accepting a test (or a test suite) as valid. If any gate question fails,
the test is not doing its job; fix the test, not the gate.

A "gate function" here is a boolean check: the test is admitted (passes the
gate) only if every question is answered Yes / No as specified.

---

## Anti-Pattern 1: Testing Mock Behavior

### What it is

The test asserts that the code under test called certain methods on a mock,
in a certain order, with certain arguments — instead of asserting the
**outcome** the code is supposed to produce.

```javascript
it("registers the user", () => {
  const db = mock(Db);
  const mailer = mock(Mailer);
  register(db, mailer, user);
  expect(db.insert).toHaveBeenCalledWith("users", user);
  expect(mailer.send).toHaveBeenCalledWith(welcomeEmail(user));
});
```

### Why it's bad

The test locks in the implementation's call sequence. Refactor `register`
to batch the insert, or to send mail asynchronously, and the test fails
even though the user is still registered correctly. The test now **resists
improvement** rather than enabling it — the opposite of what tests are for.
It also tends to pass when the implementation is wrong but happens to call
the mocks in the expected order (e.g., `insert` is called but throws and is
swallowed; the mock still "saw" the call).

### Gate Function -- "Test the outcome, not the calls"

- [ ] Does the test assert an observable result (return value, persisted
      state, emitted event, thrown error) rather than a call sequence?
      (Required: Yes)
- [ ] If all mocks were replaced with real fakes that produced the same
      outcomes through different internal calls, would the test still pass?
      (Required: Yes)
- [ ] Does the test still fail if the code produces the wrong *outcome*
      even while making the "right" calls? (Required: Yes)
- [ ] Is the mock used only to isolate a slow/external dependency, not to
      observe the code's internal choreography? (Required: Yes)

Admit the test only if all four are Yes.

---

## Anti-Pattern 2: Test-Only Methods in Production Classes

### What it is

A method, constructor argument, or setter exists on a production class
solely so a test can reach internal state or inject a dependency that
production wiring never uses.

```java
public class OrderProcessor {
  private DiscountStrategy discount; // package-private for tests
  void setDiscountForTest(DiscountStrategy d) { this.discount = d; }
  // ...
}
```

### Why it's bad

Production code now carries surface area that exists only to serve tests.
That surface area is a maintenance burden, a possible security or
consistency hazard (a path production never exercises but must keep
correct), and a sign the class's seams are in the wrong place — if a test
needs to reach in, the dependency should be injectable through the public
constructor, not a test back door. It also couples tests to internals,
making refactors harder, which is the same harm as Anti-Pattern 1.

### Gate Function -- "No back doors in production"

- [ ] Does every public/package-visible member of the production class
      have a caller in production code (not just tests)? (Required: Yes)
- [ ] Is the class's testability achieved through its normal dependency-
      injection seams (constructor/method parameters), not test-only
      setters or accessors? (Required: Yes)
- [ ] A grep for "test" in production class names/members returns nothing?
      (Required: Yes)
- [ ] Could a reader understand the class's API without knowing tests
      exist? (Required: Yes)

Admit the design only if all four are Yes.

---

## Anti-Pattern 3: Mocking Without Understanding Dependencies

### What it is

A test mocks a dependency — often a third-party library or a deep internal
module — without understanding what that dependency actually does. The mock
returns whatever makes the test pass, which may be behavior the real
dependency would never produce.

```javascript
it("charges the customer", () => {
  const payments = mock(PaymentGateway);
  payments.charge.mockReturnValue({ ok: true }); // does the real API return ok?
  charge(payments, 50);
  expect(...).toBe(...);
});
```

### Why it's bad

The mock's behavior is a fiction the author invented. The real
`PaymentGateway` might return `{ status: "captured" }`, or throw on
decimal amounts, or require a currency field. The test passes against the
fiction and fails in production against reality. Mocking what you don't
understand converts a test from a safety net into a false credential: it
"covers" the code while proving nothing about its real-world behavior.

### Gate Function -- "Mock only what you know"

- [ ] Can you describe, from reading the real dependency's contract (docs
      or source), the exact shape and semantics of what the mock returns?
      (Required: Yes)
- [ ] Does the mock's return value match a value the real dependency can
      actually produce (including error/edge shapes)? (Required: Yes)
- [ ] Have you checked whether the dependency has behaviors the mock
      omits (validation, async timing, retries) that could affect the
      code under test? (Required: Yes)
- [ ] Is the dependency mocked at a **boundary** (external service, IO,
      clock) rather than an internal helper you could just use for real?
      (Required: Yes)

Admit the mock only if all four are Yes. If you cannot answer the first
three, do not mock — use the real dependency (or a real fake) and accept
the slower test.

---

## Anti-Pattern 4: Incomplete Mocks

### What it is

A mock implements only the methods the happy path calls. The code under
test then takes a different branch — an error path, a fallback, a retry —
and the mock returns `undefined`, throws `TypeError`, or silently no-ops,
producing a failure that has nothing to do with the code's correctness.

```javascript
const db = mock(Db);
db.findUser.mockReturnValue(user); // findById not stubbed -> undefined
// code under test calls db.findById on a cache miss -> NPE in the test
```

### Why it's bad

The test fails for a reason unrelated to the behavior under test. The
author either "fixes" the test by stubbing the method to make it pass
(reinforcing Anti-Pattern 3) or ignores the failure as a flaky mock issue.
Either way the suite loses credibility: a failing test that's a mock
problem trains people to ignore failures, which is how real bugs get
shipped. Incomplete mocks also hide the fact that the code under test has
more dependencies than the test acknowledged.

### Gate Function -- "Mock the whole contract or use the real thing"

- [ ] Does the mock implement the full interface/contract of the
      dependency, not just the methods the happy path touches? (Required:
      Yes)
- [ ] For every method the code under test *could* call on this
      dependency (including error/fallback branches), does the mock define
      a deliberate, contract-accurate response? (Required: Yes)
- [ ] Does the mock fail loudly (e.g., throw "not stubbed") on unexpected
      calls rather than returning `undefined` silently? (Required: Yes)
- [ ] Is the set of stubbed methods derived from the code's actual
      branches, not just the path you intended to test? (Required: Yes)

Admit the mock only if all four are Yes. If stubbing the full contract is
too much, that's a signal the dependency is too complex to mock — use a
real fake or the real dependency instead.

---

## Anti-Pattern 5: Integration Tests as Afterthoughts

### What it is

Unit tests mock every collaborator and pass in isolation. The integration —
whether the units compose correctly, whether real wiring and config and
schema work end to end — is left for "later" and never written. The suite
is green, the units are correct in isolation, and the system is broken
because the seams don't fit.

### Why it's bad

Most production bugs live at the seams: a unit returns a shape its caller
doesn't expect, a config key is wrong, a migration wasn't applied, a
serializer drops a field. Unit tests with comprehensive mocks cannot catch
these by construction — the mocks define the seams as working. Treating
integration tests as optional afterthoughts means the highest-value tests
are the ones most likely to be missing. The result is a codebase with high
coverage and frequent production failures.

### Gate Function -- "Test the seams, not just the units"

- [ ] For every behavior that spans two or more real components (service +
      repository, serializer + deserializer, handler + database), is there
      a test that exercises them together with real (or real-fake)
      collaborators rather than mocks of both? (Required: Yes)
- [ ] Does at least one test run the change against the real database /
      queue / external contract (or a faithful test double), not a mock
      of it? (Required: Yes for Risk > 50)
- [ ] Are the integration tests run in CI on every change, not gated
      behind a manual step? (Required: Yes)
- [ ] Is there a test that would fail if the wiring/config/schema were
      wrong, even if every unit passed in isolation? (Required: Yes)

Admit the suite only if all four are Yes. If integration tests are too slow
for every-commit CI, split them: fast seam tests every commit, full
end-to-end on merge. Do not drop them entirely — "slow" is not "absent".

---

## Using These Gates

Run the relevant gate whenever you add or review a test:

1. Identify which anti-pattern the test is closest to (often more than
   one).
2. Answer every gate question honestly — a "Yes" you can't justify with a
   concrete reason is a No.
3. If any question fails, fix the test (or the design) before merging.
   The gate is the bar; do not lower it to make the test pass.

These gates are conservative on purpose. A test that fails a gate but
ships anyway is worse than no test: it consumes CI time, provides false
confidence, and makes future refactors harder. When in doubt, delete the
weak test and write a behavior-asserting one in its place.
