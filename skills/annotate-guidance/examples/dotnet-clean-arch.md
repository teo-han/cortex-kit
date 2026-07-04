# Acme Orders — Architecture

> Example root architecture file for an ASP.NET Core Clean Architecture project.
> Use as a shape reference, not a literal copy.

## Overview

Acme Orders is an order management service built with ASP.NET Core using Clean
Architecture: Domain, Application, Infrastructure, and Web (API) layers in one
solution. Dependencies point inward toward Domain.

## Architecture

```
Web (API) ──> Application ──> Domain
   │              │
   └──> Infrastructure ──> Application (implementations)
```

Domain has no dependencies. Application defines interfaces; Infrastructure
implements them (EF Core, email, external APIs). Web is the delivery layer.

## Commands

| Task | Command | Notes |
|---|---|---|
| Restore | `dotnet restore` | |
| Build | `dotnet build` | whole solution |
| Run API | `dotnet run --project src/Acme.Orders.Web` | |
| Test | `dotnet test` | xUnit across all test projects |
| Watch | `dotnet watch run --project src/Acme.Orders.Web` | hot reload |

## Business Context

- **Domain:** order lifecycle (create, fulfill, ship, invoice)
- **Primary users:** internal ops via API; partner integrations via webhook
- **Integrations:** SQL Server (EF Core), SendGrid (email), Acme Inventory (HTTP)

## Cross-Cutting Conventions

<important if adding a new API endpoint>
Add a controller in `src/Acme.Orders.Web/Controllers/`, a mediator request
(CQRS) in `src/Acme.Orders.Application/`, and a domain entity/value object in
`src/Acme.Orders.Domain/`. Endpoints return `Results.Ok(...)` with typed
records.
</important if>

<important if adding or changing an EF Core migration>
Run `dotnet ef migrations add <Name> --project src/Acme.Orders.Infrastructure
--startup-project src/Acme.Orders.Web`. Migrations must be reversible. Backfill
via the migration's `Up` method, never via manual SQL.
</important if>

<important if adding or changing a test>
Domain tests live in `tests/Acme.Orders.Domain.Tests`; Application tests use
in-memory fakes (no real DB); Infrastructure tests use the EF Core in-memory
provider. Name tests `Given_When_Then`.
</important if>
