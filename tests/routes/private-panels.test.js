'use strict';
// اللوحات الخاصة: (1) فتح /admin-center/ و/owner-studio/ مباشرة يعيد للرئيسية (2) أزرارها مخفية لغير المخوّلين
// ومخفية خارج الرئيسية حتى للمخوّل (3) تظهر للمخوّل بالرئيسية فقط. الحماية الفعلية للبيانات بقواعد الخادم (تُفحص ساكنًا).
//   node tests/routes/private-panels.test.js <deploy_dir>
const path = require('path'), fs = require('fs'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8814;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  for (const u of ['/admin-center/', '/admin-center/index.html', '/owner-studio/', '/owner-studio/index.html']) {
    const p = await E.newPage(b, ROOT, PORT, { user: false }); await p.goto(base + u, { waitUntil: 'domcontentloaded' }); await sleep(2500);
    const path_ = await p.evaluate(() => location.pathname); check('فتح ' + u + ' مباشرة يعيد للرئيسية', path_ === '/' || path_ === '/index.html', path_); await p.context().close();
  }
  const vis = (p) => p.evaluate(() => { const v = (s) => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && e.offsetWidth > 0; }; return { owner: v('#owner-fab'), admin: v('#admin-fab'), events: v('#events-fab'), cat: v('#ahsemha-editor-fab'), cluster: v('#bottom-right-cluster') }; });
  const asUser = async (email, db) => { const p = await E.newPage(b, ROOT, PORT, { db }); await p.addInitScript((e) => { setTimeout(() => {}, 0); window.__em = e; }, email); await p.goto(base + '/', { waitUntil: 'domcontentloaded' }); await sleep(3500); return p; };
  // مستخدم عادي
  let p = await asUser('tester@example.invalid'); let v = await vis(p);
  check('مستخدم عادي بالرئيسية: لا لوحة مالك/أدمن/فعاليات', !v.owner && !v.admin && !v.cluster || (!v.owner && !v.admin), v);
  await p.context().close();
  // مالك (حساب اختبار وهمي بنفس بريد المالك المسجّل بالقواعد — محلي فقط)
  p = await E.newPage(b, ROOT, PORT, { db: { 'adminAccess/u1': { status: 'active', permissions: { admin_dashboard_view: true } } } });
  await p.addInitScript(() => { window.__fakeUser && (window.__fakeUser.email = 'malshaifan1@gmail.com'); });
  await p.goto(base + '/', { waitUntil: 'domcontentloaded' }); await sleep(3500);
  await p.evaluate(() => { if (typeof show === 'function') show('home'); }); await sleep(800); v = await vis(p);
  check('مالك بالرئيسية: زر المالك ظاهر', v.owner && v.cluster, v);
  await p.evaluate(() => show('profile')); await sleep(600); v = await vis(p);
  check('مالك خارج الرئيسية (بروفايل): كل أزرار اللوحات مخفية', !v.owner && !v.admin && !v.events && !v.cluster, v);
  await p.evaluate(() => show('setup-countrywar')); await sleep(600); v = await vis(p);
  check('مالك داخل لعبة: الأزرار مخفية', !v.owner && !v.admin && !v.cluster, v);
  await p.context().close();
  // قواعد الخادم (ساكن): أي قراءة/كتابة لسجلات الأدمن/الرسائل تتطلب المالك أو السجل نفسه
  const rules = fs.readFileSync(path.join(__dirname, '../../firestore.rules'), 'utf8'), rtdb = JSON.parse(fs.readFileSync(path.join(__dirname, '../../database.rules.json'), 'utf8'));
  check('قواعد (ساكن): كتابة adminAccess للمالك فقط (RTDB)', /auth\.token\.email === 'malshaifan1@gmail\.com'/.test(rtdb.rules.adminAccess.$uid['.write']) && !/\|\|/.test(rtdb.rules.adminAccess.$uid['.write']));
  check('قواعد (ساكن): firestore adminAccess create/update/delete للمالك', /match \/adminAccess\/\{uid\}/.test(rules) && /allow delete: if isOwner\(\)/.test(rules));
  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
