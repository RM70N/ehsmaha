'use strict';
// خمن الدولة (flagguess) مدمجة بالموقع: فتح بالرابط والكرت، صفحة إعداد وانتظار بالتصميم القياسي، ربط البث (محاكى)،
// انضمام بالكلمة المفتاحية، لاعب متأخر، طرد، ريست، رئيسية، راوندات كاملة وفوز يُسجَّل. كل شيء محلي ومعزول (Firebase وهمي، لا شبكة).
//   node tests/routes/flag-guess.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8821;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT;
  const act = (p) => p.evaluate(() => (document.querySelector('.page.active') || {}).id || null);
  const wait = async (p, fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await sleep(120); } return false; };
  const bad = []; 
  const open = async (url) => { const p = await E.newPage(b, ROOT, PORT, {}); p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) console.log('   [خطأ صفحة] ' + (e.stack || e.message).split('\n').slice(0, 4).join(' | ').slice(0, 300)); }); p.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) bad.push(r.status() + ' ' + r.url().replace(base, '')); }); await p.goto(base + url, { waitUntil: 'domcontentloaded' }); return p; };
  const chat = (p, uid, nick, text, extra) => p.evaluate(([uid, nick, text, extra]) => { homeDispatchToGameListeners({ messages: [Object.assign({ type: 'chat', comment: text, user: { uniqueId: uid, nickname: nick, isFollower: true } }, extra || {})] }); }, [uid, nick, text, extra]);
  const st = (p) => p.evaluate(() => { const s = FlagGuess.state(); return { phase: s.phase, round: s.round, n: s.players.size, cur: s.current && s.current.id, curAr: s.current && s.current.nameAr, curEn: s.current && s.current.nameEn, rounds: s.rounds.length, win: s.rounds.map((r) => r.uid) }; });

  // 1) الرابط المباشر يفتح صفحة الإعداد القياسية
  let p = await open('/flag-guess/');
  check('/flag-guess يفتح صفحة إعداد اللعبة', await wait(p, () => (document.querySelector('.page.active') || {}).id === 'pg-setup-flagguess'), await act(p));
  const setup = await p.evaluate(() => { const s = document.getElementById('pg-setup-flagguess'); return { box: !!s.querySelector('.setup-box'), skin: s.getAttribute('data-gs-setup') === '1', pv: !!s.querySelector('.gs-preview'), btn: !!s.querySelector('.btn-primary'), fields: s.querySelectorAll('.field').length, title: (s.querySelector('.setup-title') || {}).textContent, bg: getComputedStyle(s).backgroundImage.indexOf('gradient') >= 0 }; });
  check('صفحة الإعداد بنفس تصميم الألعاب (setup-box + معاينة حيّة + حقول + زر أساسي + خلفية الثيم)', setup.box && setup.skin && setup.pv && setup.btn && setup.fields >= 2 && setup.bg, setup);
  check('بيانات الأعلام تُحمَّل (≥150 علم، بلا المحظور)', await wait(p, () => window.FlagGuess && FlagGuess.bank().length >= 150 && !FlagGuess.bank().some((c) => c.id === 'il' || c.id === 'ir')), await p.evaluate(() => FlagGuess.bank().length));

  // 2) بدون بث: خطأ واضح + نافذة الربط السريع تُفتح
  await p.evaluate(() => { document.getElementById('fg-kw').value = 'علم'; launchFlagGuess(); }); await sleep(500);
  const nc = await p.evaluate(() => ({ err: document.getElementById('fg-status').textContent, qc: document.getElementById('qc-overlay').classList.contains('visible'), page: (document.querySelector('.page.active') || {}).id }));
  check('بلا بث مربوط: رسالة «اربط بثك» وتفتح نافذة الربط ولا تبدأ اللعبة', /اربط بثك/.test(nc.err) && nc.qc && nc.page === 'pg-setup-flagguess', nc);
  await p.evaluate(() => homeCloseQuickConnect());

  // 3) ربط البث (محاكى بنفس بنية الحالة المركزية) ثم الإطلاق
  await p.evaluate(() => { homeConnections.tiktok = { ws: {}, username: 'streamer_x' }; homeConnGet('tiktok'); homeConnState.tiktok.state = 'connected'; localStorage.setItem(STREAMER_USER_STORAGE_KEY, 'streamer_x'); localStorage.setItem(HOME_CONNECTED_PLATFORM_KEY, 'tiktok'); });
  await sleep(1200);
  check('صفحة الإعداد بلا حقل/زر لحالة الربط (الربط تلقائي من الرئيسية كبقية الألعاب)', await p.evaluate(() => !document.getElementById('fg-setup-conn') && !document.querySelector('#pg-setup-flagguess .fg-connect-btn')));
  await p.evaluate(() => { document.getElementById('fg-kw').value = 'علم'; document.getElementById('fg-dur').value = '10'; launchFlagGuess(); });
  check('الإطلاق يفتح شاشة الانتظار', await wait(p, () => (document.querySelector('.page.active') || {}).id === 'pg-flagguess'));
  await sleep(600);
  const lob = await p.evaluate(() => { const g = document.getElementById('pg-flagguess'); const hdr = g.querySelector('.ehsmaha-stream-header'); return { skin: g.getAttribute('data-gs-game') === '1', side: !!g.querySelector('.gs-side .participants-overlay'), stage: !!g.querySelector('.gs-stage'), strip: document.getElementById('fg-status-strip').className, kw: document.getElementById('fg-kw-show').textContent, listener: !!homeGameListeners.flagguess, hdr: !!hdr, hdrBtns: hdr ? [...hdr.querySelectorAll('button')].map((x) => x.textContent.trim()).filter(Boolean) : [], startDisabled: document.getElementById('fg-btn-round').disabled, user: document.getElementById('fg-live-user').textContent, dot: document.getElementById('fg-dot').className }; });
  check('شاشة الانتظار بالتصميم القياسي (gs-side/gs-stage) + الكلمة + المستمع + اتصال أخضر', lob.skin && lob.side && lob.stage && /waiting/.test(lob.strip) && lob.kw === 'علم' && lob.listener && /on/.test(lob.dot) && /@streamer_x/.test(lob.user), lob);
  check('الهيدر الموحّد مُركَّب بأزرار (الرئيسية/طرد/متأخر/ريست)', lob.hdr && lob.hdrBtns.length >= 3, lob.hdrBtns);
  check('زر «ابدأ اللعبة» معطّل قبل أول لاعب', lob.startDisabled);

  // 4) الانضمام بالكلمة المفتاحية
  await chat(p, 'u1', 'Ali', 'علم'); await chat(p, 'u2', 'Sara', 'علم'); await chat(p, 'u3', 'Omar', 'مرحبا'); await chat(p, 'u1', 'Ali', 'علم'); await chat(p, 'u3', 'Omar', 'علم ');
  await sleep(300);
  const jn = await p.evaluate(() => ({ n: FlagGuess.players().size, chips: document.querySelectorAll('#fg-p-usernames .p-username-tag').length, count: document.getElementById('fg-p-count').textContent, startDisabled: document.getElementById('fg-btn-round').disabled }));
  check('الانضمام: 3 لاعبين بالكلمة (تكرار/خطأ لا يُحسب) + البطاقات والعدّاد', jn.n === 3 && jn.chips === 3 && jn.count === '3' && !jn.startDisabled, jn);

  // 5) الطرد من الهيدر
  await chat(p, 'u9', 'Spam', 'علم');
  await p.evaluate(() => { document.querySelector('#pg-flagguess .ehsmaha-stream-header [data-act="kick"], #pg-flagguess .btn-kick').click(); }); await sleep(300);
  const km = await p.evaluate(() => ({ open: document.getElementById('kick-modal-overlay').classList.contains('visible'), rows: document.querySelectorAll('#kick-modal-list .kick-modal-row-btn').length }));
  check('زر الطرد (من الهيدر) يفتح نافذة الطرد بقائمة اللاعبين', km.open && km.rows === 4, km);
  await p.evaluate(() => kickModalConfirm('u9')); await sleep(300);
  await chat(p, 'u9', 'Spam', 'علم'); await sleep(200);
  check('الطرد: اللاعب يُزال ولا يعود بنفس الجلسة', await p.evaluate(() => !FlagGuess.players().has('u9') && FlagGuess.kicked().has('u9') && FlagGuess.players().size === 3));

  // 6) ريست من الهيدر (تأكيد) ثم إعادة الانضمام
  await p.evaluate(() => { window.confirm = () => true; document.querySelector('#pg-flagguess .btn-reset').click(); }); await sleep(300);
  check('الريست: يمسح اللاعبين والمطرودين ويبقى بغرفة الانتظار', await p.evaluate(() => FlagGuess.players().size === 0 && FlagGuess.kicked().size === 0 && FlagGuess.phase() === 'lobby' && !!homeGameListeners.flagguess));
  await chat(p, 'u1', 'Ali', 'علم'); await chat(p, 'u2', 'Sara', 'علم'); await chat(p, 'u3', 'Omar', 'علم'); await sleep(200);

  // 7) بدء اللعبة + راوند كامل
  await p.evaluate(() => { window.__wins = []; const o = window.recordWin; window.recordWin = function (u, g, c) { window.__wins.push([u.uniqueId, g, c]); return o.apply(this, arguments); }; });
  await p.evaluate(() => document.querySelector('#pg-flagguess .btn-start-round').click());
  check('بدء اللعبة: يظهر العلم ويبدأ الراوند', await wait(p, () => FlagGuess.phase() === 'live' && !!document.getElementById('fg-flag').getAttribute('src')), await st(p));
  const lv = await p.evaluate(() => ({ live: document.getElementById('pg-flagguess').classList.contains('gs-live'), round: getComputedStyle(document.getElementById('fg-round')).display, strip: document.getElementById('fg-status-strip').className, ask: !document.getElementById('fg-ask').hidden, box: getComputedStyle(document.getElementById('fg-participants-box')).display }));
  check('أثناء الراوند: المسرح بملء الشاشة (gs-live) والشريط active وإخفاء قائمة الانضمام', lv.live && lv.round !== 'none' && /active/.test(lv.strip) && lv.ask && lv.box === 'none', lv);
  let s0 = await st(p);
  await chat(p, 'u9', 'Spam', s0.curAr); await chat(p, 'u2', 'Sara', 'شي غلط'); await sleep(200);
  check('إجابة من مطرود/غير منضم أو خاطئة لا تحسم الراوند', (await st(p)).rounds === 0);
  await chat(p, 'u1', 'Ali', s0.curAr); await sleep(300);
  const r1 = await p.evaluate(() => ({ verdict: document.getElementById('fg-verdict').textContent, winner: document.getElementById('fg-winner').textContent, country: document.getElementById('fg-country').textContent, frameWin: document.getElementById('fg-frame').classList.contains('win'), rank: [...document.querySelectorAll('#fg-rank li .fg-name')].map((x) => x.textContent), score: document.querySelector('#fg-rank li .fg-score').textContent }));
  check('الإجابة الصحيحة تحسم الراوند: فائز Ali + اسم الدولة + ترتيب محدّث', /صحيحة/.test(r1.verdict) && /Ali/.test(r1.winner) && r1.country === s0.curAr && r1.frameWin && r1.rank[0] === 'Ali' && r1.score === '1', r1);
  await chat(p, 'u2', 'Sara', s0.curAr); await sleep(200);
  check('إجابة ثانية بعد الحسم لا تُحتسب (قفل الراوند)', (await st(p)).rounds === 1);

  // 8) لاعب متأخر: معطّل → لا يدخل، مفعّل → يدخل ويستطيع الإجابة
  await wait(p, () => FlagGuess.phase() === 'live' && FlagGuess.state().round === 2, 9000);
  await chat(p, 'u7', 'Late', 'علم'); await sleep(250);
  check('المتأخر بدون تفعيل: لا يدخل أثناء الراوند', await p.evaluate(() => !FlagGuess.players().has('u7')));
  await p.evaluate(() => __lateJoin.setMode('fg', true, true)); await chat(p, 'u7', 'Late', 'علم'); await sleep(400);
  check('«لاعب متأخر» مفعّل: يدخل أثناء الراوند', await p.evaluate(() => FlagGuess.players().has('u7')), await p.evaluate(() => __lateJoin.state('fg')));
  const s2 = await st(p); await chat(p, 'u7', 'Late', s2.curEn); await sleep(300);
  check('المتأخر يجيب بالاسم الإنجليزي (مرادف) ويفوز بالراوند', (await st(p)).win.includes('u7'), await st(p));

  // 9) باقي الراوندات حتى النهاية
  for (let i = 3; i <= 5; i++) {
    await wait(p, (n) => FlagGuess.phase() === 'live' && FlagGuess.state().round === n, 9000).catch(() => {});
    await p.waitForFunction((n) => FlagGuess.state().round === n && FlagGuess.phase() === 'live', i, { timeout: 9000 }).catch(() => {});
    const c = await st(p); await chat(p, i % 2 ? 'u1' : 'u3', i % 2 ? 'Ali' : 'Omar', c.curAr); await sleep(250);
  }
  check('5 راوندات: النهاية تظهر مع العدّ التنازلي ثم النتيجة', await wait(p, () => FlagGuess.phase() === 'final' && !document.querySelector('#pg-flagguess .fg-finalbody').hidden, 15000), await st(p));
  const fin = await p.evaluate(() => ({ title: document.getElementById('fg-ftitle').textContent, champ: document.getElementById('fg-champ').textContent, pod: document.querySelectorAll('#fg-podium li').length, hist: document.querySelectorAll('#fg-history li').length, wins: window.__wins, strip: document.getElementById('fg-status-strip').className }));
  check('النتيجة: بطل + منصة + سجل 5 راوندات + الشريط finished', /حسمها/.test(fin.title) && fin.champ.length > 3 && fin.pod >= 1 && fin.hist === 5 && /finished/.test(fin.strip), fin);
  check('الفوز يُسجَّل مرة واحدة فقط بلوحة الفائزين (recordWin)', fin.wins.length === 1 && fin.wins[0][1] === 'خمن الدولة' && fin.wins[0][2] === 1, fin.wins);
  const lb = await p.evaluate(() => { const db = scoreLoad(); const b = db['streamer_x'] || {}; return Object.values(b).reduce((s, e) => s + (e.wins || 0), 0); });
  check('لوحة الفائزين المحلية للستريمر تحوي نقطة الفوز', lb === 1, lb);

  // 10) قيم جديد ثم الرئيسية
  await p.evaluate(() => document.querySelector('#fg-final .fg-actions .fg-btn').click()); await sleep(300);
  check('«قيم جديد»: يرجع لغرفة الانتظار بنفس اللاعبين', await p.evaluate(() => FlagGuess.phase() === 'lobby' && FlagGuess.players().size === 4 && document.getElementById('fg-btn-round').style.display !== 'none'));
  await p.evaluate(() => document.querySelector('#pg-flagguess .btn-home').click()); await sleep(600);
  const hm = await p.evaluate(() => ({ page: (document.querySelector('.page.active') || {}).id, ph: FlagGuess.phase(), n: FlagGuess.players().size, lis: Object.keys(homeGameListeners) }));
  check('الرئيسية: تنهي اللعبة وتنظّف المستمع واللاعبين', hm.page === 'pg-home' && hm.ph === 'idle' && hm.n === 0 && !hm.lis.includes('flagguess'), hm);
  check('لا أخطاء JS ولا 4xx داخلية (عدا webgl بالمتصفح الاختباري)', p._errors.filter((e) => !/webgl/i.test(e)).length === 0 && bad.length === 0, { e: p._errors.slice(0, 3), bad });
  check('لا طلبات خارجية غير محجوبة/كتابة غير متوقعة', p._blocked.length < 40, p._blocked.length);
  await p.context().close();

  // 11) الكرت بالرئيسية يفتح نفس الإعداد + مهلة الراوند + انقطاع البث يوقف المؤقت
  p = await open('/'); await sleep(3500);
  const card = await p.evaluate(() => { const c = document.querySelector('#pg-home .gcard[data-tag="fg"]'); return { has: !!c, name: c && c.querySelector('.gcard-name').textContent }; });
  await p.evaluate(() => { try { goSetupFlagGuess(); } catch (e) {} }); await sleep(600);
  check('كرت «خمن الدولة» موجود بالرئيسية ويفتح نفس صفحة الإعداد', card.has && card.name === 'خمن الدولة' && (await act(p)) === 'pg-setup-flagguess', card);
  await p.evaluate(() => { homeConnections.tiktok = { ws: {}, username: 'streamer_x' }; homeConnGet('tiktok'); homeConnState.tiktok.state = 'connected'; document.getElementById('fg-kw').value = 'علم'; document.getElementById('fg-dur').value = '10'; });
  await wait(p, () => FlagGuess.bank().length > 100); await p.evaluate(() => launchFlagGuess()); await wait(p, () => (document.querySelector('.page.active') || {}).id === 'pg-flagguess');
  await chat(p, 'u1', 'Ali', 'علم'); await p.evaluate(() => document.querySelector('#pg-flagguess .btn-start-round').click());
  await wait(p, () => FlagGuess.phase() === 'live', 6000); await sleep(1200);
  const t1 = await p.evaluate(() => document.getElementById('fg-secs').textContent);
  await p.evaluate(() => { homeConnState.tiktok.state = 'reconnecting'; }); await sleep(2500);
  const t2 = await p.evaluate(() => ({ secs: document.getElementById('fg-secs').textContent, pause: !document.getElementById('fg-pause').hidden }));
  check('انقطاع البث: المؤقت يتوقف وتظهر رسالة الإيقاف', t2.pause && t2.secs === await p.evaluate(() => document.getElementById('fg-secs').textContent), { t1, t2 });
  await p.evaluate(() => { homeConnState.tiktok.state = 'connected'; });
  check('انتهاء وقت الراوند بلا إجابة: يمرّ للراوند التالي بدون فائز', await wait(p, () => FlagGuess.state().rounds.length >= 1 && FlagGuess.state().rounds[0].uid === null, 14000), await st(p));
  await p.evaluate(() => show('leaderboard')); await sleep(400);
  check('مغادرة الصفحة (تنقّل خارجها) تنهي القيم وتنظّف', await p.evaluate(() => FlagGuess.phase() === 'idle' && !homeGameListeners.flagguess));
  await p.context().close();

  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
