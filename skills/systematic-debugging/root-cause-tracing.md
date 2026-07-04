# Root Cause Tracing

## Purpose

When the line that fails is not the line that is guilty. Most debugging stops
at the symptom -- the exception, the null reference, the wrong output -- and
fixes it there. That fix masks the cause, which lives upstream: a bad value
was produced earlier, passed through several layers untouched, and broke when
something finally relied on it. This document is the technique for tracing a
bug backward through the call chain to the originating trigger, so Phase 4 of
`systematic-debugging` fixes the cause instead of the symptom.

Use this when Phase 2-3 of `systematic-debugging` keeps pointing you at the
same failing line, your fixes there do not hold, or the 3+ failed fixes rule
has fired.

## The 5-Step Backward Trace

### Step 1 -- Observe the symptom

Record exactly what fails, where, and under what conditions. Write it down,
do not hold it in your head:

```
Symptom : [what goes wrong, e.g. "order.total is 0 at checkout"]
Where   : [file:line of the failure, e.g. checkout.ts:88]
When    : [triggering condition, e.g. "only for orders with a discount code"]
```

The symptom is the **end** of the chain, not the cause. Everything from here
goes backward.

### Step 2 -- Find the immediate cause

At the failing line, what value or state is wrong? Identify the specific
variable, argument, or condition that is not what it should be. This is the
**proximate cause** -- the last link in the chain, usually still not the root.

```
Immediate cause : [e.g. "order.subtotal is 0, so total = subtotal - discount = 0"]
```

### Step 3 -- Trace upward through the call chain

For the wrong value, ask: who produced it, and who called them? Walk
backward:

- Where was `order.subtotal` set? Find the assignment (`grep` for the field,
  read the constructor/factory).
- What did that code receive as input? Trace its arguments back to their
  caller.
- Repeat. At each frame, record the function, the `file:line`, the value that
  was wrong there, and where it came from.

Write the chain as a list, newest frame first:

```
checkout.ts:88        total = subtotal - discount       (subtotal=0)
pricing.ts:41         order.subtotal = sum(line.price)  (line.price loaded empty)
loader.ts:17          lines = parseCart(rawCart)         (parseCart returned [])
api.ts:203            rawCart = await fetchCart(id)      (fetchCart returned "" for promo carts)
```

Each row is a link. A break in the chain -- a value you cannot trace to a
source -- is itself a clue: that is where an assumption is hiding.

### Step 4 -- Find the original trigger

Follow the chain until you reach the first link that is wrong **and whose
input was correct.** That link is the root cause: it had good data and
produced bad data. Everything downstream merely propagated the badness.

In the example above, `api.ts:203` received a valid cart id and returned an
empty string for promo carts -- correct input, wrong output. That is the
origin. The empty `lines`, the zero `subtotal`, the zero `total` are all
consequences, not causes.

If you reach the system boundary (a user input, an external API response, a
config file) and the value is wrong there, the trigger is outside the code:
an invalid input, a malformed response, a misconfiguration. The fix is then
validation at the entry point (see `defense-in-depth.md`, Layer 1), not logic
deeper in.

### Step 5 -- Confirm the full chain

Prove the trace by predicting the symptom from the trigger. "If
`fetchCart('promo-123')` returns `''`, then `parseCart('')` returns `[]`,
then `subtotal = 0`, then `total = 0` at checkout." Reproduce each hop in
isolation -- a small test or a log at each frame. If the prediction holds end
to end, you have the root cause. If a hop does not reproduce, your chain has
a gap or a second cause; return to Step 3 for that segment.

A trace you can replay forward from trigger to symptom is a confirmed root
cause. A trace you cannot replay is a story, not a diagnosis.

## Stack Trace Instrumentation

When the chain is not obvious from reading, instrument it. Add temporary
logging at each suspected frame that prints the function name, the `file:line`,
and the value in question. Run the reproducer and read the log top to bottom --
it is the call chain printed for you.

For errors whose stack trace is swallowed or async-shallow, rethrow or log
with the captured stack:

```javascript
throw new Error(`pricing: subtotal=0 for order ${id}`, { cause: err });
// or
console.error("pricing trace", { id, lines, subtotal, stack: new Error().stack });
```

Remove all instrumentation before the fix lands. It exists to find the cause,
not to ship with it. Permanent observability belongs in `defense-in-depth.md`'s
Layer 4, added deliberately, not as leftover debug prints.

## Find-Polluter Bisection

When a test fails because of state polluted by an earlier test, the failing
test is innocent -- the polluter is upstream in the run order. Linearly
reading every test is slow. Use bisection:

1. Note the failing test and confirm it passes in isolation.
2. Run it after the first half of the suite. Passes? The polluter is in the
   second half. Fails? It is in the first half.
3. Halve the suspected range and repeat. Each run cuts the search space in
   half.
4. Converge to the single test whose execution poisons the failing one. That
   is the polluter -- the original trigger of this chain.

This is the same bisect logic as `git bisect` for commits, applied to test
order. It turns an O(n) scan into O(log n). The polluter is rarely obvious
from its own name; finding it by effect, not by reading, is what makes
bisection worth the setup.

## Real Example Format

Record a confirmed trace so the next investigation can learn from it. Append
to the task's notes or the learning loop:

```
Bug      : order total is 0 for discount-code orders
Symptom  : checkout.ts:88, total = subtotal - discount, subtotal=0
Chain    :
  checkout.ts:88    total computed from subtotal=0
  pricing.ts:41     subtotal = sum([]) = 0
  loader.ts:17      parseCart('') = []
  api.ts:203        fetchCart('promo-123') = ''   <- ROOT
Root cause : fetchCart returns '' for promo carts (missing promo branch)
Trigger    : external -- promo cart id not handled by fetchCart
Fix        : api.ts -- handle promo carts; return parsed cart
Guard      : defense-in-depth Layer 1 -- validate non-empty cart response
Regression : test fetchCart('promo-123') returns non-empty cart
```

The format is deliberately rigid: symptom, chain, root, trigger, fix, guard,
regression. A trace that cannot fill every field is incomplete -- keep
investigating until it can.

## After the Fix

Once the root cause is confirmed and fixed, the data traveled through several
layers that all failed to catch it. Each of those layers is now a place the
same class of bug could recur. Add validation at every layer the bad value
passed through -- see `defense-in-depth.md`. Tracing finds the one cause;
defense in depth prevents the whole class.
