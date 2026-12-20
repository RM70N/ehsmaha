'use strict';
/* منطق التصنيفات: بيانات اصطناعية للاختبار فقط. node tests/rankings/core.test.js */
const C = require('../../leaderboard/rankings-core.js');
let pass = 0, fail = 0; const ok = (n, c, d) => { c ? pass++ : (fail++, console.log('FAIL ' + n + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 220) : ''))); if (c) console.log('PASS ' + n); };
const T = (s) => Date.parse(s);   // أوقات UTC
// الفترات بتوقيت السعودية
ok('الأسبوع: الأحد 2026-12-20 00:00 السعودية يبدأ أسبوعاً', C.periodId('w', T('2026-12-19T21:00:00Z')) === 'w_2026-12-20');
ok('قبل منتصف الليل بدقيقة (السبت 23:59 السعودية) ما زال الأسبوع السابق', C.periodId('w', T('2026-12-19T20:59:00Z')) === 'w_2026-12-13');
ok('الثلاثاء 22 ديسمبر ضمن أسبوع الأحد 20', C.periodId('w', T('2026-12-22T09:00:00Z')) === 'w_2026-12-20');
ok('الشهر: أول يناير 00:00 السعودية = 31 ديسمبر 21:00 UTC', C.periodId('m', T('2026-12-31T21:00:00Z')) === 'm_2027-01-01' && C.periodId('m', T('2026-12-31T20:59:00Z')) === 'm_2026-12-01');
ok('بداية الفترة بالميلي ثانية', C.periodStartMs('w_2026-12-20') === T('2026-12-19T21:00:00Z') && C.periodStartMs('m_2027-01-01') === T('2026-12-31T21:00:00Z'));
ok('الفترة السابقة (أسبوع/شهر عبر السنة)', C.prevPeriodId('w_2026-12-20') === 'w_2026-12-13' && C.prevPeriodId('m_2027-01-01') === 'm_2026-12-01' && C.prevPeriodId('bad') === null);
ok('معرّف المستند آمن (لا /)', C.docId('w_2026-12-20', 'a/b c') === 'w_2026-12-20__a_b_c');
// قاعدة البيانات
const db = { s1: { a: { nickname: 'أحمد', wins: 50, games: { cr: 30, ev: 20 }, sid: '1' }, b: { nickname: 'بدر', wins: 30, games: { cr: 30 } }, old: { nickname: 'قديم', wins: 9, mergedInto: 'a' } }, s2: { a: { nickname: 'أحمد', wins: 10, games: { ev: 10 }, sid: '1' }, c: { nickname: 'جود', wins: 5, games: { ev: 5 } } } };
const snap = C.snapshotDocs(db, 'w_2026-12-20');
ok('اللقطة: مستند لكل ستريمر، بلا المدموج، بحقول محددة', snap.length === 2 && snap[0].data.wins.a === 50 && !('old' in snap[0].data.wins) && Object.keys(snap[0].data).sort().join() === 'kind,n,pid,streamer,wins' && snap[0].data.kind === 'w');
const base = { s1: { wins: { a: 40, b: 30 } }, s2: { wins: { a: 10 } } };
const adj = C.adjustDb(db, base);
ok('الأسبوعي = الحالي − الأساس، يُسقط الصفر، واللاعب الجديد (c) يُحتسب كاملاً', adj.s1.a.wins === 10 && !adj.s1.b && !adj.s2.a && adj.s2.c.wins === 5, adj);
ok('الأساس الأكبر من الحالي (دمج/تعديل إداري) لا يعطي سالباً', C.adjustDb({ s: { x: { wins: 5 } } }, { s: { wins: { x: 9 } } }).s === undefined);
ok('لاعب جديد بعد اللقطة يُحتسب كاملاً', C.adjustDb({ s: { n: { wins: 7, nickname: 'ن' } } }, { s: { wins: {} } }).s.n.wins === 7);
const past = C.pastDb(db, { s1: { wins: { a: 50, b: 30 } } }, { s1: { wins: { a: 40, b: 30 } } });
ok('الفترة الماضية = لقطة التالية − لقطة السابقة', past.s1.a.wins === 10 && !past.s1.b);
const g = C.gameDb(db, 'ev');
ok('تصنيف لعبة: نقاط اللعبة فقط', g.s1.a.wins === 20 && g.s2.a.wins === 10 && g.s2.c.wins === 5 && !g.s1.b);
ok('قائمة الألعاب مرتبة بعدد لاعبيها', C.gamesIn(db).join() === 'ev,cr', C.gamesIn(db));
// الترتيب والتعادل
const ent = [['x', { nickname: 'سالم', wins: 10 }], ['y', { nickname: 'أحمد', wins: 10 }], ['z', { nickname: 'منى', wins: 20 }], ['w', { nickname: 'ياسر', wins: 5 }], ['v', { nickname: 'نورة', wins: 10 }]];
const r = C.rank(ent);
ok('الترتيب: نقاط تنازلياً ثم الاسم العربي ثم المفتاح', r.map((e) => e[0]).join() === 'z,y,x,v,w', r.map((e) => e[0]));
ok('الرتب المشتركة 1،2،2،2،5', r.map((e) => e[1].rank).join() === '1,2,2,2,5', r.map((e) => e[1].rank));
ok('الإخفاء الإداري لا يغيّر نقاط أحد (يُسقط من العرض فقط)', C.rank(ent, ['@Z']).map((e) => e[0]).join() === 'y,x,v,w' && ent.find((e) => e[0] === 'z')[1].wins === 20);
ok('البحث بتطبيع عربي (همزة/تاء/ياء)', C.search(r, 'احمد').length === 1 && C.search(r, 'نوره').length === 1 && C.search(r, 'MN').length === 0 && C.search(r, '').length === 5);
const own = C.ownRank(r, ['tiktok:v', 'other']);
ok('ترتيبي: عبر مفاتيح المستخدم المنظّفة', own && own.rank === 2 && own.of === 5 && own.wins === 10 && C.ownRank(r, ['nobody']) === null, own);
// نسبة الفوز
const rb = C.rateBoard([{ key: 'a', wins: 9, rounds: 10 }, { key: 'b', wins: 5, rounds: 5 }, { key: 'c', wins: 18, rounds: 20 }, { key: 'd', wins: 50, rounds: 200 }, { key: 'e', wins: 3, rounds: 0 }], 10);
ok('نسبة الفوز: حد أدنى 10 جولات يستبعد b وe، والترتيب بالنسبة ثم الانتصارات', rb.map((x) => x.key).join() === 'c,a,d' && rb[0].rate === 0.9 && rb[1].rate === 0.9 && rb[0].rank === 1 && rb[1].rank === 1 && rb[2].rank === 3, rb);
ok('نسبة الفوز لا تتجاوز 100٪ لو الانتصارات > الجولات', C.rateBoard([{ key: 'x', wins: 12, rounds: 10 }], 5)[0].rate === 1);
console.log(pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
