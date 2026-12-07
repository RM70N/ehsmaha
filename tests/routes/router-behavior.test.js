'use strict';
// سلوك الموجّه على الحزمة النهائية (مجلد النشر): زائر/دخول، query/hash، تحديث، رجوع/تقدّم، روابط الإحالة،
// عدم تكرار المستمعين، حالات البروفايل (تحميل/فشل) دون كتابة. كل شيء محلي ومعزول (Firebase وهمي + حجب الشبكة).
//   node tests/routes/router-behavior.test.js <مجلد_الموقع>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '../..')), PORT = 8812;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const active = (p) => p.evaluate(() => (document.querySelector('.page.active') || {}).id || null);
  const waitActive = async (p, id, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await active(p)) === id) return true; await sleep(150); } return false; };
  const open = async (url, opts) => { const p = await E.newPage(b, ROOT, PORT, opts); p._bad = []; p.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) p._bad.push(r.status() + ' ' + r.url().replace(base, '')); }); await p.goto(base + url, { waitUntil: 'domcontentloaded' }); return p; };

  // 1) زائر: لا تُفتح الوجهة قبل الدخول، وتُحفظ معلّقة ثم تُفتح بعد الدخول
  let p = await open('/profile', { user: false }); await sleep(2500);
  let st = await p.evaluate(() => ({ pend: window.EhsRouter && EhsRouter._state().pending, act: (document.querySelector('.page.active') || {}).id, path: location.pathname.replace(/\/$/, '') }));
  check('زائر على /profile: لا تُعرض صفحة البروفايل، والوجهة معلّقة، والرابط ثابت', st.pend === 'profile' && st.act !== 'pg-profile' && st.path === '/profile', st);
  await p.evaluate(() => { currentUser = { uid: 'u1', email: 't@example.invalid' }; currentUsername = 'tester'; EhsRouter.afterAuth(); });
  check('بعد الدخول تُفتح الوجهة المعلّقة (profile)', await waitActive(p, 'pg-profile', 8000));
  await p.context().close();

  // 2) query + hash متعددة المعاملات تبقى
  p = await open('/country?room=ABC&mode=2&x=%D8%B3#frag-1'); await waitActive(p, 'pg-setup-countrywar');
  let loc = await p.evaluate(() => ({ s: location.search, h: location.hash, p: location.pathname.replace(/\/$/, '') }));
  check('/country يحفظ ?room&mode&x و #hash كما هي', loc.s === '?room=ABC&mode=2&x=%D8%B3' && loc.h === '#frag-1' && loc.p === '/country', loc);
  // 3) تحديث الصفحة
  await p.reload({ waitUntil: 'domcontentloaded' }); const okRel = await waitActive(p, 'pg-setup-countrywar');
  check('تحديث /country يعيد فتح نفس اللعبة', okRel);
  // 4) رجوع/تقدّم بين مسارين
  await p.evaluate(() => EhsRouter.open('profile')); await waitActive(p, 'pg-profile');
  const u1 = await p.evaluate(() => location.pathname.replace(/\/$/, ''));
  await p.goBack(); await sleep(800); const back = await p.evaluate(() => location.pathname.replace(/\/$/, '') + '|' + ((document.querySelector('.page.active') || {}).id));
  check('الرجوع من /profile يعيد /country وصفحته', u1 === '/profile' && back.startsWith('/country'), { u1, back });
  await p.goForward(); await sleep(800);
  check('التقدّم يعود إلى /profile', (await p.evaluate(() => location.pathname.replace(/\/$/, ''))) === '/profile' && (await active(p)) === 'pg-profile');
  // 5) عدم تكرار التغليف/المستمعين: pushState مرة واحدة لكل تنقّل
  const cnt = await p.evaluate(async () => { let n = 0; const o = history.pushState; history.pushState = function () { n++; return o.apply(this, arguments); }; for (let i = 0; i < 4; i++) { show('leaderboard'); show('profile'); } history.pushState = o; return n; });
  check('تنقّل متكرر لا يضاعف pushState (≤ عدد التنقلات الفعلية)', cnt <= 8, cnt);
  await p.context().close();

  // 6) رابط إحالة لا يُمس
  p = await open('/ahmed-2024', { user: false }); await sleep(1500);
  st = await p.evaluate(() => ({ path: location.pathname, pend: EhsRouter._state().pending }));
  check('رابط إحالة /ahmed-2024 يبقى كما هو بلا مسار معلّق', st.path === '/ahmed-2024' && !st.pend, st);
  await p.context().close();

  // 7) ?r=key
  p = await open('/?r=profile'); const okR = await waitActive(p, 'pg-profile'); const pth = await p.evaluate(() => location.pathname);
  check('/?r=profile يفتح البروفايل ويصحّح الرابط إلى /profile', okR && pth === '/profile', pth);
  await p.context().close();

  // 8) ملفات ناقصة: لا 404 داخلية أثناء تحميل المسارات، وملف js/صورة غير موجود يرجع 404 لا 200
  p = await open('/country'); await waitActive(p, 'pg-setup-countrywar'); await sleep(1500);
  check('تحميل /country بلا استجابات 4xx داخلية', p._bad.length === 0, p._bad);
  const r1 = await p.evaluate(async () => { const a = await fetch('/no-such-file.js'); const c = await fetch('/img/none.png'); return [a.status, c.status]; });
  check('js/صورة غير موجودة تعيد 404 (لا 200 بصفحة HTML)', r1[0] === 404 && r1[1] === 404, r1);
  await p.context().close();

  // 9) البروفايل: حالة التحميل/الفشل ولا كتابة
  p = await open('/profile', { db: { 'users/u1': { username: 'tester', usernameLower: 'tester', soloWinCount: 7 } } });
  await waitActive(p, 'pg-profile'); await sleep(2500);
  let pf = await p.evaluate(() => ({ s: document.getElementById('pg-profile').getAttribute('data-pf-state'), solo: document.getElementById('profile-stat-solo').textContent, w: window.__fakeLog.filter((x) => x.op !== 'get').map((x) => x.op + ' ' + x.path) }));
  check('البروفايل: حالة ready وعرض القيمة الحقيقية وبلا أي كتابة', pf.s === 'ready' && /7/.test(pf.solo) && pf.w.length === 0, pf);
  await p.context().close();
  p = await open('/profile'); await p.addInitScript(() => {});
  await waitActive(p, 'pg-profile'); await p.evaluate(() => { window.authGetUserDoc = async () => { throw new Error('offline'); }; profileOpen(); }); await sleep(1500);
  pf = await p.evaluate(() => ({ s: document.getElementById('pg-profile').getAttribute('data-pf-state'), solo: document.getElementById('profile-stat-solo').textContent, st: document.getElementById('profile-rename-status').textContent, w: window.__fakeLog.filter((x) => x.op !== 'get').map((x) => x.op + ' ' + x.path) }));
  check('البروفايل عند الفشل: حالة failed + شرطة + رسالة، ولا كتابة أصفار', pf.s === 'failed' && pf.solo === '—' && /تعذّر/.test(pf.st) && pf.w.length === 0, pf);
  await p.context().close();

  // 10) لا اتصال خارجي ولا كتابة بالإنتاج في كل ما سبق
  await b.close(); srv.close();
  const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
