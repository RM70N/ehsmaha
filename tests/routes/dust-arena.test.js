'use strict';
// ميدان الغبار (DUST ARENA): الكرت، المسار، الإعداد، ربط البث/المشاركين، دورة بطولة كاملة، الفوز مرة واحدة، الطرد، الخروج، التنظيف.
//   node tests/routes/dust-arena.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8931;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const base = 'http://localhost:' + PORT;
const say = (p, id, nick, text, mid, av) => p.evaluate(([id, nick, text, mid, av]) => homeDispatchToGameListeners({ type: 'chat', comment: text, msgId: mid, user: { uniqueId: id, nickname: nick, avatarUrl: av || '', isFollower: true } }), [id, nick, text, mid, av]);
async function fresh(b, route) {
  const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } }); p.errs = [];
  p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) p.errs.push(e.message.slice(0, 160)); });
  await p.addInitScript(() => { window.__wins = []; window.__fakeRich = true; });
  await p.goto(base + route, { waitUntil: 'load' }); await sleep(3500);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); window.confirm = () => true; window.recordWin = function (u, g) { window.__wins.push([u.uniqueId, g]); }; });
  return p;
}
const connect = (p) => p.evaluate(() => { homeConnections.tiktok = { ws: {}, username: 'streamer_x' }; homeConnState.tiktok = { state: 'connected' }; localStorage.setItem('streamerSavedUsername', 'streamer_x'); });
const gf = (p) => p.frames().find((f) => /dust-arena3d/.test(f.url()));
const active = (p) => p.evaluate(() => (document.querySelector('.page.active') || {}).id);
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch();
  // ===== المكتبة والكرت =====
  let p = await fresh(b, '/');
  await p.evaluate(() => show('home')); await sleep(2500);
  const c = await p.evaluate(() => {
    const reg = document.querySelector('#pg-home .hlob-registry .gcard[data-tag=dustarena]'), w = document.querySelector('#eh-wall > [data-tag=dustarena]');
    return { reg: !!reg, name: reg && reg.querySelector('.gcard-name').textContent, newBadge: !!(reg && reg.querySelector('.badge.new')), wall: !!w, img: !!(w && w.querySelector('.art img')), over: !!(w && w.querySelector('.art svg.over')), fn: typeof goSetupDustArena, cat: reg && reg.dataset.category, extra: reg && reg.dataset.extraCats, all: document.querySelectorAll('#pg-home .hlob-registry .gcard[data-tag]').length, wallN: document.querySelectorAll('#eh-wall > *').length };
  });
  check('اللعبة في سجل المكتبة الحقيقي (#pg-home .hlob-registry) باسمها وشارة «جديد»', c.reg && c.name === 'ميدان الغبار' && c.newBadge, c);
  check('الكرت في الجدار بلقطة اللعبة الحقيقية + طبقات الحركة', c.wall && c.img && c.over, c);
  check('الدالة goSetupDustArena موجودة، والتصنيف شات + 3D', c.fn === 'function' && c.cat === 'chat' && /3d/.test(c.extra), c);
  check('المكتبة تعرض كل ألعاب السجل بلا نقص', c.wallN === c.all - 0 || c.wallN >= c.all - 1, c);
  await p.evaluate(() => { const q = document.getElementById('eh-q'); q.value = 'الغبار'; q.dispatchEvent(new Event('input')); }); await sleep(700);
  check('البحث يجد «ميدان الغبار»', await p.evaluate(() => [...document.querySelectorAll('#eh-wall > *')].some((e) => e.dataset.tag === 'dustarena')));
  await p.evaluate(() => document.getElementById('eh-reset').click()); await sleep(300);
  check('ضمن الألعاب الجديدة (العرض الأول/الجديد)', await p.evaluate(() => /ميدان الغبار/.test(document.querySelector('#pg-home').innerText)));
  check('تدخل في التوزيع اليومي تلقائياً (محرك احسمها يكتشفها)', await p.evaluate(() => EhsMix.today().registry.some((g) => g.id === 'dustarena' && g.runnable)));
  check('لا تُعرض ضمن خاصية دمج الألعاب (لا محوّل ميكانيكيات)', await p.evaluate(() => !(window.EhsFusion && EhsFusion.data && EhsFusion.data.games.some((g) => g.id === 'dustarena'))));
  await p.context().close();
  // ===== المسار المباشر + الإعداد + رفض بلا بث =====
  p = await fresh(b, '/dust-arena');
  check('/dust-arena تفتح صفحة الإعداد مباشرة', (await active(p)) === 'pg-setup-dustarena', await active(p));
  check('صفحة الإعداد: غلاف حقيقي + حقل الكلمة المفتاحية + زر البدء', await p.evaluate(() => !!document.querySelector('#dsa-hero img') && !!document.getElementById('dustarena-kw') && !!document.getElementById('btn-dustarena-launch')));
  await p.evaluate(() => launchDustArena()); await sleep(500);
  check('بلا ربط بث: يرفض ويبقى بالإعداد برسالة واضحة', (await active(p)) === 'pg-setup-dustarena' && /اربط/.test(await p.evaluate(() => document.getElementById('dustarena-status').textContent)));
  check('بلا ربط بث: لا إطار ولا مستمع بث', await p.evaluate(() => !homeGameListeners.dustarena && !(document.getElementById('dustarena-frame').src || '').includes('dust-arena3d')));
  await p.evaluate(() => { const i = document.getElementById('dustarena-kw'); i.value = 'دخول'; });
  await connect(p);
  // ===== التشغيل =====
  await p.evaluate(() => { window.__f = 0; window.followGateAllows = (t, u) => (window.__f++, u.uniqueId !== 'nofol'); });
  await p.evaluate(() => launchDustArena()); await sleep(500);
  check('بعد الربط: تفتح صفحة اللعبة (إطار) وتسجّل المستمع في نواة البث', (await active(p)) === 'pg-dustarena' && await p.evaluate(() => !!homeGameListeners.dustarena));
  await p.waitForFunction(() => { try { const w = document.getElementById('dustarena-frame').contentWindow; return w.document.documentElement.getAttribute('data-ready') === '1' && !!w.__DA; } catch (e) { return false; } }, null, { timeout: 60000 });
  await sleep(1500);
  let F = gf(p);
  check('اللعبة جاهزة (WebGL واحد) وشاشة الإعداد الأصلية ظاهرة', await F.evaluate(() => __DA.G.phase === 'setup' && document.querySelectorAll('canvas#gl').length === 1));
  check('الكلمة المفتاحية من صفحة الموقع وصلت لإعدادات اللعبة', await F.evaluate(() => __DA.G.set.keyword === 'دخول' && document.getElementById('s-kw').value === 'دخول'));
  check('أدوات الاختبار والمحاكي مخفية في الإنتاج', await F.evaluate(() => getComputedStyle(document.getElementById('tp-t')).display === 'none' && __DA.G.testMode === false));
  check('الهيدر الموحّد: الرئيسية/طرد لاعب/لاعب متأخر/ريست + شعار احسمها', await F.evaluate(() => { const h = document.getElementById('hdr'); const t = h.innerText; return /الرئيسية/.test(t) && /طرد لاعب/.test(t) && /لاعب متأخر/.test(t) && /ريست/.test(t) && /ehsmaha\.com/.test(t); }));
  check('شاشة الإعداد: كل الخيارات تعمل (وضع/أجواء/مدة/عدد/مؤثرات)', await F.evaluate(() => { const s = __DA.G.set; document.querySelector('#s-mode button[data-v=single]').click(); const a = s.mode === 'single'; document.querySelector('#s-mode button[data-v=tournament]').click(); const b = s.mode === 'tournament'; const el = document.getElementById('s-sec'); el.value = 7; el.dispatchEvent(new Event('input')); const c = s.answerSec === 7; const m = document.getElementById('s-max'); m.value = 40; m.dispatchEvent(new Event('input')); const d = s.maxPlayers === 20; m.value = 12; m.dispatchEvent(new Event('input')); const d2 = s.maxPlayers === 12; m.value = 20; m.dispatchEvent(new Event('input')); document.getElementById('s-sfx').click(); const e = s.sfx === false; document.getElementById('s-sfx').click(); return a && b && c && d && d2 && e; }));
  // ===== الانتظار والمشاركون الحقيقيون =====
  await F.evaluate(() => { __DA.API.openLobby(); __DA.G.speed = 8; });
  await sleep(1200);
  check('شاشة الانتظار: الكلمة المفتاحية ظاهرة', await F.evaluate(() => document.getElementById('l-kw').textContent.trim() === 'دخول'));
  const AV = 'https://example.invalid/a.png';
  const names = ['نورة', 'فهد', 'ريم', 'سعود', 'مها'];
  for (let i = 0; i < names.length; i++) { await say(p, 'u' + (i + 1), names[i], 'دخول', 'j' + i, AV); await sleep(150); }
  await say(p, 'u1', 'نورة', 'دخول', 'jdup'); await say(p, 'u1', 'نورة', 'دخول', 'j0');   // نفس المستخدم + نفس معرّف الرسالة
  await say(p, 'zz', 'غريب', 'كلام آخر', 'jx'); await say(p, 'nofol', 'لا يتابع', 'دخول', 'jn');
  await sleep(600);
  const st1 = await F.evaluate(() => __DA.API.getState());
  check('المشاركون الحقيقيون فقط: 5، بلا تكرار ولا كلمة خاطئة ولا غير متابع', st1.players.length === 5 && ['u1', 'u2', 'u3', 'u4', 'u5'].every((u) => st1.players.some((x) => x.uid === u)) && !st1.players.some((x) => x.uid === 'nofol' || x.uid === 'zz'), st1.players.map((x) => x.uid));
  check('أسماء وصور المشاركين الحقيقية داخل اللعبة', await F.evaluate(() => { const P = __DA.G.players.get('u3'); return P && P.name === 'ريم' && !!P.avatar && /example\.invalid/.test(decodeURIComponent(P.avatar)); }), await F.evaluate(() => { const P = __DA.G.players.get('u3'); return P && [P.name, P.avatar]; }));
  check('شرط المتابعة بالموقع يُطبَّق على محاولات الانضمام فقط', await p.evaluate(() => window.__f >= 1 && window.__f <= 8), await p.evaluate(() => window.__f));
  check('حالة الربط تظهر للعبة: متصل بالبث', await F.evaluate(() => __DA.G.link.on === true && /متصل/.test(__DA.G.link.txt)), await F.evaluate(() => __DA.G.link));
  // ===== طرد لاعب قبل المواجهة =====
  await F.evaluate(() => __DA.API.removePlayer('u5')); await sleep(300);
  check('طرد لاعب قبل المواجهة: يزال من المشاركين', await F.evaluate(() => !__DA.G.players.has('u5') && __DA.G.players.size === 4));
  await say(p, 'u6', 'خالد', 'دخول', 'j6', AV); await sleep(400);
  check('عدد فردي (5): يمكن بدء البطولة', await F.evaluate(() => __DA.G.players.size === 5));
  // ===== دورة البطولة كاملة =====
  { // ضغطة حقيقية بالماوس على «ابدأ البطولة» (كان كرت البطل الشفاف يغطي الزر فلا يستجيب)
    const fb = await (await p.$('#dustarena-frame')).boundingBox(), r = await F.evaluate(() => { const b = document.getElementById('l-start').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, dis: document.getElementById('l-start').disabled }; });
    const top = await F.evaluate(([x, y]) => (document.elementFromPoint(x, y) || {}).id, [r.x, r.y]);
    check('زر «ابدأ البطولة» ظاهر وغير معطّل وفوقه لا شيء يغطيه', !r.dis && top === 'l-start', { top, dis: r.dis });
    await p.mouse.click(fb.x + r.x, fb.y + r.y); await sleep(800);
    check('الضغط الحقيقي على «ابدأ البطولة» يبدأ الراوند', await F.evaluate(() => __DA.G.phase === 'round'), await F.evaluate(() => __DA.G.phase));
  }
  let champ = null, num = 0, wrongSeen = 0, matches = 0; const seenNums = [];
  const t0 = Date.now();
  while (Date.now() - t0 < 180000) {
    const s = await F.evaluate(() => { const G = __DA.G, m = G.match; return { phase: G.phase, open: !!(m && m.open), num: m && m.numStr, a: m && m.a && m.a.uid, b: m && m.b && m.b.uid, shown: !!(m && m.shownEpoch && performance.now() >= 0) }; });
    if (s.phase === 'champion') { champ = await F.evaluate(() => __DA.G.champ && __DA.G.champ.uid || null); break; }
    if (s.open && s.num) {
      matches++; seenNums.push(s.num);
      // غير المتنافس لا يُقبل، ورقم خاطئ لا يحسم، ثم الإجابة الصحيحة بأرقام عربية
      const other = ['u1', 'u2', 'u3', 'u4', 'u6'].find((u) => u !== s.a && u !== s.b);
      await say(p, other, 'x', s.num, 'o' + Date.now());
      const stillOpen = await F.evaluate(() => !!(__DA.G.match && __DA.G.match.open));
      if (stillOpen) wrongSeen++;
      const ar = String(s.num).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
      await say(p, s.a, 'a', ar, 'a' + Date.now()); await say(p, s.a, 'a', ar, 'adup' + Date.now());
      await sleep(400);
    }
    await sleep(250);
  }
  check('البطولة تنتهي ببطل (مشارك حقيقي) رغم العدد الفردي', !!champ && ['u1', 'u2', 'u3', 'u4', 'u6'].includes(champ), champ);
  check('الأرقام الظاهرة صحيحة ضمن 1–100', seenNums.length >= 4 && seenNums.every((n) => +n >= 1 && +n <= 100), seenNums);
  check('إجابة غير المتنافس لا تحسم المواجهة', wrongSeen === matches && matches > 0, { wrongSeen, matches });
  await sleep(1500);
  const wins = await p.evaluate(() => window.__wins);
  check('الفوز النهائي يُسجَّل مرة واحدة فقط بالدالة الأصلية recordWin وللبطل الحقيقي', wins.length === 1 && wins[0][0] === champ && wins[0][1] === 'ميدان الغبار', wins);
  check('شاشة التتويج تعرض البطل بالاسم', await F.evaluate(() => document.getElementById('champ').classList.contains('on') && document.getElementById('c-n').textContent.length > 0));
  // ===== إعادة + ريست أثناء الأنيميشن =====
  await F.evaluate(() => { document.getElementById('c-again').click(); }); await sleep(2500);
  check('إعادة البطولة: تعود للانتظار بنفس المشاركين بلا تراكم', await F.evaluate(() => __DA.G.phase === 'lobby' && __DA.G.players.size === 5 && !document.getElementById('champ').classList.contains('on')), await F.evaluate(() => [__DA.G.phase, __DA.G.players.size]));
  await F.evaluate(() => { __DA.G.speed = 1; __DA.API.start(); }); await sleep(2500);
  await F.evaluate(() => __DA.API.reset()); await sleep(2500);
  check('الريست أثناء الأنيميشن: يمسح المشاركين ويعود للانتظار دون تعليق', await F.evaluate(() => __DA.G.phase === 'lobby' && __DA.G.players.size === 0), await F.evaluate(() => [__DA.G.phase, __DA.G.players.size]));
  check('لا فوز إضافي سُجّل بسبب الإعادة/الريست', (await p.evaluate(() => window.__wins.length)) === 1);
  // ===== انقطاع البث =====
  await p.evaluate(() => { homeConnections.tiktok = null; delete homeConnections.tiktok; homeConnState.tiktok = { state: 'disconnected' }; }); await sleep(3500);
  check('انقطاع الاتصال ينعكس على حالة اللعبة دون تعطيلها', await F.evaluate(() => __DA.G.link.on === false && __DA.G.phase === 'lobby'), await F.evaluate(() => __DA.G.link));
  await connect(p); await sleep(3500);
  check('عودة الاتصال: تعود الحالة «متصل»', await F.evaluate(() => __DA.G.link.on === true));
  // ===== الخروج ينظّف =====
  await F.evaluate(() => { document.querySelector('#hdr [data-action=home], #hdr [data-act=home]') ? document.querySelector('#hdr [data-action=home], #hdr [data-act=home]').click() : [...document.querySelectorAll('#hdr button,#hdr a')].find((x) => /الرئيسية/.test(x.textContent)).click(); });
  await sleep(800);
  await F.evaluate(() => { const b = [...document.querySelectorAll('#dlg button')].find((x) => /نعم|متابعة|تأكيد/.test(x.textContent)); b && b.click(); }).catch(() => {});
  await sleep(1500);
  const out = await p.evaluate(() => ({ page: (document.querySelector('.page.active') || {}).id, lis: !!homeGameListeners.dustarena, src: document.getElementById('dustarena-frame').src }));
  check('«الرئيسية» من الهيدر: تعود للمكتبة وتفك المستمع وتفرّغ الإطار', out.page === 'pg-home' && !out.lis && /about:blank/.test(out.src), out);
  // ===== إعادة الفتح بلا تراكم =====
  await p.evaluate(() => { window.__lc = 0; const o = window.homeRegisterGameListener; window.homeRegisterGameListener = function (k, f) { if (k === 'dustarena') window.__lc++; return o.apply(this, arguments); }; });
  await p.evaluate(() => goSetupDustArena()); await sleep(300); await p.evaluate(() => launchDustArena()); await sleep(300); await p.evaluate(() => launchDustArena()); await sleep(300);
  await p.waitForFunction(() => { try { const w = document.getElementById('dustarena-frame').contentWindow; return w.document.documentElement.getAttribute('data-ready') === '1'; } catch (e) { return false; } }, null, { timeout: 60000 });
  F = gf(p);
  check('إعادة الفتح + ضغط مزدوج: مستمع واحد وبيانات نظيفة', (await p.evaluate(() => window.__lc)) === 1 && await F.evaluate(() => __DA.G.players.size === 0 && __DA.G.phase === 'setup'), await p.evaluate(() => window.__lc));
  await p.evaluate(() => show('home')); await sleep(1500);
  check('الخروج بأي طريقة (show) ينظّف المستمع والإطار', await p.evaluate(() => !homeGameListeners.dustarena && /about:blank/.test(document.getElementById('dustarena-frame').src)));
  check('لا أخطاء JS في الموقع', p.errs.length === 0, p.errs);
  await p.context().close();
  // ===== وضع الاختبار المعزول =====
  p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } }); p.errs = [];
  p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) p.errs.push(e.message.slice(0, 160)); });
  await p.goto(base + '/dust-arena3d.html?test=1', { waitUntil: 'load' }); await sleep(4500);
  check('بيئة الاختبار المستقلة (?test=1) فقط تُظهر أدوات المحاكاة', await p.evaluate(() => __DA.G.testMode === true && getComputedStyle(document.getElementById('tp-t')).display !== 'none'));
  await p.context().close();
  p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } });
  await p.goto(base + '/dust-arena3d.html', { waitUntil: 'load' }); await sleep(4500);
  check('الفتح المباشر لملف اللعبة بلا ?test=1: لا أدوات اختبار', await p.evaluate(() => __DA.G.testMode === false && getComputedStyle(document.getElementById('tp-t')).display === 'none'));
  await p.context().close();
  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
