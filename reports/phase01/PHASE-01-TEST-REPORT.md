# PHASE-01 — نتائج الاختبارات (نجح / فشل / لم يُنفَّذ)

بيئة: Chromium بلا GPU وفايربيز وهمي معزول، شبكة خارجية محجوبة، بلا بث حقيقي ولا حسابات حقيقية. «قبل» = النسخة الأصلية `d8fb745` (فُكّت من الأرشيف الاحتياطي).

## نجح
| الاختبار | النتيجة |
|---|---|
| `split check` / `build-routes --check` (95 مدخل) / `check-seo` (70 مفهرسة، 71 خريطة) | نجح؛ بناء ثانٍ يعطي نفس الناتج |
| وحدات Game Core `tests/core/game-core.test.js` | 35/35 |
| مراقب الأخطاء `tests/core/health-monitor.test.js` | 17/17 |
| `tests/routes/phase01.test.js` (تجزئة، تفرّد النتائج، مراقب الأخطاء، حالة الاتصال، CLS، استعادة ميدان الغبار) | 29/29 |
| `tests/seo/seo.test.js` | 22/22 |
| `acceptance` | 11/11 |
| `router-behavior` | 13/13 |
| `routes-smoke` (71 مسار + القديمة، بعد تحديث توقع الرابط القديم) | 1/1 |
| `auth-redesign` / `home-redesign` / `nav-redesign` | 32/32 · 30/30 · 34/34 |
| `daily-mix` | 37/37 |
| `dust-arena` / `dust-arena-20` | 43/43 · 6/6 |
| `new-streamer-games` / `private-panels` / `owner-messages` | 31/31 · 10/10 · 8/8 |
| `no-reload` (لا ريفرش مفاجئ) | 14/14 |
| `game-fusion` | 210/210 |
| `tests/bridge/visibility-center.test.js` (مركز الظهور الرقمي) | 8/8 |
| `tests/bridge/ops-room.test.js` | 35/36 (الفاشل واحد وموجود قبل التعديل أيضاً: أخطاء `getIdToken`/`forEach` من fake الـharness؛ قبل: 31/32) |
| `tiktok-relay` | 141/141 (كان فيه فشلان بسبب قراءة `index.html` المجزّأ؛ أُصلحا، وأُضيفت 6 اختبارات محاكاة تحمّل/استعادة) |
| `tiktok-server` | 158/158 |
| `desktop` (`node --test test/*.test.js`) | 38/38؛ manifest التطبيق يضم الأجزاء الأربعين |
| `tests/perf/adaptive-engine.test.js` (محرك جودة 3D) | 9/9 |
| قواعد الأمان على المُحاكي: `rules.test.mjs` | 101/101 |
| `rules-scores.test.mjs` (جديد) | 7/7 (منها 2 توثّق ثغرتين معروفتين — انظر DATABASE) |
| axe-core WCAG A/AA على 10 صفحات عامة (جوال 390) | 0 مخالفات |

## نفس النتيجة قبل وبعد (فشل موجود أصلاً، غير ناتج عن التعديل)
`tests/bridge`: `c7-welcome` (12 فشل / 12)، `dhmx-welcome` (9 / 9)، `blhh-5k`، `connect-center` (2 / 2)، `ops-perf` (5/6 كلاهما)؛ `colorrush`, `cannon`, `draw-game`, `diag` بلا فشل قبل وبعد؛ `categories` 61/61 كلاهما. `tests/winners/rename|merge`: يفشلان بالنسخة الأصلية نفسها (يبحثان عن `const LB_MEDALS` غير موجود).

## لم يُنفَّذ (مع السبب)
- بقية `tests/bridge/*.test.js` (≈55 ملفاً) و`tests/kick`, `tests/failover`, `tests/batmish/*.mjs` وغيرها: كل ملف يستغرق دقائق ومعظمه يفشل أصلاً بهذه البيئة (شبكة محجوبة)؛ قارنتُ العيّنة أعلاه فقط (9 ملفات).
- `discord-bot` (اختباراته تحتاج حزماً غير مثبَّتة بالبيئة؛ عدّلتُ فقط قراءتها لـ`index.html` ولم أشغّلها).
- اختبارات تحميل/ضغط (جلسات كثيرة، ارتفاع مفاجئ، تشغيل ساعات)، فصل شبكة حقيقي، OBS/TikTok LIVE Studio/Streamlabs، أجهزة حقيقية، FPS/Draw Calls/ذاكرة لألعاب 3D، INP/CrUX ميدانياً، Rich Results Test/Schema Validator، Lighthouse/PageSpeed، تطبيق الجوال، اختبار E2E لتطبيق الكمبيوتر (`desktop/test/e2e`).
- اختبار جلسة بث حقيقية بأي منصة.

---

## إضافة: اختبارات إصلاح S1/S2
- `tests/admin-center/rules-score-integrity.test.mjs` (مُحاكي Firestore): 24/24 — الافتراضي = قديم، التفعيل يمنع كتابة اللوحات وقفزات xp ويسمح بالزيادات الطبيعية والمالك، الإغلاق يرجع القديم.
- `rules.test.mjs` 101/101، `data-layer.test.mjs` 32/32، `rules-scores.test.mjs` 7/7 (بلا تراجع).
- `tiktok-relay/test/scoreService.test.js` 9/9.
- لم يُختبر: تفعيل المفتاح على الإنتاج، `/score/win` ضد Firestore حقيقي (يحتاج حساب خدمة)، حمل فعلي.
