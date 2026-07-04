# Skill Recommendations — Condition to Suggestion

## Rule

Skill recommendations are **suggestions, not commands**. The agent evaluates
each recommendation against the current context and accepts or rejects. Rejecting
a recommendation requires an explicit reason.

## Recommendation Table

| Condition | Recommend | Why |
|---|---|---|
| Novelty > 50 | `research` | Unfamiliar territory needs investigation |
| Scope > 40 | `plan` | Multi-file changes benefit from planning |
| Risk > 50 | `verification-before-completion` | High stakes demand verification gate |
| Complexity > 60 | `plan` | Complex tasks benefit from planning before implementation |
| Task is diagnosing a defect or unexpected behavior | `systematic-debugging` | Bugs need structured root-cause analysis |
| Reversibility > 60 | `code-review` | Hard-to-reverse changes need review |
| Risk > 70 | `test-driven-development` | Critical risk demands TDD |
| Composite > 75 | `subagent-driven-development` | Complex tasks benefit from fresh-context subagents |
| Any task touching existing behavior | `using-git-worktrees` | Isolate changes before modifying |
| Session ending or context large | `handoffs` | Preserve context for next session |
| Vague or under-specified user request | `prompt-enhancer` | Belirsizlikte sor, varsayım yapma |
| Production incident (P1-P4) | `incident-response` | Structured incident process, not ad-hoc |
| New dependency being added | `dependency-audit` | Audit security/license/size before adding |
| Docs drifted from code | `documentation-sync` | Keep docs truthful to current implementation |
| Learned a decision/convention/gotcha | `knowledge-base-update` | Record atomic fact to `knowledge/INDEX.md` |
| Commit/PR needed | `github` | Conventional Commits + PR flow |
| Implementation task (any) | `rules/code-minimalism.md` | Minimalism filter before every code-writing step |
| Pre-release / quarterly quality review / debt ledger ≥5 entries | `ponytail-audit` (F-24, N11) | Repo-wide over-engineering sweep; dead otherwise |
| After any implementation session touching 5+ files / monthly with dependency-audit | `ponytail-debt` (F-24, N11) | Collate `ponytail:`-marked shortcuts into a ledger; sort by blast-radius |

## Output Format

```
Recommended Skills:
- research                    → Novelty is 65 (> 50), investigation needed
- plan                        → Scope is 55 (> 40), multi-file change
- verification-before-completion → Risk is 60 (> 50), verification gate
```

## Accept/Reject Protocol

For each recommendation, the agent decides:

**Accept**: "Using `research` — Novelty is high, I need to understand the codebase first."

**Reject**: "Skipping `plan` — despite Scope > 40, the changes are mechanical
renames with no architectural decisions, so planning adds no value."

A rejection must state the specific reason. "Not needed" is not a valid reason.

## Pipeline-Bound Skills

Some skills are inherently part of a pipeline and don't need a separate
recommendation:

| Pipeline | Inherent Skills |
|---|---|
| Fast Path | `research` (discover), `implement`, `verification` |
| Standard Path | + `code-review` |
| High Assurance | + `plan`, `test-driven-development` |
| Critical Path | + `brainstorming`, `design`, `subagent-driven-development` |

Recommendations from the table above are for **additional** skills beyond the
pipeline's inherent set.