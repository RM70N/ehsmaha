'use strict';
// دمج «الدول × دائرة الإقصاء»: النسبة المعتمدة 60٪ دولة / 40٪ لاعب مباشرة + قواعد الإقصاء كما في المواصفات.
//   node tests/fusion/country-rou.test.js
const path = require('path');
const F = require(path.join(__dirname, '../../game-fusion/engine.js')).Fusion;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const names = { cw: 'الدول', rou: 'دائرة الإقصاء' };
const mk = (n, seed, s) => { let clock = 0; const cfg = F.compose('cw', 'rou', names, s); const g = new F.Game(cfg, Array.from({ length: n }, (_, i) => ({ id: 'u' + i, name: 'N' + i })), { seed, now: () => clock }); g.__clock = () => clock; g.__adv = (d) => { clock += d; }; return g; };
const cfg = F.compose('cw', 'rou', names);
check('النسبة المعتمدة في الإعدادات: 40٪ لاعب مباشر و60٪ دولة', cfg.settings.strength === 40 && cfg.events[0].pct === 40 && cfg.events[1].pct === 60 && /اختيار لاعب مباشرة/.test(cfg.events[0].label) && /اختيار دولة/.test(cfg.events[1].label), cfg.events);

// نسبة القرارات عبر آلاف الأدوار
let direct = 0, country = 0;
for (let seed = 1; seed <= 400; seed++) {
  const g = mk(30, seed); g.next(); for (let t = 0; t < 12 && !g.winners; t++) { if (g.phase === 'pick') { if (g.isAdded) direct++; else country++; g.botStep(); } if (g.winners) break; if (g.phase === 'result') g.next(); else g.next(); }
}
const ratio = direct / (direct + country);
check('النسبة الفعلية عبر ' + (direct + country) + ' دوراً ≈ 40٪ لاعب (±4)', Math.abs(ratio - 0.4) < 0.04, ratio);

// قواعد الدور الواحد
function turn(seed, wantDirect) { for (let s = seed; s < seed + 500; s++) { const g = mk(8, s); g.next(); if (g.phase === 'pick' && !!g.isAdded === wantDirect) return g; } }
let g = turn(1, false);
const kind0 = g.pick.kind, by = g.pick.by, others = g.alive().filter((p) => p.id !== by), aliveN = g.alive().length;
check('قرار الدولة: يظهر صاحب الدور ويختار دولة (kind=country)', kind0 === 'country' && !!g.map[by]);
const snap = JSON.stringify(g.players.map((p) => [p.id, p.num, p.slot, p.country, p.alive]));
check('رسالة غير صاحب الدور تُرفض بلا أي تغيير', g.message(others[0].id, String(others[0].slot)) === false && JSON.stringify(g.players.map((p) => [p.id, p.num, p.slot, p.country, p.alive])) === snap);
check('الدول المعروضة = الدول المتبقية فقط (كل لاعب حي له دولة سرية مرقّمة)', g.alive().every((p) => p.country && p.slot >= 1));
const victim = others[1];
check('اختيار دولة (بالرقم) يقصي صاحبها ويكشف هويته في السجل', g.message(by, String(victim.slot)) === true && !victim.alive && g.log.some((l) => l.indexOf(victim.country) >= 0 && l.indexOf(victim.name) >= 0), g.log);
check('نوع القرار لا يُعاد سحبه بعد تحديده', g.pick.kind === 'country' && g.phase !== 'pick');
check('اللاعب نفسه لا يُقصى مرتين (دولته الميتة لا تُقبل)', (() => { const g2 = mk(8, 2); g2.next(); while (g2.phase !== 'pick' || g2.pick.kind !== 'country') { g2.botStep(); g2.next(); } const by2 = g2.pick.by, v = g2.alive().filter((p) => p.id !== by2)[0]; g2.message(by2, String(v.slot)); g2.next(); const again = g2.phase === 'pick' && g2.pick.kind === 'country' ? g2.message(g2.pick.by, String(v.slot)) : false; return again === false && g2.alive().filter((p) => p.id === v.id).length === 0; })());
// اختيار دولة صاحب الدور نفسه (خطأ) يقصيه
const gs = turn(5, false); const me = gs.map[gs.pick.by]; gs.message(me.id, String(me.slot));
check('يمكن اختيار دولته السرية بالخطأ فيخرج من الجولة', !me.alive);
const gn = (() => { const g3 = turn(5, false); g3.cfg.settings.selfPick = false; const m = g3.map[g3.pick.by]; const r = g3.message(m.id, String(m.slot)); return { r, alive: m.alive }; })();
check('وعند إيقاف «السماح باختيار النفس» لا يُقبل', gn.r === false && gn.alive === true, gn);
// قرار اللاعب المباشر
g = turn(1, true);
check('قرار اللاعب المباشر: kind=player وبدور الدائرة', g.pick.kind === 'player' && g.cfg.add === 'rou');
const nums = g.players.map((p) => p.num).join(), by3 = g.pick.by, tgt = g.alive().filter((p) => p.id !== by3)[2];
const outsider = g.alive().filter((p) => p.id !== by3)[0];
check('الأرقام ثابتة 1..N وتظهر لكل المتبقين', nums === '1,2,3,4,5,6,7,8' && g.alive().every((p) => p.num >= 1));
check('رقم من غير صاحب الدور يُرفض', g.message(outsider.id, String(tgt.num)) === false && tgt.alive);
check('اختيار صاحب الدور برقم لاعب يقصي اللاعب صاحب الرقم', g.message(by3, String(tgt.num)) === true && !tgt.alive);
check('الدولة المرتبطة بالمُقصى تختفي من حالة اللعبة (alive)', g.alive().every((p) => p.country !== tgt.country || p.id === tgt.id) && !g.alive().some((p) => p.id === tgt.id));
check('الأرقام لا تتغير بعد الإقصاء', g.players.map((p) => p.num).join() === nums);
check('الجولة تستمر بدون خلل (دور تالٍ)', (() => { g.next(); return !g.winners && (g.phase === 'pick' || g.phase === 'trial') && g.alive().length === 7; })());
const gp = turn(9, true); const selfp = gp.map[gp.pick.by];
check('يمكن لصاحب الدور إقصاء نفسه بكتابة رقمه', gp.message(selfp.id, String(selfp.num)) === true && !selfp.alive);
const gq = turn(9, true); gq.cfg.settings.selfPick = false; const sp = gq.map[gq.pick.by];
check('ويُمنع عند إيقاف اختيار النفس', gq.message(sp.id, String(sp.num)) === false && sp.alive);
check('رقم لاعب سبق إقصاؤه لا يُقبل', (() => { const g4 = turn(11, true); const b4 = g4.pick.by, v = g4.alive().filter((p) => p.id !== b4)[0]; g4.message(b4, String(v.num)); g4.next(); let k = 0; while (!(g4.phase === 'pick' && g4.pick.kind === 'player') && k++ < 50 && !g4.winners) { g4.botStep(); if (g4.phase === 'result') g4.next(); } if (g4.winners) return true; return g4.message(g4.pick.by, String(v.num)) === false; })());
// نهاية كاملة بفائز واحد
const gz = mk(12, 4); let guard = 0; while (!gz.winners && guard++ < 500) { gz.next(); let i = 0; while (!gz.winners && (gz.phase === 'pick' || gz.phase === 'trial') && i++ < 100) { gz.botStep(); gz.__adv(3); gz.tick(); } }
check('الجولة تنتهي بفائز واحد وتبقى بيانات اللاعبين سليمة', gz.winners && gz.winners.length === 1 && gz.alive().length === 1 && gz.players.length === 12);
const f = results.filter((x) => !x).length; console.log('\n' + (results.length - f) + '/' + results.length + ' passed'); process.exit(f ? 1 : 0);
