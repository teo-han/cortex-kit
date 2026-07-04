---
name: finishing-branch
description: "When development work is complete, use this skill to safely finish the branch through merge, PR, keep, or discard."
---

# Finishing a Branch

## When to Use

Use this skill when development work on a feature branch is complete and the
branch needs to be finished — merged, opened as a PR, kept for later, or
discarded. It is the natural close to a worktree created by the
`using-git-worktrees` skill, but it also applies to branches in a normal
checkout.

Do not run this skill mid-feature to "tidy up." It is a terminal skill: once it
executes a destructive option (discard) or a merge, state changes are hard to
reverse. Run it only when the work is genuinely complete.

## Purpose

Finishing a branch safely means: tests are green before any option is offered,
the environment is correctly classified, the base branch is determined
explicitly (not guessed), the user picks from a structured option set, the
chosen option executes with the right safety rails, and the workspace is
cleaned up — but only for worktrees this skill's sibling created. Skipping any
step risks a broken main line, a wrong-base merge, lost work, or an orphaned
worktree.

This skill is the counterpart to `using-git-worktrees`. What that skill
creates, this skill closes out.

## Step 0 — Merge-time Self-Check (F-13 / C-CHECKPOINT-MERGE)

Lightweight, non-blocking 3-item self-check at the exact merge moment (not a
5th checkpoint row — checkpoints are heavy and user-blocking; this slots in
where finishing actually happens):

1. **Tests green?** — re-run the full suite. If red, this is a blocker, not
   a finishable state (Step 1 subsumes this, but state it explicitly here).
2. **Debug logs removed?** — run the check command from `rules/code-hygiene.md` §2 against the diff; that rule forbids shipping these.
3. **Knowledge / doc update needed?** — did this work surface a learnable fact
   (decision / gotcha / failed-approach) or change a public API / setup? If so,
   flag for the post-merge prompts (Step 6 / F-31): `knowledge-base-update` if a
   fact emerged, `documentation-sync` if public API/setup changed.

This is the pre-merge gate Standard/Fast Path were missing (audit C-CHECKPOINT-MERGE — `checkpoints.md:15` had a pre-merge gate for Critical Path only).

## Step 1 — Verify Tests Pass Before Offering Options

Never present finishing options until tests are green. Offering merge or PR on
a red branch invites a broken main line — the single most damaging outcome this
pipeline can produce.

1. Identify the project's full test command (same one used as the baseline in
   `using-git-worktrees` Step 3).
2. `run shell` to execute the full suite in the current worktree.
3. **Red** → STOP. Report the failures to the user via `ask user`. Do not offer
   finishing options. Fix the failures, or explicitly acknowledge them, then
   re-run this skill. A red branch is a blocker, not a finishable state.
4. **Green** → proceed to Step 2.

Record the test command and result. This provenance goes into the commit
message or PR body so a reviewer can see the branch was green at finish time.

## Step 2 — Detect Environment

Available options differ by git context, so classify the environment before
presenting anything.

`run shell`:
```
git rev-parse --git-dir
git rev-parse --git-common-dir
git symbolic-ref -q HEAD
git branch --show-current
git worktree list
```

Classification:

- **Normal repo / main worktree** — `GIT_DIR == GIT_COMMON_DIR` AND `HEAD` is
  on a branch (`git symbolic-ref -q HEAD` exits 0). All four options available.
- **Linked worktree** — `GIT_DIR != GIT_COMMON_DIR` AND on a branch. All four
  options available; Step 6 will consider worktree removal subject to the
  provenance check.
- **Detached HEAD** — `git symbolic-ref -q HEAD` exits non-zero, regardless of
  worktree status. Only THREE options available — merge is not offered because
  a detached HEAD has no branch name to merge from. If the user wants a local
  merge, they must first create a named branch (offer this as a sub-step in
  Step 5).

Record the classification. It drives the option set in Step 4 and the cleanup
rules in Step 6.

## Step 3 — Determine Base Branch

The base branch is what the feature merges into or PRs against. Getting it
wrong produces messy history and broken releases. Determine it explicitly,
never default blindly.

Determination order:

1. **User-specified base.** If the user named a base branch in the task or
   handoff, use it. User instructions override defaults.
2. **Detected default.** Read the repo's default branch:
   - `git symbolic-ref refs/remotes/origin/HEAD` (local, preferred), or
   - `git remote show origin | grep 'HEAD branch'` (network-dependent), or
   - fallback to `main` if it exists, else `master`, else the first branch
     from `git branch`.
3. **Tracked parent.** If the branch was created from a known parent (reflog
   or branch config), prefer that parent when it differs from the default — a
   feature branched from `develop` should merge back to `develop`, not `main`.

Confirm the base exists: `run shell` `git rev-parse --verify refs/heads/<base>`.
If it does not exist locally but exists on origin, `git fetch origin` first. If
it truly does not exist, `ask user` before proceeding — do not guess.

Record the chosen base. Merge and PR options both consume it.

## Step 4 — Present Structured Options

Present options as a numbered, structured list via `ask user`. The set depends
on the Step 2 classification. Do not auto-select; the user picks.

### Normal repo or linked worktree — 4 options

1. **Merge locally** — merge the feature branch into the base branch locally,
   fast-forward where possible, push the base branch. No PR.
2. **Open a PR** — push the feature branch to origin and open a pull request
   against the base branch. Do not merge locally.
3. **Keep as-is** — leave the branch and worktree in place. Nothing merged,
   pushed, or deleted. Use when work is paused or awaits review.
4. **Discard** — delete the branch and remove the worktree. Destructive;
   requires typed confirmation (Step 5).

### Detached HEAD — 3 options

1. **Open a PR** — requires creating a named branch from the detached HEAD
   first, then pushing and opening the PR.
2. **Keep as-is** — leave the detached HEAD and worktree in place.
3. **Discard** — requires typed confirmation.

Merge is withheld for detached HEAD because there is no branch name to merge.
If the user wants a local merge, offer to create a branch first; only then does
the 4-option set become available.

Wait for the user's choice before proceeding to Step 5.

## Step 5 — Execute Chosen Option

### Merge locally

1. Operate on the main checkout's copy of the base branch. If you are in a
   linked worktree, the base branch must be checked out in the main worktree
   (a branch cannot be checked out in two worktrees at once) — switch context
   there, or have the user do so.
2. `run shell`:
   - `git merge --ff-only <feature-branch>` when possible;
   - fall back to `git merge --no-ff <feature-branch>` if a merge commit is
     required.
3. Resolve conflicts if they arise, then **re-run the full test suite on the
   base branch** after merge. Conflicts and merge semantics can break the base
   even when both sides were green.
4. `git push origin <base>`.
5. After a successful push, the feature branch is eligible for Step 6 cleanup.

### Open a PR

1. `run shell` `git push -u origin <feature-branch>`.
2. Create the PR against the base branch using the repo's PR tool
   (`gh pr create` for GitHub, or the appropriate CLI). Title and body should
   reference the task and include the Step 1 test-result provenance.
3. Return the PR URL to the user.
4. Do NOT delete the branch or worktree — the PR may need further commits.
   Step 6 cleanup is limited to non-destructive tidying only.

### Keep as-is

1. Make no changes to branches, remotes, or worktrees.
2. Summarize current state (branch name, worktree path, test status, base
   branch) so the user — or a later `handoffs` resume — can pick up exactly
   here.
3. Skip destructive cleanup in Step 6.

### Discard

Destructive. Require typed confirmation — a single-word "yes" is not enough.

1. Show the user exactly what will be lost: branch name, the commits unique to
   the branch (`git log <base>..<feature-branch> --oneline`), and the worktree
   path.
2. `ask user` to type the branch name (or a phrase like `discard <branch>`) to
   proceed.
3. Only on exact match:
   - Warn about and discard uncommitted changes if any.
   - `git branch -D <feature-branch>`.
   - Remove the worktree (Step 6 handles path-verified removal).
   - Delete the remote branch if it was pushed: `git push origin --delete
     <feature-branch>` (confirm this separately — remote deletion is a
     distinct, wider-blast-radius action).
4. If the typed confirmation does not match, abort and leave everything in
   place. Do not retry with a looser match.

## Step 6 — Cleanup Workspace with Provenance Check

After the chosen option executes, clean up the worktree — but only when it is
safe, and only for worktrees this skill (or its sibling `using-git-worktrees`)
created. Aggressive cleanup is how work gets lost.

### Provenance check

Remove a worktree only if its path is under one of the sanctioned roots:
- `.worktrees/` (the `using-git-worktrees` default)
- `worktrees/` (a common project-local convention)

Do NOT remove worktrees that are:
- **Created by native worktree tools** (`EnterWorktree`, `WorktreeCreate`).
  Let the runtime manage them — it owns their lifecycle.
- **At arbitrary user-specified paths outside the sanctioned roots.** The user
  chose that path deliberately; removing it without asking violates
  instruction priority (user > cortex).
- **The main worktree.** Never remove the primary checkout.

### Cleanup steps

1. `run shell` `git worktree list`.
2. For the current worktree, check its path against the sanctioned roots.
3. If sanctioned AND the branch was merged or discarded:
   - `git worktree remove <path>`. This refuses if there are uncommitted
     changes — that refusal is a safety feature, not an obstacle.
   - If removal fails due to dirty state, surface it and `ask user`; do not
     force (`--force`).
4. `git worktree prune` to clear stale worktree metadata.
5. Do not prune worktrees you did not create.

### After cleanup

Report final state to the user: option taken, base branch, PR URL if any,
branches deleted, worktrees removed, and the current working directory. If the
worktree was removed, return to the main checkout.

## Quick Reference

| Step | Action | Key check |
|---|---|---|
| 1 | Verify tests | Full suite must be green before options are offered |
| 2 | Detect environment | `GIT_DIR` vs `GIT_COMMON_DIR`; `symbolic-ref -q HEAD` for detached HEAD |
| 3 | Determine base | user-specified > `origin/HEAD` symbolic-ref > `main` > `master` |
| 4 | Present options | 4 (normal/worktree) or 3 (detached HEAD); `ask user` |
| 5 | Execute option | merge (+re-test) / PR / keep / discard (typed confirm) |
| 6 | Cleanup | only `.worktrees/` or `worktrees/` paths; provenance check; never native-tool or user-path worktrees |

## Common Mistakes

- **Offering options on a red branch.** Always verify tests first. A broken
  branch merged to main is the worst outcome this pipeline can produce.
- **Merging into the wrong base.** Defaulting to `main` when the feature
  branched from `develop` creates messy history. Determine the base
  explicitly via Step 3's order.
- **Merging from a detached HEAD by name.** There is no branch name. Create a
  branch first, or use the PR path.
- **Discarding without typed confirmation.** A single "yes" is not enough;
  require the branch name to be typed so intent is unambiguous.
- **Removing worktrees outside sanctioned roots.** User-specified or
  native-tool worktrees must not be auto-removed; their paths encode intent.
- **Forcing worktree removal over dirty state.** `git worktree remove` refuses
  dirty worktrees for a reason. Surface and ask; do not `--force`.
- **Pushing the base branch without re-running tests after a merge.** Conflicts
  and merge semantics can break the base even when both sides were green.
- **Deleting the remote feature branch during a PR flow.** The PR still needs
  the branch; delete only after the PR is merged.
- **Skipping `git worktree prune`.** Stale worktree metadata lingers and
  confuses later `git worktree list` output, which breaks Step 2 of the next
  finishing run.

## Step 7 — Post-Merge Prompts (F-31)

After the chosen option executes successfully and the workspace is intact, emit
a 2-line prompt that **chains into existing skills** rather than inventing new
content. This is the gate Standard/Fast Path were missing (audit C-CHECKPOINT-
MERGE's Step 0 self-check covered the *pre*-merge moment; this covers *post*):

1. **Knowledge capture:** "Did this work surface a learnable fact (decision /
   convention / gotcha / failed-approach / pattern)? If so, run
   `knowledge-base-update`."
2. **Documentation drift:** "Did a public API, setup step, env var, or user-
   facing behavior change? If so, run `documentation-sync`."

Non-blocking: the developer answers "no" to both and moves on. Blocking only
when the answer is yes AND the relevant skill has not been run — recorder of
the decision/drift lives in `knowledge/` / docs, not in the git log message.
