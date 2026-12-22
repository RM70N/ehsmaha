'use strict';
// تكلفة إقصاء الدول بشبكة حرب الدول: عدد مرات حساب التخطيط/الستايل ومدة التنفيذ لكل إقصاء، + سلامة عدد البطاقات والأرقام والتحريك.
//   node tests/perf/cw-grid.bench.js <deploy_dir> [participants=85] [eliminations=40] [cpuRate=4] [--json]
const path = require('path'); const E = require('../routes/env');
const ROOT = path.resolve(process.argv[2] || '_site'), N = +(process.argv[3] || 85), K = +(process.argv[4] || 40), RATE = +(process.argv[5] || 4), PORT = 8930 + Math.floor(Math.random() * 50);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 606, height: 1080 } });
  const errs = []; p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) errs.push(e.message); });
  await p.route('**/flagcdn.com/**', (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><rect width="3" height="2" fill="#4a7"/></svg>' }));
  await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); await sleep(3000);
  await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove()));
  await p.evaluate(async (N) => { for (let i = 0; i < N; i++) cwParticipants.set('u' + i, { uniqueId: 'u' + i, nickname: 'P' + i, avatar: '' }); try { show('countrywar'); } catch (e) {} startCountryWarRound(); await new Promise((r) => setTimeout(r, 800)); }, N);
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE }); await cdp.send('Performance.enable');
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const m0 = await m();
  const out = await p.evaluate(async (K) => {
    const times = [], deltas = []; let last = performance.now(), run = true; const loop = (t) => { if (!run) return; deltas.push(t - last); last = t; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    for (let i = 0; i < K; i++) {
      cwTurnUid = cwActiveCountries[0].uid; const name = cwActiveCountries[Math.floor(cwActiveCountries.length / 2)].name;
      const t = performance.now(); cwEliminateCountry(name, 'streamer', true); times.push(performance.now() - t);
      cwSpinning = false; cwRoundToken++;   // يمنع اللف التلقائي أثناء القياس
      await new Promise((r) => setTimeout(r, 120));
    }
    run = false; await new Promise((r) => setTimeout(r, 700));
    const cards = [...document.querySelectorAll('#cw-countries-grid .rd-ccard:not(.cw-ghost)')];
    const ids = new Set(cards.map((c) => c.id));
    return { times, deltas, cards: cards.length, uniqueIds: ids.size, active: cwActiveCountries.length, ghosts: document.querySelectorAll('#cw-countries-grid .cw-ghost').length, nums: cards.slice(0, 3).map((c) => c.querySelector('.rd-cnum').textContent).join(','), anyStuckTransform: cards.some((c) => c.style.transform && c.style.transform !== '') };
  }, K);
  const m1 = await m(); const d = out.deltas.slice(2).sort((a, b) => a - b), q = (x) => d[Math.min(d.length - 1, Math.floor(d.length * x))]; const ts = out.times.slice().sort((a, b) => a - b);
  const res = { participants: N, eliminations: K, cpuRate: RATE, elimCallMsAvg: +(out.times.reduce((a, b) => a + b, 0) / out.times.length).toFixed(1), elimCallMsMax: +ts[ts.length - 1].toFixed(1),
    layoutsPerElim: +((m1.LayoutCount - m0.LayoutCount) / K).toFixed(1), styleRecalcsPerElim: +((m1.RecalcStyleCount - m0.RecalcStyleCount) / K).toFixed(1), layoutMsPerElim: +(((m1.LayoutDuration - m0.LayoutDuration) * 1000) / K).toFixed(1),
    domNodesAdded: m1.Nodes - m0.Nodes, frameP95: +q(0.95).toFixed(1), frameP99: +q(0.99).toFixed(1), over100: d.filter((x) => x > 100).length, cardsFinal: out.cards, activeFinal: out.active, uniqueIds: out.uniqueIds, ghostsLeft: out.ghosts, stuckTransform: out.anyStuckTransform, firstNums: out.nums, errors: errs.length };
  console.log(process.argv.includes('--json') ? JSON.stringify(res) : res);
  await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
