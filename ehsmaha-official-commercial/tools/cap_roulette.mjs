import { chromium, serve, ARGS, ctx, stepper, advance } from './lib.mjs'; import fs from 'node:fs';
const OUT = '../gameplay-captures/roulette'; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const { port } = await serve(); const b = await chromium.launch({ args: ARGS });
const c = await ctx(b, 1024, 576); const p = await c.newPage(); const log = [];
await stepper(p); await p.goto(`http://127.0.0.1:${port}/roulette3d.html`, { waitUntil: 'domcontentloaded' });
for (let i = 0; i < 10; i++) await advance(p, 100);
const names = ['سلطان', 'نورة', 'Shadow_7', 'دانة', 'ريم'];
await p.evaluate(([port, names]) => names.forEach((n, i) => EhsemhaRoulette.chat('t' + i, n, 'دخول', `http://127.0.0.1:${port}/__av/a${i}.png`)), [port, names]);
for (let i = 0; i < 10; i++) await advance(p, 100);
await p.evaluate(() => EhsemhaRoulette.start());
const FPS = 8, N = FPS * 34; let last = '';
for (let i = 0; i < N; i++) { await advance(p, 1000 / FPS); await p.screenshot({ path: `${OUT}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 });
  const st = await p.evaluate(() => EhsemhaRoulette.getState().state); if (st !== last) { log.push({ frame: i, t: +(i / FPS).toFixed(2), state: st }); last = st; fs.writeFileSync(OUT + '/states.json', JSON.stringify(log, null, 1)); } }
fs.writeFileSync(OUT + '/states.json', JSON.stringify(log, null, 1)); console.log('done', log.length); await b.close(); process.exit(0);
