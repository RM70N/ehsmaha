// يختبر مفتاح سلامة النقاط config/scoreIntegrity على مُحاكي Firestore بقواعد المستودع الحقيقية (إصلاح S1/S2):
//   مغلق (الافتراضي) = السلوك القديم حرفياً؛ مفعّل = لا كتابة leaderboards من العملاء (المالك فقط) وحدود لقفزات xp/level.
//   FBEMU=/tmp/fbemu firebase emulators:exec --only firestore --project demo-ehsmaha "node tests/admin-center/rules-score-integrity.test.mjs"
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire((process.env.FBEMU || '/tmp/fbemu') + '/');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, updateDoc } = require('firebase/firestore');
const ROOT = new URL('../../', import.meta.url).pathname;
const RULES = fs.readFileSync(ROOT + 'firestore.rules', 'utf8');
const OWNER = (RULES.match(/token\.email == '([^']+)'/) || [])[1]; // بريد المالك يُقرأ من القواعد نفسها
let pass = 0, fail = 0; const out = [];
const t = async (name, expected, fn) => { try { if (expected === 'ok') await assertSucceeds(fn()); else await assertFails(fn()); pass++; out.push('  ✔ ' + name); } catch (e) { fail++; out.push('  ✘ ' + name + ' — ' + String(e.message || e).slice(0, 140)); } };
if (!OWNER) { console.log('owner email not found in rules'); process.exit(1); }
const env = await initializeTestEnvironment({ projectId: 'demo-ehsmaha', firestore: { host: '127.0.0.1', port: 8085, rules: RULES } });
const A = env.authenticatedContext('uA', { email: 'a@x.test' }).firestore(), B = env.authenticatedContext('uB', { email: 'b@x.test' }).firestore(),
  O = env.authenticatedContext('uO', { email: OWNER }).firestore(), anon = env.unauthenticatedContext().firestore();
await setDoc(doc(A, 'levels/keyA'), { key: 'keyA', username: 'a', xp: 100, level: 2, roundsPlayed: 10, uid: 'uA' });
await setDoc(doc(A, 'leaderboards/streamerX'), { x: 1 });
out.push('— الوضع الافتراضي (لا مستند config/scoreIntegrity): سلوك قديم');
await t('قراءة المفتاح متاحة للجميع', 'ok', () => getDoc(doc(anon, 'config/scoreIntegrity')));
await t('غير المالك لا يكتب المفتاح', 'no', () => setDoc(doc(B, 'config/scoreIntegrity'), { enforce: true }));
await t('مسجّل يكتب لوحة ستريمر (قديم)', 'ok', () => setDoc(doc(B, 'leaderboards/streamerX'), { y: 1 }));
await t('مسجّل يرفع xp بقفزة كبيرة (قديم)', 'ok', () => updateDoc(doc(B, 'levels/keyA'), { xp: 999999 }));
await setDoc(doc(A, 'levels/keyA'), { key: 'keyA', username: 'a', xp: 100, level: 2, roundsPlayed: 10, uid: 'uA' }).catch(() => {});
await t('المالك يضبط enforce=false ثم لا يتغير شيء', 'ok', () => setDoc(doc(O, 'config/scoreIntegrity'), { enforce: false }));
await t('enforce=false: كتابة اللوحة ما زالت تعمل', 'ok', () => setDoc(doc(B, 'leaderboards/streamerX'), { y: 2 }));
out.push('— التفعيل: config/scoreIntegrity {enforce:true}');
await t('المالك يفعّل المفتاح', 'ok', () => setDoc(doc(O, 'config/scoreIntegrity'), { enforce: true }));
await t('S1: مسجّل لا يكتب لوحة فائزين ستريمر', 'no', () => setDoc(doc(B, 'leaderboards/streamerX'), { entries: { uA: { wins: 99999 } } }));
await t('S1: صاحب اللوحة نفسه لا يكتبها من العميل', 'no', () => setDoc(doc(A, 'leaderboards/streamerX'), { y: 3 }));
await t('S1: المالك ما زال يكتب اللوحة', 'ok', () => setDoc(doc(O, 'leaderboards/streamerX'), { y: 4 }));
await t('S1: قراءة اللوحة للمسجّلين تعمل', 'ok', () => getDoc(doc(B, 'leaderboards/streamerX')));
await t('S2: قفزة xp إلى 999999 مرفوضة', 'no', () => updateDoc(doc(B, 'levels/keyA'), { xp: 999999 }));
await t('S2: خفض xp مرفوض', 'no', () => updateDoc(doc(A, 'levels/keyA'), { xp: 5 }));
await t('S2: خفض level مرفوض', 'no', () => updateDoc(doc(A, 'levels/keyA'), { level: 1 }));
await t('S2: قفزة level +50 مرفوضة', 'no', () => updateDoc(doc(A, 'levels/keyA'), { level: 52 }));
await t('S2: قفزة roundsPlayed +500 مرفوضة', 'no', () => updateDoc(doc(A, 'levels/keyA'), { roundsPlayed: 510 }));
await t('S2: زيادة طبيعية (+37 xp، +3 راوند) مقبولة', 'ok', () => updateDoc(doc(A, 'levels/keyA'), { xp: 137, roundsPlayed: 13 }));
await t('S2: إنشاء مستند بـxp ضخم مرفوض', 'no', () => setDoc(doc(B, 'levels/keyNew'), { key: 'keyNew', username: 'b', xp: 900000, level: 1, uid: 'uB' }));
await t('S2: إنشاء مستند جديد طبيعي مقبول', 'ok', () => setDoc(doc(B, 'levels/keyB'), { key: 'keyB', username: 'b', xp: 12, level: 1, roundsPlayed: 1, uid: 'uB' }));
await t('S2: المالك يعدّل xp بحرية (أدوات الإدارة)', 'ok', () => updateDoc(doc(O, 'levels/keyA'), { xp: 5000 }));
await t('إغلاق المفتاح من المالك = رجوع فوري للقديم', 'ok', () => setDoc(doc(O, 'config/scoreIntegrity'), { enforce: false }));
await t('بعد الإغلاق: كتابة اللوحة تعمل من جديد', 'ok', () => setDoc(doc(B, 'leaderboards/streamerX'), { y: 5 }));
await t('نتائج الفوز scoreResults لا يكتبها عميل', 'no', () => setDoc(doc(B, 'scoreResults/abc'), { n: 1 }));
await t('scoreBoardOwners لا يكتبها عميل', 'no', () => setDoc(doc(B, 'scoreBoardOwners/streamerX'), { uid: 'uB' }));
out.forEach((l) => console.log(l)); console.log(pass + ' passed, ' + fail + ' failed'); await env.cleanup(); process.exit(fail ? 1 : 0);
