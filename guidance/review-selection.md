# Review Selection — Risk to Review Type

## Rule

The depth of code review is proportional to the task's Risk score. Low-risk
tasks need little review; high-risk tasks need comprehensive audits.

## Selection Table

| Risk Score | Review Type | What to Check |
|---|---|---|
| 0-20 | No review | Skip review entirely. Verify works. |
| 21-40 | Quick Review | Logic errors, obvious bugs |
| 41-70 | Code Review | Tests, edge cases, dependencies, patterns |
| 71-100 | Full Audit | Security, performance, architecture, rollback plan |

## Review Types

### No Review (Risk 0-20)

No formal review needed. The `verification-before-completion` skill's gate
function is sufficient. Move on.

### Quick Review (Risk 21-40)

Self-review the diff for:
- Logic errors (does the code do what it says?)
- Obvious bugs (null checks, off-by-one, typos)
- Correctness against the task description

Time budget: 2-5 minutes. Don't overthink it.

### Code Review (Risk 41-70)

Dispatch the `code-review` skill (or a `code-reviewer` subagent):
- Spec compliance (does it match the plan/design?)
- Test coverage (are edge cases covered?)
- Dependency impact (does this break other code?)
- Pattern adherence (does it follow codebase conventions?)

Use the `code-review/reviewer-prompt.md` template for subagent dispatch.

### Full Audit (Risk 71-100)

Dispatch the `code-review` skill with extended scope:
- Everything in Code Review, plus:
- Security analysis (input validation, auth bypass, injection)
- Performance impact (N+1 queries, memory leaks, hot paths)
- Architecture alignment (does this fit the system design?)
- Rollback plan (can this be safely reverted?)
- Migration safety (if data migration involved)

The `code-reviewer` subagent should be dispatched with explicit instructions to
check all the above. Use the Critical Path pipeline's review phase.

## Integration with Pipelines

| Pipeline | Default Review |
|---|---|
| Fast Path | No review (Risk < 30) |
| Standard Path | Quick Review or Code Review (based on Risk) |
| High Assurance | Code Review |
| Critical Path | Full Audit |

The orchestrator may upgrade the review type if the Risk score is higher than
the pipeline default suggests.