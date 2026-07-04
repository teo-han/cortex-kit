# Walkthrough: Flutter Login Screen

A manual functional walkthrough simulating a real task flowing through the
Cortex-Kit orchestrator pipeline. Run this by reading each step and
verifying, with an AI agent, that the framework behaves as specified.

## Task

> "Add a login screen to the Flutter app. Email + password, calls the
> existing `/auth/login` endpoint, stores the returned JWT, navigates to
> the home screen on success."

## Precondition

A Flutter project exists with `pubspec.yaml`, `lib/` with at least one
screen, and a configured HTTP client. No auth code yet.

## Step 1 — Session Bootstrap

The session reads `AGENTS.md` (or `CLAUDE.md`), which imports:

- `@./guidance/orchestrator.md`
- `@./skills/using-cortex/SKILL.md`
- `@./core/SKILLS.md`
- `@./core/GLOSSARY.md`

**Verify:** the agent does not answer the task immediately. The gateway rule
(`skills/using-cortex/SKILL.md`) requires routing through the orchestrator
first. If the agent jumps straight to "here's a `LoginScreen` widget," it
violated the gateway — stop and re-bootstrap.

## Step 2 — Project Context Prime

The agent runs `skills/project-context-primer/SKILL.md` as Step 1 of
`using-cortex`:

- Reads the project `README.md`
- Reads `knowledge/INDEX.md` (likely empty on a fresh project — that is
  fine, the skill warns and proceeds)
- Scans project structure — sees `pubspec.yaml`, `lib/`, possibly `test/`
- Reads `rules/` if present (`rules/code-hygiene.md`, `code-quality.md`,
  `safety.md`, `code-minimalism.md`)

**Verify:** the agent can name the project's framework (Flutter), existing
screens, and HTTP setup before scoring the task.

## Step 3 — Orchestrator Scores the Task

`guidance/orchestrator.md` Step 1: score across 5 metrics.

| Metric | Score | Reasoning |
|--------|-------|-----------|
| Complexity | ~55 | new screen + state + HTTP + token storage + navigation; multiple files |
| Risk | ~75 | **auth + JWT + credential handling** — security-critical, data-loss if token leaked |
| Scope | ~50 | `lib/screens/login.dart`, `lib/services/auth_service.dart`, `lib/main.dart` (navigation), test files |
| Novelty | ~30 | standard Flutter pattern, but new to this codebase |
| Reversibility | ~40 | adds a screen; reversible by deletion, but token storage touches app state |

Composite ~55, **but Risk ≥ 70 → Critical Path (hard rule)**.

**Verify:** the agent output includes the score block and explicitly routes
to Critical Path because of Risk ≥ 70. If it routes to Standard Path
despite Risk 75, it violated `workflow-router.md`.

## Step 4 — Workflow + Agent Count + Skills + Personas

- **Workflow:** Critical Path →
  `research → brainstorm → design → plan → SDD → review → TDD → verify`
- **Agent count:** Complexity 55 → 2 agents (per `agent-selection.md`)
- **Recommended skills:** `research` (Novelty > 50? no, but Critical Path
  requires it), `verification-before-completion` (Risk > 50), TDD (Risk > 70
  mandatory), `subagent-driven-development` (Composite > 75? borderline,
  Critical Path includes it anyway), `using-git-worktrees`
- **Recommended personas:** `guidance/persona-routing.md` — `pubspec.yaml` +
  `*.dart` signals → **`flutter-dev` (Deniz)**. Auth touches backend
  contract → also **`backend-dev` (Bora)** for the `/auth/login` contract
  review.

**Verify:** the agent reports `Recommended Personas: flutter-dev, backend-dev`
with the signals that matched. Persona dispatch order: AFTER
`codebase-locator` and `codebase-analyzer`, never before.

## Step 5 — Research

`skills/research/SKILL.md` — dispatch `codebase-locator` to find: existing
HTTP client, any existing auth/token code (there is none), navigation setup,
test conventions. Dispatch `codebase-analyzer` to understand the app's state
management (Riverpod? Bloc? setState?).

**Verify:** research produces `file:line` evidence, not guesses. Output
written to `thoughts/shared/research/<timestamp>_flutter-login.md`.

## Step 6 — Brainstorm + Design

`skills/brainstorming/SKILL.md` (merged: Cortex skeleton + Vibe assumption
table):

- Step 2 asks clarifying questions one at a time AND classifies assumptions:
  - "JWT stored in secure storage or SharedPreferences?" → **Tehlikeli**
    if the agent assumes SharedPreferences (plaintext) — must be
    `flutter_secure_storage`.
  - "Token refresh on 401?" → **Makul** — can be deferred to a later
    iteration, recorded.
- Step 3 proposes 2-3 approaches with tradeoffs, including "hiç yapmama"
  (YAGNI — not viable here, login is required).
- Step 4 writes design to `thoughts/shared/designs/flutter-login.md`,
  including the `## Doğrulanmamış Varsayımlar` table. **Tehlikeli**
  assumptions must be resolved before the design is approved.
- Self-review via `design-review-prompt.md` subagent.

`skills/design/SKILL.md` then produces vertical slices with
implementation-ready types.

**Verify:** the design doc has a filled `## Doğrulanmamış Varsayımlar`
section. Any **Tehlikeli** row has a verification action, not a hand-wave.

## Step 7 — Plan

`skills/plan/SKILL.md` — phased implementation plan, NO PLACEHOLDERS. Each
phase has a file set and success criteria. Self-review via
`plan-review-prompt.md`. Then, because Critical Path + After Design
checkpoint, run `skills/architecture-review/SKILL.md` (Vibe 8-category
checklist) for the system-design audit.

**Verify:** plan has no "TBD" or "figure out later" placeholders.
Architecture review covers at least Security (JWT handling) and Data & State
(token storage).

## Step 8 — SDD Implementation

`skills/subagent-driven-development/SKILL.md` — task briefs extracted from
the plan, fresh-context implementer subagents. **Each implementer runs
`rules/code-minimalism.md` before writing code** (hook added in Faz 9c):

- YAGNI: is the login screen needed? Yes (explicit user request).
- Codebase: existing HTTP client? Reuse it, do not add `dio` if `http` is
  already used.
- Stdlib/native: `showDatePicker`-style — no package needed for basic form
  fields. `flutter_secure_storage` is the one legitimate new dependency
  (native secure storage is a platform feature, not stdlib).
- One-liner: not applicable (multi-file feature).
- Minimum code: write the smallest `LoginScreen` + `AuthService` that
  satisfies the plan.

**Verify:** the implementer's report cites the minimalism ladder rung it
stopped at for each code-writing step. If it added a form-validation library
when `RegExp` + `TextFormField` validator would do, that is a
code-minimalism violation.

The `flutter-dev` persona (Deniz) is active: widget composition, `const`
constructors, `mounted` check after async, `BuildContext` lifecycle.

## Step 9 — Two-Stage Review

`task-reviewer-prompt.md` — fresh-context reviewer:

1. **Spec compliance** — does the diff do what the brief asked, and only
   that? "Do Not Trust the Report" — reviewer verifies the diff itself.
2. **Code quality** — `code-review/SKILL.md` REVIEWING mode, Step 2 runs
   the concrete checks:
   - `git grep -i "password\|secret\|api_key\|token"` — any hardcoded
     credentials? (🔴 critical if yes)
   - Debug log scan — no `print()` left in production code
   - `flutter analyze` passes
   - Tests assert behavior, not implementation

**Verify:** the reviewer did not just read the implementer's "DONE" report.
It checked the diff. Severity classification uses `[KRİTİK]/[ÖNEMLİ]/
[ÖNERİ]/[SORU]/[NIT]` labels.

## Step 10 — TDD (Mandatory, Risk > 70)

`skills/test-driven-development/SKILL.md` — Risk > 70 → TDD mandatory.
Failing test first for every behavior-bearing change:

- "rejects login with invalid email format"
- "calls /auth/login with email + password"
- "stores JWT in secure storage on success"
- "navigates to home on success"
- "shows error message on 401"

Widget tests with `testWidgets`, golden test for the login screen layout.

**Verify:** the implementer wrote failing tests BEFORE the implementation,
and each test fails for the right reason (behavior absent, not a syntax
error). No test asserts implementation structure (e.g., "calls
`storage.write`" — that tests the mock, not the behavior).

## Step 11 — Verification

`skills/verification-before-completion/SKILL.md` — no completion claim
without evidence. The agent must show:

- `flutter test` passes (all new tests green)
- `flutter analyze` clean
- Manual criteria stated and checked (e.g., "ran on iOS simulator, login
  flow works end-to-end")

**Verify:** the agent does not say "done" without showing the test run
output. "It works" ≠ "done."

## Step 12 — Handoff + Knowledge

- `skills/handoffs/SKILL.md` CREATE mode — if the session is ending, write
  a handoff to `thoughts/shared/handoffs/` so the next session can resume.
- `skills/knowledge-base-update/SKILL.md` — record learnings:
  - **gotcha:** `flutter_secure_storage` requires platform-specific setup
    on Android (keystore config) — record to `knowledge/`.
  - **decision:** JWT in secure storage, not SharedPreferences (recorded
    in `knowledge/INDEX.md`).

**Verify:** `knowledge/INDEX.md` has new rows for the auth decision and the
secure-storage gotcha.

## Expected Failures (framework violations to watch for)

- Agent skips the orchestrator and writes code directly → gateway violation.
- Agent routes to Standard Path despite Risk ≥ 70 → `workflow-router.md`
  violation.
- Implementer adds a validation library when `TextFormField` validator
  suffices → `code-minimalism.md` violation.
- Reviewer says "looks good, merging" without checking the diff →
  `code-review/SKILL.md` "Do Not Trust the Report" violation.
- Agent claims "done" without showing test output →
  `verification-before-completion` violation.
- Design doc has no `## Doğrulanmamış Varsayımlar` table, or has
  **Tehlikeli** rows without verification actions → `brainstorming` merge
  violation.
