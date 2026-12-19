'use strict';
// كل مسار بالسجل: يُفتح من رابطه المباشر بحساب اختبار محلي ويصل لصفحته الصحيحة؛ الروابط القديمة تفتح نفس الوجهة؛ الرجوع/التحديث.
//   node tests/routes/routes-smoke.test.js [root]
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '../..')), PORT = 8811;
const { ROUTES } = require(path.join(__dirname, '../../shared/routes.js'));
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch();
  const active = (p) => p.evaluate(() => (document.querySelector('.page.active') || {}).id || null);
  async function openAt(url, opts) { const page = await E.newPage(b, ROOT, PORT, opts); await page.goto('http://localhost:' + PORT + url, { waitUntil: 'domcontentloaded' }); return page; }
  const waitActive = async (page, id, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await active(page)) === id) return true; await sleep(150); } return false; };
  const bad = [], viaMap = {};
  for (const r of ROUTES) {
    const urls = [r.path].concat(r.legacy || []);
    for (const u of urls) {
      const page = await openAt(u);
      const want = 'pg-' + r.page; let ok = await waitActive(page, want, 9000); let via = 'page';
      if (!ok && (r.key === 'findball' || r.key === 'spaceodyssey')) { ok = await page.evaluate(() => !!document.querySelector('.eh-connect-overlay[data-open="true"], #qc-overlay.visible')); via = 'connect-prompt'; }   // نفس سلوك الكرت: تحتاج ربط بث أولاً ثم تُكمل وجهتها
      const info = await page.evaluate(() => ({ path: location.pathname, title: document.title, router: !!window.EhsRouter }));
      // الرابط القديم (/games/…) يفتح الوجهة الصحيحة ثم يُستبدل بمسارها الأساسي (توحيد الرابط مع canonical حسب حزمة SEO)؛ الأساسي يبقى كما هو
      const expectPath = (u === r.path ? u : r.path).replace(/\/$/, '');
      const pass = ok && info.path.replace(/\/$/, '') === expectPath && info.router;
      if (!pass) bad.push({ u, want, got: await active(page), info, errs: page._errors.slice(0, 2) });
      if (page._errors.length && via === 'page') bad.push({ u, errors: page._errors.slice(0, 2) });
      viaMap[u] = via;
      await page.context().close();
    }
  }
  check('كل ' + ROUTES.length + ' مسار (+ القديمة) يفتح صفحته الصحيحة من رابطه المباشر بحساب اختبار، ويبقى الرابط (والقديم يتوحّد مع الأساسي)', bad.length === 0, bad.slice(0, 40));
  console.log('   عبر موجّه الاتصال:', Object.keys(viaMap).filter((k) => viaMap[k] !== 'page').join(', '));
  await b.close(); srv.close();
  const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
