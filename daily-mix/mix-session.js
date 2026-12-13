/*
 * جلسة احسمها: تشغّل ألعاب اليوم الأربع الأصلية بالتتابع وتجمع نقاط التشكيلة.
 *  - لا تعدّل أي لعبة: التشغيل عبر دالة الإعداد الأصلية لكل لعبة (goSetupXxx).
 *  - الفوز يُلتقط من recordWin الأصلية (نغلّفها ولا نستبدلها)، ولا نضيف أي فوز دائم إضافي.
 *  - نقاط احسمها منفصلة تماماً عن نقاط الحساب: 1→100، 2→75، 3→50 حسب ترتيب الفائزين الذين تُبلّغ عنهم اللعبة نفسها.
 *  - الإقصاء من لعبة لا يُقصي من التجربة: كل مرحلة تبدأ بقائمة انضمام جديدة والنقاط تتراكم بمعرّف اللاعب.
 */
(function () {
  'use strict';
  var page = document.getElementById('pg-dailymix');
  if (!page) return;
  var POINTS = [100, 75, 50], KEY = 'ehsMixSession';
  var S = null;                                   // الحالة
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var AR = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var reduced = function () { return matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var TRANS = { luck: 'luck', guess: 'guess', '3d': 'cine', chat: 'layers', teams: 'layers' };

  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function load() { try { var v = JSON.parse(sessionStorage.getItem(KEY) || 'null'); return v && v.active ? v : null; } catch (e) { return null; } }
  function T() { return window.EhsMix.today(); }
  function meta(id) { try { return T().meta(id); } catch (e) { return { id: id, name: id, desc: '', cat: '?' }; } }

  /* ---------- النقاط ---------- */
  function player(u) {
    var id = u.uniqueId || u.id || '?';
    var p = S.players[id] || (S.players[id] = { id: id, name: u.nickname || id, avatar: u.avatar || '', pts: [0, 0, 0, 0] });
    if (u.nickname) p.name = u.nickname; if (u.avatar) p.avatar = u.avatar;
    return p;
  }
  var total = function (p) { return p.pts.reduce(function (a, b) { return a + b; }, 0); };
  function ranking() { return Object.keys(S.players).map(function (k) { return S.players[k]; }).sort(function (a, b) { return total(b) - total(a) || a.name.localeCompare(b.name, 'ar'); }); }

  function onWin(user, gameName) {
    if (!S || !S.active || S.phase !== 'play' || !user) return;
    var p = player(user), win = S.stageWins[S.stage] = S.stageWins[S.stage] || [];
    if (win.indexOf(p.id) >= 0) return;               // لا نقاط مضاعفة لنفس اللاعب في نفس المرحلة
    if (win.length >= POINTS.length) return;          // الحد الأقصى للمرحلة: 100+75+50 (موحّد لكل المراحل)
    p.pts[S.stage] = POINTS[win.length]; win.push(p.id); save(); bar();
  }
  /* نغلّف recordWin الأصلية: تعمل كما هي ثم تبلّغنا */
  function hook() {
    if (window.__mixHooked || typeof window.recordWin !== 'function') return;
    var orig = window.recordWin; window.__mixHooked = true;
    window.recordWin = function (user, gameName, count) { var r = orig.apply(this, arguments); try { onWin(user, gameName); } catch (e) { console.error('[mix]', e); } return r; };
  }

  /* ---------- شريط الجلسة (يظهر فوق صفحات الألعاب) ---------- */
  function bar() {
    var b = $('mx-bar');
    if (!S || !S.active || S.phase !== 'play') { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'mx-bar'; b.setAttribute('dir', 'rtl'); document.body.appendChild(b); b.addEventListener('click', onBar); }
    var m = meta(S.games[S.stage]), w = (S.stageWins[S.stage] || []).length;
    b.innerHTML = '<b>احسمها</b><span>المرحلة ' + AR(S.stage + 1) + ' من ٤ — ' + esc(m.name) + '</span>' + (w ? '<em>سُجّل فائز</em>' : '') +
      '<button type="button" data-a="next" class="' + (w ? 'hl' : '') + '">' + (S.stage === 3 ? 'إنهاء واحتساب النتيجة' : 'إنهاء المرحلة والانتقال') + '</button><button type="button" data-a="end">إنهاء احسمها</button>';
  }
  function onBar(e) { var a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'next') endStage(); else if (a.dataset.a === 'end') { if (confirm('إنهاء جلسة احسمها؟ ستُفقد نقاط التشكيلة الحالية.')) stop(); } }

  /* ---------- الشاشات ---------- */
  var root = function () { var r = $('mx-session'); r.hidden = false; return r; };
  function head() {
    var dots = [0, 1, 2, 3].map(function (i) { return '<i class="' + (i < S.stage || (S.phase === 'final') ? 'done' : (i === S.stage ? 'now' : '')) + '"></i>'; }).join('');
    return '<div class="mxs-bar"><div class="mxs-stages" aria-label="تقدّم المراحل">' + dots + '</div><button type="button" data-a="skipfx">تخطّي الانتقال</button><button type="button" data-a="end">إنهاء احسمها</button></div>';
  }
  function rankTable(prev) {
    var rows = ranking(), pi = {}; if (prev) prev.forEach(function (id, i) { pi[id] = i; });
    if (!rows.length) return '<p class="mxp-note">لا توجد نتائج مسجّلة بعد: تُحتسب النقاط لفائزي المراحل كما تُبلّغ بها الألعاب.</p>';
    return '<table class="mxs-rank"><thead><tr><th>#</th><th>اللاعب</th><th>م١</th><th>م٢</th><th>م٣</th><th>م٤</th><th>المجموع</th><th></th></tr></thead><tbody>' + rows.map(function (p, i) {
      var mv = pi[p.id] == null ? '' : (pi[p.id] > i ? '▲ ' + (pi[p.id] - i) : pi[p.id] < i ? '▼ ' + (i - pi[p.id]) : '');
      return '<tr data-id="' + esc(p.id) + '"><td>' + AR(i + 1) + '</td><td>' + esc(p.name) + '</td>' + p.pts.map(function (x, k) { return '<td>' + (k < S.stage + (S.phase === 'play' ? 0 : 1) || x ? AR(x) : '·') + '</td>'; }).join('') + '<td><b>' + AR(total(p)) + '</b></td><td class="mv">' + mv + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function intro() {                                   // كشف المرحلة (انتقال حسب نوع اللعبة)
    S.phase = 'intro'; save(); bar();
    var id = S.games[S.stage], m = meta(id), fin = S.stage === 3, r = root(), lead = ranking()[0];
    var cover = window.EhsHomeArt ? window.EhsHomeArt(id) : '';
    r.innerHTML = head() + '<div class="mxs-panel mxs-intro t-' + (TRANS[m.cat] || 'layers') + '">' +
      (fin ? '<div class="mxs-final"><b>المرحلة النهائية</b><span>' + (lead ? 'المتصدّر الآن: ' + esc(lead.name) + ' — ' + AR(total(lead)) + ' نقطة. أقصى ما تمنحه المرحلة ١٠٠ نقطة، والقواعد كما هي بلا مضاعفات.' : 'لا متصدّر بعد: المرحلة الأخيرة تحسم الترتيب بنفس القواعد.') + '</span></div>' : '') +
      '<p class="mxp-kicker">المرحلة ' + AR(S.stage + 1) + ' من ٤</p><div class="mxs-cover">' + cover + '<div class="mxs-fx" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div><h2>' + esc(m.name) + '</h2><p class="mxp-how">' + esc(m.desc) + '</p>' +
      (S.stage ? '<h3>الترتيب الحالي</h3>' + rankTable() : '') + '<div class="mxs-btns"><button type="button" class="primary" data-a="play">ابدأ المرحلة</button></div></div>';
    r.querySelector('.mxs-intro').classList.add('go');
  }
  function play() {
    var id = S.games[S.stage], m = meta(id);
    if (m.off || !m.runnable && typeof window[m.fn] !== 'function') { toast('هذه اللعبة غير متاحة الآن'); return; }
    S.phase = 'play'; save(); $('mx-session').hidden = true; bar();
    var fn = m.fn || ''; if (typeof window[fn] === 'function') window[fn](); else console.warn('[mix] دالة التشغيل غير موجودة:', fn);
  }
  function toast(msg) { try { window.toast(msg); } catch (e) {} }
  function endStage() {
    if (!S || S.phase !== 'play') return;
    var prev = ranking().map(function (p) { return p.id; });
    S.phase = 'results'; S.prevOrder = prev; S.stageDone = S.stage; save(); bar();
    window.show('dailymix'); results();
  }
  function results() {
    var r = root(), w = S.stageWins[S.stage] || [], win = w[0] && S.players[w[0]], last = S.stage === 3;
    r.innerHTML = head() + '<div class="mxs-panel mxs-results">' + '<p class="mxp-kicker">نتيجة المرحلة ' + AR(S.stage + 1) + ' — ' + esc(meta(S.games[S.stage]).name) + '</p>' +
      (win ? '<div class="mxs-winner"><span class="mxs-av">' + (win.avatar ? '<img src="' + esc(win.avatar) + '" alt="" referrerpolicy="no-referrer">' : esc(String(win.name).charAt(0))) + '</span><div><small>فائز المرحلة</small><h2>' + esc(win.name) + '</h2></div></div>' : '<h2>لا فائز مسجّل في هذه المرحلة</h2><p class="mxp-note">لم تُبلّغ اللعبة عن فائز، فلا نقاط لهذه المرحلة.</p>') +
      '<h3>الترتيب</h3>' + rankTable(S.prevOrder) +
      '<div class="mxs-btns"><button type="button" class="primary" data-a="advance">' + (last ? 'إعلان بطل احسمها' : 'المرحلة التالية') + '</button></div></div>';
  }
  function advance() { if (S.stage >= 3) return final(); S.stage++; S.phase = 'intro'; intro(); }
  function final() {
    S.phase = 'final'; save(); bar();
    var rk = ranking(), p = [rk[0], rk[1], rk[2]], r = root();
    var pod = function (pl, n) { return pl ? '<div class="mxs-pod p' + n + '"><span class="mxs-av">' + (pl.avatar ? '<img src="' + esc(pl.avatar) + '" alt="" referrerpolicy="no-referrer">' : esc(String(pl.name).charAt(0))) + '</span><b>' + esc(pl.name) + '</b><small>' + AR(total(pl)) + ' نقطة</small><div class="blk">' + n + '</div></div>' : '<div class="mxs-pod p' + n + '"><div class="blk">—</div></div>'; };
    r.innerHTML = head() + '<div class="mxs-panel mxs-champ"><p class="mxp-kicker">بطل احسمها</p><h2>' + (rk[0] ? esc(rk[0].name) : 'لا بطل: لم تُسجَّل نتائج') + '</h2><div class="mxs-podium">' + pod(p[1], 2) + pod(p[0], 1) + pod(p[2], 3) + '</div>' +
      '<h3>النتائج النهائية</h3>' + rankTable() + '<p class="mxp-note">المشاركون المسجّلون بالنقاط: ' + AR(rk.length) + ' — المراحل المكتملة: ٤ من ٤</p>' +
      '<h3>فائز كل لعبة</h3><ul class="mxs-wins">' + S.games.map(function (g, i) { var w = S.stageWins[i] && S.players[S.stageWins[i][0]]; return '<li><b>' + esc(meta(g).name) + '</b> — ' + (w ? esc(w.name) : 'بلا فائز مسجّل') + '</li>'; }).join('') + '</ul>' +
      '<div class="mxs-btns"><button type="button" class="primary" data-a="again">أعد لعب التشكيلة</button><button type="button" data-a="lib">العودة إلى مكتبة الألعاب</button></div></div>';
  }

  r_actions();
  function r_actions() {
    $('mx-session').addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'); if (!a || !S) return;
      var k = a.dataset.a;
      if (k === 'play') play(); else if (k === 'advance') advance(); else if (k === 'end') { if (confirm('إنهاء جلسة احسمها؟')) stop(); }
      else if (k === 'again') { var t = S.games.slice(); stop(true); start({ games: t, date: S.date, day: S.day }); }
      else if (k === 'lib') { stop(); window.show('home'); }
      else if (k === 'skipfx') { var el = $('mx-session').querySelector('.mxs-intro'); if (el) el.classList.add('skip'); }
    });
  }

  function start(t) {
    hook();
    var games = t.games.slice();
    S = { active: true, v: 1, day: t.day, date: t.date, games: games, stage: 0, phase: 'intro', players: {}, stageWins: [[], [], [], []], startedAt: Date.now() };
    save(); intro(); try { window.show('dailymix'); } catch (e) {}
  }
  function stop(keepNav) {
    S = null; try { sessionStorage.removeItem(KEY); } catch (e) {} bar(); var r = $('mx-session'); r.hidden = true; r.innerHTML = '';
    if (!keepNav) { try { if (window.mixPageRender) window.mixPageRender(); } catch (e) {} }
  }
  /* استعادة الجلسة بعد تحديث الصفحة: النقاط والمرحلة تُستعاد، وقائمة انضمام المرحلة الجارية تبدأ من جديد */
  function restore() {
    var v = load(); if (!v) return; S = v; hook();
    if (S.phase === 'play') { S.phase = 'intro'; save(); }
  }
  window.addEventListener('beforeunload', function () { if (S && S.active) save(); });
  /* عند دخول صفحة احسمها أثناء جلسة: نعرض شاشة المرحلة الحالية (مثلاً بعد الرجوع من لعبة) */
  new MutationObserver(function () {
    if (!S || !S.active) return;
    if (page.classList.contains('active')) { if (S.phase === 'intro') intro(); else if (S.phase === 'results') results(); else if (S.phase === 'final') final(); else if (S.phase === 'play') { /* رجوع أثناء اللعب: نبقى على الشريط */ } }
    else if (S.phase !== 'play') { /* غادر الصفحة وهي بين مرحلتين */ }
  }).observe(page, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('load', function () { setTimeout(restore, 800); });

  window.EhsMixSession = { start: start, stop: stop, state: function () { return S && { active: S.active, stage: S.stage, phase: S.phase, players: S.players, stageWins: S.stageWins, games: S.games }; }, _onWin: onWin, _endStage: endStage, POINTS: POINTS };
})();
