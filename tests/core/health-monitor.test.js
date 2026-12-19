'use strict';
// مراقبة الأخطاء: تنظيف البيانات الحساسة، التجميع، حد المعدل، ومنع الإغراق.   node tests/core/health-monitor.test.js
const H = require('../../shared/health-monitor.js')(undefined);
const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };

const dirty = 'فشل https://x.com/api/user?token=abc123secret&u=1 للمستخدم user@example.com Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.aaaa.bbbb key=ABCDEF0123456789ABCDEF0123456789ABCDEF 123456789012';
const clean = H.scrub(dirty, 400);
check('إزالة الاستعلام من الروابط', !/token=abc123secret|\?/.test(clean), clean);
check('إزالة البريد', !/user@example\.com/.test(clean), clean);
check('إزالة Bearer', !/eyJhbGci/.test(clean), clean);
check('إزالة المعرّفات الطويلة والأرقام الطويلة', !/ABCDEF0123456789ABCDEF0123456789ABCDEF|123456789012/.test(clean), clean);
check('قص الطول', H.scrub('كلمة '.repeat(300), 200).length === 200);
check('stackTop: 4 أسطر كحد أقصى ومنظّفة', H.stackTop('Error: a\n at f (https://e.com/a.js?t=1:1:1)\n at g\n at h\n at i\n at j').split(' | ').length === 4 && !/\?t=1/.test(H.stackTop('Error: a\n at f (https://e.com/a.js?t=1:1:1)')));
check('بصمة ثابتة لنفس الخطأ ومختلفة لخطأ آخر', H.fingerprint('js_error', 'boom', 'E\n at a') === H.fingerprint('js_error', 'boom', 'E\n at a') && H.fingerprint('js_error', 'boom', 'E\n at a') !== H.fingerprint('js_error', 'other', 'E\n at a'));

let t = 0; const col = H.createCollector({ now: () => t, minGap: 60000, maxWrites: 3, maxFps: 5 });
for (let i = 0; i < 1000; i++) col.add({ level: 'ERROR', type: 'js_error', msg: 'same error', stack: 'E\n at x' });
check('ألف تكرار = بصمة واحدة بعدّاد', col.stats().fingerprints === 1 && col._fps[Object.keys(col._fps)[0]].n === 1000);
let due = col.due(); check('بصمة واحدة مستحقة للكتابة', due.length === 1);
const d1 = col.mark(due[0]); check('الدفعة الأولى تحمل 1000', d1 === 1000, d1);
col.add({ level: 'ERROR', type: 'js_error', msg: 'same error', stack: 'E\n at x' }); check('لا كتابة قبل مرور الحد الأدنى (60ث)', col.due().length === 0);
t += 61000; due = col.due(); check('بعد 61ث تُكتب الزيادة فقط (1)', due.length === 1 && col.mark(due[0]) === 1);
for (let i = 0; i < 20; i++) col.add({ level: 'WARNING', type: 'w', msg: 'distinct ' + i, stack: 'E\n at y' + i });
check('حد أقصى لعدد البصمات المختلفة (5) والباقي يُحصى كمُسقَط', col.stats().fingerprints === 5 && col.stats().dropped >= 16, col.stats());
t += 61000; check('حد الكتابات بالدقيقة (3)', col.due().length <= 3, col.due().length);
const e = col.add({ level: 'INFO', type: 'js_error', msg: 'same error', stack: 'E\n at x' }); const e2 = col.add({ level: 'SECURITY', type: 'js_error', msg: 'same error', stack: 'E\n at x' });
check('المستوى يرتقي إلى الأخطر عند التكرار', e2.level === 'SECURITY');
check('المستويات الخمسة معرّفة', H.LEVELS.join() === 'INFO,WARNING,ERROR,CRITICAL,SECURITY');
check('الاحتفاظ 14 يوماً ومسار القواعد القائم', H.RETENTION_DAYS === 14 && H.PATH === 'fsMirror/clientErrorLog/');
const ok = res.filter(Boolean).length; console.log(ok + '/' + res.length + ' passed'); process.exit(ok === res.length ? 0 : 1);
