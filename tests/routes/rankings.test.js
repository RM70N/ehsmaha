'use strict';
// مركز التصنيفات في متصفح حقيقي (Firebase وهمي معزول). البيانات هنا اصطناعية للاختبار فقط.
//   node tests/routes/rankings.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8845;
const Core = require(path.join(ROOT, 'leaderboard/rankings-core.js'));
const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NOW = Date.now(), P = { w: Core.periodId('w', NOW), m: Core.periodId('m', NOW) }; P.wp = Core.prevPeriodId(P.w); P.mp = Core.prevPeriodId(P.m);
const DB = {
  s1: { a: { nickname: 'أحمد', wins: 50, games: { cr: 30, ev: 20 }, sid: 'tiktok#1' }, b: { nickname: 'بدر', wins: 30, games: { cr: 30 } }, c: { nickname: 'جود', wins: 20, games: { ev: 20 } }, tester: { nickname: 'تجريبي', wins: 12, games: { cr: 12 } } },
  s2: { a: { nickname: 'أحمد', wins: 10, games: { ev: 10 }, sid: 'tiktok#1' }, d: { nickname: 'دانة', wins: 8, games: { ev: 8 } } }
};
const BIG = { big: {} }; for (let i = 0; i < 120; i++) BIG.big['p' + i] = { nickname: 'لاعب ' + String(1000 + i), wins: 500 - i };
const meta = (pid, ms) => ({ pid, kind: pid[0], streamer: '@meta', wins: {}, n: 0, takenAt: { __ms: ms } });
const bl = (pid, st, wins) => ({ pid, kind: pid[0], streamer: st, wins, n: Object.keys(wins).length, takenAt: { __ms: NOW - 86400000 } });
function install(o) {
  const f = window.__fb; window.__writes = []; window.__fx = o.fx;
  const conv = (x) => { Object.keys(x).forEach((k) => { const v = x[k]; if (v && typeof v === 'object') { if (v.__ms !== undefined) x[k] = { toMillis: () => v.__ms }; else conv(v); } }); }; conv(window.__fx);
  localStorage.setItem('streamer_games_scores', JSON.stringify(o.db));
  f.collection = (db, name) => ({ __col: name }); f.doc = (db, ...p) => ({ __path: p.join('/') });
  f.where = (a, op, v) => ({ a, op, v }); f.orderBy = (a) => ({ ob: a }); f.limit = (n) => ({ lim: n }); f.query = (c, ...cs) => Object.assign({}, c, { cs });
  f.getDocs = async (q) => {
    const col = q.__col, items = [];
    if (col === 'leaderboards') Object.keys(window.__lbDb).forEach((id) => items.push({ id, data: () => window.__lbDb[id] }));
    else Object.keys(window.__fx).filter((k) => k.startsWith(col + '/')).forEach((k) => { const d = window.__fx[k]; const w = (q.cs || []).find((c) => c.a); if (col === 'leaderboardBaselines' && w && d.pid !== w.v) return; items.push({ id: k.split('/')[1], data: () => d }); });
    if (col === 'playerStats') items.sort((a, b) => b.data().wins - a.data().wins);
    return { forEach: (cb) => items.forEach(cb), size: items.length };
  };
  f.getDoc = async (r) => { const v = window.__fx[r.__path]; return { exists: () => v !== undefined, data: () => v }; };
  f.setDoc = async (r, v) => { window.__writes.push({ path: r.__path, data: v }); window.__fx[r.__path] = Object.assign({}, v, v.takenAt ? { takenAt: { toMillis: () => Date.now() } } : {}); };
  f.serverTimestamp = () => ({ __ts: true }); f.auth = f.auth || {}; f.auth.currentUser = { uid: 'u1' };
  window.__lbDb = JSON.parse(JSON.stringify(o.db));
}
const rows = (p) => p.evaluate(() => [...[...document.querySelectorAll('#lb-podium .gate[data-key]')].sort((x, y) => +x.dataset.n - +y.dataset.n), ...document.querySelectorAll('#lb-list .row')].map((e) => e.dataset.key));
const open = async (p, db, fx) => { await p.evaluate(install, { db, fx }); await p.evaluate(() => leaderboardOpen()); await sleep(1800); };
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const p = await E.newPage(b, ROOT, PORT, {}); const reqs = []; p.on('request', (r) => reqs.push(r.url()));
  await p.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  check('الطبقة لا تُحمَّل في أول تحميل (كسولة)', !reqs.some((u) => /rankings(-core)?\.js/.test(u)));
  const fx = { ['leaderboardBaselines/' + P.w + '__@meta']: meta(P.w, NOW - 86400000), ['leaderboardBaselines/' + P.w + '__s1']: bl(P.w, 's1', { a: 40, b: 30 }), ['leaderboardBaselines/' + P.w + '__s2']: bl(P.w, 's2', { a: 10 }),
    ['leaderboardBaselines/' + P.m + '__@meta']: meta(P.m, NOW - 5 * 86400000), ['leaderboardBaselines/' + P.m + '__s1']: bl(P.m, 's1', { a: 10, b: 5, c: 20 }),
    ['leaderboardBaselines/' + P.wp + '__@meta']: meta(P.wp, NOW - 8 * 86400000), ['leaderboardBaselines/' + P.wp + '__s1']: bl(P.wp, 's1', { a: 30, b: 20 }),
    'users/u1': { username: 'tester', usernameLower: 'tester' }, 'config/rankings': { hidden: [], minRounds: 20 } };
  await open(p, DB, fx);
  check('تُحمَّل عند فتح لوحة الفائزين', await p.evaluate(() => !!window.EhsRank) && reqs.some((u) => /rankings\.js/.test(u)));
  let r = await rows(p);
  check('الكل: الترتيب بالنقاط المجمّعة (أحمد 60، بدر 30، جود 20، تجريبي 12، دانة 8)', r.join() === 'a,b,c,tester,d', r);
  check('عمود الرتبة بالأرقام 4 و5 للصفين', (await p.evaluate(() => [...document.querySelectorAll('#lb-list .row .rk')].map((e) => e.textContent.trim().replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632)))).join() === '4,5');
  check('ترتيبي: «ترتيبك.*٤.*من ٥» (tester)', /ترتيبك.*٤.*من ٥/.test(await p.evaluate(() => document.getElementById('rk-me').textContent)), await p.evaluate(() => document.getElementById('rk-me').textContent));
  // أسبوعي
  await p.click('#rk-tools [data-p="w"]'); await sleep(1500); r = await rows(p);
  check('الأسبوعي = الحالي − لقطة الأسبوع: أحمد 10، جود 20، تجريبي 12، دانة 8 (بدر 0 مُسقَط)', r.join() === 'c,tester,a,d', r);
  check('عرض وقت اللقطة الفعلي (لا ادّعاء بدء الأسبوع)', /تُحتسب النقاط منذ/.test(await p.evaluate(() => document.getElementById('rk-sub').textContent)), await p.evaluate(() => document.getElementById('rk-sub').textContent));
  check('تحديد اللعبة غير متاح مع الفترة (لا قائمة ألعاب)', await p.evaluate(() => document.getElementById('rk-game').disabled));
  // شهري
  await p.click('#rk-tools [data-p="m"]'); await sleep(1500); r = await rows(p);
  check('الشهري: أحمد 40+0=40 (50−10)، بدر 25، جود 0 مُسقَط، تجريبي 12، دانة 8', r.join() === 'a,b,tester,d', r);
  // الأسبوع الماضي
  await p.click('#rk-tools [data-p="wp"]'); await sleep(1500); r = await rows(p);
  check('الأسبوع الماضي = لقطة الحالي − لقطة السابق: أحمد 10، بدر 10', r.join() === 'a,b', r);
  await p.click('#rk-tools [data-p="mp"]'); await sleep(1500);
  check('الشهر الماضي بلا لقطة سابقة: رسالة صادقة لا ترتيب مختلق', /لا توجد لقطة للفترة الماضية/.test(await p.evaluate(() => document.getElementById('rk-sub').textContent)) && (await rows(p)).length === 0, await p.evaluate(() => document.getElementById('rk-sub').textContent));
  // لعبة
  await p.click('#rk-tools [data-p="all"]'); await sleep(900);
  await p.selectOption('#rk-game', 'ev'); await sleep(900); r = await rows(p);
  check('تصنيف لعبة ev: أحمد 30 (20+10)، جود 20، دانة 8', r.join() === 'a,c,d', r);
  await p.selectOption('#rk-game', ''); await sleep(500);
  // بحث
  await p.fill('#rk-q', 'بدر'); await sleep(900); r = await rows(p);
  check('البحث بالاسم', r.join() === 'b', r);
  check('الرتبة في البحث هي الرتبة الحقيقية (2) لا الترتيب داخل النتائج', await p.evaluate(() => document.querySelector('#lb-podium .gate[data-key="b"] .gk, #lb-list .row[data-key="b"] .rk') !== null));
  await p.fill('#rk-q', 'zzzz'); await sleep(900);
  check('بحث بلا نتيجة: حالة فارغة', await p.evaluate(() => /ما فيه فائزين|لا نتائج/.test(document.getElementById('lb-list').textContent)));
  await p.fill('#rk-q', ''); await sleep(700);
  // إنشاء لقطة عند غيابها
  const pn = await E.newPage(b, ROOT, PORT, {}); await pn.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  await open(pn, DB, { 'users/u1': { username: 'tester', usernameLower: 'tester' } });
  await pn.click('#rk-tools [data-p="w"]'); await sleep(2500);
  const W = await pn.evaluate(() => window.__writes);
  check('لا لقطة موجودة ⇒ تُنشأ: مستند لكل ستريمر ثم العلامة @meta أخيراً', W.length === 3 && W[2].path.endsWith('__@meta') && W.slice(0, 2).every((w) => /__s[12]$/.test(w.path)), W.map((w) => w.path));
  check('شكل مستند اللقطة (حقول محددة، wins كما في الحالي)', (() => { const x = W.find((w) => /__s1$/.test(w.path)); return x && Object.keys(x.data).sort().join() === 'kind,n,pid,streamer,takenAt,wins' && x.data.wins.a === 50 && x.data.pid === P.w; })(), W[0]);
  check('بعد إنشاء اللقطة الأسبوعية: لا فروقات بعد ⇒ حالة فارغة (لا نقاط وهمية)', await pn.evaluate(() => /ما فيه فائزين|لا نتائج/.test(document.getElementById('lb-list').textContent)));
  // نسبة الفوز
  const pr = await E.newPage(b, ROOT, PORT, {}); await pr.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  await open(pr, DB, { 'users/u1': { username: 'tester' }, 'playerStats/aa': { key: 'aa', wins: 18, rounds: 20 }, 'playerStats/bb': { key: 'bb', wins: 9, rounds: 10 }, 'playerStats/cc': { key: 'cc', wins: 5, rounds: 5 }, 'playerStats/dd': { key: 'dd', wins: 50, rounds: 200 } });
  await pr.click('#rk-tools [data-v="rate"]'); await sleep(1500);
  const rr = await pr.evaluate(() => [...[...document.querySelectorAll('#lb-podium .gate[data-key]')].sort((x, y) => +x.dataset.n - +y.dataset.n).concat([...document.querySelectorAll('#lb-list .row')])].map((e) => e.dataset.key + ':' + e.textContent.match(/(\d+|[٠-٩]+)٪/)[1]));
  check('نسبة الفوز: حد أدنى 20 جولة يُبقي aa وdd فقط (cc وbb مستبعدان)', rr.map((x) => x.split(':')[0]).join() === 'aa,dd' && /٩٠|90/.test(rr[0]) && /٢٥|25/.test(rr[1]), rr);
  check('عرض النسبة بنفس منصة وصفوف التصميم (قيم ٪ لا نقاط)', await pr.evaluate(() => /٪/.test(document.getElementById('lb-podium').textContent) && !/نقطة/.test(document.getElementById('lb-podium').textContent)));
  // تعادل وتحميل تدريجي وإخفاء إداري
  const pg = await E.newPage(b, ROOT, PORT, {}); await pg.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  await open(pg, BIG, { 'users/u1': { username: 'tester' }, 'config/rankings': { hidden: ['p0'], minRounds: 20 } });
  const n1 = (await rows(pg)).length;
  check('تحميل تدريجي: 50 صفاً ثم المزيد', n1 === 50 && (await pg.evaluate(() => !document.getElementById('rk-more').hidden)), n1);
  await pg.click('#rk-more'); await sleep(900); const n2 = (await rows(pg)).length; await pg.click('#rk-more'); await sleep(900); const n3 = (await rows(pg)).length;
  check('المزيد: 100 ثم 119 (بعد إخفاء p0 إدارياً) ويختفي الزر', n2 === 100 && n3 === 119 && (await pg.evaluate(() => document.getElementById('rk-more').hidden)), [n2, n3]);
  check('اللاعب المخفي إدارياً لا يظهر', !(await rows(pg)).includes('p0'));
  check('نقاط المخفي لم تتغير في المصدر', (await pg.evaluate(() => JSON.parse(localStorage.getItem('streamer_games_scores')).big.p0.wins)) === 500);
  // جوال
  const m = await E.newPage(b, ROOT, PORT, { viewport: { width: 390, height: 844 } }); await m.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  await open(m, DB, fx); await m.screenshot({ path: '/tmp/rk-m.png', fullPage: true }); await p.screenshot({ path: '/tmp/rk-d.png', fullPage: true });
  check('الجوال: لا تمرير أفقي', (await m.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  check('بلا أخطاء JavaScript', p._errors.filter((e) => !/webgl/i.test(e)).length === 0, p._errors);
  await b.close(); srv.close(); console.log(res.filter(Boolean).length + '/' + res.length + ' passed'); process.exit(res.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
