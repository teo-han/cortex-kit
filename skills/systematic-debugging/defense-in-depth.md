# Defense in Depth

## Purpose

After `root-cause-tracing.md` finds the one cause of one bug, the question is
not "is this bug fixed?" but "can this *class* of bug happen again?" A single
fix closes one hole. Defense in depth closes the class by adding validation at
every layer the bad data passed through, so that the next time a bad value
appears -- from a different trigger -- it is caught before it propagates.

This is the final step of `systematic-debugging`: trace the cause, fix it, then
harden the path so the cause's cousins cannot repeat the trip. It is not
defensive programming for its own sake -- each guard is placed at a layer the
traced bug actually traveled, justified by the real failure, not by
speculation about what "might" go wrong.

## The 4 Layers

Validation is added at the layers data passes through, from the outside in.

### Layer 1 -- Entry Point Validation

The system boundary: HTTP handlers, public API functions, file parsers,
message consumers, anything that takes input from outside the codebase's
control. Bad data usually enters here. Validate at the door:

- Reject malformed input with a clear error before it reaches any logic. The
  error should name what was wrong and where it came from.
- Assert non-empty / well-shaped responses from external services. In the
  traced example (`root-cause-tracing.md`), `fetchCart` returning `''` for a
  valid id is an entry-point failure -- Layer 1 catches it instead of letting
  an empty cart silently flow into pricing.
- Never trust an external response to be well-formed because "it usually is."
  "Usually" is the exact gap a bug crawls through.

Layer 1 turns "the system silently processed garbage" into "the system refused
garbage loudly at the boundary."

### Layer 2 -- Business Logic Validation

Inside the logic, at each transformation. Even if entry input was valid, a
transformation can produce an invalid intermediate value (a negative price, an
empty list where one item is required, a total that does not equal its parts).
Validate invariants at the points they hold:

- After a computation that should preserve an invariant, assert it: a cart's
  subtotal must equal the sum of its line prices; a balance must not go
  negative in a non-overdraft account.
- Fail fast. An assertion that fires at the wrong intermediate is far cheaper
  to debug than a wrong final output whose origin is now buried.
- The invariant you assert is the one the traced bug violated. You are
  encoding the lesson of this specific bug as a permanent check.

Layer 2 catches bugs that arise *inside* the system even when the entry was
clean -- the class of bug Layer 1 cannot see.

### Layer 3 -- Environment Guards

The conditions the code assumes about its environment: a required env var is
set, a needed service is reachable, a feature flag matches the code path, the
schema version matches what the code expects. Failures here look like logic
bugs but are really configuration mismatches.

- At startup, fail loudly if a required dependency is missing rather than
  running and producing mysterious nulls deep in a request.
- Gate behavior on the condition it depends on: "if the payments service is
  not configured, do not expose the checkout path," not "attempt checkout and
  crash in the payments client."
- These guards are cheap and prevent the entire class of "works in dev, breaks
  in prod because X was unset" bugs.

Layer 3 prevents the environment from silently manufacturing the same bad
values that bad input would.

### Layer 4 -- Debug Instrumentation

Permanent observability for the value the bug traveled on, so the next
occurrence is visible before a user reports it. Unlike the temporary logging
in `root-cause-tracing.md`, this is deliberate and stays.

- Structured logs or metrics on the invariant from Layer 2: count of
  "subtotal mismatch" events, alert on any.
- A trace span or log at each layer the bad data passed through, tagged so a
  future incident shows the full chain without re-adding prints.
- Error reports that include the originating input (sanitized), not just the
  final exception, so the next investigator does not have to re-trace from
  scratch.

Layer 4 does not prevent the bug -- it makes recurrence diagnosable in minutes
instead of the hours the first trace took.

## How to Prevent the Same Class Recurring

A single fix answers "why did *this* happen once." Defense in depth answers
"why can *this kind* never happen again." The method:

1. **Re-read the trace** from `root-cause-tracing.md`. List every layer the bad
   value passed through unchanged.
2. **At each layer, ask: what would have caught it?** Write the specific check
   that would have rejected or flagged the bad value at that layer.
3. **Add the check where it is cheapest and earliest.** Prefer Layer 1 (reject
   at the boundary) over Layer 4 (log after the fact). Earlier and cheaper is
   better; later guards are backstops, not primary defenses.
4. **Add a regression test per layer.** Each guard gets a test proving it
   fires on the bad input and passes on the good. A guard without a test is
   aspiration; a guard with a test is a contract.
5. **Record the class, not just the case.** In the learning loop, note the bug
   class ("external service can return empty for valid id") and the layers now
   guarding it, so a future similar bug is recognized as the same class.

Do not add guards speculatively at layers the bug never touched. That is the
YAGNI violation this skill exists to avoid -- defense in depth is justified by
a real failure path, not by imagining new ones. Every guard you add should map
to a link in a real trace.

## When to Stop

You have enough defense when each layer the traced bug traveled has a guard
and a test, and re-reading the trace you cannot find a link where the same
bad value would still pass silently. More than that is ceremony. The goal is a
closed class, not an armored codebase.
