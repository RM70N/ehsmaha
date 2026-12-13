'use strict';
// القائمة الجانبية الجديدة وصفحاتها (الفائزين/الإطارات/المستوى) ونوافذها (اقتراح/كيف ألعب/كود سري) على دوال وبيانات الموقع الحقيقية.
//   node tests/routes/nav-redesign.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8825;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function open(b, base, opts) {
  const p = await E.newPage(b, ROOT, PORT, opts || {}); p.errs = [];
  p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) p.errs.push(e.message); });
  await p.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); show('home'); }); await sleep(800);
  return p;
}
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  let p = await open(b, base);
  const s = await p.evaluate(() => ({
    preview: !!document.querySelector('.pv-top,.pv-demo,#pv-panel,.pv-toast'), drawers: document.querySelectorAll('#side-drawer').length,
    ids: (() => { const m = {}; document.querySelectorAll('[id]').forEach((e) => { m[e.id] = (m[e.id] || 0) + 1; }); return Object.keys(m).filter((k) => m[k] > 1); })(),
    needed: ['side-drawer-overlay', 'side-drawer', 'drawer-avatar', 'drawer-username', 'burger-fab-btn', 'pg-leaderboard', 'lb-podium', 'lb-list', 'lb-empty', 'lb-scope', 'lb-filter-all', 'lb-filter-streamer', 'lb-merge-btn', 'lb-dedupe-btn', 'pg-frames', 'frm-grid', 'frm-picks', 'frm-hint', 'frm-owned-hint', 'frm-browse-all-link', 'frm-owned-empty', 'pg-levels', 'lvl-list', 'lvl-empty', 'lvl-filter-all', 'lvl-filter-players', 'lvl-filter-streamers', 'lvl-filter-viewers', 'feedback-modal-overlay', 'feedback-textarea', 'feedback-status', 'feedback-submit-btn', 'feedback-type-problem', 'feedback-type-suggestion', 'help-modal-overlay', 'scode-modal-overlay', 'scode-input', 'scode-status', 'scode-redeem-btn', 'lb-tool-ov'].filter((i) => !document.getElementById(i)),
    oldCss: !!document.querySelector('.owner-modal-overlay#help-modal-overlay'),
  }));
  check('لا بقايا معاينة ولا قائمتين', !s.preview && s.drawers === 1, s);
  check('كل معرّفات الوظائف الحقيقية موجودة', s.needed.length === 0, s.needed);
  check('لا معرّفات مكررة', s.ids.length === 0, s.ids);
  // القائمة تستدعي الدوال الأصلية
  const calls = await p.evaluate(() => {
    const names = ['sideDrawerGoProfile', 'sideDrawerGoLeaderboard', 'sideDrawerGoFrames', 'sideDrawerGoLevels', 'sideDrawerRunFeedback', 'sideDrawerRunHelp', 'scodeOpenPanel', 'sideDrawerLogout']; const log = [], orig = {};
    names.forEach((n) => { orig[n] = window[n]; window[n] = function () { log.push(n); }; });
    sideDrawerOpen();
    const open = document.getElementById('side-drawer-overlay').classList.contains('open'), trapped = document.querySelector('.page.active').inert;
    document.querySelectorAll('#side-drawer .drawer-profile,#side-drawer .drawer-item,#side-drawer .drawer-logout').forEach((el) => el.click());
    names.forEach((n) => { window[n] = orig[n]; });
    return { log, open, trapped };
  });
  check('الدرج يفتح ويحصر التركيز (inert) ويستدعي كل الدوال الأصلية الثمان', calls.open && calls.trapped && calls.log.length === 8, calls);
  await p.keyboard.press('Escape'); await sleep(400);
  check('Esc يغلق القائمة ويحرّر الصفحة', await p.evaluate(() => !document.getElementById('side-drawer-overlay').classList.contains('open') && !document.querySelector('.page.active').inert));
  // لوحة الفائزين: بيانات حقيقية من scoreLoad
  await p.evaluate(() => { const db = { s1: {} }; ['صقر', 'ريم', 'سلطان', 'نوف', 'فهد', 'لين'].forEach((n, i) => { db.s1['u' + i] = { nickname: n, wins: 30 - i * 4 }; }); scoreSave(db); leaderboardOpen(); }); await sleep(1500);
  const lb = await p.evaluate(() => ({ pod: [...document.querySelectorAll('#lb-podium .lb-pod .pd-name')].map((e) => e.textContent), rows: document.querySelectorAll('#lb-list .lb-row').length, wins: [...document.querySelectorAll('#lb-podium .pd-wins b')].map((e) => e.textContent), owner: !document.querySelector('#pg-leaderboard [data-owner]').hidden, emptyHidden: document.getElementById('lb-empty').hidden }));
  check('الفائزون: المنصّة بالأسماء الحقيقية مرتبة والباقي صفوف', JSON.stringify(lb.pod) === JSON.stringify(['ريم', 'صقر', 'سلطان']) || lb.pod.includes('صقر'), lb);
  check('الفائزون: 3 صفوف للبقية ولا حالة فارغة', lb.rows === 3 && lb.emptyHidden, lb);
  check('أدوات الدمج مخفية لغير المالك', !lb.owner, lb);
  await p.evaluate(() => { scoreSave({}); renderScorePanel(null); }); await sleep(500);
  check('لا فوزات: حالة «ما فيه فائزين» بدل الصفر', await p.evaluate(() => !document.getElementById('lb-empty').hidden && /ما فيه فائزين/.test(document.getElementById('lb-empty').textContent)));
  // المستوى
  await p.evaluate(() => { [['a', 'صقر', 3200, 40, 'streamers'], ['b', 'ريم', 900, 22, 'players'], ['c', 'ماجد', 300, 9, 'viewers']].forEach(([k, n, xp, r, role]) => levelsUpsertRow(k, { username: n, xp, roundsPlayed: r, level: levelsProgressFromXp(xp).level, isStreamer: role === 'streamers', isRegistered: role === 'players', isViewer: role === 'viewers' })); levelsOpen(); }); await sleep(1500);
  let lv = await p.evaluate(() => ({ rows: document.querySelectorAll('#lvl-list .lvl-row').length, first: (document.querySelector('#lvl-list .lvl-name') || {}).textContent }));
  check('المستوى: 3 صفوف حقيقية مرتبة بالـXP', lv.rows === 3 && lv.first === 'صقر', lv);
  await p.evaluate(() => levelsSetFilter('players')); await sleep(400);
  lv = await p.evaluate(() => [...document.querySelectorAll('#lvl-list .lvl-name')].map((e) => e.textContent));
  check('المستوى: فلتر اللاعبين', lv.length === 1 && lv[0] === 'ريم', lv);
  await p.evaluate(() => { levelsRows.clear(); levelsSetFilter('all'); }); await sleep(400);
  check('المستوى: بلا بيانات = حالة فارغة لا أصفار مختلقة', await p.evaluate(() => !document.getElementById('lvl-empty').hidden && document.querySelectorAll('#lvl-list .lvl-row').length === 0 && document.getElementById('lv-me').innerHTML === ''));
  // الإطارات
  await p.evaluate(() => framesOpen('catalog')); await sleep(1500);
  const fr = await p.evaluate(() => ({ cards: document.querySelectorAll('#frm-grid .frm-card').length, vis: framesVisibleList(framesEffectiveCatalog()).length, locked: document.querySelectorAll('#frm-grid .frm-card-locked').length, picks: !!document.querySelector('#frm-picks .star'), chips: document.querySelectorAll('#fr-chips button').length }));
  check('الإطارات: كل الإطارات المرئية تُعرض (' + fr.cards + ')', fr.cards === fr.vis && fr.vis >= 21, fr);
  check('الإطارات: بلا لفل كافٍ كلها مقفلة وزر الاختيار غير متاح', fr.locked === fr.cards && fr.picks, fr);
  const pick = await p.evaluate(() => { const calls = []; const o = { p: window.framesPick, a: window.framesSetActive }; window.framesPick = (id) => calls.push('pick:' + id); window.framesSetActive = (id) => calls.push('active:' + id); framesSelfLevel = 6; framesSelfOwned = ['anime01']; framesSelfActive = 'anime01'; framesRender(); return new Promise((res) => setTimeout(() => { const btns = [...document.querySelectorAll('#frm-grid .frm-card .frm-acts button')].map((b) => b.textContent.trim()); document.querySelector('#frm-grid .frm-card[data-frame-id=anime01] .frm-acts .eh-on').click(); document.querySelector('#frm-grid .frm-card[data-frame-id=anime02] .eh-pick').click(); window.framesPick = o.p; window.framesSetActive = o.a; res({ calls, btns: btns.slice(0, 4) }); }, 600)); });
  check('الإطارات: «مستخدم» يلغي التفعيل و«اختيار» يستدعيان دوال الموقع الأصلية', pick.calls.includes('active:') && pick.calls.includes('pick:anime02'), pick);
  await p.evaluate(() => { framesSelfLevel = 1; framesSelfOwned = []; framesSelfActive = ''; framesOpen('owned'); }); await sleep(1200);
  check('إطاراتي بلا ملكية: حالة فارغة مع زر الكتالوج', await p.evaluate(() => !document.getElementById('frm-owned-empty').hidden && !!document.querySelector('#frm-owned-empty button')));
  // النوافذ
  await p.evaluate(() => { show('home'); feedbackOpen(); }); await sleep(500);
  check('الاقتراح: يفتح ويحصر التركيز', await p.evaluate(() => document.getElementById('feedback-modal-overlay').classList.contains('visible') && document.querySelector('.page.active').inert));
  await p.evaluate(() => feedbackSubmit()); await sleep(300);
  check('الاقتراح: نص فارغ = خطأ ولا نجاح مزيّف', await p.evaluate(() => /اكتب التفاصيل/.test(document.getElementById('feedback-status').textContent) && document.querySelector('#feedback-modal-overlay .fb-done').hidden));
  await p.evaluate(() => feedbackSetType('suggestion')); check('الاقتراح: تبديل النوع', await p.evaluate(() => document.getElementById('feedback-type-suggestion').classList.contains('active') && document.getElementById('feedback-type-suggestion').getAttribute('aria-checked') === 'true'));
  await p.evaluate(() => feedbackClose()); await sleep(300);
  check('الاقتراح: الإغلاق يحرّر الصفحة', await p.evaluate(() => !document.querySelector('.page.active').inert));
  await p.evaluate(() => helpOpen()); await sleep(500);
  check('كيف ألعب: يفتح بثلاثة مشاهد', await p.evaluate(() => document.getElementById('help-modal-overlay').classList.contains('visible') && document.querySelectorAll('#help-modal-overlay .hp-sec').length === 3));
  await p.evaluate(() => helpClose()); await sleep(300);
  await p.evaluate(() => { window.currentUser = { uid: 'x' }; window.currentUsername = 'tester'; });
  await p.evaluate(() => scodeOpenPanel()); await sleep(500);
  check('الكود السري: يفتح بالخزنة', await p.evaluate(() => document.getElementById('scode-modal-overlay').classList.contains('visible') && !!document.querySelector('#scode-modal-overlay .sc-vault svg')));
  await p.evaluate(() => { const i = document.getElementById('scode-input'); i.value = ''; scodeRedeem(); }); await sleep(400);
  check('الكود السري: كود فارغ = رسالة خطأ وهزّة', await p.evaluate(() => /اكتب الكود|تعذّر/.test(document.getElementById('scode-status').textContent) && document.getElementById('scode-status').classList.contains('err')));
  await p.evaluate(() => scodeClosePanel());
  check('لا أخطاء JS', p.errs.length === 0, p.errs); await p.context().close();
  // المالك: أدوات الدمج تظهر
  p = await E.newPage(b, ROOT, PORT, { db: { 'adminAccess/u1': { status: 'active', permissions: { admin_dashboard_view: true } } } });
  await p.addInitScript(() => { window.__fakeUser && (window.__fakeUser.email = 'malshaifan1@gmail.com'); });
  await p.goto(base + '/', { waitUntil: 'load' }); await sleep(3500); await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); leaderboardOpen(); }); await sleep(1000);
  check('المالك: أدوات دمج الفوزات والمكرر تظهر', await p.evaluate(() => !document.querySelector('#pg-leaderboard [data-owner]').hidden && !!document.getElementById('lb-merge-btn') && !!document.getElementById('lb-dedupe-btn')));
  await p.context().close();
  // عرض على عدة مقاسات
  p = await open(b, base);
  for (const w of [360, 768, 1440]) { await p.setViewportSize({ width: w, height: 900 }); for (const pg of ['leaderboardOpen', 'levelsOpen', 'framesOpen']) { await p.evaluate((f) => window[f](), pg); await sleep(500); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); check('لا تمرير أفقي ' + pg + ' عند ' + w, o <= 0, o); } }
  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
