'use strict';
// لقطات سطح مكتب للأقسام الجديدة بحالة حقيقية (قواعد/تاج/تحدٍّ/بطولة/مجتمع عبر المحرك). بيانات تجريبية للعرض فقط.
const H = require('../bridge/harness'); const MOCK = require('./mock-rtdb');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await H.serveSite(); const browser = await H.launchBrowser(); const page = await H.newPage(browser, { query: '?debug=0', context: process.env.MOBILE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } });
  await page.addStyleTag({ content: '#auth-loader,#wlc-root{display:none!important}' }); await sleep(2500);
  await page.evaluate((mock) => { (0, eval)('(' + mock + ')()'); const fb = window.__fb; fb.onAuthStateChanged = (a, cb) => { window.__authCb = cb; return () => {}; }; delete window.Lia; }, MOCK.toString());
  await page.evaluate(() => new Promise((res) => { const s = document.createElement('script'); s.src = '/lia/lia-core.js?x=' + Date.now(); s.onload = res; document.head.appendChild(s); }));
  await page.evaluate(() => { window.__rtdb.liaOnTop = { config: { uid: 'lia1', username: '418_', tiktok: 'lia_tt', enabled: true, x2MaxMinutes: 60, maxBonus: 5, perms: { access: true, x2: true, stats: true, rules: true, abilities: true, challenges: true, tournaments: true, community: true } } }; window.__fire(); window.__authCb({ uid: 'lia1', email: 'l@x.com' }); });
  await sleep(1800);
  const win = (uid, nick, g) => page.evaluate(([uid, nick, g]) => { scoreCurrentStreamer = 'lia_tt'; recordWin({ uniqueId: 'tiktok:' + uid, nickname: nick }, g, 1); }, [uid, nick, g]);
  await page.evaluate(async () => {
    const E = Lia.eng;
    await E.saveRule({ name: 'ضربة الحظ', cond: 'nth', condN: 5, mode: 'add', value: 2, games: '' });
    await E.saveRule({ name: 'مزايا VIP', cond: 'member', tag: 'vip', condN: 1, mode: 'add', value: 1, games: '' });
    await E.saveRule({ name: 'ملك الدول', cond: 'streak', condN: 3, mode: 'mult', value: 2, games: 'الدول|ركز باللون' });
    await E.addMember({ name: 'Nora', uid: 'nora', tag: 'vip', note: 'داعمة من أول بث' }); await E.addMember({ name: 'سلطان', uid: 'sultan', tag: 'fighter' }); await E.addMember({ name: 'Rana', uid: 'rana', tag: 'member' });
  });
  await sleep(400);
  for (const [u, n, g] of [['nora', 'Nora', 'الدول'], ['sultan', 'سلطان', 'ركز باللون'], ['nora', 'Nora', 'حرف النجاة'], ['faisal', 'فيصل', 'الدول'], ['rana', 'Rana', 'المتاهة'], ['nora', 'Nora', 'الدول']]) await win(u, n, g);
  await page.click('#lia-fab'); await sleep(400);
  await page.evaluate(async () => { const E = Lia.eng; await E.startTournament({ name: 'بطولة الليل', pointsPerWin: 2, minutes: 90, games: '' }); await E.startChallenge({ title: 'أول من يفوز 3 مرات', kind: 'wins', target: 3, reward: 3, minutes: 30, games: '' }); await E.armBoost(2); });
  await sleep(300);
  for (const [u, n, g] of [['nora', 'Nora', 'الدول'], ['sultan', 'سلطان', 'الدول'], ['nora', 'Nora', 'ركز باللون'], ['faisal', 'فيصل', 'المتاهة']]) await win(u, n, g);
  await page.evaluate(() => Lia.eng.startCrown({ uid: 'tiktok:sultan', name: 'سلطان' }, 10)); await sleep(500);
  await page.evaluate(() => { const s = JSON.parse(JSON.stringify(Lia.session)); const t0 = Date.now() - 86400000 * 2; window.__rtdb.liaOnTop.sessions = { a: Object.assign({}, s, { id: 'a', startedAt: t0, lastAt: t0 + 3 * 3600000 }), b: Object.assign({}, s, { id: 'b', startedAt: t0 - 86400000 * 3, lastAt: t0 - 86400000 * 3 + 5400000 }) }; });
  await page.evaluate(() => Lia.startX2(30)); await sleep(1500);
  const tag = process.env.MOBILE ? 'm' : 'd';
  for (const s of ['overview', 'live', 'stats', 'history', 'x2', 'rules', 'abilities', 'challenges', 'tournaments', 'community', 'settings']) { await page.evaluate((x) => Lia.ui.go(x), s); await sleep(s === 'history' ? 1200 : 1000); if (s === 'history') await page.evaluate(() => { const r = document.querySelector('tr.sess'); r && r.click(); }); await sleep(600); await page.screenshot({ path: '/tmp/lia3-' + s + '-' + tag + '.png' }); }
  console.log('done'); await browser.close();
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
