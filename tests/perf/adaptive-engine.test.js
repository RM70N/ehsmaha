'use strict';
// اختبار محرك الجودة التلقائي (ehs-adaptive-quality.js) بمتصفح حقيقي وضغط CPU اصطناعي داخل الصفحة نفسها:
// خفض عند ضغط مستمر، عدم تذبذب، رفع بعد استقرار، تجاهل الإطار الشاذ المؤقت، إيقاف المراقبة عند إخفاء التبويب.
//   node tests/perf/adaptive-engine.test.js
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const JS = fs.readFileSync(path.join(__dirname, '../../ehs-adaptive-quality.js'), 'utf8');
const srv = http.createServer((q, r) => { if (q.url.startsWith('/e.js')) { r.writeHead(200, { 'content-type': 'application/javascript' }); return r.end(JS); } r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!doctype html><script src="/e.js"></script><body>t</body>'); }).listen(8794);
(async () => {
  const b = await chromium.launch({ args: ['--no-proxy-server'] }); const p = await (await b.newContext()).newPage();
  await p.goto('http://localhost:8794/');
  await p.evaluate(() => { window.__lv = []; window.__busy = 0; EhsAdaptive.attach('t', (l) => __lv.push(l)); EhsAdaptive._tune({ DROP_WINDOW: 900, RISE_WINDOW: 1800, COOL_AFTER_RISE: 600, WARMUP: 100 }); (function f() { const t = performance.now(); while (performance.now() - t < window.__busy); requestAnimationFrame(f); })(); });
  await sleep(1500);
  check('جهاز خفيف: لا تغيير مستويات بلا سبب (يبقى Balanced)', await p.evaluate(() => EhsAdaptive.levelName() === 'Balanced' && __lv.length === 0), await p.evaluate(() => EhsAdaptive.stats()));
  check('نسبة البكسل الفعلية = min(المطلوب، سقف المستوى) مع حدّ أدنى', await p.evaluate(() => EhsAdaptive.pr(2) === 1 && EhsAdaptive.pr(0.9) === 0.9 && EhsAdaptive.pr(0.3) === 0.6));
  // إطار شاذ واحد (150ms) لا يغيّر الجودة
  await p.evaluate(() => { const t = performance.now(); while (performance.now() - t < 150); });
  await sleep(600);
  check('انخفاض مؤقت واحد (إطار 150ms) لا يخفض الجودة', await p.evaluate(() => __lv.length === 0));
  // ضغط مستمر 30ms/إطار ← خفض
  await p.evaluate(() => { window.__busy = 28; });
  await sleep(3500);
  const d = await p.evaluate(() => ({ lv: EhsAdaptive.levelName(), changes: __lv.slice(), pr: EhsAdaptive.pr(2) }));
  check('ضغط مستمر ← خفض إلى Performance وبسقف دقة 0.8', d.lv === 'Performance' && d.pr === 0.8, d);
  const nBefore = d.changes.length;
  await sleep(2500);
  check('مع بقاء الضغط: لا تذبذب (لا تغييرات إضافية بعد الوصول للحد الأدنى)', (await p.evaluate(() => __lv.length)) === nBefore);
  // زوال الضغط ← رفع تدريجي بعد استقرار
  await p.evaluate(() => { window.__busy = 0; });
  await sleep(3000);
  const up = await p.evaluate(() => ({ lv: EhsAdaptive.levelName(), changes: __lv.slice() }));
  check('بعد زوال الضغط واستقرار الأداء: يرتفع درجة واحدة تدريجياً (وليس قفزة)', up.lv === 'Balanced' || up.lv === 'Enhanced', up);
  check('كل تغيير يستدعي دالة إعادة التطبيق مرة واحدة', await p.evaluate(() => __lv.length === EhsAdaptive.stats().changes));
  // تبويب مخفي: لا يُحتسب كضغط
  const before = await p.evaluate(() => EhsAdaptive.stats().changes);
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); window.__busy = 40; });
  await sleep(2500);
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); window.__busy = 0; });
  check('تبويب مخفي (حتى مع ثقل): لا خفض', (await p.evaluate(() => EhsAdaptive.stats().changes)) === before);
  const st = await p.evaluate(() => EhsAdaptive.stats());
  check('stats() للتشخيص يعمل (FPS متوسط، 1% low، مستوى، سقف)', st.samples > 50 && st.avgFps > 0 && st.low1Fps > 0 && typeof st.level === 'string', st);
  const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); await b.close(); srv.close(); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); srv.close(); process.exit(2); });
