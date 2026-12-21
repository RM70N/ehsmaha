'use strict';
// مركز إحصائيات الستريمر في متصفح حقيقي (Firebase وهمي معزول). بيانات الجلسات هنا اصطناعية للاختبار فقط ولا تظهر لأي مستخدم.
//   node tests/routes/insights.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8843;
const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const NOW = Date.now(), H = 3600000, DAY = 86400000;
  const raw = {
    u1_a: { uid: 'u1', state: 'ended', start: NOW - 2 * H, ended: NOW - H, last: NOW - H, platform: 'tiktok', peak: 40, avgP: 20, rounds: { 1: { game: 'cr', name: 'سباق الشات', start: NOW - 2 * H, end: NOW - 2 * H + 300000, state: 'complete', parts: 40 }, 2: { game: 'ev', name: 'التصويت بالإقصاء', start: NOW - 1.5 * H, end: NOW - 1.5 * H + 120000, state: 'stopped', parts: 8 } },
      conn: { a: { to: 'connecting' }, b: { from: 'connecting', to: 'connected' }, c: { from: 'connected', to: 'reconnecting' }, d: { from: 'reconnecting', to: 'connected' } } },
    u1_b: { uid: 'u1', state: 'ended', start: NOW - 4 * DAY, ended: NOW - 4 * DAY + H, last: NOW - 4 * DAY + H, rounds: { 1: { game: 'cr', name: 'سباق الشات', start: NOW - 4 * DAY, end: NOW - 4 * DAY + 240000, state: 'complete' } } },
    u1_c: { uid: 'u1', state: 'lost', start: NOW - 20 * DAY, last: NOW - 20 * DAY + H }
  };
  // ---- ستريمر بجلسات
  const p = await E.newPage(b, ROOT, PORT, {}); const reqs = []; p.on('request', (r) => reqs.push(r.url()));
  await p.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  check('الصفحة لا تُحمَّل في الرئيسية (كسولة)', !reqs.some((u) => /\/insights\//.test(u)) && !(await p.evaluate(() => document.getElementById('pg-insights'))), reqs.filter((u) => /insights/.test(u)));
  const calls = await p.evaluate((raw) => {
    const f = window.__fb, c = []; f.rtdbOrderByChild = (x) => { c.push('ob:' + x); return {}; }; f.rtdbEqualTo = (x) => { c.push('eq:' + x); return {}; }; f.rtdbLimitToLast = (x) => { c.push('ll:' + x); return {}; };
    f.rtdbGet = async () => ({ val: () => raw, exists: () => true }); window.__calls = c; f.auth = f.auth || {}; f.auth.currentUser = { uid: 'u1' }; return null;
  }, raw);
  await p.evaluate(() => insightsOpen()); await sleep(1500);
  check('الصفحة نشطة بعد الفتح', await p.evaluate(() => document.getElementById('pg-insights').classList.contains('active')));
  check('الاستعلام: orderByChild(uid) + equalTo(uid الخاص به) + limitToLast(60)', JSON.stringify(await p.evaluate(() => window.__calls)) === '["ob:uid","eq:u1","ll:60"]', await p.evaluate(() => window.__calls));
  check('ملفات الصفحة طُلبت عند الفتح فقط', reqs.some((u) => /insights\/insights\.js/.test(u)) && reqs.some((u) => /insights-core\.js/.test(u)));
  const kp = async () => { await sleep(1200); return p.evaluate(() => [...document.querySelectorAll('#body .k')].map((k) => [k.querySelector('.kh').textContent.trim(), k.querySelector('.kv, .ring-v').textContent, ((k.querySelector('.ks') || {}).textContent || '') + ((k.querySelector('.legend') || {}).textContent || '')])); };
  let k = await kp(); const kv = (l) => (k.find((x) => x[0] === l) || [])[1];
  check('الافتراضي 7 أيام: جلستان وثلاث جولات', /٢/.test(kv('جلسات اللعب')) && /٣/.test(kv('الجولات')), k);
  check('ذروة المشاركين 40 ومتوسطها 20 (من جلسة فيها بيانات)', /٤٠/.test(kv('ذروة المشاركين')) && /٢٠/.test(kv('متوسط المشاركين')), k);
  check('نجاح الاتصال 100٪ وانقطاع واحد', /١٠٠/.test(kv('نجاح الاتصال')) && /١/.test(kv('مرات انقطاع الاتصال')), k);
  await p.click('#segIn button[data-r="today"]'); await sleep(400); k = await kp();
  check('اليوم: جلسة واحدة وجولتان', /١/.test(kv('جلسات اللعب')) && /٢/.test(kv('الجولات')), k);
  await p.click('#segIn button[data-r="30d"]'); await sleep(400); k = await kp();
  check('30 يوماً: 3 جلسات (منها منقطعة)', /٣/.test(kv('جلسات اللعب')) && /انقطعت/.test((k.find((x) => x[0] === 'جلسات اللعب') || [])[2]), k);
  await p.click('#segIn button[data-r="current"]'); await sleep(400);
  check('الجلسة الحالية بلا جلسة جارية: رسالة صادقة', /لا توجد جلسة جارية/.test(await p.evaluate(() => document.getElementById('body').textContent)));
  await p.click('#segIn button[data-r="last"]'); await sleep(400); k = await kp();
  check('آخر جلسة: جولتان', /٢/.test(kv('الجولات')), k);
  await p.click('#segIn button[data-r="custom"]'); await sleep(300);
  check('الفترة المخصصة تُظهر حقلي التاريخ', await p.evaluate(() => document.getElementById('custom').classList.contains('on')));
  await p.click('#segIn button[data-r="30d"]'); await sleep(300);
  const games = await p.evaluate(() => document.getElementById('pGames').textContent);
  check('جدول الألعاب فيه سباق الشات والتصويت', /سباق الشات/.test(games) && /التصويت بالإقصاء/.test(games));
  check('الجولات بلا بيانات مشاركين تعرض «غير متاح» لا رقماً مختلقاً', await p.evaluate(() => [...document.querySelectorAll('#body .rc')].some((d) => d.textContent.includes('—'))));
  check('ملاحظات الحدود ظاهرة (المشاركون ≠ المشاهدين، غير المسجّل)', /ليسوا مشاهدي البث/.test(await p.evaluate(() => document.getElementById('body').textContent)) && /الفريدون/.test(await p.evaluate(() => document.getElementById('body').textContent)));
  await p.evaluate(() => document.getElementById('ix-csv-all').click()); await sleep(300);
  const csv = await p.evaluate(() => window.__ixLastCsv);
  check('تنزيل CSV الفترة: BOM وترويسة وثلاثة أسطر بيانات', csv.charCodeAt(0) === 0xfeff && csv.split('\r\n').length === 5, csv.split('\r\n').length);
  await p.evaluate(() => document.querySelector('#body [data-csv="round"]').click()); await sleep(300);
  check('تنزيل CSV جلسة', /اللعبة/.test(await p.evaluate(() => window.__ixLastCsv)));
  check('إعادة تحميل الصفحة تستعمل الكاش (لا قراءة ثانية خلال 5 دقائق)', (await p.evaluate(async () => { let n = 0; const g = window.__fb.rtdbGet; window.__fb.rtdbGet = async (...a) => { n++; return g(...a); }; window.EhsInsights.open(); await new Promise((r) => setTimeout(r, 600)); return n; })) === 0);
  check('بلا أخطاء JavaScript', p._errors.filter((e) => !/webgl/i.test(e)).length === 0, p._errors);

  // ---- ستريمر بلا جلسات
  const e = await E.newPage(b, ROOT, PORT, {}); await e.goto(base + '/', { waitUntil: 'load' }); await sleep(3000);
  await e.evaluate(() => { const f = window.__fb; f.auth = f.auth || {}; f.auth.currentUser = { uid: 'u1' }; f.rtdbGet = async () => ({ val: () => null, exists: () => false }); return insightsOpen(); }); await sleep(1200);
  check('بلا جلسات: حالة فارغة صادقة بلا أرقام وهمية', /ما عندك جلسات مسجّلة/.test(await e.evaluate(() => document.getElementById('body').textContent)) && (await e.evaluate(() => document.querySelectorAll('#body .k').length)) === 0);
  // ---- خطأ شبكة
  const x = await E.newPage(b, ROOT, PORT, {}); await x.goto(base + '/', { waitUntil: 'load' }); await sleep(3000);
  await x.evaluate(() => { const f = window.__fb; f.auth = f.auth || {}; f.auth.currentUser = { uid: 'u1' }; f.rtdbGet = async () => { const e = new Error('denied'); e.code = 'PERMISSION_DENIED'; throw e; }; return insightsOpen(); }); await sleep(1200);
  check('فشل التحميل: رسالة وزر إعادة محاولة', await x.evaluate(() => !!document.getElementById('ix-retry')));
  // ---- ضيف
  const g = await E.newPage(b, ROOT, PORT, { user: false }); await g.goto(base + '/', { waitUntil: 'load' }); await sleep(3000);
  await g.evaluate(() => insightsOpen()); await sleep(800);
  check('الضيف: لا تُفتح الصفحة (ولا يُطلب أي ملف منها)', !(await g.evaluate(() => { const el = document.getElementById('pg-insights'); return el && el.classList.contains('active'); })));
  // ---- القائمة الجانبية + الجوال
  check('عنصر «إحصائياتي كستريمر» في القائمة الجانبية', await p.evaluate(() => !!document.querySelector('#side-drawer [data-page="insights"]')));
  const m = await E.newPage(b, ROOT, PORT, { viewport: { width: 390, height: 844 } }); await m.goto(base + '/', { waitUntil: 'load' }); await sleep(3000);
  await m.evaluate((raw) => { const f = window.__fb; f.auth = f.auth || {}; f.auth.currentUser = { uid: 'u1' }; f.rtdbGet = async () => ({ val: () => raw, exists: () => true }); return insightsOpen(); }, raw); await sleep(1500);
  check('الجوال: لا تمرير أفقي للصفحة', (await m.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, await m.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  await m.screenshot({ path: '/tmp/insights-m.png' }); await p.screenshot({ path: '/tmp/insights-d.png' });
  await b.close(); srv.close(); console.log(res.filter(Boolean).length + '/' + res.length + ' passed'); process.exit(res.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
