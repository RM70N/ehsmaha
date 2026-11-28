import { chromium, serve, ARGS, ctx, stepper, advance } from './lib.mjs'; import fs from 'node:fs';
const { port } = await serve(); const b = await chromium.launch({ args: ARGS });
const c = await ctx(b, 800, 450); const p = await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await stepper(p); await p.goto(`http://127.0.0.1:${port}/harf-alnajat3d.html`, { waitUntil: 'domcontentloaded' });
for (let i = 0; i < 6; i++) await advance(p, 200);
await p.screenshot({ path:'/tmp/h0.png' });
console.log(await p.evaluate(()=>JSON.stringify(HarfAlNajat.getState())));
console.log(await p.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.id+':'+b.textContent.trim().slice(0,14)).join(' | ')));
console.log(errs.slice(0,3)); await b.close(); process.exit(0);
