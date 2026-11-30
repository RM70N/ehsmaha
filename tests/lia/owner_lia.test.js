'use strict';
// لوحة المالك ← LIA ON TOP (Exclusive Access): حفظ الإعدادات والصلاحيات والسحب الفوري. RTDB مُحاكى داخل الصفحة.
const H = require('../bridge/harness');
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await H.serveSite(); const browser = await H.launchBrowser(); const page = await H.newPage(browser, { query: '?debug=0' });
  await page.addStyleTag({ content: '#auth-loader,#wlc-root{display:none!important}' });
  await page.evaluate(() => {
    const db = {}; const get = (p) => p.split('/').filter(Boolean).reduce((o, k) => (o == null ? undefined : o[k]), db);
    const put = (p, v) => { const ks = p.split('/').filter(Boolean); let o = db; ks.slice(0, -1).forEach((k) => { o = o[k] = o[k] || {}; }); o[ks[ks.length - 1]] = v; };
    const res = (v) => JSON.parse(JSON.stringify(v, (k, x) => (x && x.__ts ? Date.now() : x))); const snap = (v) => ({ exists: () => v !== undefined, val: () => v });
    window.__rtdb = db;
    const fbx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (k === 'rtdb' ? {} : function () { return {}; })) });
    fbx.collection = (d, n) => ({ name: n }); fbx.query = (c) => c; fbx.where = () => ({}); fbx.onSnapshot = (c, cb) => { if (c && c.name === 'users') setTimeout(() => cb({ forEach(f) { f({ id: 'UID_LIA', data: () => ({ username: '418_' }) }); } }), 0); return () => {}; };
    fbx.getDocs = async () => ({ forEach() {} }); fbx.setDoc = async () => {}; fbx.doc = () => ({}); fbx.db = {}; fbx.getCountFromServer = async () => ({ data: () => ({ count: 1 }) });
    fbx.rtdbRef = (r, p) => ({ path: p }); fbx.rtdbServerTimestamp = () => ({ __ts: 1 }); fbx.rtdbSet = async (r, v) => put(r.path, res(v)); fbx.rtdbGet = async (r) => snap(get(r.path));
    window.__fbx = fbx; window.__fb = fbx; (0, eval)('fb = window.__fbx; currentUser = { uid: "owner", email: "malshaifan1@gmail.com" }; currentUsername = "owner"');
  });
  await page.evaluate(() => ownerOpenPanel()); await page.waitForSelector('#owner-studio-frame', { state: 'attached', timeout: 5000 });
  let f; for (let i = 0; i < 80 && !(f = page.frames().find((x) => /owner-studio\/index\.html/.test(x.url()))); i++) await sleep(100);
  await f.waitForFunction(() => window.Studio && Studio.cur, null, { timeout: 20000 });
  check('قسم LIA ON TOP موجود ضمن الأنظمة', await f.evaluate(() => !!Studio.sections.lia));
  await f.evaluate(() => { location.hash = '#/lia'; }); await sleep(1200);
  await f.fill('#lo-tt', '@LiA_TT'); await f.fill('#lo-max', '45'); await f.fill('#lo-mb', '4'); await f.click('[data-perm="stats"]'); await f.click('[data-perm="abilities"]'); // يلغي stats والقدرات
  await f.click('[data-save="1"]'); await sleep(2500);
  let c = await page.evaluate(() => window.__rtdb.liaOnTop && window.__rtdb.liaOnTop.config);
  check('الحفظ: UID استُخرج من اسم المستخدم، تيك توك بلا @ وبأحرف صغيرة، الحد 45، مفعّل', c && c.uid === 'UID_LIA' && c.tiktok === 'lia_tt' && c.x2MaxMinutes === 45 && c.enabled === true, c);
  check('الصلاحيات المستقلة محفوظة (x2 مفعّلة، stats ملغاة)', c && c.perms.x2 === true && c.perms.stats === false, c && c.perms);
  check('حد الفوزات الإضافية 4 محفوظ، والصلاحيات الجديدة موجودة (القواعد مفعّلة، القدرات ملغاة)', c && c.maxBonus === 4 && c.perms.rules === true && c.perms.abilities === false && c.perms.challenges === true && c.perms.tournaments === true && c.perms.community === true, c);
  check('سُجّلت العملية في السجل', await page.evaluate(() => Object.values(window.__rtdb.liaOnTop.audit || {}).some((a) => a.type === 'config.save')));
  await f.fill('#lo-max', '999'); await f.click('[data-save="1"]'); await sleep(600);
  await f.fill('#lo-max', '45'); await f.fill('#lo-mb', '99'); await f.click('[data-save="1"]'); await sleep(600);
  check('حد فوزات إضافية خارج 1–50 مرفوض قبل الحفظ', (await page.evaluate(() => window.__rtdb.liaOnTop.config.maxBonus)) === 4);
  check('مدة X2 خارج 1–240 مرفوضة قبل الحفظ', (await page.evaluate(() => window.__rtdb.liaOnTop.config.x2MaxMinutes)) === 45);
  await f.click('[data-revoke]'); await sleep(400); await f.click('.dialog [data-ok]'); await sleep(900);
  check('السحب الفوري: enabled=false والسجل يحفظ العملية', await page.evaluate(() => window.__rtdb.liaOnTop.config.enabled === false && Object.values(window.__rtdb.liaOnTop.audit).some((a) => a.type === 'access.revoke')));
  console.log(results.filter(Boolean).length + '/' + results.length + ' passed'); await browser.close(); process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.message); process.exit(2); });
