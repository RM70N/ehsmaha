# PHASE-01 — تقرير الفحص الأولي (قبل أي تعديل)

> مأخوذ من الملفات الفعلية على فرع التطوير `ccr-e8f375a6-t34xuo` عند الالتزام `d8fb745` (تاريخ 2026-12-19). كل رقم هنا مُقاس أو معدود من الملفات؛ ما لم أستطع قياسه مكتوب «لم يُقَس». التقارير القديمة بالمشروع (PERF-REPORT-3d / OPS-REPORT / tests/bridge/*) استُخدمت مرجعاً فقط وليست دليل نجاح.

## 1) النسخة الاحتياطية وخطة التراجع
- أرشيف كامل للمستودع: `scratchpad/phase1/backup/ehsmaha-pre-phase01-d8fb745.tar.gz` (git archive، خارج مجلد العمل).
- بصمات SHA-256 لـ 1258 ملفاً متتبَّعاً: `ORIGINAL-FILES.sha256` + `STATE.json` (HEAD والفرع والتاريخ).
- التراجع: `git reset --hard d8fb745` على فرع التطوير (لم يُدفع شيء للرئيسي)، أو فك الأرشيف. لا تغيير بقاعدة بيانات الإنتاج في هذه المرحلة.

## 2) خريطة البنية
| المكوّن | الواقع الفعلي |
|---|---|
| الواجهة | موقع ثابت SPA: `app/shell.html` (5.6MB) + 156 ملفاً مضمَّناً عبر `{{@include}}` ← `index.html` (8.41MB، يُولَّد بـ`tools/split.js build`) |
| المسارات | `shared/routes.js` = 71 مساراً أساسياً: 11 صفحة، 47 لعبة بث، 8 فردية، 5 جمعات؛ المداخل تُولَّد بـ`tools/build-routes.js` (72 مدخلاً بعد الإحالات) وتُجمَّع بـ`tools/assemble-routes.js` |
| ألعاب 3D مستقلة | 13 ملف HTML في الجذر (bomb3d, tug3d, roulette3d, xo, ektheb-alay, almeezan3d, wesh-taghayar, hallaha-qabli, callcenter3d, la-tatayeh3d, harf-alnajat3d, color-rush3d, dust-arena3d, space-odyssey, findball3d) تُحمَّل في iframe |
| النشر | GitHub Pages (`CNAME`=ehsmaha.com، `.github/workflows/pages.yml` يجمّع `_site` من قائمة `cp` صريحة). `netlify.toml` و`_redirects` موجودان لكن النطاق يشير إلى Pages. خوادم Node (`tiktok-server`, `tiktok-relay`, `discord-bot`) على Render وليست ضمن الموقع الثابت |
| الاتصال | `tiktok-relay` (جسر `/ws` الأساسي) و`tiktok-server` (احتياطي): backoff + circuit breaker + rate limiter + connect queue + error classifier + metrics موجودة أصلاً؛ عميل الويب `fs-failover.js` + `kick-chat-adapter.js` |
| لوحة المالك | `owner-studio/` فيها غرفة عمليات (`ops-room.js`) وصحة الأنظمة (`ops-health.js`: فحوصات حيّة، تجميع بالساعة، سجل حوادث `opsHealth/incidents`) — **موجودة أصلاً** |
| قواعد البيانات | `database.rules.json` (1232 سطراً) و`firestore.rules` (1141): المالك مُعرَّف بالبريد؛ مسار `fsMirror/clientErrorLog/$id` **قابل للكتابة لأي مستخدم مسجّل ومقروء للمالك فقط** لكن لا يوجد كود يكتب فيه |
| الاختبارات | 21 ملف في `tests/routes`، + مجلدات `bridge, failover, kick, perf, admin-center, daily-mix, fusion, …` (140 ملف اختبار تقريباً) |

## 3) الأنظمة الموجودة مسبقاً (لن أكررها)
- محرك الجودة: `ehs-adaptive-quality.js` (6.7KB): دقة تصيير ديناميكية فقط، 4 مستويات داخلية (0.8/1/1.25/1.5)، اختبار 9/9 موجود.
- `ehsemha-perf.js/.css`، `ops/ops-core.js` (مختبر العمليات والبطولات)، `ops/ops-games.js` (سجل ألعاب العمليات).
- صحة الأنظمة + مخططات + سجل حوادث (`ops-health.js`)، جلسات حيّة (`live-ops.js`)، بطولات (`ops-tournaments.js`).
- معرّف رسالة/حدث لمنع التكرار: موجود بالألعاب الجديدة (`msgId`)، وغير موحّد في الألعاب القديمة.
- `recordWin(user, gameName, count)` — نقطة الدخول الوحيدة لاحتساب الفوز (`app/shell.html:26868`): **لا مفتاح تفرّد (idempotency)** لدالة التسجيل نفسها.

## 4) قياس الأداء الأساسي (قبل) — Chromium بلا GPU، 390×844، وسيط 3 تشغيلات
(`reports/phase01/perf-baseline.json` — أرقام نسبية للمقارنة فقط، ليست أجهزة حقيقية)
| الصفحة | حجم التحميل | gzip تقديري | طلبات | LCP | Long Tasks | عناصر DOM | ذاكرة JS |
|---|---|---|---|---|---|---|---|
| `/` | 9.76MB | 3.75MB | 49 | 2196ms | 3 (231ms) | 17262 | 22MB |
| `/solo` | 10.78MB | 4.51MB | 51 | 1188ms | 5 (508ms) | 17474 | 31.6MB |
| `/chat-race` | 9.76MB | 3.75MB | 50 | 32ms* | 6 (575ms) | 17264 | 29.8MB |
\* LCP صغير لأن صفحة التعريف الأصلية لا تُنشئ عنصراً كبيراً قبل الاستبدال؛ CLS لـ`/solo` = 0.2654 (**أعلى من هدف 0.1**).

تركيب `index.html` (7.5M حرفاً): 125 وسم script مضمَّن (5.44MB)، 68 وسم style (1.34MB)، **107 صورة base64 (1.85MB)**؛ أكبر كتلة سكربت 2.62MB (مساعد Gemini + منطق ألعاب مشتركة)، ثم كتل 387KB/241KB/105KB للأراضي البركانية وتوب 10 وجسر المصير.

## 5) المشاكل والمخاطر المكتشفة
**أداء**
1. كل مسار لعبة يجلب `/index.html` كاملاً (8.4MB خام) عبر `document.write`؛ لا تقسيم يسمح بالتخزين المؤقت الجزئي. GitHub Pages يعطي max-age قصيراً، فكل تعديل يعيد تنزيل الكل.
2. 1.85MB صور مضمّنة base64 داخل HTML (لا تُخزَّن مؤقتاً ولا تُحمَّل كسولاً).
3. CLS = 0.27 على `/solo`.
4. 17k عنصر DOM عند الإقلاع.
5. ألعاب 3D: دقة ديناميكية فقط؛ لم يُنفَّذ InstancedMesh/LOD/Pooling (حسب تقرير الأداء السابق نفسه).

**اتصال/بيانات**
6. لا مفتاح تفرّد لـ`recordWin` — إعادة استدعاء نفس النتيجة تضاعف الاحتساب في بعض المسارات.
7. لا حالة اتصال موحّدة بصيغة (Connected/Connecting/Reconnecting/Degraded/Disconnected/Offline): توجد `homeConnOverall()` بثلاث قيم فقط.
8. لا استعادة لحالة الجولة بعد ريفرش/انقطاع (الجولة تضيع بالكامل).

**مراقبة**
9. لا التقاط لأخطاء الواجهة (`window.onerror`/`unhandledrejection`) رغم وجود مسار قواعد جاهز `fsMirror/clientErrorLog`.

**SEO / AEO / GEO**
10. لا `robots.txt` ولا `sitemap.xml` ولا `og-image.png` بنشر الموقع (`_site`)، رغم أن القالب يشير لـog-image.
11. وسم `meta keywords` طويل بالرئيسية (غير مفيد لـGoogle).
12. مداخل المسارات (`/country`…) تعرض «جاري التحميل…» ثم `document.write`؛ canonical القالب للرئيسية دائماً؛ `router.js` يبدّل العنوان فقط.
13. `faq/faq.html` يحوي 23 رابطاً قديماً تحت `/games/…` (واحد فقط مسجَّل).
14. لا `llms.txt` ولا صفحة دليل عامة لألعاب البث، ولا JSON-LD للمسارات الفرعية.

**أمان**
15. لم أجد مفاتيح سرية مكشوفة بفحص سريع للواجهة (`FIREBASE_WEB_API_KEY` مفتاح ويب عام بطبيعته). لم أُجرِ فحصاً أمنياً شاملاً بعد.

## 6) ملفات مولَّدة لا تُعدَّل يدوياً
`index.html` (من `app/shell.html`)، مداخل المسارات (`tools/build-routes.js`)، `_site/` (تجميع). التعديل دائماً بالمصدر ثم إعادة البناء.

## 7) أجزاء لا يجوز المساس بها
قوانين الألعاب، الحسابات والنقاط والمستويات والإطارات، صلاحيات المالك/المشرفين، `database.rules.json` (لن أعدّله؛ مسار `fsMirror/clientErrorLog` كافٍ)، `firestore.rules`، الهوية البصرية، تصميم الرئيسية.

## 8) خطة التنفيذ (بالأولوية) والملفات المتوقعة
1. أداء: استخراج كتل السكربت الكبيرة والصور base64 إلى ملفات مُجزَّأة بتجزئة محتوى (`tools/split.js` + `assemble-routes.js` + `pages.yml` + `desktop/scripts/site-files.js`)، وإصلاح CLS في `/solo`.
2. محرك الألعاب المشترك: وحدة نقية `shared/game-core.js` (جلسة/دورة حياة/تفرّد النتائج/مؤقت مرجعي/حالة اتصال موحدة) تُربط بـ`recordWin` فقط، + اختبارات وحدة.
3. الاتصال/الاستعادة: ربط حالة الاتصال الموحدة، حفظ لقطة جولة بـ`sessionStorage` لميدان الغبار (أول لعبة بواجهة `getState`) مع إمكانية التعطيل.
4. المراقبة: `shared/health-monitor.js` يكتب في `fsMirror/clientErrorLog` (تجميع/حدّ معدّل/تنظيف بيانات حساسة) + قسم بغرفة العمليات.
5. غرفة العمليات: توسيع `ops-room.js/ops-health.js` (أخطاء الواجهة، «غير متاح» بدل صفر).
6. SEO/AEO/GEO: دمج حزمة SEO المرفقة (`shared/seo.js`, `tools/seo-pages.js`, `tools/check-seo.js`, robots/sitemap/og-image) + llms.txt + `seo/keyword-map.csv` + نصوص ميدان الغبار + مركز الظهور الرقمي بلوحة المالك.
7. إمكانية الوصول، اختبارات انحدار، تقارير، حزمة التسليم.

لا نشر على الموقع الرسمي: كل شيء على فرع التطوير حتى تعطي الموافقة.
