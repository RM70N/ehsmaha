'use strict';
// يولّد لقطات سطح مكتب للوحة LIA ON TOP بحالة حقيقية (X2 مفعّل وفوزات فعلية عبر recordWin). البيانات تجريبية للعرض فقط.
const H = require('../bridge/harness'); const MOCK = require('./mock-rtdb');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await H.serveSite(); const browser = await H.launchBrowser(); const page = await H.newPage(browser, { query: '?debug=0', context: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } });
  await page.addStyleTag({ content: '#auth-loader,#wlc-root{display:none!important}' }); await sleep(2500);
  await page.evaluate((mock) => { (0, eval)('(' + mock + ')()'); const fb = window.__fb; fb.onAuthStateChanged = (a, cb) => { window.__authCb = cb; return () => {}; }; delete window.Lia; }, MOCK.toString());
  await page.evaluate(() => new Promise((res) => { const s = document.createElement('script'); s.src = '/lia/lia-core.js?x=' + Date.now(); s.onload = res; document.head.appendChild(s); }));
  await page.evaluate(() => { window.__rtdb.liaOnTop = { config: { uid: 'lia1', username: '418_', tiktok: 'lia_tt', enabled: true, x2MaxMinutes: 60, perms: { access: true, x2: true, stats: true } } }; window.__fire(); window.__authCb({ uid: 'lia1', email: 'l@x.com' }); });
  await sleep(1500);
  const win = (uid, nick, g) => page.evaluate(([uid, nick, g]) => { scoreCurrentStreamer = 'lia_tt'; recordWin({ uniqueId: 'tiktok:' + uid, nickname: nick }, g, 1); }, [uid, nick, g]);
  // قبل X2: بعض الفوزات
  for (const [u, n, g] of [['sultan', 'سلطان', 'ركز باللون'], ['sultan', 'سلطان', 'الدول'], ['nora', 'Nora', 'حرف النجاة'], ['faisal', 'فيصل', 'الغرفة المظلمة'], ['rana', 'Rana', 'رحلة الفضاء']]) await win(u, n, g);
  await page.click('#lia-fab'); await sleep(500); await page.click('[data-s="x2"]'); await sleep(300); await page.click('[data-d="30"]'); await page.click('#lia-x2go'); await sleep(4300);
  for (const [u, n, g] of [['nora', 'Nora', 'ركز باللون'], ['nora', 'Nora', 'الدول'], ['sultan', 'سلطان', 'حرف النجاة'], ['faisal', 'فيصل', 'ركز باللون'], ['nora', 'Nora', 'اعثر على الكورة'], ['rana', 'Rana', 'الدول'], ['dana', 'Dana', 'الغرفة المظلمة'], ['sultan', 'سلطان', 'رحلة الفضاء'], ['faisal', 'فيصل', 'الدول'], ['nora', 'Nora', 'حرف النجاة']]) await win(u, n, g);
  await sleep(600);
  for (const sec of ['overview', 'x2', 'stats']) { await page.evaluate((x) => Lia.ui.go(x), sec); await sleep(600); await page.screenshot({ path: '/tmp/lia-showcase-' + sec + '.png' }); }
  console.log('done'); await browser.close();
})().catch((e) => { console.log('FATAL', e.message); process.exit(2); });
