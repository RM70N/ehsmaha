'use strict';
// التصاميم الخمسة المعتمدة (القائمة الجانبية، إحصائيات الستريمر، لوحة الفائزين، قوائم التشغيل، المنشئ): سلامة التصميم على كل المقاسات،
// غياب بيانات المعاينة، إدارة الحركة (rAF) وحقيقة الربط. بيانات اصطناعية للاختبار فقط. إن وُجد ELITE_SHOTS يحفظ لقطات التسليم هناك.
//   node tests/routes/elite-ui.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8847, SHOTS = process.env.ELITE_SHOTS || '';
const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NOW = Date.now(), H = 3600000, DAY = 86400000;
const RAW = {
  u1_a: { uid: 'u1', state: 'ended', start: NOW - 2 * H, ended: NOW - H, last: NOW - H, platform: 'tiktok', peak: 40, avgP: 20, rounds: { 1: { game: 'cr', name: 'سباق الشات', start: NOW - 2 * H, end: NOW - 2 * H + 300000, state: 'complete', parts: 40 }, 2: { game: 'ev', name: 'التصويت بالإقصاء', start: NOW - 2 * H + 400000, end: NOW - 2 * H + 520000, state: 'stopped', parts: 8 } }, conn: { a: { to: 'connecting' }, b: { from: 'connecting', to: 'connected' } } },
  u1_b: { uid: 'u1', state: 'ended', start: NOW - 3 * DAY, ended: NOW - 3 * DAY + H, last: NOW - 3 * DAY + H, rounds: { 1: { game: 'cannon', name: 'المدفع البشري', start: NOW - 3 * DAY, end: NOW - 3 * DAY + 240000, state: 'complete' } } },
  u1_c: { uid: 'u1', state: 'lost', start: NOW - 12 * DAY, last: NOW - 12 * DAY + H }
};
const DB = { s1: {} }; ['أحمد', 'بدر', 'جود', 'دانة', 'نواف', 'سلطان', 'ريم', 'فيصل', 'لمى', 'عبدالله'].forEach((n, i) => { DB.s1['p' + i] = { nickname: n, wins: 90 - i * 7, games: { cr: 5 }, sid: 'tiktok#' + i }; });
function install(o) {
  const f = window.__fb; window.__fx = {};
  f.collection = (db, ...p) => ({ __path: p.join('/') }); f.doc = (db, ...p) => ({ __path: p.join('/') });
  f.where = () => ({}); f.orderBy = () => ({}); f.limit = () => ({}); f.query = (c) => c;
  f.getDocs = async (c) => {
    const items = [];
    if (/^playlists\//.test(c.__path)) o.lists.forEach((l) => items.push({ id: l.id, data: () => ({ name: l.name, games: l.games, v: 1, updatedAt: { toMillis: () => l.t } }) }));
    return { forEach: (cb) => items.forEach(cb), size: items.length };
  };
  f.getDoc = async () => ({ exists: () => false, data: () => null }); f.serverTimestamp = () => ({ __ts: true });
  f.setDoc = async () => {}; f.deleteDoc = async () => {};
  f.rtdbGet = async () => ({ val: () => o.raw, exists: () => true }); f.auth = f.auth || {}; f.auth.currentUser = { uid: 'u1' };
  localStorage.setItem('streamer_games_scores', JSON.stringify(o.db));
}
const VPS = [[360, 740], [390, 844], [430, 932], [768, 1024], [1024, 768], [1366, 768], [1920, 1080], [2560, 1440]];
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const errs = [];
  for (const [w, h] of VPS) {
    const p = await E.newPage(b, ROOT, PORT, { viewport: { width: w, height: h } }); p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) errs.push(e.message); });
    await p.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
    await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove()));
    const ids = await p.evaluate(() => EhsMix.today().registry.filter((x) => x.runnable && !x.off && !x.team).map((x) => x.id));
    await p.evaluate(install, { lists: [{ id: 'a', name: 'ليلة التحدي', games: ids.slice(0, 3), t: 5 }, { id: 'b', name: 'سهرة سريعة', games: ids.slice(3, 5), t: 4 }, { id: 'c', name: 'ماراثون الأبطال', games: ids.slice(5, 11), t: 3 }], raw: RAW, db: DB });
    const ov = () => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const shot = async (n) => { if (SHOTS && [390, 1366].includes(w)) await p.screenshot({ path: SHOTS + '/' + n + '-' + (w < 800 ? 'mobile' : 'desktop') + '.png', fullPage: true }); };
    // القائمة الجانبية
    await p.evaluate(() => sideDrawerOpen()); await sleep(1100);
    check(w + ' · القائمة: لا تمرير أفقي، وتحوي 9 وجهات + بروفايل + خروج', (await ov()) <= 1 && await p.evaluate(() => document.querySelectorAll('#side-drawer [data-go]').length === 9 && !!document.querySelector('#side-drawer .prof') && !!document.querySelector('#side-drawer .logout')), await ov());
    await shot('navigation');
    check(w + ' · القائمة: aria-expanded والتركيز داخل الدرج', await p.evaluate(() => document.getElementById('burger-fab-btn').getAttribute('aria-expanded') === 'true' && document.getElementById('side-drawer').contains(document.activeElement)));
    await p.keyboard.press('Escape'); await sleep(500);
    check(w + ' · Esc يغلق القائمة ويعيد aria-expanded', await p.evaluate(() => !document.getElementById('side-drawer-overlay').classList.contains('open') && document.getElementById('burger-fab-btn').getAttribute('aria-expanded') === 'false'));
    // الإحصائيات
    await p.evaluate(() => insightsOpen()); await sleep(2600); await p.evaluate(() => document.querySelector('#segIn [data-r="30d"]').click()); await sleep(1500);
    check(w + ' · الإحصائيات: لا تمرير أفقي وكل البطاقات الثمانية', (await ov()) <= 1 && await p.evaluate(() => document.querySelectorAll('#pg-insights .k').length === 8), await ov());
    await shot('insights');
    check(w + ' · الإحصائيات: الأرقام غير مقتطعة (scrollWidth ≤ clientWidth للقيم)', await p.evaluate(() => [...document.querySelectorAll('#pg-insights .kv')].every((e) => e.scrollWidth <= e.clientWidth + 2)));
    await p.evaluate(() => show('home')); await sleep(700);
    check(w + ' · الإحصائيات: يتوقف رسم Canvas عند مغادرة الصفحة', await p.evaluate(() => window.EhsInsights.fx.raf === 0 || !document.getElementById('pg-insights').classList.contains('active') && window.EhsInsights.fx.raf === 0), await p.evaluate(() => window.EhsInsights.fx.raf));
    // لوحة الفائزين
    await p.evaluate(() => leaderboardOpen()); await sleep(4200);
    check(w + ' · لوحة الفائزين: لا تمرير أفقي، 3 منصات و7 صفوف', (await ov()) <= 1 && await p.evaluate(() => document.querySelectorAll('#lb-podium .gate').length === 3 && document.querySelectorAll('#lb-list .row').length === 7), [await ov(), await p.evaluate(() => document.querySelectorAll('#lb-list .row').length)]);
    await shot('leaderboard');
    // قوائم التشغيل + المنشئ
    await p.evaluate(() => playlistsOpen()); await sleep(3200);
    check(w + ' · قوائم التشغيل: لا تمرير أفقي و3 بطاقات', (await ov()) <= 1 && await p.evaluate(() => document.querySelectorAll('#grid .card').length === 3), await ov());
    await shot('playlists');
    await p.click('.card [data-act=edit]'); await sleep(1300);
    check(w + ' · المنشئ: لا تمرير أفقي ومسار + مكتبة', (await ov()) <= 1 && await p.evaluate(() => document.querySelectorAll('#track .st').length >= 2 && document.querySelectorAll('#lib .lg').length > 10), await ov());
    await shot('playlist-builder');
    if (w === 1366) {
      // غياب بيانات المعاينة
      const demo = await p.evaluate(() => ({ g: ['SAMPLE', 'SESSIONS', 'pvBar', 'csvOf', 'pool', 'rnd'].filter((k) => typeof window[k] !== 'undefined'), txt: /معاينة تجريبية|بيانات تجريبية/.test(document.body.innerText), pv: !!document.querySelector('.pv, #pv, .pv-t') }));
      check('لا بيانات/عناصر معاينة في الصفحات الخمس', !demo.g.length && !demo.txt && !demo.pv, demo);
      check('لا عنصرين بنفس المعرّف داخل صفحات التصاميم (باستثناء #q المشترك مع الرئيسية)', await p.evaluate(() => { const bad = []; ['pg-playlists', 'pg-insights', 'pg-leaderboard'].forEach((pid) => { const seen = {}; document.getElementById(pid).querySelectorAll('[id]').forEach((e) => { seen[e.id] = (seen[e.id] || 0) + 1; }); Object.keys(seen).forEach((k) => { if (seen[k] > 1) bad.push(pid + ':' + k); }); }); return !bad.length; }));
      // إعادة الفتح المتكرر لا تكرر العناصر/المستمعين
      await p.evaluate(() => { playlistsOpen(); }); await sleep(1500); await p.evaluate(() => { show('home'); playlistsOpen(); }); await sleep(1500);
      await p.click('#newTop'); await sleep(600); await p.fill('#pg-playlists #name', 'ا');
      check('إعادة فتح الصفحات: منشئ واحد فقط (لا تكرار للمستمعين/العناصر)', await p.evaluate(() => document.querySelectorAll('#pg-playlists #name').length === 1 && document.querySelectorAll('#pg-playlists .plb').length === 1));
    }
    await p.context().close();
  }
  // الحركة المخفّضة
  const rm = await E.newPage(b, ROOT, PORT, { viewport: { width: 1366, height: 768 } });
  await rm.emulateMedia({ reducedMotion: 'reduce' }); await rm.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  await rm.evaluate(install, { lists: [], raw: RAW, db: DB }); await rm.evaluate(() => insightsOpen()); await sleep(2200);
  check('prefers-reduced-motion: لا حلقة رسم لخلفية الإحصائيات', await rm.evaluate(() => window.EhsInsights.fx.raf === 0));
  check('بلا أخطاء JavaScript جديدة في كل المقاسات', errs.length === 0, errs.slice(0, 3));
  await b.close(); srv.close(); const okc = res.filter(Boolean).length; console.log(okc + '/' + res.length + ' passed'); process.exit(okc === res.length ? 0 : 1);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
