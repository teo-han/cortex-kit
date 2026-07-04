---
name: research
description: "When you need to understand a codebase, investigate a problem, or answer technical questions, use this skill to perform structured research with evidence."
---

# research

A two-phase skill that combines discovery and research into one evidence-driven
workflow. Phase 1 (Discover) maps the codebase and produces trace-quality
research questions. Phase 2 (Research) answers those questions with `file:line`
evidence and synthesizes a research document that downstream skills
(`brainstorming`, `plan`) can rely on.

Everything this skill produces must be grounded in the code or in recorded
thoughts. Findings without `file:line` references are speculation and are not
permitted.

## When to Use

- The task requires understanding unfamiliar code before designing or changing
  it.
- The developer asks "how does X work", "where is Y handled", or "why does Z
  happen".
- A bug or integration question needs investigation before any fix is proposed.
- A `brainstorming` or `plan` run needs a grounded picture of the current state.

Do not use this skill for greenfield design (use `brainstorming`) or for work
whose research is already recorded under `thoughts/shared/research/` and is
still accurate (use `plan`).

**Pre-conditions (shared): see `guidance/workflow-prerequisites.md`.** In
short: `project-context-primer` has loaded context, the orchestrator routed
you here, and (for research) no upstream artifact is required — you are the
pipeline entry.

## Core Principle: Evidence Over Speculation

Every claim, every answer, and every finding must cite a `file:line` reference
in the codebase or a document under `thoughts/`. If you cannot point to where
something is defined, handled, or decided, you do not know it — say so
explicitly and mark it as an open question.

This rule exists because research that "sounds right" but is ungrounded is the
leading cause of plans built on false assumptions. A confident wrong answer is
worse than an honest unresolved one, because the unresolved one gets
investigated while the wrong one gets built on. Do not relax this rule, not
even for "obvious" things — cite the line.

---

## PHASE 1 — Discover

Goal: build a grounded map of the relevant code and produce research questions
specific enough to trace to answers.

### Step 1.1 — Dispatch Parallel Locators

Dispatch the following three subagents **in parallel**. Do not serialize them —
they are independent and parallel dispatch is the whole point of the discovery
phase.

- **`codebase-locator`** — maps the source tree: top-level modules, entry
  points, key directories, and the files most relevant to the task's surface
  area. Returns a structure summary with `file:line` anchors for every item.
- **`thoughts-locator`** — scans `thoughts/` (shared designs, prior research,
  questions, decisions) for anything already known about this area. Prevents
  re-researching settled questions and surfaces prior decisions that constrain
  the current investigation.
- **`integration-scanner`** — identifies external integrations touching the
  relevant area: APIs, services, config sources, data stores, build/deploy
  hooks. Returns each integration with the file(s) and `file:line` where it is
  wired in.

Each subagent must return findings with `file:line` references. If a subagent
returns prose without anchors, re-dispatch it with an explicit instruction to
cite locations — unanchored prose is not a finding.

### Step 1.2 — Read Key Source Files for Depth

The locators produce a map; depth comes from reading. From the
`codebase-locator` output, select the 3–8 files most central to the task and
read them directly. Reading is not optional — a locator summary is a pointer,
not understanding, and understanding is what produces good questions.

While reading, note:

- The control flow through the area of interest — how a request or value enters,
  transforms, and exits.
- The data shapes entering and leaving the area.
- Naming conventions and patterns the code follows (so later work fits in).
- Anything that surprises you or contradicts the locator summary (resolve the
  contradiction before proceeding).

### Step 1.3 — Generate Trace-Quality Research Questions

From the map and the reading, produce research questions. A question is
*trace-quality* if it is specific enough that a researcher can point to the
`file:line` that answers it.

Good: "Where is the retry backoff computed for the outbound webhook client, and
what condition triggers a retry versus a dead-letter enqueue?"

Bad: "How does the webhook system work?"

The good question names the subsystem, the specific behavior, and the decision
point. The bad question could be "answered" with a vague paragraph that helps
no one.

For each question, record:

- The question itself.
- Why it matters for the task (one sentence — the task-level consequence of not
  knowing).
- The area of the codebase where the answer likely lives (from Step 1.1/1.2),
  so the Phase 2 researcher knows where to start.

Aim for 5–15 questions. Fewer suggests the discovery was shallow; more suggests
the questions are not yet grouped well and should be consolidated.

### Step 1.4 — Checkpoint: Developer Approval

Present the research questions to the developer and pause. Do not proceed to
Phase 2 without explicit confirmation.

> Discovery complete. Proposed research questions:
> 1. <question> — why: <one sentence>
> 2. <question> — why: <one sentence>
> ...
>
> Approve, edit, or add questions before I research them.

This checkpoint prevents researching the wrong questions — the single most
expensive failure mode of this skill. A full Phase 2 run against the wrong
questions is pure waste. Always pause here.

### Step 1.5 — Write Questions

After approval, write the questions to
`thoughts/shared/questions/<topic>-questions.md` using the Phase 1 output format
below. This persists them so later sessions, the `plan` skill, and the
developer can see exactly what was asked and in what context.

### Phase 1 Output Format

`````markdown
# Research Questions: <topic>

## Context
<2–4 sentences on why this research is happening and what task it feeds>

## Codebase Map
<from codebase-locator — modules, entry points, key files, each with file:line
anchors>

## Prior Knowledge
<from thoughts-locator — existing designs, research, and decisions already
recorded under thoughts/, with paths>

## Integrations
<from integration-scanner — external systems touching the area, each with
file:line where it is wired>

## Questions
1. **<question>**
   - Why: <one sentence, task-level consequence>
   - Likely location: <file or module from Step 1.1/1.2>
2. ...
````

---

## PHASE 2 — Research

Goal: answer each approved question with `file:line` evidence and synthesize a
research document the downstream `brainstorming` or `plan` skill can rely on
without re-investigating.

### Step 2.1 — Group Overlapping Questions

Before dispatching, cluster questions that target the same area or likely share
an answer. Grouping avoids duplicate work and surfaces related questions that
are really one question phrased three ways.

For each group, produce a single consolidated question that covers the cluster.
Keep the originals as sub-bullets beneath it so no nuance is lost — grouping is
for dispatch efficiency, not for discarding detail.

### Step 2.2 — Dispatch Parallel Researchers

For each consolidated question (or group), dispatch two subagents **in
parallel**:

- **`codebase-analyzer`** — traces the answer through the source. Must return
  the `file:line` chain that constitutes the answer: where something is
  defined, where it is called, where it branches, where it terminates. No
  prose-only answers. If the answer spans multiple files, return the full chain
  in call order.
- **`precedent-locator`** — searches git history and `thoughts/` for prior
  decisions, reverted attempts, or documented rationales relevant to the
  question. Returns each precedent with the commit hash or decision-document
  path and a one-line summary of the takeaway.

Dispatch all question-groups' subagent pairs in parallel. The entire Phase 2
research budget is spent in roughly one round of parallel dispatch — that is
the design intent. Serialize only when a group's two subagents demonstrably
depend on each other, which is rare.

### Step 2.3 — Require file:line References

Every finding returned by a subagent must include `file:line` references. On
receiving a subagent's output, enforce this:

- If a finding has no reference, reject it and re-dispatch with an explicit
  instruction to cite the exact location that supports the claim.
- If a reference is wrong (the cited line does not say what the finding claims),
  correct or discard the finding — do not propagate a false anchor.
- If a finding is genuinely unknowable from the code (e.g., a deleted branch,
  an unwritten decision, behavior in an external system), mark it explicitly as
  `UNRESOLVED` and list the steps taken to find it.

"Probably", "I believe", and "typically" are not evidence. Either point to the
line or mark it unresolved. An honest `UNRESOLVED` is a valid research output;
a confident guess is not.

### Step 2.4 — Synthesize the Research Document

Combine all findings into a single research document. For each consolidated
question:

- State the answer in 2–5 sentences.
- List the `file:line` chain that supports it, with a short note on what each
  cited line shows.
- Note any precedents from `precedent-locator` (commit/decision reference +
  one-line takeaway).
- If unresolved, say so explicitly and explain what was checked and why it
  remains open.

Then write a **Synthesis** section that connects the individual answers into a
coherent picture of how the area works, what constraints it imposes on future
work, and what remains unknown. The synthesis is the most valuable part of the
document for downstream skills — it is where isolated findings become usable
understanding.

### Step 2.5 — Write the Research Document

Write to `thoughts/shared/research/<topic>.md` using the Phase 2 output format
below.

### Step 2.6 — Git Precedent Integration

The `precedent-locator` findings are not just for the research document — they
feed the framework's learning loop, so that git history's lessons persist
beyond this session and inform future `precedent-locator` runs.

- Take every precedent the locator surfaced and append it to
  `guidance/learning-loop.md` under the relevant topic, with the
  commit/decision reference and a one-line takeaway.
- If multiple precedents share a theme, group them under a sub-heading.
- If `guidance/learning-loop.md` does not exist yet, create it with a short
  header describing its purpose (a running record of lessons from git history
  that future research should consult) before appending.

This step is not optional. Precedents that do not make it into the learning loop
are lost to the next session, which means the same history gets re-read forever.

### Phase 2 Output Format

`````markdown
# Research: <topic>

## Questions Investigated
<list the consolidated questions, each with its original sub-questions as
bullets>

## Findings

### Q1: <consolidated question>
**Answer**: <2–5 sentences>

**Evidence**:
- `path/to/file.go:42` — <what this line shows>
- `path/to/file.go:88` — <what this line shows>
- `path/to/other.go:12` — <what this line shows>

**Precedents**:
- commit `abc123` — <one-line takeaway>
- `thoughts/.../decision.md` — <one-line takeaway>

**Status**: RESOLVED | UNRESOLVED
<if UNRESOLVED: what was checked, why it remains open, and what would resolve
it>

### Q2: <consolidated question>
...

## Synthesis
<how the individual answers fit together into a coherent picture; the
constraints this area imposes on future design or implementation work; the
relationships between components discovered during research>

## Open Questions
<anything that remains unanswered, carried forward for the developer or a
future research run — each with a note on what it would take to resolve>

### Evidence Density (F-21)
Evidence: <N> file:line refs across <M> files | Open questions: <list|none> | Suggested next: <agent|skill>
````

The evidence-density line is the **objective** confidence signal for downstream
agents: a high N (refs) over a low M (files) means narrow but deep; a low N
over high M means wide but shallow. No fabricated "% confident" number — the
consumer infers from the counts. `Suggested next` routes to the most useful
follow-up (e.g. `pattern-finder`, `plan`), short-circuiting the orchestrator's
re-recommendation.

---

## Phase Transition

When Phase 2 is complete, verify all three hold:

1. The research document exists at `thoughts/shared/research/<topic>.md`.
2. `guidance/learning-loop.md` has been updated with the new precedents.
3. Every finding is either `RESOLVED` with a `file:line` chain or explicitly
   `UNRESOLVED` with a stated reason.

Then present a summary to the developer and ask whether to proceed to
`brainstorming` (if the research is feeding a design) or `plan` (if the research
is feeding direct implementation). Do not auto-transition — the developer
decides which downstream skill consumes the research, and whether the open
questions need another research round first.

## Common Failure Modes

- **Speculation disguised as findings.** If you cannot cite the line, it is not
  a finding. Re-dispatch the subagent or mark the question `UNRESOLVED`. Never
  let "it probably works like..." into the research document.
- **Skipping the Phase 1 checkpoint.** Researching the wrong questions wastes
  the entire Phase 2 budget. Always pause for developer approval of the
  questions before dispatching researchers.
- **Serial dispatch.** The locators and researchers are designed to run in
  parallel. Serializing them defeats the skill's efficiency and turns a one-round
  workflow into a many-round one.
- **Losing the originals when grouping questions.** Keep them as sub-bullets;
  grouping is for dispatch efficiency, not for discarding nuance the developer
  approved.
- **Forgetting the learning loop.** Precedents that do not make it into
  `guidance/learning-loop.md` are lost to the next session. Always append — this
  is how the framework gets smarter over time rather than re-reading the same
  git history every session.
- **Inflating question count to look thorough.** 15 vague questions are worse
  than 6 trace-quality ones. Consolidate aggressively; the goal is questions
  that trace to answers, not questions that look comprehensive.
