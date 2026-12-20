# المرحلة الثانية — خطة التراجع

1. **الموقع**: git — الفرع `phase-02-experience` فوق `c1f5fb6`؛ التراجع = `git revert` لدمج المرحلة (squash واحد على main) أو إعادة نشر commit `999772a` (دمج المرحلة الأولى على main). نسخ ZIP: `EHSMAHA-BEFORE-ELITE-UI-INTEGRATION.zip` (قبل دمج التصاميم)، و`backup/ehsmaha-pre-phase02-c1f5fb6.tar.gz` (قبل المرحلة الثانية).
2. **القواعد**: تراجع بنشر نسخة `firestore.rules`/`database.rules.json` من `c1f5fb6`. كل الإضافات مجموعات جديدة، فلا بيانات قديمة تتأثر. بعد التراجع تتوقف الميزات الجديدة (قوائم/دعم/إنجازات/تصنيف زمني) وتظهر رسائل خطأ في صفحاتها فقط.
3. **البيانات الجديدة**: يمكن تركها (غير مؤذية) أو حذفها من الكونسول: `achievementDefs`, `userAchievements`, `playerStats`, `leaderboardBaselines`, `config/rankings`, `playlists`, `playlistSessions`, `config/playlists`, `supportTickets`, `supportLimits`, `supportNotes`. لا تمس `levels`, `leaderboards`, `users`, `feedback`.
4. **RTDB**: إزالة قاعدة قراءة `opsSessions` بالـuid وفهرس `uid` (الحقول `peak/avgP/parts` الإضافية في الجلسات لا تؤثر).
5. **ميزة واحدة**: كل مشروع في commit/مسار مستقل (انظر CHANGELOG)، فيمكن `git revert` لمشروع بعينه؛ صفحات الدعم/القوائم/الإحصائيات/الإنجازات كسولة وغير مرتبطة بالرئيسية عدا بنود القائمة الجانبية.
6. **ملاحظة**: «اقتراح أو مشكلة واجهتني» القديمة حُذفت بطلبك؛ التراجع عن الدعم يعيدها بالـrevert لـcommit الحذف `82cba1d` مع commit الدعم.
7. بعد أي تراجع: `node tools/split.js build && node tools/build-routes.js && bash /tmp/mksite.sh` ثم `split check` و`build-routes --check` و`check-seo` و`check-links`.
