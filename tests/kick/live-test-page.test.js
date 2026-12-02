'use strict';
// اختبار صفحة kick-live-test.html المستقلة: تُفتح من ملف محلي (file://) بلا خادم، ضد كيك محاكى.
//   node tests/kick/live-test-page.test.js
const path = require('path'); const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const net = require('./fakenet');
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const URL = 'file://' + path.join(__dirname, '../../kick-live-test.html');
(async () => {
  const browser = await chromium.launch({ args: ['--no-proxy-server'] });
  async function run(plan, fn) {
    const ctx = await browser.newContext(); await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    const st = await net.install(page, { plan }); await page.goto(URL);
    await page.evaluate(() => { Object.assign(kickChatOpenWS.config, { backoffBaseMs: 20, backoffMaxMs: 60, fetchTimeoutMs: 400, joinTimeoutMs: 400 }); });
    await fn(page, st, errs); await ctx.close();
  }
  await run(null, async (page, st, errs) => {
    check('الصفحة تُفتح من file:// وتُحمّل المحوّل', await page.evaluate(() => typeof kickChatOpenWS === 'function'));
    await page.fill('#chan', ' https://kick.com/XQC/ '); await page.click('#go');
    await page.waitForFunction(() => document.getElementById('verdict').textContent.includes('متصل'), null, { timeout: 8000 });
    await page.evaluate(() => __kickNet.chat({ id: 'm1', user: 'Viewer_X', text: 'مرحبا' })); await sleep(150);
    const r = await page.evaluate(() => ({ stages: ['lib', 'info', 'socket', 'join', 'message'].map((n) => [document.getElementById('t-' + n).textContent, document.getElementById('s-' + n).textContent]), log: document.getElementById('log').textContent, count: document.getElementById('count').textContent }));
    check('كل المراحل الخمس تُظهر زمناً وحالة «تم/وصلت»', r.stages.every(([t, s]) => /ms/.test(t) && /(تم|وصلت)/.test(s)), r.stages);
    check('الرسالة تظهر بالشكل الذي تراه الألعاب', /Viewer_X : مرحبا/.test(r.log) && /WebcastChatMessage/.test(r.log) && r.count === '1 رسالة', r);
    await page.click('#copy'); await sleep(200);
    const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => null);
    let j = null; try { j = JSON.parse(clip); } catch (e) {}
    check('زر «نسخ التقرير» يضع JSON صالحاً فيه المراحل والنتيجة', j && j.tool === 'kick-live-test' && j.stages && j.stages.join != null && /متصل/.test(j.result) && j.channel === 'xqc', clip && clip.slice(0, 200));
    await page.click('#stop'); await sleep(100);
    check('الإيقاف يغلق السوكت', (await page.evaluate(() => __kickNet.open().length)) === 0);
    check('لا أخطاء صفحة', errs.length === 0, errs);
  });
  for (const [label, plan, want] of [['قناة غير موجودة', () => ({ status: 404, body: {} }), /غير موجودة/], ['حظر 403', () => ({ status: 403, body: {} }), /403/], ['فشل شبكة/CORS', () => ({ abort: true }), /CORS|الوصول/]]) {
    await run(plan, async (page) => {
      await page.fill('#chan', 'nobody'); await page.click('#go');
      await page.waitForFunction(() => document.getElementById('verdict').textContent.includes('فشل'), null, { timeout: 8000 });
      const r = await page.evaluate(() => ({ reason: document.getElementById('reason').textContent, bad: [...document.querySelectorAll('td.bad')].length, go: document.getElementById('go').disabled }));
      check('سبب عربي واضح عند: ' + label, want.test(r.reason) && r.bad >= 1 && !r.go, r);
    });
  }
  await run(null, async (page) => { await page.fill('#chan', 'a/b'); await page.click('#go'); check('اسم غير صالح يُرفض فوراً بسبب عربي', /غير صالح/.test(await page.textContent('#verdict'))); });
  const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); await browser.close(); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
