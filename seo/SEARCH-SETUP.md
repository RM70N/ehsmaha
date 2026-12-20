# دليل ربط احسمها بمحركات البحث (Google وBing وIndexNow)

> يُنفَّذ **بعد النشر** على `https://ehsmaha.com`. لا شيء هنا يتطلب تغيير كود؛ كل القيم في `seo/search-engines.json`.

## 1) ما الذي ينشره الموقع على الجذر (يُولَّد من `node tools/build-routes.js`)
| الملف | الغرض |
|---|---|
| `/robots.txt` | يسمح لكل الصفحات العامة؛ **مجموعة بحث/استشهاد** (Googlebot، Bingbot، OAI-SearchBot، ChatGPT-User، PerplexityBot، Perplexity-User، Claude-SearchBot، Claude-User، Applebot، DuckDuckBot) مسموحة دائماً، و**مجموعة تدريب** (GPTBot، ClaudeBot، Google-Extended، Applebot-Extended، CCBot، Meta-ExternalAgent) تتبع `aiTraining`. |
| `/sitemap.xml` | 71 رابطاً (حد الخريطة الواحدة 50,000 فلا حاجة لخرائط فرعية؛ `check-links` يفشل إن تجاوزنا الحد فيلزم عندها sitemap index). |
| `/llms.txt` | تعريف مختصر وروابط الصفحات الرسمية للذكاء الاصطناعي (اختياري، لا يضمن استشهاداً). |
| `/<مفتاح>.txt` | مفتاح IndexNow (`bfa18e687821233d4468e53c4f7a3c22.txt`). |
| `/google….html` / `/BingSiteAuth.xml` | إثبات الملكية — **تُنشأ فقط عند تعبئة الإعداد** (أدناه). |
| Meta/Canonical/OG/Twitter/JSON-LD | داخل كل صفحة (Organization، WebSite، FAQPage، BreadcrumbList، VideoGame/ItemList…)، والروابط الرسمية `sameAs` = tiktok/instagram `@ehsmaha7`. |

## 2) فصل البحث عن تدريب النماذج
في `seo/search-engines.json`: `"aiTraining": "allow"` (قرارك الحالي) أو `"disallow"`.
- `disallow` يمنع **فقط** روبوتات التدريب. الظهور في Google/Bing/ChatGPT Search/Perplexity/Claude/Apple **لا يتأثر**.
- ملاحظة: منع `Google-Extended` لا يؤثر على فهرسة Google Search ولا على ظهور AI Overviews.
- بعد التغيير: `node tools/build-routes.js && node tests/seo/search-files.test.js` ثم ادمج/انشر.

## 3) Google Search Console
**الأفضل: خاصية «النطاق»** (تغطي www وhttp/https كلها):
1. search.google.com/search-console ← إضافة خاصية ← **النطاق** ← `ehsmaha.com`.
2. أضف سجل **TXT** في DNS النطاق عند مزوّد الدومين بالقيمة التي تعرضها Google، ثم «تحقق». (لا يحتاج أي تغيير في الموقع.)

**بديل: «بادئة الرابط»** `https://ehsmaha.com/` بطريقة ملف HTML:
1. نزّل الاسم والمحتوى الذي تعرضه Google، وضعهما في `seo/search-engines.json` → `google.htmlFileName` و`google.htmlFileContent`.
2. `node tools/build-routes.js` ← commit ← انشر ← اضغط «تحقق».

بعد التحقق:
- **Sitemaps** ← أضف `sitemap.xml` ← يجب أن تظهر «تم بنجاح» و71 رابطاً.
- **فحص عنوان URL** للصفحة الرئيسية و`/streamer-games` و`/faq` ← «طلب فهرسة».
- راقب تقرير «الصفحات» (سبب عدم الفهرسة) و«تجربة الصفحة/Core Web Vitals». لا تتوقع نتائج فورية؛ الفهرسة تأخذ أياماً إلى أسابيع.

## 4) Bing Webmaster Tools
**الأسهل:** bing.com/webmasters ← «استيراد من Google Search Console» (يتحقق ويجلب الخرائط).
**يدوياً:** أضف الموقع ← اختر «ملف XML» ← انسخ الرمز داخل `<user>` إلى `seo/search-engines.json` → `bing.xmlAuthCode` ← `node tools/build-routes.js` ← انشر ← تحقق ← أرسل `sitemap.xml`.
(Bing Webmaster هو ما يغذّي أيضاً جزءاً من ChatGPT Search وCopilot، فتفعيله مهم للظهور عندهم.)

## 5) IndexNow (Bing وYandex وNaver وغيرهم؛ Google لا يدعمه)
- المفتاح ثابت ومنشور تلقائياً مع كل نشر. للتجربة بلا شبكة: `node tools/indexnow.js`.
- تلقائياً بعد كل نشر: أنشئ **متغير مستودع** `INDEXNOW_ENABLED = true` (Settings → Secrets and variables → Actions → Variables). الـworkflow (`.github/workflows/indexnow.yml`) ينتظر ظهور ملف المفتاح على النطاق ثم يرسل الروابط. لا أسرار مطلوبة.
- يدوياً: `node tools/indexnow.js --submit` (من جهاز يصل إلى api.indexnow.org بعد النشر).

## 6) فحوصات قبل وبعد كل نشر
- قبل: `node tools/split.js check && node tools/build-routes.js --check && node tools/check-seo.js && node tools/check-links.js` (يشغّلها `pages.yml` تلقائياً، وبعد التجميع على `_site` نفسه).
- بعد النشر (يدوياً): افتح `https://ehsmaha.com/robots.txt` و`/sitemap.xml` و`/llms.txt` و`/<مفتاح>.txt`؛ جرّب اختبار النتائج المنسّقة (Rich Results Test) لـ`/faq` والرئيسية.
- ما لا يمكن ضمانه من طرفنا: ترتيب «أول نتائج Google» أو الاستشهاد في إجابات الذكاء الاصطناعي؛ نضمن فقط أن المحتوى قابل للزحف والفهم والاستشهاد.
