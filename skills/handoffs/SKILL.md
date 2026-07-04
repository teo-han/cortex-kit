---
name: handoffs
description: "When a session is ending or context is too large, use this skill to create or resume a handoff document that preserves critical context."
---

# Handoffs

## When to Use

Sessions end and context windows fill. A handoff document preserves the
critical context needed to continue work in a later session or a fresh context
window. Use this skill in two situations:

- **CREATE** — the session is ending with work incomplete, the context window
  is approaching limits and early critical details are at risk, or the user
  explicitly asks to "handoff this".
- **RESUME** — a new session is starting where prior work exists, the user
  points you at a handoff document, or you discover recent handoffs under
  `thoughts/shared/handoffs/` relevant to the current task.

Per the glossary (`core/GLOSSARY.md`): a Handoff is a document that preserves
session context for the next session. Created in CREATE mode, resumed in RESUME
mode — same skill, two modes.

## Purpose

A handoff is not a transcript dump. It captures only what a future session
cannot easily re-derive from the codebase: in-progress tasks, references that
are hard to rediscover, recent changes and their rationale, learnings (what
worked and what didn't), artifact paths, and concrete next action items. In
RESUME mode, the skill does not blindly trust the document — it verifies the
handoff's claims against the current code, classifies divergences, and
produces a validated action plan before executing.

## Choosing a Mode

| Situation | Mode |
|---|---|
| Session ending, work incomplete | CREATE |
| Context window nearing capacity | CREATE |
| User says "handoff this" | CREATE |
| Starting a fresh session with prior work | RESUME |
| User points to a handoff file | RESUME |
| Found a recent handoff in `thoughts/shared/handoffs/` | RESUME |

If both apply (resuming and then handing off again at session end), run RESUME
first to load context, then CREATE at the close.

---

## CREATE Mode

### When to create a handoff

Create a handoff when any of these hold:
- The session is ending with work incomplete.
- The context window is large enough that earlier critical details are at risk
  of being dropped or paraphrased away.
- The user explicitly requests a handoff.
- You are about to switch to a different task and want to preserve state for
  return.

### What to capture

Distilled context, not a log. Capture only what a future session cannot easily
re-derive from the codebase. Seven sections, in order — see
`create-handoff-template.md` for the canonical scaffold:

1. **Tasks** — in-progress and pending. Be explicit: what is done, what is
   partially done, what has not started.
2. **Critical References** — `file:line` references that are hard to rediscover.
   Specific line numbers, not vague "see the auth module" pointers.
3. **Recent Changes** — commits made this session (short hashes + one-line
   summaries) and any uncommitted diffs with rationale.
4. **Learnings** — what worked, what didn't, constraints discovered, gotchas.
   The most valuable section for a future session.
5. **Artifacts** — paths to documents under `thoughts/` (design notes,
   research, decisions) the next session should read.
6. **Action Items** — numbered, concrete, session-sized next steps.
7. **Other Notes** — anything that does not fit above.

### Frontmatter

Every handoff starts with YAML frontmatter per `core/SCHEMA.md` (artifact
schema). Minimum fields:

```yaml
---
type: handoff
date: 2026-06-25
status: in-progress
upstream: thoughts/shared/handoffs/<previous-handoff>.md
---
```

`status` is one of `in-progress | blocked | complete`. `upstream` points at
the previous handoff for the same topic, or `null` if this is the first.

### Where to write

Write handoffs to:

```
thoughts/shared/handoffs/<YYYY-MM-DD>_<HH-MM-SS>_<topic>.md
```

Use a 24-hour timestamp (UTC is unambiguous across sessions/timezones). The
`<topic>` is a short kebab-case slug of the work area
(`magic-link-auth`, `order-placement-tests`). If a previous handoff exists for
the same topic, create a NEW file — do not overwrite — and set `upstream` to
the previous handoff's path. The chain is what makes the history greppable.

### Reference

See `create-handoff-template.md` (same directory) for the full template with
section scaffolding. Use it verbatim as the starting structure.

---

## RESUME Mode

### When to resume

Resume from a handoff when:
- Starting a session where a handoff was referenced or is known to exist.
- The user points you at a handoff document.
- You discover `thoughts/shared/handoffs/` contains recent handoffs relevant to
  the current task.

### Procedure

A handoff is a claim about past state, not a guarantee about the present. The
resume procedure verifies every claim before acting on it.

1. **Read the handoff fully.** `read file` on the handoff path. Read every
   section before acting; do not skim and jump to Action Items.
2. **Comprehension self-check.** Before continuing, restate the in-progress
   task and the next action in one sentence each. If you cannot state them
   unambiguously, you have not understood the handoff — re-read it rather
   than acting on a guess. A resume with no comprehension check rubber-stamps
   a partial read (audit C-HANDOFF-RESUME-VALIDATION).
3. **Read all referenced artifacts.** Open every path listed in Critical
   References and Artifacts. A handoff is only as good as the artifacts you
   actually load — skipping them discards the context the author deliberately
   flagged.
4. **Verify current codebase state.** Do not trust "Recent Changes" blindly.
   Dispatch subagents (or run read/search operations) to confirm:
   - Listed commits exist: `run shell` `git log --oneline | grep <hash>`.
   - Referenced `file:line` locations still point at the described code
     (`read file` / `search content`).
   - "Tasks" status matches reality — a task marked in-progress may have been
     finished by another session.
5. **Validate learnings against actual code.** Learnings can go stale. Re-check
   each learning: does the current code still exhibit the constraint or pattern
   the learning describes? Mark learnings that no longer hold as stale.
6. **Identify divergences.** Classify the gap between the handoff and reality:
   - **Clean continuation** — codebase matches the handoff. Proceed with the
     Action Items.
   - **Diverged codebase** — code has moved on (other commits landed, files
     renamed). Re-map references before continuing; do not blindly apply Action
     Items that target now-moved code.
   - **Incomplete work** — the handoff says something is done but it isn't.
     Re-scope: finish it, then proceed.
   - **Stale handoff** — references are badly out of date (files deleted,
     architecture changed). Treat the handoff as background only; re-derive a
     fresh plan.
7. **Create an action plan.** From the validated state, produce a concrete,
   session-sized plan. Reuse the handoff's Action Items where they still apply;
   revise or replace those that don't.
8. **Confirm with the user before proceeding.** Summarize: handoff read,
   artifacts loaded, divergences found, and the proposed action plan. Get
   explicit acknowledgment, then execute. Do not start editing on an unverified
   handoff.

### Reference

See `resume-handoff-checklist.md` (same directory) for a compact checklist
version of this procedure.

---

## Common Mistakes

- **Dumping the transcript into the handoff.** A handoff is distilled context,
  not a log. Capture what cannot be re-derived from the codebase.
- **Vague references.** "See the auth code" is useless in a fresh session. Use
  `src/auth/magic-link.ts:42`.
- **Overwriting an existing handoff.** Always create a new timestamped file and
  link via `upstream`. Overwriting destroys the history chain.
- **Resuming without reading the artifacts.** The handoff points at artifacts
  for a reason; skipping them discards the context the author flagged as
  load-bearing.
- **Trusting "Recent Changes" blindly.** Code moves between sessions. Verify
  commits and `file:line` references against the actual repo before acting.
- **Applying stale Action Items to moved code.** Re-map references first; a
  task targeting a deleted or renamed file is not actionable as written.
- **Skipping the confirm step in RESUME.** Present the plan and divergences
  before executing — the user may know about changes the handoff doesn't
  capture.

## Reference

- Template: `create-handoff-template.md` (same directory).
- Resume checklist: `resume-handoff-checklist.md` (same directory).
- Artifact schema: `core/SCHEMA.md`.
- Glossary (Handoff definition): `core/GLOSSARY.md`.
