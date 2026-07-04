# Acme Store — Architecture

> Example root architecture file for an Express + React Turborepo monorepo.
> Use as a shape reference, not a literal copy.

## Overview

Acme Store is an e-commerce platform: an Express REST API, a React SPA client,
and shared packages for types and UI. Turborepo orchestrates builds and tests
across the `apps/` and `packages/` workspaces.

## Architecture

```
apps/api (Express)  ──uses──>  packages/types
apps/web (React)    ──uses──>  packages/types, packages/ui
apps/api            ──serves──> apps/web (static build in prod)
```

The API is the source of truth for domain state; the web client is a thin view
layer that reads via REST and writes through form actions.

## Commands

| Task | Command | Notes |
|---|---|---|
| Install | `pnpm install` | workspace root |
| Dev (all) | `pnpm dev` | turbo runs api + web concurrently |
| Dev (api) | `pnpm --filter @acme/api dev` | |
| Test | `pnpm test` | turbo runs per-workspace vitest |
| Build | `pnpm build` | turbo; web output to `apps/web/dist` |
| Typecheck | `pnpm typecheck` | tsc -b across workspaces |

## Business Context

- **Domain:** online retail (catalog, cart, orders, payments)
- **Primary users:** shoppers (web) and ops staff (admin API)
- **Integrations:** Stripe (payments), Resend (transactional email)

## Cross-Cutting Conventions

<important if adding a new API route>
Add the route in `apps/api/src/routes/`, register it in
`apps/api/src/routes/index.ts`, and add a Zod request schema in
`apps/api/src/schemas/`. Routes must return a typed `ApiResult<T>`.
</important if>

<important if adding or changing a test>
Tests live next to source as `*.test.ts` and run on vitest. Reuse fixtures from
`apps/api/src/test/fixtures/`. Do not hit real Stripe/Resend — use the mock
clients in `apps/api/src/test/mocks/`.
</important if>

<important if changing client-side state management>
All server state flows through TanStack Query under `apps/web/src/api/`. Local
UI state only; no global client stores. Add new query keys to
`apps/web/src/api/keys.ts`.
</important if>
