import { chromium, serve, ARGS, ctx, screencast, CURSOR_INIT, sleep, glide, box } from './lib.mjs';
const { port } = await serve(); const b = await chromium.launch({ args: ARGS });
const c = await ctx(b, 1920, 1080); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.addInitScript(CURSOR_INIT);
// LOCAL TEST BRIDGE: stands in for the hosted bridge (no real TikTok live is contacted). Speaks the site's own bridge_status protocol.
await p.routeWebSocket(/ehsmaha-zuao\.onrender\.com\/ws/, (ws) => { const send = (o) => ws.send(JSON.stringify(o)); send({ type: 'bridge_status', state: 'connecting', message: 'local-test-bridge' });
  setTimeout(() => send({ type: 'bridge_status', state: 'connected', message: 'local-test-bridge' }), 1400); setInterval(() => send({ type: 'bridge_ping' }), 2000); });
await p.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'domcontentloaded' }); await sleep(3000);
await p.addStyleTag({ content: '#wlc-root{display:none!important}' });
await p.evaluate(() => { const l = document.getElementById('auth-loader'); if (l) l.style.display = 'none'; show('home'); });
await p.mouse.move(1500, 700); await sleep(1500);
const stop = await screencast(p, '/tmp/cap_connect'); const T0 = Date.now(); const lg = (m) => console.log(((Date.now() - T0) / 1000).toFixed(1), m);
await sleep(1300); lg('start'); let pt = await box(p, 'button[onclick="homeOpenQuickConnect()"]'); await glide(p, pt.x, pt.y, 1000); await sleep(300); await p.mouse.click(pt.x, pt.y); await sleep(1500); lg('modal');
for (const pl of ['twitch', 'kick', 'youtube']) { pt = await box(p, `#eh-connect-body .eh-connect-pick-row[data-p="${pl}"]`); await glide(p, pt.x, pt.y, 420); await sleep(260); } 
pt = await box(p, '#eh-connect-body .eh-connect-pick-row[data-p="tiktok"]'); await glide(p, pt.x, pt.y, 450); await sleep(250); await p.mouse.click(pt.x, pt.y); await sleep(900); lg('tiktok form');
pt = await box(p, '#eh-connect-body input'); await glide(p, pt.x, pt.y, 450); await p.mouse.click(pt.x, pt.y); await p.keyboard.type('ehsmaha_test', { delay: 90 }); await sleep(600); lg('typed');
pt = await box(p, '#eh-connect-body .eh-connect-btn'); await glide(p, pt.x, pt.y, 500); await sleep(250); await p.screenshot({ path: '/tmp/cc_before.png' }); await p.mouse.click(pt.x, pt.y); await sleep(5200); lg('connecting/connected');
await p.screenshot({ path: '/tmp/cc_after.png' });
console.log(JSON.stringify(await stop('../public/clips/connect.mp4')), errs.slice(0, 3)); await b.close(); process.exit(0);
