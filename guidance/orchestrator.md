# Orchestrator — Cortex Task Routing System

<EXTREMELY_IMPORTANT>
Every task enters through the Orchestrator. No exceptions. No shortcuts.
Before any implementation, analysis, or response — run the Orchestrator.
</EXTREMELY_IMPORTANT>

## The Rule

Every task that arrives — whether from a user message, a plan step, or a subagent
handoff — MUST pass through this orchestrator before any work begins. The
orchestrator scores the task, selects a workflow, recommends skills, sets
checkpoints, and records the outcome. Starting work without orchestration is a
process violation.

## The 7 Steps

### Step 1 — Score the Task

Read `task-scoring.md`. Evaluate the task across 5 metrics (Complexity, Risk,
Scope, Novelty, Reversibility). Compute the Composite score.

Output the score in this format:

```
Task         : [task name]
Complexity   : [0-100]
Risk         : [0-100]
Scope        : [0-100]
Novelty      : [0-100]
Reversibility: [0-100]
Composite    : [0-100]
Workflow     : [selected path]
```

### Step 2 — Select Workflow (and emit routing trace — F-16)

Read `workflow-router.md`. Select the pipeline based on the scores.

**Hard Rule**: If Risk >= 70, route to Critical Path regardless of Composite score.

| Workflow | Condition |
|---|---|
| Fast Path | Composite < 25 AND Risk < 30 |
| Standard Path | Composite 25-55 AND Risk < 60 |
| High Assurance | Composite 55-75 OR Risk 60-70 |
| Critical Path | Composite > 75 OR Risk >= 70 |

**Output a 1-line routing trace** (grep-able audit artifact; feeds
`knowledge/INDEX.md` decision rows for free — see D.2 note):

```
Pipeline: <name> | Composite=<n> (C=<>/R=<>/S=<>/N=<>/Rev=<>) | Override: <none|Risk≥70|blast-radius> | Reason: <clause>
```

- `Override` is the active hard rule (Risk≥70 from `workflow-router.md`, or
  the F-11 blast-radius floor for auth/payment/data-migration/access-control).
- This trace is **stateless** — emitted each turn, not persisted to a file
  (so it cannot desync; see C-USINGCORTEX-STATE). To audit why a past task
  routed the way it did, grep the recorded `knowledge/` decision row (+ the
  trace line that produced it) rather than a separate state file.

### Step 3 — Determine Agent Count

Read `agent-selection.md`. Based on Complexity score:

| Complexity | Agents |
|---|---|
| 0-29 | 1 agent |
| 30-59 | 2 agents |
| 60-79 | 3 agents |
| 80-100 | Subagent tree (orchestrator coordinates) |

### Step 4 — Recommend Skills & Personas (NOT mandatory)

Read `skill-recommendations.md`. Recommend skills based on conditions. Then
read `guidance/persona-routing.md` and identify matching personas from the
task's stack signals (file extensions, framework signatures, keyword cues).

These are suggestions, not commands. The agent may accept or reject based on
context, but rejecting requires an explicit reason.

Format:
```
Recommended Skills:
- [skill]      → [why recommended]
- [skill]      → [why recommended]

Recommended Personas:
- [persona]    → [signal that matched]
```

Persona dispatch order: personas run AFTER `agents/codebase-locator` and
`agents/codebase-analyzer` map the current state — never before. A persona
proposes "how to build it" informed by what the agents found, not in a
vacuum. Multiple stack signals may dispatch multiple personas in parallel
(per `agent-selection.md`'s Complexity 30-59 "2 agents parallel" rule).

### Step 5 — Set Checkpoints

Read `checkpoints.md`. Determine which checkpoints are active for this workflow
level. At each checkpoint, pause and verify before continuing.

| Checkpoint | When Active |
|---|---|
| After Research | Standard Path and above |
| After Design | High Assurance and above |
| Before Breaking Change | Any step that changes existing behavior |
| Before Release | Critical Path final step |

### Step 6 — Set Review Level

Read `review-selection.md`. Based on Risk score:

| Risk | Review Type |
|---|---|
| 0-20 | No review |
| 21-40 | Quick Review |
| 41-70 | Code Review |
| 71-100 | Full Audit |

### Step 7 — Record in Learning Loop

After task completion, append a record to `learning-loop.md`. Then check
`calibration-rules.md` for threshold calibration triggers.

## Cost Awareness (Nonblocking)

Read `cost-awareness.md`. Estimate the token cost and present it to the user.
This is informational, not a gate. If the workflow is heavy, offer the option:

> "This task routed to [workflow] with [N] agents. Estimated cost: ~$X.
> If speed is preferred, Fast Path + 1 agent may suffice. Proceed?"

## Anti-Rationalization

Read `anti-rationalization.md`. Before skipping the orchestrator or any step,
verify against the rationalization table. Common traps:

| The agent says... | The real question... |
|---|---|
| "This is simple, no need to score" | Is Risk truly < 30? |
| "Tests aren't needed, it works" | Is this a high-risk task? |
| "Research isn't needed, I know this" | Is Novelty > 50? |
| "We can skip the checkpoint" | Is Risk still > 50? |
| "Not worth recording in learning" | Is this a recurring pattern? |

## Pipeline Summary

```
Fast Path:           research(discover) → implement → verify
Standard Path:       research(full) → implement → review → verify
High Assurance:      research → plan → implement → review → TDD → verify
Critical Path:       research → brainstorm → design → plan → SDD → review
                     → TDD → verify → (release checkpoint)
```

## Escalation

If new information emerges at a checkpoint that changes the risk profile, the
workflow can be **escalated** (never de-escalated). Example: After Research
reveals unexpected Risk → Standard Path escalates to High Assurance.