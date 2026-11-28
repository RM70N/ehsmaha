'use strict';
// لوحة المالك: تنبيه «النسخة الاحتياطية» وعلامة (جزئي) على عدد المستخدمين يظهران فقط عند وضع rtdb.
//   tests/bridge/servers.sh start && node tests/bridge/owner-home-backup.test.js
const H = require('./harness');
const results = [];
const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await H.serveSite();
  const browser = await H.launchBrowser();
  const page = await H.newPage(browser, { query: '?debug=0' });
  await page.addStyleTag({ content: '#auth-loader{display:none!important}' });
  await page.evaluate(() => {
    const fbx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (k === 'rtdb' ? undefined : function () { return {}; })) });
    fbx.onSnapshot = () => () => {}; window.__col = {}; fbx.collection = (db, name) => ({ name }); fbx.query = (c) => c; fbx.where = () => ({});
    fbx.getDocs = async () => ({ forEach() {}, size: 0, docs: [] });
    fbx.setDoc = async () => {}; fbx.deleteDoc = async () => {}; fbx.doc = () => ({}); fbx.db = {};
    window.__fbx = fbx; (0, eval)('fb = window.__fbx; currentUser = { uid: "owner", email: "malshaifan1@gmail.com" }; currentUsername = "owner"');
  });
  await page.evaluate(() => ownerOpenPanel());
  await page.waitForSelector('#owner-studio-frame', { state: 'attached', timeout: 5000 });
  const fr = () => page.frames().find((f) => /owner-studio\/index\.html/.test(f.url()));
  let f; for (let i = 0; i < 80 && !(f = fr()); i++) await sleep(100);
  await f.waitForFunction(() => window.Studio && Studio.cur, null, { timeout: 20000 }).catch(() => {});
  await f.evaluate(() => { location.hash = '#/home'; });
  await sleep(1200);
  const st = () => f.evaluate(() => ({ banner: !!document.getElementById('hm-backup'), partial: /جزئي/.test((document.getElementById('hm-users') || {}).textContent || '') }));
  check('الوضع العادي: لا تنبيه ولا علامة جزئي', JSON.stringify(await st()) === JSON.stringify({ banner: false, partial: false }), await st());
  await page.evaluate(() => { window.__fb = window.__fb || {}; window.__fb.__failover = { mode: () => 'rtdb' }; window.dispatchEvent(new CustomEvent('fs-failover-mode', { detail: { mode: 'rtdb' } })); });
  await sleep(800);
  check('وضع rtdb: التنبيه وعلامة (جزئي) يظهران', JSON.stringify(await st()) === JSON.stringify({ banner: true, partial: true }), await st());
  await page.evaluate(() => { window.__fb.__failover = { mode: () => 'firestore' }; window.dispatchEvent(new CustomEvent('fs-failover-mode', { detail: { mode: 'firestore' } })); });
  await sleep(800);
  check('عودة firestore: يختفيان', JSON.stringify(await st()) === JSON.stringify({ banner: false, partial: false }), await st());
  console.log(results.filter(Boolean).length + '/' + results.length + ' passed');
  await browser.close(); process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.message); process.exit(2); });
