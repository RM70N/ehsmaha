/*
 * سجل مسارات احسمها — مصدر واحد لكل صفحة ولعبة.
 * يُستخدم في: shared/router.js (داخل الموقع)، وtools/build-routes.js (يولّد <المسار>/index.html لكل مسار).
 *
 * الحقول:
 *   key     المفتاح الداخلي (لا يتغيّر: مثل countrywar يبقى cw كما هو بالبيانات المخزّنة)
 *   path    الرابط النهائي  /country
 *   name    الاسم الظاهر
 *   kind    page | game
 *   open    اسم الدالة العامة التي تفتح الصفحة/اللعبة (نفس ما يستدعيه الكرت أو الزر الحالي)
 *   page    مفتاح صفحة show() لصفحة الدخول (لمزامنة الرابط عند التنقل داخل الموقع)
 *   legacy  روابط قديمة تفتح نفس الوجهة
 *   section solo | streamer | party | site
 */
(function (root) {
  var G = function (key, path, name, open, page, section, legacy) { return { key: key, path: path, name: name, kind: 'game', open: open, page: page, section: section || 'streamer', legacy: legacy || [] }; };
  var P = function (key, path, name, open, page, legacy) { return { key: key, path: path, name: name, kind: 'page', open: open, page: page, section: 'site', legacy: legacy || [] }; };
  var ROUTES = [
    // ===== صفحات الموقع =====
    P('profile', '/profile', 'بروفايل اللاعب', 'profileOpen', 'profile'),
    P('leaderboard', '/leaderboard', 'لوحة الفائزين', 'leaderboardOpen', 'leaderboard'),
    P('levels', '/levels', 'المستوى', 'levelsOpen', 'levels'),
    P('frames', '/frames', 'الإطارات', 'framesOpen', 'frames'),
    P('faq', '/faq', 'الأسئلة الشائعة', null, 'faq'),
    Object.assign(P('solo-home', '/solo', 'ألعاب فردية', null, 'solo-home'), { assets: ['solo-art.js'] }),
    Object.assign(P('party-home', '/party', 'ألعاب الجماعة', null, 'party-home'), { assets: ['party-art.js'] }),
    P('ahsemha-home', '/ahsemha', 'أحسمها (الأسئلة)', null, 'ahsemha-home'),
    P('contest-top20', '/top20', 'مسابقة التوب 20', null, 'contest-top20'),
    P('wordle', '/wordle', 'وردل', null, 'wordle-mode-select'),
    P('bridge', '/destiny-bridge', 'جسر المصير', null, 'bridge-setup'),
    // ===== ألعاب الستريمر =====
    G('cw', '/country', 'الدول', 'goSetupCountryWar', 'setup-countrywar', 'streamer', ['/games/harb-al-duwal']),
    G('main', '/find-word', 'اوجد الكلمة', 'goSetup', 'setup'),
    G('guessword', '/guess-topic', 'خمّن الموضوع', 'goSetupGuessWord', 'setup-guessword'),
    G('cannon', '/cannon', 'المدفع البشري', 'goSetupCannon', 'setup-cannon'),
    G('cr', '/chat-race', 'سباق الشات', 'goSetupCr', 'setup-cr'),
    G('ev', '/elimination-vote', 'التصويت بالإقصاء', 'goSetupEv', 'setup-ev'),
    G('sniper', '/sniper', 'القناص', 'goSetupSniper', 'setup-sniper'),
    G('battery', '/charged-button', 'الزر المشحون', 'goSetupBattery', 'setup-battery'),
    G('rou', '/elimination-wheel', 'دائرة الإقصاء', 'goSetupRoulette', 'setup-roulette'),
    G('tmr', '/timer', 'لعبة التوقيت', 'goSetupTimer', 'setup-timer'),
    G('bomb', '/bomb', 'القنبلة المتحركة', 'goSetupBomb', 'setup-bomb'),
    G('ll', '/last-letter', 'آخر حرف', 'goSetupLastLetter', 'setup-lastletter'),
    G('wai', '/who-am-i', 'من أنا؟', 'goSetupWhoAmI', 'setup-whoami'),
    G('rw', '/reverse-word', 'عكس الكلمة', 'goSetupReverseWord', 'setup-reverseword'),
    G('pgs', '/price-guess', 'تخمين السعر', 'goSetupPriceGuess', 'setup-priceguess'),
    G('cs', '/crown-steal', 'سرقة التاج', 'goSetupCrownSteal', 'setup-crownsteal'),
    G('lsc', '/letter-scramble', 'ترتيب الحروف', 'goSetupLetterScramble', 'setup-letterscramble'),
    G('box', '/random-box', 'الصندوق العشوائي', 'goSetupBox', 'setup-box'),
    G('chairs', '/chairs', 'الكرسي المتحرك', 'goSetupChairs', 'setup-chairs'),
    G('findball', '/findball', 'اعثر على الكورة', 'goSetupFindball', 'findball'),
    G('wr', '/word-race', 'سباق الكلمات السريع', 'goSetupWordRace', 'setup-wordrace'),
    G('draw', '/draw', 'خمن الرسمة', 'goSetupDraw', 'setup-draw'),
    G('tug', '/tug', 'شد الحبل', 'goSetupTug', 'setup-tug'),
    G('rlgl', '/red-light', 'الضوء الأخضر · الضوء الأحمر', 'goSetupRlgl', 'setup-rlgl'),
    G('maze', '/maze', 'المتاهة', 'goSetupMz', 'setup-maze'),
    G('tt10', '/top10', 'توب 10', 'goSetupTT10', 'setup-tt10'),
    G('glz', '/glass-bridge', 'الطريق الزجاجي', 'goSetupGlz', 'setup-glz'),
    G('volcanic-lands', '/volcanic-lands', 'الأراضي البركانية', 'goSetupVolcanicLands', 'setup-volcanic-lands'),
    G('hz', '/who-in-box', 'مين بالصندوق؟', 'goSetupHz', 'setup-hz'),
    G('ig', '/guess-image', 'خمن الصورة', 'goSetupIG', 'setup-ig'),
    G('roulette3d', '/dark-room', 'الغرفة المظلمة', 'goSetupRoulette3d', 'setup-roulette3d'),
    G('xo', '/xo', 'إكس أو', 'goSetupXo', 'setup-xo'),
    G('ek', '/lie-to-me', 'اكذب عليّ', 'goSetupEk', 'setup-ek'),
    G('almeezan', '/scales', 'الميزان', 'goSetupAlmeezan', 'setup-almeezan'),
    G('wesh', '/whats-changed', 'وش تغيّر؟', 'goSetupWesh', 'setup-wesh'),
    G('hq', '/solve-before-me', 'حلّها قبلي', 'goSetupHq', 'setup-hq'),
    G('latatayeh', '/dont-topple', 'لا تطيّحه', 'goSetupLatatayeh', 'setup-latatayeh'),
    G('harfnajat', '/letter-survival', 'حرف النجاة', 'goSetupHarfNajat', 'setup-harfnajat'),
    G('spaceodyssey', '/space-odyssey', 'رحلة الفضاء', 'goSetupSpaceOdyssey', 'spaceodyssey'),
    G('colorrush', '/color-rush', 'ركز باللون', 'goSetupColorRush', 'setup-colorrush'),
    G('dustarena', '/dust-arena', 'ميدان الغبار', 'goSetupDustArena', 'setup-dustarena'),
    // ===== ألعاب فردية =====
    G('callcenter', '/callcenter', 'انصب علي', 'goCallCenter', 'callcenter', 'solo'),
    G('dontlisten', '/dont-listen', 'لا تسمع كلامي', 'goDontListen', 'dontlisten', 'solo'),
    G('oneletter', '/one-letter', 'تحدي الحرف الواحد', 'goSetupOneLetter', 'setup-oneletter', 'solo'),
    G('guesscountry', '/guess-country', 'توقع الدولة', 'goSetupGuessCountry', 'setup-guesscountry', 'solo'),
    G('timersolo', '/solo-timer', 'لعبة التوقيت (فردي)', 'goSetupTimerSolo', 'setup-timersolo', 'solo'),
    G('memorybuttons', '/memory-buttons', 'حفظ الأزرار', 'goSetupMemoryButtons', 'setup-memorybuttons', 'solo'),
    G('gwsolo', '/solo-guess-topic', 'خمّن الموضوع (فردي)', 'goSetupGwSolo', 'setup-gwsolo', 'solo'),
    G('findballsolo', '/solo-findball', 'اعثر على الكورة (فردي)', 'goSetupFindballSolo', 'setup-findballsolo', 'solo'),
    // ===== ألعاب الجماعة =====
    G('describechar', '/describe-character', 'وصف الشخصية', 'goSetupDescribeChar', 'setup-describechar', 'party'),
    G('countrywarparty', '/country-party', 'الدول (جماعي)', 'goSetupPCW', 'setup-countrywarparty', 'party'),
    G('fastans', '/fast-answer', 'أسرع جواب', 'goSetupFastAns', 'setup-fastans', 'party'),
    G('pdraw', '/party-draw', 'خمن الرسمة (جماعي)', 'goSetupPDraw', 'setup-pdraw', 'party'),
    G('ptop10', '/party-top10', 'توب 10 (جماعي)', 'goSetupPTop10', 'setup-ptop10', 'party'),
    Object.assign(G('flagguess', '/flag-guess', 'خمن الدولة', 'goSetupFlagGuess', 'setup-flagguess'), { assets: ['flags.json'] }),   // assets: ملفات تُنشر بجانب مدخل المسار (بيانات الأعلام)
    G('lastcard', '/last-card', 'البطاقة الأخيرة', 'goSetupLastCard', 'setup-lastcard'),
    G('spot', '/put-streamer-on-spot', 'ورّط الستريمر', 'goSetupSpot', 'setup-spot'),
    G('notwin', '/no-twin-answers', 'إجابة بلا توأم', 'goSetupNoTwin', 'setup-notwin'),
    G('dailymix', '/daily-mix', 'احسمها', 'goDailyMix', 'dailymix'),
    G('gamefusion', '/game-fusion', 'دمج الألعاب', 'goGameFusion', 'gamefusion')
  ];
  // أنظمة مستقلة أصلاً بملفاتها (لا تُنقل ولا تُولَّد لها مداخل): /jam3atna/ /lia/ /ops/ /subathon/ …
  var EXTERNAL = [
    { path: '/jam3atna/', name: 'جمعاتنا' },
    { path: '/lia/', name: 'LIA' }, { path: '/ops/', name: 'العمليات' }, { path: '/subathon/', name: 'ساباثون' }, { path: '/windows-app/', name: 'تطبيق ويندوز' }, { path: '/about-experience/', name: 'من نحن' }
  ];
  var api = { ROUTES: ROUTES, EXTERNAL: EXTERNAL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EHS_ROUTES = api;
})(typeof window !== 'undefined' ? window : globalThis);
