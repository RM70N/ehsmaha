'use strict';
// اختبار تشغيل مستمر (Soak): تدوير ألعاب الستريمر عبر الجسر الحقيقي (فتح ← انضمام ← جولة ← تفاعلات ← خروج) لمدة محددة،
// مع أخذ عيّنة بعد كل دورة: heap بعد GC، عدد عقد DOM، مستمعي الأحداث (عبر CDP)، المؤقتات الجارية، عدد iframes/canvas، متوسط زمن الإطار.
// يحسب ميل heap/DOM/timers بالانحدار الخطي: ميل موجب مستمر = تسرّب. القياس بحقن داخل صفحة الاختبار فقط.
//   SITE_ROOT=<dir> node tests/perf/soak.bench.js <minutes=30> [cpuRate=2] [n=15] > soak.json   (الجسر: tests/bridge/servers.sh start)
process.env.PERF_HIDE_LOADER = '1'; const H = require('../bridge/harness'); const games = require('../bridge/games'); const fs = require('fs');
const MIN = +(process.argv[2] || 30), RATE = +(process.argv[3] || 2), N = +(process.argv[4] || 15); const STREAMER = 'streamer1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROUND = { gw: 'gwStartRound', main: 'startRound', sniper: 'startSniperRound', hz: 'startHzRound', rou: 'startRouletteRound', bomb: 'startBombRound', box: 'startBoxRound', cr: 'startCrRound', mz: 'startMzRound', ev: 'startEvRound', ll: 'startLastLetterRound', wai: 'startWAIRound', ig: 'startIGRound', rw: 'startRWRound', pgs: 'startPGRound', lsc: 'startLSCRound', wr: 'startWRRound', cw: 'startCountryWarRound', cs: 'startCrownStealRound', chairs: 'chairsStartRoundClick', tug: 'startTugRound', rlgl: 'startRlglRound', cannon: 'cannonStartRound' };
const ROT = (process.env.SOAK_GAMES || 'main,ll,cw,sniper,bomb,tug,cannon,gw,rou,chairs,draw,mz').split(',');
const slope = (ys) => { const n = ys.length; if (n < 3) return 0; const xs = ys.map((_, i) => i); const mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n; let nu = 0, de = 0; xs.forEach((x, i) => { nu += (x - mx) * (ys[i] - my); de += (x - mx) ** 2; }); return nu / de; };
(async () => {
  await H.serveSite(); const browser = await H.launchBrowser();
  const init = () => {
    window.__timers = new Set(); const si = window.setInterval, ci = window.clearInterval; window.setInterval = function () { const id = si.apply(this, arguments); window.__timers.add(id); return id; }; window.clearInterval = function (id) { window.__timers.delete(id); return ci.call(this, id); };
    window.__raf = 0; window.__F = []; let last = performance.now(); (function loop(t) { window.__F.push(t - last); if (window.__F.length > 4000) window.__F.shift(); last = t; requestAnimationFrame(loop); })(last);
  };
  const page = await H.newPage(browser, { query: process.env.PERF_DEBUG ? '?debug=1' : '', init }); const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
  await H.linkAccount(page, STREAMER); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const sample = async () => { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const dom = await page.evaluate(() => { const F = window.__F.slice(); window.__F.length = 0; F.sort((a, b) => a - b); return { nodes: document.getElementsByTagName('*').length, iframes: document.querySelectorAll('iframe').length, canvas: document.querySelectorAll('canvas').length, timers: window.__timers.size, listeners: Object.keys(homeGameListeners || {}).length, fp95: F.length > 5 ? +F[Math.floor(F.length * 0.95)].toFixed(1) : null }; });
    return Object.assign({ t: Math.round((Date.now() - T0) / 1000), heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(2), docs: m.Documents, domNodesCdp: m.Nodes, evListeners: m.JSEventListeners }, dom); };
  const keyShots = [];
  const keyCounts = () => page.evaluate(() => { const c = {}; for (const e of document.getElementsByTagName('*')) { let a = e.parentElement, k = '(root)'; while (a && a !== document.documentElement) { if (a.id) { k = '#' + a.id; break; } a = a.parentElement; } const key = k + ' > ' + e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : ''); c[key] = (c[key] || 0) + 1; } return c; });
  const T0 = Date.now(); const samples = [await sample()]; let cycle = 0; const errs0 = page._errors.length;
  while (Date.now() - T0 < MIN * 60000) {
    const tag = ROT[cycle % ROT.length]; const g = games.find((x) => x.tag === tag); cycle++; if (!g) continue;
    try {
      await page.evaluate(() => { try { goHome(); } catch (e) {} try { joinDiagLog.length = 0; } catch (e) {} }); await H.launch(page, g); await sleep(600);
      const kw = g.kw != null ? g.kw : 'مرحبا'; await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: N, prefix: tag + '_s' + cycle + '_', text: kw, identity: { isFollowerOfAnchor: true }, perMs: 80 }); await sleep(N * 80 + 1500);
      if (ROUND[tag]) await page.evaluate(async (fn) => { try { await window[fn](); } catch (e) {} }, ROUND[tag]); await sleep(1500);
      await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: 30, prefix: tag + '_m' + cycle + '_', text: 'قمر', identity: { isFollowerOfAnchor: true }, perMs: 40 }); await sleep(2500);
      // نصف الدورات خروج كامل (goHome) ونصفها تنقّل بالقائمة دون إنهاء الجلسة (يختبر فصل العرض عن الجلسة والعودة لنفس اللعبة)
      await page.evaluate((nav) => { try { nav ? show('home') : goHome(); } catch (e) {} }, cycle % 2 === 0); await sleep(1200);
    } catch (e) { console.error('cycle', cycle, tag, 'خطأ:', e.message.slice(0, 120)); }
    const s = await sample(); s.cycle = cycle; s.tag = tag; samples.push(s);
    // لقطة DOM مفصّلة حسب أقرب id (بعد الإحماء ثم دورياً) لتحديد مصدر أي نمو
    if (s.t > 600 && (!keyShots.length || s.t - keyShots[keyShots.length - 1].t > 1800) && tag === ROT[0]) keyShots.push({ t: s.t, nodes: s.nodes, keys: await keyCounts() });
    if (cycle % 25 === 0) fs.writeFileSync((process.env.SOAK_OUT || '/tmp/soak-out.json') + '.partial', JSON.stringify({ samples, keyShots }));
    console.error(('t=' + s.t + 's').padEnd(9), ('c' + cycle).padEnd(5), tag.padEnd(7), 'heap', s.heapMB, 'nodes', s.nodes, 'timers', s.timers, 'listeners', s.evListeners, 'iframes', s.iframes, 'canvas', s.canvas, 'fp95', s.fp95);
  }
  const tail = samples.slice(Math.floor(samples.length / 3)); // نتجاهل الثلث الأول (إحماء/تحميل كسول لمرة واحدة)
  const report = { minutes: MIN, cpuRate: RATE, participants: N, cycles: cycle, pageErrors: page._errors.slice(errs0).length, firstHeap: samples[0].heapMB, lastHeap: samples[samples.length - 1].heapMB, slopePerCycle: { heapMB: +slope(tail.map((s) => s.heapMB)).toFixed(3), nodes: +slope(tail.map((s) => s.nodes)).toFixed(1), timers: +slope(tail.map((s) => s.timers)).toFixed(3), evListeners: +slope(tail.map((s) => s.evListeners)).toFixed(2), iframes: +slope(tail.map((s) => s.iframes)).toFixed(3), canvas: +slope(tail.map((s) => s.canvas)).toFixed(3) }, keyShots, samples };
  fs.writeFileSync(process.env.SOAK_OUT || '/tmp/soak-out.json', JSON.stringify(report, null, 1)); console.log(JSON.stringify(Object.assign({}, report, { samples: undefined })));
  await browser.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
