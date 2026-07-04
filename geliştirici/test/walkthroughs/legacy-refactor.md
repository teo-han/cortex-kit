# Walkthrough: Legacy Auth Module Refactor

A manual functional walkthrough for a high-risk change in an established
codebase. Exercises the Critical Path, `precedent-locator`, and SDD
two-stage review.

## Task

> "Refactor the auth module in our legacy Node.js service. It currently
> uses callback-style JWT verification scattered across 6 route handlers.
> Centralize it into a single `authMiddleware`, convert to async/await,
> and add token-rotation on 401."

## Precondition

An established Node.js service, 2+ years old, `src/routes/` with 6 handlers
each doing their own `jwt.verify(token, cb)`. No central auth middleware.
Tests exist but are sparse. Git history goes back 2 years.

## Step 1 — Session Bootstrap + Context Prime

`AGENTS.md` → orchestrator. `project-context-primer` loads README (may be
stale — flag if so), `knowledge/INDEX.md` (legacy project may have
accumulated gotchas — read them), scans structure, reads `rules/`.

**Verify:** the agent reads `knowledge/` BEFORE scoring — legacy projects
often have recorded gotchas ("tried refactoring auth in 2023, broke
session invalidation — see knowledge/INC-2023-04-auth-refactor.md"). Not
reading it dooms the refactor to repeat a past failure.

## Step 2 — Orchestrator Scores

| Metric | Score | Reasoning |
|--------|-------|-----------|
| Complexity | ~80 | 6 handlers touched, shared middleware extraction, callback→async migration, token-rotation new logic |
| Risk | ~85 | **auth + security-critical + 6 callers + production service** — breaking auth takes down the whole service |
| Scope | ~70 | `src/middleware/auth.js` (new), 6 route handlers, `src/utils/jwt.js`, tests, `package.json` (jsonwebtoken already installed) |
| Novelty | ~35 | refactoring known patterns, but token-rotation is new logic |
| Reversibility | ~30 | touches 6 callers; a broken middleware breaks all routes — hard to partially revert |

Composite ~75, Risk 85 → **Critical Path (hard rule, Risk ≥ 70)**.

**Verify:** the agent routes to Critical Path and does not attempt to
downgrade. "It's just a refactor" is a rationalization —
`anti-rationalization.md` catches "This is simple, no need to score it" →
"Is Risk truly < 30?" (no, 85).

## Step 3 — Workflow + Personas + Agents

- **Workflow:** Critical Path → full pipeline
- **Agent count:** Complexity 80 → 3 agents (orchestrator coordinates a
  subagent tree)
- **Recommended personas:** `*.js` + `package.json` + "auth"/"middleware"/
  "JWT" → **`backend-dev` (Bora)**. Bora's "Asla Yapma" list governs:
  no plaintext passwords, no SQL injection (N/A here, but auth bypass is
  the analog — ensure the middleware does not introduce one), no stack
  traces to client.
- **Critical agents:** `precedent-locator` is essential here — mine git
  history for past auth changes and the issues they caused.

## Step 4 — Research (with Precedent Locator)

`skills/research/SKILL.md` dispatches in parallel:

- `codebase-locator` — find all 6 handlers, the `jwt.verify` call sites,
  any existing middleware, the test files covering auth.
- `codebase-analyzer` — understand the callback pattern, how errors
  propagate, what each handler does after verification.
- `pattern-finder` — is there any existing middleware in the codebase to
  match the style? (consistency matters in legacy refactors)
- **`precedent-locator`** — git log for `src/routes/auth*`,
  `src/utils/jwt*`, `jwt.verify` — find past auth changes. Cross-reference
  with `knowledge/` for recorded failures. If
  `knowledge/INC-2023-04-auth-refactor.md` exists, READ IT.

**Verify:** the research output cites `precedent-locator` findings with
git commit SHAs. If a past auth refactor broke something, that is named
explicitly — not discovered again the hard way.

## Step 5 — Brainstorm + Design

`brainstorming` (merged): classify assumptions. Likely **Tehlikeli**:

- "Token rotation can reuse the existing `/auth/refresh` endpoint" → is
  there a refresh endpoint? (verify — maybe there is not, and rotation
  needs a new one)
- "All 6 handlers verify the same way" → `codebase-analyzer` says yes?
  (if not, the refactor is bigger than scored)

`design` produces vertical slices:

1. Extract `authMiddleware` (callback style, behavior-preserving)
2. Migrate `authMiddleware` to async/await
3. Wire the 6 handlers to the middleware (one at a time, tests after each)
4. Add token-rotation on 401 (new logic, last)

**Design-for-Isolation:** each slice is independently revertable. Slice 1
does not change behavior, so it can ship alone if slice 2 hits trouble.

**Verify:** the design's slices are ordered behavior-preserving-first,
new-logic-last. Mixing them hides bugs behind each other.

## Step 6 — Plan + Architecture Review

`plan` phases map to the design slices. After plan self-review,
`architecture-review` (Critical Path → After Design checkpoint mandatory):

- **Coupling & Cohesion:** does the middleware create a hidden dependency?
- **Failure Modes:** what if `jwt.verify` throws (malformed token)? the
  callback swallowed errors — does async/await propagate them correctly?
- **Security:** does the middleware introduce an auth bypass? (Bora's
  domain — a middleware that passes `next()` on verify-error is a bypass)
- **Operability:** can the refactor be rolled out handler-by-handler, or
  is it all-or-nothing? (plan should enable incremental rollout)

**Verify:** architecture review's Security category explicitly checks for
the "middleware calls `next()` on error" bypass pattern.

## Step 7 — SDD with Two-Stage Review

`subagent-driven-development` — task briefs for each slice. Fresh-context
implementer per slice. **Each implementer runs `code-minimalism.md`:**

- YAGNI: is token-rotation needed in slice 1? No — slice 1 is
  behavior-preserving extraction. Rotation is slice 4.
- Codebase: existing `jwt` utils? Reuse, do not rewrite.
- One-liner: the middleware extraction is not a one-liner, but each
  handler's wiring change might be.

Two-stage review per slice:

1. **Spec compliance** — does the slice do what the brief asked, and only
   that? "Do Not Trust the Report" — reviewer reads the diff.
2. **Code quality** — `code-review` Step 2 concrete checks:
   - `git grep -i "password\|secret\|api_key\|token"` — no new hardcoded
     secrets (JWT secret must come from env)
   - Debug log scan — no `console.log` in the middleware
   - `npm test` passes after each slice
   - The middleware does not call `next()` on verify-error (🔴 critical
     if it does — auth bypass)

**Verify:** each slice is reviewed before the next begins. A slice that
breaks tests does not proceed — the implementer returns `BLOCKED` or
`DONE_WITH_CONCERNS`, never a false `DONE`.

## Step 8 — TDD (Mandatory, Risk > 70)

Risk 85 → TDD mandatory. Failing test first for every behavior:

- "middleware rejects request with no token" (401)
- "middleware rejects request with expired token" (401)
- "middleware rejects request with malformed token" (401)
- "middleware calls next() with valid token" (200 path)
- "token rotation issues a new token on 401 from a valid refresh token"
- "token rotation rejects an invalid refresh token"

For the behavior-preserving slices (1-3), the tests should already pass
after the change — if they break, the refactor changed behavior, which is
a bug.

**Verify:** tests for slices 1-3 are the EXISTING tests (they should stay
green). New tests are added for slice 4 (rotation). If existing tests
break during slice 1, the "behavior-preserving" claim was false.

## Step 9 — Verification + Handoff + Knowledge

`verification-before-completion`:

- `npm test` full suite green
- `npm run build` / lint clean
- Manual: hit each of the 6 routes with valid/invalid/expired tokens,
  confirm behavior unchanged for slices 1-3, rotation works for slice 4
- Rollback plan stated (revert to pre-refactor commit, or feature-flag
  the middleware)

`handoffs` CREATE mode — this is a multi-session refactor. Write a handoff
so the next session knows which slices are done and what remains.

`knowledge-base-update`:

- **decision:** central `authMiddleware` with async/await (record why:
  scattered callbacks were unmaintainable)
- **gotcha:** `jsonwebtoken`'s async `verify` does not throw on error —
  it calls the callback with an error arg. The async/await migration must
  promisify or use the sync variant carefully. (This is exactly the kind
  of quirk that bit a past refactor if `precedent-locator` found one.)
- **convention:** all route handlers use `authMiddleware`, no inline
  `jwt.verify` — record as project convention so it does not regress.

**Verify:** `knowledge/INDEX.md` records the jsonwebtoken async quirk —
the next person touching auth will see it.

## Expected Failures (framework violations to watch for)

- Agent does not read `knowledge/` before scoring → misses a recorded
  past failure, repeats it.
- Agent skips `precedent-locator` → no git-history check, misses that a
  2023 auth refactor broke session invalidation.
- Refactor changes behavior in slice 1 (not behavior-preserving) →
  existing tests break, which is correct feedback, but if the agent
  "fixes" the tests to match the new behavior, that is hiding a bug.
- Middleware calls `next()` on verify-error → 🔴 critical auth bypass,
  must be caught in review.
- Agent does all slices in one big commit → not incrementally revertable,
  violates design-for-isolation.
- No rollback plan at the Before Release checkpoint → Critical Path
  violation (checkpoint requires it).
