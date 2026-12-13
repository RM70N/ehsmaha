# خريطة صيانة احسمها (مولَّدة تلقائياً)

> المصدر: `shared/routes.js` + مجلدات الميزات + `app/shell.html`. أعد التوليد: `node tools/gen-site-map.js`. لا تعدّل هذا الملف يدوياً.

**كيف تعمل البنية**: `app/shell.html` هيكل التطبيق + علامات `{{@include …}}` ← `node tools/split.js build` يولّد `index.html` (ملف النشر الوحيد للتطبيق). كل رابط ثابت له مجلد فيه `index.html` صغير (مولَّد) يحمّل نفس `index.html` ثم `shared/router.js` يفتح الوجهة بنفس الدالة التي يستدعيها الكرت. تعديل ميزة = تعديل ملفها في مجلدها ثم `build`.

| # | الاسم | المفتاح | الرابط الجديد | روابط قديمة | ملف المدخل | الماركب | المنطق | الستايل | اعتمادات |
|---|---|---|---|---|---|---|---|---|---|
| 1 | بروفايل اللاعب | `profile` | `/profile` | — | `profile/index.html` | `profile/profile.html` | `profile/profile.js` | `profile/profile.css` | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 2 | لوحة الفائزين | `leaderboard` | `/leaderboard` | — | `leaderboard/index.html` | `leaderboard/leaderboard.html` | داخل `app/shell.html` سطور 11411–30926 (كتلة مشتركة) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 3 | المستوى | `levels` | `/levels` | — | `levels/index.html` | `levels/levels.html` | داخل `app/shell.html` سطور 11411–30926 (كتلة مشتركة) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 4 | الإطارات | `frames` | `/frames` | — | `frames/index.html` | `frames/frames.html` | داخل `app/shell.html` سطور 11411–30926 (كتلة مشتركة) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 5 | الأسئلة الشائعة | `faq` | `/faq` | — | `faq/index.html` | `faq/faq.html` | دالة `show('faq')` من النواة (لا منطق خاص) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 6 | ألعاب فردية | `solo-home` | `/solo` | — | `solo/index.html` | `solo/solo.html` | دالة `show('solo-home')` من النواة (لا منطق خاص) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 7 | ألعاب الجماعة | `party-home` | `/party` | — | `party/index.html` | `party/party.html` | دالة `show('party-home')` من النواة (لا منطق خاص) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 8 | أحسمها (الأسئلة) | `ahsemha-home` | `/ahsemha` | — | `ahsemha/index.html` | `ahsemha/ahsemha.html` | دالة `show('ahsemha-home')` من النواة (لا منطق خاص) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 9 | مسابقة التوب 20 | `contest-top20` | `/top20` | — | `top20/index.html` | — | دالة `show('contest-top20')` من النواة (لا منطق خاص) | `top20/top20.css` | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 10 | وردل | `wordle` | `/wordle` | — | `wordle/index.html` | `wordle/wordle.html` | دالة `show('wordle-mode-select')` من النواة (لا منطق خاص) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 11 | جسر المصير | `bridge` | `/destiny-bridge` | — | `destiny-bridge/index.html` | `destiny-bridge/destiny-bridge.html` | دالة `show('bridge-setup')` من النواة (لا منطق خاص) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 12 | الدول | `cw` | `/country` | `/games/harb-al-duwal` | `country/index.html` | `country/country.html` | `country/country.js` | `country/country.css` | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 13 | اوجد الكلمة | `main` | `/find-word` | — | `find-word/index.html` | `find-word/find-word.html` | داخل `app/shell.html` سطور 11411–30926 (كتلة مشتركة) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 14 | خمّن الموضوع | `guessword` | `/guess-topic` | — | `guess-topic/index.html` | `guess-topic/guess-topic.html` | داخل `app/shell.html` سطور 11411–30926 (كتلة مشتركة) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 15 | المدفع البشري | `cannon` | `/cannon` | — | `cannon/index.html` | `cannon/cannon.html` | داخل `app/shell.html` ~سطر 57397 | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 16 | سباق الشات | `cr` | `/chat-race` | — | `chat-race/index.html` | `chat-race/chat-race.html` | `chat-race/chat-race.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 17 | التصويت بالإقصاء | `ev` | `/elimination-vote` | — | `elimination-vote/index.html` | `elimination-vote/elimination-vote.html` | `elimination-vote/elimination-vote.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 18 | القناص | `sniper` | `/sniper` | — | `sniper/index.html` | `sniper/sniper.html` | `sniper/sniper.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 19 | الزر المشحون | `battery` | `/charged-button` | — | `charged-button/index.html` | `charged-button/charged-button.html` | `charged-button/charged-button.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 20 | دائرة الإقصاء | `rou` | `/elimination-wheel` | — | `elimination-wheel/index.html` | `elimination-wheel/elimination-wheel.html` | `elimination-wheel/elimination-wheel.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 21 | لعبة التوقيت | `tmr` | `/timer` | — | `timer/index.html` | `timer/timer.html` | `timer/timer.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 22 | القنبلة المتحركة | `bomb` | `/bomb` | — | `bomb/index.html` | `bomb/bomb.html` | `bomb/bomb.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 23 | آخر حرف | `ll` | `/last-letter` | — | `last-letter/index.html` | `last-letter/last-letter.html` | `last-letter/last-letter.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 24 | من أنا؟ | `wai` | `/who-am-i` | — | `who-am-i/index.html` | `who-am-i/who-am-i.html` | `who-am-i/who-am-i.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 25 | عكس الكلمة | `rw` | `/reverse-word` | — | `reverse-word/index.html` | `reverse-word/reverse-word.html` | `reverse-word/reverse-word.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 26 | تخمين السعر | `pgs` | `/price-guess` | — | `price-guess/index.html` | `price-guess/price-guess.html` | `price-guess/price-guess.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 27 | سرقة التاج | `cs` | `/crown-steal` | — | `crown-steal/index.html` | `crown-steal/crown-steal.html` | `crown-steal/crown-steal.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 28 | ترتيب الحروف | `lsc` | `/letter-scramble` | — | `letter-scramble/index.html` | `letter-scramble/letter-scramble.html` | `letter-scramble/letter-scramble.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 29 | الصندوق العشوائي | `box` | `/random-box` | — | `random-box/index.html` | `random-box/random-box.html` | `random-box/random-box.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 30 | الكرسي المتحرك | `chairs` | `/chairs` | — | `chairs/index.html` | `chairs/chairs.html` | `chairs/chairs.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 31 | اعثر على الكورة | `findball` | `/findball` | — | `findball/index.html` | `findball/findball.html` | ملف مستقل مرتبط (انظر الاعتمادات) | `findball/findball.css` | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 32 | سباق الكلمات السريع | `wr` | `/word-race` | — | `word-race/index.html` | `word-race/word-race.html` | `word-race/word-race.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 33 | خمن الرسمة | `draw` | `/draw` | — | `draw/index.html` | `draw/draw.html` | `draw/draw.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 34 | شد الحبل | `tug` | `/tug` | — | `tug/index.html` | `tug/tug.html` | `tug/tug.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 35 | الضوء الأخضر · الضوء الأحمر | `rlgl` | `/red-light` | — | `red-light/index.html` | `red-light/red-light.html` | `red-light/red-light.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 36 | المتاهة | `maze` | `/maze` | — | `maze/index.html` | `maze/maze.html` | `maze/maze.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 37 | توب 10 | `tt10` | `/top10` | — | `top10/index.html` | `top10/top10.html` | `top10/top10.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 38 | الطريق الزجاجي | `glz` | `/glass-bridge` | — | `glass-bridge/index.html` | `glass-bridge/glass-bridge.html` | `glass-bridge/glass-bridge.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 39 | الأراضي البركانية | `volcanic-lands` | `/volcanic-lands` | — | `volcanic-lands/index.html` | `volcanic-lands/volcanic-lands.html` | `volcanic-lands/volcanic-lands.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 40 | مين بالصندوق؟ | `hz` | `/who-in-box` | — | `who-in-box/index.html` | `who-in-box/who-in-box.html` | `who-in-box/who-in-box.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 41 | خمن الصورة | `ig` | `/guess-image` | — | `guess-image/index.html` | `guess-image/guess-image.html` | `guess-image/guess-image.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 42 | الغرفة المظلمة | `roulette3d` | `/dark-room` | — | `dark-room/index.html` | `dark-room/dark-room.html` | `dark-room/dark-room.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 43 | إكس أو | `xo` | `/xo` | — | `xo/index.html` | `xo/xo.html` | `xo/xo.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 44 | اكذب عليّ | `ek` | `/lie-to-me` | — | `lie-to-me/index.html` | `lie-to-me/lie-to-me.html` | ملف مستقل مرتبط (انظر الاعتمادات) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 45 | الميزان | `almeezan` | `/scales` | — | `scales/index.html` | `scales/scales.html` | ملف مستقل مرتبط (انظر الاعتمادات) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 46 | وش تغيّر؟ | `wesh` | `/whats-changed` | — | `whats-changed/index.html` | `whats-changed/whats-changed.html` | ملف مستقل مرتبط (انظر الاعتمادات) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 47 | حلّها قبلي | `hq` | `/solve-before-me` | — | `solve-before-me/index.html` | `solve-before-me/solve-before-me.html` | ملف مستقل مرتبط (انظر الاعتمادات) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 48 | لا تطيّحه | `latatayeh` | `/dont-topple` | — | `dont-topple/index.html` | `dont-topple/dont-topple.html` | داخل `app/shell.html` ~سطر 54814 | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 49 | حرف النجاة | `harfnajat` | `/letter-survival` | — | `letter-survival/index.html` | `letter-survival/letter-survival.html` | داخل `app/shell.html` ~سطر 54969 | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 50 | رحلة الفضاء | `spaceodyssey` | `/space-odyssey` | — | `space-odyssey/index.html` | `space-odyssey/space-odyssey.html` | ملف مستقل مرتبط (انظر الاعتمادات) | `space-odyssey/space-odyssey.css` | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 51 | ركز باللون | `colorrush` | `/color-rush` | — | `color-rush/index.html` | `color-rush/color-rush.html` | داخل `app/shell.html` ~سطر 55147 | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 52 | انصب علي | `callcenter` | `/callcenter` | — | `callcenter/index.html` | `callcenter/callcenter.html` | داخل `app/shell.html` ~سطر 61850 | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 53 | لا تسمع كلامي | `dontlisten` | `/dont-listen` | — | `dont-listen/index.html` | `dont-listen/dont-listen.html` | داخل `app/shell.html` ~سطر 62009 | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 54 | تحدي الحرف الواحد | `oneletter` | `/one-letter` | — | `one-letter/index.html` | `one-letter/one-letter.html` | `one-letter/one-letter.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 55 | توقع الدولة | `guesscountry` | `/guess-country` | — | `guess-country/index.html` | `guess-country/guess-country.html` | `guess-country/guess-country.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 56 | لعبة التوقيت (فردي) | `timersolo` | `/solo-timer` | — | `solo-timer/index.html` | `solo-timer/solo-timer.html` | `solo-timer/solo-timer.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 57 | حفظ الأزرار | `memorybuttons` | `/memory-buttons` | — | `memory-buttons/index.html` | `memory-buttons/memory-buttons.html` | `memory-buttons/memory-buttons.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 58 | خمّن الموضوع (فردي) | `gwsolo` | `/solo-guess-topic` | — | `solo-guess-topic/index.html` | `solo-guess-topic/solo-guess-topic.html` | داخل `app/shell.html` سطور 11411–30926 (كتلة مشتركة) | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 59 | اعثر على الكورة (فردي) | `findballsolo` | `/solo-findball` | — | `solo-findball/index.html` | `solo-findball/solo-findball.html` | `solo-findball/solo-findball.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 60 | وصف الشخصية | `describechar` | `/describe-character` | — | `describe-character/index.html` | `describe-character/describe-character.html` | `describe-character/describe-character.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 61 | الدول (جماعي) | `countrywarparty` | `/country-party` | — | `country-party/index.html` | `country-party/country-party.html` | `country-party/country-party.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 62 | أسرع جواب | `fastans` | `/fast-answer` | — | `fast-answer/index.html` | `fast-answer/fast-answer.html` | `fast-answer/fast-answer.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 63 | خمن الرسمة (جماعي) | `pdraw` | `/party-draw` | — | `party-draw/index.html` | `party-draw/party-draw.html` | `party-draw/party-draw.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 64 | توب 10 (جماعي) | `ptop10` | `/party-top10` | — | `party-top10/index.html` | `party-top10/party-top10.html` | `party-top10/party-top10.js` | داخل الهيكل | النواة المشتركة (show/auth/ترحيل الأحداث) |
| 65 | خمن الدولة | `flagguess` | `/flag-guess` | — | `flag-guess/index.html` | `flag-guess/flag-guess.html` | `flag-guess/flag-guess.js` | `flag-guess/flag-guess.css` | النواة المشتركة (show/auth/ترحيل الأحداث) |

## صفحات خارجية مستقلة أصلاً (لم تُغيَّر)

| المفتاح | المسار |
|---|---|
| `جمعاتنا` | `/jam3atna/` |
| `LIA` | `/lia/` |
| `العمليات` | `/ops/` |
| `ساباثون` | `/subathon/` |
| `تطبيق ويندوز` | `/windows-app/` |
| `من نحن` | `/about-experience/` |
