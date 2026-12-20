# PHASE-01 — تقرير SEO (تقني + على الصفحة)

> لا ضمان لمركز ولا لفهرسة ولا لظهور في أي إجابة. كل ما هنا تغييرات قابلة للتحقق في ملفات الموقع؛ **أثرها على الترتيب لم يُقَس** (لا وصول لـSearch Console/Bing ولا بيانات بحث).

## 1) ما طُبِّق
**حزمة SEO التي سلّمتها (دُمجت كما هي بلا إعادة كتابة):** `source-changes.patch` + `shared/seo.js` + `tools/seo-pages.js` + `tools/check-seo.js` + `tests/seo/seo.test.js` + `og-image.png`. انطبق الـpatch على الفرع الحالي بلا تعارضات. ما يفعله (من الملفات نفسها):
- **حذف `meta keywords`** من المصدر والناتج (`app/shell.html` و`index.html`: 0 اليوم، كانت 1) واستبدال العنوان/الوصف/OG/Twitter بنص جديد من مصدر واحد `shared/seo.js`؛ حذف كتل JSON-LD القديمة من الرئيسية وبناء `@graph` بمعرّفات `@id` مستقرة.
- **صفحات تعريف ثابتة لكل مسار عام** (68 صفحة مفهرسة من الحزمة + صفحتا دليل أضفتهما = 70، مولَّدة بـ`tools/build-routes.js`): `<title>` وH1 ووصف وcanonical مطلق وOG/Twitter وBreadcrumbList وVideoGame (للألعاب) ومحتوى HTML أولي (تعريف، طريقة البدء، شرط الفوز، مثال، ألعاب قريبة) **قبل تنفيذ JavaScript**. الزائر يبقى على صفحة التعريف؛ المسجّل دخوله أو من يضغط «العب الآن» (`?go=1`) يُحمَّل له التطبيق على نفس الرابط (`document.write`) كالسابق.
- `shared/router.js`: يحدّث العنوان والوصف وcanonical وOG وJSON-LD عند التنقل الداخلي/الرجوع/العودة للرئيسية.
- **`/streamer-games/`** صفحة دليل عامة واحدة تعرض ألعاب البث مصنّفة بأمثلة وطريقة البدء.
- 23 رابط `/games/<slug>/` القديم (FAQ) صارت صفحات توافق خفيفة بـcanonical للوجهة الصحيحة؛ المسارات القديمة لا تدخل الخريطة.
- `sitemap.xml` (69 رابطاً: 68 + `/jam3atna/`) و`robots.txt` (`Allow: /` للجميع + سماح صريح لروبوتات الذكاء الاصطناعي المعروفة + سطر Sitemap — قرار المالك) و`og-image.png` (1200×630 حقيقية).
- الصفحات الخاصة (`/profile` `/leaderboard` `/levels` `/frames`…): `noindex` بلا canonical ومستبعدة من الخريطة.
- `pages.yml`: يشغّل `node tools/check-seo.js` كبوابة جودة قبل النشر؛ `assemble-routes.js` ينسخ ملفات الزحف/الصورة.

**ما أضفته أنا فوق الحزمة:**
1. **صفحة ميدان الغبار** (`dustarena`) في `shared/seo.js` — لعبة أُضيفت بعد إعداد حزمتك فرفضها `check-seo.js` (كان لازماً تصنيفها). كتبتُ نصها من قواعد اللعبة الفعلية في هذه النسخة (انضمام بكلمة، حتى 20 مشاركاً، مواجهات إقصائية، يظهر رقم وأول من يكتبه صحيحاً يتأهل، محاولة واحدة لكل متنافس، مهلة 12 ثانية افتراضياً، وضع مواجهة فردية)، وأضفتها لدليل ألعاب البث وصفحات «ألعاب قريبة». **يُراجع نصها قبل النشر.**
2. سؤالان جديدان بـ`/faq` (النقاط، الانقطاع/استعادة ميدان الغبار) بنص يطابق `SEO.FAQ` وصفحة الأسئلة المعروضة (بوابة `check-seo.js` تفرض التطابق). `UPDATED` صار `2026-12-19`.
3. **`llms.txt`** مولَّد من نفس `shared/seo.js` (انظر GEO).
4. `seo/keyword-map.csv` (خريطتك + صف ميدان الغبار) و`seo/keyword-groups.csv` (مجموعات الكلمات: Brand/Primary/Commercial/Informational/Transactional/Long-Tail/Regional/English، **كلها «مرشح للاختبار»: لا أحجام بحث ولا صعوبة ولا ترتيب مختلق**). ليست ضمن النشر وليست `meta keywords`.
5. **دليلان عامّان** `/guide/start/` و`/guide/connection/` (انظر AEO) — بتعديل بسيط على `tools/seo-pages.js` و`build-routes.js` و`check-seo.js` (دعم صفحات الأدلة).
6. **مركز الظهور الرقمي** بلوحة المالك (`owner-studio/ops-visibility.js`): يفحص الصفحات المنشورة فعلاً (عنوان/وصف/canonical/H1/JSON-LD/OG/تكرار) ويعرض «غير متاح» لأداء البحث.

## 2) النتائج المقاسة
| الفحص | النتيجة |
|---|---|
| `node tools/check-seo.js` | OK: 70 مفهرسة، 71 بالخريطة (68/69 للحزمة + دليلان) |
| `tests/seo/seo.test.js _site` (HTML بلا JS، التنقل الداخلي، المسجّل/الزائر، `/country` و`/games/harb-al-duwal` و`/?r=cw`، 23 رابط قديم، 404، جوال 360/1280) | **22/22** |
| بناء ثابت: `split.js build` ثم `build-routes.js` مرتين، `status` متطابق | نعم |
| axe-core 4.10.2 (WCAG 2/2.1/2.2 A+AA) على `/` و`/streamer-games/` و`/faq/` و`/chat-race/` و`/flag-guess/` و`/solo/` و`/party/` و`/wordle/` و`/jam3atna/` و`/dust-arena/` (جوال 390، زائر) | 0 مخالفات (الفحص الآلي يغطي جزءاً من WCAG فقط) |
| `tests/bridge/visibility-center.test.js` (مركز الظهور) | 8/8 |

## 3) حدود وأمور معلّقة (بصراحة)
- **لم أنشر** ولم أُرسل الخريطة لأي محرك (يحتاج حساب المالك: Google Search Console وBing Webmaster Tools وIndexNow). لم أختبر Rich Results Test ولا Schema Validator (أدوات خارجية؛ تحقّقتُ فقط أن JSON-LD يُحلَّل).
- **حالة HTTP:** GitHub Pages يردّ بـ`404.html` (نسخة index.html) بحالة 404 للمسارات المجهولة؛ لا يمكن تحويل 301 خادمياً (صفحات التوافق بديل موثّق). لا ادّعاء بإصلاح الحالة عبر JavaScript.
- `/jam3atna/` ضمن الخريطة وصفحته (تطبيق مستقل) **بلا H1 ثابت** — يلتقطه مركز الظهور كمشكلة؛ لم ألمس صفحة تلك اللعبة. بند للمالك.
- الصفحة الرئيسية بها 22 `<h1>` في DOM (صفحات التطبيق المخفية)؛ H1 الظاهر للزائر واحد. أبقيتها كما هي.
- لم أقس Core Web Vitals ميدانياً (INP/LCP عند المئين 75)؛ فقط محاكي مخبري (انظر PERFORMANCE).
- كل نصوص الصفحات الحالية (غير ميدان الغبار) من حزمتك ولم أراجع صحة كل ادّعاء فيها لعبةً لعبة؛ التحقق من القواعد مسؤولية مراجعتك (الحزمة نفسها تقول إنها «مأخوذة من شاشات الإعداد»).

---

## حزمة النشر لملفات الظهور (SEO/AEO/GEO) — جاهزة، غير منشورة

| البند | الملف | الحالة |
|---|---|---|
| robots.txt | `tools/build-routes.js` ← `/robots.txt` | مفصول: روبوتات بحث/استشهاد (مسموحة دائماً) ≠ روبوتات تدريب (تتبع `aiTraining` في `seo/search-engines.json`، الافتراضي allow حسب قرارك) |
| sitemap.xml | `/sitemap.xml` | 71 رابطاً من مصدر واحد (`shared/seo.js`)؛ لا حاجة لخرائط فرعية (الحد 50,000) والفحص يفشل إن لزم |
| llms.txt | `/llms.txt` | يُولَّد من نفس المصدر، كل رابط فيه مفحوص |
| Meta/Canonical/OG/Twitter/JSON-LD | داخل كل صفحة (`tools/seo-pages.js`) | يفحصها `check-seo.js`: عنوان/وصف/canonical فريدة، صورة المشاركة موجودة، JSON-LD صالح |
| فحص الروابط والمعلومات | `tools/check-links.js` (جديد) | الخريطة↔الملفات، lastmod، robots، llms، IndexNow، `sameAs` الرسمية، FAQPage ↔ الأسئلة المعروضة، https فقط |
| GitHub Actions | `.github/workflows/pages.yml` | فحص المصدر ثم فحص `_site` المجمَّع، والتأكد من وجود robots/sitemap/llms/CNAME على الجذر قبل الرفع؛ مسارات المشغِّل تشمل ملفات الإثبات والإعداد |
| IndexNow | `tools/indexnow.js` + `.github/workflows/indexnow.yml` + مفتاح على الجذر | الـworkflow **معطّل** حتى تنشئ متغير المستودع `INDEXNOW_ENABLED=true`؛ لا أسرار |
| إثبات الملكية | `seo/search-engines.json` + `seo/SEARCH-SETUP.md` | Google: DNS TXT (موصى به) أو ملف HTML من الإعداد؛ Bing: استيراد من GSC أو `BingSiteAuth.xml` من الإعداد. الملفات تُولَّد فقط عند تعبئتها |

**ما يحتاج منك:** رموز التحقق (من حسابات Google وBing الخاصة بك) وإضافة سجل DNS؛ لا يمكنني إنشاؤها. خطوات التنفيذ كاملة في `seo/SEARCH-SETUP.md`.
**اختبارات:** `tests/seo/search-files.test.js` 22/22 (يشمل تبديل `aiTraining` إلى disallow والتأكد أن روبوتات البحث تبقى مسموحة)، `check-links` على المصدر وعلى `_site`، واختبارات سلبية يدوية (robots يمنع Googlebot، lastmod خاطئ، مفتاح IndexNow لا يطابق) كلها تُكتشف.
**لم يُختبر:** إرسال IndexNow الفعلي (يتطلب النطاق الحي)، وربط GSC/Bing (حساباتك).
