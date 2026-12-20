'use strict';
// صفحة الإنجازات + محرك التسجيل في متصفح حقيقي (Firebase وهمي معزول). التحقق بالقواعد مغطى في rules-achievements.test.mjs.
// بيانات التعريفات/المستخدم هنا اصطناعية للاختبار فقط.
//   node tests/routes/achievements.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8844;
const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEF = (id, name, type, n, extra) => Object.assign({ id, name, desc: 'وصف ' + name, icon: 'b-lvl5', cat: 'start', cond: { type, n }, ver: 1, active: true, order: 1, reward: null }, extra || {});
// يركّب على __fb: مجموعات ومستندات وكتابات (ذاكرة) ويسجّل الكتابات
function install(fx) {
  const conv = (o) => { Object.keys(o).forEach((k) => { const v = o[k]; if (v && typeof v === 'object') { if (v.__ms !== undefined) o[k] = { toMillis: () => v.__ms }; else conv(v); } }); };
  conv(window.__fx);
  const f = window.__fb; window.__writes = [];
  f.collection = (db, ...p) => ({ __path: p.join('/') });
  f.doc = (db, ...p) => ({ __path: p.join('/') });
  f.getDocs = async (c) => { const pre = c.__path + '/'; const items = Object.keys(window.__fx).filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes('/')); return { forEach: (cb) => items.forEach((k) => cb({ id: k.slice(pre.length), data: () => window.__fx[k] })) }; };
  f.getDoc = async (r) => { const v = window.__fx[r.__path]; return { exists: () => v !== undefined, data: () => v }; };
  f.setDoc = async (r, v, o) => { window.__writes.push({ path: r.__path, data: v }); window.__fx[r.__path] = (o && o.merge) ? Object.assign({}, window.__fx[r.__path] || {}, v) : v; };
  f.serverTimestamp = () => ({ toMillis: () => Date.now(), __ts: true });
  f.auth = f.auth || {}; f.auth.currentUser = { uid: 'u1' };
}
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const fx = {
    'achievementDefs/lvl5': DEF('lvl5', 'الخطوة الأولى', 'level', 5), 'achievementDefs/rounds10': DEF('rounds10', 'بداية الطريق', 'rounds', 10, { cat: 'start' }),
    'achievementDefs/wins1': DEF('wins1', 'أول انتصار', 'wins', 1), 'achievementDefs/games8': DEF('games8', 'مستكشف', 'games', 8, { cat: 'variety' }),
    'achievementDefs/creator': DEF('creator', 'مبدع', 'admin', 0, { cat: 'creator', reward: { type: 'title', text: 'مبدع' } }),
    'achievementDefs/lvl10': DEF('lvl10', 'لاعب نشيط', 'level', 10, { reward: { type: 'title', text: 'لاعب نشيط' }, active: false }),
    'levels/tester': { key: 'tester', level: 6, roundsPlayed: 12, gamesPlayCount: { cr: 1, ev: 1, xo: 1 }, ownedFrames: [] },
    'users/u1': { username: 'tester', usernameLower: 'tester' },
    'userAchievements/u1/earned/lvl10': { id: 'lvl10', at: { __ms: Date.parse('2026-12-01T10:00:00Z') }, v: 1, src: 'auto', key: 'tester' },
    'userAchievements/u1/earned/creator': { id: 'creator', at: { __ms: Date.parse('2026-12-05T10:00:00Z') }, v: 1, src: 'admin', by: 'own1' }
  };
  const p = await E.newPage(b, ROOT, PORT, {}); const reqs = []; p.on('request', (r) => reqs.push(r.url()));
  await p.goto(base + '/', { waitUntil: 'load' }); await sleep(4000);
  check('لا شيء من الإنجازات يُحمَّل في الرئيسية (كسول)', !reqs.some((u) => /\/achievements\/|shared\/achievements/.test(u)), reqs.filter((u) => /achievements/.test(u)));
  await p.evaluate((fx) => { window.__fx = fx; }, fx); await p.evaluate(install, fx);
  await p.evaluate(() => achievementsOpen()); await sleep(2500);
  const W = await p.evaluate(() => window.__writes);
  check('المحرك سجّل المستحق فقط: lvl5 وrounds10', W.filter((w) => /earned/.test(w.path)).map((w) => w.data.id).sort().join() === 'lvl5,rounds10', W.map((w) => w.path));
  check('شكل المستند: id وat(خادم) وv وsrc=auto وkey', (() => { const w = W.find((x) => /earned\/lvl5/.test(x.path)); return w && w.data.id === 'lvl5' && w.data.src === 'auto' && w.data.v === 1 && w.data.key === 'tester' && w.data.at && w.data.at.__ts; })(), W[0]);
  check('لا تسجيل لـwins1 (لا انتصارات) ولا admin ولا games8 ولا المعطّل', !W.some((w) => /wins1|creator|games8|lvl10/.test(w.path)));
  check('الصفحة نشطة وبياناتها حقيقية: 4 مسجّلة من 6 ظاهرة', await p.evaluate(() => document.getElementById('pg-achievements').classList.contains('active')) && /٤ من ٦/.test(await p.evaluate(() => document.getElementById('ac-sum').textContent)), await p.evaluate(() => document.getElementById('ac-sum').textContent));
  const groups = await p.evaluate(() => [...document.querySelectorAll('#ac-body .ac-grp')].map((g) => g.querySelector('h2').childNodes[0].textContent.trim() + ':' + [...g.querySelectorAll('.ac-card')].map((c) => c.dataset.id).sort().join('+')));
  check('التجميع: مكتملة وقيد التقدم ومتاحة', groups.join('|').includes('مكتملة:creator+lvl10+lvl5+rounds10') && groups.join('|').includes('قيد التقدم:games8') && groups.join('|').includes('متاحة:wins1'), groups);
  check('شريط تقدم games8 = 3 من 8 (37%)', await p.evaluate(() => { const c = document.querySelector('.ac-card[data-id="games8"]'); return /٣ من ٨/.test(c.textContent) && c.querySelector('.ac-bar i').dataset.w === '37'; }));
  check('المعطّل المكتسب يظهر مكتسباً مع وسم «معطّل حالياً» (لا يُسحب)', await p.evaluate(() => { const c = document.querySelector('.ac-card[data-id="lvl10"]'); return c.classList.contains('done') && /معطّل حالياً/.test(c.textContent); }));
  check('الإنجاز الإداري يعرض «منح من فريق احسمها» وتاريخاً', await p.evaluate(() => /منح من فريق احسمها/.test(document.querySelector('.ac-card[data-id="creator"]').textContent) && /2026|٢٠٢٦/.test(document.querySelector('.ac-card[data-id="creator"] .ac-date').textContent)));
  await p.click('.ac-cat[data-cat="variety"]'); await sleep(400);
  check('تصفية التصنيف: المتنوع فقط', (await p.evaluate(() => [...document.querySelectorAll('#ac-body .ac-card')].map((c) => c.dataset.id).join())) === 'games8');
  await p.click('.ac-cat[data-cat="all"]'); await sleep(300);
  await p.click('.ac-card[data-id="lvl10"] [data-eq]'); await sleep(500);
  const eq = await p.evaluate(() => window.__fx['users/u1'].activeTitle);
  check('اجعله لقبي: يحفظ activeTitle في مستند المستخدم', eq && eq.id === 'lvl10' && eq.text === 'لاعب نشيط', eq);
  check('الزر يتبدل إلى «ألغِ اللقب»', /ألغِ اللقب/.test(await p.evaluate(() => document.querySelector('.ac-card[data-id="lvl10"]').textContent)));
  await p.click('.ac-card[data-id="lvl10"] [data-eq]'); await sleep(400);
  check('إلغاء اللقب', (await p.evaluate(() => window.__fx['users/u1'].activeTitle)) === null);
  // الجدولة بعد راوند
  await p.evaluate(() => { window.__writes.length = 0; window.__fx['levels/tester'].level = 12; window.__fx['achievementDefs/lvl10'].active = true; delete window.__fx['userAchievements/u1/earned/lvl10']; ehsAchSchedule(1); }); await sleep(1500);
  check('ehsAchSchedule بعد راوند يسجّل الإنجاز الجديد (lvl10) تلقائياً', (await p.evaluate(() => window.__writes.map((w) => w.path))).some((x) => /earned\/lvl10/.test(x)));
  // عدّاد الانتصارات: فوز واحد (وأخرى بنفس المفتاح) يكتب playerStats/{key}.wins بزيادة، بلا لمس XP
  await p.evaluate(() => { window.__writes.length = 0; levelsAwardWin({ uniqueId: 'tester', nickname: 'tester' }); levelsAwardWin({ uniqueId: 'tester', nickname: 'tester' }); return levelsFlush(); }); await sleep(1200);
  const ps = (await p.evaluate(() => window.__writes)).filter((w) => w.path === 'playerStats/tester');
  check('فوزان بنفس الدفعة ⇒ كتابة واحدة لـplayerStats/tester بزيادة 2 وحقول محددة', ps.length === 1 && (ps[0].data.wins.__increment === 2) && ps[0].data.key === 'tester' && Object.keys(ps[0].data).sort().join() === 'key,updatedAt,wins', ps);
  // غير مُفعَّلة (لا تعريفات في Firestore)
  const n = await E.newPage(b, ROOT, PORT, {}); await n.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  await n.evaluate((fx) => { window.__fx = { 'levels/tester': fx['levels/tester'], 'users/u1': fx['users/u1'] }; }, fx); await n.evaluate(install, fx);
  await n.evaluate(() => achievementsOpen()); await sleep(2500);
  check('بلا تعريفات مُفعَّلة: لافتة صادقة وبلا أي كتابة', /لم يفعّل فريق احسمها تسجيل الإنجازات/.test(await n.evaluate(() => document.getElementById('ac-body').textContent)) && (await n.evaluate(() => window.__writes.length)) === 0);
  check('التقدم الحقيقي يظهر رغم عدم التفعيل (فل 6)', /٦|٥/.test(await n.evaluate(() => document.querySelector('.ac-card[data-id="lvl5"]') ? document.querySelector('.ac-card[data-id="lvl5"]').textContent : '')) || (await n.evaluate(() => document.querySelectorAll('#ac-body .ac-card').length)) > 5);
  // ضيف
  const g = await E.newPage(b, ROOT, PORT, { user: false }); await g.goto(base + '/', { waitUntil: 'load' }); await sleep(3000);
  await g.evaluate(() => achievementsOpen()); await sleep(800);
  check('الضيف: لا تُفتح الصفحة', !(await g.evaluate(() => { const e = document.getElementById('pg-achievements'); return e && e.classList.contains('active'); })));
  // جوال
  const m = await E.newPage(b, ROOT, PORT, { viewport: { width: 390, height: 844 } }); await m.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  await m.evaluate((fx) => { window.__fx = fx; }, fx); await m.evaluate(install, fx); await m.evaluate(() => achievementsOpen()); await sleep(2500);
  check('الجوال: لا تمرير أفقي', (await m.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  await m.screenshot({ path: '/tmp/ach-m.png', fullPage: true }); await p.screenshot({ path: '/tmp/ach-d.png', fullPage: true });
  check('الدرج: عنصر الإنجازات موجود', await p.evaluate(() => !!document.querySelector('#side-drawer [data-page="achievements"]')));
  check('بلا أخطاء JavaScript', p._errors.filter((e) => !/webgl/i.test(e)).length === 0, p._errors);
  await b.close(); srv.close(); console.log(res.filter(Boolean).length + '/' + res.length + ' passed'); process.exit(res.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
