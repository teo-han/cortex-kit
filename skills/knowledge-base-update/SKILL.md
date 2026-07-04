---
name: knowledge-base-update
description: >
  When you learn something important mid-conversation -- an architectural
  decision, a convention, a bug root-cause, an API quirk -- use this skill
  to write an entry so context persists across sessions.
---

<!--
  TÜRKÇE AÇIKLAMA
  ───────────────
  Bu skill, konuşma sırasında öğrenilen önemli bilgilerin kaybolmaması için kullanılır.
  Mimari kararlar, proje kuralları, bug köken nedenleri, 3. parti servis tuzakları veya
  tekrar araştırılmasını istemediğin her şeyi yapılandırılmış biçimde knowledge/
  dizinine yazar. Böylece gelecekteki agent'lar aynı soruyu sıfırdan araştırmak zorunda kalmaz.

  NE ZAMAN: Önemli bir karar alındığında, sürpriz bir bug çözüldüğünde,
            bir API davranışı belgelendiğinde, yeni bir proje kuralı oluşturulduğunda.
  ÇIKTI:    knowledge/<slug>.md + INDEX.md satırı
-->

# Knowledge Base Update Skill

## When to Trigger

Activate this skill when any of the following occur:

- An architectural or tech-stack decision is made (and the *why* matters)
- A non-obvious bug is fixed (root cause + fix documented)
- A 3rd-party service/API has a quirk, limit, or gotcha discovered
- A project convention is established (naming, folder structure, patterns)
- A research question is answered after significant investigation
- A "we tried X and it failed because Y" moment happens

## Step-by-Step Process

### 1. Identify the Entry Type

Choose the category that best describes what was learned:

| Type | When to Use |
|------|------------|
| `decision` | Architecture, tech choices, trade-offs |
| `convention` | Naming rules, code patterns, folder structures |
| `bug` | Root cause + fix for a non-obvious problem |
| `gotcha` | 3rd-party quirk, env issue, edge case trap |
| `research` | Answer to a question requiring significant investigation |

### 2. Determine the File Path

Write to: `knowledge/<slug>.md`

- `slug` = kebab-case summary of the topic (e.g., `auth-token-refresh-strategy`)
- If an entry for this topic already exists, **update it** rather than creating a new file
- Group related topics under subfolders: `knowledge/auth/`, `knowledge/infra/`, etc.

### 3. Write the Entry

Use this exact template:

```markdown
---
type: <decision|convention|bug|gotcha|research>
topic: <Short human-readable title>
date: <YYYY-MM-DD>
tags: [<tag1>, <tag2>]
---

## Summary
<One or two sentences — what was learned, bottom line up front>

## Context
<Why this came up. What problem were we solving?>

## Decision / Finding
<The actual content. Be specific. Include code snippets if helpful.>

## Rationale
<Why this choice over alternatives. What alternatives were rejected and why.>

## Consequences
<What does this affect going forward? What to watch out for?>

## References
- <File path, PR link, conversation snippet, or external URL>
```

### 3b. Verify Before Persisting

Same discipline this repo already applies to subagent reports (see
`agents/code-reviewer.md`'s "Do Not Trust the Report"): don't persist your
own unverified conclusion as fact. Before writing the index row, re-confirm
the claim against its source:
- `decision`/`convention` — cite the file:line or the specific exchange
  where the decision was actually made; do not write from memory.
- `bug`/`gotcha` — re-read (or reproduce) the code that confirms the root
  cause. A plausible-sounding cause that was never actually confirmed is
  not yet a `bug` entry — file it as `research` (open question) until it
  is.

An entry that turns out wrong is worse than a missing one: every future
`project-context-primer` run treats `decision`/`gotcha` rows as established
fact and builds on them without re-checking. (A fresh-context subagent
dispatch — the heavier verification this repo uses for design/plan review —
isn't warranted here; a single atomic knowledge entry is small enough that
self-check is proportionate.)

### 4. Update the Index

After writing the entry, append a one-line summary to `knowledge/INDEX.md`:

```
| <date> | <type> | [<topic>](./<path>.md) | <one-line summary> | <verified-date> | <status> |
```

- `<verified-date>` — today's date (the entry was just written/re-checked).
- `<status>` — `active` (default), `stale`, or `archived` (see the table header
  in `INDEX.md`; reuses the `core/SCHEMA.md` artifact vocab).

If `INDEX.md` doesn't exist yet, create it with the header in
`knowledge/INDEX.md` (which includes Verified + Status columns).

### 4b. Refresh / mark stale on edit (F-19)

When you EDIT an existing entry (not just create new):

- **Refresh its Verified date** to today. A future reader should not be misled
  by a stale date on freshly-rechecked knowledge.
- **Mark `stale` if** the fact is **6 months+ old** OR tied to a framework /
  API / model version that has moved since it was written. `stale` =
  "re-verify before acting," not "wrong." Example: a `flutter_secure_storage`
  setup note tied to Flutter 3.x is `stale` if Flutter is now 4.x.
- **Mark `archived` if** a newer entry supersedes it — keep the old row for
  history but flip Status so it is not acted on as current.

This is the entire expiration mechanism: no separate scheduler, no cron — the
stale check happens whenever the entry is touched.

### 5. Confirm to User

After writing, report:
- What was saved and where
- The one-line summary that was added to the index

## Rules

- **Never summarize vaguely.** "We decided to use X" is useless without *why*.
- **Include the anti-pattern.** If something was tried and rejected, document it — that's often the most valuable knowledge.
- **Keep entries atomic.** One topic per file. Don't bundle unrelated decisions.
- **Date is mandatory.** Future agents need to know how fresh this knowledge is.
- **If in doubt, write it.** The cost of a redundant entry is low. The cost of a missing one is re-doing the work.
