'use strict';
// اختبار دمج «لا تسمع كلامي» داخل احسمها (مستوى الموقع الحقيقي + ملف اللعبة عبر خطّافها الرسمي ?dlmtest=1).
//   node tests/dlm/dlm-integration.test.js
const fs = require('fs'), path = require('path');
const H = require('../bridge/harness');
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ORIG = process.env.DLM_ORIGINAL;      // مسار نسخة العميل الأصلية (اختياري للمقارنة الحرفية)
const GAME = 'http://localhost:8765/dont-listen-to-me.html';

// يلعب جولة صحيحة واحدة بخطّاف اللعبة؛ يرجع نوع القاعدة
const PLAY_JS = async ({ wrong }) => {
  const d = window.__DLM, e = d.engine, sm = d.sm;
  for (let i = 0; i < 500 && sm.state !== 'ACTIVE_ROUND' && !['GAME_OVER', 'RESULTS', 'MENU'].includes(sm.state); i++) { e.confirm(); await new Promise((r) => setTimeout(r, 40)); }
  if (sm.state !== 'ACTIVE_ROUND') return { state: sm.state };
  const c = e.c, opts = c.options.map((o) => o.value); let used;
  if (c.kind === 'sequence') { used = 'seq'; for (let k = 0; k < c.answer.length; k++) { e.answer(opts.indexOf(c.answer[k])); await new Promise((r) => setTimeout(r, 30)); } }
  else {
    let idx = opts.indexOf(c.answer);
    if (wrong) idx = opts.findIndex((v) => JSON.stringify(v) !== JSON.stringify(c.answer));
    used = idx; e.answer(idx);
  }
  return { rule: c.ruleId, kind: c.kind, uniq: new Set(opts.map((v) => JSON.stringify(v))).size === opts.length, found: c.kind === 'sequence' ? c.answer.every((a) => opts.includes(a)) : opts.indexOf(c.answer) >= 0, used };
};

(async () => {
  // 1) النسخة المدمجة = الأصلية + تعديلَي الإطار فقط
  const mine = fs.readFileSync(path.join(__dirname, '../../dont-listen-to-me.html'), 'utf8');
  if (ORIG && fs.existsSync(ORIG)) {
    let back = mine.replace('Tu.goHome?Tu.goHome():history.length>1?history.back():location.assign(Tu.homeUrl)', 'history.length>1?history.back():location.assign(Tu.homeUrl)').replace('home:()=>Tu.goHome?Tu.goHome():location.assign(Tu.homeUrl)', 'home:()=>location.assign(Tu.homeUrl)');
    const i = back.indexOf('<script>/* تكامل احسمها'); const j = back.indexOf('</script>\n', i) + 10; back = back.slice(0, i) + back.slice(j);
    check('ملف اللعبة المدمج مطابق حرفياً للأصل بعد إزالة تعديلات الربط الثلاثة (زر العودة ×2 + سكربت الجسر)', back === fs.readFileSync(ORIG, 'utf8'));
  } else check('مقارنة حرفية بالأصل', false, 'DLM_ORIGINAL غير مضبوط');

  await H.serveSite(); const browser = await H.launchBrowser();
  const page = await H.newPage(browser, { query: '?debug=0', context: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|firebase|gstatic|googleapis|onrender/i.test(m.text())) errs.push('C:' + m.text().slice(0, 140)); });
  await page.addStyleTag({ content: '#auth-loader,#wlc-root{display:none!important}' });
  const R = (fn, a) => page.evaluate(fn, a);
  const frame = () => page.frames().find((f) => /dont-listen-to-me/.test(f.url()));

  // 2) الكرت
  await R(() => show('solo-home'));
  const cards = await R(() => ({ n: document.querySelectorAll('#pg-solo-home .gcard').length, dl: !!document.querySelector('#pg-solo-home .gcard[data-tag="dontlisten"] .gcard-icon svg'), name: (document.querySelector('.gcard[data-tag="dontlisten"] .gcard-name') || {}).textContent, others: ['callcenter', 'oneletter'].every((t) => !!document.querySelector('.gcard[data-tag="' + t + '"]')) }));
  check('كرت اللعبة داخل قسم الألعاب الفردية بجانب الكروت القديمة (كلها باقية)', cards.dl && cards.name === 'لا تسمع كلامي' && cards.others && cards.n === 8, cards);
  check('الكرت ليس بقسم الستريمر', await R(() => !document.querySelector('#pg-streamer-home .gcard[data-tag="dontlisten"], #pg-party-home .gcard[data-tag="dontlisten"]')));
  await page.screenshot({ path: '/tmp/dlm-card.png' });

  // 3) الدخول
  await R(() => goDontListen()); await sleep(5000);
  const ent = await R(() => ({ page: document.querySelector('.page.active').id, loaderHidden: document.getElementById('dlm-loader').hidden, src: document.getElementById('dlm-frame').getAttribute('src') }));
  check('الدخول: تفتح صفحة اللعبة، يختفي المحمّل، والإطار بالمسار الصحيح', ent.page === 'pg-dontlisten' && ent.loaderHidden && /dont-listen-to-me\.html\?embed=1/.test(ent.src), ent);
  const fr = frame();
  check('الشاشة الرئيسية الأصلية تظهر (بوابة الدخول + canvas + زر الصوت/الإعدادات)', !!fr && await fr.evaluate(() => !!document.querySelector('#gl') && !!document.querySelector('[data-act=gate]') && !!document.querySelector('[data-act=settings]') && document.body.dataset.screen === 'gate'));
  check('الهيدر والصفحات الأخرى لا تظهر خلف اللعبة (الصفحة ثابتة ملء الشاشة)', await R(() => { const p = document.getElementById('pg-dontlisten'); const r = p.getBoundingClientRect(); return getComputedStyle(p).position === 'fixed' && r.width === innerWidth && r.height === innerHeight; }));
  await page.screenshot({ path: '/tmp/dlm-enter.png' });

  // 4) زر العودة داخل اللعبة (المنيو) ثم الشاشة السابقة
  await fr.click('[data-act=gate-mute]'); await sleep(4500);
  await fr.click('[data-act=home]'); await sleep(800);
  const back = await R(() => ({ page: document.querySelector('.page.active').id, src: document.getElementById('dlm-frame').getAttribute('src') }));
  check('زر «العودة إلى احسمها» داخل اللعبة يرجع لقسم الألعاب الفردية دون إعادة تحميل الموقع، ويُفرَّغ الإطار', back.page === 'pg-solo-home' && back.src === 'about:blank', back);
  check('لا تحميل للموقع داخل الإطار (لا صفحة index داخل iframe)', !page.frames().some((f) => f !== page.mainFrame() && /localhost:8765\/(index\.html)?$/.test(f.url())));

  // 5) لعب حقيقي بخطّاف اللعبة (الإطار نفسه): ربط الإطار بعنوان فيه dlmtest
  await R(() => { window.__dbgOpen = async () => { goDontListen(); await new Promise((r) => setTimeout(r, 1200)); document.getElementById('dlm-frame').src = '/dont-listen-to-me.html?embed=1&dlmtest=1&speed=3'; }; });
  async function openTest() { await R(() => window.__dbgOpen()); await sleep(5200); const f = frame(); const g = await f.evaluate(() => { const e = document.querySelector('[data-act=gate-mute]'); return !!e && e.offsetParent !== null; }); if (g) { await f.click('[data-act=gate-mute]'); await sleep(4500); } else await sleep(1500); return f; }
  async function startRun(f) { await f.click('[data-act=start]'); }
  let f = await openTest(); await startRun(f);
  const seen = new Set(); let okRounds = 0, bad = [];
  for (let i = 0; i < 12; i++) { const r = await f.evaluate(PLAY_JS, { wrong: false }); if (r.rule) { seen.add(r.rule); okRounds++; if (!r.uniq || !r.found) bad.push(r); } await sleep(150); }
  const mid = await f.evaluate(() => ({ score: __DLM.engine.s.score, combo: __DLM.engine.s.combo, correct: __DLM.engine.s.correct, lives: __DLM.engine.s.lives }));
  check('نمط الصمود: 12 إجابة صحيحة متتالية تُسجَّل (نقاط/كومبو/صحيح) والخيارات فريدة والإجابة ضمنها', okRounds === 12 && mid.correct >= 12 && mid.score > 0 && mid.combo >= 1 && bad.length === 0, { okRounds, mid, bad });
  const livesBefore = mid.lives;
  await f.evaluate(PLAY_JS, { wrong: true }); await sleep(2500);
  const aw = await f.evaluate(() => ({ lives: __DLM.engine.s.lives, wrong: __DLM.engine.s.wrong, combo: __DLM.engine.s.combo }));
  check('إجابة خاطئة: تنقص فرصة وتُصفَّر الكومبو وتُسجَّل خطأ', aw.lives < livesBefore && aw.wrong >= 1 && aw.combo === 0, { livesBefore, aw });
  // مضاعفة الضغط: إجابتان في الجولة نفسها لا تُحتسبان
  for (let i = 0; i < 400; i++) { if ((await f.evaluate(() => { __DLM.engine.confirm(); return __DLM.sm.state; })) === 'ACTIVE_ROUND') break; await sleep(40); }
  const dbl = await f.evaluate(async () => { const e = __DLM.engine; const before = e.s.correct + e.s.wrong; const idx = e.c.options.findIndex((o) => JSON.stringify(o.value) === JSON.stringify(e.c.answer)); if (e.c.kind === 'sequence') return { skip: true }; e.answer(idx); e.answer(idx); e.answer(idx); await new Promise((r) => setTimeout(r, 300)); return { delta: e.s.correct + e.s.wrong - before }; });
  check('الضغط المتكرر على الإجابة في الجولة نفسها يُحتسب مرة واحدة فقط', dbl.skip || dbl.delta === 1, dbl);
  // إيقاف مؤقت/استئناف
  const ps = await f.evaluate(async () => { const d = __DLM; d.engine.pause(); const a = d.sm.state; await new Promise((r) => setTimeout(r, 400)); d.engine.resume(); await new Promise((r) => setTimeout(r, 800)); return { paused: a, after: d.sm.state }; });
  check('الإيقاف المؤقت والاستئناف يعملان', ps.paused === 'PAUSED' && ps.after !== 'PAUSED', ps);
  // الوصول لنهاية اللعبة بإجابات خاطئة
  for (let i = 0; i < 12; i++) { const st = await f.evaluate(() => __DLM.sm.state); if (['GAME_OVER', 'RESULTS'].includes(st)) break; await f.evaluate(PLAY_JS, { wrong: true }); await sleep(2300); }
  for (let i = 0; i < 40; i++) { if ((await f.evaluate(() => __DLM.sm.state)) === 'RESULTS') break; await sleep(400); }
  const res = await f.evaluate(() => ({ st: __DLM.sm.state, resultsShown: !!document.querySelector('#r-score'), d: JSON.parse(localStorage.getItem('ehsmaha.dontlisten.v1') || 'null') }));
  check('نهاية اللعبة: شاشة النتائج تظهر وتُحفَظ أفضل نتيجة وعدد المحاولات والإحصاءات', res.st === 'RESULTS' && res.resultsShown && res.d && res.d.plays >= 1 && res.d.best.survival && res.d.best.survival.score > 0, { st: res.st, plays: res.d && res.d.plays, best: res.d && res.d.best });

  // 6) تغطية القواعد: مولّد اللعبة نفسه لكل قاعدة × كل مرحلة × عدة بذور (إجابة صحيحة واحدة، خيارات فريدة، شرح موجود)
  const cov = await f.evaluate(() => {
    const g = __DLM.engine.gen, rules = {}, probs = []; let n = 0;
    for (let rule = 1; rule <= 40; rule++) for (let stage = 1; stage <= 7; stage++) for (let k = 0; k < 6; k++) {
      let c = null; try { c = g.generate({ ruleId: rule, stage, round: 1 + k, seed: 'cov-' + rule + '-' + stage + '-' + k }); } catch (e) { if (rule <= 32) probs.push([rule, stage, 'throw:' + e.message]); continue; }
      if (!c) { if (rule <= 32) probs.push([rule, stage, 'null']); continue; }
      n++; rules[rule] = (rules[rule] || 0) + 1;
      const vals = c.options.map((o) => JSON.stringify(o.value)); const ans = Array.isArray(c.answer) ? c.answer.map((a) => JSON.stringify(a)) : [JSON.stringify(c.answer)];
      if (new Set(vals).size !== vals.length || !ans.every((a) => vals.includes(a)) || !c.explain || !c.law) probs.push([rule, stage, 'bad']);
    }
    return { n, rules: Object.keys(rules).map(Number), probs: probs.slice(0, 5), probN: probs.length };
  });
  console.log('   قواعد مولَّدة:', cov.rules.length, '| تحديات:', cov.n);
  check('مولّد اللعبة: 32 قاعدة × 7 مراحل × 6 بذور — لكل تحدٍّ إجابة صحيحة ضمن خيارات فريدة ومعه قانون وشرح', cov.rules.length === 32 && cov.probN === 0, cov);

  // 7) الدخول والخروج المتكرر + تنظيف
  await R(() => show('solo-home')); await sleep(500);
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); const m = (await cdp.send('Performance.getMetrics')).metrics.find((x) => x.name === 'JSHeapUsedSize'); return +(m.value / 1048576).toFixed(1); };
  const h0 = await heap(); let frames = 0;
  for (let i = 0; i < 20; i++) {
    await R(() => goDontListen()); await sleep(i < 2 ? 4500 : 1800);
    await R(() => show('solo-home')); await sleep(250);
    frames = page.frames().filter((x) => /dont-listen/.test(x.url())).length;
  }
  const h1 = await heap();
  check('دخول/خروج 20 مرة: لا إطارات متراكمة ولا نمو ذاكرة كبير (<25MB) والإطار مفرّغ', frames === 0 && h1 - h0 < 25 && (await R(() => document.getElementById('dlm-frame').getAttribute('src'))) === 'about:blank', { h0, h1, frames });
  check('مستمع رسائل واحد فقط للجسر (لا تراكم)', await R(() => document.querySelectorAll('script#dlm-host').length === 1));

  // 8) ربط الحسابات: عزل + دمج سحابي (Firestore محاكى بالذاكرة)
  const store = {};
  await R(() => {
    window.__store = {}; window.__fbOrig = window.__fb; const fb = window.__fb = Object.assign({ db: {} }, window.__fb || {});
    fb.doc = (db, ...p) => p.join('/'); fb.getDoc = async (ref) => ({ exists: () => ref in window.__store, data: () => window.__store[ref] });
    fb.setDoc = async (ref, v) => { window.__store[ref] = JSON.parse(JSON.stringify(v)); }; fb.serverTimestamp = () => 1;
    localStorage.removeItem('dlm.bound.v1');
  });
  const mk = (best, extra) => JSON.stringify(Object.assign({ v: 1, settings: { sound: true }, best: { survival: { score: best, correct: 3, combo: 2, stage: 1, accuracy: 0.9, at: 1000 + best } }, last: { mode: 'survival', score: best, at: 1000 + best }, topStage: 1, topCombo: 2, plays: 3, correct: 10, wrong: 2, rtSum: 100, rtCount: 10, rules: {}, learned: [1, 2], achievements: { a: 5 }, tutorialDone: true, introSeen: true, stagesSeen: [1], daily: {}, lastMode: 'survival' }, extra || {}));
  // ضيف قبل أي ربط: تقدم قديم بمفتاح اللعبة يبقى للضيف
  await R((j) => localStorage.setItem('ehsmaha.dontlisten.v1', j), mk(500));
  await R(() => { currentUser = null; goDontListen(); }); await sleep(2500); await R(() => show('solo-home'));
  check('الضيف: تقدمه القديم محفوظ ومربوط بنسخة الضيف', await R(() => JSON.parse(localStorage.getItem('dlm.acct.guest')).best.survival.score === 500));
  // حساب u1 جديد: لا يرث تقدم الضيف
  await R(() => { currentUser = { uid: 'u1' }; goDontListen(); }); await sleep(2500);
  check('حساب جديد لا يرث تقدم الضيف المحلي (لا نقل عشوائي)', await R(() => localStorage.getItem('ehsmaha.dontlisten.v1') === null));
  // اللعبة تكتب تقدّم u1 (محاكاة حفظ اللعبة نفسها بمفتاحها) ثم الخروج
  await R((j) => { localStorage.setItem('ehsmaha.dontlisten.v1', j); window.dispatchEvent(new StorageEvent('storage', { key: 'ehsmaha.dontlisten.v1', newValue: j })); }, mk(900, { plays: 5 }));
  await R(() => show('solo-home')); await sleep(1500);
  const s1 = await R(() => ({ slot: JSON.parse(localStorage.getItem('dlm.acct.u1')).best.survival.score, cloud: Object.keys(window.__store), cloudBest: Object.values(window.__store).map((v) => JSON.parse(v.blob).best.survival.score) }));
  check('الخروج: نسخة u1 المحلية + رفع للسحابة (مسار soloGameData/u1/games/dont-listen-to-me)', s1.slot === 900 && s1.cloud.some((k) => k === 'soloGameData/u1/games/dont-listen-to-me') && s1.cloudBest[0] === 900, s1);
  // حساب u2 على نفس الجهاز: لا اختلاط
  await R(() => { currentUser = { uid: 'u2' }; goDontListen(); }); await sleep(2500);
  check('حساب ثانٍ على نفس الجهاز: لا يرى تقدم u1 ولا الضيف', await R(() => localStorage.getItem('ehsmaha.dontlisten.v1') === null));
  await R(() => show('solo-home')); await sleep(800);
  // عودة u1 على «جهاز آخر»: السحابة فيها رقم أعلى + إنجاز جديد، والمحلي أقل
  await R((j) => { localStorage.removeItem('dlm.acct.u1'); window.__store['soloGameData/u1/games/dont-listen-to-me'] = { v: 1, blob: j }; }, mk(1500, { achievements: { a: 5, b: 9 }, learned: [1, 2, 3] }));
  await R(() => { currentUser = { uid: 'u1' }; goDontListen(); }); await sleep(3000);
  const back1 = await R(() => JSON.parse(localStorage.getItem('ehsmaha.dontlisten.v1')));
  check('تسجيل الدخول على جهاز آخر: يُسحب تقدم الحساب من السحابة (1500) وإنجازاته', back1 && back1.best.survival.score === 1500 && back1.achievements.b === 9 && back1.learned.includes(3), back1 && back1.best);
  // دمج: لا يستبدل الأفضل بأقل
  const mg = await R((a) => { const L = JSON.parse(a[0]), C = JSON.parse(a[1]); return __dlmMerge(L, C); }, [mk(2000, { achievements: { c: 1 } }), mk(1500, { achievements: { b: 9 }, plays: 9 })]);
  check('الدمج: أفضل نتيجة لا تنخفض أبداً، الإنجازات تتّحد، الإحصاءات من الأكثر لعباً', mg.best.survival.score === 2000 && mg.achievements.b === 9 && mg.achievements.c === 1 && mg.plays === 9, mg);
  check('الدمج متكرر آمن (idempotent)', await R((j) => { const x = JSON.parse(j); return JSON.stringify(__dlmMerge(x, x)) === JSON.stringify(__dlmMerge(__dlmMerge(x, x), x)); }, mk(700)));
  // فشل السحابة لا يوقف اللعبة
  await R(() => { show('solo-home'); window.__fb.getDoc = async () => { throw new Error('offline'); }; window.__fb.setDoc = async () => { throw new Error('offline'); }; });
  await sleep(500);
  await R(() => goDontListen()); await sleep(5000);
  check('انقطاع السحابة: تعمل اللعبة بنسخة الجهاز دون أي خطأ ظاهر', await R(() => document.getElementById('dlm-loader').hidden && document.querySelector('.page.active').id === 'pg-dontlisten') && !errs.length, errs);
  await R(() => { window.__fb = window.__fbOrig; show('solo-home'); });

  // 9) الصوت: عند الخروج الإطار مفرّغ؛ وتغيّر التبويب
  const aud = await R(async () => { goDontListen(); await new Promise((r) => setTimeout(r, 4500)); const fw = document.getElementById('dlm-frame').contentWindow; const ctxs = fw.AudioContext ? 1 : 0; show('solo-home'); await new Promise((r) => setTimeout(r, 300)); return { ctxs, src: document.getElementById('dlm-frame').getAttribute('src'), cw: (document.getElementById('dlm-frame').contentWindow.location.href) }; });
  check('عند الخروج الإطار about:blank (لا صوت ولا WebGL ولا مؤقتات للعبة بالخلفية)', aud.src === 'about:blank' && /about:blank/.test(aud.cw), aud);

  // 10) أحجام شاشات
  const sizes = [[360, 800], [390, 844], [430, 932], [768, 1024], [1366, 768], [1920, 1080], [2560, 1440]]; const sizeRes = [];
  for (const [w, h] of sizes) {
    await page.setViewportSize({ width: w, height: h }); await R(() => show('solo-home')); await sleep(200); await R(() => goDontListen()); await sleep(4200);
    const fz = frame(); const m = fz ? await fz.evaluate(() => { const g = document.querySelector('[data-act=gate]'); const r = g ? g.getBoundingClientRect() : null; return { hs: document.documentElement.scrollWidth <= innerWidth + 1, gate: !!r && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, title: !!document.querySelector('h1, .title, #gate') }; }) : null;
    sizeRes.push([w + 'x' + h, m]);
    if (w === 390) await page.screenshot({ path: '/tmp/dlm-390.png' });
  }
  check('لا تمرير أفقي وزر الدخول داخل الشاشة في 7 أحجام (360…2560)', sizeRes.every(([, m]) => m && m.hs && m.gate), sizeRes);
  await page.setViewportSize({ width: 1280, height: 800 }); await R(() => show('solo-home'));

  // 11) عدم التأثير على بقية الموقع
  await R(() => show('home')); await sleep(300);
  check('الصفحة الرئيسية تعمل بعد كل ذلك، وصفحة اللعبة ليست نشطة', await R(() => document.querySelector('.page.active').id !== 'pg-dontlisten' && typeof goCallCenter === 'function' && typeof goSetupOneLetter === 'function'));
  check('لا أخطاء JavaScript بالصفحة الرئيسية أو الإطار أثناء كل الاختبارات', errs.length === 0, errs);
  const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); await browser.close(); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
