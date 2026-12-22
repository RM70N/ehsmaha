'use strict';
// يلتقط CPU profile (CDP Profiler) لمرحلة محددة من دورة لعبة ويطبع أعلى الدوال استهلاكًا (وقت ذاتي) — لتحديد السبب الجذري بدل التخمين.
//   SITE_ROOT=<dir> node tests/perf/game-profile.js <tag> <phase: join|round|play|exit> [n=40] [cpuRate=4]
process.env.PERF_HIDE_LOADER = '1'; const H = require('../bridge/harness'); const games = require('../bridge/games');
const TAG = process.argv[2], PHASE = process.argv[3] || 'join', N = +(process.argv[4] || 40), RATE = +(process.argv[5] || 4);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const STREAMER = 'streamer1';
const ROUND = { gw: 'gwStartRound', main: 'startRound', sniper: 'startSniperRound', hz: 'startHzRound', rou: 'startRouletteRound', bomb: 'startBombRound', box: 'startBoxRound', cr: 'startCrRound', mz: 'startMzRound', ev: 'startEvRound', ll: 'startLastLetterRound', wai: 'startWAIRound', ig: 'startIGRound', rw: 'startRWRound', pgs: 'startPGRound', lsc: 'startLSCRound', wr: 'startWRRound', draw: 'startDrawRound', cw: 'startCountryWarRound', cs: 'startCrownStealRound', chairs: 'chairsStartRoundClick', tug: 'startTugRound', rlgl: 'startRlglRound', 'volcanic-lands': 'vlStart', cannon: 'cannonStartRound' };
(async () => {
  const g = games.find((x) => x.tag === TAG); if (!g) throw new Error('لعبة غير معروفة ' + TAG);
  await H.serveSite(); const browser = await H.launchBrowser();
  const page = await H.newPage(browser, { query: process.env.PERF_DEBUG ? '?debug=1' : '' }); const cdp = await page.context().newCDPSession(page);
  await H.linkAccount(page, STREAMER); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  await H.launch(page, g); await sleep(800);
  const kw = g.kw != null ? g.kw : (g.kwExpr ? await page.evaluate((e) => (0, eval)(e), g.kwExpr) : 'مرحبا');
  const prof = async (fn) => { await cdp.send('Profiler.start'); await fn(); const { profile } = await cdp.send('Profiler.stop'); return profile; };
  const join = async () => { await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: N, prefix: TAG + '_p', text: kw, identity: { isFollowerOfAnchor: true }, perMs: Math.floor(3000 / N) }); await sleep(5500); };
  const round = async () => { if (ROUND[TAG]) await page.evaluate(async (fn) => { try { await window[fn](); } catch (e) {} }, ROUND[TAG]); await sleep(1500); };
  const play = async () => { for (const [k, t] of [['1', '1'], ['2', '٢'], ['3', 'اختيار'], ['4', kw], ['5', 'قمر']]) await H.ctl(H.PRIMARY, { cmd: 'chat', user: STREAMER, viewer: TAG + '_p' + k, text: t, identity: { isFollowerOfAnchor: true } }); await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: 120, prefix: TAG + '_c', text: 'قمر', identity: { isFollowerOfAnchor: true }, perMs: 25 }); await sleep(5000); };
  const exit = async () => { await page.evaluate(() => { try { goHome(); } catch (e) {} }); await sleep(1500); };
  if (process.env.TRACE) {
    const events = []; cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
    const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
    const runner = { join, round, play, exit }[PHASE];
    if (PHASE !== 'join') { await join(); if (PHASE !== 'round') { await round(); if (PHASE !== 'play') await play(); } }
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,v8,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
    await runner(); await cdp.send('Tracing.end'); await done;
    const mainTids = new Set(events.filter((e) => e.ph === 'M' && e.name === 'thread_name' && e.args.name === 'CrRendererMain').map((e) => e.pid + ':' + e.tid));
    const agg = {}; events.filter((e) => e.ph === 'X' && e.dur && mainTids.has(e.pid + ':' + e.tid)).forEach((e) => { const a = (agg[e.name] = agg[e.name] || { ms: 0, n: 0 }); a.ms += e.dur / 1000; a.n++; });
    console.log('main-thread trace (throttled ms):'); Object.entries(agg).sort((a, b) => b[1].ms - a[1].ms).slice(0, 16).forEach(([k, v]) => console.log(String(v.ms.toFixed(0)).padStart(7) + 'ms x' + String(v.n).padEnd(6) + k));
    await browser.close(); process.exit(0);
  }
  let profile;
  if (PHASE === 'join') profile = await prof(join);
  else { await join(); if (PHASE === 'round') profile = await prof(round); else { await round(); if (PHASE === 'play') profile = await prof(play); else { await play(); profile = await prof(exit); } } }
  const self = {}; const byId = new Map(profile.nodes.map((n) => [n.id, n])); const dt = profile.timeDeltas; const total = dt.reduce((a, b) => a + b, 0);
  profile.samples.forEach((id, i) => { const n = byId.get(id); const cf = n.callFrame; const k = (cf.functionName || '(anon)') + ' ' + (cf.url || '').replace(/^.*localhost:\d+/, '') + ':' + cf.lineNumber; self[k] = (self[k] || 0) + dt[i]; });
  // الوقت الشامل (inclusive): كل دالة مع ما تستدعيه — يكشف الدالة التطبيقية المسؤولة وليس فقط الدالة الأخيرة
  const parent = new Map(); profile.nodes.forEach((n) => (n.children || []).forEach((c) => parent.set(c, n.id)));
  const incl = {}; profile.samples.forEach((id, i) => { const seen = new Set(); let cur = id; while (cur != null) { const cf = byId.get(cur).callFrame; const k = (cf.functionName || '(anon)') + ' ' + (cf.url || '').replace(/^.*localhost:\d+/, '') + ':' + cf.lineNumber; if (!seen.has(k)) { seen.add(k); incl[k] = (incl[k] || 0) + dt[i]; } cur = parent.get(cur); } });
  console.log('--- inclusive (app code, بدون three/المتصفح)');
  Object.entries(incl).filter(([k]) => !/three\.min|\(root\)|\(program\)|\(idle\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([k, v]) => console.log(String((v / 1000).toFixed(0)).padStart(7) + 'ms ' + (100 * v / total).toFixed(1).padStart(5) + '%  ' + k.slice(0, 150)));
  console.log('--- self');
  const rows = Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 18);
  console.log('total sampled ms (throttled):', Math.round(total / 1000));
  rows.forEach(([k, v]) => console.log(String((v / 1000).toFixed(0)).padStart(7) + 'ms ' + (100 * v / total).toFixed(1).padStart(5) + '%  ' + k.slice(0, 150)));
  await browser.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
