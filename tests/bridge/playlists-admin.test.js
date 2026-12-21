'use strict';
// إدارة قوائم التشغيل بلوحة المالك: الإعدادات، استبعاد/إعادة لعبة بسجل تدقيق، وعرض ملخصات الجلسات فقط. بيانات اصطناعية للاختبار.
const { boot, mkCheck, sleep } = require('./ops-studio-harness');
const { check, done } = mkCheck();
(async () => {
  const T = await boot(); const { go, fe, he } = T;
  await he(() => {
    window.__cfg = null; window.__writes = []; window.__q = [];
    window.__sess = [{ id: 'uA_1', data: { name: 'ليلة التحدي', played: 3, stages: 3, participants: 12, status: 'completed', endedAt: { toMillis: () => Date.now() } } }, { id: 'uB_2', data: { name: 'سهرة', played: 1, stages: 4, participants: 5, status: 'ended', endedAt: { toMillis: () => Date.now() - 1000 } } }];
    const x = window.__fbx;
    x.doc = (db, ...p) => ({ __path: p.join('/') }); x.collection = (db, n) => ({ __col: n });
    x.orderBy = (f, d) => ({ f, d }); x.limit = (n) => ({ n }); x.query = (c, ...a) => ({ c, a }); x.serverTimestamp = () => ({ __ts: true });
    x.getDoc = async (r) => ({ exists: () => r.__path === 'config/playlists' && !!window.__cfg, data: () => window.__cfg });
    x.getDocs = async (q) => { window.__q.push(q.c.__col); return { forEach(cb) { window.__sess.forEach((s) => cb({ id: s.id, data: () => s.data })); } }; };
    x.setDoc = async (r, v) => { window.__writes.push({ path: r.__path, data: v }); if (r.__path === 'config/playlists') window.__cfg = v; };
  });
  await fe(() => { window.__logs = []; EhsAdminData.log = async (a, o) => { window.__logs.push([a, o]); return true; }; });
  await go('playlists', 1300);
  const txt = () => fe(() => document.querySelector('#pl-main').innerText);
  check('القسم مسجّل', await fe(() => !!Studio.sections.playlists));
  let t = await txt();
  check('يعرض الإعدادات والجلسات الأخيرة (2) بحالتيهما', /الإعدادات/.test(t) && /ليلة التحدي/.test(t) && /مكتملة/.test(t) && /أُنهيت قبل اكتمالها/.test(t), t.slice(0, 300));
  const Q = await he(() => window.__q); check('يقرأ playlistSessions فقط (لا قوائم الستريمرات الخاصة)', Q.includes('playlistSessions') && !Q.some((c) => /^playlists/.test(c)), Q);
  await fe(() => { document.getElementById('pl-c-on').checked = false; document.getElementById('pl-c-max').value = '5'; document.querySelector('[data-pl-save]').click(); }); await sleep(900);
  const c1 = await he(() => window.__cfg);
  check('حفظ: التفعيل مغلق والحد 5', c1 && c1.enabled === false && c1.maxGames === 5 && Array.isArray(c1.disabledGames), c1);
  check('سجل التدقيق: playlist.config.update', (await fe(() => window.__logs)).some((l) => l[0] === 'playlist.config.update'));
  await fe(() => { document.getElementById('pl-c-max').value = '99'; document.querySelector('[data-pl-save]').click(); }); await sleep(900);
  check('الحد الأقصى يُقصّ عند 12', (await he(() => window.__cfg)).maxGames === 12);
  const first = await fe(() => document.querySelector('#pl-ex option:nth-child(2)').value);
  await fe(() => { const s = document.getElementById('pl-ex'); s.value = s.options[1].value; document.querySelector('[data-pl-ban]').click(); }); await sleep(900);
  check('استبعاد لعبة: تُكتب بالقائمة وتُسجَّل', (await he(() => window.__cfg)).disabledGames.join() === first && (await fe(() => window.__logs)).some((l) => l[0] === 'playlist.game.exclude' && l[1].resourceId === first), first);
  check('اللعبة المستبعدة تظهر بزر الإعادة ولا تبقى في القائمة المنسدلة', await fe((g) => !!document.querySelector('[data-pl-allow="' + g + '"]') && ![...document.querySelectorAll('#pl-ex option')].some((o) => o.value === g), first));
  await fe(() => document.querySelector('[data-pl-allow]').click()); await sleep(900);
  check('إعادة اللعبة تفرّغ المستبعدات وتُسجَّل', (await he(() => window.__cfg)).disabledGames.length === 0 && (await fe(() => window.__logs)).some((l) => l[0] === 'playlist.game.allow'));
  const KNOWN = /webgl|reading 'forEach'|getIdToken is not a function/i;
  check('بلا أخطاء JS جديدة', !T.ferr.filter((e) => !KNOWN.test(e)).length && !T.perr.filter((e) => !KNOWN.test(e)).length, [T.ferr, T.perr]);
  await T.browser.close(); process.exit(done() ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
