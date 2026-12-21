'use strict';
// اختبار دخان عبر المتصفحات: يفتح الموقع، يتنقل بين صفحات رئيسية، يتحقق من غياب أخطاء JavaScript الحقيقية ويقيس زمن التحميل والتنقل.
// لا يُفحَص أي شيء يخص البث/الجسر. المحركات: chromium | firefox | webkit (تُثبَّت في CI عبر `playwright install`؛ في بيئة التطوير هذه Chromium فقط).
//   PLAYWRIGHT_PATH=<...> node tests/perf/browser-smoke.js <deploy_dir> [engine=chromium] [--json]
const path = require('path'); const E = require('../routes/env'); const pw = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const ROOT = path.resolve(process.argv[2] || '_site'), ENGINE = (process.argv[3] && !process.argv[3].startsWith('--')) ? process.argv[3] : 'chromium', PORT = 9990 + Math.floor(Math.random() * 9);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await pw[ENGINE].launch({ args: ENGINE === 'chromium' ? ['--no-sandbox'] : [] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => { if (!/webgl|WebGL|SharedArrayBuffer/i.test(e.message)) errs.push(e.message.slice(0, 160)); });
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());   // بلا شبكة خارجية (Firebase/خطوط/CDN)
  const t0 = Date.now(); await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); const loadMs = Date.now() - t0; await sleep(2500);
  const nav = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; });
  const res = await p.evaluate(async () => { const t = []; for (const pg of ['home', 'faq', 'profile', 'home']) { try { const a = performance.now(); show(pg); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); t.push(Math.round(performance.now() - a)); } catch (e) { t.push(-1); } await new Promise((r) => setTimeout(r, 80)); } return t; });
  const active = await p.evaluate(() => (document.querySelector('.page.active') || {}).id);
  const out = { engine: ENGINE, version: b.version(), loadMs, dcl: nav.dcl, nav2Frame: res, activePage: active, pageErrors: errs.length, errors: errs.slice(0, 3), ok: errs.length === 0 && res.every((x) => x >= 0) && !!active };
  console.log(process.argv.includes('--json') ? JSON.stringify(out) : out); await b.close(); srv.close(); process.exit(out.ok ? 0 : 1);
})().catch((e) => { console.error('FATAL', e.message); process.exit(2); });
