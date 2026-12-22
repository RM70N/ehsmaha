'use strict';
// CPU profile لفتح الموقع كاملاً (حتى ظهور أول صفحة): أعلى الدوال شمولاً وذاتياً — لتحديد ما يؤخّر ظهور الصفحة الأولى.
//   node tests/perf/load-profile.js <deploy_dir> [cpuRate=4]
const path = require('path'); const E = require('../routes/env'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROOT = path.resolve(process.argv[2] || '_site'), RATE = +(process.argv[3] || 4), PORT = 9700 + Math.floor(Math.random() * 40);
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const IDLE = process.argv.includes('--idle'); const PG = (process.argv.find((a) => a.startsWith('--page=')) || '').slice(7);
  if (!IDLE) await cdp.send('Profiler.start'); await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' });
  if (IDLE) { await sleep(3500); await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove())); if (PG) { await p.evaluate((pg) => { try { show(pg); } catch (e) {} }, PG); await sleep(1500); } await cdp.send('Profiler.start'); await sleep(5000); } else await sleep(3500); const { profile } = await cdp.send('Profiler.stop');
  const byId = new Map(profile.nodes.map((n) => [n.id, n])); const dt = profile.timeDeltas; const total = dt.reduce((a, c) => a + c, 0);
  const parent = new Map(); profile.nodes.forEach((n) => (n.children || []).forEach((c) => parent.set(c, n.id)));
  const key = (n) => { const cf = n.callFrame; return (cf.functionName || '(anon)') + ' ' + (cf.url || '').replace(/^.*localhost:\d+/, '').slice(-60) + ':' + cf.lineNumber; };
  const incl = {}, self = {}; profile.samples.forEach((id, i) => { const seen = new Set(); let cur = id; let first = true; while (cur != null) { const k = key(byId.get(cur)); if (first) { self[k] = (self[k] || 0) + dt[i]; first = false; } if (!seen.has(k)) { seen.add(k); incl[k] = (incl[k] || 0) + dt[i]; } cur = parent.get(cur); } });
  const show = (o, n) => Object.entries(o).filter(([k]) => !/\(root\)|\(program\)|\(idle\)/.test(k)).sort((a, c) => c[1] - a[1]).slice(0, n).forEach(([k, v]) => console.log(String((v / 1000).toFixed(0)).padStart(7) + 'ms ' + (100 * v / total).toFixed(1).padStart(5) + '%  ' + k));
  console.log('total sampled ms:', Math.round(total / 1000), ' (program):', Math.round((self['(program) :-1'] || 0) / 1000), ' (idle):', Math.round((self['(idle) :-1'] || 0) / 1000)); console.log('--- inclusive'); show(incl, 28); console.log('--- self'); show(self, 14);
  await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
