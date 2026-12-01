'use strict';
// حرب الدول: زر «طرد» بلافتة «الدور على» — يطرد صاحب الدور من الراوند وتبدأ قرعة جديدة لاختيار غيره.
//   tests/bridge/servers.sh start && node tests/bridge/cw-kick-turn.test.js
const H = require('./harness');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : '')); };
async function waitFor(page, fn, arg, timeout = 20000) { const t0 = Date.now(); while (Date.now() - t0 < timeout) { try { if (await page.evaluate(fn, arg)) return true; } catch (e) {} await sleep(100); } return false; }

(async () => {
  await H.serveSite(); const browser = await H.launchBrowser();
  const page = await H.newPage(browser, { query: '?debug=0', context: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addStyleTag({ content: '#auth-loader,#wlc-root{display:none!important}' }); await sleep(2000);
  await page.evaluate(() => { try { launchCountryWar(); } catch (e) {} show('countrywar'); });
  await sleep(500);
  // نُسرّع القرعة للاختبار ثم نضيف 4 مشاركين ونبدأ الراوند
  await page.evaluate(() => {
    CW_SPIN_MIN_MS = 600; CW_SPIN_RANDOM_MS = 100;
    ['ali', 'sara', 'omar', 'nora'].forEach((n) => cwJoinParticipant({ uniqueId: 'tiktok:' + n, nickname: n.toUpperCase(), avatar: '' }));
  });
  check('4 مشاركين انضموا', await page.evaluate(() => cwParticipants.size === 4));
  await page.evaluate(() => { CW_SPIN_MIN_MS = 600; CW_SPIN_RANDOM_MS = 100; startCountryWarRound(); });
  await page.evaluate(() => { CW_SPIN_MIN_MS = 600; CW_SPIN_RANDOM_MS = 100; });
  check('الراوند بدأ بـ4 دول', await waitFor(page, () => cwGameStatus === 'active' && cwActiveCountries.length === 4));
  await page.evaluate(() => spinCountryWarWheel());
  check('القرعة اختارت صاحب دور وظهرت اللافتة', await waitFor(page, () => !!cwTurnUid && document.getElementById('cw-turn-banner').classList.contains('show')));

  await sleep(600); // تنتهي حركة ظهور العلامة قبل قياسها
  // علامة ✕ فقط (بلا نص) فوق جنب أفتار صاحب الدور على اليمين، داخل منشور القرعة؛ ولا زر قديم باللافتة
  const ui = await page.evaluate(() => {
    const b = document.getElementById('cw-turn-kick'), lens = document.querySelector('#cw-stage .rd-lens'), row = document.getElementById('cw-lens-track').children[1];
    const chip = row.querySelector('.rd-lens-chip'), nm = row.querySelector('.rd-lens-name');
    const r = b.getBoundingClientRect(), c = chip.getBoundingClientRect(), n = nm.getBoundingClientRect(), l = lens.getBoundingClientRect();
    const cs = getComputedStyle(b);
    return { text: b.textContent.trim(), hasX: !!b.querySelector('svg path'), size: Math.round(r.width), inLens: r.left >= l.left && r.right <= l.right && r.top >= l.top && r.bottom <= l.bottom,
      besideRight: r.left >= c.right - 1 && Math.abs((r.top + r.height / 2) - (c.top + c.height / 2)) < c.height * 0.3, noOverlap: r.left >= c.right - 1,
      red: (m => !!m && +m[0] >= 200 && +m[1] <= 90 && +m[2] <= 110)(cs.color.match(/\d+/g)), plain: cs.backgroundColor === 'rgba(0, 0, 0, 0)' && cs.backgroundImage === 'none' && cs.borderTopWidth === '0px', oldBtn: !!document.querySelector('#cw-turn-banner button'), one: document.querySelectorAll('.rd-lens-x').length };
  });
  check('X فقط بلا نص ولا خلفية، باللون الأحمر وبحجم كبير، بجانب الأفتار على اليمين (بلا تداخل) وضمن المنشور، ولا زر بلافتة الدور', ui.text === '' && ui.hasX && ui.size >= 40 && ui.red && ui.inLens && ui.besideRight && ui.noOverlap && ui.plain && !ui.oldBtn && ui.one === 1, ui);
  await page.screenshot({ path: '/tmp/cw-kick-banner.png' }).catch(() => {});

  // ضغط الزر: يُطرد صاحب الدور ويُقصى بلا حصانة، وتبدأ قرعة جديدة لغيره
  const before = await page.evaluate(() => ({ uid: cwTurnUid, n: cwActiveCountries.length, parts: cwParticipants.size, country: cwAssignments.get(cwTurnUid) }));
  await page.click('#cw-turn-kick');
  const after = await page.evaluate((b) => ({ has: cwParticipants.has(b.uid), n: cwActiveCountries.length, parts: cwParticipants.size, kicked: cwKickedDuringRound.has(b.uid), elim: cwEliminatedNames.has(b.country), turn: cwTurnUid, banner: document.getElementById('cw-turn-banner').classList.contains('show'), res: document.getElementById('cw-spin-result').textContent, log: document.querySelectorAll('#cw-elim-log .cw-elim-item').length }), before);
  check('المطرود خرج من المشاركين ودولته أُقصيت (4→3)', !after.has && after.parts === 3 && after.n === 3 && after.elim, after);
  check('مُنع من الرجوع لنفس الراوند', after.kicked);
  check('اللافتة اختفت والدور صُفِّر بانتظار القرعة وعلامة ✕ اختفت', after.turn === null && !after.banner && (await page.evaluate(() => document.querySelectorAll('.rd-lens-x').length)) === 0, after);
  check('رسالة النتيجة تقول «تم طرد» وسُجّل الطرد بسجل الإقصاء', /تم طرد/.test(after.res) && after.log === 1, after);
  const rej = await page.evaluate((b) => { cwJoinParticipant({ uniqueId: b.uid, nickname: 'X', avatar: '' }); return cwParticipants.has(b.uid); }, before);
  check('محاولة إعادة انضمام المطرود بنفس الراوند مرفوضة', !rej);

  // قرعة جديدة تلقائية تختار لاعباً آخر غير المطرود
  check('قرعة جديدة تلقائية تختار لاعباً آخر وتظهر اللافتة', await waitFor(page, (b) => !!cwTurnUid && cwTurnUid !== b.uid && document.getElementById('cw-turn-banner').classList.contains('show'), before, 15000));
  const second = await page.evaluate(() => ({ uid: cwTurnUid, name: document.getElementById('cw-turn-name').textContent }));
  check('اسم صاحب الدور الجديد ظاهر باللافتة', second.name && second.name !== '—', second);

  // ضغط ثانٍ بسرعة مرتين: يُطرد لاعب واحد فقط (حماية من النقر المزدوج)
  const n2 = await page.evaluate(() => cwParticipants.size);
  await page.evaluate(() => { const b = document.getElementById('cw-turn-kick'); b.click(); b.click(); });
  check('نقر مزدوج سريع: يُطرد لاعب واحد فقط', await page.evaluate((n) => cwParticipants.size === n - 1, n2));

  // آخر طردين: عند بقاء لاعب واحد يُعلَن فائزاً (لا تعليق)
  check('قرعة ثالثة تختار لاعباً', await waitFor(page, () => !!cwTurnUid && document.getElementById('cw-turn-banner').classList.contains('show'), null, 15000));
  await page.click('#cw-turn-kick');
  check('بعد بقاء لاعب واحد تظهر شاشة الفائز بدل تعليق اللعبة', await waitFor(page, () => cwGameStatus === 'finished' && document.getElementById('pg-countrywar-winner').classList.contains('active') && document.getElementById('cww-name').textContent.length > 0, null, 8000));
  check('لا أخطاء JavaScript', errors.length === 0, errors);
  const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); await browser.close(); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
