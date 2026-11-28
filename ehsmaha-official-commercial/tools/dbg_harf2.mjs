import { chromium, serve, ARGS, ctx, stepper } from './lib.mjs';
const T0 = Date.now(); const lg = (m) => console.log(((Date.now() - T0) / 1000).toFixed(1) + 's', m);
const { port } = await serve(); const b = await chromium.launch({ args: ARGS });
const c = await ctx(b, 640, 360); const p = await c.newPage();
await stepper(p); await p.goto(`http://127.0.0.1:${port}/harf-alnajat3d.html`, { waitUntil: 'domcontentloaded' }); lg('loaded');
for (let i = 0; i < 3; i++) { await p.clock.runFor(200); lg('runFor'); const n = await p.evaluate(() => window.__q.length); lg('queue ' + n);
  await p.evaluate(() => { const q = window.__q; window.__q = []; const t = performance.now(); q.forEach((f) => f(t)); }); lg('flush'); await p.evaluate(() => 1); lg('sync'); }
await b.close(); process.exit(0);
