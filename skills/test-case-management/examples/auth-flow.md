---
id: TC-001
title: User authenticates via magic link and session persists
feature: magic-link-auth
priority: P0
type: smoke
status: ready
tags: [auth, magic-link, session]
generated_at_commit: a1b2c3d
---

# TC-001 — User authenticates via magic link and session persists

> Example test case for magic-link authentication. Illustrates the
> `test-case.md` template applied to a real flow, including the edge cases that
> make manual testing valuable.

## Objective

Verify that a user can request a magic-link login email, authenticate by
clicking the one-time link, and that the session persists across a page reload.

## Preconditions

- A test account exists with email `tester@acme.test` (mailbox monitored).
- The user is logged out; no session cookie is present.
- Browser: desktop Chromium.

## Steps

| # | Action | Expected Result |
|---|---|---|
| 1 | Navigate to `/login`. | Login page renders with the magic-link request form. |
| 2 | Enter `tester@acme.test` and submit the form. | Page shows "check your email"; `POST /auth/magic-link/request` returns 200 with `{ requestedAt }`. |
| 3 | Open the test mailbox and locate the magic-link email. | Email arrives within 30s; contains a link to `/auth/magic-link/verify?token=...`. |
| 4 | Click the link in the email. | Browser follows the redirect; `GET /auth/magic-link/verify` sets a session cookie and redirects to `/`. |
| 5 | Reload `/`. | Page loads authenticated (user's name shown); session cookie persists. |

## Postconditions

- A session cookie is set and valid.
- The magic-link token is marked consumed in `magic_link_tokens` (cannot be
  reused).
- An audit log entry records the successful authentication.

## Edge Cases

- **Expired link:** request a link, wait > 15 min, click. Verify the flow
  rejects with an "expired" message and no session is created.
- **Already-used link:** click the same link twice. The second click is
  rejected; no second session is created.
- **Non-existent email:** submit an email with no account. Verify no email is
  sent and the response does not leak account existence (same success message
  as a valid email).
- **Cross-device usage:** request the link on desktop, open the link on a
  mobile browser. Verify authentication succeeds on the mobile device and the
  desktop remains logged out (the session is per-device).

## Notes

- Test data: `tester@acme.test` with mailbox `acme-tester` in the mail testing
  tool.
- Token expiry window is 15 minutes per the auth module config.
- See `_meta.md` for the scope decision that includes cross-device coverage.
