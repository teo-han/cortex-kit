---
type: handoff
date: 2026-06-25
status: in-progress
upstream: null
---

# Handoff: <topic>

> Canonical template for handoff documents. Replace angle-bracketed
> placeholders. Keep the seven sections in order. If a section is genuinely
> empty, write "none" rather than deleting it — "none" signals the section was
> considered and found empty, which is different from "forgotten". See
> `SKILL.md` CREATE mode for the rules behind each section.

## Tasks

### In-progress
- <task>: <current state — what is done, what remains>

### Pending
- <task>: <not yet started; include any blockers>

## Critical References

- `path/to/file.ts:42` — <what is here and why it matters to the next session>
- `path/to/module/:` — <module-level reference when a single line is not meaningful>

## Recent Changes

### Commits this session
- `<short-hash>` <one-line summary>
- `<short-hash>` <one-line summary>

### Uncommitted diffs
- `path/to/file.ts` — <rationale for the change; why it is not yet committed>

## Learnings

### What worked
- <approach that succeeded and is worth repeating>

### What didn't
- <approach that failed, with the reason it failed>

### Constraints / gotchas discovered
- <non-obvious constraint the next session must respect>

## Artifacts

- `thoughts/shared/research/<slug>.md` — <what this document covers>
- `thoughts/shared/designs/<slug>.md` — <decision recorded here>

## Action Items

1. <concrete, session-sized next step>
2. <concrete, session-sized next step>
3. <concrete, session-sized next step>

## Other Notes

- <anything that does not fit above — environment quirks, pending decisions
  awaiting a human, external dependencies>
