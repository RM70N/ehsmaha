'use strict';
// المرحلة الأولى (الأساس): تجزئة الأجزاء تعمل بلا أخطاء، تفرّد النتائج، مراقب الأخطاء، استعادة ميدان الغبار، CLS، حالة الاتصال.
//   node tests/routes/phase01.test.js <deploy_dir>
const path = require('path'); const fs = require('fs'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8962, base = 'http://localhost:' + PORT;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function fresh(b, route, w) {
  const p = await E.newPage(b, ROOT, PORT, { viewport: { width: w || 1280, height: 800 } }); p.errs = [];
  p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) { p.errs.push(e.message.slice(0, 160)); if (process.env.DBG) console.log('STACK', (e.stack || '').split('\n').slice(0, 5).join(' | ')); } });
  await p.addInitScript(() => { window.__fakeRich = true; window.__wins = []; });
  await p.goto(base + (route || '/'), { waitUntil: 'load' }); await sleep(3500);
  await p.evaluate(() => { document.querySelectorAll('.wlc-root').forEach((e) => e.remove()); try { EhsOps._useMemoryStore(); } catch (e) {} });   // مخزن RTDB الوهمي ناقص بالبيئة؛ نستعمل مخزن الذاكرة الرسمي للاختبارات
  return p;
}
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch();
  // ===== 1) الأجزاء (assets/chunks) =====
  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const refs = [...idx.matchAll(/(?:src="|["'(])\/(assets\/chunks\/[si]-[0-9a-f]{10}\.[a-z]+)/g)].map((m) => m[1]);
  check('index.html يشير إلى أجزاء موجودة كلها في النشر', refs.length >= 30 && refs.every((r) => fs.existsSync(path.join(ROOT, r))), { n: refs.length, missing: refs.filter((r) => !fs.existsSync(path.join(ROOT, r))).slice(0, 3) });
  check('index.html أصغر من 4MB بعد التجزئة (كان 8.4MB)', fs.statSync(path.join(ROOT, 'index.html')).size < 4e6, fs.statSync(path.join(ROOT, 'index.html')).size);
  let p = await fresh(b, '/');
  check('الرئيسية تعمل بالأجزاء: Game Core + مراقب الأخطاء + recordWin محمّلة', await p.evaluate(() => typeof EhsGameCore === 'object' && typeof EhsHealth === 'object' && typeof recordWin === 'function'));
  check('لا أخطاء JS عند الإقلاع', p.errs.length === 0, p.errs);
  const imgs = await p.evaluate(() => [...document.images].filter((i) => /assets\/chunks\/i-/.test(i.src)).map((i) => [i.complete, i.naturalWidth]));
  check('الصور المنقولة (إن ظهرت) تُحمَّل فعلاً', imgs.every((x) => x[0] && x[1] > 0), imgs.slice(0, 4));
  await p.context().close();

  // ===== 2) تفرّد النتائج =====
  p = await fresh(b, '/');
  await p.evaluate(() => { localStorage.removeItem('ehs_dup_guard_off'); scoreCurrentStreamer = 'str1'; });
  const wins = async (fn) => p.evaluate((fn) => { const f = new Function('recordWin', 'scoreLoad', fn); const before = (scoreLoad()['str1'] || {}); const w0 = (before.u1 && before.u1.wins) || 0; f(recordWin, scoreLoad); const a = (scoreLoad()['str1'] || {}); return ((a.u1 && a.u1.wins) || 0) - w0; }, fn);
  const U = "{uniqueId:'u1',nickname:'نورة'}";
  check('إرسال نفس النتيجة 10 مرات متتالية يُحتسب مرة واحدة', (await wins(`for(let i=0;i<10;i++) recordWin(${U},'لعبة تجريبية',1);`)) === 1);
  await sleep(600);
  check('فوز حقيقي جديد بعد 600ms يُحتسب', (await wins(`recordWin(${U},'لعبة تجريبية',1);`)) === 1);
  check('resultId نفسه 10 مرات = مرة واحدة حتى لو تباعدت', (await p.evaluate(async () => { const w0 = ((scoreLoad().str1 || {}).u1 || {}).wins || 0; for (let i = 0; i < 10; i++) { recordWin({ uniqueId: 'u1', nickname: 'نورة' }, 'لعبة تجريبية', 1, 'res-1'); await new Promise((r) => setTimeout(r, 450)); } return ((scoreLoad().str1 || {}).u1 || {}).wins - w0; })) === 1);
  check('لاعبان مختلفان في نفس اللحظة يُحتسبان معاً', await p.evaluate(() => { recordWin({ uniqueId: 'u7', nickname: 'a' }, 'g2', 1); recordWin({ uniqueId: 'u8', nickname: 'b' }, 'g2', 1); const d = scoreLoad().str1 || {}; return !!d.u7 && !!d.u8; }));
  await p.evaluate(() => localStorage.setItem('ehs_dup_guard_off', '1')); await sleep(50);
  check('التعطيل (ehs_dup_guard_off) يعيد السلوك القديم الحرفي', (await wins(`recordWin(${U},'g3',1); recordWin(${U},'g3',1);`)) === 2);
  check('لا أخطاء JS', p.errs.length === 0, p.errs);
  await p.context().close();

  // ===== 3) مراقب الأخطاء =====
  p = await fresh(b, '/');
  await p.evaluate(() => { EhsOps._useMemoryStore(); EhsOps._uidOverride = 'tester1'; window.__st = EhsOps.store(); });
  await p.evaluate(() => { for (let i = 0; i < 200; i++) setTimeout(() => { throw new Error('اختبار الخطأ المتكرر token=SECRETXYZ123 a@b.com'); }, 0); Promise.reject(new Error('رفض وعد تجريبي')); const im = new Image(); im.src = '/assets/chunks/s-0000000000.js'; document.body.appendChild(im); const sc = document.createElement('script'); sc.src = '/assets/chunks/s-ffffffffff.js'; document.body.appendChild(sc); });
  await sleep(500);
  const st0 = await p.evaluate(() => EhsHealth.stats());
  check('200 خطأ متطابق = بصمة واحدة (لا إغراق) + الرفض + فشل الأصل', st0.fingerprints >= 2 && st0.fingerprints <= 4, st0);
  await p.evaluate(() => EhsHealth.flush()); await sleep(800);
  const log = await p.evaluate(async () => (await window.__st.get('fsMirror/clientErrorLog')) || {});
  const ents = Object.values(log);
  check('السجل كُتب بمسار القواعد القائم fsMirror/clientErrorLog', ents.length >= 2, Object.keys(log));
  const main = ents.find((e) => /اختبار الخطأ المتكرر/.test(e.msg || ''));
  check('الخطأ المتكرر مجمَّع بعدّاد ≥200 وبلا بيانات حساسة', main && main.n >= 200 && !/SECRETXYZ123|a@b\.com/.test(JSON.stringify(main)), main);
  check('الحقول: المستوى والصفحة والنسخة والجهاز', main && main.level === 'ERROR' && main.page && main.ver !== undefined && main.dev !== undefined && main.day, main);
  check('فشل تحميل الأصل سُجِّل كتحذير', ents.some((e) => e.type === 'resource_failed' && e.level === 'WARNING'), ents.map((e) => e.type));
  check('Promise rejection سُجِّل', ents.some((e) => e.type === 'promise_rejection'), ents.map((e) => e.type));
  await p.context().close();

  // ===== 4) حالة الاتصال الموحّدة =====
  p = await fresh(b, '/');
  check('حالة الاتصال: متصل/جارٍ الاتصال/إعادة/مقطوع', await p.evaluate(() => EhsGameCore.connState({ state: 'connected' }) === 'connected' && EhsGameCore.connState({ state: 'connecting' }) === 'connecting' && EhsGameCore.connState({ state: 'reconnecting' }) === 'reconnecting' && EhsGameCore.connState({ state: 'failed' }) === 'disconnected'));
  await p.context().close();

  // ===== 5) CLS =====
  for (const route of ['/solo', '/party']) {
    const q = await E.newPage(b, ROOT, PORT, { viewport: { width: 390, height: 844 } });
    await q.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await q.goto(base + route, { waitUntil: 'load' }); await sleep(4500);
    const cls = await q.evaluate(() => window.__cls); check('CLS ' + route + ' ≤ 0.1 (جوال 390)', cls <= 0.1, cls);
    check('الهيكل المؤقت استُبدل ببطاقات حقيقية ' + route, await q.evaluate((r) => { const g = document.querySelector(r === '/solo' ? '.eh-solo-feat-grid' : '.eh-party-feat-grid'); return !!g && !g.querySelector('.eh-sk') && g.querySelectorAll('[data-play]').length >= 1; }, route));
    await q.context().close();
  }

  // ===== 6) استعادة ميدان الغبار بعد ريفرش =====
  const connect = (pg) => pg.evaluate(() => { homeConnections.tiktok = { ws: {}, username: 'streamer_x' }; homeConnState.tiktok = { state: 'connected' }; localStorage.setItem('streamerSavedUsername', 'streamer_x'); window.followGateAllows = () => true; });
  /* 'snapshot' في الاستثناء: مخزن RTDB الوهمي ناقص بالبيئة (ops-core)، لا علاقة له بالإنتاج */
  const ctxPage = async () => { const pg = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } }); pg.errs = []; pg.on('pageerror', (e) => { if (!/webgl|reading 'snapshot'/i.test(e.message)) pg.errs.push(e.message.slice(0, 160)); }); await pg.addInitScript(() => { window.__fakeRich = true; }); pg.on('load', () => { pg.evaluate(() => { try { EhsOps._useMemoryStore(); } catch (e) {} }).catch(() => {}); }); return pg; };
  const ready = (pg) => pg.waitForFunction(() => { try { const w = document.getElementById('dustarena-frame').contentWindow; return w.document.documentElement.getAttribute('data-ready') === '1' && !!w.__DA; } catch (e) { return false; } }, null, { timeout: 60000 });
  p = await ctxPage(); await p.goto(base + '/dust-arena', { waitUntil: 'load' }); await sleep(3000);
  await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove())); await connect(p);
  await p.evaluate(() => { document.getElementById('dustarena-kw').value = 'دخول'; launchDustArena(); }); await ready(p); await sleep(1500);
  let F = p.frames().find((f) => /dust-arena3d/.test(f.url()));
  await F.evaluate(() => { __DA.API.openLobby(); }); await sleep(800);
  for (let i = 1; i <= 6; i++) await p.evaluate((i) => homeDispatchToGameListeners({ type: 'chat', comment: 'دخول', msgId: 'm' + i, user: { uniqueId: 'u' + i, nickname: 'لاعب' + i, avatarUrl: '', isFollower: true } }), i);
  await sleep(500); check('6 مشاركين انضموا قبل الانقطاع', await F.evaluate(() => __DA.G.players.size === 6));
  await sleep(5500);   // لقطة الاستعادة كل ~4.5ث
  const snap = await p.evaluate(() => sessionStorage.getItem('ehsSnap:dustarena'));
  check('لقطة الاستعادة محفوظة ومنظّفة', !!snap && JSON.parse(snap).state.players.length === 6 && !/token|password|answer/i.test(snap), snap && snap.slice(0, 200));
  const sid = await p.evaluate(() => JSON.stringify(Object.entries(sessionStorage)));
  await p.reload({ waitUntil: 'load' }); await sleep(3000);
  await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove())); await connect(p);
  await p.evaluate(() => { document.getElementById('dustarena-kw').value = 'دخول'; launchDustArena(); }); await ready(p); await sleep(2500);
  F = p.frames().find((f) => /dust-arena3d/.test(f.url()));
  const after = await F.evaluate(() => ({ phase: __DA.G.phase, n: __DA.G.players.size, names: [...__DA.G.players.values()].map((x) => x.name).sort().join(',') }));
  check('بعد الريفرش: عادت شاشة الانتظار بنفس المشاركين الستة', after.phase === 'lobby' && after.n === 6 && /لاعب1/.test(after.names), after);
  check('ثم يمكن بدء البطولة بضغطة حقيقية', await (async () => { const fb = await (await p.$('#dustarena-frame')).boundingBox(), r = await F.evaluate(() => { const bt = document.getElementById('l-start').getBoundingClientRect(); return { x: bt.x + bt.width / 2, y: bt.y + bt.height / 2 }; }); await p.mouse.click(fb.x + r.x, fb.y + r.y); await sleep(800); return F.evaluate(() => __DA.G.phase === 'round'); })());
  await p.evaluate(() => { ehsDaGoHome(); }); await sleep(500);
  check('الخروج بقرار المستخدم يمسح اللقطة', (await p.evaluate(() => sessionStorage.getItem('ehsSnap:dustarena'))) === null);
  check('لا أخطاء JS (ميدان الغبار)', p.errs.length === 0, p.errs);
  await p.context().close();
  // ستريمر آخر لا يستعيد قائمة غيره
  p = await ctxPage(); await p.addInitScript(() => { try { sessionStorage.setItem('ehsSnap:dustarena', JSON.stringify({ v: 1, at: Date.now(), meta: { streamer: 'someone_else' }, state: { phase: 'lobby', players: [{ uniqueId: 'z1', nickname: 'غريب' }] } })); } catch (e) {} });
  await p.goto(base + '/dust-arena', { waitUntil: 'load' }); await sleep(3000); await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove())); await connect(p);
  await p.evaluate(() => { document.getElementById('dustarena-kw').value = 'دخول'; launchDustArena(); }); await ready(p); await sleep(2000);
  F = p.frames().find((f) => /dust-arena3d/.test(f.url()));
  check('لقطة ستريمر آخر لا تُستعاد', await F.evaluate(() => __DA.G.players.size === 0 && __DA.G.phase === 'setup'), await F.evaluate(() => [__DA.G.players.size, __DA.G.phase]));
  await p.context().close();

  await b.close(); srv.close();
  const ok = results.filter(Boolean).length; console.log(ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})();
