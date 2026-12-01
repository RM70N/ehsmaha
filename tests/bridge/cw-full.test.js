'use strict';
// حرب الدول — فحص شامل لكل دورة اللعبة بالمتصفح (بلا خادم جسر): انضمام بالشات، بوابة المتابعة، بدء الراوند، القرعة،
// الإقصاء (بالشات اسماً/رقماً، بضغطة الستريمر، ذاتياً)، القصي الثنائي، الانضمام وسط الراوند، علامة X (طرد)،
// مهلة الدور (طرد/تمرير)، الفائز وتسجيل الفوز، راوند جديد، إعادة الضبط.
//   node tests/bridge/cw-full.test.js
const H = require('./harness');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 500) : '')); };
async function waitFor(page, fn, arg, timeout = 20000) { const t0 = Date.now(); while (Date.now() - t0 < timeout) { try { if (await page.evaluate(fn, arg)) return true; } catch (e) {} await sleep(100); } return false; }

(async () => {
  await H.serveSite(); const browser = await H.launchBrowser();
  const page = await H.newPage(browser, { query: '?debug=0', context: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addStyleTag({ content: '#auth-loader,#wlc-root{display:none!important}' }); await sleep(2000);
  await page.evaluate(() => { document.getElementById('cw-kw').value = 'ادخل'; try { launchCountryWar(); } catch (e) {} show('countrywar'); window.confirm = () => true; cwKeyword = 'ادخل'; });
  await sleep(400);
  const U = (id, nick, extra) => Object.assign({ uniqueId: 'tiktok:' + id, nickname: nick || id.toUpperCase(), isFollower: true }, extra || {});
  const chat = (id, text, extra) => page.evaluate(([u, text]) => cwHandleEvent({ messages: [{ type: 'chat', user: u, comment: text }] }), [U(id, null, extra), text]);
  const fast = () => page.evaluate(() => { CW_SPIN_MIN_MS = 300; CW_SPIN_RANDOM_MS = 50; });
  const startRound = async () => { await page.evaluate(() => startCountryWarRound()); await fast(); };
  const spin = async () => { await page.evaluate(() => spinCountryWarWheel()); };
  const waitTurn = (t = 15000) => waitFor(page, () => !!cwTurnUid && !cwSpinning && document.getElementById('cw-turn-banner').classList.contains('show'), null, t);
  const st = () => page.evaluate(() => ({ status: cwGameStatus, parts: cwParticipants.size, active: cwActiveCountries.length, turn: cwTurnUid, elim: cwEliminatedNames.size, grid: document.querySelectorAll('#cw-countries-grid > *').length, log: document.querySelectorAll('#cw-elim-log .cw-elim-item').length }));
  const myCountry = (id) => page.evaluate((u) => cwAssignments.get('tiktok:' + u), id);
  const turnId = () => page.evaluate(() => cwTurnUid);

  // ===== 1) الانضمام بالشات وبوابة المتابعة =====
  await chat('ali', 'كلام عشوائي'); await chat('ali', 'ادخل');
  check('الانضمام بالكلمة المفتاحية «ادخل» يعمل، والكلام العشوائي لا يُدخل', await page.evaluate(() => cwParticipants.has('tiktok:ali') && cwParticipants.size === 1));
  for (const n of ['sara', 'omar', 'nora', 'lina', 'khalid']) await chat(n, 'ادخل');
  check('6 مشاركين ينضمون وتظهر شاراتهم وعدّادهم', await page.evaluate(() => cwParticipants.size === 6 && document.getElementById('cw-p-count').textContent === '6' && document.querySelectorAll('#cw-p-usernames [id^="cwtag-"]').length === 6));
  await chat('stranger', 'ادخل', { isFollower: false, followKnown: true });
  check('غير المتابع (المؤكَّد) يُمنع ويُسجَّل بالانتظار حتى يتابع', await page.evaluate(() => !cwParticipants.has('tiktok:stranger') && cwPendingFollowers.has('tiktok:stranger')));
  await page.evaluate(() => cwHandleEvent({ messages: [{ type: 'social', user: { uniqueId: 'tiktok:stranger', nickname: 'STRANGER' } }] }));
  check('بعد المتابعة (حدث follow) ينضم تلقائياً', await page.evaluate(() => cwParticipants.has('tiktok:stranger') && cwParticipants.size === 7));
  await page.evaluate(() => cwRemoveParticipant('tiktok:stranger'));
  check('خروج مشارك قبل البدء يزيله من القائمة والعدّاد', await page.evaluate(() => !cwParticipants.has('tiktok:stranger') && document.getElementById('cw-p-count').textContent === '6'));
  check('رسائل الشات تظهر في لوحة الشات', await page.evaluate(() => document.querySelectorAll('#cw-chat-list > *').length >= 5));

  // ===== 2) بدء الراوند =====
  await startRound();
  let s = await st();
  check('الراوند بدأ: 6 دول فريدة، شبكة 6، حالة نشطة', s.status === 'active' && s.active === 6 && s.grid === 6 && await page.evaluate(() => new Set(cwActiveCountries.map((c) => c.name)).size === 6 && cwActiveCountries.every((c) => cwAssignments.get(c.uid) === c.name)), s);
  check('أرقام الدول 1..6 ثابتة ومعروضة', await page.evaluate(() => { const v = cwActiveCountries.map((c) => cwCountryNums.get(c.name)).sort(); return v.join() === '1,2,3,4,5,6'; }));
  check('العدّادات: المتبقّون 6 والجولة 1', await page.evaluate(() => /6|٦/.test(document.getElementById('cw-remain-num').textContent) && /1|١/.test(document.getElementById('cw-round-num').textContent)));
  // ===== 3) القرعة وصاحب الدور =====
  await spin();
  await waitTurn(); await sleep(400);
  check('القرعة تختار صاحب دور وتظهر لافتته مع اسمه ومؤقت الدور وعلامة X', await waitTurn() && await page.evaluate(() => document.getElementById('cw-turn-name').textContent.length > 0 && document.getElementById('cw-timer').classList.contains('show') && document.querySelectorAll('.rd-lens-x').length === 1));
  check('المنشور يعرض صاحب الدور نفسه على الخط الذهبي', await page.evaluate(() => { const tr = document.getElementById('cw-lens-track'); const row = tr.children[+tr.dataset.line || 1]; return row && row.dataset.uid === cwTurnUid; }));
  check('زر «ابدأ الاختيار» اختفى بعد أول ضغطة', await page.evaluate(() => document.getElementById('btn-cw-spin').style.display === 'none'));

  // ===== 4) الإقصاء بالشات: غير صاحب الدور يُتجاهل =====
  let tu = (await turnId()).replace('tiktok:', ''); const others = ['ali', 'sara', 'omar', 'nora', 'lina', 'khalid'].filter((x) => x !== tu);
  const otherCountry = await myCountry(others[1]);
  await chat(others[0], otherCountry);
  check('كتابة اسم دولة من غير صاحب الدور تُتجاهل', (await st()).active === 6);
  await chat(tu, 'كلمة ليست دولة');
  check('كلام صاحب الدور غير الدولة لا يقصي شيئاً', (await st()).active === 6);

  // بالرقم
  const vic1 = others[2], vicNum = await page.evaluate((u) => cwCountryNums.get(cwAssignments.get('tiktok:' + u)), vic1);
  await chat(tu, String(vicNum));
  s = await st();
  check('كتابة رقم الدولة تقصيها (بالرقم) وتنقص الشبكة والعدّاد', s.active === 5 && s.elim === 1 && await page.evaluate((u) => !cwActiveCountries.some((c) => c.uid === 'tiktok:' + u), vic1), s);
  const d4 = await page.evaluate(() => ({ log: document.querySelectorAll('#cw-elim-log .cw-elim-item').length, turn: cwTurnUid, banner: document.getElementById('cw-turn-banner').classList.contains('show'), x: document.querySelectorAll('.rd-lens-x').length, spinning: cwSpinning }));
  check('سجل الإقصاء يسجّل العملية، واللافتة اختفت والدور صُفِّر (أو بدأت قرعة جديدة)', d4.log >= 1 && ((d4.turn === null && !d4.banner && d4.x === 0) || d4.spinning), d4);
  check('قرعة تلقائية جديدة بعد الإقصاء بلا تدخل', await waitTurn(15000));

  // بالاسم
  tu = (await turnId()).replace('tiktok:', '');
  const alive = await page.evaluate(() => cwActiveCountries.map((c) => c.uid.replace('tiktok:', '')));
  const vic2 = alive.find((x) => x !== tu), vic2Country = await myCountry(vic2);
  await chat(tu, vic2Country);
  check('كتابة اسم الدولة تقصيها', (await st()).active === 4 && await page.evaluate((u) => !cwActiveCountries.some((c) => c.uid === 'tiktok:' + u), vic2));
  check('قرعة تلقائية ثالثة', await waitTurn(15000));

  // ===== 5) إقصاء بضغطة الستريمر + حماية بلا دور =====
  const t5 = await turnId(); const alive5 = await page.evaluate(() => cwActiveCountries.filter((c) => c.uid !== cwTurnUid).map((c) => c.name));
  await page.evaluate((c) => cwStreamerEliminate(c), alive5[0]);
  check('ضغطة الستريمر على دولة تقصيها', (await st()).active === 3 && !(await page.evaluate((c) => cwActiveCountries.some((x) => x.name === c), alive5[0])));
  await page.evaluate((c) => cwStreamerEliminate(c), alive5[1]);
  check('ضغطة الستريمر بلا صاحب دور (بين القرعتين) لا تقصي شيئاً', (await st()).active === 3 && (await st()).turn === null);
  check('قرعة تلقائية رابعة', await waitTurn(15000));

  // ===== 6) الانضمام وسط الراوند =====
  await page.evaluate(() => cwJoinParticipant({ uniqueId: 'tiktok:newbie', nickname: 'NEWBIE', isFollower: true }));
  s = await st();
  check('الانضمام وسط الراوند يعطي دولة سرية جديدة وتزيد الشبكة (3→4)', s.active === 4 && await page.evaluate(() => !!cwAssignments.get('tiktok:newbie')) && s.grid === 4, s);

  await page.evaluate(() => ['e1', 'e2', 'e3'].forEach((n) => cwJoinParticipant({ uniqueId: 'tiktok:' + n, nickname: n.toUpperCase(), isFollower: true })));
  check('3 منضمين إضافيين وسط الراوند: كلٌّ بدولة سرية فريدة (المجموع 7 دول)', await page.evaluate(() => cwActiveCountries.length === 7 && new Set(cwActiveCountries.map((c) => c.name)).size === 7 && document.querySelectorAll('#cw-countries-grid > *').length === 7));

  // ===== 7) علامة X (طرد) تحت القصي الثنائي المُفعَّل: لا يبقى الدور عند المطرود =====
  await page.evaluate(() => { cwDoubleElimEnabled = true; cwDoubleElimArmed = true; });
  const tdx = (await turnId()).replace('tiktok:', '');
  await chat(tdx, 'قصي الثنائي');
  check('كلمة «قصي الثنائي» من صاحب الدور تفعّل القصي الثنائي', await page.evaluate(() => cwDoubleElimActivated === true));
  const beforeKick = await page.evaluate(() => ({ n: cwActiveCountries.length, uid: cwTurnUid }));
  await page.evaluate(() => { cwDoubleElimArmed = false; });
  await page.click('.rd-lens-x');
  s = await st();
  check('طرد صاحب الدور بعلامة X مع قصي ثنائي مفعَّل: يُطرد وينتقل الدور (لا يبقى عنده)', s.turn === null && s.active === beforeKick.n - 1 && await page.evaluate((u) => !cwParticipants.has(u) && cwDoubleElimActivated === false && !document.getElementById('cw-turn-banner').classList.contains('show'), beforeKick.uid), s);
  check('قرعة تلقائية بعد الطرد تختار غير المطرود', await waitFor(page, (u) => !!cwTurnUid && !cwSpinning && cwTurnUid !== u, beforeKick.uid, 15000));

  // ===== 8) الحصانة لا تمنع الطرد بعلامة X =====
  const tim = await turnId();
  const cnt8 = (await st()).active;
  await page.evaluate((u) => { immunityMap.set(u, { usesRemaining: 2, docId: 'x' }); }, tim);
  await page.click('.rd-lens-x');
  check('الحصانة لا تحمي من الطرد بعلامة X، ولا تُستهلك', (await st()).active === cnt8 - 1 && await page.evaluate((u) => !cwParticipants.has(u) && (immunityMap.get(u) || {}).usesRemaining === 2, tim));
  await page.evaluate((u) => immunityMap.delete(u), tim);

  // ===== 9) مهلة الدور: طرد =====
  await waitTurn(15000);
  const tTo = await turnId(), nTo = (await st()).active;
  await page.evaluate(() => { cwTurnSeconds = 1; cwTimeoutKick = true; cwTurnTimerUid = null; });
  check('انتهاء مهلة الدور يطرد صاحبه (طرد مفعَّل) ويقصي دولته', await waitFor(page, ([u, n]) => !cwParticipants.has(u) && cwActiveCountries.length === n - 1, [tTo, nTo], 8000));
  await page.evaluate(() => { cwTurnSeconds = 0; }); // نوقف المؤقت كي لا تتوالى الأدوار المنتهية
  check('نصّ الإقصاء بالمهلة سليم (بلا «null»)', await page.evaluate(() => !/null/.test(document.getElementById('cw-elim-log').textContent) && !/null/.test(document.getElementById('cw-spin-result').textContent)));

  // ===== 10) مهلة الدور: تمرير بلا طرد =====
  await page.evaluate(() => { cwTimeoutKick = false; cwTurnSeconds = 0; });
  check('قرعة جديدة بعد المهلة', await waitFor(page, () => !!cwTurnUid && !cwSpinning, null, 15000));
  const tPass = await turnId(), nPass = (await st()).active;
  await page.evaluate(() => { cwTurnSeconds = 1; cwTurnTimerUid = null; });
  check('مهلة بلا طرد: يمرّ الدور دون طرد ولا إقصاء', await waitFor(page, ([u, n]) => cwTurnUid === null && cwParticipants.has(u) && cwActiveCountries.length === n, [tPass, nPass], 6000));
  await page.evaluate(() => { cwTurnSeconds = 0; });

  // ===== 11) حتى الفائز =====
  while (true) {
    await waitFor(page, () => (!!cwTurnUid && !cwSpinning) || cwGameStatus === 'finished', null, 15000);
    const x = await page.evaluate(() => ({ st: cwGameStatus, n: cwActiveCountries.length }));
    if (x.st === 'finished' || x.n <= 1) break;
    await page.click('.rd-lens-x'); await sleep(300);
  }
  check('عند بقاء لاعب واحد تظهر شاشة الفائز ويتغيّر الشريط', await waitFor(page, () => cwGameStatus === 'finished' && document.getElementById('pg-countrywar-winner').classList.contains('active') && document.getElementById('cww-name').textContent.length > 0, null, 8000));
  check('الفوز سُجّل بلوحة الفائزين تحت «الدول»', await page.evaluate(() => { const db = scoreLoad(); return Object.values(db).some((b) => Object.values(b).some((e) => e && e.games && e.games['الدول'] >= 1)); }));
  check('لا علامة X بعد انتهاء الراوند', await page.evaluate(() => !document.querySelector('.rd-lens-x')));

  // ===== 12) راوند جديد بعد النهاية + رجوع المطرودين =====
  await page.evaluate(() => { show('countrywar'); });
  for (const n of ['p1', 'p2', 'p3']) await chat(n, 'ادخل');
  await startRound();
  s = await st();
  check('راوند جديد بعد الانتهاء: يبدأ بكل المشاركين الحاليين وتُمسح الإقصاءات القديمة', s.status === 'active' && s.active === s.parts && s.elim === 0 && s.active >= 3, s);
  check('قائمة المطرودين مُسحت (المطرود سابقاً يقدر يدخل الراوند الجديد)', await page.evaluate(() => cwKickedDuringRound.size === 0));

  // ===== 13) إعادة الضبط =====
  await page.evaluate(() => resetCountryWar());
  await sleep(500);
  s = await st();
  check('إعادة الضبط: حالة انتظار، بلا مشاركين ولا دول، وسجل الإقصاء فارغ', s.status === 'waiting' && s.parts === 0 && s.active === 0 && s.log === 0, s);
  check('لا أخطاء JavaScript طوال الاختبار', errors.length === 0, errors);
  const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); await browser.close(); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
