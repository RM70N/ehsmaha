// قواعد RTDB لمركز إحصائيات الستريمر: الستريمر يقرأ جلساته فقط عبر استعلام uid، ولا يقرأ غيره ولا القائمة كاملة.
//   FBEMU=/tmp/fbemu firebase emulators:exec --only database --project demo-ehsmaha "node tests/admin-center/rules-insights.test.mjs"
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire((process.env.FBEMU || '/tmp/fbemu') + '/');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { ref, set, get, query, orderByChild, equalTo, limitToLast } = require('firebase/database');
const ROOT = new URL('../../', import.meta.url).pathname;
const RULES = fs.readFileSync(ROOT + 'database.rules.json', 'utf8');
const OWNER = (RULES.match(/auth\.token\.email === '([^']+)'/) || [])[1];
let pass = 0, fail = 0;
const ok = async (n, p) => { try { await assertSucceeds(p); pass++; console.log('  ✔', n); } catch (e) { fail++; console.log('  ✘', n, String(e.message || e).slice(0, 140)); } };
const no = async (n, p) => { try { await assertFails(p); pass++; console.log('  ✔ (مرفوض)', n); } catch (e) { fail++; console.log('  ✘ (كان يجب رفضه)', n, String(e.message || e).slice(0, 140)); } };
const env = await initializeTestEnvironment({ projectId: 'demo-ehsmaha', database: { host: '127.0.0.1', port: 9005, rules: RULES } });
const s1 = env.authenticatedContext('str1', { email: 's1@x.com' }).database(), s2 = env.authenticatedContext('str2', { email: 's2@x.com' }).database(),
  own = env.authenticatedContext('own1', { email: OWNER }).database(), anon = env.unauthenticatedContext().database();
await ok('ستريمر 1 يكتب جلسته', set(ref(s1, 'opsSessions/str1_aa'), { uid: 'str1', state: 'ended', start: 1, last: 2, peak: 12, avgP: 7.5, nRounds: 1, nDone: 1 }));
await ok('ستريمر 1 يكتب جولة بها parts', set(ref(s1, 'opsSessions/str1_aa/rounds/1'), { game: 'cr', start: 1, end: 5, state: 'complete', parts: 12 }));
await ok('ستريمر 2 يكتب جلسته', set(ref(s2, 'opsSessions/str2_bb'), { uid: 'str2', state: 'ended', start: 1, last: 2 }));
await ok('ستريمر 1 يقرأ جلساته باستعلام uid', get(query(ref(s1, 'opsSessions'), orderByChild('uid'), equalTo('str1'))));
await ok('... مع limitToLast', get(query(ref(s1, 'opsSessions'), orderByChild('uid'), equalTo('str1'), limitToLast(60))));
const r = await get(query(ref(s1, 'opsSessions'), orderByChild('uid'), equalTo('str1')));
const v = r.val() || {}; if (Object.keys(v).join() === 'str1_aa' && v.str1_aa.peak === 12) { pass++; console.log('  ✔ النتيجة جلسته فقط وفيها الحقول الجديدة'); } else { fail++; console.log('  ✘ نتيجة الاستعلام', JSON.stringify(v).slice(0, 120)); }
await no('ستريمر 1 لا يقرأ جلسات ستريمر 2', get(query(ref(s1, 'opsSessions'), orderByChild('uid'), equalTo('str2'))));
await no('ستريمر 1 لا يقرأ القائمة كاملة', get(ref(s1, 'opsSessions')));
await no('ستريمر 1 لا يقرأ بدون equalTo', get(query(ref(s1, 'opsSessions'), orderByChild('uid'))));
await no('ستريمر 1 لا يقرأ بترتيب آخر', get(query(ref(s1, 'opsSessions'), orderByChild('last'), equalTo(2))));
await no('ستريمر 1 لا يقرأ جلسة ستريمر 2 مباشرة', get(ref(s1, 'opsSessions/str2_bb')));
await no('زائر غير مسجّل لا يقرأ', get(query(ref(anon, 'opsSessions'), orderByChild('uid'), equalTo('str1'))));
await no('ستريمر 1 لا يكتب على جلسة ستريمر 2', set(ref(s1, 'opsSessions/str2_bb/peak'), 999));
await ok('المالك يقرأ كل الجلسات', get(ref(own, 'opsSessions')));
await no('ستريمر 1 لا يقرأ opsEvents', get(ref(s1, 'opsEvents')));
console.log(pass + ' passed, ' + fail + ' failed'); await env.cleanup(); process.exit(fail ? 1 : 0);
