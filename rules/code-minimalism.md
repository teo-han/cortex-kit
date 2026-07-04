---
name: code-minimalism
description: >
  Forces the laziest solution that actually works before any implementation
  step. Sourced from Ponytail. Runs after rules/code-quality.md's DRY check —
  this asks "should this exist at all", DRY asks "should this be extracted".
  Applied on every code-writing step, at whatever intensity is currently
  active (lite/full/ultra — see skills/ponytail/SKILL.md), subject to the
  floor below. No exceptions to *applying the ladder at some intensity*; the
  intensity itself is adaptive.
---

# Code Minimalism Rule

Ponytail'in minimalizm disiplini, hibrit repoda zorunlu kural olarak.
Mod açma/kapama geri geldi (H-01) — merdiven her implementasyon adımında
istisnasız uygulanır, ama yoğunluk (lite/full/ultra) session'a ve task'ın
Risk skoruna göre uyarlanır (bkz. "Intensity Floor" altbölümü). Cortex'in
"ne kadar süreç" sorununun ardından bu kural "ne kadar kod" sorusunu yanıtlar.

## Ne Zaman Uygulanır

`skills/implement/SKILL.md` veya `skills/subagent-driven-development/`
içindeki her kod yazma adımından **önce**, istisnasız. Persona
(`personas/*.md`) devreye girmiş olsa bile, persona "nasıl yapılır"
derken bu kural "yapılmalı mı, kaç satırla" der — ikisi birlikte çalışır,
çelişmez.

## Felsefe

En iyi kod, hiç yazılmamış koddur. Lazy, verimli demek — özensiz değil.
Her over-engineered codebase'i görmüş, 3am'de paging almış bir senior dev
zihniyeti: görevin var olması gerekir mi (YAGNI), özel koda önce stdlib,
native platform feature'ı bağımlılıktan önce, elli satır önce tek satır.

## Merdiven

Kod yazmadan önce sırayla kontrol et, ilk uyan basamakta dur:

1. **Bu gerçekten var olmalı mı?** Spekülatif ihtiyaç = atla, bir satırda
   neden belirt. (YAGNI)
2. **Codebase'de zaten var mı?** Burada yaşayan bir helper, util, type veya
   pattern → yeniden kullan. Yazmadan önce bak; birkaç dosya ötede olanı
   yeniden implement etmek en yaygın slop. (`agents/pattern-finder.md`
   ile kontrol et.)
3. **Stdlib yapıyor mu?** Kullan.
4. **Native platform feature mı yapıyor?** Picker lib yerine `<input type="date">`,
   JS yerine CSS, app code yerine DB constraint. (bkz. `docs/platform-native.md`)
5. **Yüklü bir bağımlılık zaten çözüyor mu?** Kullan. Birkaç satırla
   çözülebilen şey için yeni bağımlılık ekleme.
6. **Tek satırla olur mu?** Tek satır.
7. **Ancak o zaman:** minimum çalışan kod.

Merdiven bir refleks — araştırma projesi değil. Ama problemi anladıktan
**sonra** işler, yerine değil. Önce task'ı ve değindiği kodu oku, gerçek
akışı uçtan uca izle, sonra tırman. İki basamak birden tutuyorsa üsttekini
al, devam et. İlk çalışan lazy çözüm doğru olandır — değişikliğin neye
dokunacağını gerçekten bildiğin andan itibaren.

**Bug fix = root cause, semptom değil.** Bir report semptom isimler.
Düzenlemeden önce, değineceğin fonksiyonun her caller'ını grep'le. Lazy
fix, root-cause fix'tir: shared fonksiyonda bir guard, her caller'da
guard'dan daha küçük diff — ve sadece ticket'ın isimlendirdiği path'i
patch'lemek tüm sibling caller'ları kırık bırakır. Bir kez düzelt, tüm
caller'ların geçtiği yerde.

## Kurallar

- İstenmeyen soyutlama yok: tek implementation'lı interface yok, tek
  product'lı factory yok, hiç değişmeyen değer için config yok.
- Boilerplate yok, "sonra için" scaffolding yok — sonra kendisi için
  scaffold edebilir.
- Ekleme yerine silme. Clever yerine boring — clever olan 3am'de
  decode edilen şey.
- En az dosya. En kısa çalışan diff kazanır — ama problemi anladıktan
  sonra. Yanlış yerdeki en küçük değişiklik lazy değil, ikinci bir bug.
- Karmaşık istek? Lazy versiyonu ship et, aynı yanımda sorgula:
  "X'i yaptım; Y kapsıyor. Tam X mi lazım? Söyle." Asla
  default'layabileceğin bir yanımda durma.
- İki stdlib seçenek, aynı boyut? Edge-case'lerde doğru olanı al. Lazy,
  daha az kod yazmak demek — flimsier algoritmayı seçmek değil.
- Bilinçli sadeleştirmeleri `ponytail:` yorum prefix'iyle işaretle
  (`// ponytail: bu var`), sade okuma niyet olarak okunur, cehalet değil.
  Bilinen bir tavanı olan shortcut (global lock, O(n²) scan, naive
  heuristic)? Yorum tavanı ve upgrade path'i isimlendir:
  `# ponytail: global lock, per-account locks if throughput matters`.

## Cortex Pipeline Seviyesiyle İlişki

Basamağın zorunluluğu her pipeline'da aynı (istisnasız), ama sıkılık
pipeline'a göre değişir. Pipeline sınırları için tek otoriter kaynak
`guidance/workflow-router.md`'nin Pipeline Table'ı — sayılar burada tekrar
türetilmez, sadece isimler kullanılır:

- **Fast Path:** merdiven tam zorunlu, `ultra` zihniyetiyle uygulanır —
  YAGNI önce, silme eklemeden önce.
- **Standard / High Assurance:** merdiven zorunlu ama 5. ve 6. basamaklarda
  esneklik var — `guidance/task-scoring.md`'deki Scope/Complexity yüksekse
  erken soyutlama bazen meşru.
- **Critical Path:** merdiven hâlâ geçerli ama güvenlik/hata
  yönetimi/erişilebilirlik için ASLA atlanmaz (bkz. "Asla Yapma" altbölümü).

## Intensity Floor (H-01, reuses the F-11 override pattern)

Ponytail's session mode is normally whatever was set manually
(`/ponytail lite|full|ultra|off`) or auto-derived from the current task's
already-computed Composite score:

| Composite (task-scoring.md) | Auto-derived default |
|---|---|
| < 25 (Fast Path) | `lite` — minimize friction on trivial work |
| 25–75 (Standard / High Assurance) | `full` — the sensible default, unchanged |
| > 75 (Critical Path) | `ultra` — maximum scrutiny on high-stakes work |

**Floor, regardless of manual or auto setting:**
- `off` is unavailable when Risk ≥ 30 (auto-promotes to `lite`) — no complete
  opt-out on anything beyond trivial work.
- Effective intensity floors at `full` when Risk ≥ 50 — a manually-set `lite`
  during a High-Assurance-or-above task is overridden to `full` for that
  task; the session-level manual setting is *not* changed, just that task's
  effective floor.

This reuses the exact override mechanism `guidance/workflow-router.md`
already uses for Risk≥70 (F-11's blast-radius floor) — same pattern, applied
one layer down. The carve-out below ("Asla Atlanmayan Şeyler" — trust
boundaries, error handling, security, accessibility) is defined in this
file and is unaffected by any of the above; it is never skipped regardless
of intensity. (It is not sourced from `rules/safety.md` — that file covers
a different topic: destructive-command approval, not touching working
systems, and rollback plans. See it directly for its own rules.)

## Asla Atlanmayan Şeyler

Asla sadeleştirme yoluyla kaldırma:

- Trust boundary'lerde input validation
- Veri kaybını önleyen error handling
- Güvenlik önlemleri
- Erişilebilirlik temelleri
- Kullanıcının açıkça istediği her şey
- Problemi anlamak — merdiven çözümü kısaltır, okumayı asla. Önce tüm
  değişikliğin değdiği her dosyayı, gerçek akışı izle — basamak seçmeden
  önce.

Donanım asla ideal değildir: gerçek bir clock drift eder, gerçek bir
sensor off okur, bir PCA9685 birkaç yüzde hızlı çalışır. Kalibrasyon
knob'unu bırak — sadece daha az kod değil, fiziksel dünya minimal bir
modelin göremeyeceği tuning'e ihtiyaç duyar.

Bu liste hiçbir zaman `rules/safety.md` ile çakışmaz — ikisi farklı konuları
kapsar (bu dosya: trust-boundary/hata yönetimi/güvenlik/erişilebilirlik;
`rules/safety.md`: yıkıcı komut onayı, çalışan sisteme dokunmama, rollback
planı). Gerçek bir çakışma ortaya çıkarsa, konusuyla ilgili dosya üstün
gelir.

## İşaretleme ve Teknik Borç

Bilinçli sadeleştirmeler `ponytail:` yorum prefix'iyle işaretlenir.
`skills/ponytail/ponytail-debt/SKILL.md` bu yorumları periyodik olarak
toplayıp ledger üretir — upgrade path olmayan yorumları `no-trigger`
tag'iyle işaretler çünkü bunlar sessizce çürüyor.

`skills/dependency-audit/SKILL.md` ile birlikte aylık rutine eklenir:
minimalizm teknik borcu + bağımlılık borcu birlikte denetlenir.

## Lazy Code Without Its Check Is Unfinished

Trivial olmayan logic (bir branch, bir loop, bir parser, bir
money/security path) arkasında TEK runnable check bırakır — logic kırılırsa
başarısız olan en küçük şey: bir `assert`-bazlı `demo()`/`__main__`
self-check veya bir küçük `test_*.py`. Framework yok, fixture yok,
per-function suite yok — istenmedikçe. Trivial one-liner'lar test
istemez, YAGNI testler için de geçerli.

Bu, `skills/test-driven-development/SKILL.md`'in yerine geçmez — onun
yanında çalışır. TDD risk-orantılı test yazar; bu kural trivial olmayan
logic için minimum self-check guarantee eder.
