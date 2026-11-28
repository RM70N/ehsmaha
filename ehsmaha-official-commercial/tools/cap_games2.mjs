import { chromium, serve, ARGS, ctx, sleep } from './lib.mjs';
const { port } = await serve(); const b = await chromium.launch({ args: ARGS });
for (const [f, name, sel] of [['tug3d.html', 'tug', '#eht-quick'], ['color-rush3d.html', 'colorrush', '#btnStart'], ['space-odyssey.html', 'space', '#b-demo']]) {
  const c = await ctx(b, 1280, 720); const p = await c.newPage();
  try { await p.goto(`http://127.0.0.1:${port}/${f}`, { waitUntil: 'domcontentloaded' }); await sleep(5000); await p.evaluate((s) => document.querySelector(s)?.click(), sel); await sleep(9000);
    await p.screenshot({ path: `../public/img/games/${name}_b.png`, timeout: 90000 }); await sleep(7000); await p.screenshot({ path: `../public/img/games/${name}_c.png`, timeout: 90000 });
    console.log(name, 'ok', await p.evaluate(() => [...document.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().width > 0).slice(0, 6).map((e) => e.textContent.trim().slice(0, 12)).join('|'))); } catch (e) { console.log(name, 'ERR', e.message.slice(0, 100)); }
  await c.close(); }
await b.close(); process.exit(0);
