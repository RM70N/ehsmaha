'use strict';
// الصفحة الرئيسية الجديدة (Next Generation): نفس الوظائف الحقيقية، لا بقايا معاينة، السجل هو المصدر، الألعاب الثلاث الجديدة مرتبطة.
//   node tests/routes/home-redesign.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8824;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const p = await E.newPage(b, ROOT, PORT, {}); const errs = [], ext = [];
  p.on('pageerror', (e) => { if (!/no webgl/i.test(e.message)) errs.push(e.message); });
  p.on('request', (r) => { const u = r.url(); if (!u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:') && !/fonts\.(googleapis|gstatic)\.com|gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com/.test(u)) ext.push(u); });
  await p.goto(base + '/', { waitUntil: 'load' }); await sleep(4000);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); show('home'); }); await sleep(2500);
  const s = await p.evaluate(() => {
    const q = (x) => document.querySelector(x), n = (x) => document.querySelectorAll(x).length;
    const reg = [...document.querySelectorAll('#pg-home .hlob-registry .gcard[data-tag]')].map((c) => c.dataset.tag);
    const ids = {}; document.querySelectorAll('[id]').forEach((e) => { ids[e.id] = (ids[e.id] || 0) + 1; });
    return {
      eh: !!q('#pg-home .eh'), oldHlob: !!q('#pg-home .hlob'), menu2: !!q('#eh-menu'), preview: !!q('#eh-preview-tools,#eh-pv-game'),
      reg, regN: reg.length, wall: n('#eh-wall > *'), count: (q('#home-lib-count') || {}).textContent, prem: n('#eh-premiere > *') + n('#eh-more-new > *'),
      realIds: ['home-conn-badge', 'home-conn-badge-text', 'home-quick-reconnect-btn', 'home-quick-reconnect-user', 'home-platform-status-bar', 'home-live-counter', 'home-live-counter-num', 'home-discord-btn', 'home-lib-head', 'home-lib-count', 'home-lib-filters', 'home-event-winners'].filter((i) => !q('#' + i)),
      dupIds: Object.keys(ids).filter((k) => ids[k] > 1), cluster: getComputedStyle(q('#top-right-cluster')).display,
      stubbed: ['homeOpenQuickConnect', 'homeQuickReconnectClick', 'topnavGoSection', 'openJam3atna', 'openWindowsApp', 'subathonOpen', 'openCodeRace', 'show', 'sideDrawerOpen'].filter((f) => typeof window[f] !== 'function' || /معاينة/.test(String(window[f]))),
      overflow: document.documentElement.scrollWidth - innerWidth, lobbyGo: typeof window.lobbyGoLibrary, art: typeof window.ehsGameArt,
    };
  });
  check('التصميم الجديد (.eh) ظاهر والقديم (.hlob) محذوف', s.eh && !s.oldHlob, s);
  check('لا قائمة ثانية ولا أدوات معاينة', !s.menu2 && !s.preview, s);
  check('معرّفات الوظائف الحقيقية كلها موجودة (ربط/حساب محفوظ/عدّاد/ديسكورد/فعاليات)', s.realIds.length === 0, s.realIds);
  check('لا معرّفات مكررة', s.dupIds.length === 0, s.dupIds);
  check('الألعاب الثلاث الجديدة في السجل', ['lastcard', 'spot', 'notwin'].every((t) => s.reg.includes(t)), s.reg.length);
  check('المكتبة تعرض كل ألعاب السجل (' + s.regN + ')', s.wall === s.regN && /٤|[0-9]/.test(s.count || ''), { wall: s.wall, regN: s.regN, count: s.count });
  check('العرض الأول مبني من شارات «جديد» الحقيقية', s.prem > 0, s.prem);
  check('دوال الموقع الحقيقية كلها موجودة وغير بديلة', s.stubbed.length === 0, s.stubbed);
  check('مجموعة الزر/الحساب العلوية للموقع مخفية بالرئيسية (لا قائمتين)', s.cluster === 'none', s.cluster);
  check('lobbyGoLibrary وehsGameArt متاحتان للأنظمة الأخرى', s.lobbyGo === 'function' && s.art === 'object', s);
  check('لا تمرير أفقي', s.overflow <= 0, s.overflow);
  // الأزرار تستدعي الدوال الحقيقية
  const calls = await p.evaluate(() => {
    const log = []; ['homeOpenQuickConnect', 'homeQuickReconnectClick', 'openJam3atna', 'openWindowsApp', 'subathonOpen', 'openCodeRace', 'sideDrawerOpen', 'sideDrawerGoLeaderboard'].forEach((f) => { const o = window[f]; window[f] = function () { log.push(f); }; window['__o_' + f] = o; });
    const click = (sel, i) => { const e = [...document.querySelectorAll(sel)][i || 0]; if (e) e.click(); return !!e; };
    click('#pg-home .nav-cta'); click('#home-quick-reconnect-btn'); click('#pg-home [data-act=menu]');
    [...document.querySelectorAll('#pg-home .foot button')].forEach((b) => { if (/ويندوز|السابثون|سباق الأكواد|المتصدرين/.test(b.textContent)) b.click(); });
    return log;
  });
  check('ابدأ بثاً/الحساب المحفوظ/القائمة تستدعي الدوال الأصلية', ['homeOpenQuickConnect', 'homeQuickReconnectClick', 'sideDrawerOpen'].every((f) => calls.includes(f)), calls);
  check('أزرار التذييل: ويندوز/السابثون/سباق الأكواد/المتصدرين', ['openWindowsApp', 'subathonOpen', 'openCodeRace', 'sideDrawerGoLeaderboard'].every((f) => calls.includes(f)), calls);
  await p.evaluate(() => { ['homeOpenQuickConnect', 'homeQuickReconnectClick', 'openJam3atna', 'openWindowsApp', 'subathonOpen', 'openCodeRace', 'sideDrawerOpen', 'sideDrawerGoLeaderboard'].forEach((f) => { window[f] = window['__o_' + f]; }); });
  // كروت الألعاب تشغّل الكرت الحقيقي
  for (const [tag, page] of [['lastcard', 'setup-lastcard'], ['spot', 'setup-spot'], ['notwin', 'setup-notwin'], ['cannon', 'setup-cannon'], ['cr', 'setup-cr']]) {
    await p.evaluate(() => show('home')); await sleep(400);
    await p.evaluate((t) => document.querySelector('#pg-home .wall [data-act=start][data-tag="' + t + '"]').click(), tag); await sleep(900);
    const act = await p.evaluate(() => (document.querySelector('.page.active') || {}).id);
    check('بدء «' + tag + '» من المكتبة يفتح ' + page, act === 'pg-' + page, act);
  }
  await p.evaluate(() => show('home')); await sleep(500);
  // البحث والتصنيف
  await p.evaluate(() => { const q = document.getElementById('eh-q'); q.value = 'بطاقة'; q.dispatchEvent(new Event('input')); }); await sleep(700);
  let w = await p.evaluate(() => [...document.querySelectorAll('#eh-wall > *')].map((e) => e.dataset.tag));
  check('البحث بالاسم يجد «البطاقة الأخيرة»', w.includes('lastcard') && w.length < 8, w);
  await p.evaluate(() => { document.getElementById('eh-reset').click(); }); await sleep(500);
  await p.evaluate(() => { const q = document.getElementById('eh-q'); q.value = 'رقم الكوب'; q.dispatchEvent(new Event('input')); }); await sleep(700);
  w = await p.evaluate(() => [...document.querySelectorAll('#eh-wall > *')].map((e) => e.dataset.tag));
  check('البحث بأمر الشات يجد «اعثر على الكورة»', w.includes('findball'), w);
  await p.evaluate(() => document.getElementById('eh-reset').click()); await sleep(400);
  const cats = await p.evaluate(() => [...document.querySelectorAll('#home-lib-filters button')].map((b) => b.textContent.trim().replace(/\s+/g, ' ')));
  check('فلاتر التصنيف بأعداد حقيقية', cats.length >= 5, cats);
  // الصيانة تعطّل البدء وتُظهر الشارة
  await p.evaluate(() => { const c = document.querySelector('#pg-home .hlob-registry .gcard[data-tag=sniper]'); c.classList.add('disabled'); const b = c.querySelector('[data-badge-slot]'); b.className = 'badge maintenance'; b.textContent = 'صيانة'; }); await sleep(700);
  check('الصيانة تظهر على الكرت', await p.evaluate(() => /صيانة/.test((document.querySelector('#eh-wall [data-tag=sniper]') || { textContent: '' }).textContent)));
  check('لا أخطاء JS', errs.length === 0, errs);
  check('لا طلبات خارجية غير الخطوط', ext.length === 0, ext.slice(0, 3));
  for (const wd of [360, 390, 768, 1024, 1440, 1920]) { await p.setViewportSize({ width: wd, height: 900 }); await p.evaluate(() => show('home')); await sleep(700); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); check('لا تمرير أفقي عند ' + wd, o <= 0, o); }
  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
