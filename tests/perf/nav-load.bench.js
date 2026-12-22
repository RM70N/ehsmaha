'use strict';
// سرعة فتح الموقع (DCL/load/FCP) والتنقل بين الصفحات (زمن show() + إطار ما بعده) تحت تقليل أداء المعالج.
//   node tests/perf/nav-load.bench.js <deploy_dir> [cpuRate=4] [--json]
const path = require('path'); const E = require('../routes/env');
const ROOT = path.resolve(process.argv[2] || '_site'), RATE = +(process.argv[3] || 4), PORT = 9100 + Math.floor(Math.random() * 40);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } });
  if (process.env.EXTRA_CSS) await p.addInitScript((css) => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }); }, process.env.EXTRA_CSS);
  if (process.env.FONT_DELAY) await p.route(/fonts\.googleapis\.com/, async (r) => { await sleep(+process.env.FONT_DELAY); r.fulfill({ status: 200, contentType: 'text/css', body: '/* محاكاة */' }); });
  const errs = []; p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) errs.push(e.message); });
  await p.addInitScript(() => { window.__v = { lcp: 0, cls: 0, inp: 0, ev: [] }; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__v.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.__v.ev.push(e.duration); }).observe({ type: 'event', durationThreshold: 16, buffered: true }); } catch (e) {} });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const NETP = { slow4g: [150, 1.6e6 / 8], fast4g: [90, 9e6 / 8], wifi: [20, 30e6 / 8] }[process.env.NET || ''];
  if (NETP) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: NETP[0], downloadThroughput: NETP[1], uploadThroughput: NETP[1] }); }
  const t0 = Date.now(); await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); const loadWall = Date.now() - t0; await sleep(3500);
  const nav = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const f = performance.getEntriesByName('first-contentful-paint')[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), fcp: f ? Math.round(f.startTime) : null, transferKB: Math.round(performance.getEntriesByType('resource').reduce((a, r) => a + (r.transferSize || 0), 0) / 1024), requests: performance.getEntriesByType('resource').length }; });
  await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove()));
  const res = await p.evaluate(async () => {
    const pages = ['home', 'faq', 'profile', 'home', 'faq', 'home']; const times = [], after = [];
    for (let k = 0; k < 4; k++) for (const pg of pages) { try { const t = performance.now(); show(pg); times.push(performance.now() - t); const a = performance.now(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); after.push(performance.now() - a); } catch (e) {} await new Promise((r) => setTimeout(r, 60)); }
    const s = (x) => x.slice().sort((a, b) => a - b); const T = s(times), A = s(after);
    return { n: times.length, showMsAvg: +(times.reduce((a, b) => a + b, 0) / times.length).toFixed(1), showMsMax: +T[T.length - 1].toFixed(1), nextFrameP95: +A[Math.floor(A.length * 0.95)].toFixed(1), nextFrameMax: +A[A.length - 1].toFixed(1) };
  });
  const vit = await p.evaluate(async () => { const v = window.__v; const items = Array.from(document.querySelectorAll('#side-drawer a, #side-drawer button, .nav-item, [data-go]')).slice(0, 6); return { lcp: Math.round(v.lcp), cls: +v.cls.toFixed(3), tapTargets: items.length }; });
  for (let k = 0; k < 8; k++) { try { await p.mouse.click(640, 400); } catch (e) {} await sleep(120); }
  const inp = await p.evaluate(() => { const a = window.__v.ev.slice().sort((x, y) => y - x); return a.length ? Math.round(a[Math.min(a.length - 1, Math.floor(a.length * 0.02))]) : 0; });
  const out = Object.assign(vit, { inp }, { cpuRate: RATE, net: process.env.NET || 'none', gzip: !!process.env.EHS_GZIP, loadWallMs: loadWall }, nav, res, { errors: errs.length });
  console.log(process.argv.includes('--json') ? JSON.stringify(out) : out);
  await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
