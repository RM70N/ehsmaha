'use strict';
// احسمها اليومية على الموقع الحقيقي: الكرت داخل مكتبة الستريمر، التوزيع من السجل الحي، الثبات، الجلسة الكاملة بالنقاط، منع الفوز المكرر.
//   node tests/routes/daily-mix.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8826;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function open(b, base, route) {
  const p = await E.newPage(b, ROOT, PORT, {}); p.errs = []; p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) p.errs.push(e.message); });
  await p.goto(base + (route || '/'), { waitUntil: 'load' }); await sleep(4500);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); window.confirm = () => true; }); return p;
}
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  let p = await open(b, base); await p.evaluate(() => show('home')); await sleep(1500);
  const c = await p.evaluate(() => {
    const t = EhsMix.today(), reg = [...document.querySelectorAll('#pg-home .hlob-registry .gcard[data-tag]')].map((x) => x.dataset.tag);
    return { games: t.games, uniq: new Set(t.games).size, hasSelf: t.games.includes('dailymix') || t.engine.cycle(0).order.includes('dailymix'), reg: reg.length, cycleTotal: t.status.total, newlyDiscovered: t.registry.filter((g) => (EHS_MIX_CONFIG.frozen[0] || []).indexOf(g.id) < 0 && g.runnable).length, inWall: !!document.querySelector('#eh-wall [data-tag=dailymix]'), cats: [...document.querySelectorAll('#home-lib-filters button')].map((x) => x.textContent.trim().replace(/\s+/g, ' ')), cover: document.querySelectorAll('#eh-wall [data-tag=dailymix] .mxc .q').length, coverIds: [...document.querySelectorAll('#eh-wall [data-tag=dailymix] .mxc .q b')].map((x) => x.textContent.trim()), gameNames: t.games.map((g) => t.meta(g).name), synced: t.synced, regIds: reg };
  });
  check('الكرت داخل مكتبة الستريمر وبنفس نظام السجل', c.inWall && c.reg >= 45 && c.regIds.includes('dailymix'), c);
  check('تصنيف «تجربة متعددة الألعاب» موجود بدون تغيير التصنيفات الأخرى', c.cats.some((x) => /تجربة متعددة الألعاب/.test(x)) && ['شات جماعي', 'فرق', 'حظ وإقصاء', 'تخمين', 'ثلاثية الأبعاد'].every((n) => c.cats.some((x) => x.includes(n))), c.cats);
  check('تشكيلة اليوم: 4 ألعاب مختلفة', c.games.length === 4 && c.uniq === 4, c.games);
  check('احسمها لا تدخل محرك التوزيع (لا في اليوم ولا في الدورة)', !c.hasSelf && c.cycleTotal === c.reg - 2 - c.newlyDiscovered && !c.regIds.slice().sort().includes('zzz'), c);   // السجل = 44 لعبة + احسمها + دمج الألعاب (الاثنتان خارج التوزيع)
  check('غلاف الكرت = الألعاب الأربع الفعلية لليوم', JSON.stringify([...c.coverIds].sort()) === JSON.stringify([...c.gameNames].sort()), c.coverIds);
  check('الوقت من ترويسة الخادم (متزامن)', c.synced === true);
  // البحث والمفضلة والتصنيف
  await p.evaluate(() => { const q = document.getElementById('eh-q'); q.value = 'احسمها'; q.dispatchEvent(new Event('input')); }); await sleep(700);
  check('البحث يجد الكرت', await p.evaluate(() => !![...document.querySelectorAll('#eh-wall > *')].find((e) => e.dataset.tag === 'dailymix')));
  await p.evaluate(() => { document.getElementById('eh-reset').click(); }); await sleep(300);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#home-lib-filters button')].find((x) => /متعددة/.test(x.textContent)); b.click(); }); await sleep(800);
  check('فلتر «تجربة متعددة الألعاب» يعرض كرتي احسمها ودمج الألعاب فقط', await p.evaluate(() => { const t = [...document.querySelectorAll('#eh-wall > *')].map((e) => e.dataset.tag); return t.length === 2 && t.includes('dailymix') && t.includes('gamefusion'); }));
  // الثبات: جهاز/سياق جديد = نفس التشكيلة
  const p2 = await open(b, base); const g2 = await p2.evaluate(() => EhsMix.today().games.join(','));
  check('سياق/جهاز آخر يعرض نفس التشكيلة', g2 === c.games.join(','), [g2, c.games.join(',')]); await p2.context().close();
  // منتصف الليل بتوقيت الرياض
  const mid = await p.evaluate(() => { const real = Date.now; const out = {}; EhsMix.today(); const at = (ms) => { Date.now = () => ms; return EhsMix.today().date; }; out.before = at(Date.UTC(2026, 11, 20, 20, 59, 59)); out.after = at(Date.UTC(2026, 11, 20, 21, 0, 1)); out.gA = (Date.now = () => Date.UTC(2026, 11, 20, 20, 59, 59), EhsMix.today().games.join()); out.gB = (Date.now = () => Date.UTC(2026, 11, 20, 21, 0, 1), EhsMix.today().games.join()); Date.now = real; return out; });
  check('منتصف الليل بتوقيت الرياض يبدّل اليوم والتشكيلة', mid.before !== mid.after && mid.gA !== mid.gB, mid);
  // اللعبة المعطّلة تُؤجَّل
  const def = await p.evaluate(() => { const t = EhsMix.today(), v = t.games[1], card = document.querySelector('#pg-home .hlob-registry .gcard[data-tag=' + v + ']'); card.classList.add('disabled'); const t2 = EhsMix.today(); const r = { removed: !t2.games.includes(v), n: new Set(t2.games).size, deferred: t2.deferred.includes(v) }; card.classList.remove('disabled'); return r; });
  check('تعطيل لعبة: تُستبدل وتُسجَّل مؤجَّلة', def.removed && def.n === 4 && def.deferred, def);
  // الصفحة المستقلة /daily-mix تفتح مباشرة
  const pg = await open(b, base, '/daily-mix'); await sleep(1500);
  const info = await pg.evaluate(() => ({ active: (document.querySelector('.page.active') || {}).id, stages: document.querySelectorAll('#mx-road .st').length, covers: document.querySelectorAll('#mx-road .mxa svg, #mx-road .mxa img').length, left: document.getElementById('mx-facts').textContent, next: document.getElementById('mx-next').textContent }));
  check('/daily-mix تفتح الصفحة بأربع مراحل وأغلفة حقيقية وبيانات توزيع', info.active === 'pg-dailymix' && info.stages === 4 && info.covers >= 4 && /\d|[٠-٩]/.test(info.left) && /\d\d:\d\d:\d\d/.test(info.next), info);
  const gate = await pg.evaluate(() => !document.getElementById('mx-gate').hidden);
  await pg.evaluate(() => (() => { const b = document.querySelector('#mx-gate button'); b && b.click(); })());
  await pg.reload({ waitUntil: 'load' }); await sleep(3500);
  check('الافتتاحية مرة واحدة لكل يوم: لا تُعاد بعد التحديث', gate && (await pg.evaluate(() => document.getElementById('mx-gate').hidden)));
  // الجلسة الكاملة
  await pg.evaluate(() => { homeConnections.tiktok = { ws: {}, username: 'streamer_x' }; homeConnState.tiktok = { state: 'connected' }; window.__opened = []; window.__orig = {}; EhsMix.today().games.forEach((id) => { const fn = EhsMix.today().meta(id).fn; window.__orig[fn] = window[fn]; window[fn] = () => window.__opened.push(id); }); window.__wins = []; const rw = window.recordWin; window.__rw = rw; window.recordWin = function (u, g, n) { window.__wins.push(u.uniqueId); }; });
  await pg.evaluate(() => { show('dailymix'); }); await sleep(800);
  await pg.evaluate(() => document.getElementById('mx-go').click()); await sleep(800);
  const games = await pg.evaluate(() => EhsMix.today().games);
  check('بدء احسمها: ساحة انتظار بكلمة الانضمام وأسماء الألعاب الأربع', await pg.evaluate(() => { const t = document.getElementById('mx-session').textContent; return !!document.querySelector('#mx-session [data-lobby]') && t.includes('احسمها') && EhsMix.today().games.every((g) => t.includes(EhsMix.today().meta(g).name)); }));
  const say = (id, nick, text, mid) => pg.evaluate(([id, nick, text, mid]) => homeDispatchToGameListeners({ type: 'chat', comment: text, msgId: mid, user: { uniqueId: id, nickname: nick, isFollower: true } }), [id, nick, text, mid]);
  for (const i of [1, 2, 3, 4, 5]) await say('u' + i, 'لاعب' + i, 'احسمها', 'j' + i);
  await say('u1', 'لاعب1', 'احسمها', 'jdup'); await say('zz', 'غريب', 'كلام آخر', 'jx'); await sleep(400);
  check('الانضمام بالكلمة: 5 مشاركين فقط، لا تكرار ولا كلمة خاطئة', await pg.evaluate(() => Object.keys(EhsMixSession.state ? JSON.parse(sessionStorage.getItem('ehsMixSession')).participants : {}).length) === 5);
  await pg.evaluate(() => { document.querySelector('#mx-session [data-a=kick]').click(); document.querySelector('#mxl-kick [data-id=u5]').click(); }); await sleep(300);
  await say('u5', 'لاعب5', 'احسمها', 'j5b'); await sleep(300);
  check('الطرد: المطرود لا يعود بالانضمام ثانية', await pg.evaluate(() => { const p = JSON.parse(sessionStorage.getItem('ehsMixSession')).participants; return Object.keys(p).length === 4 && !p.u5; }));
  await pg.evaluate(() => { const f0 = EhsMix.today().meta(EhsMix.today().games[0]).fn; window[f0] = () => { window.__opened.push(EhsMix.today().games[0]); show('setup-cr'); }; });
  await pg.evaluate(() => document.querySelector('#mx-session [data-a=begin]').click()); await pg.waitForSelector('#mx-session .reveal', { timeout: 15000 }).catch(() => {}); await sleep(300);
  check('بدء المنافسة: شاشة كشف المرحلة الأولى باسم لعبتها', await pg.evaluate((g) => !document.getElementById('mx-session').hidden && document.getElementById('mx-session').textContent.includes(EhsMix.today().meta(g).name), games[0]));
  const users = ['u1', 'u2', 'u3', 'u4'].map((id, i) => ({ uniqueId: id, nickname: 'لاعب' + (i + 1), avatar: '' }));
  const wins = [[0, 1, 2], [1, 0, 3], [2, 3], [0, 3, 1]];
  for (let s = 0; s < 4; s++) {
    await pg.waitForSelector('#mx-session [data-a=play]', { timeout: 15000 }).catch(() => {}); await pg.evaluate(() => document.querySelector('#mx-session [data-a=play]').click()); await sleep(400);
    const opened = await pg.evaluate(() => window.__opened.slice());
    check('المرحلة ' + (s + 1) + ': تُشغَّل دالة اللعبة الأصلية الصحيحة', opened[opened.length - 1] === games[s] && opened.length === s + 1, opened);
    if (s === 0) {
      await pg.evaluate(() => { window.__cap = []; show('cr'); homeRegisterGameListener('cr', (e) => window.__cap.push(e)); }); await sleep(3800);
      const cap = await pg.evaluate(() => window.__cap.map((e) => [e.user.uniqueId, e.comment]));
      const ids = [...new Set(cap.map((x) => x[0]))].sort();
      check('نقل المشاركين: يُعاد تسجيل الأربعة تلقائياً في لعبة المرحلة بنفس الكلمة', JSON.stringify(ids) === JSON.stringify(['u1', 'u2', 'u3', 'u4']) && cap.every((x) => x[1] === 'احسمها'), cap);
      await pg.evaluate(() => homeUnregisterGameListener('cr'));
    }
    await pg.evaluate((w) => { /* فوز غير مرتبط خارج المرحلة لا يُحتسب بعد الآن */ w.forEach((i) => window.recordWin({ uniqueId: 'u' + (i + 1), nickname: 'لاعب' + (i + 1) }, 'x', 1)); window.recordWin({ uniqueId: 'u' + (w[0] + 1), nickname: 'لاعب' + (w[0] + 1) }, 'x', 1); }, wins[s]);
    await pg.evaluate(() => document.querySelector('#mx-bar [data-a=next]').click()); await sleep(600);
    const r = await pg.evaluate(() => ({ res: !!document.querySelector('#mx-session .res'), rows: [...document.querySelectorAll('#mx-session .res .rank li')].length }));
    check('المرحلة ' + (s + 1) + ': شاشة النتائج والترتيب', r.res && r.rows >= wins[s].length, r);
    await pg.evaluate(() => document.querySelector('#mx-session [data-a=advance]').click()); await sleep(500);
  }
  const fin = await pg.evaluate(() => ({ champ: !!document.querySelector('#mx-session .champ'), top: document.querySelector('#mx-session .champ h2').textContent, pods: document.querySelectorAll('#mx-session .podium .pod').length, st: EhsMixSession.state(), table: [...document.querySelectorAll('#mx-session .champ table tbody tr')].map((r) => [r.children[1].textContent, r.children[6].textContent]) }));
  // نقاط متوقعة: u1: 100+75+0+100=275 ، u2: 75+100+0+50... (حسب جدول wins)
  const teamFlags = await pg.evaluate(() => EhsMix.today().games.map((g) => !!EhsMix.today().meta(g).team));
  const expect = {}; wins.forEach((w, st) => w.forEach((i, rank) => { const id = 'u' + (i + 1); expect[id] = (expect[id] || 0) + (teamFlags[st] ? 100 : [100, 75, 50][rank]); }));
  const toNum = (s) => Number(String(s).replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632));
  const got = Object.fromEntries(Object.entries(fin.st.players).map(([k, v]) => [k, v.pts.reduce((a, c) => a + c, 0)]));
  check('التتويج: منصة وبطل ونتائج نهائية', fin.champ && fin.pods === 3, fin);
  check('النقاط 100/75/50 تتراكم عبر المراحل، والإقصاء لا يمنع المشاركة التالية', JSON.stringify(got) === JSON.stringify(expect), { got, expect });
  check('لا نقاط مضاعفة لنفس اللاعب في نفس المرحلة (تكرار recordWin)', got.u1 === expect.u1, got);
  const win = await pg.evaluate(() => window.__wins.length);
  check('الفوز الدائم الأصلي مُرّر لكل استدعاء كما هو (لا مضاعفة من الخاصية)', win === 3 + 1 + 3 + 1 + 2 + 1 + 3 + 1, win);
  // استعادة الجلسة بعد تحديث الصفحة
  await pg.reload({ waitUntil: 'load' }); await sleep(4500); await pg.evaluate(() => show('dailymix')); await sleep(800);
  check('استعادة الجلسة بعد التحديث: الترتيب النهائي باقٍ', await pg.evaluate(() => !!document.querySelector('#mx-session .champ') || !!document.querySelector('#mx-session .scr')));
  // لوحة المالك: إدارة احسمها
  { const o = await E.newPage(b, ROOT, PORT, { db: { 'adminAccess/u1': { status: 'active', permissions: { admin_dashboard_view: true } } } });
    await o.addInitScript(() => { window.__fakeUser && (window.__fakeUser.email = 'malshaifan1@gmail.com'); });
    await o.goto(base + '/', { waitUntil: 'load' }); await sleep(4500); await o.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); show('home'); }); await sleep(800);
    const t = await o.evaluate(() => { ownerSwitchTab('dailymix'); const b = document.getElementById('owner-mix-body').innerText; return { b, tab: !!document.getElementById('owner-tab-dailymix') }; });
    check('لوحة المالك: «إدارة احسمها» تعرض اليوم والغد والدورة والمتبقي والجديد والسجل والصحة', t.tab && ['تشكيلة اليوم', 'تشكيلة الغد', 'الدورة الحالية', 'الألعاب المتبقية', 'ألعاب جديدة مكتشفة', 'ألعاب مؤجلة', 'الجلسات النشطة', 'سجل التشكيلات', 'صحة النظام'].every((x) => t.b.includes(x)), t.b.slice(0, 200));
    await o.context().close(); }
  // ألعاب الفرق: كل أعضاء الفريق الفائز بنفس نقاط المركز الأول
  { const tp = await open(b, base); await tp.evaluate(() => { homeConnections.tiktok = { ws: {}, username: 's' }; });
    const r = await tp.evaluate(() => { const t = EhsMix.today(); EhsMixSession.start({ games: ['tug', 'cr', 'ev', 'main'], day: t.day, date: t.date });
      const isTeam = t.meta('tug').team, notTeam = t.meta('cr').team;
      ['a', 'b', 'c'].forEach((i) => homeDispatchToGameListeners({ type: 'chat', comment: 'احسمها', msgId: 'x' + i, user: { uniqueId: i, nickname: i, isFollower: true } }));
      return new Promise((res) => setTimeout(() => { document.querySelector('#mx-session [data-a=begin]').click(); window.tug = window.goSetupTug = () => {}; const fn = t.meta('tug').fn; window[fn] = () => {}; let n = 0; const w = setInterval(() => { const pl = document.querySelector('#mx-session [data-a=play]'); if (!pl && ++n < 200) return; clearInterval(w); pl.click();
        ['a', 'b', 'c'].forEach((i) => EhsMixSession._onWin({ uniqueId: i, nickname: i }, 'tug')); const st = EhsMixSession.state(); res({ isTeam, notTeam, pts: Object.values(st.players).map((p) => p.pts[0]) }); }, 100); }, 500)); });
    check('ألعاب الفرق: كل الفائزين من الفريق ينالون 100 (وغير الفرق 100/75/50)', r.isTeam && !r.notTeam && r.pts.length === 3 && r.pts.every((x) => x === 100), r);
    await tp.context().close(); }
  check('لا أخطاء JS', p.errs.length === 0 && pg.errs.length === 0, p.errs.concat(pg.errs));
  for (const w of [360, 768, 1440]) { await pg.setViewportSize({ width: w, height: 900 }); await pg.evaluate(() => { EhsMixSession.stop(); show('dailymix'); }); await sleep(500); const o = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); check('لا تمرير أفقي لصفحة احسمها عند ' + w, o <= 0, o); }
  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
