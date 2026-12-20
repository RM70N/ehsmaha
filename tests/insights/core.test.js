'use strict';
/* منطق مركز الإحصائيات: بيانات اختبار اصطناعية (لا تظهر لأي مستخدم) تمثّل شكل opsSessions الحقيقي.
 *   node tests/insights/core.test.js */
const C = require('../../insights/insights-core.js');
let pass = 0, fail = 0; const ok = (n, c, d) => { c ? pass++ : (fail++, console.log('FAIL ' + n + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 200) : ''))); if (c) console.log('PASS ' + n); };
const DAY = 86400000, RIYADH = 3 * 3600000;
const NOW = Date.parse('2026-12-20T12:00:00Z');                  // 15:00 الرياض
const todayStart = Math.floor((NOW + RIYADH) / DAY) * DAY - RIYADH;
const H = 3600000;
const S = (o) => Object.assign({ uid: 'u', state: 'ended', platform: 'tiktok', streamer: 'x' }, o);
const raw = {
  // اليوم: جلسة منتهية بجولتين (واحدة مكتملة) وانقطاع واحد
  u_a: S({ start: todayStart + 2 * H, ended: todayStart + 3 * H, last: todayStart + 3 * H, peak: 40, avgP: 20, rounds: { 1: { game: 'cr', name: 'سباق الشات', start: todayStart + 2 * H, end: todayStart + 2 * H + 5 * 60000, state: 'complete', parts: 40 }, 2: { game: 'ev', name: 'التصويت', start: todayStart + 2.5 * H, end: todayStart + 2.5 * H + 3 * 60000, state: 'stopped', parts: 10 } },
    conn: { a: { t: 1, platform: 'tiktok', from: '', to: 'connecting' }, b: { t: 2, platform: 'tiktok', from: 'connecting', to: 'connected' }, c: { t: 3, platform: 'tiktok', from: 'connected', to: 'reconnecting' }, d: { t: 4, platform: 'tiktok', from: 'reconnecting', to: 'connected' } } }),
  // قبل 3 أيام: منتهية بلا peak (جلسة قديمة قبل الحقل الجديد)
  u_b: S({ start: NOW - 3 * DAY, ended: NOW - 3 * DAY + H, last: NOW - 3 * DAY + H, rounds: { 1: { game: 'cr', name: 'سباق الشات', start: NOW - 3 * DAY, end: NOW - 3 * DAY + 4 * 60000, state: 'complete' } } }),
  // قبل 10 أيام: انقطعت (lost)
  u_c: S({ start: NOW - 10 * DAY, last: NOW - 10 * DAY + H, state: 'lost', peak: 15, avgP: 9 }),
  // قبل 100 يوم: خارج الاحتفاظ (90 يوماً)
  u_old: S({ start: NOW - 100 * DAY, ended: NOW - 100 * DAY + H, last: NOW - 100 * DAY + H }),
  // جارية الآن (نبضة حديثة)
  u_live: S({ start: NOW - 10 * 60000, last: NOW - 20000, state: 'live', peak: 5, avgP: 3 }),
  // 'live' قديم (لم تُغلق): تُعدّ منقطعة لا جارية
  u_stale: S({ start: NOW - 5 * DAY, last: NOW - 5 * DAY + 60000, state: 'live' })
};
const L = C.normalizeAll(raw, NOW);
ok('الاحتفاظ 90 يوماً: جلسة قبل 100 يوم مستبعدة', !L.find((s) => s.sid === 'u_old') && L.length === 5, L.map((s) => s.sid));
ok('مرتبة الأحدث أولاً', L[0].sid === 'u_live' && L[1].sid === 'u_a');
ok('state=live بلا نبضة حديثة = منقطعة', L.find((s) => s.sid === 'u_stale').state === 'lost');
ok('state=live بنبضة حديثة = جارية', L.find((s) => s.sid === 'u_live').state === 'live');
ok('الجولات المكتملة والمدة', (() => { const s = L.find((x) => x.sid === 'u_a'); return s.nRounds === 2 && s.nDone === 1 && s.rounds[0].ms === 300000; })());
ok('انقطاع الاتصال = انتقال من connected إلى غيره (مرة واحدة)', L.find((s) => s.sid === 'u_a').conn.drops === 1);

const sel = (k, c) => C.select(L, k, NOW, c);
ok('الجلسة الحالية = الجارية فقط', sel('current').length === 1 && sel('current')[0].sid === 'u_live');
ok('آخر جلسة', sel('last')[0].sid === 'u_live');
ok('اليوم (بتوقيت السعودية): u_a وu_live', sel('today').map((s) => s.sid).sort().join() === 'u_a,u_live');
ok('آخر 7 أيام: u_a وu_b وu_live وu_stale', sel('7d').map((s) => s.sid).sort().join() === 'u_a,u_b,u_live,u_stale');
ok('آخر 30 يوماً: كلها (5)', sel('30d').length === 5);
const d3 = new Date(NOW - 3 * DAY + 3 * H).toISOString().slice(0, 10);
ok('فترة مخصصة ليوم واحد (قبل 3 أيام)', sel('custom', { from: d3, to: d3 }).map((s) => s.sid).join() === 'u_b', sel('custom', { from: d3, to: d3 }).map((s) => s.sid));

const A = C.aggregate(sel('30d'));
ok('عدد الجلسات/المنتهية/المنقطعة/الجارية', A.sessions === 5 && A.completed === 2 && A.lost === 2 && A.live === 1, A);
ok('الجولات 3 والمكتملة 2', A.rounds === 3 && A.roundsDone === 2);
ok('متوسط مدة الجولة المكتملة = 4.5 دقيقة', A.avgRoundMs === 270000, A.avgRoundMs);
ok('الذروة = 40 (من الجلسات التي تحتوي الحقل فقط)', A.peak === 40);
ok('متوسط المشاركين على الجلسات التي لها بيانات فقط (3 جلسات: 20,9,3 → 10.7)', A.partsCover === 3 && A.avgParts === 10.7, [A.partsCover, A.avgParts]);
ok('نجاح الاتصال = متصل/محاولات = 2/2 → 100%، وانقطاع 1', A.conn.attempts === 2 && A.conn.ok === 2 && A.conn.drops === 1 && A.conn.successRate === 1, A.conn);
const cr = A.games.find((g) => g.tag === 'cr'), ev = A.games.find((g) => g.tag === 'ev');
ok('إحصاء الألعاب: سباق الشات جولتان مكتملتان 100% ومشاركون من جولة واحدة فقط', cr.rounds === 2 && cr.done === 2 && cr.completion === 1 && cr.avgParts === 40 && cr.partsN === 1, cr);
ok('التصويت: جولة واحدة متوقفة 0%', ev.rounds === 1 && ev.done === 0 && ev.completion === 0 && ev.avgParts === 10);
ok('الأكثر تشغيلاً أولاً', A.games[0].tag === 'cr');
ok('التوزيع اليومي بالتواريخ', A.perDay.length >= 3 && A.perDay.every((d) => /^\d{4}-\d\d-\d\d$/.test(d.day)));
const E = C.aggregate(C.select(L, 'custom', NOW, { from: '2020-01-01', to: '2020-01-02' }));
ok('فترة بلا جلسات: أصفار وnull لا أرقام مختلقة', E.sessions === 0 && E.peak === null && E.avgParts === null && E.avgRoundMs === null && E.conn.successRate === null && E.games.length === 0);
// CSV
const csv = C.sessionsCsv(sel('7d'));
ok('CSV: BOM وترويسة عربية وعدد الأسطر', csv.charCodeAt(0) === 0xfeff && csv.split('\r\n').length === 6, csv.split('\r\n').length);
ok('CSV: تحييد الصيغ', C.csvCell('=HYPERLINK("x")') === '"\'=HYPERLINK(""x"")"' && C.csvCell('+1') === "'+1" && C.csvCell('a,b') === '"a,b"');
ok('CSV الجولات لجلسة', C.roundsCsv(L.find((s) => s.sid === 'u_a')).split('\r\n').length === 4);
console.log(pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
