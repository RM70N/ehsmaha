'use strict';
// سرعة فتح الموقع (DCL/load/FCP) والتنقل بين الصفحات (زمن show() + إطار ما بعده) تحت تقليل أداء المعالج.
//   node tests/perf/nav-load.bench.js <deploy_dir> [cpuRate=4] [--json]
const path = require('path'); const E = require('../routes/env');
const ROOT = path.resolve(process.argv[2] || '_site'), RATE = +(process.argv[3] || 4), PORT = 9100 + Math.floor(Math.random() * 40);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) errs.push(e.message); });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const t0 = Date.now(); await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); const loadWall = Date.now() - t0; await sleep(3500);
  const nav = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const f = performance.getEntriesByName('first-contentful-paint')[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), fcp: f ? Math.round(f.startTime) : null, transferKB: Math.round(performance.getEntriesByType('resource').reduce((a, r) => a + (r.transferSize || 0), 0) / 1024), requests: performance.getEntriesByType('resource').length }; });
  await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove()));
  const res = await p.evaluate(async () => {
    const pages = ['home', 'faq', 'profile', 'home', 'faq', 'home']; const times = [], after = [];
    for (let k = 0; k < 4; k++) for (const pg of pages) { try { const t = performance.now(); show(pg); times.push(performance.now() - t); const a = performance.now(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); after.push(performance.now() - a); } catch (e) {} await new Promise((r) => setTimeout(r, 60)); }
    const s = (x) => x.slice().sort((a, b) => a - b); const T = s(times), A = s(after);
    return { n: times.length, showMsAvg: +(times.reduce((a, b) => a + b, 0) / times.length).toFixed(1), showMsMax: +T[T.length - 1].toFixed(1), nextFrameP95: +A[Math.floor(A.length * 0.95)].toFixed(1), nextFrameMax: +A[A.length - 1].toFixed(1) };
  });
  const out = Object.assign({ cpuRate: RATE, loadWallMs: loadWall }, nav, res, { errors: errs.length });
  console.log(process.argv.includes('--json') ? JSON.stringify(out) : out);
  await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
