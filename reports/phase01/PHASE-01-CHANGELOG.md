# PHASE-01 — سجل التغييرات

الأساس: الالتزام `d8fb745` على `ccr-e8f375a6-t34xuo`. القائمة الكاملة بالملفات: `PHASE-01-CHANGED-FILES.json`. **لا تغيير بأي لعبة أو قانون لعب أو حسابات أو صلاحيات أو قواعد بيانات أو هوية بصرية أو ترحيل بيانات.**

## أداء
- `tools/split.js`: تجزئة بتجزئة محتوى (36 سكربت + 4 صور) إلى `assets/chunks/`، تحقق عكسي حرفي، تنظيف، `EHS_NO_CHUNKS=1`.
- `tools/keep-prev-chunks.js` + خطوة بـ`pages.yml`: إبقاء جيل سابق من الأجزاء.
- `solo/solo.{html,css}` و`party/party.{html,css}`: هياكل مؤقتة تحجز مساحة البطاقات (CLS 0.27/0.09 → 0).
- `tools/measure-load.js`: قياس تحميل/CLS/Long Tasks/ذاكرة (+ `EHS_CACHE=1` بـ`tests/routes/env.js` لمحاكاة الكاش).
## محرك مشترك / نتائج / استعادة
- `shared/game-core.js` (جديد): ResultGuard، Lifecycle، connState، RefTimer، Snapshots.
- `app/shell.html`: تضمين `game-core.js` و`health-monitor.js`؛ `recordWin(user, game, count, resultId)` يحجب التكرار الحرفي (400ms) أو `resultId`.
- `dust-arena/dust-arena.js`: لقطة استعادة المشاركين، تقارير `game_init_failed` / `result_save_failed`.
## مراقبة وعمليات
- `shared/health-monitor.js` (جديد): التقاط الأخطاء + تنظيف + تجميع + حد معدل → `fsMirror/clientErrorLog` (بلا تعديل قواعد).
- `owner-studio/ops-room.js`: مؤشر «أخطاء الواجهة (٢٤ ساعة)» وقسم أخطاء الواجهة + زر تنظيف ١٤ يوماً؛ «غير متاح» بدل صفر عند فشل القراءة.
- `owner-studio/ops-visibility.js` + `owner-studio/index.html`: مركز الظهور الرقمي.
## SEO / AEO / GEO
- حزمة SEO المرفقة (`source-changes.patch` وملفاتها): `shared/seo.js` `tools/seo-pages.js` `tools/check-seo.js` `tests/seo/seo.test.js` `robots.txt` `sitemap.xml` `og-image.png` + مداخل المسارات المولَّدة (95) + تعديلات `app/shell.html` `shared/router.js` `shared/routes.js` `tools/build-routes.js` `tools/assemble-routes.js` `faq/faq.html` `home/home.html` `.github/workflows/pages.yml` …
- بتأكيد المالك: «سعودية ومجانية وجميع الأجهزة» (الرئيسية + llms.txt + 3 أسئلة FAQ) وسماح صريح لروبوتات الذكاء الاصطناعي بـ`robots.txt`.
- إضافاتي: صفحتا دليل (`/guide/start/`, `/guide/connection/`) + صفحة `dustarena` بـ`shared/seo.js`، سؤالا FAQ، `llms.txt` (مولَّد في `build-routes.js`، + `check-seo.js`/`assemble-routes.js`/`pages.yml`)، `seo/keyword-map.csv` و`seo/keyword-groups.csv`.
## اختبارات
- جديد: `tests/core/*` (52)، `tests/routes/phase01.test.js` (29)، `tests/bridge/visibility-center.test.js` (8)، `tests/admin-center/rules-scores.test.mjs` (7)، `tests/lib/index-source.js` (قراءة index.html مفروداً).
- معدَّل بسبب التجزئة/SEO: `tests/winners/*` `tests/bridge/{dhmx,c7,blhh}*` `tests/routes/no-reload` `tiktok-relay/test/batmish*.js` `discord-bot/tests/*` (قراءة المصدر المفرود)، `tests/routes/routes-smoke.test.js` (الرابط القديم يتوحّد مع الأساسي)، `tests/bridge/ops-room.test.js` (9 مؤشرات + قسم أخطاء الواجهة).
## تقارير
`reports/phase01/*` (هذه الملفات) و`perf-baseline.json` و`perf-after.json`.

---

## إضافة: سلامة النقاط (S1/S2)
- جديد: `tiktok-relay/src/scoreService.js`، مسار `POST /score/win`، `config/scoreIntegrity` في القواعد، صندوق صادر وعلم `scoreEnforce` في الواجهة، اختباران جديدان. السلوك الافتراضي لم يتغير (المفتاح مغلق).
