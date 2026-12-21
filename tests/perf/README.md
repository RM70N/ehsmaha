# tests/perf — أدوات قياس الأداء ومنع التراجع

كل الأدوات تعمل على موقع مبنيّ (`bash tools/make-site.sh` ← `_site`) وChromium (Playwright). التقليل بالمعالج (CDP) افتراضيًا 4×.
**الأرقام نسبية** (بدون GPU حقيقي): صالحة لمقارنة نسختين على نفس الجهاز، لا لوعد بأرقام على أجهزة المستخدمين. للأجهزة الحقيقية: `real-device/REAL-DEVICE-TEST-PLAN.md`.

## لا تحتاج الجسر
| الأداة | ما تقيسه | الاستخدام |
|---|---|---|
| `nav-load.bench.js` | فتح الموقع (DCL/load/FCP) + LCP/CLS/INP + التنقل بين الصفحات | `node tests/perf/nav-load.bench.js _site 4 [--json]` (متغيرات: `NET=slow4g\|fast4g`, `EHS_GZIP=1`, `FONT_DELAY=ms`, `EXTRA_CSS=...`) |
| `cw-wheel.bench.js` | دوران قرعة حرب الدول: p95/p99، إطارات >100ms، إعادة البناء، أفتارات فارغة، تطابق الفائز | `node tests/perf/cw-wheel.bench.js _site 84 4 [--json]` |
| `cw-grid.bench.js` | إقصاء لاعبين من الشبكة: زمن، Layouts، عقد DOM | `node tests/perf/cw-grid.bench.js _site 85 40 4 [--json]` |
| `chat-burst.bench.js` | دفعة انضمامات + دفعة شات | `node tests/perf/chat-burst.bench.js _site 80 400 4 [--json]` |
| `lifecycle.bench.js` | فتح/إغلاق إعداد ألعاب الستريمر: مؤقتات/rAF/عقد متسرّبة | `node tests/perf/lifecycle.bench.js _site 2` |
| `coverage.bench.js` | بايتات JS المنفَّذة فعلاً عند الفتح (لتحديد ما يمكن تأجيله) | `node tests/perf/coverage.bench.js _site` |
| `load-trace.js` / `load-profile.js` | تفصيل زمن الخيط الرئيسي ودوال JS أثناء الفتح (`--idle` للسكون) | `node tests/perf/load-profile.js _site 4 [--idle --page=home]` |
| `nav-profile.js` | CPU profile للتنقل المتكرر بين الصفحات | `node tests/perf/nav-profile.js _site 4` |
| `idle-cost.bench.js` | كلفة الصفحة وهي ساكنة (A/B عبر `EXTRA_CSS`) | `node tests/perf/idle-cost.bench.js _site landing 4` |
| `browser-smoke.js` | دخان عبر المتصفحات (chromium/firefox/webkit) | `node tests/perf/browser-smoke.js _site firefox` |

## تحتاج الجسر الوهمي المحلي (`bash tests/bridge/servers.sh start` و`PLAYWRIGHT_PATH`)
| الأداة | ما تقيسه | الاستخدام |
|---|---|---|
| `game-cycle.bench.js` | دورة لعب كاملة لكل لعبة ستريمر (29 لعبة عبر الجسر): فتح ← انضمام ← جولة ← تفاعلات ← خروج؛ زمن الإطار لكل مرحلة | `SITE_ROOT=_site node tests/perf/game-cycle.bench.js 40 4 [from] [to]` (`GC_JSONL=file` لتدفق النتائج) |
| `game-profile.js` | CPU profile (أو `TRACE=1` تتبّع الخيط الرئيسي) لمرحلة محددة من لعبة | `node tests/perf/game-profile.js ll join 40 4` |
| `stress.bench.js` | تدرّج 10→1000 مشارك، شات 1000 رسالة، انضمام متزامن/مكرر، أفتارات بطيئة، انقطاع وإعادة اتصال | `node tests/perf/stress.bench.js main,ll,gw,cw 10,25,50,100,200,500,1000 4` |
| `soak.bench.js` + `soak-check.js` | تشغيل مستمر وقياس ميل heap/DOM/مؤقتات/مستمعين | `node tests/perf/soak.bench.js 30 2 15` ثم `node tests/perf/soak-check.js /tmp/soak-out.json` |
| `gl-leak.bench.js` | سياقات WebGL المُنشأة مقابل الحيّة في ألعاب 3D | `node tests/perf/gl-leak.bench.js bomb,tug,cannon 6` |

## نظام منع التراجع
`node tests/perf/regression.js <dir> --profile low|mid|desktop|ci --suite smoke|full --runs 3 --retry 1 [--base <dir>] [--out f.json]`
- **مطلق:** وسيط N تشغيلات ≤ العتبات في `perf-thresholds.json` (حسب الملف الشخصي) + ميزانيات الحجم الثابتة (حتمية).
- **نسبي (`--base`)**: يقارن النسخة الجديدة بنسخة الأساس بالتناوب على نفس الجهاز؛ تراجع فقط إن زاد عن `ratio×` وبفارق مطلق أكبر من `minDelta` — يمتص تذبذب المشغّلات.
- **أهداف Web Vitals** (LCP ≤ 2.5s، INP ≤ 200ms، CLS ≤ 0.1) تُسجَّل كـ TARGET-MET/MISS ولا تُسقط البناء.
- `.github/workflows/perf-regression.yml`: PR ← نسبي + دخان متصفحات؛ ليلاً/يدوي ← مطلق كامل + Soak.

## حدود صريحة
لا GPU حقيقي ولا أجهزة ولا OBS/TikTok LIVE Studio ولا Safari/Firefox/Edge هنا (تُختبر في CI على GitHub والأجهزة الحقيقية). أقصى مشاركين في حرب الدول 85 (بنك الدول). عتبات `mid`/`desktop` تُملأ من القياس الفعلي (`RESULTS`).
