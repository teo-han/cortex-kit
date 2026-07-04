---
name: ponytail-debt
description: >
  Harvest every `ponytail:` comment into a debt ledger so deliberate shortcuts
  get tracked instead of forgotten. Use for /ponytail-debt or "what did
  ponytail defer". Changes nothing.
---

Every deliberate ponytail shortcut is marked with a `ponytail:` comment naming
its ceiling and upgrade path. This collects them into one ledger so a deferral
can't quietly become permanent.

## Scan

Grep the repo for comment markers, skipping `node_modules`, `.git`, and build
output:

`grep -rnE '(#|//) ?ponytail:' .`  (add other comment prefixes if your stack uses them)

Each hit is one ledger row. The comment prefix keeps prose that merely mentions
the convention out of the ledger.

## Output

One row per marker:

`<file>:<line>, <what was simplified>. ceiling: <the limit named>. upgrade: <the trigger to revisit>.`

The convention is `ponytail: <ceiling>, <upgrade path>`, so pull the ceiling
and the trigger straight from the comment. Want an owner per row too? add
`git blame -L<line>,<line>`.

Flag the rot risk: any `ponytail:` comment that names no upgrade path or
trigger gets a `no-trigger` tag, those are the ones that silently rot.

### Priority sort (F-39)

Sort the ledger by priority, not by file path — a shortcut in auth ranks above
one in a log formatter regardless of which file comes first alphabetically:

1. `no-trigger` (rot risk) AND high blast-radius (path touches auth / payment
   / data-migration / access-control) — highest priority.
2. `no-trigger` alone, or high blast-radius alone.
3. Has both a trigger and low blast-radius — lowest priority.

Within a tier, keep file order. This surfaces the shortcuts most likely to
cause real damage first, instead of burying them in whatever file happened to
be scanned first.

End with `<N> markers, <M> with no trigger.` Nothing found: `No ponytail: debt. Clean ledger.`

## Boundaries

Reads and reports only, changes nothing. To persist it, ask and it writes the
ledger to a file (e.g. `PONYTAIL-DEBT.md`). One-shot. "stop ponytail-debt" or
"normal mode" to revert.
