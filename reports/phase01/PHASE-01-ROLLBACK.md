# PHASE-01 — طريقة التراجع

| ما تريد التراجع عنه | الطريقة |
|---|---|
| **كل المرحلة** (قبل النشر) | `git reset --hard d8fb745` على فرع التطوير (لم يُدفع شيء). أو فك النسخة الاحتياطية `scratchpad/phase1/backup/ehsmaha-pre-phase01-d8fb745.tar.gz` (فيها `ORIGINAL-FILES.sha256` لـ1258 ملفاً للمقارنة). |
| **كل المرحلة** (بعد النشر) | `git revert <commit الدمج>` على `main` (يُعيد النشر تلقائياً). لا يوجد تغيير ببيانات الإنتاج يحتاج عكساً. |
| **تجزئة الأجزاء فقط** | `EHS_NO_CHUNKS=1 node tools/split.js build` ثم `node tools/build-routes.js` ثم commit: يعود `index.html` مضمَّناً بالكامل ويُحذف `assets/chunks/*` تلقائياً. (على CI عرّف `EHS_NO_CHUNKS=1` أيضاً لخطوة `split check`.) |
| **حجب تكرار النتائج** | بلا نشر: `localStorage['ehs_dup_guard_off']='1'` على المتصفح؛ أو احذف استدعاء `ehsResultIsDuplicate` من أول `recordWin` بـ`app/shell.html`. |
| **مراقب الأخطاء** | بلا نشر: `localStorage['ehs_ops_off']='1'`؛ أو أزل كتلة `shared/health-monitor.js` من `app/shell.html`. السجلات المكتوبة: `fsMirror/clientErrorLog/*` (يحذفها المالك بزر «تنظيف»، أو من لوحة Firebase). |
| **استعادة ميدان الغبار** | `localStorage['ehs_core_off']='1'` أو احذف دوال `saveSnap/restoreSnap` من `dust-arena/dust-arena.js`. |
| **SEO** | تعديلات SEO داخل الالتزام الأخير على الفرع (`git log -1`، عنوانه «المرحلة 1: SEO/AEO/GEO…») مع بنود أخرى (llms وغرفة الظهور…)، فلا `git revert` منفرد نظيف؛ استعمل `git checkout d8fb745 -- <الملفات>` للملفات التي تخص SEO: `shared/seo.js shared/router.js shared/routes.js tools/seo-pages.js tools/check-seo.js tools/build-routes.js tools/assemble-routes.js faq/faq.html home/home.html robots.txt sitemap.xml llms.txt og-image.png` + المداخل المولَّدة (`node tools/build-routes.js`) وأعد بناء `index.html`. سيعود `meta keywords` القديم ولا صفحات تعريف. |
| **مركز الظهور الرقمي / قسم أخطاء الواجهة** | أزل `ops-visibility.js` وسطره بـ`owner-studio/index.html`؛ واحذف `cerrPanel` ومؤشره من `ops-room.js`. |

بيانات المستخدمين: **لم يُمسّ أي سجل بقاعدة الإنتاج** (لا ترحيل، لا قواعد، لا فهارس). مراقب الأخطاء يكتب فقط في مسار سجلات جديد.
