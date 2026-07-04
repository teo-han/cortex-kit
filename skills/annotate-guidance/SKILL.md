---
name: annotate-guidance
description: "When you need to generate or update architectural guidance documentation for a codebase, use this skill to create compact, pattern-based architecture files."
---

# Annotate Guidance

## When to Use

Use this skill when a codebase needs architectural guidance files — compact
maps of structure, patterns, and conventions that AI agents and humans read
every session. Trigger conditions:

- A new codebase has no guidance files yet.
- Existing guidance files are stale relative to the code (a refactor changed
  module boundaries, files moved, conventions drifted).
- The user asks to "annotate the architecture", "document the codebase", or
  "set up agent guidance".
- A significant change has reshaped the module structure and the guidance no
  longer matches.

Do not use this skill for one-off design documents (use `design`) or for
research artifacts (use `research`). This skill produces standing guidance
files that live in the repo, not task-specific thoughts.

## Purpose

Guidance files give an agent a compact, accurate map of a codebase so it does
not have to re-derive the architecture from scratch every session. The
`annotate-guidance` skill generates them in a way that is:

- **Compact** — root files ~80 lines hard cap, subfolder files 100 lines hard
  cap. An 800-line "compact" file is not compact; the read cost compounds every
  session.
- **Pattern-based** — built from recurring conventions found in the actual
  code, each with a minimal real example, not a flat rule list.
- **Verified** — drafted from evidence gathered by dispatched subagents, then
  self-reviewed against the code. Never written from memory or assumption.

Per the glossary (`core/GLOSSARY.md`): the **Guidance Shadow Tree** is a
`thoughts/shared/guidance/` directory structure that mirrors the project's layout, with
`architecture.md` files providing hierarchical context. This skill generates
that tree, plus platform-native files (AGENTS.md, CLAUDE.md).

## Workflow Overview

1. Map the project structure and auto-detect the architecture.
2. Propose target locations for guidance files.
3. Dispatch parallel subagents: a `codebase-analyzer` + a `pattern-finder` per
   target.
4. Developer checkpoint — confirm targets before writing.
5. Draft compact architecture files from the gathered patterns.
6. Self-review pass for accuracy, length, duplication, and conditionality.
7. Write files (preserving human-authored sections).

## Step 1 — Map Project Structure and Auto-Detect Architecture

`read file` on the repo root manifest(s) and `find files` / `search content`
across the top level. Identify:

- **Monorepo vs single-package.** Workspace manifests indicate a monorepo:
  `pnpm-workspace.yaml`, `turbo.json`, `nx.json`, `lerna.json`, root
  `package.json` with a `workspaces` field.
- **Language(s) and framework(s).** Manifest contents reveal frameworks —
  Express, Next, React, ASP.NET, Rails, Django, Spring, etc.
- **Architectural style** (heuristics):
  - `src/domain/`, `src/application/`, `src/infrastructure/` → Clean / Hexagonal
    Architecture.
  - `apps/` + `packages/` → monorepo with app/package split.
  - `cmd/` + `internal/` → Go standard layout.
  - `Features/`, `Controllers/`, `Models/` in a `.csproj` → ASP.NET MVC / Clean
    Architecture.
  - `pages/` or `app/` at root with Next config → Next.js app/pages router.
- **Top-level modules.** The directories that will each get a subfolder
  guidance file (the candidate target list).

Record the map: architecture style, language stack, and the candidate target
list (root + each significant subfolder). This map drives Step 2.

## Step 2 — Propose Target Locations

Determine which guidance files to generate and where.

### Platform-detected targets

Generate guidance for whichever platforms the repo is configured for. Detection
produces up to three parallel file sets, kept in sync (same patterns, different
filenames):

- **AGENTS.md** — for opencode, codex, antigravity. Created at the repo root
  and at significant subfolder roots.
- **CLAUDE.md** — for claude code and claude code in VS Code. Same placement as
  AGENTS.md.
- **thoughts/shared/guidance/architecture.md** — for the cortex guidance system (the
  Guidance Shadow Tree). A consolidated architecture file at
  `thoughts/shared/guidance/architecture.md`, plus per-subfolder `architecture.md`
  files mirroring the project layout alongside it.

If the repo targets multiple platforms, generate all relevant file sets. Keep
their content synchronized — drift between AGENTS.md and CLAUDE.md for the same
module defeats the purpose.

### Placement rules

- **Root file** — one per platform, at the repo root. Covers the whole-project
  overview, an architecture diagram, the commands table, business context, and
  cross-cutting conventions. See `templates/root-architecture.md`.
- **Subfolder file** — one per platform per significant subfolder. A subfolder
  is "significant" if it has its own responsibility boundary (e.g. `apps/api`,
  `packages/ui`, `src/domain`, `src/infrastructure`). See
  `templates/subfolder-architecture.md`. Do NOT create files for trivial
  folders — see Depth Rules below.

Present the proposed target list at the Step 4 checkpoint.

## Step 3 — Dispatch Parallel Subagents

For each target (root + each significant subfolder), `dispatch subagent` for
two agents in parallel — fresh context each, passed the target path and the
Step 1 map (not the conversation history):

| Subagent | Question It Answers | Output |
|---|---|---|
| `codebase-analyzer` | How does this target's code actually work? What are its responsibilities, dependencies, consumers, public surface? | Structural summary with `file:line` evidence |
| `pattern-finder` | What recurring conventions does this target exhibit — naming, file layout, error handling, data flow, conditional workflows? | Pattern list with real code exemplars |

Run every target's agent pair in parallel. Collect each pair's outputs into a
per-target **evidence bundle**. Drafting in Step 5 draws only from these
bundles — nothing from memory.

If the runtime does not support parallel dispatch, run the pairs sequentially
but preserve the per-target bundling discipline. Do not collapse targets'
evidence together; that produces generic files.

## Step 4 — Developer Checkpoint

Before writing any files, present to the user and wait for confirmation. This
is a checkpoint (protocol from `guidance/checkpoints.md`):

1. **State**: "Checkpoint: guidance targets."
2. **Present**: the detected architecture style and stack; the proposed target
   list (which files, where, for which platforms); a one-line summary of each
   target's intended content (responsibility + key patterns from the evidence
   bundles).
3. **Ask**: confirm the target set, add/remove subfolders, change the platform
   set.
4. **Wait**: adjust targets based on feedback. Do not write until confirmed.

Writing to the wrong locations or for the wrong platforms wastes a full
generation pass. The checkpoint is cheap now and expensive to fix later.

## Step 5 — Draft Compact Architecture Files

Draft each file from its evidence bundle. Apply length budgets strictly —
compactness is the point.

### Length budgets

| File type | Max lines |
|---|---|
| Root architecture file | ~80 (hard cap) |
| Subfolder architecture file | 100 (hard cap) |

If a draft exceeds the budget, **cut detail — do not split into more files**.
More files means more read cost every session, which is the failure mode this
budget prevents.

### Content to include

- **Patterns** — the recurring conventions the `pattern-finder` identified,
  each with a short, real (not invented) code example.
- **Module structure** — 4-7 entries describing the subfolders/files and their
  role. Not a tree dump.
- **Conditional `<important if>` blocks** — conventions that apply only in
  specific situations. Format:
  ```
  <important if adding a new API route>
  Register the route in src/api/routes.ts AND add a Zod schema in
  src/api/schemas/. Routes must return typed ApiResult<T>.
  </important if>
  ```
  Conditionals keep the file short by not flat-listing every rule; they surface
  the rule exactly when the agent is doing that thing. Each block must tie to a
  concrete trigger ("adding a new API route"), not a vague "be careful".

### What NOT to include

- **No duplication of root conventions in subfolder files.** If a convention is
  project-wide, it lives in the root file only. A subfolder file holds only its
  local specifics.
- **No exhaustive file listings.** Module structure is 4-7 entries, not a full
  tree.
- **No transient state.** TODOs, in-progress refactors, and roadmap items do
  not belong in standing guidance.
- **No invented examples.** Snippets must come from the real codebase.

## Step 6 — Self-Review Pass

For the root-level consolidated `architecture.md` (repo-wide blast radius —
every future session reads it), dispatch this review to a **fresh-context
subagent** instead of self-reviewing, matching the `design`/`plan` pattern.
For a per-subfolder `architecture.md` (scoped blast radius), self-review as
below is proportionate.

Before writing, review each draft against:

- **Accuracy** — does every claim trace to the evidence bundle? Re-spot-check
  one or two `file:line` locations per file with `read file` / `search
  content`.
- **Length** — within the hard cap?
- **Duplication** — is any conditional duplicated between root and a subfolder?
  If so, keep it in the more specific location and remove it from the other.
- **Conditionality** — is each `<important if>` block tied to a concrete
  trigger, not a vague "be careful"?
- **Examples** — does each pattern have a minimal, real (not invented) code
  snippet?

Revise until all checks pass. A draft that fails accuracy is worse than no
file — it actively misleads every future session.

## Step 7 — Write Files

`create file` / `edit file` each draft to its confirmed location. If a file
already exists, `read file` it first and **preserve any human-authored
sections** (often marked with comments or kept in a "Manual notes" area) — do
not blindly overwrite. Merge generated content with preserved sections. A
blind overwrite destroys the institutional memory a human added on purpose.

Before writing, run `git rev-parse --short HEAD` and populate the template's
existing `<!-- generated-from-commit: <SHA> ... -->` placeholder (see
`templates/root-architecture.md` and `templates/subfolder-architecture.md`,
F-38) with the result — this is a staleness marker, not a new format: if a
later `git log` on the covered paths since that SHA shows structural changes
(new/removed top-level files, changed dependencies), the file should be
regenerated. If the working directory isn't a git repo, write
`generated-from-commit: unknown (no .git)` instead.

## Depth Rules — When to Create vs Skip

Create a subfolder guidance file when the subfolder:

- Has a distinct responsibility boundary (not just a "utils" grab-bag).
- Contains ≥ 3 files or a meaningful internal structure.
- Has patterns or conventions an agent would get wrong without guidance.

Skip (do not create) when the subfolder:

- Is a flat collection of leaf files with no conventions (e.g. a `constants/`
  dir of enums).
- Is trivially small (1-2 files).
- Has no responsibility boundary distinct from its parent.
- Would only duplicate the root file's content.

When in doubt, **skip**. You can add a file later when the subfolder grows; an
unnecessary file costs every future session read time, and the cost compounds.

## Reference Templates and Examples

- `templates/root-architecture.md` — root file template.
- `templates/subfolder-architecture.md` — subfolder file template.
- `examples/nodejs-monorepo.md` — example root file for an Express + React
  Turborepo monorepo.
- `examples/dotnet-clean-arch.md` — example root file for an ASP.NET Core Clean
  Architecture project.

Use the examples as **shape references**, not literal copies. Each codebase's
patterns are its own; copying an example's content into a different project
produces fiction.

## Quick Reference

| Step | Action | Output |
|---|---|---|
| 1 | Map structure, detect architecture | Architecture map + candidate targets |
| 2 | Propose target locations | Target list (root + subfolders, per platform) |
| 3 | Dispatch parallel `codebase-analyzer` + `pattern-finder` | Per-target evidence bundles |
| 4 | Developer checkpoint | Confirmed target list |
| 5 | Draft compact files | Drafts within length budgets |
| 6 | Self-review | Accuracy / length / duplication / conditionality pass |
| 7 | Write files | Guidance files on disk (human sections preserved) |

## Common Mistakes

- **Generating guidance from memory instead of the code.** Always derive
  patterns from the actual codebase via the Step 3 subagents. Memory is
  fiction waiting to happen.
- **Exceeding length budgets.** A 200-line "compact" file is not compact. Cut
  detail; do not split into more files.
- **Duplicating root conventions in subfolder files.** Keep project-wide rules
  in the root; subfolder files hold only their local specifics.
- **Creating files for every directory.** Trivial folders do not need
  guidance; the per-session read cost compounds.
- **Vague `<important if>` triggers.** "When working in this folder" is not a
  trigger. Tie each block to a concrete action (adding a route, creating an
  entity, writing a migration).
- **Inventing code examples.** Snippets must come from the real codebase.
  Invented examples mislead the next session into mirroring non-existent
  patterns.
- **Overwriting human-authored sections.** Preserve manual notes; merge, do
  not replace blindly.
- **Skipping the developer checkpoint.** Writing files to the wrong locations
  or for the wrong platforms wastes a full generation pass.
- **Letting AGENTS.md and CLAUDE.md drift.** If multiple platforms are targeted,
  keep their content synchronized — drift defeats the purpose of having both.
