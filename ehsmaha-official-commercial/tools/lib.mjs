// Shared helpers: static server over the ORIGINAL site (read-only) + isolated Playwright context.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const require = createRequire('/opt/node-tools/node_modules/');
export const { chromium } = require('playwright');
export const SITE = path.resolve(new URL('../..', import.meta.url).pathname);
const mime = { '.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.woff2':'font/woff2','.ico':'image/x-icon' };
export async function serve() {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); return { srv, port: srv.address().port };
}
export const ARGS = ['--no-sandbox','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
export async function ctx(b, w = 1920, h = 1080, extra = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'ar-SA', ...extra });
  // Isolated: nothing leaves the machine. The only third-party assets the site pulls from CDNs (three.js r128 + flags)
  // are served from byte-identical local npm copies, so the ORIGINAL site files stay untouched.
  const V = path.resolve(new URL('./vendor/node_modules', import.meta.url).pathname);
  await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => { const u = r.request().url(); let m;
    if ((m = u.match(/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js/))) return r.fulfill({ path: V + '/three/build/three.min.js', contentType: 'text/javascript' });
    if ((m = u.match(/cdn\.jsdelivr\.net\/npm\/three@0\.128\.0\/(examples\/js\/.+)$/))) return r.fulfill({ path: V + '/three/' + m[1], contentType: 'text/javascript' });
    if ((m = u.match(/flagcdn\.com\/([a-z-]+)\.svg/))) { const f = V + '/flag-icons/flags/4x3/' + m[1] + '.svg'; if (fs.existsSync(f)) return r.fulfill({ path: f, contentType: 'image/svg+xml' }); }
    return r.abort(); });
  await c.route(/\/__av\/a\d+\.png/, (r) => { const n = r.request().url().match(/a\d+\.png/)[0]; r.fulfill({ path: path.resolve(new URL('./avatars/' + n, import.meta.url).pathname), contentType: 'image/png' }); });
  return c;
}

// ---- deterministic stepping for WebGL games (software GL renders ~1-2 fps; we advance virtual time per frame) ----
export const STEP_INIT = `(() => { window.__q = []; window.requestAnimationFrame = (cb) => { window.__q.push(cb); return window.__q.length; }; window.cancelAnimationFrame = () => {}; })();`;
export async function stepper(page) {
  await page.addInitScript(STEP_INIT); await page.clock.install({ time: 1_700_000_000_000 });
}
export async function advance(page, ms) { await page.clock.runFor(ms); await page.evaluate(() => { const q = window.__q; window.__q = []; const t = performance.now(); q.forEach((f) => { try { f(t); } catch (e) {} }); }); }
export async function record(page, dir, name, seconds, fps = 30, hook) {
  fs.mkdirSync(`${dir}/${name}`, { recursive: true }); const n = Math.round(seconds * fps);
  for (let i = 0; i < n; i++) { if (hook) await hook(i, i / fps); await advance(page, 1000 / fps); await page.screenshot({ path: `${dir}/${name}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 }); }
}

// ---- real-time capture of DOM pages through CDP screencast (frames + timestamps -> constant 60fps mp4) ----
import { execFileSync } from 'node:child_process';
export async function screencast(page, dir, { quality = 92 } = {}) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); const cdp = await page.context().newCDPSession(page); const frames = []; let n = 0;
  cdp.on('Page.screencastFrame', async (e) => { const f = `${dir}/s${String(n++).padStart(5, '0')}.jpg`; fs.writeFileSync(f, Buffer.from(e.data, 'base64')); frames.push({ f, t: e.metadata.timestamp }); try { await cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }); } catch {} });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality, everyNthFrame: 1 });
  return async (out, { fps = 60 } = {}) => { await cdp.send('Page.stopScreencast'); await new Promise((r) => setTimeout(r, 300)); if (frames.length < 2) throw new Error('no frames');
    let txt = ''; for (let i = 0; i < frames.length; i++) { const d = i < frames.length - 1 ? frames[i + 1].t - frames[i].t : 0.04; txt += `file '${frames[i].f}'\nduration ${Math.max(0.001, d).toFixed(4)}\n`; } txt += `file '${frames[frames.length - 1].f}'\n`;
    fs.writeFileSync(dir + '/list.txt', txt); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', dir + '/list.txt', '-vf', `fps=${fps},scale=1920:1080:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', out]);
    return { frames: frames.length, seconds: frames[frames.length - 1].t - frames[0].t }; };
}
// visible cursor (injected at runtime into the isolated page only; site files untouched)
export const CURSOR_INIT = `addEventListener('DOMContentLoaded',()=>{const c=document.createElement('div');c.id='__cur';c.style.cssText='position:fixed;z-index:2147483647;width:30px;height:30px;pointer-events:none;left:-50px;top:-50px;filter:drop-shadow(0 3px 6px rgba(0,0,0,.6))';c.innerHTML='<svg viewBox="0 0 24 24" width="30" height="30"><path d="M3 2l7 18 2.6-7.4L20 10z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';document.documentElement.appendChild(c);addEventListener('mousemove',e=>{c.style.left=e.clientX+'px';c.style.top=e.clientY+'px'},true);});`;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function glide(page, x, y, ms = 700) { const from = await page.evaluate(() => { const c = document.getElementById('__cur'); return c ? [parseFloat(c.style.left) || 0, parseFloat(c.style.top) || 0] : [0, 0]; }); const n = Math.max(8, Math.round(ms / 16));
  for (let i = 1; i <= n; i++) { const t = i / n, e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; await page.mouse.move(from[0] + (x - from[0]) * e, from[1] + (y - from[1]) * e); await sleep(ms / n); } }
export async function box(page, sel) { const b = await page.locator(sel).locator('visible=true').first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }
