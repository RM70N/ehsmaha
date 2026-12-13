'use strict';
// محاكاة محرك التوزيع اليومي: دورات كاملة بأعداد ألعاب مختلفة + إضافة وتعطيل وتغيّر التوقيت.
//   node tests/daily-mix/engine.test.js
const E = require('../../daily-mix/engine.js');
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 250) : '')); };
const CATS = ['chat', 'luck', 'guess', 'teams', '3d'];
const mk = (n, from = 0) => Array.from({ length: n }, (_, i) => ({ id: 'g' + (from + i), cat: CATS[(from + i) % CATS.length] }));
const EPOCH = 20000;

// 1) لكل عدد ألعاب: كل دورة كاملة = كل لعبة مرة واحدة بالضبط، وأيام بأربع ألعاب مختلفة
for (const N of [5, 8, 9, 12, 13, 31, 47, 48, 61]) {
  const eng = new E.Engine({ games: mk(N), epochDay: EPOCH });
  let ok = true, why = null; const days = Math.ceil(N / 4) * 6;
  const seq = [];
  for (let d = 0; d < days; d++) { const l = eng.lineup(EPOCH + d); if (new Set(l.games).size !== 4) { ok = false; why = 'تكرار داخل اليوم ' + d; } l.games.forEach(() => {}); }
  for (let k = 0; k < 6; k++) eng.cycle(k).order.forEach((g) => seq.push(g));
  // كل دورة: كل لعبة مرة
  let perCycle = true; for (let k = 0; k < 6; k++) { const o = eng.cycle(k).order; if (o.length !== N || new Set(o).size !== N) perCycle = false; }
  check('N=' + N + ': كل دورة تحتوي كل لعبة مرة واحدة ولا يتكرر لعب داخل اليوم', ok && perCycle, why);
  // عدم تكرار قبل اكتمال الدورة: على سلسلة الخانات الفعلية، كل N خانة تبدأ عند حدّ دورة = كل الألعاب بلا تكرار
  const bySlot = []; for (let d = 0; d < Math.floor((N * 5) / 4); d++) { const base = d * 4; for (let i = 0; i < 4; i++) bySlot.push(eng.slot(base + i).id); }
  let cyc = true, acc = 0; for (let k = 0; k < 4; k++) { const seg = bySlot.slice(acc, acc + eng.cycle(k).order.length); if (seg.length === N && new Set(seg).size !== N) cyc = false; acc += eng.cycle(k).order.length; }
  // عند العبور: آخر 4 من الدورة السابقة لا تعود في أول 4 من التالية (عند توفر بدائل N>=8)
  let boundary = true; if (N >= 8) for (let k = 1; k < 5; k++) { const h = eng.cycle(k).order.slice(0, 4), l = eng.cycle(k - 1).order.slice(-4); if (h.some((g) => l.includes(g))) boundary = false; }
  check('N=' + N + ': لا تكرار قبل اكتمال الدورة، ولا عودة لأواخر الدورة السابقة في بداية الجديدة', cyc && boundary, { cyc, boundary });
}
// 2) المثال الوارد: 47 لعبة = 11 يوماً + يوم 12 (3 متبقية + أول لعبة من الدورة الجديدة)
{
  const eng = new E.Engine({ games: mk(47), epochDay: EPOCH });
  const used = new Set(); for (let d = 0; d < 11; d++) eng.lineup(EPOCH + d).games.forEach((g) => used.add(g));
  const d12 = eng.lineup(EPOCH + 11), c0 = new Set(eng.cycle(0).order), c1 = eng.cycle(1).order;
  const fromC0 = d12.games.filter((g) => c0.has(g) && !used.has(g)), headOfC1 = c1[0];
  check('47 لعبة: 44 خلال 11 يوماً ثم 3 متبقية + لعبة من رأس الدورة الجديدة في اليوم 12', used.size === 44 && fromC0.length === 3 && d12.games.includes(headOfC1) && new Set(d12.games).size === 4, { used: used.size, d12 });
  check('47 لعبة: الدورة الجديدة لا تعيد الترتيب القديم ولا تبدأ بآخر 4', eng.cycle(1).order.join() !== eng.cycle(0).order.join() && !eng.cycle(1).order.slice(0, 4).some((g) => eng.cycle(0).order.slice(-4).includes(g)), eng.cycle(1).order.slice(0, 4));
  const sigs = (o) => { const s = new Set(); for (let i = 0; i + 4 <= o.length; i += 4) s.add(o.slice(i, i + 4).sort().join()); return s; };
  const s0 = sigs(eng.cycle(0).order), s1 = sigs(eng.cycle(1).order); let same = 0; s1.forEach((x) => { if (s0.has(x)) same++; });
  check('47 لعبة: لا مجموعات رباعية مكررة بين الدورتين', same === 0, same);
}
// 3) التنويع: تشكيلة اليوم تفضّل أصنافاً مختلفة متى توفرت
{
  const eng = new E.Engine({ games: mk(40), epochDay: EPOCH }); let diverse = 0, total = 40;
  for (let d = 0; d < total; d++) { const l = eng.lineup(EPOCH + d); if (new Set(l.games.map((g) => eng.cat(g))).size >= 3) diverse++; }
  check('التنويع: ≥ 90% من الأيام فيها 3 أصناف مختلفة فأكثر', diverse / total >= 0.9, diverse + '/' + total);
}
// 4) الثبات: نفس اليوم = نفس التشكيلة مهما كان ترتيب الاستدعاء/الجهاز
{
  const a = new E.Engine({ games: mk(30), epochDay: EPOCH }), b = new E.Engine({ games: mk(30).reverse(), epochDay: EPOCH });
  const la = a.lineup(EPOCH + 17).games.join(), lb2 = b.lineup(EPOCH + 17).games.join(); b.lineup(EPOCH + 3);
  check('الثبات: محرّكان مستقلان وترتيب إدخال مختلف يعطيان نفس تشكيلة اليوم', la === lb2 && a.lineup(EPOCH + 17).games.join() === la, { la, lb2 });
}
// 5) منتصف الليل بتوقيت الرياض (21:00 UTC) والساعة لا تؤثر
{
  const t = Date.UTC(2026, 11, 13, 20, 59, 59), t2 = Date.UTC(2026, 11, 13, 21, 0, 0);
  check('منتصف ليل الرياض: 20:59:59Z يوم، و21:00:00Z اليوم التالي', E.riyadhDay(t2) === E.riyadhDay(t) + 1 && E.riyadhDateString(E.riyadhDay(t2)) === '2026-12-14', [E.riyadhDateString(E.riyadhDay(t)), E.riyadhDateString(E.riyadhDay(t2))]);
  check('موعد التحديث القادم = 21:00 UTC', E.nextChangeMs(t) === t2, [E.nextChangeMs(t), t2]);
}
// 6) إضافة لعبة جديدة: تدخل تلقائياً في أول دورة غير مجمَّدة، وتُستكمل الدورة المجمَّدة بلا فقد
{
  const base = mk(20), frozen = [base.map((g) => g.id)];
  const eng = new E.Engine({ games: base.concat([{ id: 'newgame', cat: 'luck' }]), frozen, epochDay: EPOCH });
  check('إضافة لعبة: لا تُدخَل داخل دورة مجمَّدة جارية (لا فقد ولا تكرار)', !eng.cycle(0).order.includes('newgame') && eng.cycle(0).order.length === 20);
  check('إضافة لعبة: تظهر في الدورة التالية تلقائياً', eng.cycle(1).order.includes('newgame') && eng.cycle(1).order.length === 21);
  let seen = false; for (let d = 0; d < 12; d++) if (eng.lineup(EPOCH + d).games.includes('newgame')) seen = true;
  check('إضافة لعبة: تظهر في إحدى التشكيلات خلال الدورتين الأوليين دون تدخل يدوي', seen || (() => { for (let d = 5; d < 15; d++) if (eng.lineup(EPOCH + d).games.includes('newgame')) return true; return false; })());
}
// 7) تعطيل لعبة: تُؤجَّل (تُستبدل اليوم) وتبقى في الدورة، ولا تتكرر داخل اليوم
{
  const eng0 = new E.Engine({ games: mk(24), epochDay: EPOCH }), day = EPOCH + 2, victim = eng0.lineup(day).games[1];
  const eng = new E.Engine({ games: mk(24), epochDay: EPOCH, disabled: { [victim]: true } }), l = eng.lineup(day);
  check('تعطيل لعبة: تُستبدل بلعبة صالحة ولا تظهر معطّلة', !l.games.includes(victim) && l.games.length === 4 && new Set(l.games).size === 4 && l.deferred.includes(victim), l);
  check('تعطيل لعبة: بقيت ضمن الدورة (لم تُحذف من الترتيب)', eng.cycle(0).order.includes(victim));
}
// 8) تغيير اسم اللعبة (نفس المعرّف) لا يغيّر التوزيع
{
  const a = new E.Engine({ games: mk(30), epochDay: EPOCH }), g2 = mk(30).map((g) => Object.assign({}, g, { name: 'اسم جديد' }));
  const b = new E.Engine({ games: g2, epochDay: EPOCH });
  check('تغيير اسم اللعبة: التوزيع نفسه (المفتاح هو المعرّف)', a.preview(EPOCH, 12).map((x) => x.games.join()).join('/') === b.preview(EPOCH, 12).map((x) => x.games.join()).join('/'));
}
// 9) عدة دورات كبيرة مع إضافات عشوائية: لا استثناءات، وكل يوم 4 ألعاب مختلفة
{
  let bad = null; for (let seed = 1; seed <= 25; seed++) {
    const r = E.rng(seed), N = 9 + Math.floor(r() * 50), games = mk(N), frozen = [games.map((g) => g.id)];
    const eng = new E.Engine({ games: games.concat(mk(Math.floor(r() * 6), 100)), frozen, epochDay: EPOCH });
    try { for (let d = 0; d < 140; d++) { const l = eng.lineup(EPOCH + d); if (new Set(l.games).size !== 4) throw new Error('dup d=' + d + ' N=' + N); } } catch (e) { bad = e.message; break; }
  }
  check('محاكاة 25 دورة عشوائية × 140 يوماً: لا أخطاء ولا تكرار داخل اليوم', !bad, bad);
}
// 10) حالة الدورة
{
  const eng = new E.Engine({ games: mk(47), epochDay: EPOCH }), st = eng.cycleStatus(EPOCH + 5);
  check('حالة الدورة: المستخدم + المتبقي = الكل', st.used + st.remaining === 47 && st.used === 24 && st.dayInCycle === 6, st);
}
const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
