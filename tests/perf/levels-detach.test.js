'use strict';
/* مستمع levels الحيّ يُغلق خارج صفحة المستويات/التبويبة المخفية ويبقى داخلها، والتعطيل يعمل. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = require('../lib/index-source.js');
const text = typeof src === 'function' ? src() : (src.read ? src.read() : String(src));
const m = text.match(/function levelsMaybeDetach\(\) \{[\s\S]*?\n\}\n/);
let pass = 0, fail = 0; const ok = (n, c) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n); };
ok('الدالة موجودة في المصدر', !!m);
function run(active, hidden, keep) {
  let closed = 0; const ls = { getItem: (k) => (k === 'ehs_levels_keepalive' && keep ? '1' : null) };
  const ctx = { levelsUnsub: () => { closed++; }, localStorage: ls, document: { hidden, getElementById: () => ({ classList: { contains: () => active } }) } };
  vm.createContext(ctx); vm.runInContext(m[0] + ';this.f=levelsMaybeDetach;', ctx); ctx.f();
  return { closed, unsubNull: ctx.levelsUnsub === null };
}
let r = run(true, false, false); ok('داخل الصفحة والتبويبة ظاهرة: يبقى', r.closed === 0 && !r.unsubNull);
r = run(false, false, false); ok('خارج الصفحة: يُغلق مرة واحدة', r.closed === 1 && r.unsubNull);
r = run(true, true, false); ok('تبويبة مخفية: يُغلق', r.closed === 1 && r.unsubNull);
r = run(false, false, true); ok('ehs_levels_keepalive=1: لا يُغلق', r.closed === 0 && !r.unsubNull);
console.log(pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
