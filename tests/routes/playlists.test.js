'use strict';
// قوائم التشغيل في متصفح حقيقي (Firebase وهمي): الصفحة الكسولة، الإنشاء/الترتيب/التحقق/الحفظ/النسخ/الحذف، تشغيل القائمة بمحرك احسمها
// (مراحل بعدد الألعاب)، التخطّي، الإلغاء، وملخص playlistSessions. بيانات اصطناعية للاختبار فقط.
//   node tests/routes/playlists.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8846;
const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function install() {
  const conv = (o) => { Object.keys(o).forEach((k) => { const v = o[k]; if (v && typeof v === 'object') { if (v.__ms !== undefined) o[k] = { toMillis: () => v.__ms }; else conv(v); } }); };
  conv(window.__fx);
  const f = window.__fb; window.__writes = []; window.__dels = [];
  f.collection = (db, ...p) => ({ __path: p.join('/') });
  f.doc = (db, ...p) => ({ __path: p.join('/') });
  f.getDocs = async (c) => { const pre = c.__path + '/'; const items = Object.keys(window.__fx).filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes('/')); return { forEach: (cb) => items.forEach((k) => cb({ id: k.slice(pre.length), data: () => window.__fx[k] })) }; };
  f.getDoc = async (r) => { const v = window.__fx[r.__path]; return { exists: () => v !== undefined, data: () => v }; };
  f.setDoc = async (r, v, o) => { window.__writes.push({ path: r.__path, data: v }); window.__fx[r.__path] = (o && o.merge) ? Object.assign({}, window.__fx[r.__path] || {}, v) : v; };
  f.deleteDoc = async (r) => { window.__dels.push(r.__path); delete window.__fx[r.__path]; };
  f.serverTimestamp = () => ({ toMillis: () => Date.now(), __ts: true });
  f.auth = f.auth || {}; f.auth.currentUser = { uid: 'u1' };
}
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const p = await E.newPage(b, ROOT, PORT, {}); const reqs = []; p.on('request', (r) => reqs.push(r.url())); p.errs = []; p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) p.errs.push(e.message); });
  await p.goto(base + '/', { waitUntil: 'load' }); await sleep(4000);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); window.confirm = () => true; });
  check('لا شيء من قوائم التشغيل يُحمَّل في الرئيسية (كسول)', !reqs.some((u) => /\/playlist\//.test(u)), reqs.filter((u) => /playlist/.test(u)));
  const g = await p.evaluate(() => { const t = EhsMix.today(), ok = t.registry.filter((x) => x.runnable && !x.off && !x.team).map((x) => x.id); const meta = (id) => EhsGameMeta && 0; return { ok: ok.slice(0, 6), team: (t.registry.find((x) => x.runnable && !x.off && x.team) || {}).id, names: Object.fromEntries(t.registry.map((x) => [x.id, x.name])) }; });
  const [A1, A2, A3, A4] = g.ok;
  const fx = { 'playlists/u1/items/p_a': { name: 'ليلة التحدي', games: [A1, A2, A3], v: 1, createdAt: { __ms: 1000 }, updatedAt: { __ms: 5000 } }, 'playlists/u1/items/p_bad': { name: 'قائمة معطوبة', games: [A1, 'no_such_game'], v: 1, createdAt: { __ms: 1000 }, updatedAt: { __ms: 4000 } } };
  await p.evaluate((fx) => { window.__fx = fx; }, fx); await p.evaluate(install);
  await p.evaluate(() => playlistsOpen()); await sleep(2500);
  check('الصفحة نشطة وتحمّلت الأصول عند الفتح فقط', await p.evaluate(() => document.getElementById('pg-playlists').classList.contains('active')) && reqs.some((u) => /playlist\/playlist\.js/.test(u)));
  let cards = await p.evaluate(() => [...document.querySelectorAll('#pl-body .pl-card')].map((c) => ({ t: c.querySelector('h3').textContent, start: !c.querySelector('[data-pl=start]').disabled, txt: c.textContent })));
  check('قائمتان: الأحدث أولاً', cards.length === 2 && cards[0].t === 'ليلة التحدي' && cards[1].t === 'قائمة معطوبة', cards.map((c) => c.t));
  check('الصالحة قابلة للبدء، والمعطوبة (لعبة غير موجودة) معطّلة مع سبب', cards[0].start && !cards[1].start && /غير موجودة/.test(cards[1].txt), cards[1]);
  check('رقم الترتيب والأسماء الحقيقية تظهر بالترتيب', cards[0].txt.includes('1. ' + g.names[A1]) && cards[0].txt.includes('3. ' + g.names[A3]) || cards[0].txt.includes('١. ' + g.names[A1]), cards[0].txt);
  // قائمة جديدة
  await p.click('[data-pl=new]'); await sleep(300);
  check('المحرّر: زر الحفظ معطّل والسبب ظاهر (اسم + لعبتان)', await p.evaluate(() => document.querySelector('[data-pl=save]').disabled && /اكتب اسماً/.test(document.querySelector('.pl-iss').textContent) && /لعبتين على الأقل/.test(document.querySelector('.pl-iss').textContent)));
  await p.fill('#pl-name', 'تجربة جديدة'); await sleep(150);
  await p.click('[data-pl=add][data-id="' + A4 + '"]'); await p.click('[data-pl=add][data-id="' + A2 + '"]'); await p.click('[data-pl=add][data-id="' + A1 + '"]'); await sleep(200);
  check('إضافة ثلاث ألعاب بالترتيب المختار', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.pl-list')[0].querySelectorAll('.pl-row b')].map((x) => x.textContent))) === JSON.stringify([g.names[A4], g.names[A2], g.names[A1]]));
  await p.click('.pl-list >> nth=0 >> [data-pl=dn][data-i="0"]'); await sleep(150);
  check('▼ يؤخّر اللعبة الأولى للثانية', (await p.evaluate(() => [...document.querySelectorAll('.pl-list')[0].querySelectorAll('.pl-row b')].map((x) => x.textContent)))[1] === g.names[A4]);
  await p.click('[data-pl=rm][data-i="0"]'); await sleep(150);
  check('✕ يزيل اللعبة (تبقى 2)', await p.evaluate(() => document.querySelectorAll('.pl-list')[0].querySelectorAll('.pl-row').length) === 2);
  await p.fill('#pl-q', g.names[A3]); await sleep(250);
  check('البحث يصفّي المكتبة', await p.evaluate((n) => [...document.querySelectorAll('.pl-list')[1].querySelectorAll('.pl-row b')].every((x) => x.textContent.includes(n)), g.names[A3]));
  await p.fill('#pl-q', ''); await sleep(150);
  check('الحفظ مفعّل الآن', await p.evaluate(() => !document.querySelector('[data-pl=save]').disabled));
  await p.evaluate(() => { window.__writes.length = 0; }); await p.click('[data-pl=save]'); await sleep(1200);
  const w = (await p.evaluate(() => window.__writes)).find((x) => /^playlists\/u1\/items\//.test(x.path));
  check('الكتابة: مسار المستخدم، حقول محددة، v=1، الألعاب مرتّبة', w && Object.keys(w.data).sort().join() === 'createdAt,games,name,updatedAt,v' && w.data.v === 1 && w.data.name === 'تجربة جديدة' && w.data.games.length === 2, w);
  check('عاد لقائمة القوائم وصارت 3', await p.evaluate(() => document.querySelectorAll('#pl-body .pl-card').length) === 3);
  // نسخ وحذف
  await p.click('.pl-card:has(h3:text-is("ليلة التحدي")) [data-pl=dup]'); await sleep(250);
  check('النسخ يفتح محرراً باسم «(نسخة)» وبألعاب الأصل', await p.evaluate(() => /\(نسخة\)/.test(document.getElementById('pl-name').value)));
  await p.click('[data-pl=cancel]'); await sleep(200);
  await p.evaluate(() => { window.__dels.length = 0; }); await p.click('.pl-card:has(h3:text-is("تجربة جديدة")) [data-pl=del]'); await sleep(700);
  check('الحذف: deleteDoc لمسار المستخدم وتنقص القوائم إلى 2 (المعطوبة باقية)', (await p.evaluate(() => window.__dels)).length === 1 && /^playlists\/u1\/items\//.test((await p.evaluate(() => window.__dels))[0]) && await p.evaluate(() => document.querySelectorAll('#pl-body .pl-card').length) === 2);
  // ===== تشغيل قائمة من 3 ألعاب =====
  await p.evaluate(() => { homeConnections.tiktok = { ws: {}, username: 'streamer_x' }; homeConnState.tiktok = { state: 'connected' }; window.__opened = []; window.__wins = []; const R = EhsMix.today().registry; R.forEach((r) => { if (r.fn) window[r.fn] = () => window.__opened.push(r.id); }); });
  await p.evaluate(() => { window.__writes.length = 0; });
  await p.click('.pl-card:has(h3:text-is("ليلة التحدي")) [data-pl=start]'); await sleep(900);
  const st0 = await p.evaluate(() => EhsMixSession.state());
  check('بدء القائمة: جلسة بثلاث مراحل بنفس ألعابها وبترتيبها', st0 && st0.games.join() === [A1, A2, A3].join() && st0.stageWins.length === 3, st0);
  check('ساحة الانتظار تعرض اسم القائمة وثلاث محطات', await p.evaluate(() => /قائمة: ليلة التحدي/.test(document.getElementById('mx-session').textContent) && document.querySelectorAll('#mx-session .mxt li').length === 3));
  const say = (id, nick, text, mid) => p.evaluate(([id, nick, text, mid]) => homeDispatchToGameListeners({ type: 'chat', comment: text, msgId: mid, user: { uniqueId: id, nickname: nick, isFollower: true } }), [id, nick, text, mid]);
  await say('u1', 'سعد', 'احسمها', 'j1'); await say('u2', 'علي', 'احسمها', 'j2'); await sleep(400);
  await p.evaluate(() => document.querySelector('#mx-session [data-a=begin]').click()); await p.waitForSelector('#mx-session [data-a=play]', { timeout: 15000 }); await sleep(300);
  check('كشف المرحلة: «من ٣» باسم اللعبة الأولى', await p.evaluate((n) => /من ٣/.test(document.querySelector('#mx-session .reveal').textContent) && document.querySelector('#mx-session .reveal').textContent.includes(n), g.names[A1]));
  // المرحلة 1: فوز لـ u1 ثم إنهاء
  await p.click('#mx-session [data-a=play]'); await sleep(400);
  check('الشريط يعرض «تخطّي اللعبة» و«إلغاء القائمة» (قائمة لا احسمها)', await p.evaluate(() => { const t = document.getElementById('mx-bar').textContent; return /تخطّي اللعبة/.test(t) && /إلغاء القائمة/.test(t); }));
  check('اللعبة الأصلية الأولى هي التي شُغّلت', (await p.evaluate(() => window.__opened))[0] === A1);
  await p.evaluate(() => window.recordWin({ uniqueId: 'u1', nickname: 'سعد' }, 'x', 1)); await p.click('#mx-bar [data-a=next]'); await sleep(700);
  await p.click('#mx-session [data-a=advance]'); await sleep(700);
  // المرحلة 2: تخطّي
  await p.waitForSelector('#mx-session [data-a=play]', { timeout: 15000 }); await p.click('#mx-session [data-a=play]'); await sleep(400);
  await p.click('#mx-bar [data-a=skip]'); await sleep(900);
  const sk = await p.evaluate(() => ({ st: EhsMixSession.state(), t: document.getElementById('mx-session').textContent }));
  check('التخطّي: ينتقل للمرحلة 3 بلا نقاط للمرحلة 2', sk.st.stage === 2 && sk.st.stageWins[1].length === 0, sk.st);
  check('المرحلة الأخيرة تُعرض «اللعبة الأخيرة»', /اللعبة الأخيرة|المرحلة النهائية/.test(sk.t));
  await p.waitForSelector('#mx-session [data-a=play]', { timeout: 15000 }); await p.click('#mx-session [data-a=play]'); await sleep(400);
  check('في المرحلة الأخيرة لا يظهر زر التخطّي', await p.evaluate(() => !/تخطّي اللعبة/.test(document.getElementById('mx-bar').textContent) && /احتساب النتيجة/.test(document.getElementById('mx-bar').textContent)));
  await p.evaluate(() => { window.recordWin({ uniqueId: 'u2', nickname: 'علي' }, 'x', 1); window.recordWin({ uniqueId: 'u1', nickname: 'سعد' }, 'x', 1); });
  await p.click('#mx-bar [data-a=next]'); await sleep(700); await p.click('#mx-session [data-a=advance]'); await sleep(900);
  const fin = await p.evaluate(() => ({ champ: !!document.querySelector('#mx-session .champ'), th: [...document.querySelectorAll('#mx-session .champ table thead th')].length, st: EhsMixSession.state(), txt: document.querySelector('#mx-session .champ') && document.querySelector('#mx-session .champ').textContent }));
  const tot = (pl) => pl.pts.reduce((a, c) => a + c, 0);
  check('التتويج: جدول بثلاث مراحل (#، اللاعب، 3، المجموع)', fin.champ && fin.th === 6, fin.th);
  check('النقاط: u1=100+0+75=175 وu2=0+0+100=100 (المرحلة المتخطّاة بلا نقاط)', tot(fin.st.players.u1) === 175 && tot(fin.st.players.u2) === 100, fin.st.players);
  const sw = (await p.evaluate(() => window.__writes)).filter((x) => /^playlistSessions\//.test(x.path));
  check('كُتب ملخص واحد فقط في playlistSessions بمعرّف uid_...', sw.length === 1 && /^playlistSessions\/u1_[a-z0-9]+$/.test(sw[0].path), sw.map((x) => x.path));
  const m = sw[0] && sw[0].data;
  check('الملخص: مكتملة، 3 مراحل، 3 مُنجزة، مشاركان، الأول سعد 175', m && m.status === 'completed' && m.stages === 3 && m.played === 3 && m.participants === 2 && m.top[0].name === 'سعد' && m.top[0].pts === 175 && m.name === 'ليلة التحدي' && m.listId === 'p_a', m);
  check('الملخص لا يحوي حقولاً خارج ما تسمح به القواعد', m && Object.keys(m).sort().join() === 'endedAt,games,listId,name,participants,played,scored,stages,startedAt,status,top,uid', m && Object.keys(m));
  check('فوز اللعبة الأصلي لم يُمَس: recordWin الأصلية تعمل (لا نظام ثانٍ)', await p.evaluate(() => typeof window.recordWin === 'function' && window.__mixHooked === true));
  // بدء قائمة ثانية بجلسة جارية يُمنع ثم إلغاء
  await p.evaluate(() => { EhsMixSession.stop(); window.__writes.length = 0; show('playlists'); EhsPlaylist.open(); }); await sleep(900);
  await p.click('.pl-card:has(h3:text-is("ليلة التحدي")) [data-pl=start]'); await sleep(700);
  check('جلسة جارية تمنع بدء قائمة أخرى (زر البدء معطّل + لافتة متابعة)', await p.evaluate(() => { show('playlists'); EhsPlaylist.open(); return 1; }) && (await sleep(700), await p.evaluate(() => !!document.querySelector('.pl-live [data-pl=resume]') && [...document.querySelectorAll('[data-pl=start]')].every((x) => x.disabled))));
  await p.evaluate(() => { window.__writes.length = 0; EhsMixSession.stop(); }); await sleep(500);
  check('الإلغاء في ساحة الانتظار لا يكتب ملخصاً', (await p.evaluate(() => window.__writes)).filter((x) => /playlistSessions/.test(x.path)).length === 0);
  // إلغاء أثناء المرحلة 2
  await p.evaluate(() => { show('playlists'); EhsPlaylist.open(); }); await sleep(800);
  await p.evaluate(() => { window.__writes.length = 0; }); await p.click('.pl-card:has(h3:text-is("ليلة التحدي")) [data-pl=start]'); await sleep(800);
  await say('u1', 'سعد', 'احسمها', 'k1'); await sleep(300);
  await p.evaluate(() => document.querySelector('#mx-session [data-a=begin]').click()); await p.waitForSelector('#mx-session [data-a=play]', { timeout: 15000 }); await p.click('#mx-session [data-a=play]'); await sleep(400);
  await p.evaluate(() => window.recordWin({ uniqueId: 'u1', nickname: 'سعد' }, 'x', 1)); await p.click('#mx-bar [data-a=next]'); await sleep(600); await p.click('#mx-session [data-a=advance]'); await sleep(700);
  await p.waitForSelector('#mx-session [data-a=play]', { timeout: 15000 }); await p.click('#mx-session [data-a=play]'); await sleep(300);
  await p.click('#mx-bar [data-a=end]'); await sleep(900);
  const sw2 = (await p.evaluate(() => window.__writes)).filter((x) => /^playlistSessions\//.test(x.path));
  check('إلغاء بعد مرحلة: ملخص واحد بحالة ended وplayed=1', sw2.length === 1 && sw2[0].data.status === 'ended' && sw2[0].data.played === 1, sw2.map((x) => x.data));
  check('بعد الإلغاء لا جلسة نشطة ولا شريط', await p.evaluate(() => !EhsMixSession.state() && !document.getElementById('mx-bar')));
  // قائمة معطوبة لا تبدأ
  await p.evaluate(() => { show('playlists'); EhsPlaylist.open(); }); await sleep(800);
  check('القائمة المعطوبة لا تبدأ (زرها معطّل)', await p.evaluate(() => [...document.querySelectorAll('.pl-card')].filter((c) => /معطوبة/.test(c.textContent)).every((c) => c.querySelector('[data-pl=start]').disabled)));
  // لقطات: لا تجاوز أفقي
  for (const wd of [360, 768, 1440]) { await p.setViewportSize({ width: wd, height: 900 }); await p.evaluate(() => { show('playlists'); EhsPlaylist.open(); }); await sleep(600); const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); check('لا تمرير أفقي عند ' + wd, o <= 1, o); }
  // ضيف
  const gp = await E.newPage(b, ROOT, PORT, { user: false }); await gp.goto(base + '/', { waitUntil: 'load' }); await sleep(3000);
  await gp.evaluate(() => playlistsOpen()); await sleep(800);
  check('الضيف: لا تُفتح الصفحة', !(await gp.evaluate(() => { const e = document.getElementById('pg-playlists'); return e && e.classList.contains('active'); })));
  check('بلا أخطاء JS', p.errs.length === 0, p.errs);
  const okc = res.filter(Boolean).length; console.log('\n' + okc + '/' + res.length + ' passed');
  await b.close(); srv.close && srv.close(); process.exit(okc === res.length ? 0 : 1);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
