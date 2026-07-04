---
type: design
date: YYYY-MM-DD
status: draft
upstream: thoughts/shared/research/[slug].md
---

# Design: [Feature Name]

> Source: dispatched from the `design` skill.
> Path: `thoughts/shared/designs/[slug].md`. Fill every section; blanks are
> design failures. Delete this blockquote before saving.

## Overview

[2-4 sentences: what is being built, why, and the one-sentence architecture.
Reference the upstream research artifact's headline conclusion.]

## Architecture Decisions

[Each decision: context, options considered, choice, rationale, consequence.
Number decisions so slices and the plan can reference them (AD-1, AD-2...).]

- **AD-1** — [Decision] — [Rationale] — [Consequence]
- **AD-2** — [Decision] — [Rationale] — [Consequence]

## Vertical Slices

### Slice 1: [name]

**Types**: [interfaces, DTOs, errors — concrete signatures, not prose]

**Implementation**: [the code that fulfills the slice — implementation-ready,
no TODO/placeholder bodies]

**Wiring**: [how this slice connects: export site, importers, config, test
file, and the previous slice it depends on]

### Slice 2: [name]

**Types**: ...

**Implementation**: ...

**Wiring**: ...

## File Map

| Path | Action | Purpose | Slice |
|---|---|---|---|
| `src/x.ts` | edit | [what changes] | Slice N |
| `src/y.ts` | create | [new module] | Slice N |

## Risk Mitigation

[For each risk carried from research or introduced by a decision: mitigation,
owner, and the verification that proves the mitigation works. Reference the
relevant AD and slice.]

## Doğrulanmamış Varsayımlar

[Vibe brainstorming skill'inden taşınan tablo. Her varsayım sınıflandır.
**Tehlikeli** sınıflı varsayımlar doğrulanmadan tasarımda kullanılamaz —
doğrulama adımı plana eklenmeli veya tasarım beklemeli.]

| Varsayım | Sınıf (Doğrulanmış/Makul/Tehlikeli) | Nasıl doğrulanacak |
|----------|--------------------------------------|---------------------|
| <varsayım> | <sınıf> | <doğrulama yöntemi> |

## Open Questions

- [Only questions that survive design — everything else was resolved at the
  After Design checkpoint. An empty list is expected and fine.]
