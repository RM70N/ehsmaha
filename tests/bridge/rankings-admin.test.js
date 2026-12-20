'use strict';
// إدارة التصنيفات بلوحة المالك: الإعدادات، الإخفاء/الإعادة بسجل تدقيق، لقطات الفترات وإعادة اللقطة، مراجعة المشبوه. بيانات اصطناعية للاختبار.
const { boot, mkCheck, sleep } = require('./ops-studio-harness');
const { check, done } = mkCheck();
(async () => {
  const T = await boot(); const { go, fe, he } = T;
  await he(() => {
    window.__cfg = null; window.__writes = []; window.__dels = []; window.__base = {};
    const x = window.__fbx;
    x.doc = (db, ...p) => ({ __path: p.join('/'), id: p[p.length - 1] });
    x.collection = (db, n) => ({ __col: n });
    x.where = (f, o, v) => ({ f, o, v });
    x.query = (c, ...w) => ({ c, w });
    x.serverTimestamp = () => ({ __ts: true });
    x.getDoc = async (r) => ({ exists: () => r.__path === 'config/rankings' && !!window.__cfg, data: () => window.__cfg });
    x.getDocs = async (q) => {
      const c = q.c ? q.c.__col : q.__col; const rows = [];
      if (c === 'leaderboards') rows.push({ id: 'st1', data: () => ({ aa: { nickname: 'أحمد', wins: 500, games: 520, sid: 's' }, bb: { nickname: 'بدر', wins: 40, games: 60, sid: 's' } }) });
      if (c === 'leaderboardBaselines') Object.keys(window.__base).forEach((id) => { const d = window.__base[id]; if (!q.w || !q.w.length || d.pid === q.w[0].v) rows.push({ id, data: () => d }); });
      return { forEach(cb) { rows.forEach(cb); } };
    };
    x.setDoc = async (r, v) => { window.__writes.push({ path: r.__path, data: v }); if (r.__path === 'config/rankings') window.__cfg = v; if (/^leaderboardBaselines\//.test(r.__path)) window.__base[r.id] = v; };
    x.deleteDoc = async (r) => { window.__dels.push(r.__path); delete window.__base[r.id]; };
  });
  await fe(() => { window.__logs = []; EhsAdminData.log = async (a, o) => { window.__logs.push([a, o]); return true; }; });
  await go('rankings', 1200);
  const txt = () => fe(() => document.querySelector('#rk-main').innerText);
  check('القسم مسجّل ضمن المكافآت', await fe(() => !!Studio.sections.rankings));
  let t = await txt();
  check('يعرض الإعدادات والقوائم الأربع «لا لقطة بعد»', /أنواع التصنيفات/.test(t) && (t.match(/لا لقطة بعد/g) || []).length === 4, t.slice(0, 200));
  check('لا مخفيين ولا نتائج مشبوهة افتراضياً', /لا حسابات مخفية/.test(t) && /لا زيادات أسبوعية|لا لقطة أسبوعية/.test(t));
  // إخفاء
  await fe(() => { document.getElementById('rk-hide-q').value = '@BadUser'; document.querySelector('[data-rk-hide]').click(); }); await sleep(900);
  let W = await he(() => window.__writes);
  const c1 = W.find((w) => w.path === 'config/rankings');
  check('الإخفاء كتب config/rankings بقائمة hidden مطبّعة (بلا مساس بالنقاط)', c1 && c1.data.hidden.join() === 'baduser' && !W.some((w) => /leaderboards|levels/.test(w.path)), c1);
  check('سجل التدقيق: ranking.hide', (await fe(() => window.__logs)).some((l) => l[0] === 'ranking.hide' && l[1].resourceId === 'baduser'));
  check('الحساب المخفي يظهر بالقائمة مع زر الإعادة', /baduser/.test(await txt()) && await fe(() => !!document.querySelector('[data-rk-unhide="baduser"]')));
  await fe(() => document.querySelector('[data-rk-unhide="baduser"]').click()); await sleep(900);
  check('إعادة الحساب تفرّغ hidden وتُسجَّل ranking.unhide', (await he(() => window.__cfg)).hidden.length === 0 && (await fe(() => window.__logs)).some((l) => l[0] === 'ranking.unhide'));
  // حفظ الإعدادات
  await fe(() => { document.getElementById('rk-c-week').checked = false; document.getElementById('rk-c-min').value = '35'; document.querySelector('[data-rk-save]').click(); }); await sleep(900);
  const c2 = await he(() => window.__cfg);
  check('حفظ الإعدادات: الأسبوعي مغلق، الحد الأدنى 35، الشهري مفعّل', c2.periods.week === false && c2.periods.month === true && c2.minRounds === 35, c2);
  check('سجل التدقيق: ranking.config.update', (await fe(() => window.__logs)).some((l) => l[0] === 'ranking.config.update'));
  // لقطة أسبوعية + مراجعة مشبوه + إعادة اللقطة
  const pid = await fe(() => EhsRankCore.periodId('w', Date.now()));
  await he((p) => { window.__base[p + '__@meta'] = { pid: p, kind: 'w', streamer: '@meta', wins: {}, takenAt: { toMillis: () => Date.now() } }; window.__base[p + '__st1'] = { pid: p, kind: 'w', streamer: 'st1', wins: { aa: 100, bb: 38 }, takenAt: { toMillis: () => Date.now() } }; }, pid);
  await fe(() => document.querySelector('[data-act="rk-reload"]').click()); await sleep(1200);
  t = await txt();
  check('اللقطة الأسبوعية تظهر بعدد الستريمرات', /1 ستريمر/.test(t), t.slice(0, 400));
  check('المشبوه: زيادة 400 ≥ 300 لأحمد، وبدر (2) لا يظهر', /أحمد/.test(t) && /\+400/.test(t) && !/\+2\b/.test(t));
  await he(() => { window.__writes.length = 0; });
  await fe(() => document.querySelector('[data-rk-retake="w"]').click()); await sleep(400);
  check('نافذة إعادة اللقطة تحذّر وتذكر التسجيل', /تُصفِّر|تبدأ التصنيف|يبدأ التصنيف/.test(await fe(() => document.querySelector('.dialog').innerText)));
  await fe(() => document.querySelector('[data-ok]').click()); await sleep(1500);
  const D = await he(() => window.__dels), W2 = await he(() => window.__writes);
  check('إعادة اللقطة حذفت القديمة وكتبت لقطة جديدة + @meta أخيراً', D.length === 2 && W2.length >= 2 && /@meta$/.test(W2[W2.length - 1].path), [D, W2.map((w) => w.path)]);
  check('سجل التدقيق: ranking.snapshot.retake', (await fe(() => window.__logs)).some((l) => l[0] === 'ranking.snapshot.retake'));
  const KNOWN = /webgl|reading 'forEach'|getIdToken is not a function/i;
  check('بلا أخطاء JS جديدة', !T.ferr.filter((e) => !KNOWN.test(e)).length && !T.perr.filter((e) => !KNOWN.test(e)).length, [T.ferr, T.perr]);
  await T.browser.close(); process.exit(done() ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
