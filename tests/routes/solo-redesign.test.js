'use strict';
// التصميم الجديد لقسم الألعاب الفردية: 8 ألعاب بنفس المعرّفات، الأغلفة تُحمَّل كسولاً، الكرت يشغّل اللعبة الحقيقية،
// البحث والتصنيف، الصيانة، لا بقايا معاينة، لا أخطاء JS.
//   node tests/routes/solo-redesign.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8821;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = ['callcenter', 'dontlisten', 'oneletter', 'guesscountry', 'timersolo', 'memorybuttons', 'gwsolo', 'findballsolo'];
const FN = { callcenter: 'goCallCenter', dontlisten: 'goDontListen', oneletter: 'goSetupOneLetter', guesscountry: 'goSetupGuessCountry', timersolo: 'goSetupTimerSolo', memorybuttons: 'goSetupMemoryButtons', gwsolo: 'goSetupGwSolo', findballsolo: 'goSetupFindballSolo' };
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const p = await E.newPage(b, ROOT, PORT, { user: false }); const errs = []; p.on('pageerror', (e) => { if (!/no webgl/.test(e.message)) errs.push(e.message); });
  const artReq = []; p.on('request', (r) => { if (/solo-art\.js/.test(r.url())) artReq.push(r.url()); });
  await p.goto(base + '/', { waitUntil: 'domcontentloaded' }); await sleep(3000);
  check('الأغلفة لا تُحمَّل قبل دخول القسم', artReq.length === 0, artReq);
  await p.evaluate(() => show('solo-home')); await sleep(2500);
  check('الأغلفة تُحمَّل عند دخول القسم', artReq.length === 1);
  const info = await p.evaluate((tags) => ({
    tags: [...document.querySelectorAll('#pg-solo-home .gcard[data-tag]')].map((c) => c.dataset.tag),
    onclicks: Object.fromEntries([...document.querySelectorAll('#pg-solo-home .gcard[data-tag]')].map((c) => [c.dataset.tag, c.getAttribute('onclick')])),
    covers: document.querySelectorAll('#pg-solo-home .eh-solo-card .eh-solo-art').length,
    featured: document.querySelectorAll('#pg-solo-home .eh-solo-feat').length,
    preview: !!document.querySelector('.pv-bar,.pv-top,#pv-toast,#eh-preview-stubs'),
    count: document.querySelector('#pg-solo-home .eh-solo-count').textContent,
    overflow: document.documentElement.scrollWidth - innerWidth,
    ids: (() => { const m = {}; document.querySelectorAll('[id]').forEach((e) => { m[e.id] = (m[e.id] || 0) + 1; }); return Object.keys(m).filter((k) => m[k] > 1); })(),
  }), TAGS);
  check('8 ألعاب بنفس المعرّفات', JSON.stringify(info.tags) === JSON.stringify(TAGS), info.tags);
  check('كل كرت يستدعي دالته الأصلية', TAGS.every((t) => info.onclicks[t] === FN[t] + '()'), info.onclicks);
  check('أغلفة الكروت رُسمت', info.covers === 8, info.covers);
  check('قسم «وش بتلعب اليوم» فيه 3', info.featured === 3, info.featured);
  check('لا بقايا معاينة', !info.preview);
  check('العداد يعرض 8 ألعاب', /8|٨/.test(info.count), info.count);
  check('لا معرّفات مكررة في الصفحة', info.ids.length === 0, info.ids);
  check('لا تمرير أفقي', info.overflow <= 0, info.overflow);
  // بحث
  await p.fill('#pg-solo-home .eh-solo-search input', 'توقيت'); await sleep(300);
  let vis = await p.evaluate(() => [...document.querySelectorAll('#pg-solo-home .gcard[data-tag]:not([hidden])')].map((c) => c.dataset.tag));
  check('البحث بالاسم', vis.length === 1 && vis[0] === 'timersolo', vis);
  await p.fill('#pg-solo-home .eh-solo-search input', 'xxxxx'); await sleep(300);
  check('حالة عدم وجود نتائج', await p.evaluate(() => !document.querySelector('#pg-solo-home .eh-solo-empty').hidden));
  await p.evaluate(() => document.querySelector('#pg-solo-home .eh-solo-empty [data-eh=reset]').click()); await sleep(300);
  await p.evaluate(() => document.querySelector('#pg-solo-home .eh-solo-filters [data-cat=memory]').click()); await sleep(300);
  vis = await p.evaluate(() => [...document.querySelectorAll('#pg-solo-home .gcard[data-tag]:not([hidden])')].map((c) => c.dataset.tag).sort());
  check('تصنيف الذاكرة', JSON.stringify(vis) === JSON.stringify(['findballsolo', 'memorybuttons']), vis);
  await p.evaluate(() => document.querySelector('#pg-solo-home [data-eh=reset]').click()); await sleep(200);
  // صيانة: النظام الأصلي يضيف .disabled + شارة
  await p.evaluate(() => { const c = document.querySelector('#pg-solo-home .gcard[data-tag=timersolo]'); c.classList.add('disabled'); c.querySelector('[data-badge-slot]').className = 'badge maintenance'; c.querySelector('[data-badge-slot]').textContent = 'صيانة'; });
  await sleep(300);
  check('الصيانة تُظهر الكرت معطّلاً', await p.evaluate(() => document.querySelector('#pg-solo-home .gcard[data-tag=timersolo] .eh-solo-play').getAttribute('aria-disabled') === 'true'));
  await p.evaluate(() => { const c = document.querySelector('#pg-solo-home .gcard[data-tag=timersolo]'); c.classList.remove('disabled'); c.querySelector('[data-badge-slot]').className = 'badge'; c.querySelector('[data-badge-slot]').textContent = ''; });
  // اختر لي لعبة
  await p.evaluate(() => document.querySelector('#pg-solo-home .eh-solo-cta [data-eh=random]').click()); await sleep(1800);
  check('«اختر لي لعبة» يفتح الحوار بنتيجة', await p.evaluate(() => { const d = document.querySelector('#pg-solo-home .eh-solo-pick'); return d.open && d.querySelector('#eh-solo-pick-name').textContent.length > 2; }));
  await p.keyboard.press('Escape'); await sleep(300);
  // تشغيل حقيقي: ضغط الكرت يفتح صفحة إعداد اللعبة
  for (const [tag, page] of [['timersolo', 'setup-timersolo'], ['memorybuttons', 'setup-memorybuttons'], ['gwsolo', 'setup-gwsolo'], ['findballsolo', 'setup-findballsolo'], ['guesscountry', 'setup-guesscountry'], ['oneletter', 'setup-oneletter']]) {
    await p.evaluate(() => show('solo-home')); await sleep(400);
    await p.evaluate((t) => document.querySelector('#pg-solo-home .gcard[data-tag=' + t + '] .eh-solo-play').click(), tag); await sleep(900);
    const act = await p.evaluate(() => (document.querySelector('.page.active') || {}).id);
    check('زر «العب الآن» لـ ' + tag + ' يفتح ' + page, act === 'pg-' + page, act);
  }
  check('لا أخطاء JS', errs.length === 0, errs);
  for (const w of [360, 768, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.evaluate(() => show('solo-home')); await sleep(600); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); check('لا تمرير أفقي عند ' + w, o <= 0, o); }
  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
