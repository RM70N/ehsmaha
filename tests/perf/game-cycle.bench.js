'use strict';
// دورة لعب فعلية لكل لعبة ستريمر عبر سيرفر الجسر الحقيقي (fake connector): فتح ← انتظار ← انضمام دفعة ← بدء الجولة ← تفاعلات ← خروج.
// يقيس لكل مرحلة: زمن الإطار (متوسط/p95/p99/أقصى/عدد >50ms) والمهام الطويلة (>50ms) ومجموعها، ومقدار الـheap.
// ملاحظة: يعمل بدون ?debug=1 (وضع التشخيص يركّب مغلفات تضيف كلفة لكل انضمام وتُشوّه القياس)؛ PERF_DEBUG=1 لتفعيله.
// القياس بحقنٍ داخل صفحة الاختبار فقط (لا شيء يُضاف للموقع). الجسر: tests/bridge/servers.sh start
//   SITE_ROOT=<dir> node tests/perf/game-cycle.bench.js [n=40] [cpuRate=4] [from=1] [to=99] > out.json
process.env.PERF_HIDE_LOADER = '1'; const H = require('../bridge/harness'); const games = require('../bridge/games');
const N = +(process.argv[2] || 40), RATE = +(process.argv[3] || 4), FROM = +(process.argv[4] || 1), TO = +(process.argv[5] || 99), SPAN = 3000;
const STREAMER = 'streamer1'; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function guard(p, label, stuck, ms = 25000) { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => { stuck.push(label); rej(new Error('STUCK ' + label)); }, ms); })]).finally(() => clearTimeout(t)); }
const CAPS = { cr: ['cr-maxracers', 30], mz: ['mz-maxplayers', 30], ev: ['ev-maxplayers', 40], rlgl: ['rlgl-max-players', 50], glz: ['glz-maxplayers', 40], 'volcanic-lands': ['volcanic-lands-maxplayers', 60], cannon: ['cannon-s-max', 100] };
const ROUND = { gw: 'gwStartRound', main: 'startRound', sniper: 'startSniperRound', hz: 'startHzRound', rou: 'startRouletteRound', bomb: 'startBombRound', box: 'startBoxRound', cr: 'startCrRound', mz: 'startMzRound', ev: 'startEvRound', ll: 'startLastLetterRound', wai: 'startWAIRound', ig: 'startIGRound', rw: 'startRWRound', pgs: 'startPGRound', lsc: 'startLSCRound', wr: 'startWRRound', draw: 'startDrawRound', cw: 'startCountryWarRound', cs: 'startCrownStealRound', chairs: 'chairsStartRoundClick', findball: 'findballStartRoundClick', tug: 'startTugRound', rlgl: 'startRlglRound', 'volcanic-lands': 'vlStart', cannon: 'cannonStartRound' };
const INSTALL = () => {
  window.__ph = 'idle'; window.__F = {}; window.__L = {};
  let last = performance.now();
  (function loop(t) { const d = t - last; last = t; const a = (window.__F[window.__ph] = window.__F[window.__ph] || []); if (a.length < 6000) a.push(d); requestAnimationFrame(loop); })(performance.now());
  try { window.__lo = new PerformanceObserver((l) => l.getEntries().forEach((e) => { const a = (window.__L[window.__ph] = window.__L[window.__ph] || []); a.push(Math.round(e.duration)); })); window.__lo.observe({ type: 'longtask' }); } catch (e) {}
};
const stat = (a) => { if (!a || a.length < 3) return null; a = a.slice(1).sort((x, y) => x - y); const q = (p) => a[Math.min(a.length - 1, Math.floor(a.length * p))]; return { frames: a.length, avg: +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(1), p95: +q(0.95).toFixed(1), p99: +q(0.99).toFixed(1), max: +a[a.length - 1].toFixed(1), over50: a.filter((x) => x > 50).length }; };
(async () => {
  await H.serveSite(); const browser = await H.launchBrowser();
  const fresh = async () => { const pg = await H.newPage(browser, { query: process.env.PERF_DEBUG ? '?debug=1' : '' }); const c = await pg.context().newCDPSession(pg); await c.send('Performance.enable'); await pg.evaluate(INSTALL); await H.linkAccount(pg, STREAMER); await c.send('Emulation.setCPUThrottlingRate', { rate: RATE }); return [pg, c]; };
  let [page, cdp] = await fresh();
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); const m = (await cdp.send('Performance.getMetrics')).metrics.find((x) => x.name === 'JSHeapUsedSize'); return m ? +(m.value / 1048576).toFixed(1) : null; };
  const results = []; let i = 0;
  for (const g of games) {
    i++; if (i < FROM || i > TO) continue;
    const stuck = []; const tag = g.tag; const r = { n: i, tag, name: g.name };
    const err0 = page._errors.length;
    const ph = (name) => page.evaluate((n) => { window.__ph = n; }, name);
    try {
      await guard(page.evaluate(() => { try { goHome(); } catch (e) {} try { joinDiagLog.length = 0; } catch (e) {} window.__F = {}; window.__L = {}; }), 'reset', stuck);
      r.heap0 = await heap();
      if (CAPS[tag]) g.inputs = Object.assign({}, g.inputs, { [CAPS[tag][0]]: String(CAPS[tag][1]) });
      await ph('launch'); const l = await guard(H.launch(page, g), 'launch', stuck); r.launchErr = l.err || null; await sleep(800);
      const kw = g.kw != null ? g.kw : (g.kwExpr ? await page.evaluate((e) => (0, eval)(e), g.kwExpr) : (tag === 'volcanic-lands' ? 'بركان' : 'مرحبا'));
      if (tag === 'draw') { await page.evaluate(() => { try { startDrawRound(); } catch (e) {} }); await sleep(300); }
      await ph('join');
      await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: N, prefix: tag + '_p', text: kw, identity: { isFollowerOfAnchor: true }, perMs: Math.floor(SPAN / N) });
      await sleep(SPAN + 2500);
      r.joined = g.pmap ? await page.evaluate((e) => { try { return (0, eval)(e).size; } catch (x) { return null; } }, g.pmap) : null;
      await ph('round');
      if (ROUND[tag] && tag !== 'draw') r.roundErr = await guard(page.evaluate(async (fn) => { try { await window[fn](); return null; } catch (e) { return e.message; } }, ROUND[tag]), 'round', stuck);
      await sleep(1500);
      await ph('play');
      for (const [k, text] of [['1', '1'], ['2', '٢'], ['3', 'اختيار'], ['4', kw], ['5', 'قمر']]) await H.ctl(H.PRIMARY, { cmd: 'chat', user: STREAMER, viewer: tag + '_p' + k, text, identity: { isFollowerOfAnchor: true } });
      await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: 120, prefix: tag + '_c', text: 'قمر', identity: { isFollowerOfAnchor: true }, perMs: 25 });
      await sleep(5000);
      await ph('exit'); await page.evaluate(() => { try { goHome(); } catch (e) {} }); await sleep(1200);
      await ph('idle');
      const data = await page.evaluate(() => ({ F: window.__F, L: window.__L }));
      r.phases = {}; for (const k of ['launch', 'join', 'round', 'play', 'exit']) { const s = stat(data.F[k]); const lt = data.L[k] || []; r.phases[k] = Object.assign({}, s, { longTasks: lt.length, longTaskMs: lt.reduce((a, x) => a + x, 0), longTaskMax: Math.max(0, ...lt) }); }
      r.heap1 = await heap(); r.pageErrors = page._errors.slice(err0).slice(0, 3); r.stuck = stuck;
      results.push(r); if (process.env.GC_JSONL) require('fs').appendFileSync(process.env.GC_JSONL, JSON.stringify(r) + '\n');
      console.error(i + ' ' + tag + ' joined=' + r.joined + ' play.p95=' + (r.phases.play.p95 || '-') + ' round.max=' + (r.phases.round.max || '-') + ' heap ' + r.heap0 + '→' + r.heap1 + ' err=' + r.pageErrors.length);
    } catch (e) {
      results.push({ n: i, tag, error: e.message, stuck, pageErrors: page._errors.slice(-3) }); console.error(i + ' ' + tag + ' STUCK ' + stuck.join(','));
      try { await page.context().close(); } catch (x) {} [page, cdp] = await fresh();
    }
  }
  console.log(JSON.stringify({ cpuRate: RATE, participants: N, results }, null, 1)); await browser.close(); process.exit(0);
})();
