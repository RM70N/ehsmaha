'use strict';
// اختبارات الضغط عبر الجسر الحقيقي (fake connector): تدرّج أعداد المشاركين، انضمام متزامن، تكرار الانضمام، دفعات شات ضخمة،
// بطء الأفتارات، انقطاع/إعادة اتصال. لا يُغيَّر أي حدّ في اللعبة: الحد الأعلى الفعلي لكل لعبة (سقف الإعداد) يُقاس كما هو ويُسجَّل.
// القياس بحقن في صفحة الاختبار فقط. الخرج: JSON. (الجسر: tests/bridge/servers.sh start)
//   SITE_ROOT=<dir> node tests/perf/stress.bench.js [games=main,ll,gw,cw] [sizes=10,25,50,100,200,500,1000] [cpuRate=4]
process.env.PERF_HIDE_LOADER = '1'; const H = require('../bridge/harness'); const games = require('../bridge/games'); const STREAMER = 'streamer1'; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = (process.argv[2] || 'main,ll,gw,cw').split(','), SIZES = (process.argv[3] || '10,25,50,100,200,500,1000').split(',').map(Number), RATE = +(process.argv[4] || 4);
const ROUND = { gw: 'gwStartRound', main: 'startRound', ll: 'startLastLetterRound', cw: 'startCountryWarRound', sniper: 'startSniperRound' };
const INSTALL = () => { window.__L = []; window.__F = []; try { window.__lo = new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__L.push(Math.round(e.duration)))); window.__lo.observe({ type: 'longtask', buffered: true }); } catch (e) {} let last = performance.now(); (function loop(t) { window.__F.push(t - last); last = t; requestAnimationFrame(loop); })(last); };
const q = (a, p) => { if (!a.length) return null; a = a.slice().sort((x, y) => x - y); return +a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(1); };
(async () => {
  await H.serveSite(); const browser = await H.launchBrowser(); const out = [];
  for (const tag of TAGS) {
    const g = games.find((x) => x.tag === tag); if (!g) continue;
    for (const N of SIZES) {
      const page = await H.newPage(browser, { query: process.env.PERF_DEBUG ? '?debug=1' : '', init: INSTALL }); const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
      const row = { game: tag, requested: N }; try {
        await H.linkAccount(page, STREAMER); await H.launch(page, g); await sleep(700);
        const kw = g.kw != null ? g.kw : 'مرحبا'; const span = Math.max(3000, Math.round(N * 12)); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
        await page.evaluate(() => { window.__L.length = 0; window.__F.length = 0; });
        const t0 = Date.now(); await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: N, prefix: tag + '_p', text: kw, identity: { isFollowerOfAnchor: true }, perMs: Math.floor(span / N) });
        let joined = 0, stable = 0, last = -1; while (Date.now() - t0 < span + 25000) { await sleep(700); joined = await page.evaluate((e) => { try { return (0, eval)(e).size; } catch (x) { return -1; } }, g.pmap); if (joined === last) stable++; else stable = 0; last = joined; if (Date.now() - t0 > span + 1500 && stable >= 3) break; }
        const data = await page.evaluate(() => ({ L: window.__L.slice(), F: window.__F.slice(1) }));
        row.joined = joined; row.joinMs = Date.now() - t0; row.longTasks = data.L.length; row.longTaskMaxMs = Math.max(0, ...data.L); row.longTaskTotalMs = data.L.reduce((a, b) => a + b, 0); row.frameP95 = q(data.F, 0.95); row.frameP99 = q(data.F, 0.99); row.frameMax = q(data.F, 1);
        row.heapMB = await cdp.send('HeapProfiler.collectGarbage').then(() => cdp.send('Performance.getMetrics')).then((m) => +(m.metrics.find((x) => x.name === 'JSHeapUsedSize').value / 1048576).toFixed(1));
        row.errors = page._errors.length;
      } catch (e) { row.error = e.message.slice(0, 120); }
      out.push(row); console.error(JSON.stringify(row)); try { await page.context().close(); } catch (e) {}
    }
  }
  // سيناريوهات إضافية على لعبة واحدة (main): شات ضخم، انضمام متزامن، تكرار، أفتارات بطيئة، انقطاع
  const sc = []; const g = games.find((x) => x.tag === 'main');
  const withPage = async (fn) => { const page = await H.newPage(browser, { query: process.env.PERF_DEBUG ? '?debug=1' : '', init: INSTALL }); const cdp = await page.context().newCDPSession(page); await H.linkAccount(page, STREAMER); await H.launch(page, g); await sleep(600); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE }); try { return await fn(page, cdp); } finally { try { await page.context().close(); } catch (e) {} } };
  const stats = async (page) => { const d = await page.evaluate(() => ({ L: window.__L.slice(), F: window.__F.slice(1) })); return { longTasks: d.L.length, longTaskMaxMs: Math.max(0, ...d.L), frameP95: q(d.F, 0.95), frameP99: q(d.F, 0.99), errors: 0 }; };
  sc.push(Object.assign({ scenario: 'chat-burst-1000' }, await withPage(async (page) => { await page.evaluate(() => { window.__L.length = 0; window.__F.length = 0; }); await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: 1000, prefix: 'cb', text: 'تعليق عادي', identity: { isFollowerOfAnchor: true }, perMs: 5 }); await sleep(9000); const s = await stats(page); s.chatItemsInDom = await page.evaluate(() => document.querySelectorAll('#chat-list .chat-item, .chat-item').length); s.pageErrors = page._errors.length; return s; })));
  sc.push(Object.assign({ scenario: 'simultaneous-joins-200' }, await withPage(async (page) => { await page.evaluate(() => { window.__L.length = 0; window.__F.length = 0; }); await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: 200, prefix: 'sj', text: 'ادخل', identity: { isFollowerOfAnchor: true }, perMs: 0 }); await sleep(10000); const s = await stats(page); s.joined = await page.evaluate(() => participants.size); s.expected = 200; s.pageErrors = page._errors.length; return s; })));
  sc.push(Object.assign({ scenario: 'repeat-joins-same-viewer-x100' }, await withPage(async (page) => { for (let i = 0; i < 100; i++) await H.ctl(H.PRIMARY, { cmd: 'chat', user: STREAMER, viewer: 'dupviewer', text: 'ادخل', identity: { isFollowerOfAnchor: true } }); await sleep(2500); const n = await page.evaluate(() => [...participants.keys()].filter((k) => /dupviewer/.test(k)).length); return { participantsForSameViewer: n, pass: n === 1, pageErrors: page._errors.length }; })));
  sc.push(Object.assign({ scenario: 'slow-avatars-3s' }, await withPage(async (page) => { await page.route(/images\.weserv\.nl|avatar/, async (r) => { await sleep(3000); r.abort(); }); await page.evaluate(() => { window.__L.length = 0; window.__F.length = 0; }); await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: 100, prefix: 'sa', text: 'ادخل', identity: { isFollowerOfAnchor: true }, perMs: 30 }); await sleep(8000); const s = await stats(page); s.joined = await page.evaluate(() => participants.size); s.pageErrors = page._errors.length; return s; })));
  sc.push(Object.assign({ scenario: 'upstream-drop-and-recover' }, await withPage(async (page) => { await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: 20, prefix: 'r1', text: 'ادخل', identity: { isFollowerOfAnchor: true }, perMs: 20 }); await sleep(2500); const before = await page.evaluate(() => participants.size); await H.ctl(H.PRIMARY, { cmd: 'dropUpstream', user: STREAMER }); await sleep(8000); await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: 20, prefix: 'r2', text: 'ادخل', identity: { isFollowerOfAnchor: true }, perMs: 20 }); await sleep(4000); const after = await page.evaluate(() => participants.size); return { before, afterReconnect: after, recovered: after >= before + 15, pageErrors: page._errors.length }; })));
  sc.push(Object.assign({ scenario: 'blackhole-5s-network-outage' }, await withPage(async (page) => { await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: 10, prefix: 'b1', text: 'ادخل', identity: { isFollowerOfAnchor: true }, perMs: 20 }); await sleep(2000); const before = await page.evaluate(() => participants.size); await H.ctl(H.PRIMARY, { cmd: 'blackhole', ms: 5000 }); await sleep(12000); await H.ctl(H.PRIMARY, { cmd: 'burst', user: STREAMER, count: 10, prefix: 'b2', text: 'ادخل', identity: { isFollowerOfAnchor: true }, perMs: 20 }); await sleep(5000); const after = await page.evaluate(() => participants.size); return { before, after, recovered: after >= before + 8, pageErrors: page._errors.length }; })));
  sc.forEach((s) => console.error(JSON.stringify(s)));
  console.log(JSON.stringify({ cpuRate: RATE, sizes: SIZES, scaling: out, scenarios: sc }, null, 1)); await browser.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
