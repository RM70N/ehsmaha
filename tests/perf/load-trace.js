'use strict';
// تفصيل زمن الخيط الرئيسي أثناء فتح الموقع: حسب نوع العمل (ParseHTML/Script/Layout/Style/Commit...) وحسب نافذة زمنية، مع زمن DCL/FCP/LCP.
//   node tests/perf/load-trace.js <deploy_dir> [cpuRate=4]
const path = require('path'); const E = require('../routes/env'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROOT = path.resolve(process.argv[2] || '_site'), RATE = +(process.argv[3] || 4), PORT = 9400 + Math.floor(Math.random() * 40);
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const events = []; cdp.on('Tracing.dataCollected', (d) => events.push(...d.value)); const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,v8,blink.user_timing,loading,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
  await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); await sleep(2500); await cdp.send('Tracing.end'); await done;
  const mainTids = new Set(events.filter((e) => e.ph === 'M' && e.name === 'thread_name' && e.args.name === 'CrRendererMain').map((e) => e.pid + ':' + e.tid));
  const ev = events.filter((e) => mainTids.has(e.pid + ':' + e.tid)); const t0 = Math.min(...ev.filter((e) => e.ts).map((e) => e.ts));
  const marks = {}; ev.filter((e) => /firstPaint|firstContentfulPaint|domContentLoadedEventEnd|loadEventEnd|largestContentfulPaint::Candidate/.test(e.name)).forEach((e) => { marks[e.name] = Math.round((e.ts - t0) / 1000); });
  const top = ev.filter((e) => e.ph === 'X' && e.dur && ['ParseHTML', 'EvaluateScript', 'v8.compile', 'FunctionCall', 'Layout', 'UpdateLayoutTree', 'Commit', 'Paint', 'ParseAuthorStyleSheet', 'TimerFire', 'EventDispatch', 'FireAnimationFrame', 'HitTest'].includes(e.name));
  const dcl = marks.domContentLoadedEventEnd || 1e9; const agg = {}; top.forEach((e) => { const ms = (e.ts - t0) / 1000; const k = e.name; (agg[k] = agg[k] || { all: 0, preDCL: 0, n: 0 }); agg[k].all += e.dur / 1000; agg[k].n++; if (ms < dcl) agg[k].preDCL += e.dur / 1000; });
  console.log('marks(ms):', JSON.stringify(marks)); console.log('type'.padEnd(22), 'total'.padStart(7), 'preDCL'.padStart(7), 'count');
  Object.entries(agg).sort((a, b) => b[1].preDCL - a[1].preDCL).forEach(([k, v]) => console.log(k.padEnd(22), v.all.toFixed(0).padStart(7), v.preDCL.toFixed(0).padStart(7), v.n));
  // أثقل ملفات السكربت تنفيذًا قبل DCL
  const sc = {}; ev.filter((e) => e.ph === 'X' && e.dur && e.name === 'EvaluateScript').forEach((e) => { const u = (e.args && e.args.data && e.args.data.url || '?').replace(/^.*localhost:\d+/, ''); sc[u] = (sc[u] || 0) + e.dur / 1000; });
  console.log('--- EvaluateScript (ms) أعلى 8'); Object.entries(sc).sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([k, v]) => console.log(v.toFixed(0).padStart(7), k));
  await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
