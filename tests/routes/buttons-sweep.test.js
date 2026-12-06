'use strict';
// يمرّ على كل مسار ويضغط كل زر ظاهر في صفحته (حتى 30 زرًا) ويسجّل أخطاء JS والطلبات الخارجية. معزول بالكامل (Firebase وهمي + حجب شبكة).
//   node tests/routes/buttons-sweep.test.js <root> [keyFilter] [port]
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), FILTER = process.argv[3] || '', PORT = +(process.argv[4] || 8816);
const { ROUTES } = require(path.join(__dirname, '../../shared/routes.js'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SKIP = /logout|signout|خروج|delete|حذف حساب/i;
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const report = [];
  for (const r of ROUTES.filter((x) => !FILTER || FILTER.split(',').includes(x.key))) {
    const page = await E.newPage(b, ROOT, PORT); const errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
    await page.goto('http://localhost:' + PORT + r.path + '/', { waitUntil: 'domcontentloaded' }); await sleep(3500);
    const want = await page.evaluate(() => (document.querySelector('.page.active') || {}).id);
    const labels = await page.evaluate(() => { const act = document.querySelector('.page.active'); if (!act) return []; return [...act.querySelectorAll('button,[onclick],.btn,a.btn')].filter((e) => e.offsetWidth > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.disabled).slice(0, 30).map((e, i) => ({ i, t: (e.innerText || e.title || e.id || '').trim().slice(0, 24), on: (e.getAttribute('onclick') || '').slice(0, 50) })); });
    let clicked = 0;
    for (const L of labels) {
      if (SKIP.test(L.t + L.on)) continue;
      const before = errs.length;
      try {
        await page.evaluate((i) => { const act = document.querySelector('.page.active'); const els = [...act.querySelectorAll('button,[onclick],.btn,a.btn')].filter((e) => e.offsetWidth > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.disabled); if (els[i]) els[i].click(); }, L.i);
        clicked++; await sleep(250);
        await page.keyboard.press('Escape');
        const cur = await page.evaluate(() => (document.querySelector('.page.active') || {}).id);
        if (cur !== want) { await page.evaluate((k) => { try { EhsRouter.open(k); } catch (e) {} }, r.key); await sleep(500); }
      } catch (e) { errs.push('sweep:' + e.message.slice(0, 80)); }
      if (errs.length > before) L.err = errs.slice(before);
    }
    report.push({ key: r.key, page: want, buttons: labels.length, clicked, errors: errs.length, detail: labels.filter((l) => l.err).map((l) => l.t + '|' + l.on + ' => ' + l.err[0]).slice(0, 3), blocked: page._blocked.length });
    console.log(JSON.stringify(report[report.length - 1])); await page.context().close();
  }
  await b.close(); srv.close(); console.log('DONE');
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
