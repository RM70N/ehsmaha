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
  check('فتح تاب المستخدمين يحمّل القائمة مرة واحدة', await page.evaluate(() => window.__snaps.filter((x) => x === 'users').length === 1 && document.getElementById('owner-users-count').textContent === '5'));
  await page.evaluate(() => { ownerSwitchTab('users'); ownerAllUsernames(); }); await sleep(200);
  check('لا اشتراك مكرر', await page.evaluate(() => window.__snaps.filter((x) => x === 'users').length === 1));
  // نسخة احتياطية: آخر عدد معروف بدل الجزئي
  await page.evaluate(() => { localStorage.setItem('ehs_owner_users_count', JSON.stringify({ n: 4321, at: Date.now() - 3600e3 })); ownerUsersListening = false; document.getElementById('owner-users-count').textContent = '5'; window.__fb = window.__fb || {}; (0, eval)('fb.__failover = { mode: () => "rtdb" }'); return ownerUsersCountRefresh(); }); await sleep(300);
  check('وضع rtdb: يعرض آخر عدد معروف 4321 وعلامة stale', await page.evaluate(() => document.getElementById('owner-users-count').textContent === '4321' && ownerUsersCountStale === true));
  console.log(results.filter(Boolean).length + '/' + results.length + ' passed');
  await browser.close(); process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.message); process.exit(2); });
