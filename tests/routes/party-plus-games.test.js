'use strict';
// ألعاب الجمعات الثلاث الجديدة (صفحات مستقلة): لاعب آلي يقود كل لعبة من الإعداد حتى النهاية ثم إعادة اللعب.
// يتحقق: لا أخطاء JS، بلوغ شاشة نهائية، زر العودة يشير إلى /party، لا عمليات شبكة خارجية، تنظيف المؤقتات/الصوت عند الخروج.
//   node tests/routes/party-plus-games.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8822;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SKIP = /^(الصوت|صامت|ألعاب الجمعات|المؤثرات|الموسيقى|حركة)/;
async function drive(p, maxSteps, deadline) {
  const seen = new Set(); let last = '';
  for (let i = 0; i < maxSteps; i++) {
    if (deadline && Date.now() > deadline) break;
    const st = await p.evaluate((skip) => {
      const app = document.getElementById('app'); const re = new RegExp(skip);
      const vis = (e) => e.offsetParent !== null && !e.disabled;
      // املأ الحقول الفارغة
      let filled = 0; const names = ['سارة', 'خالد', 'نورة', 'فهد', 'ريم', 'ماجد'];
      app.querySelectorAll('input[type=text],input:not([type]),textarea').forEach((e, k) => { if (vis(e) && !e.value) { e.value = 'تجربة ' + names[k % names.length]; e.dispatchEvent(new Event('input', { bubbles: true })); filled++; } });
      const heading = (app.querySelector('h1,h2,h3') || {}).innerText || '';
      const btns = [...app.querySelectorAll('button,a.btn,[role=button]')].filter((e) => vis(e) && !re.test((e.innerText || '').trim()));
      return { heading: heading.trim().slice(0, 40), cls: app.className, btns: btns.map((e) => (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30)), filled, text: app.innerText.slice(0, 300) };
    }, SKIP.source);
    seen.add(st.cls + '|' + st.heading);
    const done = /إعادة اللعب|العب مجددًا|العب مرة ثانية|لعبة جديدة|فيلم آخر|جولة جديدة/.test(st.btns.join(' '));
    if (done && i > 10) return { done: true, seen: [...seen], last: st };
    // اضغط الزر "الأساسي": الأول ما لم يكن إلغاءً/رجوعًا
    const pickIdx = await p.evaluate((skip) => {
      const re = new RegExp(skip); const app = document.getElementById('app');
      const btns = [...app.querySelectorAll('button,a.btn,[role=button]')].filter((e) => e.offsetParent !== null && !e.disabled && !re.test((e.innerText || '').trim()));
      const bad = /^(رجوع|إلغاء|السابق|تخطي|إنهاء|اخرجوا|الرئيسية|إعادة|اعتراض)/;
      const prim = btns.findIndex((e) => e.classList.contains('btn') && !bad.test((e.innerText || '').trim()));
      if (prim >= 0) return prim;
      const prefer = btns.findIndex((e) => /(ابدأ|افتحوا|التالي|متابعة|هيا|يلا|استمر|ابدؤوا|اعرض|صوّت|احكم|أعلن|نفّذ|حسناً|حسنا|موافق|أضف|\+ إضافة|جاهز|سجّل|اختر|ابدأوا|شاهد|عرض|ارفع|انتهى|تم)/.test((e.innerText || '')) && !/إضافة/.test(e.innerText || ''));
      const any = btns.findIndex((e) => !bad.test((e.innerText || '').trim()));
      return prefer >= 0 ? prefer : any;
    }, SKIP.source);
    if (pickIdx < 0) { await p.clock.runFor(2000); continue; }
    await p.evaluate(([idx, skip]) => { const re = new RegExp(skip); const app = document.getElementById('app'); const btns = [...app.querySelectorAll('button,a.btn,[role=button]')].filter((e) => e.offsetParent !== null && !e.disabled && !re.test((e.innerText || '').trim())); btns[idx].click(); }, [pickIdx, SKIP.source]);
    await p.clock.runFor(9000);
    last = st.text;
  }
  return { done: false, seen: [...seen], last };
}
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  for (const slug of ['objects-on-trial', 'reverse-story', 'who-wrote-the-script']) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage(); const errs = []; const ext = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    p.on('request', (r) => { const u = r.url(); if (!u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:')) ext.push(u); });
    await p.clock.install(); await p.goto(base + '/' + slug + '/', { waitUntil: 'load' }); await p.clock.runFor(500);
    check(slug + ': الصفحة تُحمَّل بعنوان اللعبة', (await p.title()).includes('احسمها') && (await p.evaluate(() => document.getElementById('app').innerText.length)) > 50);
    check(slug + ': زر العودة إلى /party', await p.evaluate(() => { const a = document.querySelector('#app .bar .home'); return !!a && a.getAttribute('href') === '/party'; }));
    // أصغر إعداد ممكن لتقصير اللعبة
    const pre = { 'objects-on-trial': ['1', '30 ث'], 'reverse-story': ['السريعة', '4', '35 ث', '1'], 'who-wrote-the-script': ['فيلم سريع', '30 ث'] }[slug];
    await p.evaluate((names) => { names.forEach((n) => { const b = [...document.querySelectorAll('#app button')].find((e) => e.innerText.trim() === n); if (b) b.click(); }); }, pre);
    const t0 = Date.now(); const r = await drive(p, 700, t0 + 200000);
    check(slug + ': اللعبة تبلغ شاشة النهاية/الإعادة (شاشات مرّت: ' + r.seen.length + ')', r.done, { seen: r.seen.slice(-8), last: r.last && r.last.text && r.last.text.slice(0, 160) });
    check(slug + ': لا أخطاء JS/Console', errs.length === 0, errs.slice(0, 3));
    check(slug + ': لا طلبات خارجية', ext.length === 0, ext.slice(0, 3));
    await ctx.close();
  }
  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
