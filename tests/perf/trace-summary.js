'use strict';
// يلتقط Trace من Chromium أثناء دوران القرعة ويلخّص أين يذهب الوقت (Layout/Style/Paint/Composite/Script...).
//   node tests/perf/trace-summary.js <deploy_dir> [participants=84] [cpuRate=4]
const path = require('path'); const fs = require('fs'); const E = require('../routes/env');
const ROOT = path.resolve(process.argv[2] || '_site'), N = +(process.argv[3] || 84), RATE = +(process.argv[4] || 4), PORT = 8930 + Math.floor(Math.random() * 40);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 606, height: 1080 } });
  const png = fs.readFileSync(path.join(ROOT, 'assets/branding/icon-96.png'));
  await p.route('**/images.weserv.nl/**', async (r) => { await sleep(80); r.fulfill({ status: 200, contentType: 'image/png', body: png }); });
  await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); await sleep(3000);
  await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove()));
  await p.evaluate(async (N) => { for (let i = 0; i < N; i++) cwParticipants.set('u' + i, { uniqueId: 'u' + i, nickname: 'P' + i, avatar: 'https://x.example/a' + i + '.jpg' }); try { show('countrywar'); } catch (e) {} startCountryWarRound(); await new Promise((r) => setTimeout(r, 500)); }, N);
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const events = []; cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.invalidationTracking', transferMode: 'ReportEvents' });
  await p.evaluate(async () => { spinCountryWarWheel(); const t0 = performance.now(); while (cwSpinning && performance.now() - t0 < 20000) await new Promise((r) => setTimeout(r, 50)); });
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await done;
  const agg = {}; events.filter((e) => e.ph === 'X' && e.dur).forEach((e) => { const k = e.name; (agg[k] = agg[k] || { ms: 0, n: 0 }); agg[k].ms += e.dur / 1000; agg[k].n++; });
  const top = Object.entries(agg).sort((a, b) => b[1].ms - a[1].ms).slice(0, 14).map(([k, v]) => k + ': ' + v.ms.toFixed(0) + 'ms x' + v.n);
  console.log(top.join('\n'));
  const ult = events.filter((e) => e.name === 'UpdateLayoutTree' && e.dur).sort((a, b) => b.dur - a.dur).slice(0, 3).map((e) => ({ ms: Math.round(e.dur / 1000), elementCount: e.args && e.args.elementCount }));
  console.log('slowest UpdateLayoutTree:', JSON.stringify(ult));
  const inv = {}; events.filter((e) => e.name === 'StyleRecalcInvalidationTracking').forEach((e) => { const a = e.args && e.args.data || {}; const k = (a.reason || '?') + ' | ' + (a.extraData || '') + ' | ' + (a.nodeName || '') + ' ' + (a.selectorPart || ''); inv[k] = (inv[k] || 0) + 1; });
  console.log(Object.entries(inv).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => v + 'x ' + k).join('\n'));
  console.log('DOM nodes:', await p.evaluate(() => document.getElementsByTagName('*').length));
  await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
