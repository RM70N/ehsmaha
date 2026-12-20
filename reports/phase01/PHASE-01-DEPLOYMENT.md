# PHASE-01 — طريقة النشر والتشغيل

**لم يُنشر شيء.** كل العمل على فرع التطوير `ccr-e8f375a6-t34xuo`. النشر يحتاج موافقتك الصريحة («ارفع وادمج وانشر»).

## بيئة النشر الفعلية (من الأدلة)
- الموقع: **GitHub Pages** (`CNAME` = `ehsmaha.com`، `.github/workflows/pages.yml` يجمّع `_site` بقائمة `cp` صريحة ويرفعه). `netlify.toml` و`_redirects` موجودان لكن لا يظهر منهما نشر فعّال.
- الخوادم (`tiktok-relay`، `tiktok-server`، `discord-bot`): **Render**، لا علاقة لها بالموقع الثابت. ⚠ خدمة `ehsmaha-piratetok-bridge` على Render مرتبطة بنشر تلقائي من **فرع التطوير نفسه** (`ccr-e8f375a6-t34xuo`)؛ أي `push` للفرع يعيد نشر الجسر ويقطع البثوث الجارية لحظة إعادة التشغيل. لذلك لم أدفع شيئاً.

## ما تغيّر بالنشر (`pages.yml`)
1. مسارات تشغيل المسار: `tools/seo-pages.js` و`tools/keep-prev-chunks.js` و`robots.txt` و`sitemap.xml` و`llms.txt` و`og-image.png`.
2. بوابة جودة جديدة قبل التجميع: `node tools/check-seo.js` (بجانب `split.js check` و`build-routes.js --check`) — يفشل النشر عند عنوان/وصف/canonical/خريطة/JSON-LD معيب.
3. خطوة جديدة «Keep previous chunks» بعد توليد manifest التطبيق: تبقي أجزاء `assets/chunks` المنشورة حالياً (جيل واحد) حتى لا ينكسر زائر لديه `index.html` قديم مخزَّن؛ تتجاهل أي فشل.
4. `assets/chunks/*` تُنسخ ضمن `cp -r assets` الموجود أصلاً. `index.html` المولَّد مع أجزائه **يُلتزم بهما معاً** (`split check` يفشل إن اختلفا).
5. **لا تُنشر** `tests/` ولا `reports/` ولا `seo/` ولا `tools/`: قائمة `cp` بـ`pages.yml` صريحة ولا تشملها (راجع `_site` بعد التجميع).

## قبل النشر (قائمة المالك)
- [ ] راجع نص صفحة **ميدان الغبار** في `shared/seo.js` (كتبتُه من قواعد اللعبة).
- [x] المجانية والأصل السعودي وجميع الأجهزة وعدم منع أي ذكاء اصطناعي: أكدها المالك وطُبّقت.
- [x] الحسابات الرسمية بـ`sameAs` (tiktok/instagram @ehsmaha7): أكدها المالك.
- [ ] قرار الثغرتين S1/S2 (انظر DATABASE) — لا تُنشر معالجة لهما بهذه المرحلة.
- [ ] شغّل `node tools/split.js check && node tools/build-routes.js --check && node tools/check-seo.js`.
- [ ] بعد أول نشر: افتح `/sitemap.xml` و`/robots.txt` و`/llms.txt`، وجرّب `/country/` و`/games/harb-al-duwal/` و`/?r=cw`.

## بعد النشر (يحتاج صلاحيات حسابك — لم يُنفَّذ)
1. إضافة الموقع بـGoogle Search Console والتحقق، وإرسال `https://ehsmaha.com/sitemap.xml`؛ نفس الشيء في Bing Webmaster Tools؛ IndexNow للصفحات المحدّثة.
2. فحص الصفحات الفعلية بـ"URL Inspection"، ومراقبة: الصفحات المفهرسة، الـcanonical الذي اختاره Google، Soft 404، CTR.
3. مقارنة بعد 28 يوماً بالفترة السابقة ثم 90 يوماً (النقرات، الظهور، CTR، الصفحات المفهرسة، بدء الألعاب من العضوي)، مع فصل استعلامات «احسمها/EHSMAHA» عن العامة. قياس زيارات الإحالة من محركات الإجابة وأسئلة اختبار ثابتة بتاريخ.
4. **لوحة المالك → الأنظمة والمراقبة → مركز الظهور الرقمي**: زر «افحص الآن» يتحقق من الصفحات المنشورة.
5. **زر «تحديث الصفحة» للجميع** (سياسة الريفرش المنشورة سابقاً): بعد هذا النشر الأول لا حاجة لضغطه؛ التابات المفتوحة تبقى على نسختها حتى يعيد صاحبها التحميل.

## تشغيل الاختبارات
```
node tools/split.js check && node tools/build-routes.js --check && node tools/check-seo.js
bash <نفس خطوات pages.yml> → _site
node tests/routes/<اسم>.test.js _site     # acceptance, router-behavior, phase01, dust-arena, no-reload, …
node tests/seo/seo.test.js _site
node tests/core/game-core.test.js && node tests/core/health-monitor.test.js
node tests/bridge/ops-room.test.js && node tests/bridge/visibility-center.test.js
(cd tiktok-relay && node --test test/*.test.js) ; (cd tiktok-server && npm test)
node tools/measure-load.js _site out.json          # قياس تحميل (EHS_CACHE=1 لمحاكاة الكاش)
```
اختبار القواعد: `firebase-tools` على مُحاكٍ (انظر DATABASE) — `/tmp/fbemu` ليس جزءاً من المشروع.

---

## خطوات تشغيل إصلاح S1/S2 (بعد موافقتك على النشر)

نشر الكود والقواعد **وحدهما لا يغيّران السلوك** (المفتاح مغلق افتراضياً). بالترتيب:
1. نشر `firestore.rules` (آمن: بلا مستند `config/scoreIntegrity` تبقى القواعد القديمة فعلياً).
2. ضبط `FIREBASE_SERVICE_ACCOUNT` على خدمة الجسر التي يستعملها الموقع (حالياً `ehsmaha-zuao` بلا حساب خدمة) ثم نشر الجسر؛ تحقق: `POST /score/win` بلا توكن يعيد 401 وليس 503.
3. نشر الواجهة؛ راقب «أخطاء الواجهة» في غرفة العمليات.
4. كمالك: اكتب `config/scoreIntegrity` = `{enforce:true}` (مستند واحد). جرّب فوزاً حقيقياً وتأكد أن `leaderboards/{ستريمر}` يزيد.
5. **تراجع فوري:** اكتب `{enforce:false}` — تعود القواعد والواجهة للسلوك القديم خلال ثوانٍ دون نشر.

---

## ملاحظة نشر
النشر الأول لهذه الحزمة تم مع وسم تخطّي نشر Render حتى لا يُعاد تشغيل الجسر أثناء وجود بثوث نشطة؛ كود الجسر الجديد (`/score/win`) يُنشر لاحقاً في نافذة بلا بثوث.
