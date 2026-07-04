# Persona Routing — Stack Sinyali → Persona Eşlemesi

## Amaç

`guidance/orchestrator.md` Step 3'te (Agent Count) "kaç agent" sorusunu
cevaplıyor ama "hangi domain uzmanlığı" sorusunu cevaplamıyor. Bu dosya
o boşluğu dolduruyor: dosya uzantısı / framework imzası / kullanıcı isteği
anahtar kelimesinden hangi persona'nın (`personas/`) devreye gireceğini
belirler.

Persona, Cortex'in izole `agents/` subagent'ları ile birlikte çalışır ama
onlardan farklı bir şey yapar:

- **`agents/` (locator, analyzer, pattern-finder, vb.):** "şu an nasıl
  çalışıyor" sorusunu cevaplar — codebase'in mevcut durumunu çıkarır.
- **`personas/` (designer, frontend-dev, flutter-dev, vb.):** "nasıl
  yapılmalı" sorusunu cevaplar — domain uzmanlığıyla çözüm önerir.

İkisi dışlayıcı değil, tamamlayıcı. Bir backend görevinde önce
`codebase-analyzer` mevcut durumu çıkarır, sonra `backend-dev` persona'sı
o duruma uygun çözüm önerir.

## Sinyal Tablosu

| Sinyal | Persona | Dosya | Never route for (F-29) |
|---|---|---|---|
| `.css`, `.tsx`, `.jsx`, "tasarım", "renk", "animasyon", "responsive", "UI/UX" | Designer (Aria) | `personas/designer.md` | DB schema, migrations, infra, build scripts |
| `package.json` + React/Vue, "component", "performans", Core Web Vitals, "hook", "state" | Frontend (Felix) | `personas/frontend-dev.md` | DB schema, migrations, infra, ML model code |
| `*.sql`, `requirements.txt` (Django/FastAPI), `*.go`, `*.rs`, "API", "endpoint", "migration", "auth", "cache" | Backend (Bora) | `personas/backend-dev.md` | Flutter/RN widget tree, design-system tokens |
| `Dockerfile`, `*.yml` (CI), `*.yaml` (k8s), "deploy", "pipeline", "monitoring", "observability", "alert" | DevOps (Deva) | `personas/devops.md` | Domain UI, feature logic, data-model decisions |
| `pubspec.yaml`, `*.dart`, "widget", "Riverpod", "Bloc", "Material", "Flutter", "BuildContext" | Flutter (Deniz) | `personas/flutter-dev.md` | Backend API code, infra, DB migrations |
| `package.json` + `react-native`, `*.ios.js`, `*.android.js`, "Expo", "Metro", "native module", "bridge" | React Native (Maya) | `personas/react-native-dev.md` | Backend API code, infra, DB migrations |
| `*.ipynb`, `requirements.txt` (pandas/numpy/sklearn/torch/tensorflow), "model", "feature engineering", "training", "MLflow", "DVC", "dataset" | Data Scientist (Selin) | `personas/data-scientist.md` | UI component code, infra, build/CI wiring |

**Known overlap:** Backend and Data Scientist both key partly on
`requirements.txt` content. An ML-model-serving API (FastAPI serving a
scikit-learn/torch model) has a `requirements.txt` matching both rows at
once — this is expected, not a bug: rule 1 dispatches both personas in
parallel, and their actual expertise is complementary (Backend: API/DB/auth
layer; Data Scientist: model/training/reproducibility layer), not redundant.

The **Never route for** column (F-29) is binary and decidable — not a star
rating (stars are subjective and unmaintainable). It prevents the orchestrator
from dispatching, say, the Flutter persona to a backend auth migration.

## Eşleştirme Kuralları

1. **Birden fazla sinyal → paralel persona.** Bir görev birden fazla sinyal
   taşıyorsa (örn. hem Flutter hem backend API'si ekleniyor), **birden fazla
   persona paralel** devreye girer — Cortex'in `agent-selection.md`'sindeki
   Complexity 30-59 "2 agent paralel" kuralına benzer şekilde. Orchestrator
   Step 3'teki agent count, persona sayısını da yansıtır.

2. **Sinyal eşleşmezse → persona devreye girmez.** Hiçbir sinyal
   eşleşmezse, sadece Cortex'in genel `agents/codebase-analyzer.md`'si ile
   devam edilir. Persona zorunlu değil — domain uzmanlığı gerektirmeyen
   görevlerde (örn. generic refactoring, build config) persona yükü
   bindirilmez.

3. **Persona her zaman locator/analyzer'den SONRA.** Persona, `agents/codebase-locator.md`
   ve `agents/codebase-analyzer.md`'den **sonra** çalışır — önce "ne var,
   nasıl çalışıyor" öğrenilir, sonra persona "nasıl yapılmalı" der. Sıra
   tersine çevrilmez. Mevcut kodu izlemeden persona önerisi sunmak,
   codebase'e aykırı çözümler üretir.

4. **Persona kararı orchestrator'a rapor edilir.** `guidance/orchestrator.md`
   Step 4'e (Recommend Skills) eklenen bir alt-adım olarak:
   ```
   Recommended Persona: flutter-dev → pubspec.yaml + *.dart dosyaları tespit edildi
   ```
   Birden fazla persona varsa hepsi listelenir:
   ```
   Recommended Personas: backend-dev, flutter-dev → auth API'si (FastAPI) + Flutter login ekranı
   ```

5. **Persona + rule beraber çalışır.** Persona "nasıl yapılır" derken
   `rules/code-minimalism.md` "yapılmalı mı, kaç satırla" der — ikisi
   çelişmez. Persona bir paket önerse bile, code-minimalism merdiveni
   önce native/stdlib/yüklü bağımlılık basamaklarını zorlar.

6. **Persona + risk skoru.** Orchestrator Step 1'deki Risk skoru,
   persona'nın "Asla Yapma" listesinin sertliğini belirler. Risk >= 70
   (Critical Path, hard rule — bkz. `guidance/workflow-router.md`) →
   persona'nın güvenlik/hata yönetimi kuralları tartışılmaz. Fast Path
   (`guidance/workflow-router.md`'nin Pipeline Table'ındaki tanımı: Composite
   < 25 AND Risk < 30 — Risk tek başına yeterli değil) → persona'nın
   verimlilik önerileri öncelikli.

## Orchestrator Entegrasyonu

`guidance/orchestrator.md` Step 4 (Recommend Skills) içine eklenen alt-adım:

```
Step 4 — Recommend Skills (and Personas)

Read `skill-recommendations.md`. Recommend skills based on conditions.
Then read `guidance/persona-routing.md` and identify matching personas
from the task's stack signals (file extensions, framework signatures,
keyword cues). Report:

  Recommended Skills:
  - [skill]      → [why recommended]
  - [skill]      → [why recommended]

  Recommended Personas:
  - [persona]    → [signal that matched]
```

Persona önerisi skill önerisi gibi **zorunlu değil** — bağlama göre
kabul/ret edilebilir, ama ret gerekçe ister (anti-rationalization).
