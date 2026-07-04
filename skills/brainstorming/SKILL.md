---
name: brainstorming
description: >
  When a new feature or subsystem needs a design before code is written, use
  this skill to produce a written design doc combining tradeoff analysis
  with Socratic assumption-challenging.
---

# brainstorming

A lightweight design and ideation skill. No visual companion — the output is a
written design document that downstream skills (`plan`, `execute`) consume. The
goal is to make the expensive design decisions here, in prose, where they are
cheap to change, rather than in code where they are not.

Bu skill bir cevap üretmez — doğru soruları sormak için bir çerçeve sunar.
Bir fikrin %80'i ilk ifade edilişinde eksiktir. Bu eksikliği kodu yazarken
değil, düşünürken bulmak gerekir.

> "If I had an hour to solve a problem, I'd spend 55 minutes thinking about
> the problem and 5 minutes thinking about solutions." — Einstein

## When to Use

- A new feature or subsystem needs a design before code is written.
- The user asks to "design", "figure out how", or "explore options for"
  something.
- The work is non-trivial enough that jumping straight to a plan risks rework.

Do not use this skill for pure codebase understanding (use `research`), for
work whose design is already approved (use `plan`), or when the request only
needs the vertical-slice implementation-ready document itself with no open
assumptions to challenge (use `design` directly -- but only outside Critical
Path; Critical Path requires this skill to run before `design`, see
`design/SKILL.md`'s gate).

**Pre-conditions (shared): see `guidance/workflow-prerequisites.md`.** In
short: primer loaded context, orchestrator routed you here, and an upstream
research artifact OR a raw idea is present (Phase 1 discover handles a
missing-codebase case).

## Design-for-Isolation Principles

Every design this skill produces should optimize for the ability to be built,
tested, and reverted in isolation:

1. **Single responsibility** — one design addresses one cohesive concern.
   Bundling unrelated features into one design makes it unreviewable and
   un-revertable.
2. **Boundary clarity** — name the inputs, outputs, and interfaces the new code
   will touch. If you cannot draw the boundary, the design is not finished.
3. **No hidden coupling** — if the design depends on another change, state that
   dependency explicitly in the Dependencies section. Hidden coupling is what
   makes designs fail in integration.
4. **Revertability** — a design that cannot be rolled back independently is too
   entangled; split it into smaller designs until each can stand alone.
5. **Testability first** — describe how the result will be verified *before*
   describing how it is built. A design with no test strategy is a design that
   cannot be checked.

## Steps

### Step 1 — Explore Project Context

Dispatch the `codebase-locator` subagent to map the relevant area of the
codebase:

- Identify the modules, packages, or files the feature will touch.
- Surface existing patterns, conventions, and adjacent features that constrain
  the design.
- Collect `file:line` references for every claim the locator makes.

While the locator runs, read the README and any existing design docs under
`thoughts/shared/designs/` to understand prior decisions that this design must
respect or supersede.

Summarize the context in 5–10 bullet points before proceeding. Do not move to
Step 2 without a grounded picture of where the work lands. A design built on an
unmapped codebase is a design built on guesses.

### Step 2 — Ask Clarifying Questions and Challenge Assumptions

Ask the developer clarifying questions **one at a time**. Each question should
resolve a single ambiguity that materially changes the design.

- Prefer specific, grounded questions ("Should the cache be per-request or
  shared across requests?") over open-ended ones ("What do you want?").
- After each answer, record the decision and the one-line rationale.
- Stop when the remaining unknowns are low-risk and can be safely decided
  during planning.

Never batch a long questionnaire. One question at a time keeps the developer's
cognitive load low and lets each earlier answer shape the next question — the
second question often depends on the first answer.

Her fikrin altında açıklanmamış varsayımlar yatar. Bunları yüzeye çıkar ve
sınıflandır — her varsayım, sonraki adımların riskini belirler:

```
"Kullanıcılar bu özelliği kullanmak isteyecek"
→ Bunu nasıl biliyoruz? Test ettik mi?

"Bu backend değişikliği basit olacak"
→ Bunu kim söyledi? Mevcut kodu bilen biri mi değerlendirdi?

"Önce X, sonra Y"
→ Neden bu sıra? Y olmadan X işe yarar mı?
```

Her varsayımı şu tabloya kaydet (design spec'e taşınacak):

| Varsayım | Sınıf | Nasıl doğrulanacak |
|----------|-------|---------------------|
| `<varsayım>` | **Doğrulanmış** / **Makul** / **Tehlikeli** | `<doğrulama yöntemi>` |

Sınıf anlamları:
- **Doğrulanmış:** Kanıtı var, güvenle devam.
- **Makul:** Mantıklı ama test edilmemiş — riski not et, planlama aşamasında
  doğrulama adımı ekle.
- **Tehlikeli:** Kanıtsız, yüksek etkili — **önce doğrula**, sonra devam.
  Tehlikeli varsayım üzerinde tasarım kurulmaz.

Ayrıca şu soruları netleştir (gerekirse ayrı clarifying questions ile):

- **Problem netliği:** Bu özelliği neden yapıyoruz? Hangi acıyı çözüyor? Bu
  olmadan ne oluyor? Kim için yapıyoruz?
- **Kapsam sınırları:** Kesinlikle kapsam içinde olanlar? Dışında olanlar?
  "Sonra ekleriz" dediklerimiz (şimdi tanımla, sonra tartışma)?
- **Kısıtlar:** Zaman kısıtı? Teknik kısıt (mevcut stack, bütçe, ekip)? Yasal
  veya düzenleyici kısıt?
- **Başarı kriterleri:** Başarıyı nasıl anlarız? Hangi metrik "bitti" dedirtir?

### Step 3 — Propose 2–3 Approaches with Tradeoffs

Present 2–3 candidate approaches. For each, write:

- **Name** — a short, memorable label.
- **Summary** — 2–4 sentences on how it works.
- **Pros** — what it makes easy.
- **Cons** — what it makes hard, the risks, and the costs.
- **Isolation** — how well it satisfies the design-for-isolation principles
  above (call out any principle it violates).
- **Risk** — düşük / orta / yüksek.
- **Çaba** — tahmini (gün/hafta).

Karşılaştırma tablosu:

| Yaklaşım | Artılar | Eksiler | Risk | Çaba |
|----------|---------|---------|------|------|
| Seçenek A | ... | ... | Düşük | 2 gün |
| Seçenek B | ... | ... | Orta | 1 hafta |
| Seçenek C | ... | ... | Yüksek | 3 hafta |

**"Hiç yapmama" seçeneğini her zaman tabloya ekle.** Bu seçeneğin maliyeti
nedir? (`rules/code-minimalism.md` merdiveni 1. basamak: YAGNI — gerçekten
var olmalı mı?)

Avoid presenting a single option unless the constraints leave no real choice,
and even then, name the constraint that eliminates the alternatives. Recommend
one approach and explain why, but defer the final pick to the developer — they
hold context you do not.

### Step 4 — Write the Design Spec

Once an approach is chosen, write the design document to
`thoughts/shared/designs/<topic>.md` using this structure:

````
# Design: <topic>

## Context
<5–10 bullets from Step 1, each with file:line anchors>

## Decisions
<each decision from Step 2, with the one-line rationale>

## Doğrulanmamış Varsayımlar
| Varsayım | Sınıf (Doğrulanmış/Makul/Tehlikeli) | Nasıl doğrulanacak |
|----------|--------------------------------------|---------------------|
| <varsayım> | <sınıf> | <doğrulama yöntemi> |

## Chosen Approach
<from Step 3 — the chosen approach, plus one sentence each on why the
alternatives were rejected>

## Interface
<inputs, outputs, public surface, and the file:line anchors where the new
code will attach to existing code>

## Test Strategy
<how this will be verified — written before any implementation detail>

## Dependencies
<explicit list of other changes, migrations, or designs this one requires>
````

After writing, self-review by dispatching a subagent with
`design-review-prompt.md` (located in this skill's directory). The reviewer
checks completeness, internal consistency, clarity, scope, and YAGNI
violations — including whether **Tehlikeli** sınıflı varsayımlar doğrulanmadan
tasarımda kullanılmış.

Address every issue the reviewer marks **[BLOCKING]** before proceeding.
Non-blocking issues marked **[NOTE]** may be recorded and deferred to the plan
phase.

### Step 5 — Transition to Plan

**HARD GATE**: No implementation may begin before the design is approved.

Before transitioning to the `plan` skill, all three of these must hold:

1. The design document exists at `thoughts/shared/designs/<topic>.md`.
2. The self-review has no outstanding **[BLOCKING]** issues.
3. The developer has explicitly approved the design — "approved", "looks good",
   "proceed to plan", or an equivalent affirmative.

When all three hold, recommend the `plan` skill to take the approved design into
a concrete implementation plan. If any condition fails, return to the relevant
step. Do not slip into planning or execution under any circumstance — a design
that skips the gate is the most common source of wasted implementation work.

## Checkpoint

After the design is written and the self-review is complete, pause for a
developer checkpoint:

> Design written to `thoughts/shared/designs/<topic>.md`. Self-review complete
> with <N> blocking issues resolved. Ready to plan once you approve.

Do not proceed past this checkpoint without explicit developer confirmation.
The checkpoint is the last opportunity to redirect cheaply — respecting it is
what keeps the framework from generating code against a design nobody signed
off on.

## Kurallar

- **Çözüme atlamak yasak.** Design doc tamamlanmadan `plan` başlamaz.
- **"Bence şöyle yapalım" demek yasak.** Bu skill soru sorar, cevap vermez —
  yaklaşımları sunar, nihai seçimi geliştiriciye bırakır.
- **Her varsayımı kayıt altına al.** Doğrulanmamış varsayım = gizli risk.
  **Tehlikeli** varsayım doğrulanmadan tasarım kurulmaz.
- **Design doc kısa olmalı.** 1-2 sayfa yeterli. Daha uzunsa kapsam çok büyük
  veya birden fazla design'a bölünmeli (Design-for-Isolation prensibi 1).
- **"Hiç yapmama" seçeneğini ciddiye al.** `rules/code-minimalism.md` YAGNI —
  tasarım aşamasında gereklilik sorgulanır, kod aşamasına bırakılmaz.
