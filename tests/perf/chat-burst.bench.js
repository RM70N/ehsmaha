'use strict';
// استقبال تعليقات البث: موجة انضمام (كلمة الانضمام) ثم موجة تعليقات أثناء الراوند — زمن المعالجة المتزامن وسلاسة الإطارات، وسلامة النتيجة.
//   node tests/perf/chat-burst.bench.js <deploy_dir> [joiners=80] [chatMsgs=400] [cpuRate=4] [--json]
const path = require('path'); const E = require('../routes/env');
const ROOT = path.resolve(process.argv[2] || '_site'), J = +(process.argv[3] || 80), M = +(process.argv[4] || 400), RATE = +(process.argv[5] || 4), PORT = 9040 + Math.floor(Math.random() * 40);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 606, height: 1080 } });
  const errs = []; p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) errs.push(e.message); });
  await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); await sleep(3000);
  await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove()));
  await p.evaluate(() => { try { show('countrywar'); } catch (e) {} cwKeyword = 'انضم'; });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE }); await cdp.send('Performance.enable');
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const run = (label, fn, arg) => p.evaluate(async ([fnSrc, arg]) => {
    const deltas = []; let last = performance.now(), go = true; const loop = (t) => { if (!go) return; deltas.push(t - last); last = t; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    const t0 = performance.now(); const r = await (0, eval)('(' + fnSrc + ')')(arg); const syncMs = performance.now() - t0; await new Promise((r2) => setTimeout(r2, 800)); go = false; deltas.shift(); deltas.sort((a, b) => a - b);
    return Object.assign({ syncMs: Math.round(syncMs), p95: deltas[Math.floor(deltas.length * 0.95)], p99: deltas[Math.floor(deltas.length * 0.99)], worst: deltas[deltas.length - 1] }, r);
  }, [fn.toString(), arg]);
  const m0 = await m();
  const join = await run('join', async (J) => {
    const msgs = []; for (let i = 0; i < J; i++) msgs.push({ type: 'chat', comment: 'انضم', user: { uniqueId: 'j' + i, nickname: 'J' + i, profilePictureUrl: '' }, uniqueId: 'j' + i, nickname: 'J' + i });
    const t = performance.now(); cwHandleEvent({ messages: msgs }); return { joined: cwParticipants.size, activeBefore: cwActiveCountries.length, handleMs: Math.round(performance.now() - t) };
  }, J);
  await p.evaluate(() => { startCountryWarRound(); });
  await sleep(500);
  const chat = await run('chat', async (M) => {
    const msgs = []; for (let i = 0; i < M; i++) msgs.push({ type: 'chat', comment: 'مرحبا ' + i, uniqueId: 'j' + (i % 80), nickname: 'J' + (i % 80), user: { uniqueId: 'j' + (i % 80), nickname: 'J' + (i % 80), profilePictureUrl: '' } });
    const t = performance.now(); cwHandleEvent({ messages: msgs }); return { handleMs: Math.round(performance.now() - t), chatItemsInDom: document.querySelectorAll('#cw-chat-list .chat-item').length };
  }, M);
  const m1 = await m();
  const out = { joiners: J, chatMsgs: M, cpuRate: RATE, join, chat, layouts: m1.LayoutCount - m0.LayoutCount, styleRecalcs: m1.RecalcStyleCount - m0.RecalcStyleCount, errors: errs.length };
  console.log(process.argv.includes('--json') ? JSON.stringify(out) : out);
  await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
