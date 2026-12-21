'use strict';
// منطق قوائم التشغيل النقي: التنظيف، حدود العدد، فحص التوافق، وملخص الجلسة. بيانات اصطناعية للاختبار فقط.
const C = require('../../playlist/playlist-core.js');
let ok = 0, bad = 0; const check = (n, c, d) => { if (c) ok++; else bad++; console.log((c ? 'PASS ' : 'FAIL ') + n + (!c && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const R = [
  { id: 'a', name: 'أ', runnable: true }, { id: 'b', name: 'ب', runnable: true }, { id: 'c', name: 'ج', runnable: true, off: true },
  { id: 'd', name: 'د', runnable: true, team: true }, { id: 'e', name: 'هـ', runnable: false }, { id: 'rou', name: 'روليت', runnable: true }
];
const meta = (id) => ({ rou: { recOff: true }, a: { platforms: ['tiktok'] } }[id] || null);
const V = (l, ctx) => C.validate(l, R, Object.assign({ meta }, ctx || {}));
const codes = (v) => v.issues.map((i) => i.code).sort().join();

check('cleanName: يزيل الوسوم ويطوي المسافات', (() => { const r = C.cleanName('  <b>ليلة   التحدي</b>  '); return !/[<>]/.test(r) && /ليلة التحدي/.test(r); })());
check('cleanName: حد 40 حرفاً', C.cleanName('س'.repeat(60)).length === 40);
check('cleanGames: يحذف المكرر وغير الصالح ويحفظ الترتيب', JSON.stringify(C.cleanGames(['b', 'a', 'b', '../x', '', 5, 'a'])) === '["b","a","5"]', C.cleanGames(['b', 'a', 'b', '../x', '', 5, 'a']));
check('cleanGames: مدخل غير مصفوفة = []', C.cleanGames(null).length === 0 && C.cleanGames('abc').length === 0);
check('maxFor: الافتراضي 8، ويحترم الإعداد بين 2 و12 فقط', C.maxFor() === 8 && C.maxFor({ maxGames: 5 }) === 5 && C.maxFor({ maxGames: 99 }) === 8 && C.maxFor({ maxGames: 1 }) === 8 && C.maxFor({ maxGames: 12 }) === 12);

let v = V({ name: 'قائمة', games: ['a', 'b'] });
check('قائمة صالحة: ok بلا ملاحظات (عدا تنبيه المنصة غير المطابق عند غيابها)', v.ok && !v.issues.some((i) => i.level === 'block'), v.issues);
v = V({ name: '', games: ['a', 'b'] }); check('اسم فارغ يمنع', !v.ok && codes(v) === 'name');
v = V({ name: 'x', games: ['a'] }); check('لعبة واحدة تمنع (الحد الأدنى 2)', !v.ok && codes(v) === 'min');
v = V({ name: 'x', games: ['a', 'b', 'd'] }, { cfg: { maxGames: 2 } }); check('تجاوز الحد الأقصى من الإعداد يمنع', !v.ok && /max/.test(codes(v)), v.issues);
v = V({ name: 'x', games: ['a', 'zzz'] }); check('لعبة غير موجودة تمنع', !v.ok && /unknown/.test(codes(v)));
v = V({ name: 'x', games: ['a', 'e'] }); check('لعبة غير قابلة للتشغيل تمنع', !v.ok && /notRunnable/.test(codes(v)));
v = V({ name: 'x', games: ['a', 'rou'] }); check('لعبة recOff (قمار محاكى) تمنع دائماً', !v.ok && /recoff/.test(codes(v)));
v = V({ name: 'x', games: ['a', 'b'] }, { cfg: { disabledGames: ['b'] } }); check('لعبة استبعدها المالك تمنع', !v.ok && /ownerOff/.test(codes(v)));
v = V({ name: 'x', games: ['a', 'c'] }, { phase: 'save' }); check('الصيانة وقت الحفظ: تنبيه فقط', v.ok && v.issues.some((i) => i.code === 'maintenance' && i.level === 'warn'));
v = V({ name: 'x', games: ['a', 'c'] }, { phase: 'start' }); check('الصيانة وقت البدء: تمنع', !v.ok && v.issues.some((i) => i.code === 'maintenance' && i.level === 'block'));
v = V({ name: 'x', games: ['a', 'd'] }); check('خلط ألعاب الفرق بغيرها: تنبيه', v.ok && v.issues.some((i) => i.code === 'teamsMix'));
v = V({ name: 'x', games: ['d', 'd'] }); check('تكرار اللعبة نفسها: يُزال مع تنبيه ثم يمنع لقلّتها', !v.ok && /dedupe/.test(codes(v)) && /min/.test(codes(v)), v.issues);
v = V({ name: 'x', games: ['a', 'b'] }, { platforms: ['kick'] }); check('منصة متصلة غير مدعومة (حسب game-meta): تنبيه لا منع', v.ok && v.issues.some((i) => i.code === 'platform'));
v = V({ name: 'x', games: ['a', 'b'] }, { platforms: ['tiktok'] }); check('منصة مدعومة: بلا تنبيه', !v.issues.some((i) => i.code === 'platform'));
v = V({ name: 'x', games: ['a', 'b'] }, { cfg: { enabled: false } }); check('الميزة متوقفة من المالك تمنع', !v.ok && /disabled/.test(codes(v)));
v = V({ name: 'x', games: ['a', 'b'] }, { platforms: [] }); check('بلا منصات متصلة: لا تنبيه منصة', !v.issues.some((i) => i.code === 'platform'));
check('الإخراج يعيد الاسم والألعاب منظّفة', (() => { const r = V({ name: ' س ', games: ['a', 'a', 'b'] }); return r.name === 'س' && r.games.join() === 'a,b'; })());

// summarize
const S = { listId: 'p1', name: 'ليلة', games: ['a', 'b', 'd'], stage: 2, phase: 'final', startedAt: 1000, participants: { u1: {}, u2: {}, u3: {} }, stageWins: [['u1'], ['u2'], []],
  players: { u1: { id: 'u1', name: 'سعد', pts: [100, 0, 0] }, u2: { id: 'u2', name: 'علي', pts: [0, 100, 0] }, u3: { id: 'u3', name: 'ندى', pts: [0, 0, 0] }, u4: { id: 'u4', name: 'أحمد', pts: [50, 50, 0] } } };
let m = C.summarize(S, 'completed', 5000);
check('الملخص: مكتملة، 3 مراحل لُعبت، 3 مشاركين', m.status === 'completed' && m.stages === 3 && m.played === 3 && m.participants === 3, m);
check('الملخص: أعلى 3 فقط وبنقاط > 0 مرتبة (أحمد 100 = سعد 100 = علي 100 بالاسم)', m.top.length === 3 && m.top.every((p) => p.pts === 100), m.top);
check('الملخص: لا يحوي حقولاً خارج المسموح بالقواعد', Object.keys(m).sort().join() === 'games,listId,name,participants,played,scored,stages,startedAt,status,top', Object.keys(m));
const S2 = Object.assign({}, S, { phase: 'play', stage: 1 }); m = C.summarize(S2, 'ended', 5000);
check('الملخص: جلسة ملغاة في المرحلة 2: ended وplayed=1', m.status === 'ended' && m.played === 1, m);
const S3 = Object.assign({}, S, { phase: 'results', stage: 0 }); m = C.summarize(S3, 'ended', 5000);
check('الملخص: مرحلة 1 انتهت نتائجها ثم أُلغيت: played=1', m.played === 1, m);
check('الملخص: حالة غير معروفة تُعامل ended', C.summarize(S, 'zzz', 1).status === 'ended');
console.log('\n' + ok + '/' + (ok + bad) + ' passed'); process.exit(bad ? 1 : 0);
