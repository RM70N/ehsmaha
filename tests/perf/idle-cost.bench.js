'use strict';
// كلفة الصفحة وهي «ساكنة» (بعد اكتمال التحميل): مجموع عمل الخيط الرئيسي وعدد الإطارات خلال نافذة 4 ثوانٍ، لصفحة محددة.
// تُستعمل لعزل أثر الحركات/الفلاتر: EXTRA_CSS لتجربة فرضية (A/B) دون تعديل الموقع.
//   [EXTRA_CSS=...] node tests/perf/idle-cost.bench.js <deploy_dir> [page=landing] [cpuRate=4]
const path = require('path'); const E = require('../routes/env'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROOT = path.resolve(process.argv[2] || '_site'), PAGE = process.argv[3] || 'landing', RATE = +(process.argv[4] || 4), PORT = 9800 + Math.floor(Math.random() * 40);
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } });
  if (process.env.EXTRA_CSS) await p.addInitScript((css) => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }); }, process.env.EXTRA_CSS);
  await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); await sleep(2500); await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove()));
  if (PAGE !== 'landing') { await p.evaluate((pg) => { try { show(pg); } catch (e) {} }, PAGE); await sleep(1500); }
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const events = []; cdp.on('Tracing.dataCollected', (d) => events.push(...d.value)); const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' }); await sleep(4000); await cdp.send('Tracing.end'); await done;
  const mt = new Set(events.filter((e) => e.ph === 'M' && e.name === 'thread_name' && e.args.name === 'CrRendererMain').map((e) => e.pid + ':' + e.tid));
  const agg = {}; events.filter((e) => e.ph === 'X' && e.dur && mt.has(e.pid + ':' + e.tid)).forEach((e) => { const a = (agg[e.name] = agg[e.name] || { ms: 0, n: 0 }); a.ms += e.dur / 1000; a.n++; });
  const g = (k) => agg[k] ? Math.round(agg[k].ms) : 0; const busy = g('RunTask');
  const out = { page: PAGE, cpuRate: RATE, mainBusyMs: busy, busyPct: Math.round(busy / 40), commitMs: g('Commit'), layoutMs: g('Layout'), styleMs: g('UpdateLayoutTree'), paintMs: g('Paint'), scriptMs: g('FunctionCall') + g('FireAnimationFrame') + g('TimerFire'), frames: (agg['Commit'] || { n: 0 }).n };
  console.log(process.argv.includes('--json') ? JSON.stringify(out) : out); await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
