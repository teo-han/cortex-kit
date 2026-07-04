# Resume Handoff Checklist

A compact checklist for resuming work from a handoff document. Run each step in
order; do not skip ahead. The full rules live in `SKILL.md` (RESUME mode);
this file is the fast-reference version.

## 1. Read the handoff fully

`read file` on the handoff path. Read every section — Tasks, Critical
References, Recent Changes, Learnings, Artifacts, Action Items, Other Notes.
Do not skim. Form a complete mental model before acting.

### 1b. Comprehension Self-Check (F-37)

Before moving to Step 2, **restate the in-progress task + the next action in
one sentence each.** If you cannot state them unambiguously, you did not yet
understand the handoff — re-read it rather than acting on a guess. This gate
prevents resuming work on a half-built model and silently diverging from the
handover's intent (audit C-HANDOFF-RESUME-VALIDATION: a resume with no
comprehension check rubber-stamps a partial read).

## 2. Read all referenced artifacts

Open every path listed in **Critical References** and **Artifacts**. Load
design notes, decision records, research artifacts, and any linked documents.
A handoff is only as good as the artifacts you actually load into context.

## 3. Verify codebase state matches the handoff's "Recent Changes"

- Confirm each listed commit exists: `run shell` `git log --oneline | grep <hash>`.
- Confirm referenced `file:line` locations still point at the described code.
- Confirm uncommitted diffs are still present (or note if they were
  committed/cleaned by another session).

## 4. Check if "Tasks" are still relevant

Re-validate each task's status. A task marked in-progress may have been
finished by another session; a pending task may have been obsoleted. Strike
through or annotate tasks that no longer apply.

## 5. Validate "Learnings" against current code

Re-check each learning. Does the current code still exhibit the constraint or
pattern the learning describes? Mark learnings that no longer hold as stale so
they are not relied on this session.

## 6. Identify divergences

Classify the gap between handoff and reality:

- **Clean continuation** — matches; proceed with the Action Items.
- **Diverged codebase** — code moved on; re-map references before continuing.
- **Incomplete work** — handoff claims done but isn't; re-scope and finish.
- **Stale handoff** — badly out of date; treat as background only, re-derive a
  fresh plan.

## 7. Create an action plan

Produce a concrete, session-sized plan. Reuse the handoff's Action Items where
they still apply; revise or replace those that don't fit the validated state.

## 8. Confirm with the user before proceeding

Summarize: handoff read, artifacts loaded, divergences found, and the proposed
action plan. Get explicit acknowledgment via `ask user` before executing any
edit. Do not start editing on an unverified handoff.
