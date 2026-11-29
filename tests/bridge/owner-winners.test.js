'use strict';
// لوحة المالك ← المكافآت ← لوحة الفائزين: بحث بكم حرف، إعطاء/خصم/تحديد نقاط، لاعب جديد بيوزر تيك توك، دمج حسابين، حذف.
//   tests/bridge/servers.sh start && node tests/bridge/owner-winners.test.js
const H = require('./harness');
const results = [];
const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await H.serveSite();
  const browser = await H.launchBrowser();
  const page = await H.newPage(browser, { query: '?debug=0' });
  await page.addStyleTag({ content: '#auth-loader,#wlc-root{display:none!important}' });
  const perr = []; page.on('pageerror', (e) => perr.push(e.message));
  await page.evaluate(() => {
    const fbx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (k === 'rtdb' ? undefined : function () { return {}; })) });
    fbx.onSnapshot = () => () => {}; fbx.collection = (db, name) => ({ name }); fbx.query = (c) => c; fbx.where = () => ({});
    fbx.getDocs = async () => ({ forEach() {}, size: 0, docs: [] }); fbx.setDoc = async () => {}; fbx.deleteDoc = async () => {}; fbx.doc = () => ({}); fbx.db = {};
    window.__fbx = fbx; (0, eval)('fb = window.__fbx; currentUser = { uid: "owner", email: "malshaifan1@gmail.com" }; currentUsername = "owner"');
    localStorage.setItem(SCORE_KEY, JSON.stringify({
      strA: { 'tiktok:ahmed_old': { nickname: 'أحمد', wins: 7, games: { g1: 7 } }, 'tiktok:ahmed_new': { nickname: 'أحمد الجديد', wins: 2, games: {} }, 'tiktok:sara99': { nickname: 'Sara', wins: 4, games: {} } },
      strB: { 'tiktok:ahmed_old': { nickname: 'أحمد', wins: 3, games: {} } }
    }));
  });
  await page.evaluate(() => ownerOpenPanel());
  await page.waitForSelector('#owner-studio-frame', { state: 'attached', timeout: 5000 });
  let f; for (let i = 0; i < 80 && !(f = page.frames().find((x) => /owner-studio\/index\.html/.test(x.url()))); i++) await sleep(100);
  await f.waitForFunction(() => window.Studio && Studio.cur, null, { timeout: 20000 });
  check('القسم موجود ضمن المكافآت', await f.evaluate(() => { const g = Array.from(document.querySelectorAll('*')).length; return !!Studio.sections.winners; }));
  await f.evaluate(() => { location.hash = '#/winners'; }); await sleep(900);
  const db = () => page.evaluate(() => scoreLoad());
  const type = async (sel, t) => { await f.fill(sel, ''); await f.type(sel, t, { delay: 20 }); await sleep(250); };

  // 1) بحث بكم حرف (يوزر) واسم الحساب
  await type('#wn-q', 'ahm');
  const s1 = await f.evaluate(() => Array.from(document.querySelectorAll('#wn-q-sug [data-pick]')).map((b) => b.innerText.replace(/\s+/g, ' ')));
  check('«ahm» تقترح ahmed_old مجمّعاً من ستريمرين (10) و ahmed_new', s1.length === 2 && s1.some((t) => /10/.test(t)) && s1.some((t) => /ahmed_new/.test(t)), s1);
  await type('#wn-q', 'سار'); // لا يوجد: sara99 اسمها Sara — بحث بالعربي لا يطابق
  await type('#wn-q', 'SAR');
  const s2 = await f.evaluate(() => Array.from(document.querySelectorAll('#wn-q-sug [data-pick]')).length);
  check('بحث بالاسم (SAR) يجد Sara بلا حساسية حروف', s2 === 1, s2);

  // 2) إعطاء نقاط
  await f.click('#wn-q-sug [data-pick]'); await sleep(300);
  await f.fill('#wn-amt', '5'); await f.click('[data-op="add"]'); await sleep(400);
  check('إضافة 5 نقاط لـ sara99: 4 ← 9', (await db()).strA['tiktok:sara99'].wins === 9);
  await f.fill('#wn-amt', '2'); await f.click('[data-op="sub"]'); await sleep(300);
  check('خصم 2: 9 ← 7', (await db()).strA['tiktok:sara99'].wins === 7);
  await f.fill('#wn-amt', '20'); await f.click('[data-op="set"]'); await sleep(300);
  check('تحديد الرقم بالضبط 20', (await db()).strA['tiktok:sara99'].wins === 20);
  await f.fill('#wn-amt', '100'); await f.click('[data-op="sub"]'); await sleep(300);
  check('الخصم لا ينزل تحت الصفر', (await db()).strA['tiktok:sara99'].wins === 0);

  // 3) لاعب جديد بيوزر تيك توك
  await type('#wn-q', 'newplayer_1');
  check('خيار «إضافة لاعب جديد» يظهر للاسم غير الموجود', await f.evaluate(() => !!document.querySelector('#wn-q-sug [data-new]')));
  await f.click('#wn-q-sug [data-new]'); await sleep(300);
  await f.fill('#wn-amt', '15'); await f.selectOption('#wn-st', 'strA'); await f.click('[data-op="add"]'); await sleep(400);
  const d3 = await db();
  check('لاعب جديد أُنشئ بـ15 نقطة عند strA بصيغة tiktok:', d3.strA['tiktok:newplayer_1'] && d3.strA['tiktok:newplayer_1'].wins === 15, d3.strA);
  check('ظهر في ترتيب اللوحة العامة', await page.evaluate(() => scoreBuildRanking(null).some(([k, v]) => /newplayer_1/.test(k) && v.wins === 15)));

  // 4) دمج حسابين بالاقتراحات
  await type('#mg-old', 'ahmed_o'); await f.click('#mg-old-sug [data-pick]'); await sleep(200);
  await type('#mg-new', 'ahmed_n'); await f.click('#mg-new-sug [data-pick]'); await sleep(300);
  const info = await f.innerText('#mg-info');
  check('معاينة الدمج: 10 + 2 = 12', /10/.test(info) && /12/.test(info), info);
  await f.click('#mg-go'); await sleep(500);
  const rk = await page.evaluate(() => scoreBuildRanking(null).map(([k, v]) => [k, v.wins]));
  check('بعد الدمج: ahmed_new عنده 12 والقديم اختفى من الترتيب', rk.some(([k, w]) => /ahmed_new/.test(k) && w === 12) && !rk.some(([k]) => /ahmed_old/.test(k)), rk);

  // 5) تغيير الاسم المعروض + الحذف
  await type('#wn-q', 'ahmed_new'); await f.click('#wn-q-sug [data-pick]'); await sleep(300);
  await f.click('[data-act="rename"]'); await sleep(300);
  await f.fill('#rn-v', 'أبو أحمد'); await f.click('[data-ok]'); await sleep(400);
  check('تغيير الاسم المعروض', await page.evaluate(() => scoreBuildRanking(null).some(([k, v]) => /ahmed_new/.test(k) && v.nickname === 'أبو أحمد')));
  await f.click('[data-act="remove"]'); await sleep(300); await f.click('[data-ok]'); await sleep(500);
  check('الحذف يزيله من الترتيب', await page.evaluate(() => !scoreBuildRanking(null).some(([k]) => /ahmed_new/.test(k))));
  const realErr = perr.filter((m) => !/getIdToken/.test(m)); // getIdToken: من محاكي Firebase بالاختبار لا من الكود
  check('لا أخطاء JavaScript', realErr.length === 0, realErr);

  console.log(results.filter(Boolean).length + '/' + results.length + ' passed');
  await browser.close(); process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.message); process.exit(2); });
