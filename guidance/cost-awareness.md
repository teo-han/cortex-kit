# Cost Awareness — Token Budget Estimation

## Purpose

Provide a rough cost estimate for each task so the user can make informed
tradeoffs between rigor and speed. This is **nonblocking** — cost is
informational, not a gate.

## Cost Estimation Formula

```
Estimated Cost = Agent Count × Avg Tokens per Agent × Model Price per Token
```

Approximate token usage per pipeline:

| Pipeline | Avg Tokens (all agents combined) | Est. Cost (mid-tier model) |
|---|---|---|
| Fast Path | ~5K-15K | ~$0.02-0.05 |
| Standard Path | ~20K-50K | ~$0.05-0.15 |
| High Assurance | ~50K-120K | ~$0.15-0.40 |
| Critical Path | ~100K-300K | ~$0.30-1.00 |

These are rough estimates. Actual costs vary by model, codebase size, and task
complexity.

## Budget Rules by Composite Score

| Composite | Max Agents | Model Recommendation |
|---|---|---|
| < 25 | 1 | Cheap/fast model |
| 25-55 | 2 | Mid-tier model |
| 55-75 | 3 | Mid-tier (analysis) + cheap (implementation) |
| > 75 | Subagent tree | Mid-tier orchestrator + cheap implementers |

## Nonblocking Offer

When the orchestrator routes to a heavy workflow, present the option:

> "This task routed to **[Workflow]** with **[N]** agents.
> Estimated cost: ~$[X] (based on [model] at [token estimate]).
>
> If speed is preferred: **Fast Path + 1 agent** may suffice for this task.
> Proceed with recommended workflow, or switch to Fast Path?"

The user can:
- **Proceed** with the recommended workflow
- **Switch** to a lighter workflow (downgrade)
- **Cancel** the task

## Cost-Saving Heuristics

1. **Cheap models for mechanical work**: Typo fixes, renames, formatting —
   use the cheapest available model.
2. **Capable models for judgment**: Architecture, design, code review —
   use the most capable model.
3. **Fresh-context subagents**: Each subagent starts clean, reducing context
   bloat. The orchestrator passes only the necessary context via files.
4. **File-based communication**: Subagents communicate through files (task
   briefs, review packages) rather than pasting full conversation history.
5. **Skip unnecessary phases**: Fast Path skips planning, design, and review.
   Don't add ceremony that the risk score doesn't justify.

## When Cost Awareness Triggers

- Always: Show the estimated cost after routing.
- Only offer the downgrade option when the recommended pipeline is Standard
  Path or above (Fast Path is already minimal).
- Never block work based on cost — the user always has the final say.