# Geliştirici Guide — Cortex-Kit

Bu dizin, cortex-kit **kullanıcıları** için değil, cortex-kit **geliştiricileri**
(maintainer'ları) içindir. Kullanıcı bir projeyi cortex-kit ile yönetirken bu
dizindeki hiçbir şeye ihtiyaç duymaz — framework'ün kullanıcı-facing parçaları
repo root'undadır (`skills/`, `guidance/`, `personas/`, `rules/`, vb.).

## Neden Ayrı Bir Dizin?

cortex-kit iki kitleye hitap eder:

- **Kullanıcılar** — framework'ü projelerinde kullananlar. Onlar için
  `skills/`, `guidance/`, `personas/`, `rules/`, `agents/`, `adapters/`,
  `hooks/`, `core/`, `docs/`, `thoughts/templates/`, `knowledge/INDEX.md`,
  `AGENTS.md`, `CLAUDE.md`, `README.md`, `bin/`, `package.json`,
  `opencode.json`, `scripts/install.sh`, `scripts/scaffold-thoughts.sh`
  önemlidir.
- **Geliştiriciler** — cortex-kit'i geliştiren, test eden, release edenler.
  Onlar için bu dizin altındaki test suite'i, walkthrough'lar ve (aşağıda
  listelenen) `.github/` dosyaları önemlidir.

Bu ayrım, kullanıcıların repo'yu kurcalarken dev-only dosyalarla
karışmamasını sağlar.

## Dizin Yapısı

```
geliştirici/
├── README.md              # bu dosya
├── scripts/               # validation + test script'leri
│   ├── validate.sh        # ana runner (16 check)
│   ├── test-adapters.sh   # 4 adapter × 12 core action coverage
│   ├── test-references.sh # kırık dosya-referans tarama
│   └── test-hooks.sh      # hook + script syntax smoke test
└── test/
    ├── README.md          # test suite dokümantasyonu
    └── walkthroughs/      # manuel fonksiyonel walkthrough'lar
        ├── flutter-login.md
        ├── python-ml-model.md
        └── legacy-refactor.md
```

## Test Çalıştırma

```bash
# Tam validation suite (16 check + 3 sub-suite)
bash geliştirici/scripts/validate.sh

# Sadece failure'ları göster
bash geliştirici/scripts/validate.sh --quiet

# Sub-suite'ler tek tek
bash geliştirici/scripts/test-adapters.sh
bash geliştirici/scripts/test-references.sh
bash geliştirici/scripts/test-hooks.sh
```

Tüm script'ler `SCRIPT_DIR`'den repo root'u resolve eder (`../..`), yani
herhangi bir CWD'den çalışır. Exit 0 = pass, 1 = fail.

Walkthrough'lar otomatize değildir — bir insan veya AI agent
`geliştirici/test/walkthroughs/<senaryo>.md`'yi okuyup adımları simulate
eder. Detay için `geliştirici/test/README.md`.

## npm Script Kısayolları

`package.json`'da tanımlı (repo root'undan çalışır):

```bash
npm run validate
npm run test:adapters
npm run test:references
npm run test:hooks
npm run scaffold     # kullanıcı-facing: thoughts/ iskeleti
```

## `.github/` (Bu Dizinde Değil — GitHub Konum Zorunlu)

Aşağıdaki dosyalar da geliştirici/maintainer-facing'tir ANCAK `.github/`
dizininde kalırlar — GitHub Actions workflow'ları ve issue/PR template'leri
`.github/` altında sabit konum arar, taşınırsa feature kırılır:

- `.github/workflows/validate.yml` — push/PR'da 4 test script'ini
  `geliştirici/scripts/`'ten çağırır.
- `.github/ISSUE_TEMPLATE/{bug-report,feature-request,new-skill}.md` —
  repo'ya issue açanlar (kullanıcı + geliştirici) için şablon.
- `.github/PULL_REQUEST_TEMPLATE.md` — PR açanlar için şablon.

Bu dosyalar developmen sürecinde önemli olsa da, kullanıcılar da issue/PR
açabilir — bu yüzden tamamen geliştirici-only değiller. `.github/`'da
kalırlar.

## Bilinen Teknik Borç

- **codex adapter marketplace manifest eksik** — `cortex setup --platform
  codex` "marketplace root does not contain a supported manifest" hatası
  verir. cortex repo'sundan gelen bilinen durum (codex plugin sistemi
  farklı manifest bekliyor). Düzeltme: `adapters/codex/`'e bir codex
  marketplace manifest'i eklemek gerek. Hibrit birleşmeden kaynaklanmıyor.
- **PowerShell hook syntax check** — `pwsh` yoksa `ponytail-statusline.ps1`
  sadece varlık + non-empty check'inden geçer; gerçek syntax kontrol gerekir.

## Geliştirme Akışı

1. Bir skill/persona/rule değiştir.
2. `bash geliştirici/scripts/validate.sh` çalıştır — 16 check.
3. Kırık referans/adapters/hook syntax varsa düzelt.
4. Fonksiyonel etki için ilgili walkthrough'ı simulate et
   (`geliştirici/test/walkthroughs/`).
5. Commit — CI (`.github/workflows/validate.yml`) push'ta otomatik koşar.

## Kullanıcı-Facing vs Geliştirici-Facing Hızlı Referans

| Kategori | Kime | Nerede |
|----------|------|--------|
| `skills/`, `guidance/`, `personas/`, `rules/`, `agents/`, `core/` | kullanıcı | root |
| `adapters/`, `hooks/`, `docs/`, `thoughts/templates/` | kullanıcı | root |
| `AGENTS.md`, `CLAUDE.md`, `README.md`, `package.json`, `opencode.json` | kullanıcı | root |
| `bin/`, `scripts/install.sh`, `scripts/scaffold-thoughts.sh` | kullanıcı | root |
| `knowledge/INDEX.md` (şablon), `thoughts/shared/*/.gitkeep` | kullanıcı | root |
| `geliştirici/scripts/*.sh` (test'ler) | geliştirici | `geliştirici/` |
| `geliştirici/test/` (walkthrough + test README) | geliştirici | `geliştirici/` |
| `.github/workflows/`, `.github/ISSUE_TEMPLATE/`, PR template | geliştirici + kullanıcı (issue/PR) | `.github/` (GitHub zorunlu) |
| `geliştirici/README.md` | geliştirici | `geliştirici/` |

