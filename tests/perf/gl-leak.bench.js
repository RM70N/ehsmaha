'use strict';
// تسرّب موارد WebGL/Canvas في ألعاب 3D: يكرر (إطلاق ← انضمام ← جولة ← خروج) ويحصي سياقات WebGL المُنشأة مقابل الحيّة (canvas ما زال متصلاً/غير ضائع)،
// وعدد iframes والـheap. الحقن في صفحة الاختبار فقط (يُلفّ getContext لعدّ السياقات؛ لا شيء يُضاف للموقع).
//   SITE_ROOT=<dir> node tests/perf/gl-leak.bench.js [tags=bomb,tug,cannon,volcanic-lands] [cycles=6]
process.env.PERF_HIDE_LOADER = '1'; const H = require('../bridge/harness'); const games = require('../bridge/games'); const S = 'streamer1'; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = (process.argv[2] || 'bomb,tug,cannon,volcanic-lands').split(','), CYC = +(process.argv[3] || 6);
const ROUND = { bomb: 'startBombRound', tug: 'startTugRound', cannon: 'cannonStartRound', 'volcanic-lands': 'vlStart' };
const INIT = () => { const orig = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t) { const c = orig.apply(this, arguments); if (c && /webgl/i.test(String(t))) { try { window.top.__glCreate && window.top.__glCreate(); } catch (e) { try { window.__glCreate && window.__glCreate(); } catch (e2) {} } } return c; }; };
(async () => {
  await H.serveSite(); const browser = await H.launchBrowser(); const res = [];
  for (const tag of TAGS) {
    const g = games.find((x) => x.tag === tag); if (!g) continue; let created = 0; const page = await H.newPage(browser, { query: process.env.PERF_DEBUG ? '?debug=1' : '', init: INIT, pre: async (pg) => { await pg.exposeFunction('__glCreate', () => { created++; }); } }); const cdp = await page.context().newCDPSession(page); await H.linkAccount(page, S);
    const alive = async () => { const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])); return { glContextsCreatedTotal: created, documents: m.Documents, frames: m.Frames, iframeEls: await page.evaluate(() => document.querySelectorAll('iframe').length) }; };
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); return +((await cdp.send('Performance.getMetrics')).metrics.find((x) => x.name === 'JSHeapUsedSize').value / 1048576).toFixed(1); }; await cdp.send('Performance.enable');
    const rows = [];
    for (let i = 0; i < CYC; i++) {
      try { await page.evaluate(() => { try { goHome(); } catch (e) {} }); await H.launch(page, g); await sleep(1500); await H.ctl(H.PRIMARY, { cmd: 'burst', user: S, count: 8, prefix: tag + '_g' + i + '_', text: g.kw || 'ادخل', identity: { isFollowerOfAnchor: true }, perMs: 100 }); await sleep(2500);
        if (ROUND[tag]) await page.evaluate(async (f) => { try { await window[f](); } catch (e) {} }, ROUND[tag]); await sleep(2500); await page.evaluate(() => { try { goHome(); } catch (e) {} }); await sleep(1500); } catch (e) {}
      rows.push(Object.assign(await alive(), { heapMB: await heap() }));
    }
    res.push({ tag, rows, errors: page._errors.length }); console.error(tag, 'glContextsCreated/documents/frames/iframeEls/heapMB', JSON.stringify(rows.map((r) => [r.glContextsCreatedTotal, r.documents, r.frames, r.iframeEls, r.heapMB]))); await page.context().close();
  }
  console.log(JSON.stringify(res)); await browser.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
