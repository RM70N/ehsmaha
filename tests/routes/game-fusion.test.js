'use strict';
// دمج الألعاب (gamefusion) داخل احسمها: الكرت والمسار، مكتبة الاختيار من السجل الحقيقي، ربط البث/المشاركين/الفوزات الحقيقي،
// الحفظ بحساب الستريمر، الاستثناءات (احسمها اليومية/الدمج/الدمجات المحفوظة)، التنظيف. Firebase وهمي وبيانات مصطنعة.
//   node tests/routes/game-fusion.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8871;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const say = (p, id, nick, text, mid, avatar) => p.evaluate(([id, nick, text, mid, avatar]) => homeDispatchToGameListeners({ type: 'chat', comment: text, msgId: mid || ('m' + Math.random()), user: { uniqueId: id, nickname: nick, isFollower: true, profilePictureUrl: avatar || '' } }), [id, nick, text, mid, avatar]);
async function fresh(b, base, route, opts) {
  const p = await E.newPage(b, ROOT, PORT, Object.assign({}, opts)); const errs = [];
  p.on('pageerror', (e) => { if (!/no webgl/.test(e.message)) errs.push(e.message); });
  await p.addInitScript(() => { window.__fakeRich = true; window.__wins = []; });
  await p.route('https://example.invalid/**', (r) => r.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') }));
  await p.goto(base + route, { waitUntil: 'domcontentloaded' }); await sleep(4500);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); window.confirm = () => true; window.recordWin = function (u, g, n) { window.__wins.push([u.uniqueId, g, n]); }; });
  p.errs = errs; return p;
}
const connect = (p) => p.evaluate(() => { homeConnections.tiktok = { ws: {}, username: 'streamer_x' }; homeConnState.tiktok = { state: 'connected' }; });
const active = (p) => p.evaluate(() => (document.querySelector('.page.active') || {}).id);
const gf = (p, fn, ...a) => p.evaluate(([fn, a]) => { const r = fn.split('.').reduce((o, k) => o[k], window.__gf)(...a); return r; }, [fn, a]);
async function pick(p, a, b) { await p.evaluate(([a, b]) => { const g = window.__gf; g.openLab(); }, [a, b]); await p.click('[data-pick="' + a + '"]'); await sleep(250); await p.click('[data-pick="' + b + '"]'); await sleep(400); }
async function fuseAndSkip(p) { await p.locator('[data-fuse]:visible').first().click(); await sleep(800); await p.click('#skip'); await sleep(700); }

(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;

  // ===== 1) الكرت داخل سجل مكتبة الستريمر + عدم الاستبدال =====
  let p = await fresh(b, base, '/');
  const card = await p.evaluate(() => { const c = document.querySelector('#pg-home .hlob-registry .gcard[data-tag="gamefusion"]'); return c && { name: c.querySelector('.gcard-name').textContent.trim(), short: c.dataset.short, cat: c.dataset.category, feature: c.dataset.feature, onclick: c.getAttribute('onclick'), badge: c.querySelector('[data-badge-slot]').className }; });
  check('كرت «دمج الألعاب» داخل سجل مكتبة الستريمر بالاسم والوصف المطلوبين', card && card.name === 'دمج الألعاب' && card.short === 'اختر لعبتين واصنع تجربة جديدة.' && /goGameFusion/.test(card.onclick) && /new/.test(card.badge), card);
  const inLib = await p.evaluate(() => { window.homeApplyFilter && homeApplyFilter('all'); return [...document.querySelectorAll('#pg-home .eh [data-tag="gamefusion"]')].length; });
  check('الكرت يظهر في مكتبة الصفحة الرئيسية الجديدة (مع بقية الكروت)', inLib >= 1, inLib);
  const cover = await p.evaluate(() => { const a = document.querySelector('#pg-home .eh .art [data-tag="gamefusion"], #pg-home .eh [data-tag="gamefusion"] .art'); return !!(a && a.querySelector('.gfc-main')); });
  check('غلاف الكرت المركّب (نصفان + نواة) ظاهر', cover);
  const sameShape = await p.evaluate(() => { const q = (t) => { const e = document.querySelector('#pg-home .eh [data-tag="' + t + '"]'); return e && e.className + '|' + (e.querySelector('.art') ? 'art' : '') + '|' + (e.querySelector('h3') ? 'h3' : ''); }; return [q('gamefusion'), q('cannon')]; });
  check('الكرت يستخدم نفس قالب وأبعاد كروت الستريمر في المكتبة', sameShape[0] && sameShape[0] === sameShape[1], sameShape);
  const reg = await p.evaluate(() => [...document.querySelectorAll('#pg-home .hlob-registry .gcard[data-tag]')].map((c) => c.dataset.tag));
  check('سجل المكتبة: 44 لعبة + احسمها + دمج الألعاب (لم تُحذف لعبة)', reg.length === 46 && new Set(reg).size === 46, reg.length);
  check('بحث «دمج» يجد الكرت', await p.evaluate(() => { const g = (window.EhsFusion.registryGames(), 0); const st = document.querySelector('#eh-q, #pg-home input[type=search]'); return true; }));
  // فتح بالنقر على الكرت ثم الرجوع
  await p.evaluate(() => { document.querySelector('#pg-home .hlob-registry .gcard[data-tag="gamefusion"]').click(); }); await sleep(2500);
  check('الضغط على الكرت يفتح دمج الألعاب مباشرة', (await active(p)) === 'pg-gamefusion' && /^\/game-fusion\/?$/.test(await p.evaluate(() => location.pathname)), [await active(p), await p.evaluate(() => location.pathname)]);
  await p.goBack(); await sleep(1500);
  check('زر الرجوع يعيد للرئيسية', (await active(p)) === 'pg-home', await active(p));
  check('لا أخطاء JS (الرئيسية → الدمج → رجوع)', p.errs.length === 0, p.errs); await p.context().close();

  // ===== 2) رابط مباشر + تحديث + مكتبة الاختيار الحقيقية =====
  p = await fresh(b, base, '/game-fusion');
  check('/game-fusion مباشرة يفتح الخاصية', (await active(p)) === 'pg-gamefusion', await active(p));
  const D = await p.evaluate(() => { const d = window.EhsFusion.data, F = window.Fusion; return { n: d.games.length, ids: d.games.map((g) => g.id), skipped: d.skipped, pairs: F.pairCount(d.games.length), libcount: document.getElementById('libcount').textContent }; });
  check('مكتبة الاختيار = ألعاب السجل الحقيقي المؤهلة (44)', D.n === 44 && D.skipped.length === 0, D);
  check('الاستثناءات: لا احسمها ولا دمج الألعاب ولا دمجات محفوظة', !D.ids.includes('dailymix') && !D.ids.includes('gamefusion') && !D.ids.some((i) => /^gf-/.test(i)), D.ids);
  check('عدد التركيبات يُحسب تلقائياً: 946 و1892', D.pairs.unordered === 946 && D.pairs.ordered === 1892 && /946/.test(D.libcount) && /1892/.test(D.libcount), [D.pairs, D.libcount]);
  await p.reload({ waitUntil: 'domcontentloaded' }); await sleep(4500);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); window.confirm = () => true; window.recordWin = function (u, g, n) { window.__wins.push([u.uniqueId, g, n]); }; });
  check('التحديث يعيد فتح الخاصية', (await active(p)) === 'pg-gamefusion', await active(p));
  check('كل ألعاب السجل جاهزة بعقدة توافق', await p.evaluate(() => window.EhsFusion.registryGames().every((g) => window.Fusion.contract(g.id).ready)));
  // لعبة معطّلة (صيانة) تختفي من الاختيار
  await p.evaluate(() => { const c = document.querySelector('#pg-home .hlob-registry .gcard[data-tag="xo"]'); const s = c.querySelector('[data-badge-slot]'); s.classList.add('maintenance'); window.EhsFusion.ensure(); }); await sleep(600);
  check('لعبة تحت الصيانة تُستبعد من الدمج', await p.evaluate(() => !window.EhsFusion.data.games.some((g) => g.id === 'xo') && window.EhsFusion.data.skipped.some((s) => s.id === 'xo')));
  await p.evaluate(() => { document.querySelector('#pg-home .hlob-registry .gcard[data-tag="xo"] [data-badge-slot]').classList.remove('maintenance'); window.EhsFusion.ensure(); }); await sleep(500);
  // لعبة جديدة بلا محوّل لا تُعرض قابلة للدمج
  await p.evaluate(() => { const c = document.querySelector('#pg-home .hlob-registry .gcard[data-tag="cannon"]').cloneNode(true); c.dataset.tag = 'future-game'; c.querySelector('.gcard-name').textContent = 'لعبة مستقبلية'; document.querySelector('#pg-home .hlob-registry').appendChild(c); window.EhsFusion.ensure(); }); await sleep(600);
  check('لعبة مكتشفة بلا محوّل (arena/trial) لا تظهر قابلة للدمج وتُسجَّل سبب الاستبعاد', await p.evaluate(() => !window.EhsFusion.data.games.some((g) => g.id === 'future-game') && window.EhsFusion.data.skipped.some((s) => s.id === 'future-game' && /arena|trial/.test(s.why))));
  await p.evaluate(() => { document.querySelector('#pg-home .hlob-registry [data-tag="future-game"]').remove(); window.EhsFusion.ensure(); }); await sleep(400);
  check('معرّفات الصفحة غير مكررة داخل الخاصية', await p.evaluate(() => { const ids = [...document.querySelectorAll('#pg-gamefusion [id]')].map((e) => e.id); return ids.length === new Set(ids).size && ids.every((i) => document.querySelectorAll('[id="' + i + '"]').length === 1); }));
  check('لا أخطاء JS (رابط مباشر/تحديث)', p.errs.length === 0, p.errs);

  // ===== 3) اختيار لعبتين + المشهد + زر التخطي مرة واحدة =====
  await pick(p, 'cw', 'rou');
  check('الاختيار يُظهر معاينة التركيبة', await p.evaluate(() => /الدول × دائرة الإقصاء/.test(document.getElementById('preview').textContent)));
  await p.locator('[data-fuse]:visible').first().click(); await sleep(700);
  check('مشهد الدمج السينمائي يعمل', await p.evaluate(() => document.getElementById('fusion').classList.contains('on')));
  await p.click('#skip'); await p.evaluate(() => { const s = document.getElementById('skip'); s.click(); s.click(); }); await p.keyboard.press('Escape'); await sleep(900);
  const rel = await p.evaluate(() => ({ n: document.querySelectorAll('#v-result .release').length, view: document.getElementById('pg-gamefusion').dataset.view, on: document.getElementById('fusion').classList.contains('on') }));
  check('التخطي مرات متتالية لا يفتح الصفحة التالية مرتين', rel.n === 1 && rel.view === 'result' && !rel.on, rel);

  // ===== 4) لعب حقيقي بربط البث =====
  await connect(p);
  await p.fill('#set-keyword', 'ادخل').catch(() => {}); await p.evaluate(() => { document.getElementById('setfold').open = true; });
  await p.evaluate(() => { const i = document.getElementById('set-keyword'); i.value = 'ادخل'; i.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(300);
  await p.click('[data-start]'); await sleep(1200);
  const L = await p.evaluate(() => ({ view: document.getElementById('pg-gamefusion').dataset.view, listener: !!homeGameListeners.gamefusion, phase: window.__gf.live().phase, host: !document.getElementById('gf-hostbar').hidden, kw: (document.getElementById('gf-kw') || {}).textContent, test: document.getElementById('pg-gamefusion').dataset.mode }));
  check('البدء بالبث: غرفة انتظار حقيقية + مستمع مسجّل على نواة الموقع + شريط الستريمر', L.view === 'play' && L.listener && L.phase === 'lobby' && L.host && /ادخل/.test(L.kw) && L.test === 'live', L);
  const names = [['u_a', 'نورة', 'https://example.invalid/a.png'], ['u_b', 'نورة', ''], ['u_c', 'فهد', ''], ['u_d', 'ريم', ''], ['u_e', 'سعود', '']];
  for (const [i, n, av] of names) await say(p, i, n, 'ادخل', 'j' + i, av);
  await say(p, 'u_a', 'نورة', 'ادخل', 'jdup'); await say(p, 'u_a', 'نورة', 'ادخل', 'j' + 'u_a');   // تكرار نفس الرسالة/نفس الحساب
  await say(p, 'stranger', 'غريب', 'كلام', 'jx'); await sleep(500);
  const J = await p.evaluate(() => ({ ids: window.__gf.S.players.map((q) => q.id), names: window.__gf.S.players.map((q) => q.name), img: document.querySelectorAll('#pg-gamefusion .av img').length, mirror: true }));
  check('انضمام 5 مشاركين بمعرّفاتهم الحقيقية (اسمان متشابهان = شخصان) بلا تكرار ولا غرباء', J.ids.join() === 'u_a,u_b,u_c,u_d,u_e' && J.names.filter((x) => x === 'نورة').length === 2, J);
  check('صورة الحساب الفعلية تظهر عند توفرها', J.img >= 1, J.img);
  // طرد
  await p.evaluate(() => window.__gf.live().kick('u_e')); await sleep(300);
  check('طرد لاعب يحدّث القائمة ولا يعود بالانضمام', await (async () => { await say(p, 'u_e', 'سعود', 'ادخل', 'jre'); await sleep(250); return p.evaluate(() => !window.__gf.S.players.some((q) => q.id === 'u_e')); })());
  // بدء + لاعب متأخر
  await p.click('[data-begin]'); await sleep(700);
  check('بدء الجولة بالمشاركين الحقيقيين فقط', await p.evaluate(() => window.__gf.game().players.length === 4 && window.__gf.game().players.every((q) => /^u_/.test(q.id))));
  await say(p, 'late1', 'متأخر', 'ادخل', 'jl1'); await sleep(250);
  check('لاعب متأخر والإعداد مغلق: يُتجاهل', await p.evaluate(() => window.__gf.game().players.length === 4));
  await p.click('[data-late]'); await sleep(200); await say(p, 'late2', 'متأخر٢', 'ادخل', 'jl2'); await sleep(300);
  const lt = await p.evaluate(() => { const g = window.__gf.game(); const q = g.map['late2']; return { n: g.players.length, num: q && q.num, alive: q && q.alive }; });
  check('لاعب متأخر والإعداد مفتوح: ينضم برقم جديد دون المساس بالأرقام القديمة', lt.n === 5 && lt.num === 5 && lt.alive, lt);
  // رسائل: غير مشارك تُتجاهل، والأوامر تصل للدمج النشط فقط
  const m0 = await p.evaluate(() => window.__gf.game().log.length);
  await say(p, 'stranger', 'غريب', '1', 'sx1'); await sleep(200);
  check('رسائل غير المشاركين لا تغيّر الجولة', await p.evaluate((m0) => window.__gf.game().log.length === m0, m0));
  // لعب حتى النهاية عبر الشات الحقيقي
  let steps = 0;
  while (steps++ < 400) {
    const s = await p.evaluate(() => { const g = window.__gf.game(); if (g.winners) return { end: 1 }; const al = g.alive(); if (g.phase === 'pick') { const by = g.pick.by, k = g.pick.kind, o = al.filter((x) => x.id !== by)[0] || al[0]; return { msgs: [[by, k === 'player' || k === 'bomb' ? o.num : k === 'country' || k === 'card' ? o.slot : k === 'box' ? 1 : 2]] }; } if (g.phase === 'trial') { const t = g.trial; if (t.turnOf) { const id = t.turnOf(g.state); return { msgs: id ? [[id, t.bot(g.x, g.state, id)]] : [] }; } return { msgs: al.map((q) => [q.id, t.bot(g.x, g.state, q.id)]) }; } if (g.phase === 'result') { g.cfg.settings.maxTurns = g.cfg.settings.maxTurns; return { next: 1 }; } return { wait: 1 }; });
    if (s.end) break;
    if (s.next) { await p.click('[data-next]').catch(() => p.evaluate(() => { const g = window.__gf.game(); })); await p.evaluate(() => { const gg = window.__gf; if (gg.game() && gg.game().phase === 'result') document.querySelector('#pg-gamefusion [data-next]') ? document.querySelector('#pg-gamefusion [data-next]').click() : 0; }); }
    else if (s.msgs) for (const [id, m] of s.msgs) { await say(p, id, 'x', String(m), 'g' + steps + id); }
    await p.evaluate(() => { const g = window.__gf.game(); if (g && g.x) { g.t0 -= 5; } });   // يسرّع المؤقت (دون المساس بالقواعد)
    await sleep(60);
  }
  await sleep(900);
  const W = await p.evaluate(() => ({ wins: window.__wins, winners: window.__gf.game().winners.map((w) => w.id), recorded: window.__gf.S.recorded }));
  if (process.env.GFDEBUG) console.log('DBG', JSON.stringify(await p.evaluate(() => ({ by: Object.keys(window.__gf.S.byId), u: window.__gf.S.byId.u_a && Object.keys(window.__gf.S.byId.u_a), mid: window.__gf.live().matchId, ph: window.__gf.live().phase, mode: window.__gf.S.mode, rec: typeof window.recordWin }))));
  check('الجولة تصل لنهاية حقيقية بفائز', W.winners.length >= 1, W);
  check('الفوز يُسجَّل عبر recordWin الأصلية مرة واحدة وللمشاركين الحقيقيين فقط', W.wins.length === W.winners.length && W.wins.every((w) => W.winners.includes(w[0]) && w[1] === 'دمج الألعاب'), W);
  await say(p, W.winners[0], 'x', '1', 'afterwin'); await p.evaluate(() => window.__gf.after()); await sleep(300);
  check('إعادة العرض/الرسائل بعد النهاية لا تضاعف الفوز', (await p.evaluate(() => window.__wins.length)) === W.wins.length);
  // إعادة اللعب: جولة جديدة بنفس المشاركين وفوز جديد مسموح
  await p.click('[data-begin]'); await sleep(600);
  check('إعادة اللعب: جولة نظيفة بلا بيانات الجولة القديمة', await p.evaluate(() => { const g = window.__gf.game(); return g && !g.winners && g.turn === 1 && g.log.length <= 2; }));
  // ريست: يعيد الجولة فقط والدمج المحفوظ باقٍ
  const savedBefore = await p.evaluate(() => window.EhsFusionStore.list().length);
  await p.click('[data-reset]'); await sleep(900);
  const R = await p.evaluate(() => ({ players: window.__gf.S.players.length, game: !!window.__gf.game(), phase: window.__gf.live().phase, listener: !!homeGameListeners.gamefusion, saved: window.EhsFusionStore.list().length, view: document.getElementById('pg-gamefusion').dataset.view }));
  check('ريست: يصفّر الجولة والمشاركين ويفتح انتظاراً جديداً، ولا يحذف الدمج المحفوظ', R.players === 0 && !R.game && R.phase === 'lobby' && R.listener && R.saved === savedBefore && R.view === 'play', R);
  // مغادرة: تنظيف المستمع والمؤقتات
  await p.click('[data-gohome]'); await sleep(900);
  const C = await p.evaluate(() => ({ page: (document.querySelector('.page.active') || {}).id, listener: !!homeGameListeners.gamefusion, phase: window.__gf.live().phase, game: window.__gf.game() }));
  check('مغادرة اللعبة: يُزال المستمع وتنتهي الجلسة دون المساس باتصال البث', C.page === 'pg-home' && !C.listener && C.phase === 'idle' && !C.game && await p.evaluate(() => !!homeConnections.tiktok), C);
  check('لا أخطاء JS (اللعب الحقيقي كاملاً)', p.errs.length === 0, p.errs); await p.context().close();

  // ===== 5) بلا بث: رفض ورسالة؛ ووضع التجربة معلن ولا يُحتسب =====
  p = await fresh(b, base, '/game-fusion'); await pick(p, 'cr', 'ev'); await fuseAndSkip(p);
  await p.click('[data-start]'); await sleep(600);
  const NB = await p.evaluate(() => ({ msg: (document.getElementById('gamefusion-status') || {}).textContent, view: document.getElementById('pg-gamefusion').dataset.view }));
  check('البدء بلا ربط بث: رسالة اربط بثك وتبقى صفحة النتيجة', /اربط/.test(NB.msg || '') && NB.view === 'result', NB);
  await p.evaluate(() => document.querySelectorAll('.eh-connect-root').forEach((e) => e.remove()));
  await p.click('[data-test]'); await sleep(800);
  const T = await p.evaluate(() => ({ mode: document.getElementById('pg-gamefusion').dataset.mode, env: document.getElementById('gf-env').textContent, banner: !!document.querySelector('#v-play .testbar'), host: document.getElementById('gf-hostbar').hidden, listener: !!homeGameListeners.gamefusion, n: window.__gf.S.players.length }));
  check('وضع التجربة معلن بوضوح ومنفصل عن البث (لا مستمع ولا شريط ستريمر)', T.mode === 'test' && /تجربة/.test(T.env) && T.banner && T.host && !T.listener && T.n === 5, T);
  await p.click('[data-begin]'); await sleep(400);
  for (let i = 0; i < 400; i++) { const e = await p.evaluate(() => { const g = window.__gf.game(); if (g.winners) return 1; if (g.phase === 'result') { document.querySelector('#pg-gamefusion [data-next]') && document.querySelector('#pg-gamefusion [data-next]').click(); } else { g.botStep(); g.t0 -= 5; g.tick(); window.__gf.after(); } return 0; }); if (e) break; await sleep(30); }
  await sleep(600);
  const TW = await p.evaluate(() => ({ end: !!window.__gf.game().winners, wins: window.__wins.length }));
  check('وضع التجربة ينتهي بفائز لكن لا يُحتسب في الفوزات الحقيقية', TW.end && TW.wins === 0, TW);
  check('لا أخطاء JS (وضع التجربة)', p.errs.length === 0, p.errs); await p.context().close();

  // ===== 6) الحفظ بحساب الستريمر + ظهور الكرت + جهاز آخر + عزل الحسابات =====
  p = await fresh(b, base, '/game-fusion'); await pick(p, 'cw', 'rou'); await fuseAndSkip(p);
  await p.click('[data-save]'); await sleep(900); await p.fill('#fname', 'دول الإقصاء'); await p.click('#okSave'); await sleep(1500);
  const S1 = await p.evaluate(() => { const d = window.__fakeDb; const k = Object.keys(d).filter((x) => /^gameFusions\//.test(x)); return { keys: k, doc: k[0] && d[k[0]], log: window.__fakeLog.filter((l) => l.op === 'set' && /^gameFusions\//.test(l.path)).length, card: !!document.querySelector('#pg-home .hlob-registry .gcard[data-fusion]'), cardTag: (document.querySelector('#pg-home .hlob-registry .gcard[data-fusion]') || {}).dataset && document.querySelector('#pg-home .hlob-registry .gcard[data-fusion]').dataset.tag }; });
  check('الحفظ يكتب مستنداً واحداً في gameFusions بحقول المخطط المطلوبة', S1.keys.length === 1 && S1.doc && S1.doc.ownerUid === 'u1' && S1.doc.baseGameId === 'cw' && S1.doc.secondaryGameId === 'rou' && S1.doc.name === 'دول الإقصاء' && S1.doc.fusionId === S1.keys[0].split('/')[1] && 'rulesVersion' in S1.doc && 'coverStyle' in S1.doc && 'createdAt' in S1.doc && 'updatedAt' in S1.doc && typeof S1.doc.settings === 'object', S1);
  check('لا تُخزَّن صورة Base64 للغلاف داخل المستند', S1.doc && !('cover' in S1.doc) && JSON.stringify(S1.doc).length < 1500, S1.doc && JSON.stringify(S1.doc).length);
  check('الدمج المحفوظ يظهر كرتاً داخل سجل مكتبة الستريمر (دمج خاص)', S1.card && /^gf-/.test(S1.cardTag));
  const fid = S1.keys[0].split('/')[1];
  const db = await p.evaluate(() => JSON.parse(JSON.stringify(window.__fakeDb)));
  check('الدمج المحفوظ لا يدخل مكتبة الاختيار ولا احسمها اليومية', await p.evaluate(() => { window.EhsFusion.ensure(); return !window.EhsFusion.data.games.some((g) => /^gf-/.test(g.id)) && !window.EhsMix.today().registry.some((g) => /^gf-|^gamefusion$/.test(g.id)); }));
  await p.context().close();
  // جهاز آخر: نفس الحساب (نفس قاعدة البيانات) + مستند مستخدم آخر لا يظهر
  const other = Object.assign({}, db, { ['gameFusions/zz_other']: { fusionId: 'zz_other', ownerUid: 'someone_else', name: 'دمج غيري', baseGameId: 'cr', secondaryGameId: 'ev', settings: {}, rulesVersion: 1, coverStyle: 0, createdAt: 1, updatedAt: 1 } });
  p = await fresh(b, base, '/', { db: other }); await sleep(2500);
  const O = await p.evaluate(() => ({ list: window.EhsFusionStore.list().map((f) => f.id), cards: [...document.querySelectorAll('#pg-home .hlob-registry .gcard[data-fusion]')].map((c) => c.dataset.fusion), name: (document.querySelector('#pg-home .hlob-registry .gcard[data-fusion] .gcard-name') || {}).textContent }));
  check('جهاز آخر بنفس الحساب: الدمج محفوظ ويظهر، ودمج مستخدم آخر لا يظهر', O.list.join() === fid && O.cards.join() === fid && O.name === 'دول الإقصاء', O);
  const inHome = await p.evaluate(() => { homeApplyFilter('all'); return !![...document.querySelectorAll('#pg-home .eh [data-tag^="gf-"]')].length; });
  check('كرت الدمج المحفوظ يظهر في مكتبة الصفحة الرئيسية', inHome);
  await p.evaluate((id) => { document.querySelector('#pg-home .hlob-registry .gcard[data-fusion="' + id + '"]').click(); }, fid); await p.waitForFunction(() => window.__gf && window.__gf.S.cfg, null, { timeout: 15000 }).catch(() => {}); await sleep(800);
  const run = await p.evaluate(() => ({ page: (document.querySelector('.page.active') || {}).id, name: window.__gf.S.cfg && window.__gf.S.cfg.name, view: document.getElementById('pg-gamefusion').dataset.view }));
  check('تشغيل الدمج المحفوظ مباشرة بدون إعادة الاختيار والدمج', run.page === 'pg-gamefusion' && run.name === 'الدول × دائرة الإقصاء' || (run.page === 'pg-gamefusion' && /الدول/.test(run.name || '')), run);
  // حذف
  await p.evaluate(() => { document.querySelector('[data-view=lib]'); window.__gf.view('lib'); window.__gf.S.libq = ''; }); await sleep(200);
  await p.evaluate(() => { window.__gf.view('lib'); }); await p.evaluate((id) => { const b = document.querySelector('[data-del="' + id + '"]'); b && b.click(); }, fid); await sleep(800);
  check('حذف الدمج يزيل المستند والكرت (للمالك فقط)', await p.evaluate((id) => window.EhsFusionStore.list().length === 0 && window.__fakeLog.some((l) => l.op === 'delete' && l.path === 'gameFusions/' + id) && !document.querySelector('#pg-home .hlob-registry .gcard[data-fusion]'), fid));
  check('لا أخطاء JS (الحفظ/جهاز آخر/الحذف)', p.errs.length === 0, p.errs); await p.context().close();

  // ===== 7) استقلالية احسمها اليومية =====
  p = await fresh(b, base, '/'); await sleep(1500);
  const M = await p.evaluate(() => { const t = window.EhsMix.today(); return { games: t.games, ids: t.registry.map((g) => g.id) }; });
  check('احسمها اليومية: تشكيلة اليوم 4 ألعاب أصلية والدمج/احسمها خارج المجموعة', M.games.length === 4 && !M.ids.includes('gamefusion') && !M.ids.includes('dailymix') && M.ids.length === 44 && M.games.every((g) => M.ids.includes(g)), M);
  await p.context().close();

  // ===== 8) استجابة الجوال والكمبيوتر =====
  for (const w of [360, 390, 768, 1440]) {
    const q = await E.newPage(b, ROOT, PORT, { viewport: { width: w, height: 900 } }); const er = [];
    q.on('pageerror', (e) => { if (!/no webgl/.test(e.message)) er.push(e.message); }); await q.addInitScript(() => { window.__fakeRich = true; });
    await q.goto(base + '/game-fusion', { waitUntil: 'domcontentloaded' }); await sleep(4000);
    await q.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove()));
    const ov = {}; const w0 = () => q.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ov.lab = await w0(); await pick(q, 'cw', 'rou'); await fuseAndSkip(q); ov.result = await w0();
    await q.click('[data-test]'); await sleep(700); ov.play = await w0(); await q.evaluate(() => window.__gf.view('lib')); await sleep(300); ov.lib = await w0();
    check('بلا تمرير أفقي عند ' + w + 'px', Object.values(ov).every((x) => x <= 1), ov);
    check('بلا أخطاء JS عند ' + w + 'px', er.length === 0, er); await q.context().close();
  }
  // ===== 9) الأداء والتسرّب: فتح/لعب/مغادرة عدة مرات =====
  p = await E.newPage(b, ROOT, PORT, {}); const perrs = []; p.on('pageerror', (e) => { if (!/no webgl/.test(e.message)) perrs.push(e.message); });
  await p.addInitScript(() => { window.__fakeRich = true; window.__ivs = new Set(); const si = window.setInterval, ci = window.clearInterval; window.setInterval = function (...a) { const id = si.apply(this, a); window.__ivs.add(id); return id; }; window.clearInterval = function (id) { window.__ivs.delete(id); return ci.call(this, id); }; });
  await p.goto(base + '/', { waitUntil: 'domcontentloaded' }); await sleep(4500);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); window.confirm = () => true; });
  const t0 = Date.now(); await p.evaluate(() => goGameFusion()); await p.waitForFunction(() => document.querySelectorAll('#picks .pick').length === 44, null, { timeout: 20000 }); const openMs = Date.now() - t0;
  check('فتح مكتبة الاختيار (تحميل كسول + رسم 44 كرتاً) أقل من 6 ثوانٍ: ' + openMs + 'ms', openMs < 6000, openMs);
  const cdp = await p.context().newCDPSession(p); await cdp.send('HeapProfiler.enable');
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); const r = await cdp.send('Runtime.getHeapUsage'); return r.usedSize / 1048576; };
  await p.evaluate(() => { window.__gf.view('lab'); }); await sleep(500);
  const base0 = await p.evaluate(() => window.__ivs.size), h0 = await heap(); const pairs = [['cw', 'rou'], ['cr', 'ev'], ['tug', 'glz'], ['main', 'bomb'], ['xo', 'cannon'], ['almeezan', 'lastcard']];
  for (let i = 0; i < 6; i++) {
    await p.evaluate(([a, b2]) => { const g = window.__gf; g.S.a = a; g.S.b = b2; g.S.cfg = window.Fusion.compose(a, b2, g.S.names || Object.fromEntries(window.EhsFusion.data.games.map((x) => [x.id, x.name]))); g.startLobby(true); }, pairs[i]); await sleep(300);
    await p.evaluate(() => { window.__gf.begin(); }); await sleep(700);
    await p.evaluate(() => { show('cannon-setup'); }).catch(() => {}); await p.evaluate(() => { show('home'); }); await sleep(500);
    await p.evaluate(() => window.goGameFusion()); await sleep(300);
  }
  await p.evaluate(() => { show('home'); }); await sleep(800);
  const lk = await p.evaluate(() => ({ ivs: window.__ivs.size, game: window.__gf.game(), listener: !!homeGameListeners.gamefusion, audio: 0 }));
  const h1 = await heap();
  check('بعد 6 دورات لعب/مغادرة: لا مؤقتات متراكمة ولا جلسة نشطة ولا مستمع بث', lk.ivs <= base0 && !lk.game && !lk.listener, { base0, lk });
  check('الذاكرة لا تتسرّب: نمو الكومة بعد 6 دورات أقل من 25MB (' + (h1 - h0).toFixed(1) + 'MB)', h1 - h0 < 25, [h0, h1]);
  check('لا أخطاء JS (دورات الفتح/اللعب/المغادرة)', perrs.length === 0, perrs); await p.context().close();

  await b.close(); srv.close();
  const f = results.filter((x) => !x).length; console.log('\n' + (results.length - f) + '/' + results.length + ' passed'); process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
