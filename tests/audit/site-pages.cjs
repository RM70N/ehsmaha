'use strict';
// يزور كل صفحات الموقع الداخلية (.page) على جوال وسطح مكتب ويجمع أخطاء JS/الكونسول والتمرير الأفقي.
const H = require('../bridge/harness'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await H.serveSite(); const b = await H.launchBrowser();
  let total = 0, bad = 0;
  const MODES = [['mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ['desktop', { viewport: { width: 1280, height: 800 } }]].filter((m) => !process.env.MODE || m[0] === process.env.MODE);
  for (const [mode, vp] of MODES) {
    const page = await H.newPage(b, { query: '?debug=0', context: vp }); await sleep(2500);
    await H.linkAccount(page, 'auditor'); await sleep(500);
    const ids = await page.evaluate(() => Array.from(document.querySelectorAll('.page')).map((p) => p.id.replace(/^pg-/, '')));
    for (const id of ids) {
      const e0 = page._errors.length, c0 = page._consoleErrors.length;
      const r = await page.evaluate((id) => { try { show(id); } catch (e) { return { thrown: String(e).slice(0, 120) }; } return {}; }, id);
      await sleep(700);
      const o = await page.evaluate((id) => { const p = document.getElementById('pg-' + id); return { active: !!(p && p.classList.contains('active')), overflowX: document.documentElement.scrollWidth > innerWidth + 2 }; }, id);
      const errs = page._errors.slice(e0).concat(page._consoleErrors.slice(c0)); total++;
      const ok = !r.thrown && !errs.length && !o.overflowX; if (!ok) bad++;
      if (!ok) console.log('WARN ' + mode + ' ' + id + (r.thrown ? ' THROWN ' + r.thrown : '') + (o.overflowX ? ' overflowX' : '') + (errs.length ? ' ERR ' + errs.join(' || ').slice(0, 250) : '') + (o.active ? '' : ' (not-active)'));
    }
    console.log(mode + ': ' + ids.length + ' pages');
    await page.context().close();
  }
  console.log('SUMMARY pages-visits', total, 'withIssues', bad); await b.close(); process.exit(0);
})().catch((e) => { console.log('FATAL', e.message); process.exit(2); });
