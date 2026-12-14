'use strict';
// اختبار شامل لكل تركيبات دمج الألعاب على محرك اللعب نفسه (لا compose وحده):
// كل لعبة أساسية × كل لعبة مضافة (مرتَّبة): إنشاء القواعد، تشغيل جولات كاملة بعدة أحجام ومؤقتات وأوامر صحيحة وغير صالحة،
// تأكيد أن ميكانيكية الأساسية والمضافة تؤثران فعلياً، نهاية فعلية وفائز، لاعب متأخر وطرد وإعادة لعب وتنظيف.
//   node tests/fusion/engine-pairs.test.js [--json out.json]
const path = require('path');
const F = require(path.join(__dirname, '../../game-fusion/engine.js')).Fusion;
const jsonOut = process.argv.indexOf('--json') > 0 ? process.argv[process.argv.indexOf('--json') + 1] : null;
const IDS = F.IDS, names = {}; IDS.forEach((i) => (names[i] = i));
const fails = {}; const note = (pair, what) => { (fails[pair] = fails[pair] || []).push(what); };
let games = 0, turnsTotal = 0, assertions = 0;
const ok = (pair, cond, what) => { assertions++; if (!cond) note(pair, what); return cond; };

const JUNK = ['', '   ', 'abc', '999', '-1', '0', '١٢٣٤٥', '1e9', '<script>alert(1)</script>', 'x'.repeat(5000), '١', '٢', '٣', 'null', '{}', '😀'];
function mkPlayers(n) { const a = []; for (let i = 0; i < n; i++) a.push({ id: 'p' + i, name: 'P' + i }); return a; }
function sig(g) { return g.phase === 'trial' ? 'trial:' + g.trial.id : g.phase === 'pick' ? 'pick:' + g.pick.kind + (g.pick.added ? ':added' : ':base') : g.phase; }

/* جولة كاملة: opts = {n, seed, junk, hostActs, kickAt, lateAt, strength} */
function play(pair, base, add, o) {
  const cfg = F.compose(base, add, names, o.settings);
  if (!cfg) { note(pair, 'compose=null'); return null; }
  let clock = 0; const g = new F.Game(cfg, mkPlayers(o.n), { seed: o.seed, now: () => clock });
  games++;
  const numOf = {}, slotOf = {}; g.players.forEach((p) => { numOf[p.id] = p.num; slotOf[p.id] = p.slot; });
  const seen = new Set(), turnSig = []; let guard = 0, addTurns = 0, baseTurns = 0, aliveMax = o.n, lateDone = false, kickDone = false;
  let lastScoreSum = -1, progressed = false;
  const stable = () => g.players.every((p) => numOf[p.id] === undefined || (p.num === numOf[p.id] && p.slot === slotOf[p.id]));
  const sane = () => g.players.every((p) => Number.isFinite(p.score) && p.score >= 0 && Number.isFinite(p.h));
  while (!g.winners && guard++ < 6000) {
    g.next(); turnsTotal++;
    if (g.isAdded) addTurns++; else baseTurns++;
    const decidedKind = g.phase === 'pick' ? g.pick.kind : null, by0 = g.phase === 'pick' ? g.pick.by : null;
    seen.add(sig(g));
    if (o.lateAt && g.turn === o.lateAt && !lateDone) { lateDone = true; const q = g.addPlayer({ id: 'late', name: 'Late' }); ok(pair, q && q.num === o.n + 1 && !g.addPlayer({ id: 'late', name: 'dup' }), 'late join failed/dup'); numOf.late = q.num; slotOf.late = q.slot; aliveMax++; }
    if (o.kickAt && g.turn === o.kickAt && !kickDone) { kickDone = true; const v = g.phase === 'pick' ? g.pick.by : g.alive()[0].id; const had = g.alive().length; g.remove(v); ok(pair, !g.map[v].alive && (g.winners || g.alive().length === had - 1), 'kick failed'); if (g.winners) break; }
    let inner = 0;
    while (!g.winners && (g.phase === 'trial' || g.phase === 'pick') && inner++ < 800) {
      const beforeAlive = g.alive().length, beforePhase = g.phase;
      if (o.junk) {
        const kind0 = g.phase === 'pick' ? g.pick.kind : null, by1 = g.phase === 'pick' ? g.pick.by : null;
        JUNK.forEach((j, i) => { const who = i % 3 === 0 ? 'ghost' : i % 3 === 1 ? g.players[(i * 7) % g.players.length].id : (g.alive()[0] || g.players[0]).id; try { g.message(who, j); } catch (e) { note(pair, 'junk threw: ' + e.message); } });
        if (g.phase === 'pick' && g.pick) ok(pair, g.pick.kind === kind0 || beforePhase !== 'pick', 'pick kind changed by junk');
        if (g.phase === 'pick' && by1 && g.phase === beforePhase) { const notDecider = g.alive().filter((p) => p.id !== g.pick.by)[0]; if (notDecider && g.pick.by === by1) { const st = JSON.stringify(g.players.map((p) => p.alive)); g.message(notDecider.id, '1'); ok(pair, JSON.stringify(g.players.map((p) => p.alive)) === st && g.phase === 'pick', 'غير صاحب الدور غيّر الحالة'); } }
      }
      if (g.winners) break;
      try { g.botStep(); } catch (e) { note(pair, 'botStep threw: ' + e.message); break; }
      if (o.hostActs && g.phase === 'trial' && g.state && g.state.host) {
        const h = g.state.host; try { if (h === 'sniper') g.host(1 + Math.floor(g.rnd() * 16)); else if (h === 'open') g.host(1); else if (h === 'choose') g.host(Object.keys(g.state.v)[0]); } catch (e) { note(pair, 'host threw: ' + e.message); }
      }
      seen.add(sig(g));
      clock += 2.5; if (g.phase === 'trial' || g.phase === 'pick') g.tick();
      seen.add(sig(g));
      ok(pair, g.alive().length <= beforeAlive + 0 || !!g.winners, 'alive زاد');
    }
    if (!stable()) { note(pair, 'الأرقام تغيّرت أثناء الجولة'); break; }
    if (!sane()) { note(pair, 'قيمة غير صالحة (NaN/سالب)'); break; }
    const sum = g.players.reduce((s, p) => s + p.score + p.h, 0) + g.team[0] + g.team[1] + (g.lava + 5); if (sum !== lastScoreSum) { if (lastScoreSum >= 0) progressed = true; lastScoreSum = sum; }
    if (g.winners) break;
    if (g.phase === 'trial' || g.phase === 'pick') { clock += 60; g.tick(); }   // مؤقت منتهٍ: لازم يحسم الدور
    if (g.phase === 'trial' || g.phase === 'pick') { note(pair, 'المؤقت لم يُنهِ الدور'); break; }
  }
  if (!g.winners) { note(pair, 'لا نهاية فعلية بعد ' + guard + ' دورة'); return g; }
  const w = g.winners;
  ok(pair, Array.isArray(w) && (w.length >= 1 || o.allowEmpty), 'لا فائز معلن');
  ok(pair, w.every((p) => g.map[p.id]), 'فائز ليس من المشاركين');
  const a = F.A[base];
  if (a.type === 'pick' || a.type === 'climb') ok(pair, w.length === 1 || o.allowEmpty, 'ساحة إقصاء: يجب فائز واحد');
  if (a.type === 'team') ok(pair, w.length >= 1 && w.every((p) => p.team === w[0].team), 'فريق فائز غير متجانس');
  if ((a.type === 'race' || a.type === 'score') && g.turn < cfg.settings.maxTurns) ok(pair, w[0].score >= cfg.settings.target || a.line, 'فاز بلا بلوغ الهدف: ' + w[0].score + '/' + cfg.settings.target);
  ok(pair, g.phase === 'end', 'phase != end');
  ok(pair, g.turn <= cfg.settings.maxTurns, 'تجاوز حد الأدوار');
  /* تأثير ميكانيكية اللعبتين فعلياً */
  const t = F.T[add];
  g.__seen = seen; g.__addTurns = addTurns; g.__baseTurns = baseTurns; g.__progressed = progressed;
  return g;
}

function scenarios(base, add) {
  const pair = base + '×' + add, cfg = F.compose(base, add, names);
  if (!ok(pair, !!cfg, 'compose null')) return;
  // (1) القواعد
  ok(pair, cfg.name === base + ' × ' + add && cfg.win && cfg.rules.length >= 2 && cfg.rules.every((r) => typeof r === 'string' && r.length > 3), 'قواعد ناقصة');
  ok(pair, cfg.events.length >= 1 && Math.round(cfg.events.reduce((s, e) => s + e.pct, 0)) === 100, 'نسب الأحداث لا تساوي 100: ' + JSON.stringify(cfg.events.map((e) => e.pct)));
  ok(pair, cfg.commands.length >= 2 && cfg.commands.every(Boolean) && /اكتب/.test(cfg.join), 'أوامر/انضمام ناقص');
  ok(pair, cfg.takes.length === 2 && cfg.takes.every((x) => x.what.every(Boolean)), 'مأخوذات ناقصة');
  // (2) شروط الفوز موجودة لكل ساحة
  const a = F.A[base]; ok(pair, !!(cfg.win && (a.type !== 'race' && a.type !== 'score' || cfg.settings.target > 0)), 'شرط فوز غير معرّف');
  // (3) جولات كاملة بأحجام وبذور مختلفة + أوامر غير صالحة + إجراءات الستريمر
  const seenAll = new Set(); let addT = 0, baseT = 0, prog = false;
  [[8, 11, false], [8, 23, true], [2, 5, true], [3, 7, false], [30, 9, true]].forEach(([n, seed, junk]) => {
    const g = play(pair, base, add, { n, seed, junk, hostActs: true }); if (!g) return;
    (g.__seen || []).forEach((s) => seenAll.add(s)); addT += g.__addTurns || 0; baseT += g.__baseTurns || 0; prog = prog || g.__progressed;
  });
  // (4) لاعب متأخر + طرد أثناء الجولة + إعادة لعب بنفس البذرة (حتمية) + إعدادات حدية
  play(pair, base, add, { n: 6, seed: 31, junk: false, lateAt: 2, hostActs: true });
  play(pair, base, add, { n: 6, seed: 37, junk: true, kickAt: 2, hostActs: true, allowEmpty: true });
  const r1 = play(pair, base, add, { n: 7, seed: 77, hostActs: true }), r2 = play(pair, base, add, { n: 7, seed: 77, hostActs: true });
  ok(pair, r1 && r2 && r1.winners.map((p) => p.id).join() === r2.winners.map((p) => p.id).join() && r1.turn === r2.turn, 'إعادة التشغيل بنفس البذرة تعطي جولة مختلفة (حالة قديمة متسرّبة)');
  play(pair, base, add, { n: 5, seed: 3, hostActs: true, settings: { strength: 10, turnSeconds: 5, maxTurns: 12, maxPlayers: 5 } });
  play(pair, base, add, { n: 5, seed: 4, hostActs: true, settings: { strength: 100, selfPick: false, shields: false, maxTurns: 25 } });
  // (5) الميكانيكيتان تؤثران: المضافة تُنفَّذ والأساسية تحدد العالم/الهدف
  const T = F.T[add], decisionAdd = T.decision, hasAdd = [...seenAll].some((s) => decisionAdd ? s.indexOf('pick:' + decisionAdd) === 0 : s === 'trial:' + add);
  ok(pair, hasAdd && addT >= 1, 'ميكانيكية المضافة لم تُنفَّذ في أي دور (' + [...seenAll].join('|') + ')');
  if (a.type === 'pick') ok(pair, [...seenAll].some((s) => s.indexOf('pick:' + a.kind) === 0), 'ساحة الأساسية لم تُستخدم (قرار ' + a.kind + ')');
  else ok(pair, prog, 'تقدّم الساحة (' + a.type + ') لم يتغيّر قط');
  if (!T.decision && a.type !== 'pick') ok(pair, [...seenAll].some((s) => s === 'trial:' + base) || (cfg.settings.strength >= 100), 'تحدي اللعبة الأساسية لم يظهر مع نسبة ' + cfg.settings.strength + '٪');
}

const t0 = Date.now();
for (const b of IDS) for (const a of IDS) { if (a === b) continue; try { scenarios(b, a); } catch (e) { note(b + '×' + a, 'EXC ' + (e && e.stack || e).toString().slice(0, 200)); } }
const total = IDS.length * (IDS.length - 1), failed = Object.keys(fails).length;
console.log('الألعاب: ' + IDS.length + ' | التركيبات المرتّبة: ' + total + ' | غير المرتّبة: ' + F.pairCount(IDS.length).unordered);
console.log('جولات منفَّذة: ' + games + ' | أدوار: ' + turnsTotal + ' | تأكيدات: ' + assertions + ' | زمن: ' + ((Date.now() - t0) / 1000).toFixed(1) + 'ث');
console.log('ناجحة: ' + (total - failed) + ' | فاشلة: ' + failed);
Object.keys(fails).slice(0, 25).forEach((k) => console.log('FAIL ' + k + ' :: ' + fails[k].slice(0, 3).join(' ; ')));
if (jsonOut) require('fs').writeFileSync(jsonOut, JSON.stringify({ games: IDS.length, ordered: total, unordered: F.pairCount(IDS.length).unordered, rounds: games, turns: turnsTotal, assertions, passed: total - failed, failed, fails }, null, 1));
process.exit(failed ? 1 : 0);
