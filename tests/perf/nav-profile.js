'use strict';
// CPU profile للتنقل المتكرر بين الصفحات (show) — أين يذهب الوقت بعد كل تنقّل.
//   node tests/perf/nav-profile.js <deploy_dir> [cpuRate=4] [pages=home,faq,profile]
const path = require('path'); const E = require('../routes/env'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROOT = path.resolve(process.argv[2] || '_site'), RATE = +(process.argv[3] || 4), PAGES = (process.argv[4] || 'home,faq,profile').split(','), PORT = 9950 + Math.floor(Math.random() * 40);
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } });
  const cdp = await p.context().newCDPSession(p); await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); await sleep(3000); await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove()));
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  await cdp.send('Profiler.start');
  const frames = await p.evaluate(async (pages) => { const out = []; for (let k = 0; k < 4; k++) for (const pg of pages) { show(pg); const t = performance.now(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); out.push(performance.now() - t); await new Promise((r) => setTimeout(r, 120)); } return out; }, PAGES);
  const { profile } = await cdp.send('Profiler.stop');
  const byId = new Map(profile.nodes.map((n) => [n.id, n])); const dt = profile.timeDeltas; const total = dt.reduce((a, c) => a + c, 0);
  const parent = new Map(); profile.nodes.forEach((n) => (n.children || []).forEach((c) => parent.set(c, n.id)));
  const key = (n) => { const cf = n.callFrame; return (cf.functionName || '(anon)') + ' ' + (cf.url || '').replace(/^.*localhost:\d+/, '').slice(-50) + ':' + cf.lineNumber; };
  const incl = {}; profile.samples.forEach((id, i) => { const seen = new Set(); let cur = id; while (cur != null) { const k = key(byId.get(cur)); if (!seen.has(k)) { seen.add(k); incl[k] = (incl[k] || 0) + dt[i]; } cur = parent.get(cur); } });
  frames.sort((a, c) => a - c); console.log('double-rAF after show(): avg', (frames.reduce((a, c) => a + c, 0) / frames.length).toFixed(0), 'p95', frames[Math.floor(frames.length * 0.95)].toFixed(0), 'max', frames[frames.length - 1].toFixed(0), 'ms; sampled', Math.round(total / 1000), 'ms');
  Object.entries(incl).filter(([k]) => !/\(root\)|\(program\)|\(idle\)/.test(k)).sort((a, c) => c[1] - a[1]).slice(0, 18).forEach(([k, v]) => console.log(String((v / 1000).toFixed(0)).padStart(7) + 'ms ' + (100 * v / total).toFixed(1).padStart(5) + '%  ' + k));
  console.log('(program) native ms:', Math.round(profile.samples.reduce((a, id, i) => a + (byId.get(id).callFrame.functionName === '(program)' ? dt[i] : 0), 0) / 1000));
  await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
