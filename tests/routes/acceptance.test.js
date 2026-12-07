'use strict';
// قبول الحزمة النهائية بعد فكها بمجلد نظيف: /profile و/country و/games/harb-al-duwal ولعبة مستقلة ولوحة مقيّدة.
//   node tests/routes/acceptance.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8813;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const act = (p) => p.evaluate(() => (document.querySelector('.page.active') || {}).id || null);
  const wait = async (p, id, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await act(p)) === id) return true; await sleep(150); } return false; };
  for (const [u, id] of [['/profile/', 'pg-profile'], ['/country/', 'pg-setup-countrywar'], ['/games/harb-al-duwal/', 'pg-setup-countrywar']]) {
    const p = await E.newPage(b, ROOT, PORT); await p.goto(base + u, { waitUntil: 'domcontentloaded' });
    check('الحزمة: ' + u + ' تفتح ' + id, await wait(p, id)); check('   بلا أخطاء JS وبلا كتابة', p._errors.length === 0 && (await p.evaluate(() => window.__fakeLog.filter((x) => x.op !== 'get').length)) === 0, p._errors.slice(0, 2));
    await p.context().close();
  }
  // دورة الراوند لدول: نفس الدالة تعمل (بدء الإعداد)
  let p = await E.newPage(b, ROOT, PORT); await p.goto(base + '/country/', { waitUntil: 'domcontentloaded' }); await wait(p, 'pg-setup-countrywar');
  const fn = await p.evaluate(() => typeof spinCountryWarWheel + '|' + typeof goSetupCountryWar + '|' + typeof cwActiveCountries); check('دوال لعبة الدول محمّلة من الحزمة', fn === 'function|function|object', fn); await p.context().close();
  // لعبة مستقلة (ملف مستقل بجذر الحزمة) ولوحة مقيّدة (admin-center): تُحمَّل بلا أخطاء كود، وطلبات الخارج محجوبة
  for (const u of ['/bomb3d.html', '/dont-listen-to-me.html', '/admin-center/', '/owner-studio/']) {
    const q = await E.newPage(b, ROOT, PORT, { user: false }); const bad = []; q.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) bad.push(r.status() + ' ' + r.url().replace(base, '')); });
    await q.goto(base + u, { waitUntil: 'domcontentloaded' }); await sleep(3500);
    const body = await q.evaluate(() => document.body.innerText.length);
    const writes = await q.evaluate(() => (window.__fakeLog || []).filter((x) => x.op !== 'get').length);
    check(u + ' يُحمَّل ولا 4xx داخلية ولا كتابة (' + body + ' حرف)', body > 20 && bad.length === 0 && writes === 0, { bad, writes, errs: q._errors.slice(0, 2) });
    console.log('   [info] طلبات خارجية محجوبة: ' + q._blocked.length + ' (متوقع: خدمات الإنتاج)'); await q.context().close();
  }
  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
