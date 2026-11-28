import { chromium, serve, ARGS, ctx, sleep } from './lib.mjs';
const { port } = await serve(); const b = await chromium.launch({ args: ARGS });
for (const [f, name] of [['tug3d.html', 'tug'], ['color-rush3d.html', 'colorrush'], ['findball3d.html', 'findball'], ['space-odyssey.html', 'space']]) {
  const c = await ctx(b, 1280, 720); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 80)));
  try { await p.goto(`http://127.0.0.1:${port}/${f}`, { waitUntil: 'domcontentloaded' }); await sleep(9000);
    console.log(name, await p.evaluate(() => [...document.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().width > 0).slice(0, 8).map((e) => (e.id || '') + ':' + e.textContent.trim().slice(0, 14)).join(' | ')), errs.slice(0, 2));
    await p.screenshot({ path: `../public/img/games/${name}_a.png`, timeout: 90000 }); } catch (e) { console.log(name, 'ERR', e.message.slice(0, 100)); }
  await c.close(); }
await b.close(); process.exit(0);
