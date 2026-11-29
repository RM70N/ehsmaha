'use strict';
// قراءات Firestore للمالك: لا تُحمَّل قائمة users كاملة عند الدخول/فتح اللوحة؛ العدد يأتي باستعلام تجميعي مع كاش؛
// والقائمة تُحمَّل فقط عند فتح تاب المستخدمين. وفي النسخة الاحتياطية يُعرض آخر عدد معروف بدل الرقم الجزئي.
const H = require('./harness');
const results = [];
const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await H.serveSite();
  const browser = await H.launchBrowser();
  const page = await H.newPage(browser, { query: '?debug=0' });
  await page.addStyleTag({ content: '#auth-loader,#wlc-root{display:none!important}' });
  await page.evaluate(() => {
    window.__snaps = []; window.__counts = 0;
    const fbx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (k === 'rtdb' ? undefined : function () { return {}; })) });
    fbx.collection = (db, name) => ({ name }); fbx.query = (c) => c; fbx.where = () => ({});
    fbx.onSnapshot = (c, cb) => { window.__snaps.push(c && c.name); if (c && c.name === 'users') setTimeout(() => cb({ forEach(f) { for (let i = 0; i < 5; i++) f({ id: 'u' + i, data: () => ({ username: 'user' + i }) }); } }), 0); return () => {}; };
    fbx.getCountFromServer = async (c) => { window.__counts++; return { data: () => ({ count: 4321 }) }; };
    fbx.getDocs = async () => ({ forEach() {}, size: 0, docs: [] }); fbx.setDoc = async () => {}; fbx.deleteDoc = async () => {}; fbx.doc = (d, c, id) => ({ path: c + '/' + id }); fbx.db = {};
    window.__fbx = fbx; localStorage.removeItem('ehs_owner_users_count');
    (0, eval)('fb = window.__fbx; currentUser = { uid: "owner", email: "malshaifan1@gmail.com" }; currentUsername = "owner"');
  });
  await page.evaluate(() => ownerBoot());
  await sleep(600);
  check('ownerBoot: لا يستمع لمجموعة users كاملة', await page.evaluate(() => !window.__snaps.includes('users')), await page.evaluate(() => window.__snaps));
  check('العدد الحقيقي 4321 يظهر باستعلام تجميعي واحد', await page.evaluate(() => window.__counts === 1 && document.getElementById('owner-users-count').textContent === '4321'), await page.evaluate(() => [window.__counts, document.getElementById('owner-users-count').textContent]));
  await page.evaluate(() => ownerUsersCountRefresh()); await sleep(200);
  check('الاستدعاء الثاني يستخدم الكاش (بدون قراءة جديدة)', await page.evaluate(() => window.__counts === 1));
  await page.evaluate(() => ownerOpenPanel()); await sleep(1500);
  check('فتح لوحة المالك لا يحمّل قائمة المستخدمين', await page.evaluate(() => !window.__snaps.includes('users')), await page.evaluate(() => window.__snaps));
  await page.evaluate(() => ownerSwitchTab('users')); await sleep(500);
  check('فتح تاب المستخدمين يحمّل القائمة مرة واحدة، والعدد لا ينقص (يبقى 4321 رغم أن القائمة 5)', await page.evaluate(() => window.__snaps.filter((x) => x === 'users').length === 1 && document.getElementById('owner-users-count').textContent === '4321'));
  await page.evaluate(() => { ownerSwitchTab('users'); ownerAllUsernames(); }); await sleep(200);
  check('لا اشتراك مكرر', await page.evaluate(() => window.__snaps.filter((x) => x === 'users').length === 1));
  // ===== العدد ثابت لا ينقص =====
  const shown = () => page.evaluate(() => document.getElementById('owner-users-count').textContent);
  const setMode = (m) => page.evaluate((m) => { (0, eval)('fb.__failover = { mode: () => ' + JSON.stringify(m) + ' }'); }, m);
  const NOW = Date.now();
  await page.evaluate(([n, at]) => { localStorage.setItem('ehs_owner_users_count', JSON.stringify({ n, at })); ownerUsersListening = false; if (ownerUnsubUsers) { try { ownerUnsubUsers(); } catch (e) {} } }, [830, NOW - 3600e3]);
  // نسخة احتياطية: النسخة جزئية (428 مستخدماً قديماً) — العدد يبقى 830 لا ينقص
  await page.evaluate((NOW) => { window.__mirror = Array.from({ length: 428 }, (_, i) => ({ username: 'old' + i, createdAt: { toMillis: () => NOW - 86400e3 * 5 } })); (0, eval)('fb.getDocs = async () => ({ forEach(f) { window.__mirror.forEach((d, i) => f({ id: "m" + i, data: () => d })); } })'); }, NOW);
  await setMode('rtdb'); await page.evaluate(() => ownerUsersCountRefresh(true)); await sleep(300);
  check('انتهت الحصة والنسخة جزئية (428): العدد يبقى 830 ولا ينقص', (await shown()) === '830' && await page.evaluate(() => ownerUsersCountStale === true), await shown());
  // 3 تسجيلات جديدة بعد آخر عدد حقيقي → 833
  await page.evaluate((NOW) => { for (let i = 0; i < 3; i++) window.__mirror.push({ username: 'new' + i, createdAt: { toMillis: () => NOW - 60e3 } }); }, NOW);
  await page.evaluate(() => ownerUsersCountRefresh(true)); await sleep(300);
  check('3 تسجيلات جديدة أثناء انتهاء الحصة: العدد يزيد إلى 833', (await shown()) === '833', await shown());
  // إعادة التحديث لا تضاعف الزيادة
  await page.evaluate(() => ownerUsersCountRefresh(true)); await sleep(200);
  check('إعادة التحديث لا تضاعف الزيادة (833)', (await shown()) === '833');
  // رجوع Firestore بعدد حقيقي أصغر (حذف حسابات) → لا ينقص
  await setMode('firestore'); await page.evaluate(() => { fb.getCountFromServer = async () => ({ data: () => ({ count: 800 }) }); }); await page.evaluate(() => ownerUsersCountRefresh(true)); await sleep(300);
  check('عودة Firestore بعدد أقل (800): العدد لا ينقص (830)', (await shown()) === '830' && await page.evaluate(() => ownerUsersCountStale === false), await shown());
  // رجوع Firestore بعدد أكبر → يزيد
  await page.evaluate(() => { fb.getCountFromServer = async () => ({ data: () => ({ count: 900 }) }); }); await page.evaluate(() => ownerUsersCountRefresh(true)); await sleep(300);
  check('عودة Firestore بعدد أكبر (900): العدد يزيد', (await shown()) === '900', await shown());
  // التثبيت اليدوي: لا ينقص ويرفع فقط
  await page.evaluate(() => ownerUsersCountSetFloor(500)); check('التثبيت اليدوي بعدد أقل (500) لا ينقص (900)', (await shown()) === '900');
  await page.evaluate(() => ownerUsersCountSetFloor(1000)); check('التثبيت اليدوي بعدد أكبر (1000) يرفع', (await shown()) === '1000');
  // لا عدد معروف: يعرض الجزئي
  await page.evaluate(() => { localStorage.removeItem('ehs_owner_users_count'); }); await setMode('rtdb'); await page.evaluate(() => ownerUsersCountRefresh(true)); await sleep(300);
  check('بلا عدد محفوظ: يعرض عدد النسخة الاحتياطية الجزئي (431) كعلامة جزئي', (await shown()) === '431' && await page.evaluate(() => ownerUsersCountStale === true), await shown());
  console.log(results.filter(Boolean).length + '/' + results.length + ' passed');
  await browser.close(); process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.message); process.exit(2); });
