// يوثّق الوضع الحالي لقواعد النقاط/المستويات على المُحاكي (لا يغيّر القواعد): ما يُرفض وما يُقبل فعلاً.
// الحالات التي تُقبل رغم أنها غير مرغوبة مصنّفة «ثغرة معروفة» وتُنفَّذ كتحقق من الواقع، لا كتصديق على سلامتها.
//   FBEMU=/tmp/fbemu firebase emulators:exec --only firestore --project demo-ehsmaha "node tests/admin-center/rules-scores.test.mjs"
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire((process.env.FBEMU || '/tmp/fbemu') + '/');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, updateDoc, deleteDoc } = require('firebase/firestore');
const ROOT = new URL('../../', import.meta.url).pathname;
let pass = 0, fail = 0; const out = [];
const t = async (name, expected, fn) => { try { if (expected === 'ok') await assertSucceeds(fn()); else await assertFails(fn()); pass++; out.push('  ✔ ' + name); } catch (e) { fail++; out.push('  ✘ ' + name + ' — ' + String(e.message || e).slice(0, 120)); } };
const env = await initializeTestEnvironment({ projectId: 'demo-ehsmaha', firestore: { host: '127.0.0.1', port: 8085, rules: fs.readFileSync(ROOT + 'firestore.rules', 'utf8') } });
const A = env.authenticatedContext('uA', { email: 'a@x.test' }).firestore(), B = env.authenticatedContext('uB', { email: 'b@x.test' }).firestore(), anon = env.unauthenticatedContext().firestore();
// بذر البيانات عبر القواعد نفسها (بلا تعطيلها): مستخدم A ينشئ مستنداته
await setDoc(doc(A, 'users/uA'), { username: 'a' }); await setDoc(doc(A, 'leaderboards/streamerX'), { x: 1 }); await setDoc(doc(A, 'levels/keyA'), { key: 'keyA', username: 'a', xp: 10, level: 1, uid: 'uA' });
// ---- ما يُرفض (سليم)
await t('زائر غير مسجّل لا يكتب لوحة الفائزين', 'no', () => setDoc(doc(anon, 'leaderboards/streamerX'), { x: 2 }));
await t('زائر غير مسجّل لا يقرأ لوحة الفائزين', 'no', () => getDoc(doc(anon, 'leaderboards/streamerX')));
await t('لاعب لا يعدّل مستند مستخدم آخر', 'no', () => updateDoc(doc(B, 'users/uA'), { username: 'hacked' }));
await t('لاعب لا يحذف مستند مستخدم', 'no', () => deleteDoc(doc(A, 'users/uA')));
await t('xp سالب مرفوض بالشكل', 'no', () => setDoc(doc(A, 'levels/keyNew'), { key: 'keyNew', username: 'a', xp: -5, level: 1, uid: 'uA' }));
// ---- ثغرات معروفة: تُقبل اليوم (نقاط/مستويات يكتبها العميل)
await t('[ثغرة في الوضع الافتراضي؛ تُسدّ بتفعيل scoreIntegrity] أي مسجّل يعدّل لوحة فائزين ستريمر آخر', 'ok', () => setDoc(doc(B, 'leaderboards/streamerX'), { entries: { uA: { wins: 99999 } } }));
await t('[ثغرة في الوضع الافتراضي؛ تُسدّ بتفعيل scoreIntegrity] أي مسجّل يرفع xp مستوى لاعب آخر (لا ربط بالـuid)', 'ok', () => updateDoc(doc(B, 'levels/keyA'), { xp: 999999 }));
out.forEach((l) => console.log(l)); console.log(pass + ' passed, ' + fail + ' failed'); await env.cleanup(); process.exit(fail ? 1 : 0);
