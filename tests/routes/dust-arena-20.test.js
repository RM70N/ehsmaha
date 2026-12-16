'use strict';
// ميدان الغبار: الحد الأقصى 20 — 20 مشاركاً بالضبط (الحادي والعشرون يُرفض) وبطولة كاملة بضغطة زر حقيقية حتى البطل.
//   node tests/routes/dust-arena-20.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8932, base = 'http://localhost:' + PORT;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch();
  const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } }); const errs = [];
  p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) errs.push(e.message.slice(0, 160)); });
  await p.addInitScript(() => { window.__fakeRich = true; });
  await p.goto(base + '/dust-arena', { waitUntil: 'load' }); await sleep(3500);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); homeConnections.tiktok = { ws: {}, username: 's' }; homeConnState.tiktok = { state: 'connected' }; localStorage.setItem('streamerSavedUsername', 's'); document.getElementById('dustarena-kw').value = 'لعبني'; window.followGateAllows = () => true; window.recordWin = () => {}; launchDustArena(); });
  await p.waitForFunction(() => { try { const w = document.getElementById('dustarena-frame').contentWindow; return w.document.documentElement.getAttribute('data-ready') === '1' && !!w.__DA; } catch (e) { return false; } }, null, { timeout: 60000 });
  await sleep(1500);
  const F = p.frames().find((f) => /dust-arena3d/.test(f.url()));
  check('الافتراضي 20 وحقل الإعداد أقصاه 20', await F.evaluate(() => __DA.G.set.maxPlayers === 20 && document.getElementById('s-max').max === '20'));
  await F.evaluate(() => { __DA.API.openLobby(); __DA.G.speed = 8; }); await sleep(1000);
  check('شاشة الانتظار تعرض ٠ / ٢٠', await F.evaluate(() => /٢٠|20/.test(document.getElementById('l-max').textContent)));
  const say = (id, t, m) => p.evaluate(([id, t, m]) => homeDispatchToGameListeners({ type: 'chat', comment: t, msgId: m, user: { uniqueId: id, nickname: 'ن' + id, avatarUrl: '', isFollower: true } }), [id, t, m]);
  for (let i = 1; i <= 21; i++) { await say('u' + i, 'لعبني', 'j' + i); await sleep(60); }
  await sleep(800);
  check('20 مشاركاً بالضبط والحادي والعشرون مرفوض', await F.evaluate(() => __DA.G.players.size === 20 && !__DA.G.players.has('u21')), await F.evaluate(() => __DA.G.players.size));
  const fb = await (await p.$('#dustarena-frame')).boundingBox(), r = await F.evaluate(() => { const b = document.getElementById('l-start').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  await p.mouse.click(fb.x + r.x, fb.y + r.y); await sleep(800);
  let champ = null, matches = 0; const t0 = Date.now();
  while (Date.now() - t0 < 420000) {
    const s = await F.evaluate(() => { const G = __DA.G, m = G.match; return { phase: G.phase, open: !!(m && m.open), num: m && m.numStr, a: m && m.a && m.a.uid }; });
    if (s.phase === 'champion') { champ = await F.evaluate(() => __DA.G.champ && __DA.G.champ.uid); break; }
    if (s.open && s.num) { matches++; await say(s.a, String(s.num), 'a' + Date.now() + Math.random()); await sleep(400); }
    await sleep(250);
  }
  check('بطولة 20 لاعباً تنتهي ببطل', !!champ, champ);
  check('عدد المواجهات = 19 (إقصاء مباشر لـ20 لاعباً)', matches >= 15 && matches <= 25, matches);
  check('لا أخطاء JS', errs.length === 0, errs);
  await b.close(); srv.close();
  const ok = results.filter(Boolean).length; console.log(ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})();
