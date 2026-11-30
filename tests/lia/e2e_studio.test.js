'use strict';
// المرحلة 2 من LIA ON TOP على الموقع الحقيقي: التحكم المباشر، القواعد المخصصة، القدرات، التحديات، البطولات، المجتمع.
// RTDB مُحاكى داخل الصفحة (القواعد نفسها مختبَرة على المُحاكي الحقيقي بـrules.test.mjs).
//   tests/bridge/servers.sh start && node tests/lia/e2e_studio.test.js
const H = require('../bridge/harness'); const MOCK = require('./mock-rtdb');
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await H.serveSite(); const browser = await H.launchBrowser(); const page = await H.newPage(browser, { query: '?debug=0' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addStyleTag({ content: '#auth-loader,#wlc-root{display:none!important}' }); await sleep(2500);
  await page.evaluate((mock) => { (0, eval)('(' + mock + ')()'); const fb = window.__fb; fb.onAuthStateChanged = (a, cb) => { window.__authCb = cb; return () => {}; }; delete window.Lia; }, MOCK.toString());
  await page.evaluate(() => new Promise((res) => { const s = document.createElement('script'); s.src = '/lia/lia-core.js?x=' + Date.now(); s.onload = res; document.head.appendChild(s); }));
  const ALL = { access: true, x2: true, stats: true, rules: true, abilities: true, challenges: true, tournaments: true, community: true };
  const setCfg = (over) => page.evaluate((o) => { window.__rtdb.liaOnTop = window.__rtdb.liaOnTop || {}; window.__rtdb.liaOnTop.config = Object.assign({ uid: 'lia1', username: '418_', tiktok: 'lia_tt', enabled: true, x2MaxMinutes: 30, maxBonus: 5, perms: o.perms || {} }, o.rest || {}); window.__fire(); }, over);
  await setCfg({ perms: ALL });
  await page.evaluate(() => window.__authCb({ uid: 'lia1', email: 'l@x.com' })); await sleep(1800);
  check('الأقسام الجديدة تُحمَّل (محرك + واجهة + أقسام)', await page.evaluate(() => !!(window.Lia.eng && window.Lia.ui && document.querySelector('[data-s="rules"]'))));
  const total = (streamer) => page.evaluate((s) => { const b = scoreLoad()[s] || {}; return Object.keys(b).reduce((n, k) => n + ((b[k] && !b[k].mergedInto) ? (b[k].wins || 0) : 0), 0); }, streamer);
  const win = async (uid, nick, g, streamer) => { const s = streamer || 'lia_tt', b = await total(s); await page.evaluate(([uid, nick, g, s]) => { scoreCurrentStreamer = s; recordWin({ uniqueId: uid, nickname: nick }, g, 1); }, [uid, nick, g, s]); return (await total(s)) - b; };
  const go = async (s) => { await page.evaluate((x) => Lia.ui.go(x), s); await sleep(250); };
  const flush = () => sleep(250);
  await page.click('#lia-fab'); await sleep(400);

  // الواجهة: كل الأقسام الجديدة في القائمة، فعّالة، بلا «قريباً»
  check('القائمة فيها الأقسام الستة المطلوبة', await page.evaluate(() => ['live', 'rules', 'abilities', 'challenges', 'tournaments', 'community'].every((s) => document.querySelector('.lia-nav [data-s="' + s + '"]'))));
  check('كل الأقسام تفتح محتوى حقيقياً بلا «قريباً» ولا أخطاء', await page.evaluate(async () => {
    for (const s of ['live', 'rules', 'abilities', 'challenges', 'tournaments', 'community']) { Lia.ui.go(s); await new Promise((x) => setTimeout(x, 200)); const t = document.getElementById('lia-main').innerText; if (t.trim().length < 60 || /قريباً|لاحقاً/.test(t)) return s; }
    return true; }));

  // ===== منشئ القواعد: nth =====
  await go('rules');
  await page.fill('#rb-name', 'ضربة الحظ'); await page.selectOption('#rb-cond', 'nth'); await page.fill('#rb-n', '2'); await page.selectOption('#rb-mode', 'add'); await page.fill('#rb-v', '2');
  check('معاينة القاعدة تشرحها بالعربية', await page.evaluate(() => /كل فوز رقم 2 في البث.*\+2 فوز إضافي.*كل ألعاب الستريمر/.test(document.getElementById('rb-prev').innerText)));
  await page.click('#lia-main [data-x="save"]'); await sleep(500);
  const rdb = await page.evaluate(() => Object.values(window.__rtdb.liaOnTop.rules || {}));
  check('القاعدة حُفظت في قاعدة البيانات بالقيم الصحيحة', rdb.length === 1 && rdb[0].cond === 'nth' && rdb[0].condN === 2 && rdb[0].value === 2 && rdb[0].enabled === true && rdb[0].games === '', rdb);
  check('الفوز الأول (لا شرط) = 1', (await win('tiktok:ali', 'Ali', 'ركز باللون')) === 1);
  check('الفوز الثاني في البث يحقق القاعدة: 1 + 2 = 3 (على كل الألعاب)', (await win('tiktok:sara', 'Sara', 'الدول')) === 3);
  check('الفوز الثالث = 1 (لا تكرار خاطئ)', (await win('tiktok:ali', 'Ali', 'حرف النجاة')) === 1);
  check('الفوز الرابع يحقق القاعدة مجدداً = 3 (لعبة مختلفة)', (await win('tiktok:omar', 'Omar', 'المتاهة')) === 3);
  check('لا تؤثر على ستريمر آخر', (await win('tiktok:x', 'X', 'الدول', 'someone_else')) === 1);
  const tt = await page.evaluate(() => Lia.session.totals);
  check('الإحصائيات تفصل الانتصارات (4) عن المحتسبة (8) والإضافية (4)', tt.wins === 4 && tt.counted === 8 && tt.bonus === 4 && tt.extra === 0, tt);
  check('لوحة الفائزين العامة تعكس الفوزات الإضافية (Sara = 3)', await page.evaluate(() => { const r = scoreBuildRanking(null).find(([k]) => /sara/.test(k)); return r && r[1].wins === 3; }));

  // ===== فلتر اللعبة + سقف المالك =====
  await page.evaluate(async () => { for (const k of Object.keys(Lia.eng.rules)) await Lia.eng.delRule(k); });
  await flush();
  await page.evaluate(() => Lia.eng.saveRule({ name: 'خاصة بالدول', cond: 'any', condN: 1, mode: 'add', value: 2, games: 'الدول' }));
  await flush();
  check('قاعدة لعبة محددة: لا تعمل في لعبة أخرى', (await win('tiktok:ali', 'Ali', 'حرف النجاة')) === 1);
  check('وتعمل في اللعبة المحددة (الدول): 1 + 2', (await win('tiktok:ali', 'Ali', 'الدول')) === 3);
  check('مطابقة الاسم تتجاوز التشكيل والهمزات (الدُّوَل)', (await win('tiktok:ali', 'Ali', 'الدُّوَل')) === 3);
  const over = await page.evaluate(() => Lia.eng.saveRule({ name: 'x', cond: 'any', condN: 1, mode: 'add', value: 9, games: '' }).then(() => 'saved', (e) => e.message));
  check('القاعدة الأكبر من حد المالك (5) تُرفض برسالة واضحة', /5/.test(over) && /حد المالك/.test(over), over);
  await page.evaluate(async () => { await Lia.eng.saveRule({ name: 'a', cond: 'any', condN: 1, mode: 'add', value: 4, games: 'الكرسي' }); await Lia.eng.saveRule({ name: 'b', cond: 'any', condN: 1, mode: 'add', value: 4, games: 'الكرسي' }); }); await flush();
  check('قاعدتان متحققتان (4+4) تُقصّان عند حد المالك: 1 + 5', (await win('tiktok:ali', 'Ali', 'الكرسي المتحرك')) === 6);

  // ===== الإيقاف المؤقت =====
  await go('live');
  await page.click('#lx-pause'); await sleep(400);
  check('إيقاف التأثيرات: الفوز يعود 1 رغم القواعد', (await win('tiktok:ali', 'Ali', 'الكرسي المتحرك')) === 1);
  check('الواجهة تعرض حالة الإيقاف', await page.evaluate(() => /استئناف التأثيرات/.test(document.getElementById('lx-pause').innerText) && /موقوفة مؤقتاً/.test(document.getElementById('lx-cells').innerText)));
  await page.click('#lx-pause'); await sleep(400);
  check('الاستئناف يعيد القواعد', (await win('tiktok:ali', 'Ali', 'الكرسي المتحرك')) === 6);
  check('التحكم المباشر يعرض آخر الفوزات الحقيقية مع أثر القاعدة', await page.evaluate(() => { const t = document.getElementById('lx-live').innerText; return /Ali/.test(t) && /قاعدة: /.test(t); }));
  await page.evaluate(async () => { for (const k of Object.keys(Lia.eng.rules)) await Lia.eng.delRule(k); }); await flush();

  // ===== القدرات: التاج =====
  await go('abilities');
  await page.evaluate(() => { const s = document.getElementById('ab-cp'); s.value = Array.from(s.options).find((o) => /Ali/.test(o.textContent)).value; });
  await page.click('#lia-main [data-x="crown"]'); await sleep(500);
  const crown = await page.evaluate(() => window.__rtdb.liaOnTop.abilities.crown);
  check('التاج كُتب بوقت الخادم والمدة والهدف', crown && crown.minutes === 5 && /ali/i.test(crown.target.uid) && Math.abs(crown.startedAt - Date.now()) < 5000, crown);
  check('فوز صاحب التاج مضاعف: 2', (await win('tiktok:ali', 'Ali', 'الدول')) === 2);
  check('فوز غيره عادي: 1', (await win('tiktok:sara', 'Sara', 'الدول')) === 1);
  check('الحالة تظهر في الواجهة بالعداد', await page.evaluate(() => /Ali/.test(document.getElementById('ab-cs').innerText) && /[0-9]+:[0-9]{2}/.test(document.getElementById('ab-cs').innerText)));
  await page.click('#ab-cx'); await sleep(400);
  check('سحب التاج: يعود الفوز 1', (await win('tiktok:ali', 'Ali', 'الدول')) === 1);

  // ===== دفعة الفوز التالي =====
  await page.fill('#ab-be', '2'); await page.click('#ab-bb'); await sleep(400);
  check('الدفعة: أول فوز قادم +2 (1+2)', (await win('tiktok:sara', 'Sara', 'الدول')) === 3);
  check('الدفعة تُستهلك مرة واحدة: الفوز التالي = 1', (await win('tiktok:ali', 'Ali', 'الدول')) === 1);
  check('الدفعة سُجّل استهلاكها في قاعدة البيانات', await page.evaluate(() => !!window.__rtdb.liaOnTop.abilities.boost.usedAt));

  // ===== الهدية (X2 مفعّل: لا تُضاعف) =====
  await page.evaluate(() => Lia.startX2(10)); await flush();
  const beforeG = await total('lia_tt'), sBefore = await page.evaluate(() => JSON.parse(JSON.stringify(Lia.session.totals)));
  await page.evaluate(() => { const s = document.getElementById('ab-gp'); s.value = Array.from(s.options).find((o) => /Ali/.test(o.textContent)).value; });
  await page.fill('#ab-ge', '3'); await page.click('#lia-main [data-x="gift"]'); await sleep(600);
  check('الهدية تضيف 3 بالضبط (لا تُضاعف بـX2) وتظهر في لوحة الفائزين', (await total('lia_tt')) - beforeG === 3, (await total('lia_tt')) - beforeG);
  check('الهدية لم تنشئ لاعباً مكرراً (نفس سجل Ali)', await page.evaluate(() => Object.keys(scoreLoad().lia_tt).filter((k) => /ali/i.test(k)).length === 1));
  check('الهدية تُحسب إضافية (+3) وليست انتصاراً فعلياً (الانتصارات ثابتة)', await page.evaluate((b) => { const t = Lia.session.totals; return t.wins === b.wins && t.counted === b.counted + 3 && t.bonus === b.bonus + 3; }, sBefore));
  const again = await page.evaluate(() => Lia.eng.sendGift({ uid: 'tiktok:ali', name: 'Ali' }, 1).then(() => 'sent', (e) => e.message));
  check('هدية ثانية فوراً ترفضها (تبريد 20 ثانية)', /انتظر/.test(again), again);
  await page.evaluate(() => Lia.stopX2()); await flush();

  // ===== التحديات =====
  await go('challenges');
  await page.fill('#ch-t', 'أول من يفوز مرتين'); await page.selectOption('#ch-k', 'wins'); await page.fill('#ch-n', '2'); await page.fill('#ch-r', '3'); await page.fill('#ch-m', '30');
  await page.click('#lia-main [data-x="start"]'); await sleep(500);
  check('التحدي بدأ ويظهر فعّالاً مع العدّاد', await page.evaluate(() => /أول من يفوز مرتين/.test(document.getElementById('ch-live').innerText) && /[0-9]+:[0-9]{2}/.test(document.getElementById('ch-live').innerText)));
  const dup = await page.evaluate(() => Lia.eng.startChallenge({ title: 'ثانٍ', kind: 'wins', target: 2, reward: 1, minutes: 5, games: '' }).then(() => 'started', (e) => e.message));
  check('لا يبدأ تحدٍّ ثانٍ والأول فعّال', /تحدٍ فعّال/.test(dup), dup);
  check('فوز Sara الأول: 1 والتقدّم 1/2', (await win('tiktok:sara', 'Sara', 'الدول')) === 1 && await page.evaluate(() => /1\/2/.test(document.getElementById('ch-live').innerText)));
  const b4 = await total('lia_tt');
  const lastWin = await win('tiktok:sara', 'Sara', 'الدول'); await sleep(500);
  check('فوزها الثاني يحقق الهدف: فوز 1 + جائزة 3 = 4 في لوحة الفائزين', lastWin === 4 && (await total('lia_tt')) - b4 === 4, [lastWin, (await total('lia_tt')) - b4]);
  const chd = await page.evaluate(() => Object.values(window.__rtdb.liaOnTop.challenges)[0]);
  check('التحدي أُغلق بفائز وبوقت الخادم', chd.status === 'done' && /sara/i.test(chd.winner.name) && !!chd.endedAt, chd);
  check('بعد الانتهاء: لا جائزة ثانية (الفوز التالي عادي = 1)', (await win('tiktok:sara', 'Sara', 'الدول')) === 1);
  check('التحدي يظهر في سجل التحديات بالفائز', await page.evaluate(() => /فاز: Sara/.test(document.getElementById('ch-live').innerText)));

  // ===== البطولات =====
  await go('tournaments');
  await page.fill('#tr-n', 'بطولة الليل'); await page.fill('#tr-p', '2'); await page.fill('#tr-m', '0'); await page.click('#lia-main [data-x="start"]'); await sleep(500);
  await win('tiktok:ali', 'Ali', 'الدول'); await win('tiktok:ali', 'Ali', 'المتاهة'); await win('tiktok:omar', 'Omar', 'الدول'); await sleep(400);
  check('الترتيب المباشر: Ali 4 نقاط، Omar 2', await page.evaluate(() => { const t = document.getElementById('tr-live').innerText; return /Ali\s+4\s+2/.test(t.replace(/\n/g, ' ').replace(/\s+/g, ' ')) || (/Ali/.test(t) && /Omar/.test(t) && t.indexOf('Ali') < t.indexOf('Omar')); }));
  check('النقاط محفوظة في قاعدة البيانات', await page.evaluate(() => { const S = Object.values(window.__rtdb.liaOnTop.tourStandings)[0]; const a = Object.values(S).find((x) => /ali/i.test(x.name)); return a && a.points === 4 && a.wins === 2; }));
  await page.click('#lia-main [data-x="end"]'); await sleep(600);
  const trd = await page.evaluate(() => Object.values(window.__rtdb.liaOnTop.tournaments)[0]);
  check('إنهاء البطولة يتوّج البطل (Ali) ويُغلقها', trd.status === 'ended' && trd.champion && /Ali/.test(trd.champion.name) && trd.champion.points === 4, trd);
  check('البطل يظهر في البطولات السابقة', await page.evaluate(() => /Ali/.test(document.getElementById('tr-live').innerText) && /البطولات السابقة/.test(document.getElementById('tr-live').innerText)));
  check('بعد الإنهاء لا تُحتسب نقاط جديدة', await (async () => { await win('tiktok:omar', 'Omar', 'الدول'); await sleep(300); return page.evaluate(() => { const S = Object.values(window.__rtdb.liaOnTop.tourStandings)[0]; const o = Object.values(S).find((x) => /omar/i.test(x.name)); return o.points === 2; }); })());

  // ===== مجتمع LiA + قاعدة "عضو" =====
  await go('community');
  await page.fill('#cm-n', 'Sara'); await page.fill('#cm-u', 'tiktok:sara'); await page.selectOption('#cm-t', 'vip'); await page.click('#lia-main [data-x="add"]'); await sleep(500);
  const mem = await page.evaluate(() => Object.values(window.__rtdb.liaOnTop.community.members));
  check('العضو حُفظ بوسم VIP', mem.length === 1 && mem[0].tag === 'vip' && mem[0].name === 'Sara', mem);
  check('الواجهة تعرض العضو وعدّاد VIP', await page.evaluate(() => /Sara/.test(document.getElementById('cm-live').innerText) && /VIP/.test(document.getElementById('cm-live').innerText)));
  await page.evaluate(() => Lia.eng.saveRule({ name: 'مزايا VIP', cond: 'member', tag: 'vip', condN: 1, mode: 'add', value: 1, games: '' })); await flush();
  check('قاعدة «عضو VIP»: فوز Sara = 2', (await win('tiktok:sara', 'Sara', 'الدول')) === 2);
  check('غير الأعضاء لا يستفيدون: Omar = 1', (await win('tiktok:omar', 'Omar', 'الدول')) === 1);
  await page.selectOption('#cm-live [data-tag]', 'fighter'); await sleep(400);
  check('تغيير الوسم لمقاتل يوقف قاعدة VIP: Sara = 1', (await win('tiktok:sara', 'Sara', 'الدول')) === 1);
  await page.click('#cm-live [data-x="del"]'); await sleep(400);
  check('إزالة العضو من المجتمع', await page.evaluate(() => !Object.keys(window.__rtdb.liaOnTop.community.members || {}).length));
  await page.evaluate(async () => { for (const k of Object.keys(Lia.eng.rules)) await Lia.eng.delRule(k); }); await flush();

  // ===== الصلاحيات =====
  await setCfg({ perms: Object.assign({}, ALL, { rules: false, abilities: false }) }); await sleep(300);
  const denied = await page.evaluate(async () => [await Lia.eng.saveRule({ name: 'x', cond: 'any', condN: 1, mode: 'add', value: 1, games: '' }).then(() => 'ok', (e) => e.message), await Lia.eng.armBoost(1).then(() => 'ok', (e) => e.message)]);
  check('بلا صلاحية القواعد/القدرات: الأوامر تُرفض', denied.every((d) => /صلاحية/.test(d)), denied);
  await go('rules'); check('القسم يعرض رسالة عدم الصلاحية', await page.evaluate(() => /لا تملك صلاحية/.test(document.getElementById('lia-main').innerText)));
  await setCfg({ perms: ALL }); await sleep(200);
  await page.evaluate(() => Lia.eng.saveRule({ name: 'دائمة', cond: 'any', condN: 1, mode: 'add', value: 1, games: '' })); await flush();
  check('قاعدة عامة تعمل قبل السحب: 2', (await win('tiktok:ali', 'Ali', 'الدول')) === 2);
  await setCfg({ perms: ALL, rest: { enabled: false } }); await sleep(400);
  check('بعد سحب الوصول (enabled=false): لا زر ولا أثر على أي فوز (1)', await page.evaluate(() => !window.Lia.allowed && !document.getElementById('lia-fab').classList.contains('on')) && (await win('tiktok:ali', 'Ali', 'الدول')) === 1);
  await setCfg({ perms: ALL, rest: { enabled: true, uid: 'owner1' } }); await page.evaluate(() => window.__authCb({ uid: 'owner1', email: 'malshaifan1@gmail.com' })); await sleep(700);
  check('المالك (MZX) لا يرى اللوحة ولا الزر ولو كان uid مطابقاً', await page.evaluate(() => !window.Lia.allowed && !document.getElementById('lia-fab').classList.contains('on')) && (await win('tiktok:ali', 'Ali', 'الدول')) === 1);
  check('لا أخطاء JavaScript', errors.length === 0, errors);
  const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); await browser.close(); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
