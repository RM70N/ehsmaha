'use strict';
// بيئة اختبار معزولة للروابط: خادم ثابت يحاكي GitHub Pages + حجب كل شبكة خارجية + Firebase وهمي بذاكرة محلية.
// لا يصل أي طلب لخدمات الإنتاج؛ كل ما يُحجب يُسجَّل في page._blocked. بيانات المستخدمين مصطنعة بالكامل.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { installFakeFirebase } = require('./fake-firebase');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.txt': 'text/plain', '.xml': 'application/xml' };

function serve(root, port) {
  return new Promise((resolve) => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]); let f = path.join(root, u);
      if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) {
        if (!u.endsWith('/')) { r.writeHead(301, { location: u + '/' + (q.url.includes('?') ? '?' + q.url.split('?')[1] : '') }); return r.end(); }   // سلوك GitHub Pages
        f = path.join(f, 'index.html');
      }
      if (fs.existsSync(f) && fs.statSync(f).isFile()) {
        // EHS_CACHE=1: يحاكي GitHub Pages (ETag + إعادة تحقق) لقياس الزيارة المتكررة؛ الافتراضي no-store كما كان
        if (process.env.EHS_CACHE) {
          const st = fs.statSync(f), tag = '"' + st.size + '-' + Math.floor(st.mtimeMs) + '"'; serve.stats = serve.stats || { bytes: 0, n200: 0, n304: 0 };
          if (q.headers['if-none-match'] === tag) { serve.stats.n304++; r.writeHead(304, { etag: tag, 'cache-control': 'max-age=0, must-revalidate' }); return r.end(); }
          serve.stats.n200++; serve.stats.bytes += st.size; r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', etag: tag, 'cache-control': 'max-age=0, must-revalidate' }); return fs.createReadStream(f).pipe(r);
        }
        // EHS_GZIP=1: يحاكي ضغط GitHub Pages (gzip) لقياس حجم النقل الفعلي؛ الافتراضي بلا ضغط كما كان
        if (process.env.EHS_GZIP && /\.(html|js|css|json|svg)$/.test(f) && /gzip/.test(q.headers['accept-encoding'] || '')) {
          r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store', 'content-encoding': 'gzip' });
          return fs.createReadStream(f).pipe(require('zlib').createGzip({ level: 6 })).pipe(r);
        }
        r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); return fs.createReadStream(f).pipe(r);
      }
      // مثل النشر: 404.html = نسخة من index.html بحالة 404
      const nf = path.join(root, '404.html'); const fb = fs.existsSync(nf) ? nf : path.join(root, 'index.html');
      r.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); fs.createReadStream(fb).pipe(r);
    }).listen(port, () => resolve(s));
  });
}
async function launch() { return chromium.launch({ args: ['--no-proxy-server', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); }
const USER = { username: 'tester', usernameLower: 'tester', email: 'tester@example.invalid' };
// يهيّئ صفحة معزولة. opts.user=false → زائر غير مسجّل
async function newPage(browser, root, port, opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 800 }, ...(opts.context || {}) });
  const page = await ctx.newPage(); page._errors = []; page._blocked = []; page._console = [];
  page.on('pageerror', (e) => page._errors.push(e.message.slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/i.test(m.text())) page._console.push(m.text().slice(0, 200)); });
  page.on('requestfailed', (r) => { if (!/localhost/.test(r.url())) page._blocked.push(r.method() + ' ' + r.url().slice(0, 120)); });
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  fs.writeFileSync(path.join(__dirname, '.idx-tmp-' + process.pid + '.html'), html);
  await installFakeFirebase(page, path.join(__dirname, '.idx-tmp-' + process.pid + '.html'));
  await ctx.addInitScript((o) => {
    window.__fakeLog = []; window.__wsAttempts = [];
    window.__fakeDb = Object.assign({}, o.db || {});
    if (o.user !== false) { window.__fakeUser = { uid: 'u1', email: 'tester@example.invalid', displayName: 'tester', getIdToken: async () => 'fake' }; window.__fakeDb['users/u1'] = Object.assign({ username: 'tester', usernameLower: 'tester' }, (o.db && o.db['users/u1']) || {}); window.__fakeDb['usernames/tester'] = { uid: 'u1' }; try { localStorage.setItem('firebase:authUser:fake:[DEFAULT]', '{}'); } catch (e) {} }
    window.WebSocket = class { constructor(u) { window.__wsAttempts.push(String(u)); this.readyState = 3; setTimeout(() => { this.onerror && this.onerror({}); this.onclose && this.onclose({ code: 1006 }); }, 0); } send() {} close() {} addEventListener() {} removeEventListener() {} };
    const sb = navigator.sendBeacon; navigator.sendBeacon = function (u) { window.__wsAttempts.push('beacon:' + u); return true; };
  }, { user: opts.user, db: opts.db });
  return page;
}
module.exports = { serve, launch, newPage, USER };
