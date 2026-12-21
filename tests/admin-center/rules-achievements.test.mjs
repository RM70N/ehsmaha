// قواعد الإنجازات على مُحاكي Firestore بالقواعد الفعلية: التحقق من الشرط بالقواعد نفسها، منع التكرار، المنح الإداري، الخصوصية.
//   FBEMU=/tmp/fbemu firebase emulators:exec --only firestore --project demo-ehsmaha "node tests/admin-center/rules-achievements.test.mjs"
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire((process.env.FBEMU || '/tmp/fbemu') + '/');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, updateDoc, deleteDoc, serverTimestamp, collection, getDocs } = require('firebase/firestore');
const ROOT = new URL('../../', import.meta.url).pathname;
const RULES = fs.readFileSync(ROOT + 'firestore.rules', 'utf8');
const OWNER = (RULES.match(/token\.email == '([^']+)'/) || [])[1];
let pass = 0, fail = 0;
const ok = async (n, p) => { try { await assertSucceeds(p); pass++; console.log('  ✔', n); } catch (e) { fail++; console.log('  ✘', n, String(e.message || e).slice(0, 150)); } };
const no = async (n, p) => { try { await assertFails(p); pass++; console.log('  ✔ (مرفوض)', n); } catch (e) { fail++; console.log('  ✘ (كان يجب رفضه)', n, String(e.message || e).slice(0, 150)); } };
const env = await initializeTestEnvironment({ projectId: 'demo-ehsmaha', firestore: { host: '127.0.0.1', port: 8085, rules: RULES } });
const O = env.authenticatedContext('own1', { email: OWNER }).firestore(), A = env.authenticatedContext('uA', { email: 'a@x.test' }).firestore(),
  B = env.authenticatedContext('uB', { email: 'b@x.test' }).firestore(), anon = env.unauthenticatedContext().firestore();
const def = (id, type, n, extra = {}) => Object.assign({ id, name: 'اسم ' + id, desc: 'وصف ' + id, icon: 'b-lvl5', cat: 'start', cond: { type, n }, ver: 1, active: true, order: 1, reward: null, updatedAt: serverTimestamp() }, extra);
const earned = (id, extra = {}) => Object.assign({ id, at: serverTimestamp(), v: 1, src: 'auto', key: 'a' }, extra);
const E = (db, uid, id) => doc(db, 'userAchievements/' + uid + '/earned/' + id);

console.log('— تعريفات الإنجازات');
await ok('الجميع يقرؤون التعريفات (حتى الزائر)', getDoc(doc(anon, 'achievementDefs/none')));
await no('غير المالك لا يكتب تعريفاً', setDoc(doc(A, 'achievementDefs/lvl5'), def('lvl5', 'level', 5)));
await no('المالك: اسم أطول من 40', setDoc(doc(O, 'achievementDefs/bad1'), def('bad1', 'level', 5, { name: 'x'.repeat(41) })));
await no('المالك: نوع شرط غير معروف', setDoc(doc(O, 'achievementDefs/bad2'), def('bad2', 'magic', 5)));
await no('المالك: مكافأة غير لقب', setDoc(doc(O, 'achievementDefs/bad3'), def('bad3', 'level', 5, { reward: { type: 'coins', text: '100' } })));
await no('المالك: حقل زائد', setDoc(doc(O, 'achievementDefs/bad4'), Object.assign(def('bad4', 'level', 5), { hack: 1 })));
await no('المالك: المعرّف لا يطابق المسار', setDoc(doc(O, 'achievementDefs/bad5'), def('other', 'level', 5)));
for (const [id, t, n, ex] of [['lvl5', 'level', 5], ['lvl10', 'level', 10], ['rounds10', 'rounds', 10], ['games3', 'games', 3], ['frames1', 'frames', 1], ['wins1', 'wins', 1], ['solo5', 'solowins', 5], ['creator', 'admin', 0, { cat: 'creator', reward: { type: 'title', text: 'مبدع' } }], ['old', 'level', 1, { active: false }]])
  await ok('المالك ينشئ تعريف ' + id, setDoc(doc(O, 'achievementDefs/' + id), def(id, t, n, ex || {})));
// بيانات اللاعب A (تُزرع بصلاحية المالك: levels/playerStats/users)
await ok('زرع: users/uA', setDoc(doc(A, 'users/uA'), { username: 'A', usernameLower: 'a', linkedTiktokUsername: 'a_tt' }));
await ok('زرع: levels/a (فل 6، 12 راوند، 3 ألعاب، إطار)', setDoc(doc(O, 'levels/a'), { key: 'a', xp: 700, level: 6, roundsPlayed: 12, gamesPlayCount: { cr: 1, ev: 2, xo: 1 }, ownedFrames: ['f1'], levelFrames: ['f1'] }));
await ok('زرع: levels/a_tt (فل 12)', setDoc(doc(O, 'levels/a_tt'), { key: 'a_tt', xp: 5000, level: 12, roundsPlayed: 3 }));
await ok('زرع: levels/b (فل 20)', setDoc(doc(O, 'levels/b'), { key: 'b', xp: 9000, level: 20, roundsPlayed: 99 }));

console.log('— تسجيل الإنجاز الذاتي (التحقق بالقواعد)');
await ok('A يسجّل lvl5 (فل 6 ≥ 5)', setDoc(E(A, 'uA', 'lvl5'), earned('lvl5')));
await no('A لا يكرر نفس الإنجاز (لا تحديث)', setDoc(E(A, 'uA', 'lvl5'), earned('lvl5')));
await no('A لا يعدّل إنجازه المسجّل', updateDoc(E(A, 'uA', 'lvl5'), { v: 2 }));
await no('A لا يحذف إنجازه', deleteDoc(E(A, 'uA', 'lvl5')));
await ok('A يسجّل rounds10 (12 ≥ 10)', setDoc(E(A, 'uA', 'rounds10'), earned('rounds10')));
await ok('A يسجّل games3 (3 ألعاب)', setDoc(E(A, 'uA', 'games3'), earned('games3')));
await ok('A يسجّل frames1 (إطار واحد)', setDoc(E(A, 'uA', 'frames1'), earned('frames1')));
await no('A لا يسجّل lvl10 (فل 6)', setDoc(E(A, 'uA', 'lvl10'), earned('lvl10')));
await ok('A يسجّل lvl10 بمفتاح تيك توك المربوط (فل 12)', setDoc(E(A, 'uA', 'lvl10'), earned('lvl10', { key: 'a_tt' })));
await no('A لا يستعمل مفتاح لاعب آخر (فل 20)', setDoc(E(A, 'uA', 'lvl30x'), earned('lvl30x', { key: 'b' })));
await no('بلا تعريف مسجّل: لا إنجاز', setDoc(E(A, 'uA', 'nodef'), earned('nodef')));
await no('تعريف معطّل: لا إنجاز جديد', setDoc(E(A, 'uA', 'old'), earned('old')));
await no('wins1 بلا playerStats', setDoc(E(A, 'uA', 'wins1'), earned('wins1')));
await no('solo5 بلا عدّاد', setDoc(E(A, 'uA', 'solo5'), earned('solo5')));
await no('نسخة شرط خاطئة (v)', setDoc(E(B, 'uB', 'lvl5'), earned('lvl5', { v: 7, key: 'b' })));
await no('وقت غير خادمي', setDoc(E(A, 'uA', 'wins1'), earned('wins1', { at: 123 })));
await no('حقل زائد', setDoc(E(A, 'uA', 'wins1'), earned('wins1', { xp: 9999 })));
await no('إنجاز إداري لا يُسجَّل ذاتياً', setDoc(E(A, 'uA', 'creator'), earned('creator')));
await no('A لا يمنح نفسه src=admin', setDoc(E(A, 'uA', 'creator'), earned('creator', { src: 'admin', by: 'uA' })));
await no('A لا يكتب في إنجازات B', setDoc(E(A, 'uB', 'lvl5'), earned('lvl5')));
await no('B (لا users/uB) لا يسجّل', setDoc(E(B, 'uB', 'lvl5'), earned('lvl5', { key: 'b' })));

console.log('— عدّاد الانتصارات playerStats');
await ok('A يكتب عدّاد انتصاراته 3', setDoc(doc(A, 'playerStats/a'), { key: 'a', wins: 3, updatedAt: serverTimestamp() }));
await no('زيادة كبيرة (+25) مرفوضة', setDoc(doc(A, 'playerStats/a'), { key: 'a', wins: 28, updatedAt: serverTimestamp() }));
await no('إنقاص مرفوض', setDoc(doc(A, 'playerStats/a'), { key: 'a', wins: 1, updatedAt: serverTimestamp() }));
await ok('زيادة صغيرة (+2) مقبولة', setDoc(doc(A, 'playerStats/a'), { key: 'a', wins: 5, updatedAt: serverTimestamp() }));
await no('حقل زائد مرفوض', setDoc(doc(A, 'playerStats/a'), { key: 'a', wins: 6, xp: 1, updatedAt: serverTimestamp() }));
await no('زائر لا يكتب', setDoc(doc(anon, 'playerStats/zz'), { key: 'zz', wins: 1, updatedAt: serverTimestamp() }));
await ok('A يسجّل wins1 بعد وجود العدّاد', setDoc(E(A, 'uA', 'wins1'), earned('wins1')));
await ok('A يحدّث عدّاد الفردي ذاتياً (users.soloWinCount)', updateDoc(doc(A, 'users/uA'), { soloWinCount: 5 }));
await ok('A يسجّل solo5 (العدّاد الذاتي — ثقة أقل موثّقة)', setDoc(E(A, 'uA', 'solo5'), earned('solo5')));

console.log('— المنح الإداري والخصوصية');
await ok('المالك يمنح creator لـA بحقل by وسجل تدقيق', setDoc(E(O, 'uA', 'creator'), { id: 'creator', at: serverTimestamp(), v: 1, src: 'admin', by: 'own1' }));
await no('المالك لا يمنح إنجازاً غير إداري', setDoc(E(O, 'uB', 'lvl5'), { id: 'lvl5', at: serverTimestamp(), v: 1, src: 'admin', by: 'own1' }));
await no('المالك لا ينتحل by لغيره', setDoc(E(O, 'uB', 'creator'), { id: 'creator', at: serverTimestamp(), v: 1, src: 'admin', by: 'uA' }));
await ok('A يقرأ إنجازاته', getDocs(collection(A, 'userAchievements/uA/earned')));
await no('B لا يقرأ إنجازات A', getDocs(collection(B, 'userAchievements/uA/earned')));
await no('B لا يقرأ إنجاز A مباشرة', getDoc(E(B, 'uA', 'lvl5')));
await no('زائر لا يقرأ', getDocs(collection(anon, 'userAchievements/uA/earned')));
await ok('المالك يقرأ إنجازات أي لاعب', getDocs(collection(O, 'userAchievements/uA/earned')));
await ok('تعطيل تعريف (active=false) لا يمسّ المكتسب: المالك يعدّل التعريف', setDoc(doc(O, 'achievementDefs/lvl5'), def('lvl5', 'level', 5, { active: false })));
await ok('الإنجاز المكتسب lvl5 ما زال مقروءاً بعد التعطيل', getDoc(E(A, 'uA', 'lvl5')));
console.log(pass + ' passed, ' + fail + ' failed'); await env.cleanup(); process.exit(fail ? 1 : 0);
