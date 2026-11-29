'use strict';
// فحص شامل: يفتح كل لعبة ستريمر بالموقع (جوال + سطح مكتب)، يجمع أخطاء JS/الكونسول، ويقيس إطارات rAF.
// ملاحظة: التصيير هنا برمجي (SwiftShader) فالإطارات أبطأ بكثير من جهاز حقيقي؛ المهم الأخطاء والتعليق الكامل.
const H = require('../bridge/harness'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MODE = process.env.MODE || 'mobile';
const VP = MODE === 'mobile' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36' } : { viewport: { width: 1280, height: 800 } };
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
(async () => {
  await H.serveSite(); const b = await H.launchBrowser(['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']);
  const page = await H.newPage(b, { query: '?debug=0', context: VP }); await sleep(2500);
  await H.linkAccount(page, 'auditor'); await sleep(500);
  const games = await page.evaluate(() => SubathonEngine.games().map((g) => ({ tag: g.tag, name: g.name })));
  console.log(MODE, 'games', games.length);
  const rows = [];
  for (const g of games) {
    if (ONLY.length && !ONLY.includes(g.tag)) continue;
    const e0 = page._errors.length, c0 = page._consoleErrors.length;
    await page.evaluate(() => { try { show('home'); homeClearGameListeners(); } catch (e) {} }); await sleep(250);
    const opened = await page.evaluate((t) => { const r = SubathonEngine.openGameByTag(t); return !!(r && r.ok); }, g.tag);
    await sleep(3200);
    const info = await page.evaluate(() => new Promise((res) => {
      const pg = document.querySelector('.page.active'); const fr = pg && pg.querySelector('iframe');
      let n = 0, max = 0, last = performance.now(); const t0 = last;
      function tick(t) { n++; max = Math.max(max, t - last); last = t; if (t - t0 < 2500) requestAnimationFrame(tick); else res({ page: pg ? pg.id : '', frame: !!fr, fps: +(n / ((t - t0) / 1000)).toFixed(1), maxGapMs: Math.round(max), overflowX: document.documentElement.scrollWidth > innerWidth + 2 }); }
      requestAnimationFrame(tick);
    }));
    const errs = page._errors.slice(e0), cerrs = page._consoleErrors.slice(c0);
    rows.push({ tag: g.tag, name: g.name, opened, ...info, errors: errs, consoleErrors: cerrs });
    console.log((opened && !errs.length && !cerrs.length ? 'OK   ' : 'WARN ') + g.tag + ' | ' + info.page + ' frame=' + info.frame + ' fps=' + info.fps + ' maxGap=' + info.maxGapMs + 'ms overflowX=' + info.overflowX + (errs.length ? ' ERR:' + errs.join(' || ').slice(0, 300) : '') + (cerrs.length ? ' CERR:' + cerrs.join(' || ').slice(0, 300) : ''));
  }
  const bad = rows.filter((r) => !r.opened || r.errors.length || r.consoleErrors.length);
  console.log('SUMMARY', MODE, 'total', rows.length, 'withIssues', bad.length, 'overflowX', rows.filter((r) => r.overflowX).length);
  require('fs').writeFileSync('/tmp/games-audit-' + MODE + '.json', JSON.stringify(rows, null, 1));
  await b.close(); process.exit(0);
})().catch((e) => { console.log('FATAL', e.message); process.exit(2); });
