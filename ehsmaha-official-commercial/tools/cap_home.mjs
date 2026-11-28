import { chromium, serve, ARGS, ctx, screencast, CURSOR_INIT, sleep, glide } from './lib.mjs';
const { port } = await serve(); const b = await chromium.launch({ args: ARGS });
const c = await ctx(b, 1920, 1080); const p = await c.newPage(); await p.addInitScript(CURSOR_INIT);
await p.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'domcontentloaded' }); await sleep(3000);
await p.addStyleTag({ content: '#wlc-root{display:none!important}' }); await p.evaluate(() => { const l = document.getElementById('auth-loader'); if (l) l.style.display = 'none'; show('home'); });
await p.mouse.move(900, 800); await sleep(1500); const stop = await screencast(p, '/tmp/cap_home');
await sleep(2500); await glide(p, 1300, 450, 1200); await sleep(1500);
for (let i = 0; i < 40; i++) { await p.mouse.wheel(0, 14); await sleep(45); } await sleep(1800);
console.log(JSON.stringify(await stop('../public/clips/home.mp4'))); await b.close(); process.exit(0);
