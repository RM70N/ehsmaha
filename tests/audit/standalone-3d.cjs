'use strict';
// صفحات الألعاب ثلاثية الأبعاد كصفحات مستقلة على جوال/سطح مكتب: أخطاء، سياق WebGL، تدفّق الإطارات، حجم التحميل.
const H = require('../bridge/harness'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MODE = process.env.MODE || 'mobile';
const VP = MODE === 'mobile' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } };
const PAGES = ['roulette3d','bomb3d','tug3d','almeezan3d','la-tatayeh3d','harf-alnajat3d','color-rush3d','findball3d','callcenter3d','space-odyssey','xo','wesh-taghayar','hallaha-qabli','ektheb-alay','code-race'];
(async () => {
  await H.serveSite(); const b = await H.launchBrowser(['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']);
  let bad = 0;
  for (const p of PAGES) {
    const page = await H.newPage(b, { context: VP });
    const failed = []; page.on('requestfailed', (r) => { if (!/firebase|gstatic|googleapis|google|fonts/.test(r.url())) failed.push(r.url().slice(0, 100)); });
    let bytes = 0; page.on('response', async (r) => { try { const l = +r.headers()['content-length']; if (l) bytes += l; } catch (e) {} });
    const t0 = Date.now();
    await page.goto('http://127.0.0.1:8765/' + p + '.html', { waitUntil: 'load', timeout: 60000 }).catch((e) => failed.push('goto ' + e.message.slice(0, 60)));
    const loadMs = Date.now() - t0; await sleep(3500);
    const info = await page.evaluate(() => new Promise((res) => {
      const cv = document.querySelector('canvas'); let gl = false; try { if (cv) gl = !!(cv.getContext('webgl2') || cv.getContext('webgl') || cv.getContext('2d')); } catch (e) {}
      let n = 0, max = 0, last = performance.now(); const t0 = last;
      const tick = (t) => { n++; max = Math.max(max, t - last); last = t; if (t - t0 < 2500) requestAnimationFrame(tick); else res({ canvas: !!cv, ctx: gl, fps: +(n / ((t - t0) / 1000)).toFixed(1), maxGapMs: Math.round(max), overflowX: document.documentElement.scrollWidth > innerWidth + 2, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, title: document.title }); };
      requestAnimationFrame(tick);
    }));
    const ok = !page._errors.length && !page._consoleErrors.length && !failed.length;
    if (!ok) bad++;
    console.log((ok ? 'OK   ' : 'WARN ') + p + ' | load ' + loadMs + 'ms | canvas=' + info.canvas + ' ctx=' + info.ctx + ' fps=' + info.fps + ' maxGap=' + info.maxGapMs + 'ms overflowX=' + info.overflowX + ' heap=' + info.heapMB + 'MB' + (page._errors.length ? ' ERR:' + page._errors.join(' || ').slice(0, 250) : '') + (page._consoleErrors.length ? ' CERR:' + page._consoleErrors.join(' || ').slice(0, 250) : '') + (failed.length ? ' FAILED:' + failed.join(',').slice(0, 200) : ''));
    await page.context().close();
  }
  console.log('SUMMARY', MODE, 'pages', PAGES.length, 'withIssues', bad); await b.close(); process.exit(0);
})().catch((e) => { console.log('FATAL', e.message); process.exit(2); });
