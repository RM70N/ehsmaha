'use strict';
// G5 — ضغط: 5000 رسالة كيك (كل رسالة على قناتَي الشات = 10000 إطار) عبر المحوّل داخل index.html والعبة «اوجد الكلمة» تعمل.
// يقيس: التسليم الكامل بلا تكرار، الزمن، المهام الطويلة (>50ms)، وذاكرة الصفحة (بعد GC) لإثبات عدم التسرّب.
//   node tests/kick/perf-5000.test.js
const H = require('../bridge/harness'); const net = require('./fakenet'); const games = require('../bridge/games');
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await H.serveSite(); const browser = await H.launchBrowser();
  const page = await H.newPage(browser, { query: '?debug=0', pre: async (p) => { await net.install(p); } });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); const m = (await cdp.send('Performance.getMetrics')).metrics.find((x) => x.name === 'JSHeapUsedSize'); return +(m.value / 1048576).toFixed(2); };
  await page.evaluate(() => { window.__long = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(e.duration))).observe({ type: 'longtask' }); } catch (e) {} homeOpenQuickConnect(); homeQcPickPlatform('kick'); document.getElementById('qc-main-input').value = 'streamer1'; homeStartQuickConnect(); });
  await page.waitForFunction(() => homeConnState.kick && homeConnState.kick.state === 'connected', null, { timeout: 15000 });
  await page.evaluate(() => { try { homeCloseQuickConnect(); } catch (e) {} localStorage.setItem(STREAMER_USER_STORAGE_KEY, 'streamer1'); });
  const g = JSON.parse(JSON.stringify(games[0])); await H.launch(page, g);
  await page.evaluate(() => { window.__got = 0; homeRegisterGameListener('perfcount', (e) => { (e.messages || []).forEach((m) => { if (m && m.user) window.__got++; }); }); });
  const h0 = await heap();
  async function burst(n, off) {
    return page.evaluate(async ([n, off]) => {
      const t0 = performance.now(); window.__long.length = 0; const g0 = window.__got;
      for (let c = 0; c < n; c += 100) {
        for (let i = c; i < Math.min(n, c + 100); i++) { const k = off + i; __kickNet.chat({ id: 'p' + k, user: 'User' + (k % 300), text: k % 7 === 0 ? 'ادخل' : (k % 3 === 0 ? '[emote:1:x] رسالة رقم ' + k : 'قمر ' + k) }); }
        await new Promise((r) => setTimeout(r, 0));
      }
      await new Promise((r) => setTimeout(r, 400));
      return { ms: Math.round(performance.now() - t0), got: window.__got - g0, long: window.__long.filter((d) => d > 50).length, maxLong: Math.round(Math.max(0, ...window.__long)) };
    }, [n, off]);
  }
  const r1 = await burst(2500, 0); const h1 = await heap();
  const r2 = await burst(2500, 2500); const h2 = await heap();
  console.log(JSON.stringify({ r1, r2, heapMB: [h0, h1, h2] }));
  check('5000 رسالة كلها وصلت مرة واحدة بلا تكرار ولا فقدان (على قناتين = 10000 إطار)', r1.got + r2.got === 5000, [r1.got, r2.got]);
  check('الزمن الكلي معقول (< 20ث لكل 2500)', r1.ms < 20000 && r2.ms < 20000, [r1.ms, r2.ms]);
  check('نمو الذاكرة بعد GC بين الدفعتين محدود (< 8MB) — لا تسرّب متراكم', h2 - h1 < 8, { h0, h1, h2 });
  check('لا أخطاء صفحة', page._errors.length === 0, page._errors.slice(0, 3));
  const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); await browser.close(); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
