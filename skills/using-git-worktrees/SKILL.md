---
name: using-git-worktrees
description: "Before starting feature work, use this skill to ensure work happens in an isolated git worktree."
---

# Using Git Worktrees

## When to Use

Use this skill at the start of any non-trivial feature task — before the first
`edit file` — so the feature's changes land in an isolated git worktree rather
than the main checkout. Apply it whenever:

- The task will produce commits that should be reviewable in isolation.
- The main checkout must stay clean and shippable while work is in flight.
- A downstream skill (`plan`, `implement`, `subagent-driven-development`) is
  about to begin and expects an isolated workspace.
- **Score-based trigger (F-40):** the orchestrator's Composite score (see
  `guidance/orchestrator.md`) is ≥ 55 (High Assurance or Critical Path), or the
  task will touch ≥ 3 pipeline phases (e.g. plan → implement → review). Reuses
  the score already computed instead of a separate heuristic.

Do not use this skill for read-only investigation (`research` skill) — a
worktree is overhead when no files will change. Do not create a worktree
inside another worktree; Step 0 exists to prevent that.

## Purpose

Feature work in the main checkout interleaves unrelated changes, obscures what a
diff actually contains, and leaves the trunk exposed to half-finished work. An
isolated worktree gives the feature its own branch, its own working directory,
and its own installed dependencies, while sharing git history with the main
checkout.

This skill: (0) detects whether you are already isolated, (1a) prefers native
worktree tools when the runtime exposes them, (1b) falls back to
`git worktree add`, (2) runs project setup, and (3) verifies a clean test
baseline before any feature work begins. Skipping any step risks a broken or
ambiguous workspace that downstream skills cannot safely operate on.

## Step 0 — Detect Existing Isolation

Before creating a new worktree, determine whether you are already inside one.
Creating a nested worktree wastes setup time, doubles dependency installs, and
confuses downstream cleanup in the `finishing-branch` skill.

1. `run shell` to compare `GIT_DIR` and `GIT_COMMON_DIR`:
   ```
   git rev-parse --git-dir
   git rev-parse --git-common-dir
   ```
   If the two paths differ, you are already in a linked worktree — do NOT
   create another. Skip to Step 2 (setup) or Step 3 (baseline) as appropriate.
2. If `GIT_DIR` equals `GIT_COMMON_DIR`, you are in the primary checkout (the
   main worktree). Continue to Step 1.
3. **Submodule guard.** If the current path is inside a git submodule, resolve
   the submodule context before doing anything else:
   ```
   git rev-parse --show-superproject-working-tree
   git rev-parse --show-toplevel
   git submodule status
   ```
   If `--show-superproject-working-tree` returns a path, you are inside a
   submodule. Do NOT create a superproject worktree from inside the submodule —
   the resulting worktree would be registered at the superproject level while
   omitting the submodule's contents. Either move to the superproject root
   first and create the worktree there, or work within the submodule's own
   worktree conventions.

**Decision:**
- `GIT_DIR != GIT_COMMON_DIR` → already isolated. Skip to Step 2.
- Inside a submodule → resolve submodule context, then re-evaluate.
- Otherwise → continue to Step 1.

## Step 1a — Prefer Native Worktree Tools (Detect-and-Defer)

Some agent runtimes expose native worktree primitives that manage path
selection, environment setup, and worktree lifecycle automatically. These
integrate with the runtime's session model and keep worktree bookkeeping
consistent across sessions. Prefer them over manual `git worktree add` when
available.

**Detect-and-defer pattern:**

1. Probe the runtime's tool registry for native worktree tools (e.g.
   `EnterWorktree`, `WorktreeCreate`). Probe with a no-op capability check or
   by consulting the adapter's tool mapping — do not assume availability.
2. If a native tool is available, **defer** to it. Provide the branch name and
   let the tool handle directory placement, worktree registration, and (in some
   runtimes) environment setup. Do not also run `git worktree add` — that
   double-creates.
3. After the native tool returns, `run shell`
   `git rev-parse --show-toplevel` to confirm the new working directory, then
   skip to Step 2.
4. If no native tool is available, fall through to Step 1b.

Rationale: native tools reduce the chance of orphaned worktrees the runtime
cannot clean up, and they keep worktree lifecycle consistent with how
`finishing-branch` Step 6 will later identify "runtime-managed" worktrees (to
exclude them from automatic removal). Manual `git worktree add` is a fallback,
not the default.

## Step 1b — Fallback to `git worktree add`

When no native tool is available, create the worktree manually.

### Directory selection (priority order)

1. **User instructions.** If the user named a path or directory convention,
   use it exactly. User instructions override every default (see `using-cortex`
   Instruction Priority: user > cortex > default).
2. **Existing project-local worktree directory.** If the repo already keeps
   worktrees under a committed, gitignored directory, reuse that convention.
   `find files` for common names at the repo root: `worktrees/`,
   `.worktrees/`, `../<project>-worktrees/`. Detect by listing the repo root,
   not by guessing.
3. **Default: `.worktrees/`.** If no user instruction and no existing
   convention, create `.worktrees/` at the repo root.

### Gitignore verification

Before creating the worktree, confirm the chosen directory is ignored so
worktrees do not pollute `git status` and get accidentally committed:

```
git check-ignore -v .worktrees/
```

If not ignored, append the directory to `.gitignore`. For the default:

```
.worktrees/
```

Commit or stage this gitignore change **separately** from feature work, so the
environment setup diff is not entangled with the feature diff. An entangled
gitignore line in a feature commit is exactly the kind of noise an isolated
worktree is meant to prevent.

### Create the worktree

```
git worktree add .worktrees/<branch-name> -b <branch-name>
```

Use a descriptive, task-tied branch name (`feat/magic-link-auth`), not a
generic one (`feature`, `tmp`, `wip`). If the branch already exists, check it
out into the worktree instead of recreating it:

```
git worktree add .worktrees/<branch-name> <branch-name>
```

After creation, switch the working directory to the new worktree root and
re-confirm with `git rev-parse --show-toplevel`. Record the worktree path —
`finishing-branch` Step 6 will need it and will only auto-remove worktrees
under sanctioned roots (`.worktrees/` or `worktrees/`).

## Step 2 — Auto-Detect and Run Project Setup

A fresh worktree shares git history with the main checkout but NOT installed
dependencies, build artifacts, lockfile resolutions, or virtualenvs. Running
feature work or tests against an unset-up worktree produces phantom failures.
Run setup before anything else.

Detection is first-match-wins per signal; run setup for every matching
toolchain in a polyglot repo:

| Signal | Toolchain | Setup command (`run shell`) |
|---|---|---|
| `package.json` + `package-lock.json` | Node.js (npm) | `npm ci` |
| `package.json` + `pnpm-lock.yaml` | Node.js (pnpm) | `pnpm install --frozen-lockfile` |
| `package.json` + `yarn.lock` | Node.js (yarn) | `yarn install --frozen-lockfile` |
| `Cargo.toml` | Rust | `cargo fetch` then `cargo build` |
| `pyproject.toml` / `requirements.txt` / `setup.py` | Python | prefer the project's documented venv workflow; else `pip install -e .` or `pip install -r requirements.txt` |
| `go.mod` | Go | `go mod download` |

If a `Makefile`, `justfile`, or `taskfile` documents a setup/bootstrap target
(`make setup`, `just bootstrap`, `task setup`), prefer that over individual
toolchain commands — it encodes the project's actual setup order.

Record which setup commands ran and their exit status. If setup fails, STOP and
surface the error — do not attempt feature work against a broken environment.
A broken setup is a blocker, not something to work around.

## Step 3 — Verify Clean Test Baseline

Before writing feature code, confirm the worktree's tests pass on the unchanged
branch. A red baseline makes it impossible to tell whether later failures are
yours or pre-existing — every future red test becomes ambiguous.

1. Identify the test command from the project's docs or package manifest
   (`npm test`, `cargo test`, `pytest`, `go test ./...`).
2. `run shell` to execute the full suite (or the documented baseline subset).
3. **Green** → proceed with feature work.
4. **Red** → do NOT start feature work. Either fix the baseline, or explicitly
   mark the pre-existing failures with the user via `ask user` and proceed only
   with recorded acknowledgment. Record the failing tests so they can be
   excluded from later "did I break this" analysis — without this record, a
   later green-to-red transition is unattributable.

If the user confirms proceeding on a red baseline, write the failing test names
into the handoff (if `handoffs` create mode is active) or into a working note,
so the next session inherits the known-broken set.

## Quick Reference

| Step | Action | Command / Check |
|---|---|---|
| 0 | Detect isolation | `git rev-parse --git-dir` vs `--git-common-dir`; submodule guard via `--show-superproject-working-tree` |
| 1a | Native tool | Probe `EnterWorktree` / `WorktreeCreate`; defer if present |
| 1b | Manual worktree | `git worktree add .worktrees/<branch> -b <branch>` |
| 1b | Gitignore | `git check-ignore -v .worktrees/`; add to `.gitignore` if missing |
| 2 | Setup | `npm ci` / `cargo build` / `pip install` / `go mod download` (or `make setup`) |
| 3 | Baseline | Run full test suite; require green (or recorded pre-existing failures) before feature work |

## Common Mistakes

- **Skipping the isolation check.** Creating a worktree inside an existing
  worktree nests registrations and breaks relative paths. Always run Step 0.
- **Creating a superproject worktree from inside a submodule.** The result
  omits submodule contents. Resolve submodule context first.
- **Not gitignoring the worktree directory.** Worktrees then appear as
  untracked files in `git status`, inviting accidental commits of entire
  worktrees.
- **Mixing the gitignore update into the feature commit.** Keep environment
  setup changes separate from feature diffs — that separation is the point of
  the worktree.
- **Assuming dependencies are present.** A new worktree shares git history but
  NOT installed packages, build artifacts, or virtualenvs. Always run Step 2.
- **Starting feature work on a red baseline.** If baseline tests fail, every
  later failure is ambiguous. Fix or explicitly acknowledge baseline failures
  first, and record them.
- **Using `git worktree add` when a native tool exists.** Native tools track
  worktree lifecycle; manual adds can orphan worktrees the runtime cannot clean
  up, and `finishing-branch` will (correctly) refuse to auto-remove them.
- **Vague branch names.** Use task-tied names (`feat/magic-link-auth`) not
  generic ones (`feature`, `tmp`). A branch named `tmp` becomes unidentifiable
  in `git worktree list` two sessions later.
