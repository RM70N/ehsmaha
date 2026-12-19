'use strict';
// اختبار الظهور في البحث على مجلد النشر، معزول تماماً (Firebase وهمي، لا شبكة خارجية).
//   node tests/seo/seo.test.js <مجلد_النشر>
const fs = require('fs'), path = require('path'); const E = require('../routes/env');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '../..')), PORT = 8931;
const SEO = require('../../shared/seo.js'); const { ROUTES } = require('../../shared/routes.js');
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 600) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const byKey = {}; ROUTES.forEach((r) => { byKey[r.key] = r; });
  const state = (p) => p.evaluate(() => { const g = (s, a) => { const n = document.querySelector(s); return n ? n.getAttribute(a || 'content') : null; }; return { path: location.pathname, search: location.search, t: document.title, d: g('meta[name=description]'), c: g('link[rel=canonical]', 'href'), robots: g('meta[name=robots]'), og: g('meta[property="og:url"]'), ogt: g('meta[property="og:title"]'), h1: ((document.querySelector('main h1') || {}).textContent) || null, page: (document.querySelector('.page.active') || {}).id || null, ld: (document.getElementById('ehs-ld') || {}).textContent || null, pend: window.EhsRouter ? EhsRouter._state().pending : undefined }; });
  const wait = async (p, fn, ms = 20000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { try { s = await state(p); if (fn(s)) return s; } catch (e) {} await sleep(200); } return s; };
  const open = async (url, opts) => { const p = await E.newPage(b, ROOT, PORT, opts); p._bad = []; p.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) p._bad.push(r.status() + ' ' + r.url().replace(base, '')); }); await p.goto(base + url, { waitUntil: 'domcontentloaded' }); return p; };
  const matches = (s, key, p) => s && s.t === SEO.PAGES[key].t && s.c === SEO.url(p) && s.d === SEO.PAGES[key].d && s.og === SEO.url(p) && s.ogt === SEO.PAGES[key].t && /^index/.test(s.robots) && (!s.ld || JSON.parse(s.ld)['@graph'] || JSON.parse(s.ld).url === SEO.url(p));

  // 1) كل صفحة عامة كزائر، بدون JavaScript: المحتوى والبيانات من أول HTML
  const all = [['guide', '/streamer-games']].concat(SEO.GUIDE_PAGES.map((g) => [g.key, g.path]), ROUTES.filter((r) => SEO.PAGES[r.key]).map((r) => [r.key, r.path]));
  let p = await open('/faq/', { user: false, context: { javaScriptEnabled: false } }); let bad = [];
  for (const [k, pth] of all) {
    await p.goto(base + pth + '/');
    const h1 = await p.textContent('main h1'), t = await p.title(), c = await p.getAttribute('link[rel=canonical]', 'href');
    if (h1 !== SEO.PAGES[k].h1 || t !== SEO.PAGES[k].t || c !== SEO.url(pth)) bad.push([pth, h1, t, c]);
  }
  check('بدون JS: ' + all.length + ' صفحة تعرض H1 والعنوان والـcanonical الصحيحة', !bad.length, bad.slice(0, 5));
  await p.goto(base + '/');
  check('بدون JS: الرئيسية تعرض صفحة الزائر لا شاشة تحميل', await p.isVisible('#landing-hero-title') && !(await p.isVisible('#auth-loader')));
  await p.context().close();

  // 2) الزائر مع JS: تبقى صفحة التعريف دون تحويل ولا تحميل التطبيق
  p = await open('/flag-guess/', { user: false }); await sleep(2500); let s = await state(p);
  check('زائر على /flag-guess/: يبقى على صفحة التعريف', s.h1 === SEO.PAGES.flagguess.h1 && s.path === '/flag-guess/' && s.page === null && matches(s, 'flagguess', '/flag-guess'), s);
  // 3) «العب الآن» ثم الدخول يعيد لنفس اللعبة دون حلقة
  await p.click('a.play'); s = await wait(p, (x) => x.pend === 'flagguess' && x.page);
  check('«العب الآن» كزائر: التطبيق يطلب الدخول واللعبة معلّقة', s.pend === 'flagguess' && s.page !== 'pg-home', s);
  await p.evaluate(() => { currentUser = { uid: 'u1', email: 't@example.invalid' }; currentUsername = 'tester'; EhsRouter.afterAuth(); });
  s = await wait(p, (x) => !x.pend && x.path.startsWith('/flag-guess') && x.page && !/landing|auth/.test(x.page));
  const gamePage = s.page;
  check('بعد الدخول تفتح خمّن العلم نفسها', !s.pend && s.path.startsWith('/flag-guess') && /flag/i.test(gamePage || ''), s);
  await p.context().close();

  // 4) مسجّل: فتح مباشر ثم تنقّل داخلي ورجوع ورئيسية، وكل البيانات تتغير
  p = await open('/flag-guess/'); s = await wait(p, (x) => x.page === gamePage);
  check('مسجّل على /flag-guess/ يفتح اللعبة مباشرة', s.page === gamePage && matches(s, 'flagguess', '/flag-guess'), s);
  await p.evaluate(() => EhsRouter.open('guesscountry')); s = await wait(p, (x) => x.path === '/guess-country');
  check('تنقّل داخلي إلى /guess-country يغيّر العنوان والوصف وcanonical وOG', matches(s, 'guesscountry', '/guess-country'), s);
  await p.goBack(); s = await wait(p, (x) => x.path.startsWith('/flag-guess')); await sleep(600); s = await state(p);
  check('الرجوع يعيد بيانات خمّن العلم', matches(s, 'flagguess', '/flag-guess'), s);
  await p.evaluate(() => show('home')); await sleep(800); s = await state(p);
  check('الرئيسية تعيد بيانات الرئيسية', s.path === '/' && s.t === SEO.PAGES.home.t && s.c === SEO.SITE + '/', s);
  await p.evaluate(() => EhsRouter.open('profile')); s = await wait(p, (x) => x.path === '/profile');
  check('/profile: noindex وبلا canonical', /noindex/.test(s.robots) && s.c === null, s);
  await p.context().close();

  // 5) حرب الدول: من البطاقة، تحديث، رابط قديم، ?r=cw
  for (const u of ['/country/', '/games/harb-al-duwal/', '/?r=cw']) {
    p = await open(u); s = await wait(p, (x) => x.page === 'pg-setup-countrywar');
    check('مسجّل ' + u + ' يفتح حرب الدول', s.page === 'pg-setup-countrywar' && s.path.replace(/\/$/, '') === '/country', s);
    await p.reload(); s = await wait(p, (x) => x.page === 'pg-setup-countrywar');
    check('تحديث ' + u + ' يبقى على حرب الدول', s.page === 'pg-setup-countrywar', s);
    await p.context().close();
  }
  p = await open('/'); await wait(p, (x) => x.page === 'pg-home');
  await p.evaluate(() => EhsRouter.open('cw')); s = await wait(p, (x) => x.page === 'pg-setup-countrywar');
  check('فتح حرب الدول من الرئيسية يعطي /country وبياناتها', matches(s, 'cw', '/country'), s);
  await p.context().close();

  // 6) الروابط القديمة كزائر تصل لنفس اللعبة
  p = await open('/games/shad-al-habl/', { user: false }); bad = []; let n = 0;
  for (const r of ROUTES) for (const l of r.legacy) {
    n++; await p.goto(base + l + '/?utm_source=x'); s = await wait(p, (x) => x.path === r.path + '/' && x.h1);
    if (s.h1 !== SEO.PAGES[r.key].h1 || s.c !== SEO.url(r.path) || s.search !== '?utm_source=x') bad.push([l, s]);
  }
  check(n + ' رابط قديم تصل لوجهتها مع بقاء الاستعلام', !bad.length, bad.slice(0, 4));
  await p.context().close();

  // 7) 404 ونوع المحتوى والأصول
  p = await open('/', { user: false });
  const http = await p.evaluate(async () => { const o = {}; for (const u of ['/sitemap.xml', '/robots.txt', '/og-image.png', '/nope-' + 'x1/y', '/assets/none.png', '/ahmed-2024']) { const r = await fetch(u); o[u] = [r.status, r.headers.get('content-type')]; } return o; });
  check('sitemap/robots/صورة المشاركة 200 بنوعها، والمفقود 404', http['/sitemap.xml'][0] === 200 && /xml/.test(http['/sitemap.xml'][1]) && /text\/plain/.test(http['/robots.txt'][1]) && /image\/png/.test(http['/og-image.png'][1]) && http['/nope-x1/y'][0] === 404 && http['/assets/none.png'][0] === 404, http);
  await p.context().close();
  p = await open('/ahmed-2024', { user: false }); await sleep(2500); s = await state(p);
  check('رابط إحالة: يبقى مساره، noindex وبلا canonical', s.path === '/ahmed-2024' && /noindex/.test(s.robots) && s.c === null, s);
  await p.context().close();

  // 8) أصول الصفحات المتداخلة + جوال بلا تمرير أفقي
  for (const vp of [{ width: 360, height: 740 }, { width: 1280, height: 800 }]) {
    p = await open('/dont-listen/', { user: false, viewport: vp }); bad = [];
    for (const [, pth] of all) { await p.goto(base + pth + '/'); const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 1) bad.push([pth, w]); }
    check('عرض ' + vp.width + ': لا تمرير أفقي ولا 4xx في الصفحات العامة', !bad.length && !p._bad.length && !p._errors.length, [bad.slice(0, 3), p._bad.slice(0, 3), p._errors.slice(0, 3)]);
    await p.context().close();
  }
  await b.close(); srv.close();
  const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
