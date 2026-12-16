'use strict';
// لا ريفرش مفاجئ أبداً: لا تحديث تلقائي، والأمر اليدوي من المالك فقط وبشروطه (خط أساس، انتهاء صلاحية، لا قطع لبث، لا شاشة لعبة).
//   node tests/routes/no-reload.test.js <deploy_dir>
const path = require('path'); const fs = require('fs'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8961;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const base = 'http://localhost:' + PORT;
async function fresh(b, route, init) {
  const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } }); p.nav = 0; p.errs = [];
  p.on('load', () => { p.nav++; });   // تحميل كامل فقط (لا pushState)
  p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) p.errs.push(e.message.slice(0, 140)); });
  await p.addInitScript(() => { window.__fakeRich = true; });
  if (init) await p.addInitScript(init);
  await p.goto(base + (route || '/'), { waitUntil: 'load' }); await sleep(4000);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); show('home'); });
  return p;
}
const press = (p, ms) => p.evaluate((ms) => window.__fakeFs.emit('siteUpdates/current', { forceReloadAt: { __ms: ms } }), ms);
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch();
  // ===== 1) فحص ثابت: كل مواضع إعادة التحميل المتبقية في الكود المنشور =====
  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const reloads = []; idx.split('\n').forEach((ln) => { const i = ln.indexOf('location.reload('); if (i >= 0 && !/\/\/|\/\*|<!--/.test(ln.slice(0, i))) reloads.push(ln.trim().slice(0, 140)); });
  check('index.html: مواضع location.reload المتبقية = أمر المالك + زر إعادة المحاولة بشاشة التحميل فقط', reloads.length === 2, reloads);
  check('لا فحص تحديث دوري: autoUpdateCheck/version.json غير مستدعاة ولا مؤقت لها', !/setInterval\(autoUpdateCheck/.test(idx) && !/fetch\('\/version\.json/.test(idx));
  check('لا Service Worker ولا meta refresh في التطبيق', !/serviceWorker\.register/.test(idx) && !/http-equiv=["']refresh/i.test(idx.replace(/<noscript>[\s\S]*?<\/noscript>/g, '')));
  // ===== 2) خمول طويل + تغيّر النسخة المنشورة + ترويسات متغيّرة = لا ريفرش =====
  let p = await fresh(b, '/', () => {});
  let ver = 'A', et = 0;
  await p.route('**/version.json*', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { etag: '"' + (++et) + '"' }, body: JSON.stringify({ v: ver }) }));
  await p.route(base + '/', (r) => r.continue({ headers: Object.assign({}, r.request().headers(), { 'cache-control': 'no-cache' }) }));
  const n0 = p.nav;
  for (let i = 0; i < 6; i++) { ver = i < 2 ? 'A' : 'B' + i; await p.evaluate(() => { try { autoUpdateCheck(); } catch (e) {} }); await sleep(500); }
  await p.evaluate(() => { try { autoUpdateTryReloadNow(); } catch (e) {} });
  await sleep(70000);   // أطول من دورة الفحص القديمة (60ث)
  check('نزول نسخة جديدة + 70 ثانية خمول: لا ريفرش إطلاقاً', p.nav === n0, p.nav - n0);
  await p.context().close();
  // ===== 3) أمر قديم (ضغطة سابقة) لا يسبب ريفرش في تاب/جلسة جديدة =====
  p = await fresh(b, '/', () => {});
  const o = p.nav;
  await press(p, Date.now() - 3 * 86400000); await sleep(800);      // أول لقطة = خط الأساس
  await p.evaluate(() => forceReloadTry()); await sleep(1500);
  await press(p, Date.now() - 3 * 86400000 + 1000); await sleep(800);      // قيمة أقدم لكن أكبر رقمياً: تبقى مرفوضة
  await p.evaluate(() => forceReloadTry()); await sleep(1500);
  check('ضغطة قديمة للمالك قبل فتح الصفحة: لا ريفرش (حتى لو تكررت اللقطة)', p.nav === o, p.nav - o);
  // ===== 5) شاشة لعبة/إعداد = لا ريفرش =====
  await p.evaluate(() => { show('setup-cr'); });
  await press(p, Date.now()); await sleep(800);
  await p.evaluate(() => forceReloadTry()); await sleep(1500);
  check('أمر المالك وهو بشاشة إعداد لعبة: لا ريفرش', p.nav === o, p.nav - o);
  // ===== 6) انتهاء صلاحية الأمر =====
  await p.evaluate(() => { forceReloadPendingSince = Date.now() - 100 * 60 * 1000; show('home'); });
  await p.evaluate(() => forceReloadTry()); await sleep(1500);
  check('أمر منتهي الصلاحية (>90 دقيقة) يسقط ولا يُنفَّذ لاحقاً', p.nav === o && (await p.evaluate(() => forceReloadPendingMs)) === 0, p.nav - o);
  await p.evaluate(() => forceReloadTry()); await sleep(800);
  check('بقاؤه ساقطاً بعد عودة الشروط', p.nav === o);
  // ===== 7) أمر صريح حديث + صفحة آمنة + بلا بث = ريفرش واحد فقط =====
  const CMD = Date.now() + 5000;
  await press(p, CMD); await sleep(1500);
  await p.waitForLoadState('load'); await sleep(3500);
  check('أمر المالك الصريح (صفحة آمنة، بلا بث): ريفرش واحد بالضبط', p.nav === o + 1, p.nav - o);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); });
  const o2 = p.nav;
  await press(p, CMD); await sleep(1500);       // نفس الأمر بعد إعادة التحميل: لا تكرار
  check('نفس الأمر لا يُنفَّذ مرتين (حلقة ريفرش)', p.nav === o2, p.nav - o2);
  check('لا أخطاء JS', p.errs.length === 0, p.errs);
  await p.context().close();
  // ===== 7b) الأمر يُؤجَّل أثناء اللعب ثم يُنفَّذ بعد خروج اللاعب من الراوند =====
  p = await fresh(b, '/', () => {});
  await p.evaluate(() => { homeConnections.tiktok = { ws: {}, username: 's' }; homeConnState.tiktok = { state: 'connected' }; show('setup-cr'); });
  await press(p, 1); await sleep(500);
  const oq = p.nav; await press(p, Date.now()); await sleep(1500);
  await p.evaluate(() => forceReloadTry()); await sleep(1500);
  check('أثناء اللعب: الأمر مؤجَّل (لا ريفرش)', p.nav === oq && (await p.evaluate(() => forceReloadPendingMs)) > 0, p.nav - oq);
  await p.evaluate(() => { show('home'); forceReloadTry(); }); await sleep(500); await p.waitForLoadState('load'); await sleep(3000);
  check('بعد انتهاء الراوند/الخروج منه: ينفَّذ الريفرش مرة واحدة', p.nav === oq + 1, p.nav - oq);
  await p.context().close();
  // ===== 8) فتح لعبة وبقاء 3 دقائق خاملاً مع بث مربوط: لا ريفرش =====
  p = await fresh(b, '/', () => {});
  await p.evaluate(() => { homeConnections.tiktok = { ws: {}, username: 's' }; homeConnState.tiktok = { state: 'connected' }; localStorage.setItem('streamerSavedUsername', 's'); show('setup-cr'); });
  const o3 = p.nav; await sleep(130000);
  check('ستريمر بشاشة إعداد + بث مربوط 130 ثانية: لا ريفرش ولا خروج', p.nav === o3 && (await p.evaluate(() => (document.querySelector('.page.active') || {}).id)) === 'pg-setup-cr');
  await p.context().close();
  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
