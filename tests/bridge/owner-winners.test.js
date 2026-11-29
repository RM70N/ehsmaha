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
    fbx.getDocs = async () => ({ forEach() {}, size: 0, docs: [] }); window.__sets = []; fbx.setDoc = async (ref, data) => { window.__sets.push([ref && ref.path, JSON.parse(JSON.stringify(data))]); }; fbx.deleteDoc = async () => {}; fbx.doc = (d, c, id) => ({ path: c + '/' + id }); fbx.db = {};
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
  const tot = (h) => page.evaluate((h) => scoreBuildRanking(null).filter(([k]) => k.replace(/^tiktok:/, '') === h).reduce((a, [, v]) => a + v.wins, 0), h);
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
  { const d = await db(); check('إضافة 5 نقاط لـ sara99 عامة (بدون ستريمر): المجموع 4 ← 9، وحزمة strA كما هي، والزيادة بحزمة «عام»', (await tot('sara99')) === 9 && d.strA['tiktok:sara99'].wins === 4 && d.__global__['tiktok:sara99'].wins === 5, d); }
  await f.fill('#wn-amt', '2'); await f.click('[data-op="sub"]'); await sleep(300);
  check('خصم 2: المجموع 9 ← 7 (يُنقص من «عام» أولاً)', (await tot('sara99')) === 7 && (await db()).__global__['tiktok:sara99'].wins === 3);
  await f.fill('#wn-amt', '20'); await f.click('[data-op="set"]'); await sleep(300);
  check('تحديد المجموع بالضبط 20', (await tot('sara99')) === 20);
  await f.fill('#wn-amt', '100'); await f.click('[data-op="sub"]'); await sleep(300);
  check('الخصم لا ينزل تحت الصفر ولا توجد قيم سالبة', (await tot('sara99')) === 0 && Object.values(await db()).every((b) => Object.values(b).every((e) => e.wins >= 0)));
  check('لا يوجد اختيار ستريمر بالواجهة', await f.evaluate(() => !document.getElementById('wn-st')));

  // 3) لاعب جديد بيوزر تيك توك
  await type('#wn-q', 'newplayer_1');
  check('خيار «إضافة لاعب جديد» يظهر للاسم غير الموجود', await f.evaluate(() => !!document.querySelector('#wn-q-sug [data-new]')));
  await f.click('#wn-q-sug [data-new]'); await sleep(300);
  await f.fill('#wn-amt', '15'); await f.click('[data-op="add"]'); await sleep(400);
  const d3 = await db();
  check('لاعب جديد أُنشئ بـ15 نقطة عامة بصيغة tiktok:', d3.__global__ && d3.__global__['tiktok:newplayer_1'] && d3.__global__['tiktok:newplayer_1'].wins === 15, d3);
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

  // ===== لوحة الفائزين كاملة: تعديل + تحديد الدمج + الحفظ + الظهور لناس =====
  await page.evaluate(() => { localStorage.setItem(SCORE_KEY, JSON.stringify({ strA: { 'tiktok:omar': { nickname: 'عمر', wins: 30, games: { a: 30 } }, 'tiktok:omar2': { nickname: 'عمر الجديد', wins: 5, games: {} }, 'tiktok:lina': { nickname: 'لينا', wins: 12, games: {} } }, strB: { 'tiktok:omar': { nickname: 'عمر', wins: 8, games: {} } } })); window.__stale = scoreLoad(); window.__sets.length = 0; });
  await f.evaluate(() => { location.hash = '#/home'; }); await sleep(300); await f.evaluate(() => { location.hash = '#/winners'; }); await sleep(800);
  await f.click('#wn-board'); await sleep(500);
  const rowsInfo = await f.evaluate(() => Array.from(document.querySelectorAll('#bd-rows [data-id]')).map((r) => ({ t: r.innerText.replace(/\s+/g, ' '), e: !!r.querySelector('[data-edit]'), m: !!r.querySelector('[data-merge]') })));
  check('اللوحة كاملة: 3 لاعبين (عمر مجمّع 38) وأمام كل اسم زر تعديل ودمج', rowsInfo.length === 3 && rowsInfo.every((r) => r.e && r.m) && /38/.test(rowsInfo[0].t), rowsInfo);
  // خصم من لينا عبر زر التعديل
  await f.click('#bd-rows [data-id]:has-text("لينا") [data-edit]'); await sleep(300);
  await f.fill('#ed-amt', '2'); await f.click('.dialog [data-op="sub"]'); await sleep(500);
  check('تعديل الفوزات من الصف: لينا 12 ← 10', (await db()).strA['tiktok:lina'].wins === 10);
  // تحديد الدمج: عمر + عمر الجديد
  await f.click('#bd-mode'); await sleep(200);
  await f.click('#bd-rows [data-id]:has-text("عمر الجديد")'); await f.click('#bd-rows [data-id]:has-text("38")'); await sleep(300);
  check('وضع تحديد الدمج: زر «دمج المحدد (2/2)» مفعّل', await f.evaluate(() => { const b = document.getElementById('bd-do'); return !!b && !b.disabled && /2\/2/.test(b.innerText); }));
  await f.click('#bd-do'); await sleep(300);
  await f.check('input[name=keep][value="0"]'); await f.click('.dialog [data-ok]'); await sleep(600);
  const d4 = await db();
  check('الدمج: عمر الجديد عنده 43 (30+8+5) والقديم مدموج', d4.strA['tiktok:omar2'].wins === 35 && d4.strB['tiktok:omar2'] && d4.strB['tiktok:omar2'].wins === 8 && d4.strA['tiktok:omar'].mergedInto && d4.strB['tiktok:omar'].mergedInto, d4);
  check('ترتيب اللوحة العامة بعد الدمج: عمر الجديد 43', await page.evaluate(() => scoreBuildRanking(null).some(([k, v]) => /omar2/.test(k) && v.wins === 43) && !scoreBuildRanking(null).some(([k]) => /omar$/.test(k))));
  // الحفظ بفايرستور
  await sleep(500);
  const sets = await page.evaluate(() => window.__sets);
  const lastA = sets.filter(([p]) => p === 'leaderboards/strA').pop(), lastB = sets.filter(([p]) => p === 'leaderboards/strB').pop();
  check('الحفظ: كُتبت وثائق leaderboards/strA وstrB بفايرستور بالقيم الجديدة', !!lastA && !!lastB && lastA[1]['tiktok:lina'].wins === 10 && lastA[1]['tiktok:omar2'].wins === 35 && lastB[1]['tiktok:omar2'].wins === 8, sets.map((x) => x[0]));
  // الظهور لناس: جهاز آخر بنسخة قديمة يستلم ما كُتب بفايرستور
  const other = await page.evaluate(([a, b]) => { const merged = scoreMergeBoards(window.__stale, { strA: a, strB: b }); return { lina: merged.strA['tiktok:lina'].wins, omar2: merged.strA['tiktok:omar2'].wins, omarTomb: !!merged.strA['tiktok:omar'].mergedInto, rank: Object.values(merged).flatMap((bk) => Object.entries(bk)).filter(([k, v]) => !v.mergedInto && /omar/.test(k)).reduce((s2, [, v]) => s2 + v.wins, 0) }; }, [lastA[1], lastB[1]]);
  check('جهاز آخر بنسخة قديمة: يرى لينا 10 (الخصم لا يرجع) وعمر الجديد 35 والقديم مدموج وإجمالي عمر 43', other.lina === 10 && other.omar2 === 35 && other.omarTomb && other.rank === 43, other);
  const realErr = perr.filter((m) => !/getIdToken/.test(m)); // getIdToken: من محاكي Firebase بالاختبار لا من الكود
  check('لا أخطاء JavaScript', realErr.length === 0, realErr);

  console.log(results.filter(Boolean).length + '/' + results.length + ' passed');
  await browser.close(); process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.message); process.exit(2); });
