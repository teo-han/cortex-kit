# Project Knowledge Base

Atomic, single-topic records that cross-cut tasks. Unlike `thoughts/` (phase-based
artifacts tracing one piece of work end-to-end), `knowledge/` entries are
fine-grained facts: one decision, one convention, one gotcha, one bug-cause per
entry, indexed here.

This file is the index. Each row points to a detail file under `knowledge/`.
Update it via the `knowledge-base-update` skill whenever a learnable fact
emerges (architectural decision, non-obvious bug fix, third-party quirk,
project convention, answered research question, "tried X, failed because Y").

## Index

| Date | Type | Topic | Summary | Verified | Status |
|------|------|-------|---------|----------|--------|
| | | | | | |

**Status** reuses the `core/SCHEMA.md` artifact vocab (F-19):

- `active` (default) — current and trusted.
- `stale` — re-verify: **6 months+ old** OR tied to a framework/API/model
  version that has moved. Stale beats "deprecated": it is actionable
  (=re-verify) rather than vague.
- `archived` — superseded by a newer entry; kept for history.

## Types

- **decision** — architectural/tech-stack decision with the *why*
- **convention** — project naming/structure/pattern convention established
- **bug** — non-obvious bug, root cause + fix documented
- **gotcha** — third-party service/API quirk, limit, or surprise behavior
- **research** — answered research question after significant investigation
- **failed-approach** — "we tried X and it failed because Y" (prevents repeat)
- **pattern** — a positive reusable technique worth repeating (F-19; distinct from convention, which is a naming/structure rule)

## Format

Each entry lives at `knowledge/<slug>.md` (group related topics under
subfolders: `knowledge/auth/`, `knowledge/infra/`, etc.). Append a one-line
summary row to this index after writing the entry:

```
| <date> | <type> | [<topic>](./<slug>.md) | <one-line summary> |
```

## Relationship to `thoughts/`

Dual memory systems at different granularity:

- **`knowledge/`** (this file) — atomic facts, cross-cuts tasks.
- **`thoughts/shared/`** — phase-based artifacts (research → design → plan →
  review → handoff), one chain per task.

A design doc in `thoughts/shared/designs/` may reference a decision recorded
here ("see knowledge/INDEX.md row for auth token rotation strategy"). The two
complement, not duplicate.
