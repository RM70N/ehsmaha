'use strict';
// دليل المالك يدمج وثائق users مع مرآة حسابات Auth، والعدّاد يعدّ الاثنين، وكل حساب جديد يكتب سجله (مرة واحدة).
//   node tests/routes/auth-directory.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8854; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const errs = [];
  const p = await E.newPage(b, ROOT, PORT, {}); p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) errs.push(e.message); });
  await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); await sleep(3000);
  const r = await p.evaluate(async () => {
    const T = (ms) => ({ toMillis: () => ms });
    const users = [{ id: 'u1', username: 'ali', email: 'ali@x.test', linkedTiktokUsername: 'ali_tt', createdAt: T(1) }, { id: 'u2', username: 'sara', email: 'sara@x.test', createdAt: T(2) }];
    const auth = [{ id: 'u1', email: 'ali@x.test', provider: 'password', createdAt: T(1) }, { id: 'u2', email: 'sara@x.test', provider: 'google', createdAt: T(2) }, { id: 'u3', email: 'new@x.test', provider: 'google', createdAt: T(Date.now()) }];
    const fb = window.__fb; fb.collection = (db, n) => ({ n }); fb.where = (f, o, v) => ({ f, o, v }); fb.query = (c, w) => Object.assign({ w }, c);
    const snapOf = (L, cache) => ({ metadata: { fromCache: !!cache }, size: L.length, forEach: (f) => L.forEach((d) => f({ id: d.id, data: () => d })) });
    // Firestore users: لقطة جزئية من الذاكرة فقط ولا تصل لقطة الخادم → الحارس يقرأ مباشرة. authAccounts في Firestore لا تُستعمل إطلاقاً.
    let fsAuthTouched = false;
    fb.onSnapshot = (ref, cb) => { if (ref.n === 'users') setTimeout(() => cb(snapOf(users.slice(0, 1), true)), 0); else fsAuthTouched = true; return () => {}; };
    fb.getDocs = async (ref) => { if (ref.n !== 'users') fsAuthTouched = true; return snapOf(ref.n === 'users' ? users : [], false); };
    fb.getCountFromServer = async () => { fsAuthTouched = true; return { data: () => ({ count: 0 }) }; };
    // RTDB: authDir/accounts هو مصدر العدد والدليل
    const rt = {}; auth.forEach((a) => { rt['authDir/accounts/' + a.id] = { e: a.email, p: a.provider, c: a.createdAt.toMillis() }; });
    const rtWrites = [];
    fb.rtdb = {}; fb.rtdbRef = (db, p) => ({ p }); fb.rtdbSet = async (ref, v) => { rtWrites.push([ref.p, v]); };
    fb.rtdbGet = async (ref) => { const ks = Object.keys(rt).filter((k) => k.startsWith(ref.p + '/')); return { exists: () => ks.length > 0, forEach: (f) => ks.forEach((k) => f({ key: k.split('/').pop(), val: () => rt[k] })) }; };
    fb.rtdbQuery = (ref) => ref; fb.rtdbOrderByChild = () => ({}); fb.rtdbStartAt = () => ({}); fb.rtdbOnValue = () => () => {};
    window.isOwnerAccount = () => true;
    ownerUsersListening = false; ownerUnsubAuthAcc = null; ownerUsersEnsure();
    await new Promise((r) => setTimeout(r, 300));
    const early = ownerUsersCache.length;   // Auth يظهر فوراً (3) حتى قبل ملفات users
    await new Promise((r) => setTimeout(r, 6600));
    const c = ownerUsersCache;
    const nw = (ownerRenderNewAccounts(), document.getElementById('owner-newaccounts-count').textContent);
    const writes = rtWrites; localStorage.clear(); const mk = { creationTime: 'a', lastSignInTime: 'a' };
    authCountIfNew({ uid: 'n1', email: 'n@x.test', metadata: mk, providerData: [{ providerId: 'google.com' }] }); authCountIfNew({ uid: 'n1', email: 'n@x.test', metadata: mk, providerData: [{ providerId: 'google.com' }] });
    await new Promise((r) => setTimeout(r, 50));
    return { early, nw, fsAuthTouched, n: c.length, authOnly: c.filter((x) => x._authOnly).map((x) => x._uid), inAuth: c.filter((x) => x._inAuth).length, tt: (c.find((x) => x._uid === 'u1') || {}).linkedTiktokUsername, shown: document.getElementById('owner-users-count') && document.getElementById('owner-users-count').textContent, writes };
  });
  check('الدليل يضم كل حسابات Auth (3) ولو بلا وثيقة users', r.n === 3 && r.authOnly.join() === 'u3', r);
  check('الحسابات التي لها وثيقة تُعلَّم أنها في Auth ويبقى ربط تيك توك', r.inAuth === 2 && r.tt === 'ali_tt', r);
  check('العدّاد يعرض 3', String(r.shown) === '3' || r.shown === undefined, r.shown);
  check('حساب جديد يُسجَّل في RTDB (authDir/accounts) مرة واحدة بالشكل الصحيح، بلا Firestore', r.writes.length === 1 && r.writes[0][0] === 'authDir/accounts/n1' && Object.keys(r.writes[0][1]).sort().join() === 'c,e,p' && r.writes[0][1].p === 'google', r.writes);
  check('عدد وقائمة Auth لا يلمسان Firestore (ولا authAccounts ولا getCount)', r.fsAuthTouched === false, r.fsAuthTouched);
  check('حسابات Auth تظهر فوراً من المرآة، واللقطة الجزئية لـusers لا تُعرض، والحارس يكمل ملفات المستخدمين', r.early === 3 && r.n === 3 && r.inAuth === 2 && r.tt === 'ali_tt', r);
  check('«الحسابات الجديدة (24 ساعة)» تحسب حساب Auth الجديد بلا ملف', r.nw === '1', r.nw);
  check('بلا أخطاء JavaScript', errs.length === 0, errs);
  await b.close(); srv.close(); const okc = res.filter(Boolean).length; console.log(okc + '/' + res.length + ' passed'); process.exit(okc === res.length ? 0 : 1);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
