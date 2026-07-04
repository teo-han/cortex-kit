---
feature: Magic Link Authentication
module: apps/api/src/auth
portal: web
slug: magic-link-auth
status: drafted  # discovered | drafted | ready | maintained
generated: 2026-06-25
git_commit: a1b2c3d
tc_count: 4
---

# _meta — Magic Link Authentication

> Template for a per-feature `_meta.md`. Written in Phase 1 of the
> `test-case-management` skill; it is the contract Phase 2 reads. Append to
> Checkpoint History on every change — do not rewrite prior entries.

## Routes

- `POST /auth/magic-link/request` — request a one-time login link
  (`apps/api/src/auth/routes.ts:24`)
- `GET /auth/magic-link/verify` — verify the token and establish a session
  (`apps/api/src/auth/routes.ts:58`)

## Endpoints

- `POST /auth/magic-link/request` — input: `{ email }`; output:
  `{ requestedAt }`; side effect: enqueues a magic-link email.
- `GET /auth/magic-link/verify` — input: `?token=<...>`; output: sets a session
  cookie and redirects to `/`; side effect: marks the token consumed.

## Scope Decisions

- **In scope:** request flow, verify flow, session persistence, expired/used
  token edge cases.
- **Out of scope:** OAuth providers (covered separately), password reset
  (separate feature).
- **Decision:** cross-device usage (request on desktop, click link on mobile)
  IS in scope per user confirmation at the Phase 1 checkpoint.

## Domain Context

- Tokens are single-use, expire after 15 minutes, and are stored hashed in the
  `magic_link_tokens` table.
- Session uses a signed cookie; there is no server-side session store.

## Test Data Requirements

- A test user with a known email that receives mail (use the test mailbox).
- A clock-advance capability for expiry tests, or a seeded already-expired
  token.

## Checkpoint History

- 2026-06-25 — Phase 1 outline confirmed; cross-device scope added per user.
- 2026-06-25 — Phase 2 TCs drafted (4 cases); `tc_count` set to 4.
