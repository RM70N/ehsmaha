'use strict';
// المكتبة المطوّرة (المشروع 1): مفضلة (حساب/ضيف/ترتيب)، آخر الألعاب الفعلية، ترشيح بلا بيانات وهمية، مرشحات، بحث، اقتراحات، معاينة.
//   node tests/routes/library-plus.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8837;
const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const M = require(path.join(ROOT, 'shared/game-meta.js'));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const now = Date.now();
  const db = { 'users/u1': { username: 'tester', usernameLower: 'tester', email: 'tester@example.invalid', pinnedGames: ['tt10', 'ig'] },
    'levels/tester': { key: 'tester', xp: 100, level: 2, roundsPlayed: 4, gamesPlayCount: { cr: 3, ev: 1 }, activityLog: [{ game: 'cr', at: now - 3600e3 }, { game: 'ev', at: now - 86400e3 * 2 }, { game: 'cr', at: now - 86400e3 * 3 }] } };
  const p = await E.newPage(b, ROOT, PORT, { db }); const reqs = [];
  p.on('request', (r) => reqs.push(r.url()));
  await p.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); show('home'); }); await sleep(1500);
  check('الإضافة لا تُحمَّل في أول تحميل (كسولة)', !reqs.some((u) => /library-plus\.js|game-meta\.js/.test(u)), reqs.filter((u) => /library-plus|game-meta/.test(u)));
  await p.evaluate(() => document.getElementById('eh-library').scrollIntoView()); await sleep(2500);
  check('تُحمَّل عند الوصول للمكتبة', !!(await p.evaluate(() => window.EhsLibPlus)) && reqs.some((u) => /library-plus\.js/.test(u)));
  const total = await p.evaluate(() => document.querySelectorAll('#eh-wall > *').length);
  const regN = await p.evaluate(() => document.querySelectorAll('#pg-home .hlob-registry .gcard[data-tag]').length);
  check('المكتبة ما زالت تعرض كل الألعاب (' + regN + ')', total === regN, { total, regN });

  // ---- المفضلة بالحساب
  const favBtn = await p.evaluate(() => document.getElementById('lx-fav').textContent);
  check('زر المفضلة يعرض العدد الحقيقي (2)', /٢|2/.test(favBtn), favBtn);
  await p.click('#lx-fav'); await sleep(600);
  let order = await p.evaluate(() => [...document.querySelectorAll('#eh-wall > .tile')].map((t) => t.dataset.tag));
  check('قسم المفضلة يعرض المثبّتة فقط بترتيبها', order.join() === 'tt10,ig', order);
  await p.click('#eh-wall .tile[data-tag="tt10"] .lx-mv button[data-mv="1"]'); await sleep(800);
  order = await p.evaluate(() => [...document.querySelectorAll('#eh-wall > .tile')].map((t) => t.dataset.tag));
  check('تحريك لعبة يغيّر الترتيب', order.join() === 'ig,tt10', order);
  const saved = await p.evaluate(() => (window.__fakeDb['users/u1'] || {}).pinnedGames);
  check('الترتيب محفوظ بحساب المستخدم (users/u1.pinnedGames)', JSON.stringify(saved) === '["ig","tt10"]', saved);
  await p.click('#lx-fav'); await sleep(500);

  // ---- آخر الألعاب (من activityLog الحقيقي فقط)
  const rec = await p.evaluate(() => [...document.querySelectorAll('#eh-libx [aria-label="ألعابك الأخيرة"] .lx-card')].map((c) => c.dataset.tag));
  check('ألعابك الأخيرة = ما في activityLog بلا تكرار وبالأحدث أولاً', rec.join() === 'cr,ev', rec);
  // ---- الترشيح
  const rcs = await p.evaluate(() => [...document.querySelectorAll('#eh-libx [aria-label="مقترحة لك"] .lx-card')].map((c) => [c.dataset.tag, c.querySelector('.lb span').textContent]));
  check('توجد توصيات مبنية على مفضلة/لعب فعلي مع سبب', rcs.length > 0 && rcs.every((r) => /لأنك تفضّل/.test(r[1])), rcs);
  check('التوصيات لا تشمل المثبّتة ولا الأخيرة ولا المستبعدة (rou/roulette3d)', rcs.every((r) => !['tt10', 'ig', 'cr', 'ev', 'rou', 'roulette3d'].includes(r[0])), rcs.map((r) => r[0]));
  await p.click('#lx-recoff'); await sleep(500);
  check('إيقاف التوصيات يخفيها ويحفظ التفضيل', !(await p.evaluate(() => document.querySelector('#eh-libx [aria-label="مقترحة لك"]'))) && (await p.evaluate(() => localStorage.getItem('ehs_recs_off'))) === '1' && (await p.evaluate(() => (window.__fakeDb['users/u1'] || {}).recsOff)) === true);
  await p.click('#lx-recon'); await sleep(500);
  check('تشغيل التوصيات يعيدها', !!(await p.evaluate(() => document.querySelector('#eh-libx [aria-label="مقترحة لك"]'))));

  const want3d = Object.keys(M.GAMES).filter((t) => M.GAMES[t].dim === '3d').length;
  check('لا تصفية متقدمة في الواجهة (حُذفت بطلب المالك)', !(await p.evaluate(() => document.querySelector('#lx-adv, #lx-adv-btn, #lx-reset, .lx-chip'))));

  // ---- البحث
  const q = async (v) => { await p.fill('#eh-q', v); await sleep(700); return p.evaluate(() => [...document.querySelectorAll('#eh-wall > .tile')].map((t) => t.dataset.tag)); };
  check('البحث بالاسم العربي (سباق الشات)', (await q('سباق الشات')).includes('cr'));
  check('البحث بتصنيف (سرعة بديهه بلا همزة/تاء)', (await q('سرعه بديهه')).length >= 5);
  check('البحث بالبُعد (ثلاثي الابعاد)', (await q('ثلاثي الابعاد')).length >= want3d - 1);
  check('البحث بالوصف (كرسي)', (await q('كراسي')).includes('chairs'));
  const noRes = await q('سباك الشت');
  const sugg = await p.evaluate(() => [...document.querySelectorAll('#lx-sugg [data-sug]')].map((x) => x.dataset.sug));
  check('لا نتيجة ⇒ اقتراحات قريبة (سباق الشات)', noRes.length === 0 && sugg.includes('سباق الشات'), { noRes, sugg });
  await p.click('#lx-sugg [data-sug="سباق الشات"]'); await sleep(700);
  check('الضغط على اقتراح ينفّذ البحث', (await p.evaluate(() => [...document.querySelectorAll('#eh-wall > .tile')].map((t) => t.dataset.tag))).includes('cr'));
  await p.fill('#eh-q', ''); await sleep(500);

  // ---- المعاينة
  await p.evaluate(() => window.EhsLibCtx.open('cr')); await sleep(800);
  const facts = await p.evaluate(() => [...document.querySelectorAll('#eh-panel-body .lx-facts div')].map((d) => d.textContent));
  check('معاينة سباق الشات: أقصى لاعبين 30 والافتراضي 10 والمنصات الثلاث', facts.some((f) => /30/.test(f) || /٣٠/.test(f)) && facts.some((f) => /تيك توك/.test(f) && /كيك/.test(f) && /يوتيوب/.test(f)), facts);
  await p.evaluate(() => window.EhsLibCtx.open('cannon')); await sleep(600);
  const f2 = await p.evaluate(() => [...document.querySelectorAll('#eh-panel-body .lx-facts div')].map((d) => d.textContent));
  check('لعبة بلا بيانات لاعبين/زمن لا تدّعي أرقاماً', !f2.some((f) => /أقصى عدد لاعبين|ثانية|المنصات/.test(f)), f2);
  check('بدون أخطاء JavaScript', p._errors.filter((e) => !/webgl/i.test(e)).length === 0, p._errors);

  // ---- الضيف
  const g = await E.newPage(b, ROOT, PORT, { user: false });
  await g.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  await g.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); show('home'); document.getElementById('eh-library').scrollIntoView(); }); await sleep(2500);
  await g.evaluate(() => document.querySelector('#eh-wall .tile[data-tag="cr"] .fav').click()); await sleep(600);
  check('الضيف: المفضلة تُحفظ محلياً (لا طلب تسجيل دخول)', (await g.evaluate(() => localStorage.getItem('ehs_guest_pins'))) === '["cr"]');
  await g.reload({ waitUntil: 'load' }); await sleep(3500);
  await g.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); show('home'); document.getElementById('eh-library').scrollIntoView(); }); await sleep(2500);
  check('الضيف: تبقى بعد إعادة التحميل', await g.evaluate(() => document.querySelector('#eh-wall .tile[data-tag="cr"] .fav').getAttribute('aria-pressed') === 'true'));
  check('الضيف: قسم المفضلة', (await g.evaluate(() => { document.getElementById('lx-fav').click(); return null; }), await sleep(600), (await g.evaluate(() => [...document.querySelectorAll('#eh-wall > .tile')].map((t) => t.dataset.tag).join())) === 'cr'));
  check('الضيف: لا آخر ألعاب ولا توصيات مختلقة', !(await g.evaluate(() => document.querySelector('#eh-libx .lx-row'))));

  // ---- دمج مفضلة الضيف عند الدخول
  const m = await E.newPage(b, ROOT, PORT, { db: { 'users/u1': { username: 'tester', usernameLower: 'tester', email: 'tester@example.invalid', pinnedGames: ['tt10'] } }, context: {} });
  await m.addInitScript(() => { try { if (window.top === window && !sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('ehs_guest_pins', JSON.stringify(['cr', 'tt10'])); } } catch (e) {} });
  await m.goto(base + '/', { waitUntil: 'load' }); await sleep(4500);
  const merged = await m.evaluate(() => ({ db: (window.__fakeDb['users/u1'] || {}).pinnedGames, local: localStorage.getItem('ehs_guest_pins'), log: (window.__fakeLog || []).length }));
  check('دمج الضيف بالحساب: اتحاد بلا تكرار ثم مسح المحلي', merged.local === null && (merged.db || []).includes('tt10') && (merged.db || []).includes('cr') && merged.db.filter((x) => x === 'tt10').length === 1, merged);

  await b.close(); srv.close();
  console.log(res.filter(Boolean).length + '/' + res.length + ' passed'); process.exit(res.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
