# Thoughts — Persistent Memory Artifacts

The `thoughts/` directory stores persistent artifacts that survive across
sessions. Unlike `.cortex/` (which is git-ignored runtime state), `thoughts/`
is meant to be committed to version control so the team shares a common
memory.

## Directory Structure

```
thoughts/
├── shared/              # Team-wide artifacts (committed to VCS)
│   ├── questions/       # Research questions (from research skill, phase 1)
│   ├── research/        # Deep code analysis documents
│   ├── solutions/       # Solution comparison documents
│   ├── designs/         # Architecture design documents
│   ├── plans/           # Implementation plans
│   ├── reviews/         # Code review documents
│   ├── audits/          # Dependency audit reports (from dependency-audit skill)
│   ├── incidents/       # Incident records INC-<date> (from incident-response skill)
│   └── handoffs/        # Session handoff documents
└── templates/           # Artifact templates (one per type)
```

Cortex-Kit uses a single `shared/` namespace (no `me/` or `global/`
subdirs). Team-wide artifacts only — personal notes belong in your editor
or a separate scratch file, not in the committed artifact chain.

## Artifact Types

| Type | Source Skill | Description |
|---|---|---|
| question | research (discover) | Trace-quality research questions |
| research | research (full) | Comprehensive code analysis with file:line evidence |
| solution | explore/design | Candidate approach comparison with tradeoffs |
| design | design/brainstorming | Vertical-slice architecture with implementation-ready spec, including Doğrulanmamış Varsayımlar table |
| plan | plan | Phased implementation plan with success criteria |
| review | code-review | Structured review with severity classification |
| handoff | handoffs (create) | Session context preservation document |

## Naming Convention

```
YYYY-MM-DD_HH-MM-SS_topic.md
```

Example: `2026-06-25_14-30-00_auth-redesign.md`

## Artifact Chain

Artifacts form a chain:

```
questions → research → solutions → designs → plans → reviews → handoffs
                                            │
                                            ├─ audits (parallel, from dependency-audit)
                                            └─ incidents (parallel, from incident-response)
```

Each artifact's frontmatter includes an `upstream` field pointing to the
artifact that produced it, enabling traceability from initial question to
final handoff. The `thoughts-locator` and `thoughts-analyzer` agents
traverse this chain to surface prior decisions that new work must respect
or supersede.

## Using Templates

When creating an artifact, copy the corresponding template from
`thoughts/templates/` and fill it in. Templates ensure consistent structure
and metadata. The `design-doc.md` template includes the
`## Doğrulanmamış Varsayımlar` section introduced by the merged
`brainstorming` skill — fill it with classified assumptions
(Doğrulanmış / Makul / Tehlikeli) from the design phase.

## Relationship to `knowledge/`

`thoughts/` and `knowledge/` are dual memory systems at different
granularity:

- **`thoughts/`** — phase-based artifacts (one design doc, one plan, one
  review per task). Coarse-grained, traces a single piece of work
  end-to-end.
- **`knowledge/`** — atomic facts (one decision, one convention, one
  gotcha per entry, indexed in `knowledge/INDEX.md`). Fine-grained,
  cross-cuts tasks.

A design doc in `thoughts/shared/designs/` may reference a decision
recorded in `knowledge/` ("see knowledge/INDEX.md row 14: auth token
rotation strategy"). The two systems complement, not duplicate.

## Scaffolding

Run `scripts/scaffold-thoughts.sh` to create the directory structure in a
new project:

```bash
bash scripts/scaffold-thoughts.sh --project-dir .
```
