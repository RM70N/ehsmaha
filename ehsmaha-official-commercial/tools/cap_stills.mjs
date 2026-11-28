import { chromium, serve, ARGS, ctx } from './lib.mjs'; import fs from 'node:fs';
const OUT = new URL('../public/img', import.meta.url).pathname; const { port } = await serve(); const b = await chromium.launch({ args: ARGS });
async function open(w, h, dsf = 1) { const c = await ctx(b, w, h, { deviceScaleFactor: dsf }); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3500);
  await p.evaluate(() => { const l = document.getElementById('auth-loader'); if (l) l.style.display = 'none'; document.querySelectorAll('.wl-overlay,[id*=winlaunch],[id*=windows-launch]').forEach((e) => (e.style.display = 'none')); });
  await p.keyboard.press('Escape'); await p.mouse.click(5, 5).catch(() => {}); return p; }
// desktop home
{ const p = await open(1920, 1080); await p.evaluate(() => show('home')); await p.waitForTimeout(2500);
  const closeBtn = await p.$('button[aria-label*="إغلاق"], .wl-close, [class*=close]'); await p.screenshot({ path: `${OUT}/home_desktop.png` }); console.log('home_desktop'); 
  for (const pg of ['levels', 'leaderboard', 'frames']) { try { await p.evaluate((x) => show(x), pg); await p.waitForTimeout(1800); await p.screenshot({ path: `${OUT}/pages/${pg}.png` }); console.log('page', pg, await p.evaluate(() => [...document.querySelectorAll('.page')].filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.id).join(','))); } catch (e) { console.log('fail', pg, e.message.slice(0, 80)); } } }
// mobile home
{ const p = await open(390, 844, 2); await p.evaluate(() => show('home')); await p.waitForTimeout(2500); await p.screenshot({ path: `${OUT}/home_mobile.png` }); console.log('home_mobile'); }
await b.close(); process.exit(0);
