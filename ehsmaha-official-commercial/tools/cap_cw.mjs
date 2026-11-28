import { chromium, serve, ARGS, ctx, screencast, sleep } from './lib.mjs';
const { port } = await serve(); const b = await chromium.launch({ args: ARGS });
const c = await ctx(b, 1920, 1080); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'domcontentloaded' }); await sleep(3000);
await p.addStyleTag({ content: '#wlc-root{display:none!important}' });
await p.evaluate(() => { const l = document.getElementById('auth-loader'); if (l) l.style.display = 'none'; });
// REAL game logic (index.html countrywar). Test participants only; no stream contacted.
await p.evaluate((port) => { const N = ['سلطان', 'نورة', 'Shadow_7', 'دانة', 'ريم', 'بندر', 'صقر', 'غلا']; show('countrywar'); modLiveSettings.countrywar = Object.assign({ spinMinMs: 900, spinRandomMs: 300, turnSeconds: 15 }, {});
  N.forEach((n, i) => cwParticipants.set('u' + i, { uniqueId: 'u' + i, nickname: n, avatar: `http://127.0.0.1:${port}/__av/a${i}.png` })); startCountryWarRound(); }, port);
await sleep(1500); const stop = await screencast(p, '/tmp/cap_cw'); const T0 = Date.now(); const lg = (m) => console.log(((Date.now() - T0) / 1000).toFixed(1), m);
await sleep(1500); await p.evaluate(() => spinCountryWarWheel());
for (let step = 0; step < 12; step++) { try { await p.waitForFunction(() => cwGameStatus === 'finished' || (cwTurnUid && !cwSpinning), null, { timeout: 12000 }); } catch { lg('timeout'); break; }
  if (await p.evaluate(() => cwGameStatus === 'finished')) break; await sleep(1300);
  await p.evaluate(() => { const o = cwAssignments.get(cwTurnUid); const tg = cwActiveCountries.find((c) => c.name !== o) || cwActiveCountries[0]; cwHandleEvent({ type: 'chat', comment: tg.name, user: { uniqueId: cwTurnUid, nickname: 'x' } }); });
  lg('elim ' + step); await sleep(2200); if (await p.evaluate(() => cwGameStatus === 'finished')) break; }
await sleep(4000); lg('end'); await p.screenshot({ path: '/tmp/cw_end.png' });
console.log(JSON.stringify(await stop('../public/clips/countrywar.mp4')), errs.slice(0, 3)); await b.close(); process.exit(0);
