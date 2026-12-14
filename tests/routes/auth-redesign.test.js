'use strict';
// تصميم الدخول/التسجيل/اختيار اليوزر الجديد: الوظائف الحقيقية سليمة + الحفظ (Firebase وهمي، بيانات مصطنعة).
//   node tests/routes/auth-redesign.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8851;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  // الفايربيس الوهمي يعيد رقماً من increment فيكسر غلاف fs-failover (قيد في أداة الاختبار لا في التطبيق)
  const open = async (w, db) => { const p = await E.newPage(b, ROOT, PORT, { user: false, db, viewport: { width: w || 1280, height: 900 } }); await p.addInitScript(() => { window.__fakeRich = true; }); await p.goto(base + '/', { waitUntil: 'load' }); await sleep(2500); await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); show('auth'); fb.increment = () => ({}); }); await sleep(800); return p; };
  const st = (p, id) => p.evaluate((i) => { const e = document.getElementById(i); return e ? { cls: e.className, txt: e.textContent.trim(), icon: !!e.querySelector('svg') } : null; }, id);
  const vis = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); const c = e && getComputedStyle(e); return !!e && c.display !== 'none' && c.visibility !== 'hidden' && e.offsetWidth > 0 && e.offsetHeight > 0; }, sel);

  // 1) البنية + عدم تكرار المعرّفات + الدوال الحقيقية موجودة
  let p = await open(1280);
  const s = await p.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); const d = ids.filter((x, i) => ids.indexOf(x) !== i); return { dup: [...new Set(d)], fns: ['authHandleLogin', 'authHandleSignup', 'authForgotPassword', 'authGoogleSignIn', 'authHandleChooseUsername', 'chooseUsernameBack', 'authSwitchTab', 'authSetStatus'].map((f) => typeof window[f] === 'function'), onsubmit: ['auth-form-login', 'auth-form-signup', 'cu-form'].map((i) => (document.getElementById(i).getAttribute('onsubmit') || '')) }; });
  check('لا معرّفات مكررة في الصفحة', s.dup.length === 0, s.dup);
  check('كل دوال المصادقة الحقيقية موجودة', s.fns.every(Boolean), s.fns);
  check('النماذج مربوطة بالمعالجات الحقيقية', /authHandleLogin/.test(s.onsubmit[0]) && /authHandleSignup/.test(s.onsubmit[1]) && /authHandleChooseUsername/.test(s.onsubmit[2]), s.onsubmit);
  check('تبويب الدخول ظاهر افتراضياً', await vis(p, '#auth-form-login') && !(await vis(p, '#auth-form-signup')));
  await p.click('#auth-tab-signup'); await sleep(400);
  check('تبديل التبويب لإنشاء حساب', await vis(p, '#auth-form-signup') && !(await vis(p, '#auth-form-login')));
  await p.click('#auth-tab-login'); await sleep(400);
  check('الرجوع لتبويب الدخول', await vis(p, '#auth-form-login'));

  // 2) تسجيل دخول: حقول فارغة / إيميل غير مسجل
  await p.evaluate(() => { window.__calls = []; const o = fb.signInWithEmailAndPassword; fb.signInWithEmailAndPassword = async (...a) => { window.__calls.push(['signin', a[1], a[2]]); throw Object.assign(new Error('x'), { code: 'auth/invalid-credential' }); }; });
  await p.click('#auth-login-btn'); await sleep(600);
  let r = await st(p, 'auth-status'); check('دخول بحقول فارغة: رسالة خطأ بأيقونة', r && /err/.test(r.cls) && r.txt.length > 3 && r.icon, r);
  await p.fill('#auth-login-id', 'a@b.com'); await p.fill('#auth-login-pass', 'wrongpass1'); await p.click('#auth-login-btn'); await sleep(1500);
  const calls = await p.evaluate(() => window.__calls); r = await st(p, 'auth-status');
  check('دخول: استُدعي signInWithEmailAndPassword الحقيقي بالقيم المدخلة', calls.some((c) => c[0] === 'signin' && c[1] === 'a@b.com' && c[2] === 'wrongpass1'), calls);
  check('دخول بكلمة خاطئة: رسالة خطأ', r && /err/.test(r.cls) && r.txt.length > 3, r);
  check('الأزرار تعود مفعّلة بعد الفشل', await p.evaluate(() => !document.getElementById('auth-login-btn').disabled && !document.getElementById('auth-google-btn').disabled));

  // 3) دخول ناجح (حساب مصطنع له مستند مستخدم) → ينتقل للرئيسية ويحفظ اليوزر
  const p2 = await open(1280, { 'users/u9': { username: 'player_nine', usernameLower: 'player_nine', email: 'n@x.test' }, 'usernames/player_nine': { uid: 'u9' } });
  await p2.evaluate(() => { fb.signInWithEmailAndPassword = async () => { const u = { uid: 'u9', email: 'n@x.test', displayName: 'player_nine', getIdToken: async () => 'f' }; window.__fakeUser = u; fb.auth.currentUser = u; return { user: u }; }; });
  await p2.fill('#auth-login-id', 'n@x.test'); await p2.fill('#auth-login-pass', 'goodpass12'); await p2.click('#auth-login-btn'); await sleep(3500);
  const o2 = await p2.evaluate(() => ({ page: (document.querySelector('.page.active') || {}).id, cu: typeof currentUsername !== 'undefined' ? currentUsername : null, uid: currentUser && currentUser.uid }));
  check('دخول ناجح: ينتقل خارج صفحة الدخول ويضبط المستخدم/اليوزر', o2.page !== 'pg-auth' && o2.uid === 'u9' && o2.cu === 'player_nine', o2);
  await p2.context().close();

  // 4) إنشاء حساب: تحقق الصيغة والبريد المؤقت ثم نجاح + حفظ في usernames/users
  await p.click('#auth-tab-signup'); await sleep(300);
  await p.fill('#auth-signup-username', 'a b'); await p.fill('#auth-signup-email', 'a@b.com'); await p.fill('#auth-signup-pass', 'secret12'); await sleep(300);
  await p.click('#auth-signup-btn'); await sleep(600); r = await st(p, 'auth-status');
  check('تسجيل بيوزر غير صالح: رفض برسالة', r && /err/.test(r.cls) && /3 و20|يوزر/.test(r.txt), r);
  await p.fill('#auth-signup-username', 'player_one'); await p.fill('#auth-signup-email', 'x@mailinator.com'); await p.click('#auth-signup-btn'); await sleep(600); r = await st(p, 'auth-status');
  check('تسجيل بإيميل مؤقت: رفض', r && /err/.test(r.cls) && /مؤقت|وهمي/.test(r.txt), r);
  await p.fill('#auth-signup-email', 'real@example.com');
  await p.evaluate(() => { window.__created = null; window.__tx = []; fb.createUserWithEmailAndPassword = async (a, e, pw) => { const u = { uid: 'newU', email: e, getIdToken: async () => 'f' }; window.__created = [e, pw]; window.__fakeUser = u; return { user: u }; }; fb.updateProfile = async () => {}; fb.runTransaction = async (db, fn) => { const sets = []; await fn({ get: async () => ({ exists: () => false, data: () => null }), set: (ref, v) => sets.push([ref.__path, v]) }); window.__tx = sets; }; });
  await p.click('#auth-signup-btn'); await sleep(3500);
  const o4 = await p.evaluate(() => ({ created: window.__created, tx: window.__tx, cu: currentUsername, page: (document.querySelector('.page.active') || {}).id }));
  check('تسجيل ناجح: أُنشئ الحساب بالإيميل/الباس المدخلين', o4.created && o4.created[0] === 'real@example.com' && o4.created[1] === 'secret12', o4.created);
  check('تسجيل ناجح: حُجز usernames/player_one ومستند users/newU', o4.tx.some((t) => t[0] === 'usernames/player_one' && t[1].uid === 'newU') && o4.tx.some((t) => t[0] === 'users/newU' && t[1].username === 'player_one' && t[1].usernameLower === 'player_one'), o4.tx);
  check('تسجيل ناجح: يضبط اليوزر وينتقل للرئيسية', o4.cu === 'player_one' && o4.page !== 'pg-auth', o4);
  await p.context().close();

  // 5) يوزر مأخوذ
  p = await open(1280, { 'usernames/taken_one': { uid: 'other' } }); await p.click('#auth-tab-signup'); await sleep(300);
  await p.evaluate(() => { window.__c = 0; fb.createUserWithEmailAndPassword = async () => { window.__c++; return { user: { uid: 'z' } }; }; });
  await p.fill('#auth-signup-username', 'Taken_One'); await p.fill('#auth-signup-email', 'q@example.com'); await p.fill('#auth-signup-pass', 'secret12'); await p.click('#auth-signup-btn'); await sleep(1800); r = await st(p, 'auth-status');
  check('يوزر مأخوذ: رسالة رفض ولا يُنشأ حساب', r && /err/.test(r.cls) && /مستخدم/.test(r.txt) && (await p.evaluate(() => window.__c)) === 0, r);

  // 6) نسيت كلمة المرور + Google
  await p.click('#auth-tab-login'); await sleep(300);
  await p.evaluate(() => { window.__fp = 0; const o = window.authForgotPassword; });
  await p.click('#auth-forgot-btn'); await sleep(600); r = await st(p, 'auth-status');
  check('نسيت كلمة المرور بدون إيميل: يطلب الإيميل', r && /err|info|load/.test(r.cls) && r.txt.length > 3, r);
  await p.evaluate(() => { window.__g = 0; const o = window.authGoogleSignIn; window.authGoogleSignIn = async function () { window.__g++; return o.apply(this, arguments); }; });
  await p.click('#auth-google-btn'); await sleep(1800); r = await st(p, 'auth-status');
  check('زر Google يستدعي authGoogleSignIn ويعرض حالة', (await p.evaluate(() => window.__g)) >= 1 && r && r.txt.length > 0, r);
  check('الأزرار تعود مفعّلة بعد محاولة Google', await p.evaluate(() => !document.getElementById('auth-google-btn').disabled));

  // 7) اختيار اليوزر (Google)
  await p.evaluate(() => show('choose-username')); await sleep(600);
  check('صفحة اختيار اليوزر تظهر', await vis(p, '#cu-username') && await vis(p, '#cu-btn'));
  await p.fill('#cu-username', 'ab'); await p.click('#cu-btn'); await sleep(600); r = await st(p, 'cu-status');
  check('اختيار يوزر قصير: رفض', r && /err/.test(r.cls) && r.txt.length > 3, r);
  await p.evaluate(() => { window.__cut = []; currentUser = { uid: 'gU', email: 'g@example.com', displayName: 'G', getIdToken: async () => 'f' }; fb.runTransaction = async (db, fn) => { const sets = []; await fn({ get: async () => ({ exists: () => false, data: () => null }), set: (ref, v) => sets.push([ref.__path, v]) }); window.__cut = sets; }; fb.updateProfile = async () => {}; });
  await p.fill('#cu-username', 'google_user'); await p.click('#cu-btn'); await sleep(3000);
  const o7 = await p.evaluate(() => ({ cut: window.__cut, cu: currentUsername, page: (document.querySelector('.page.active') || {}).id }));
  check('اختيار يوزر صالح: يُحفظ usernames + users وينتقل للرئيسية', o7.cut.some((t) => t[0] === 'usernames/google_user' && t[1].uid === 'gU') && o7.cut.some((t) => t[0] === 'users/gU' && t[1].username === 'google_user') && o7.cu === 'google_user' && o7.page !== 'pg-choose-username', o7);
  await p.evaluate(() => show('choose-username')); await sleep(400);
  let called = await p.evaluate(() => { window.__b = 0; const o = window.chooseUsernameBack; window.chooseUsernameBack = function () { window.__b++; return o.apply(this, arguments); }; return true; });
  await p.click('#cu-back, [onclick*="chooseUsernameBack"]'); await sleep(800);
  check('زر الرجوع في اختيار اليوزر يستدعي chooseUsernameBack', (await p.evaluate(() => window.__b)) >= 1);
  await p.context().close();

  // 8) استجابة: بلا تمرير أفقي عبر المقاسات + بلا أخطاء JS
  for (const w of [360, 390, 768, 1440]) {
    const q = await open(w); const pgs = {};
    for (const [name, fn] of [['login', () => {}], ['signup', () => authSwitchTab('signup')], ['cu', () => show('choose-username')]]) { await q.evaluate(fn); await sleep(500); pgs[name] = await q.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); }
    check('بلا تمرير أفقي عند ' + w + 'px', Object.values(pgs).every((x) => x <= 1), pgs);
    check('بلا أخطاء JS عند ' + w + 'px', q._errors.filter((e) => !/webgl/i.test(e)).length === 0, q._errors);
    await q.context().close();
  }
  await b.close(); srv.close();
  const f = results.filter((x) => !x).length; console.log('\n' + (results.length - f) + '/' + results.length + ' passed'); process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
