# Checkpoints — 4 Decision Gates

## Rule

Checkpoints are mandatory pause points in the pipeline. At each checkpoint, the
agent stops, verifies the condition, and decides: **continue** or **go back**.

## Checkpoint Table

| Checkpoint | When | Pipeline Level | Question |
|---|---|---|---|
| After Research | After research phase completes | Standard+ | Is research sufficient? Any remaining uncertainty? |
| After Design | After design phase completes | High Assurance+ | Does the architecture need approval before proceeding? |
| Before Breaking Change | Before any step modifying existing behavior | All (when applicable) | Is the risk score still acceptable? |
| Before Release | Final step of Critical Path | Critical only | Did verification pass? Is there a rollback plan? |

## Checkpoint Protocol

At each checkpoint:

1. **State the checkpoint**: "Checkpoint: After Research"
2. **Present findings**: Summarize what was learned/decided
3. **Ask the question**: Present the checkpoint question
4. **Wait for decision**: The user (or agent, if autonomous) decides:
   - **Continue** → proceed to next phase
   - **Go back** → return to previous phase with new information
   - **Escalate** → upgrade the workflow (e.g., Standard → High Assurance)

## Escalation at Checkpoints

If a checkpoint reveals that the risk profile has changed:

- Standard Path + new Risk >= 60 → escalate to High Assurance
- High Assurance + new Risk >= 70 → escalate to Critical Path
- Any pipeline + the change touches auth / payment / data-migration /
  data-integrity / access-control → escalate to Critical Path (the same
  concrete category list as `guidance/workflow-router.md`'s F-11
  blast-radius floor — reused here rather than a separate vague "security
  concern" phrase)

Escalation does NOT restart the pipeline. The task continues from the current
phase in the new, more rigorous pipeline.

## Checkpoint Details

### After Research (Standard+)

**Active for**: Standard Path, High Assurance, Critical Path

Present:
- Key findings from research
- File:line references for critical code paths
- Any risks or unknowns discovered
- Recommendation: proceed to implementation, or research more?

"Sufficient" is not a feeling -- it means `research/SKILL.md`'s own Phase
Transition criteria all hold (reused here, not re-derived): the research
document exists at `thoughts/shared/research/<topic>.md`; every finding in
it is either `RESOLVED` with a `file:line` chain or explicitly `UNRESOLVED`
with a stated reason; and `guidance/learning-loop.md` has been updated with
any precedents found. If any of the three doesn't hold, research is not yet
sufficient regardless of how much was read.

**Go back if**: Research revealed that the task is more complex than scored,
or the three criteria above don't all hold. Re-score and potentially
escalate.

### After Design (High Assurance+)

**Active for**: High Assurance, Critical Path

Present:
- Architecture decisions
- Tradeoff analysis
- File structure changes
- Risk mitigation plan

**Then run `architecture-review` skill** (Vibe-Coder-Kit's 8-category
checklist: Complexity, Coupling & Cohesion, Data & State, Failure Modes,
Security, Scalability, Observability, Operability) for an additional
system-design audit beyond the plan-review's document-quality check.

**Go back if**: Design or architecture-review revealed architectural concerns
that need more research.

### Before Breaking Change (All, when applicable)

**Active for**: Any pipeline, when a step modifies existing behavior

Present:
- What existing behavior will change
- Impact analysis (what depends on this behavior)
- Risk score re-evaluation
- Rollback plan

**Go back if**: The breaking change is riskier than initially scored. Re-score
and potentially escalate.

### Before Release (Critical only)

**Active for**: Critical Path only

Present:
- Verification results (tests pass, linter clean, build succeeds)
- Code review outcome
- Rollback plan
- Deployment plan (if applicable)

**Go back if**: Verification failed, review found critical issues, or no
rollback plan exists.