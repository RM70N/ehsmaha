'use strict';
// ألعاب الستريمر الثلاث الجديدة (البطاقة الأخيرة · ورّط الستريمر · إجابة بلا توأم) على نواة الموقع الحقيقية:
// مسارات مباشرة، رفض بلا ربط، انضمام من رسائل الشات الحقيقية، منع التكرار، الفوز يُسجَّل مرة واحدة، تنظيف المستمع عند الخروج.
//   node tests/routes/new-streamer-games.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8823;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const say = (p, id, nick, text, mid) => p.evaluate(([id, nick, text, mid]) => homeDispatchToGameListeners({ type: 'chat', comment: text, msgId: mid || ('m' + Math.random()), user: { uniqueId: id, nickname: nick, isFollower: true } }), [id, nick, text, mid]);
async function fresh(b, base, route) {
  const p = await E.newPage(b, ROOT, PORT, {}); const errs = [];
  p.on('pageerror', (e) => { if (!/no webgl/.test(e.message)) errs.push(e.message); });
  await p.addInitScript(() => { window.__wins = []; });
  await p.goto(base + route, { waitUntil: 'domcontentloaded' }); await sleep(3500);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); window.confirm = () => true; window.recordWin = function (u, g, n) { window.__wins.push([u.uniqueId, g, n]); }; });
  p.errs = errs; return p;
}
const connect = (p) => p.evaluate(() => { homeConnections.tiktok = { ws: {}, username: 'streamer_x' }; homeConnState.tiktok = { state: 'connected' }; });
const active = (p) => p.evaluate(() => (document.querySelector('.page.active') || {}).id);
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const GAMES = [['last-card', 'setup-lastcard', 'lastcard', 'goSetupLastCard'], ['put-streamer-on-spot', 'setup-spot', 'spot', 'goSetupSpot'], ['no-twin-answers', 'setup-notwin', 'notwin', 'goSetupNoTwin']];
  // مسارات مباشرة + بلا ربط = رفض مع رسالة
  for (const [route, page, tag, fn] of GAMES) {
    const p = await fresh(b, base, '/' + route);
    check('/' + route + ' يفتح صفحة الإعداد', (await active(p)) === 'pg-' + page, await active(p));
    const kw = { lastcard: 'lc-kw', spot: 'ps-kw', notwin: 'nt-kw' }[tag];
    await p.fill('#' + kw, 'انضم');
    await p.evaluate((t) => ({ lastcard: LastCard, spot: Spot, notwin: NoTwin })[t].launch(), tag); await sleep(500);
    const st = await p.evaluate((t) => ({ pg: (document.querySelector('.page.active') || {}).id, msg: (document.getElementById(({ lastcard: 'lastcard', spot: 'spot', notwin: 'notwin' })[t] + '-status') || {}).textContent }), tag);
    check(tag + ': بلا ربط بث يرفض البدء ويبقى بالإعداد', st.pg === 'pg-' + page && /اربط/.test(st.msg || ''), st);
    check(tag + ': لا أخطاء JS', p.errs.length === 0, p.errs);
    await p.context().close();
  }
  // ===== البطاقة الأخيرة =====
  let p = await fresh(b, base, '/last-card'); await connect(p);
  await p.fill('#lc-kw', 'بطاقة'); await p.evaluate(() => LastCard.launch()); await sleep(600);
  check('lastcard: غرفة الانتظار', (await active(p)) === 'pg-lastcard' && (await p.evaluate(() => LastCard.state().phase)) === 'lobby');
  check('lastcard: المستمع مسجَّل في النواة الحقيقية', await p.evaluate(() => !!homeGameListeners.lastcard));
  for (const [i, n] of [['a1', 'نورة'], ['a2', 'فهد'], ['a3', 'ريم'], ['a4', 'سعود']]) await say(p, i, n, 'بطاقة', 'j' + i);
  await say(p, 'a1', 'نورة', 'بطاقة', 'jdup'); await say(p, 'z9', 'غريب', 'كلام عشوائي', 'jx');
  await sleep(300);
  check('lastcard: 4 لاعبين فقط، لا تكرار ولا انضمام بكلمة خاطئة', (await p.evaluate(() => LastCard.G.players.size)) === 4);
  await say(p, 'a2', 'فهد', 'بطاقة', 'j-same-id'); await sleep(100);
  check('lastcard: رسالة بنفس المعرّف لا تكرّر الانضمام', (await p.evaluate(() => LastCard.G.players.size)) === 4);
  await p.evaluate(() => LastCard.start()); await sleep(6000);
  let safety = 0;
  while (safety++ < 60) {
    const s = await p.evaluate(() => { const x = LastCard.state(); return { phase: x.phase, alive: x.alive, picker: x.picker && x.picker.uniqueId, deck: x.deck.map((c, i) => c.gone ? 0 : i + 1).filter(Boolean) }; });
    if (s.phase === 'win') break;
    if (s.phase === 'turn' && s.picker) { await say(p, 'zz', 'ليس دوره', String(s.deck[0])); await say(p, s.picker, 'x', String(s.deck[0]), 'pick' + safety); }
    await sleep(1800);
  }
  await sleep(2500);
  const wins = await p.evaluate(() => window.__wins);
  check('lastcard: ينتهي بفائز واحد', (await p.evaluate(() => LastCard.state().phase)) === 'win', await p.evaluate(() => LastCard.state().phase));
  check('lastcard: الفوز يُسجَّل مرة واحدة فقط عبر recordWin الأصلية', wins.length === 1 && /^a\d$/.test(wins[0][0]), wins);
  await p.evaluate(() => show('home')); await sleep(300);
  check('lastcard: الخروج ينهي اللعبة ويزيل المستمع', await p.evaluate(() => !homeGameListeners.lastcard && LastCard.G.phase === 'idle'));
  check('lastcard: لا أخطاء JS', p.errs.length === 0, p.errs); await p.context().close();
  // ===== ورّط الستريمر =====
  p = await fresh(b, base, '/put-streamer-on-spot'); await connect(p);
  await p.fill('#ps-kw', 'مسرح'); await p.evaluate(() => { document.getElementById('ps-rounds').value = 1; Spot.launch(); }); await sleep(600);
  check('spot: غرفة الانتظار', (await active(p)) === 'pg-spot' && (await p.evaluate(() => Spot.state().phase)) === 'lobby', await p.evaluate(() => Spot.state().phase));
  check('spot: المستمع مسجَّل', await p.evaluate(() => !!homeGameListeners.spot));
  for (const [i, n] of [['b1', 'ماجد'], ['b2', 'لمى'], ['b3', 'تركي']]) await say(p, i, n, 'مسرح', 'sj' + i);
  await sleep(300);
  check('spot: انضم 3', (await p.evaluate(() => Spot.G.players.size)) === 3);
  const btn = await p.evaluate(() => [...document.querySelectorAll('#ps-actions button')].map((e) => e.textContent.trim()));
  check('spot: أزرار البدء ظاهرة', btn.length > 0, btn);
  await p.evaluate(() => { const b = document.querySelector('#ps-actions button'); b && b.click(); }); await sleep(2500);
  let ph = await p.evaluate(() => Spot.state().phase);
  check('spot: بدأت الجولة (جمع الإجابات)', ph === 'collect' || ph === 'card' || ph === 'intro', ph);
  for (let k = 0; k < 20 && (await p.evaluate(() => Spot.state().phase)) !== 'collect'; k++) await sleep(700);
  await say(p, 'b1', 'ماجد', 'أرقص على الطاولة', 'ans1'); await say(p, 'b1', 'ماجد', 'إجابة ثانية', 'ans1b'); await say(p, 'b2', 'لمى', 'https://spam.com', 'ans2'); await say(p, 'b3', 'تركي', 'أغني بصوت عالي', 'ans3'); await sleep(400);
  const an = await p.evaluate(() => Spot.state().answers.map((a) => a.u.uniqueId));
  check('spot: إجابة واحدة لكل لاعب وتُحجب الروابط', JSON.stringify(an.sort()) === JSON.stringify(['b1', 'b3']), an);
  check('spot: لا أخطاء JS', p.errs.length === 0, p.errs);
  await p.evaluate(() => show('home')); await sleep(300);
  check('spot: الخروج يزيل المستمع', await p.evaluate(() => !homeGameListeners.spot)); await p.context().close();
  // ===== إجابة بلا توأم =====
  p = await fresh(b, base, '/no-twin-answers'); await connect(p);
  await p.fill('#nt-kw', 'فكر'); await p.evaluate(() => { document.getElementById('nt-rounds').value = 1; NoTwin.launch(); }); await sleep(600);
  check('notwin: غرفة الانتظار', (await active(p)) === 'pg-notwin' && (await p.evaluate(() => NoTwin.state().phase)) === 'lobby');
  for (const [i, n] of [['c1', 'سارة'], ['c2', 'خالد'], ['c3', 'منى']]) await say(p, i, n, 'فكر', 'nj' + i);
  await sleep(300);
  check('notwin: انضم 3', (await p.evaluate(() => NoTwin.G.players.size)) === 3);
  await p.evaluate(() => NoTwin.start()); for (let k = 0; k < 20 && (await p.evaluate(() => NoTwin.state().phase)) !== 'collect'; k++) await sleep(600);
  check('notwin: مرحلة جمع الإجابات', (await p.evaluate(() => NoTwin.state().phase)) === 'collect', await p.evaluate(() => NoTwin.state().phase));
  await say(p, 'c1', 'سارة', 'الرياض', 'na1'); await say(p, 'c1', 'سارة', 'جدة', 'na1b'); await say(p, 'c2', 'خالد', 'الرياض', 'na2'); await say(p, 'c3', 'منى', 'جدة', 'na3'); await sleep(800);
  for (let k = 0; k < 20 && (await p.evaluate(() => NoTwin.state().phase)) === 'collect'; k++) await sleep(600);
  await sleep(4000);
  await p.evaluate(() => { NoTwin.state().groups.forEach((g) => { g.ok = true; }); NoTwin.reveal(); }); await sleep(5000);
  const g = await p.evaluate(() => ({ phase: NoTwin.state().phase, scores: [...NoTwin.state().scores.entries()] }));
  const sc = Object.fromEntries(g.scores);
  check('notwin: المتكرر (سارة/خالد: الرياض) بلا نقطة، والفريد (منى: جدة) نقطة', !sc.c1 && !sc.c2 && sc.c3 === 1, g);
  check('notwin: لا أخطاء JS', p.errs.length === 0, p.errs);
  await p.evaluate(() => show('home')); await sleep(300);
  check('notwin: الخروج يزيل المستمع', await p.evaluate(() => !homeGameListeners.notwin)); await p.context().close();
  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
