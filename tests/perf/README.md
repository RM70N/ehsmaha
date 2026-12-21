# tests/perf — أدوات قياس الأداء

كلها تأخذ مجلد موقع مبنيًا (`_site`) وتشغّل Chromium (Playwright) مع Firebase مُحاكى. التقليل بالمعالج (CDP) افتراضيًا 4×. الأرقام **نسبية** (بدون GPU).

| الأداة | ما تقيسه | الاستخدام |
|---|---|---|
| `cw-wheel.bench.js` | دوران القرعة: زمن الإطار p95/p99، >100ms، إعادة البناء، الأفتارات الفارغة، تطابق الفائز | `node tests/perf/cw-wheel.bench.js _site 84 4 [--json]` |
| `cw-grid.bench.js` | إقصاء لاعبين من الشبكة: زمن الاستدعاء، Layouts، عقد DOM، سلامة البطاقات | `node tests/perf/cw-grid.bench.js _site 85 40 4 [--json]` |
| `chat-burst.bench.js` | دفعة انضمامات + دفعة رسائل شات | `node tests/perf/chat-burst.bench.js _site 80 400 4 [--json]` |
| `nav-load.bench.js` | فتح الموقع (DCL/load/FCP) والتنقل بين الصفحات | `node tests/perf/nav-load.bench.js _site 4 [--json]` |
| `lifecycle.bench.js` | فتح/إغلاق إعداد كل ألعاب الستريمر: مؤقتات/rAF/عقد متسرّبة | `node tests/perf/lifecycle.bench.js _site 2` |
| `trace-summary.js` | تلخيص Chrome trace (مثلاً `UpdateLayoutTree`) | `node tests/perf/trace-summary.js trace.json` |
| `regression.js` | **نظام منع التراجع**: يشغّل القياسات ويقارنها بـ `perf-thresholds.json` | `node tests/perf/regression.js _site` (رمز خروج 1 عند التجاوز) |

لمقارنة قبل/بعد: ابنِ النسخة القديمة في مجلد آخر ومرّر مساره. للتجارب: `EXTRA_CSS` / `EXTRA_JS` في `cw-wheel.bench.js` تحقن CSS/JS لاختبار فرضيات دون تعديل الشيفرة.

## حدود
- لا GPU حقيقي، لا أجهزة فعلية، لا OBS/TikTok.
- أقصى عدد مشاركين في حرب الدول 85 (بنك الدول).
- العتبات واسعة بهامش فوق القيم المقاسة لتفادي الإنذارات الكاذبة من تذبذب البيئة (10–20%).
