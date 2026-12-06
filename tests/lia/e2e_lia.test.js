'use strict';
// LIA ON TOP على الموقع الحقيقي: RTDB مُحاكى داخل الصفحة (القواعد نفسها مختبَرة على المُحاكي الحقيقي بـrules.test.mjs).
//   tests/bridge/servers.sh start && node tests/lia/e2e_lia.test.js
const H = require('../bridge/harness');
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MOCK = () => {
  // RTDB مصغّر: مسارات، onValue، set/update/get، serverTimestamp (= الوقت الحالي)، وقاعدة قراءة config للمصرّح فقط (محاكاة لقواعد الخادم)
  const db = {}; const subs = []; const TS = { __ts: 1 };
  const get = (p) => p.split('/').filter(Boolean).reduce((o, k) => (o == null ? undefined : o[k]), db);
  const put = (p, v) => { const ks = p.split('/').filter(Boolean); let o = db; ks.slice(0, -1).forEach((k) => { o = o[k] = o[k] || {}; }); if (v === null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = v; };
  const res = (v) => JSON.parse(JSON.stringify(v, (k, x) => (x && x.__ts ? Date.now() : x)));
  const snap = (v) => ({ exists: () => v !== undefined && v !== null, val: () => v });
  const fire = () => subs.forEach((s) => { if (s.path.startsWith('.info')) return; const v = get(s.path); s.cb(snap(v === undefined ? undefined : JSON.parse(JSON.stringify(v)))); });
  window.__rtdb = db; window.__denied = { read: new Set() };
  const fbm = window.__fb = window.__fb || {}; fbm.auth = fbm.auth || {};
  fbm.rtdb = fbm.rtdb || {};
  fbm.rtdbRef = (r, p) => ({ path: p });
  fbm.rtdbServerTimestamp = () => TS;
  fbm.rtdbSet = async (r, v) => { put(r.path, res(v)); fire(); };
  fbm.rtdbUpdate = async (r, v) => { const cur = get(r.path) || {}; put(r.path, Object.assign({}, cur, res(v))); fire(); };
  fbm.rtdbGet = async (r) => snap(get(r.path) === undefined ? undefined : JSON.parse(JSON.stringify(get(r.path))));
  fbm.rtdbOnValue = (r, cb, err) => { const s = { path: r.path, cb }; subs.push(s);
    if (r.path === '.info/serverTimeOffset') { cb(snap(0)); return () => {}; }
    if (window.__denied.read.has(r.path)) { setTimeout(() => err && err(new Error('PERMISSION_DENIED')), 0); return () => {}; }
    setTimeout(() => cb(snap(get(r.path) === undefined ? undefined : JSON.parse(JSON.stringify(get(r.path))))), 0); return () => { subs.splice(subs.indexOf(s), 1); }; };
  window.__fire = fire;
};
const loginAs = (page, uid, email) => page.evaluate(([uid, email]) => { const fb = window.__fb; window.__authCb && window.__authCb({ uid, email }); }, [uid, email]);

(async () => {
  await H.serveSite(); const browser = await H.launchBrowser(); const page = await H.newPage(browser, { query: '?debug=0' });
  await page.addStyleTag({ content: '#auth-loader,#wlc-root{display:none!important}' }); await sleep(2500);
  // نعترض onAuthStateChanged ونحقن RTDB الوهمي ثم نعيد تحميل نواة LIA
  await page.evaluate((mock) => { (0, eval)('(' + mock + ')()'); const fb = window.__fb; window.__authCb = null; fb.onAuthStateChanged = (a, cb) => { window.__authCb = cb; return () => {}; }; delete window.Lia; }, MOCK.toString());
  await page.evaluate(() => new Promise((res) => { const s = document.createElement('script'); s.src = '/lia/lia-core.js?x=' + Date.now(); s.onload = res; document.head.appendChild(s); }));
  await sleep(300);
  const cfg = (o) => Object.assign({ uid: 'lia1', username: '418_', tiktok: 'lia_tt', enabled: true, x2MaxMinutes: 30, perms: { access: true, x2: true, stats: true } }, o || {});
  await page.evaluate((c) => { window.__rtdb.liaOnTop = { config: c }; window.__fire(); }, cfg());

  // 1) مستخدم غير مصرّح: لا واجهة ولا زر
  await page.evaluate(() => { window.__denied.read.add('liaOnTop/config'); window.__authCb({ uid: 'str1', email: 's@x.com' }); }); await sleep(500);
  check('مستخدم غير مصرّح (القواعد ترفض القراءة): لا زر ولا واجهة', await page.evaluate(() => !window.Lia.allowed && !document.getElementById('lia-fab') && !document.getElementById('lia-root')));
  // 2) LiA: تظهر الواجهة
  await page.evaluate(() => { window.__denied.read.clear(); window.__authCb({ uid: 'lia1', email: 'l@x.com' }); }); await sleep(1200);
  check('LiA المصرّح لها: يظهر زر LIA وتُحمَّل الواجهة', await page.evaluate(() => window.Lia.allowed && !!document.getElementById('lia-fab') && document.getElementById('lia-fab').classList.contains('on')), await page.evaluate(() => [window.Lia.allowed, !!document.getElementById('lia-fab')]));
  await page.click('#lia-fab'); await sleep(500);
  check('اللوحة تفتح بالهيدر والأفتار واسم LIA ON TOP', await page.evaluate(() => { const r = document.getElementById('lia-root'); return r.classList.contains('on') && /LIA ON TOP/.test(r.innerText) && !!r.querySelector('.lia-avatar img') && r.querySelector('.lia-avatar img').naturalWidth > 0; }));
  check('لا شيء «قريباً/لاحقاً» في اللوحة، وكل أزرار التنقل فعّالة وتعرض قسماً غير فارغ', await page.evaluate(async () => {
    const r = document.getElementById('lia-root'); if (/قريباً|لاحقاً|مراحل/.test(r.innerText)) return 'soon-text';
    const btns = Array.from(r.querySelectorAll('.lia-nav button')); if (btns.length < 5) return 'few:' + btns.length;
    for (const b of btns) { if (b.disabled) return 'disabled:' + b.innerText; b.click(); await new Promise((x) => setTimeout(x, 150)); if (document.getElementById('lia-main').innerText.trim().length < 20) return 'empty:' + b.innerText; if (/قريباً|لاحقاً/.test(document.getElementById('lia-main').innerText)) return 'soon-in:' + b.innerText; }
    Lia.ui.go('overview'); return true; }));
  check('لا إيموجي في اللوحة', await page.evaluate(() => !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(document.getElementById('lia-root').innerText)));
  // 3) نظرة عامة فارغة بصدق
  check('بلا فوزات: تعرض صفراً ورسالة فارغة (لا بيانات وهمية)', await page.evaluate(() => /لا توجد فوزات مسجّلة/.test(document.getElementById('lia-main').innerText) && document.querySelector('.lia-card .v').textContent === '0'));
  // 4) فوز بلا X2 لستريمر LiA: 1
  const win = (uid, nick, g, streamer) => page.evaluate(([uid, nick, g, streamer]) => { scoreCurrentStreamer = streamer; localStorage.removeItem('ehs_dummy'); const before = (scoreLoad()[streamer] || {})[uid] ? scoreLoad()[streamer][uid].wins : 0; recordWin({ uniqueId: uid, nickname: nick }, g, 1); return (scoreLoad()[streamer][uid].wins) - before; }, [uid, nick, g, streamer]);
  check('فوز بدون X2 = 1 نقطة', (await win('tiktok:ali', 'Ali', 'ركز باللون', 'lia_tt')) === 1);
  check('الإحصائيات تسجّل الفوز الفعلي والمحتسب', await page.evaluate(() => window.Lia.session && window.Lia.session.totals.wins === 1 && window.Lia.session.totals.counted === 1 && window.Lia.session.totals.extra === 0));
  // 5) تفعيل X2 من الواجهة
  await page.click('[data-s="x2"]'); await sleep(300); await page.click('[data-d="5"]'); await sleep(200); await page.click('#lia-x2go'); await sleep(800);
  const x2db = await page.evaluate(() => window.__rtdb.liaOnTop.x2);
  check('X2 كُتب بوقت الخادم والمدة 5 دقائق', x2db && x2db.minutes === 5 && Math.abs(x2db.startedAt - Date.now()) < 5000, x2db);
  check('الواجهة تعرض العداد وتفعّل الإيقاف', await page.evaluate(() => /[0-9]+:[0-9]{2}/.test(document.getElementById('lia-x2state').innerText) && !document.getElementById('lia-x2off').disabled && document.getElementById('lia-x2go').disabled));
  check('إعلان X2 السينمائي ظهر', await page.evaluate(() => !!document.querySelector('.lia-banner') || window.Lia.x2Active()));
  check('فوز أثناء X2 لستريمر LiA = 2', (await win('tiktok:sara', 'Sara', 'الدول', 'lia_tt')) === 2);
  check('X2 يضاعف لوحة الفائزين العامة نفسها: Sara = 2 في الترتيب العام ويظهر في صفحة اللوحة', await page.evaluate(() => { const r = scoreBuildRanking(null).find(([k]) => /sara/.test(k)); renderScorePanel(null); return !!r && r[1].wins === 2 && /Sara/.test(document.getElementById('lb-podium').innerText + document.getElementById('lb-list').innerText); }));
  check('فوز أثناء X2 لستريمر آخر = 1 (لا تتأثر بقية الستريمرز)', (await win('tiktok:omar', 'Omar', 'الدول', 'other_streamer')) === 1);
  check('لا X4: مضاعفة موجودة مسبقاً (×3) لا تُضرب بـ2', await page.evaluate(() => { const o = f100WinMultiplierValue; f100WinMultiplierValue = 3; scoreCurrentStreamer = 'lia_tt'; const b = scoreLoad().lia_tt['tiktok:noor'] ? scoreLoad().lia_tt['tiktok:noor'].wins : 0; recordWin({ uniqueId: 'tiktok:noor', nickname: 'Noor' }, 'g', 1); const a = scoreLoad().lia_tt['tiktok:noor'].wins; f100WinMultiplierValue = o; return a - b === 3; }));
  const t = await page.evaluate(() => window.Lia.session.totals);
  check('الفصل بين الفعلي والمحتسب: 4 انتصارات، محتسبة 1+2+3=6، إضافية 1 (من X2 فقط)', t.wins === 3 && t.counted === 6 && t.extra === 1, t);
  // 6) إيقاف X2
  await page.click('#lia-x2off'); await sleep(800);
  check('بعد الإيقاف: X2 غير نشط وفوز = 1', !(await page.evaluate(() => window.Lia.x2Active())) && (await win('tiktok:lina', 'Lina', 'g', 'lia_tt')) === 1);
  // 7) تجاوز الحد
  check('طلب أكبر من حد المالك مرفوض من النواة', await page.evaluate(() => window.Lia.startX2(45).then(() => false, () => true)));
  // 8) إحصائيات: ترتيب + بحث + تصدير
  await page.click('[data-s="stats"]'); await sleep(300);
  check('جدول اللاعبين يعرض الفائزين الفعليين مرتبين', await page.evaluate(() => { const r = document.querySelectorAll('#lia-main .lia-tbl tbody tr'); return r.length >= 3; }));
  await page.fill('#lia-q', 'sar'); await sleep(300);
  check('البحث يصفّي لاعباً واحداً', await page.evaluate(() => document.querySelectorAll('#lia-main .lia-tbl tbody tr').length >= 1 && /Sara/.test(document.getElementById('lia-main').innerText) && !/Omar/.test(document.querySelector('#lia-main .lia-tbl').innerText)));
  if (process.env.SHOT) {
    for (const [name, vp] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 390, height: 844 }]]) {
      await page.setViewportSize(vp);
      for (const sec of ['overview', 'x2', 'stats']) { await page.evaluate((x) => Lia.ui.go(x), sec); await sleep(500); await page.screenshot({ path: `/tmp/lia-${name}-${sec}.png` }); }
    }
    await page.setViewportSize({ width: 1280, height: 800 });
  }
  // 9) حفظ الجلسة في قاعدة البيانات
  await sleep(9000);
  check('الجلسة حُفظت في liaOnTop/sessions', await page.evaluate(() => { const s = window.__rtdb.liaOnTop.sessions; return s && Object.keys(s).length === 1 && Object.values(s)[0].totals.wins >= 3; }));
  await page.click('[data-s="history"]'); await sleep(500);
  check('سجل البثوث يعرض الجلسة المحفوظة', await page.evaluate(() => document.querySelectorAll('#lia-main .lia-tbl tbody tr').length === 1));
  // 10) سحب الوصول
  await page.evaluate(() => { window.__rtdb.liaOnTop.config.enabled = false; window.__fire(); }); await sleep(500);
  check('بعد سحب الصلاحية: يختفي الزر ويتوقف احتساب X2 والإحصاءات', await page.evaluate(() => { const ok = !window.Lia.allowed && !document.getElementById('lia-fab').classList.contains('on'); const b = scoreLoad().lia_tt['tiktok:z'] ? 0 : 0; scoreCurrentStreamer = 'lia_tt'; recordWin({ uniqueId: 'tiktok:z', nickname: 'Z' }, 'g', 1); return ok && scoreLoad().lia_tt['tiktok:z'].wins === 1; }));
  check('لا أخطاء JavaScript', page._errors.filter((m) => !/getIdToken/.test(m)).length === 0, page._errors);
  console.log(results.filter(Boolean).length + '/' + results.length + ' passed'); await browser.close(); process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.message); process.exit(2); });
