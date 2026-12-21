'use strict';
// فحص دورة الحياة: بعد فتح كل لعبة ستريمر والرجوع للرئيسية، هل بقيت مؤقتات setInterval أو حلقات requestAnimationFrame أو عقد DOM زائدة؟
// (القياس بأدوات حقن في الاختبار فقط — لا يُغيَّر أي شيء عالمياً في الموقع.)
//   node tests/perf/lifecycle.bench.js <deploy_dir> [rounds=3] [--json]
const path = require('path'); const E = require('../routes/env');
const ROOT = path.resolve(process.argv[2] || '_site'), ROUNDS = +(process.argv[3] || 3), PORT = 8990 + Math.floor(Math.random() * 40);
const R = require('../../shared/routes.js'); const games = (R.ROUTES || R).filter((r) => r.kind === 'game' && r.section === 'streamer' && r.open).map((r) => ({ key: r.key, open: r.open }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) errs.push(e.message); });
  await p.addInitScript(() => {
    window.__iv = new Set(); window.__raf = 0; window.__rafPending = 0; window.__listeners = 0;
    const si = window.setInterval, ci = window.clearInterval; window.setInterval = function (f, t) { const id = si.apply(this, arguments); window.__iv.add(id); return id; }; window.clearInterval = function (id) { window.__iv.delete(id); return ci.call(this, id); };
    const raf = window.requestAnimationFrame; window.requestAnimationFrame = function (cb) { window.__rafPending++; return raf.call(this, function (t) { window.__raf++; window.__rafPending--; return cb(t); }); };
  });
  await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); await sleep(3500);
  await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove()));
  const snap = async () => { await sleep(700); const a = await p.evaluate(() => ({ iv: window.__iv.size, nodes: document.getElementsByTagName('*').length, raf0: window.__raf })); await sleep(1000); const c = await p.evaluate(() => window.__raf); return { intervals: a.iv, nodes: a.nodes, rafPerSec: c - a.raf0 }; };
  const base = await snap(); const rows = [];
  for (const g of games) {
    const before = await snap(); let err = '';
    for (let k = 0; k < ROUNDS; k++) { try { await p.evaluate((g) => { if (typeof window[g.open] === 'function') window[g.open](); }, g); } catch (e) { err = String(e.message).slice(0, 60); } await sleep(450); try { await p.evaluate(() => { if (typeof goHome === 'function') goHome(); else show('home'); }); } catch (e) {} await sleep(350); }
    const after = await snap(); rows.push({ game: g.key, intervalsBefore: before.intervals, intervalsAfter: after.intervals, rafBefore: before.rafPerSec, rafAfter: after.rafPerSec, nodesDelta: after.nodes - before.nodes, err });
  }
  const leaks = rows.filter((r) => r.intervalsAfter > r.intervalsBefore || r.rafAfter > r.rafBefore + 5 || r.nodesDelta > 400);
  const out = { baseIdle: base, games: rows.length, leaky: leaks, finalIdle: await snap(), errors: errs.length };
  console.log(process.argv.includes('--json') ? JSON.stringify(out) : JSON.stringify(out, null, 1));
  await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
