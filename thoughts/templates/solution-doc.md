---
type: solution
date: YYYY-MM-DD
status: draft
upstream: "thoughts/shared/research/YYYY-MM-DD_topic.md"
---

# Solution: <title>

> Source: dispatched from the `brainstorming` (Step 3) or `design` skill when
> ≥2 candidate approaches need a structured comparison before a design is
> chosen. Path: `thoughts/shared/solutions/<topic>.md`. Fill every section;
> blanks are comparison failures. Delete this blockquote before saving.

## Options

### Option A — <name>
<one paragraph: how it works>

### Option B — <name>
<one paragraph: how it works>

### Option C — <name> (optional)
<one paragraph: how it works>

### "Do nothing" baseline (always include)
<the cost of NOT building this — YAGNI check per rules/code-minimalism.md>

## Criteria

<what we optimize for, ordered by weight. Examples: performance, simplicity,
reversibility, blast radius, time-to-ship. Name the 3-5 that matter for THIS
decision.">

1. <criterion> — <why it matters here>
2. <criterion> — <why>
3. <criterion> — <why>

## Comparison Matrix

| Option | <crit1> | <crit2> | <crit3> | Risk | Effort |
|--------|---------|---------|---------|------|--------|
| A      | ...     | ...     | ...     | ...  | ...    |
| B      | ...     | ...     | ...     | ...  | ...    |
| C      | ...     | ...     | ...     | ...  | ...    |
| Do nothing | ... | ...     | ...     | ...  | 0      |

## Recommendation

<chosen option + one-line why each other was rejected. Map back to the
criteria — not "I like A" but "A wins on criteria 1 and 3, which carry the
weight here; B is stronger on 2 but 2 is the lowest-weight criterion for a
reversible change.">

## Doğrulanmamış Varsayımlar

<the assumption table from brainstorming Step 2 that this solution rests on.
**Tehlikeli** sınıflı assumptions must be resolved before this solution is
acted on — a verification step goes into the downstream plan, or the solution
waits.>

| Varsayım | Sınıf (Doğrulanmış/Makul/Tehlikeli) | Nasıl doğrulanacak |
|----------|--------------------------------------|---------------------|
| <varsayım> | <sınıf> | <doğrulama yöntemi> |

## Downstream

→ `design` skill takes this solution into a vertical-slice design
  (`thoughts/shared/designs/<topic>.md`).
→ If the solution is rejected outright, record WHY in `knowledge/`
  (type=failed-approach) so the next session does not re-research it.