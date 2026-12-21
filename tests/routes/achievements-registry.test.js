'use strict';
/* سجل الإنجازات: لا انجراف عن نظام الأوسمة الحالي في الملف الشخصي، ومنطق التقدم/الفعّال/التحقق. node tests/routes/achievements-registry.test.js */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const A = require(path.join(ROOT, 'shared/achievements.js'));
let pass = 0, fail = 0; const ok = (n, c, d) => { c ? pass++ : (fail++, console.log('FAIL ' + n + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 200) : ''))); if (c) console.log('PASS ' + n); };
// 1) تطابق الأوسمة الـ12 الحالية بالملف الشخصي حرفياً (المعرّف/الاسم/الوصف/الأيقونة/العتبة)
const prof = fs.readFileSync(path.join(ROOT, 'profile/profile.js'), 'utf8');
const rows = [...prof.matchAll(/\{ id: '([a-z0-9]+)', name: '([^']+)', icon: '([^']+)', desc: '([^']+)', check: \(d\) => d\.(\w+) >= (\d+) \}/g)].map((m) => ({ id: m[1], name: m[2], icon: m[3], desc: m[4], field: m[5], n: +m[6] }));
ok('وُجد 12 وساماً في الملف الشخصي', rows.length === 12, rows.length);
const FIELD = { level: 'level', roundsPlayed: 'rounds', soloWinCount: 'solowins', ownedFramesCount: 'frames', gamesVariety: 'games' };
rows.forEach((r) => { const d = A.DEFAULTS.find((x) => x.id === r.id); ok('وسام ' + r.id + ' موجود بنفس الاسم/الوصف/الأيقونة/الشرط', d && d.name === r.name && d.desc === r.desc && d.icon === r.icon && d.cond.type === FIELD[r.field] && d.cond.n === r.n, [d, r]); });
// 2) كل أيقونة لها رمز في الأيقونات الموجودة بالموقع
const shell = fs.readFileSync(path.join(ROOT, 'app/shell.html'), 'utf8');
A.DEFAULTS.forEach((d) => ok('أيقونة ' + d.id + ' (' + d.icon + ') موجودة', shell.includes('id="pf-' + d.icon + '"')));
ok('معرّفات فريدة وترتيب متسلسل', new Set(A.DEFAULTS.map((d) => d.id)).size === A.DEFAULTS.length && A.DEFAULTS.every((d, i) => d.order === i + 1));
ok('كل افتراضي يمرّ فحص الشكل (نفس شرط القواعد)', A.DEFAULTS.every((d) => A.validateDef(d).length === 0), A.DEFAULTS.map((d) => A.validateDef(d)).filter((e) => e.length));
ok('كل تصنيف مستعمل معرّف', A.DEFAULTS.every((d) => A.CATS.some((c) => c.id === d.cat)));
// 3) المقاييس والتقدم
const data = { level: 12, roundsPlayed: 55, gamesPlayCount: { a: 2, b: 1, c: 0 }, ownedFrames: ['x'], wins: 3, soloWinCount: 4 };
ok('المقاييس: games يتجاهل المعدود صفراً', A.metric('games', data) === 2 && A.metric('level', data) === 12 && A.metric('rounds', data) === 55 && A.metric('frames', data) === 1 && A.metric('wins', data) === 3 && A.metric('solowins', data) === 4);
const d10 = A.DEFAULTS.find((d) => d.id === 'lvl10'), g8 = A.DEFAULTS.find((d) => d.id === 'games8');
ok('تقدم مكتمل ونسبة جزئية', A.progress(d10, data).done && A.progress(g8, data).pct === 25 && !A.progress(g8, data).done);
ok('بيانات فارغة: صفر بلا انهيار', A.progress(g8, {}).cur === 0 && A.progress(d10, null).cur === 1);
ok('إنجاز إداري لا يُحتسب تلقائياً أبداً', !A.eligible(A.DEFAULTS.find((d) => d.id === 'creator'), { level: 99 }) && A.progress(A.DEFAULTS.find((d) => d.id === 'creator'), {}).manual === true);
ok('eligible تحترم active=false', !A.eligible(Object.assign({}, d10, { active: false }), data));
// 4) الفعّال: دمج تعديلات المالك
const eff = A.effective({ lvl10: { name: 'نشيط جداً', active: false }, custom1: { name: 'جديد', desc: 'د', icon: 'b-lvl5', cat: 'start', cond: { type: 'rounds', n: 7 }, ver: 1, active: true, order: 99 } });
ok('تعديل المالك يغلب الافتراضي ويُعلَّم seeded', eff.find((d) => d.id === 'lvl10').name === 'نشيط جداً' && eff.find((d) => d.id === 'lvl10').seeded && eff.find((d) => d.id === 'lvl10').active === false);
ok('الافتراضيات غير المعدّلة seeded=false (لم تُفعَّل بعد)', eff.find((d) => d.id === 'lvl5').seeded === false);
ok('إنجاز جديد من المالك يظهر ببنيته', eff.find((d) => d.id === 'custom1') && eff.find((d) => d.id === 'custom1').cond.n === 7 && !eff.find((d) => d.id === 'custom1').builtin);
ok('الدمج لا يعدّل الافتراضيات الأصلية (لا آثار جانبية)', A.DEFAULTS.find((d) => d.id === 'lvl10').name === 'لاعب نشيط' && A.DEFAULTS.find((d) => d.id === 'lvl10').active === true);
// 5) التحقق من تعريف المالك
ok('تعريف سليم', A.validateDef({ id: 'my_one', name: 'ن', desc: 'و', icon: 'b-lvl5', cat: 'start', cond: { type: 'rounds', n: 3 } }).length === 0);
ok('تعريف مرفوض: معرّف/شرط/مكافأة/أيقونة', A.validateDef({ id: 'Bad Id', name: '', desc: '', icon: 'x', cat: 'zz', cond: { type: 'magic', n: 0 }, reward: { type: 'coins', text: 'x' } }).length >= 6);
console.log(pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
