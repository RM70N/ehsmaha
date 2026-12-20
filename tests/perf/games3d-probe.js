'use strict';
// فحص ألعاب 3D: يحمّل كل لعبة في Chromium (SwiftShader بلا GPU حقيقي) ويقيس: أخطاء، وجود عناصر جودة يدوية،
// دقة الكانفاس، زمن الإطار، وحالة محرك EhsAdaptive. يُشغَّل على مجلدين (قبل/بعد) للمقارنة النسبية فقط.
//   node tests/perf/games3d-probe.js <rootDir> <port> [game...]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const ROOT = path.resolve(process.argv[2] || '.'), PORT = +process.argv[3] || 8790;
const GAMES = (process.argv.slice(4).length ? process.argv.slice(4) : ['almeezan3d', 'bomb3d', 'callcenter3d', 'color-rush3d', 'findball3d', 'harf-alnajat3d', 'la-tatayeh3d', 'roulette3d', 'space-odyssey', 'tug3d', 'wesh-taghayar']);
const THREE = path.resolve(__dirname, '../bridge/fixtures/three-r128');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r); }).listen(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: process.env.GLFLAGS === '0' ? ['--no-proxy-server'] : ['--no-proxy-server', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const out = [];
  for (const g of GAMES) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 }); const page = await ctx.newPage();
    const errs = [], cerr = [];
    page.on('pageerror', (e) => errs.push(e.message.slice(0, 160)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|ERR_/.test(m.text())) cerr.push(m.text().slice(0, 160)); });
    await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); // أولاً (الأحدث تسجيلاً يغلب)
    const ful = (rel) => async (route) => { const f = path.join(THREE, rel); if (!fs.existsSync(f)) return route.abort(); await route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: 'application/javascript' }); };
    await page.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js/, ful('build/three.min.js'));
    await page.route(/(cdn\.jsdelivr\.net\/npm|unpkg\.com)\/three@0\.128\.0\/(.*)$/, async (route) => { const m = route.request().url().match(/three@0\.128\.0\/(.*)$/); return ful(m[1])(route); });
    const t0 = Date.now();
    try { await page.goto(`http://localhost:${PORT}/${g}.html?perf=1`, { waitUntil: 'load', timeout: 60000 }); } catch (e) { errs.push('goto:' + e.message.slice(0, 80)); }
    await sleep(6000);
    const r = await page.evaluate(async () => {
      const q = [...document.querySelectorAll('button,select,label,.btn,[role=button],option')].filter((e) => /جودة|الجودة|Quality/i.test(e.textContent || '') || /quality|f-quality|btn-q|b-q|t-q/i.test(e.id || '')).map((e) => (e.id || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 20));
      const cv = [...document.querySelectorAll('canvas')].filter((c) => c.width > 300).map((c) => ({ w: c.width, h: c.height, cssW: Math.round(c.getBoundingClientRect().width) }));
      const ft = []; let last = performance.now(); const end = last + 3000;
      await new Promise((res) => { (function f(t) { ft.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else res(); })(performance.now()); });
      ft.shift(); const s = ft.slice().sort((a, b) => b - a), avg = ft.reduce((a, b) => a + b, 0) / ft.length;
      const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
      const errUi = [...document.querySelectorAll('#nogl,#hn-err,#glfail,.nogl,[id*=err]')].filter(vis).map((e) => e.id + ':' + (e.textContent || '').trim().slice(0, 40));
      return { errUi, qualityUi: q, canvases: cv.slice(0, 3), avgFrameMs: +avg.toFixed(1), p99FrameMs: +s[Math.floor(s.length * 0.01)].toFixed(1), frames: ft.length, gl: (window.EhsAdaptive && EhsAdaptive.gl) ? EhsAdaptive.gl() : null, adaptive: window.EhsAdaptive ? window.EhsAdaptive.stats() : null, webgl: !![...document.querySelectorAll('canvas')].some((c) => { try { return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }) };
    }).catch((e) => ({ evalErr: e.message.slice(0, 100) }));
    out.push(Object.assign({ game: g, loadMs: Date.now() - t0, errors: errs.slice(0, 3), consoleErrors: cerr.slice(0, 3) }, r));
    await ctx.close();
    console.error(g, JSON.stringify({ q: r.qualityUi, cv: r.canvases && r.canvases[0], ms: r.avgFrameMs, err: errs.length + cerr.length, ad: r.adaptive && r.adaptive.level }));
  }
  fs.writeFileSync(process.env.OUT || 'probe-out.json', JSON.stringify(out, null, 1));
  await b.close(); srv.close();
})();
