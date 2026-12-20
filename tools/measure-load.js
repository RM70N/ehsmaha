'use strict';
// قياس تحميل الصفحات بمتصفح حقيقي (Chromium بلا GPU): بايتات/زمن/LCP/CLS/Long Tasks/ذاكرة JS. أرقام نسبية للمقارنة قبل/بعد فقط.
//   node tools/measure-load.js <deploy_dir> [out.json] [route ...]
const path = require('path'); const fs = require('fs'); const zlib = require('zlib');
const E = require('../tests/routes/env');
const ROOT = path.resolve(process.argv[2] || '_site'), OUT = process.argv[3] || '', PORT = 8990;
const routes = process.argv.slice(4).length ? process.argv.slice(4) : ['/', '/solo', '/chat-race'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const res = {};
  for (const route of routes) {
    const runs = [];
    for (let i = 0; i < 3; i++) {
      const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 390, height: 844 } });
      let bytes = 0, gz = 0, reqs = 0;
      p.on('response', async (r) => { try { const buf = await r.body(); bytes += buf.length; gz += zlib.gzipSync(buf).length; reqs++; } catch (e) {} });
      await p.addInitScript(() => { window.__m = { lcp: 0, cls: 0, lt: 0, ltn: 0 };
        try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) {}
        try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
        try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__m.lt += e.duration; window.__m.ltn++; } }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
      });
      const t0 = Date.now(); await p.goto('http://localhost:' + PORT + route, { waitUntil: 'load' }); const loadMs = Date.now() - t0; await sleep(4000);
      const m = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0] || {}; return Object.assign({}, window.__m, { dcl: Math.round(n.domContentLoadedEventEnd || 0), heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null, dom: document.getElementsByTagName('*').length }); });
      runs.push({ loadMs, bytes, gz, reqs, lcp: Math.round(m.lcp), cls: +m.cls.toFixed(4), longTaskMs: Math.round(m.lt), longTasks: m.ltn, dcl: m.dcl, heapMB: m.heapMB, dom: m.dom });
      await p.context().close();
    }
    const med = (k) => runs.map((r) => r[k]).sort((a, c) => a - c)[1];
    res[route] = Object.fromEntries(Object.keys(runs[0]).map((k) => [k, med(k)]));
    console.log(route, JSON.stringify(res[route]));
  }
  await b.close(); srv.close();
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ env: 'Chromium بلا GPU، 390x844، وسيط 3 تشغيلات', at: new Date().toISOString(), results: res }, null, 2));
  process.exit(0);
})();
