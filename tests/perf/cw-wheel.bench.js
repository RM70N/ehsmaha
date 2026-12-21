'use strict';
// قياس سلاسة دوران «منشور القرعة» في حرب الدول: أزمنة الإطارات، المهام الطويلة، عدد إعادة بناء الصفوف، وأزمنة الصور.
// البيئة: Chromium بلا واجهة + تقليل أداء المعالج (CPU throttling) + محاكاة وسيط الصور (weserv) بتأخير ثابت — تُذكر كمحاكاة في التقرير.
//   node tests/perf/cw-wheel.bench.js <deploy_dir> [participants=84] [cpuRate=4] [--json]
const path = require('path'); const fs = require('fs'); const E = require('../routes/env');
const ROOT = path.resolve(process.argv[2] || '_site'), N = +(process.argv[3] || 84), RATE = +(process.argv[4] || 4), PORT = 8870 + Math.floor(Math.random() * 50);
const JSON_OUT = process.argv.includes('--json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch();
  const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 606, height: 1080 } });
  const errs = []; p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) errs.push(e.message); });
  const png = fs.readFileSync(path.join(ROOT, 'assets/branding/icon-96.png')); let imgReq = 0;
  await p.route('**/images.weserv.nl/**', async (r) => { imgReq++; await sleep(80); r.fulfill({ status: 200, contentType: 'image/png', body: png, headers: { 'cache-control': 'public, max-age=3600' } }); });
  await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); await sleep(3000);
  await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove()));
  if (process.env.EXTRA_CSS) await p.addStyleTag({ content: process.env.EXTRA_CSS });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  if (process.env.EXTRA_JS) await p.evaluate((j) => { window.__EXTRA_JS = j; }, process.env.EXTRA_JS);
  const res = await p.evaluate(async (N) => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    // عدّاد إعادة بناء مسار القرعة
    let rebuilds = 0, domWrites = 0; const d = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    Object.defineProperty(Element.prototype, 'innerHTML', { configurable: true, get() { return d.get.call(this); }, set(v) { if (this.id === 'cw-lens-track') rebuilds++; domWrites++; d.set.call(this, v); } });
    let dwTime = 0, dwCalls = 0; const _dw = window.drawCWWheel; window.drawCWWheel = function (a) { const t = performance.now(); const r = _dw.apply(this, arguments); dwTime += performance.now() - t; dwCalls++; return r; };
    const names = ['hamuwd', 'جواناه', 'NEXUS', 'u7bad', 'Lamar', 'فجر', 'دينا', 'Kori'];
    for (let i = 0; i < N; i++) { const u = { uniqueId: 'u' + i, nickname: names[i % names.length] + i, avatar: 'https://p16.example.com/avatar/' + i + '.jpeg' }; cwParticipants.set(u.uniqueId, u); if (typeof cwJoinParticipant !== 'function') throw new Error('no cw'); }
    try { show('countrywar'); } catch (e) {}
    startCountryWarRound(); await sleep(500);
    const deltas = [], longTasks = []; let last = performance.now(), run = true;
    const po = new PerformanceObserver((l) => l.getEntries().forEach((e) => longTasks.push(Math.round(e.duration)))); try { po.observe({ entryTypes: ['longtask'] }); } catch (e) {}
    let blankC = 0, framesC = 0; const tr = () => document.getElementById('cw-lens-track');
    const loop = (t) => { if (!run) return; deltas.push(t - last); last = t; const T = tr(); if (T) { const rows = [...T.children]; rows.forEach((row, i) => { const im = row.querySelector('img'); if (i >= 1 && i <= 2 && im && !(im.complete && im.naturalWidth > 0)) blankC++; }); framesC++; } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    const heap0 = performance.memory ? performance.memory.usedJSHeapSize : 0;
    if (window.__EXTRA_JS) { try { (0, eval)(window.__EXTRA_JS); } catch (e) { console.error(e); } await sleep(300); }
    const t0 = performance.now(); spinCountryWarWheel();
    while (cwSpinning && performance.now() - t0 < 20000) await sleep(50);
    const spinMs = Math.round(performance.now() - t0); await sleep(300); run = false; po.disconnect();
    // ما ظهر فعلاً بالمنتصف مقابل اختيار النظام
    const track = document.getElementById('cw-lens-track'); const line = track.children[+track.dataset.line || 1];
    const shown = line ? line.dataset.uid : null;
    const imgs = [...track.querySelectorAll('img')].map((i) => i.complete && i.naturalWidth > 0);
    return { blankC, dwTime: Math.round(dwTime), dwCalls, deltas, longTasks, spinMs, rebuilds, domWrites, turn: cwTurnUid, shown, heapMB: performance.memory ? Math.round((performance.memory.usedJSHeapSize - heap0) / 1e5) / 10 : null, imgsLoaded: imgs.length ? imgs.filter(Boolean).length + '/' + imgs.length : 'n/a' };
  }, N);
  const d = res.deltas.slice(2).sort((a, b) => a - b), q = (x) => d[Math.min(d.length - 1, Math.floor(d.length * x))];
  const out = { participants: N, cpuRate: RATE, spinMs: res.spinMs, frames: d.length, avgFrameMs: +(d.reduce((a, b) => a + b, 0) / d.length).toFixed(1), p95: +q(0.95).toFixed(1), p99: +q(0.99).toFixed(1), worst: +d[d.length - 1].toFixed(1),
    over50: d.filter((x) => x > 50).length, over100: d.filter((x) => x > 100).length, over250: d.filter((x) => x > 250).length, longTasks: res.longTasks.length, longTaskMax: Math.max(0, ...res.longTasks), rebuilds: res.rebuilds, blankVisibleRowFrames: res.blankC, drawWheelMsTotal: res.dwTime, drawWheelCalls: res.dwCalls, drawWheelAvgMs: +(res.dwTime / Math.max(1, res.dwCalls)).toFixed(2), weservRequests: imgReq, centerMatchesPick: res.turn === res.shown, imgsLoadedAtStop: res.imgsLoaded, errors: errs.length };
  console.log(JSON_OUT ? JSON.stringify(out) : out);
  await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
