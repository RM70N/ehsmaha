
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
    var p = S.players[id] || (S.players[id] = { id: id, name: u.nickname || id, avatar: u.avatar || '', pts: S.games.map(function () { return 0; }) });
    if (u.nickname) p.name = u.nickname; if (u.avatar) p.avatar = u.avatar;
    return p;
  }
  var total = function (p) { return p.pts.reduce(function (a, b) { return a + b; }, 0); };
  function ranking() { return Object.keys(S.players).map(function (k) { return S.players[k]; }).sort(function (a, b) { return total(b) - total(a) || a.name.localeCompare(b.name, 'ar'); }); }

  function onWin(user, gameName) {
    if (!S || !S.active || S.phase !== 'play' || !user) return;
    var p = player(user), win = S.stageWins[S.stage] = S.stageWins[S.stage] || [];
    if (win.indexOf(p.id) >= 0) return;               // لا نقاط مضاعفة لنفس اللاعب في نفس المرحلة
    // ألعاب الفرق: كل أعضاء الفريق الفائز يأخذون نقاط المركز الأول نفسها (عدالة بين المشاركين)، والحد الأقصى للاعب في المرحلة 100
    if (meta(S.games[S.stage]).team) { p.pts[S.stage] = POINTS[0]; win.push(p.id); save(); bar(); return; }
    if (win.length >= POINTS.length) return;          // الحد الأقصى للمرحلة: 100+75+50 (موحّد لكل المراحل)
    p.pts[S.stage] = POINTS[win.length]; win.push(p.id); save(); bar(); A.sfx('points');
  }
  /* نغلّف recordWin الأصلية: تعمل كما هي ثم تبلّغنا */
  function hook() {
    if (window.__mixHooked || typeof window.recordWin !== 'function') return;
    var orig = window.recordWin; window.__mixHooked = true;
    window.recordWin = function (user, gameName, count) { var r = orig.apply(this, arguments); try { onWin(user, gameName); } catch (e) { console.error('[mix]', e); } return r; };
  }

  /* ---------- شريط الجلسة (يظهر فوق صفحات الألعاب) ---------- */
  var A = window.MixArena;
  function bar() {
    var b = $('mx-bar');
    if (!S || !S.active || S.phase !== 'play') { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'mx-bar'; b.setAttribute('dir', 'rtl'); document.body.appendChild(b); b.addEventListener('click', onBar); }
    var m = meta(S.games[S.stage]), w = (S.stageWins[S.stage] || []).length;
    var N = S.games.length, seg = S.games.map(function (_, i) { return '<i class="' + (i < S.stage ? 'done' : i === S.stage ? 'now' : '') + '"></i>'; }).join('');
    b.innerHTML = '<span class="seg" aria-label="المرحلة ' + (S.stage + 1) + ' من ' + N + '">' + seg + '</span><b>' + esc(m.name) + (w ? ' — سُجّل فائز' : '') + '</b><button type="button" data-a="next" class="' + (w ? 'hl' : '') + '">' + (S.stage === N - 1 ? 'احتساب النتيجة' : 'إنهاء المرحلة') + '</button>' + (S.kind === 'playlist' && S.stage < N - 1 ? '<button type="button" data-a="skip">تخطّي اللعبة</button>' : '') + '<button type="button" data-a="end">' + (S.kind === 'playlist' ? 'إلغاء القائمة' : 'إنهاء احسمها') + '</button>';
  }
  function onBar(e) { var a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'next') endStage(); else if (a.dataset.a === 'skip') { if (confirm('تخطّي هذه اللعبة؟ لن تُحتسب لها نقاط في القائمة.')) skipStage(); } else if (a.dataset.a === 'end') { if (confirm(S.kind === 'playlist' ? 'إلغاء قائمة التشغيل؟ ستُفقد نقاط القائمة الحالية (فوز كل لعبة في حسابات اللاعبين لا يتأثر).' : 'إنهاء جلسة احسمها؟ ستُفقد نقاط التشكيلة الحالية.')) stop(); } }

  /* ---------- الشاشات ---------- */
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  var root = function () { var r = $('mx-session'); r.hidden = false; return r; };
  function world(i) { var id = S.games[i]; return A.world(id, meta(id).cat); }
  function track() {
    return '<ol class="mxt" aria-label="تقدّم المراحل">' + S.games.map(function (g, i) {
      var done = S.phase === 'final' || i < S.stage || (i === S.stage && S.phase === 'results'), w = world(i);
      return '<li class="' + (done ? 'done' : i === S.stage && S.phase !== 'lobby' ? 'now' : '') + (i === S.games.length - 1 ? ' last' : '') + '" style="--h:' + w.h + '"><span class="d"><svg viewBox="0 0 24 24">' + w.ic + '</svg><u>' + (done ? '✓' : AR(i + 1)) + '</u></span><b>' + esc(meta(g).name) + '</b></li>';
    }).join('') + '</ol>';
  }
  function hud(extra) {
    return '<header class="hud"><span class="brand"><img src="' + window.MIX_LOGO + '" alt="" width="40" height="40"><span>احسمها<small>CHAMPIONS ARENA</small></span></span>' + (extra || '') + '<span class="sp"></span><button type="button" data-a="mute">' + (A.isMuted() ? 'الصوت مطفأ' : 'الصوت يعمل') + '</button><button type="button" data-a="end">إنهاء احسمها</button></header>';
  }
  function screen(cls, html) { clearTimers(); var r = root(); r.innerHTML = '<div class="scr ' + cls + '">' + html + '</div>'; r.scrollTop = 0; return r; }
  function avatar(p, extra) { var n = String(p.name || p.nickname || '?'); return '<span class="av"' + (extra || '') + '>' + esc(n.charAt(0)) + (p.avatar ? '<img src="' + esc(p.avatar) + '" alt="" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()">' : '') + '</span>'; }
  /* المراكز المتساوية بالنقاط تأخذ نفس الرقم */
  function placeOf(rows, i) { var k = i; while (k > 0 && total(rows[k - 1]) === total(rows[i])) k--; return k + 1; }
  function rankTable() {
    var rows = ranking();
    if (!rows.length) return '<p class="note">لا توجد نتائج مسجّلة.</p>';
    return '<div class="table"><table><thead><tr><th>#</th><th>اللاعب</th>' + S.games.map(function (_, i) { return '<th>م' + AR(i + 1) + '</th>'; }).join('') + '<th>المجموع</th></tr></thead><tbody>' + rows.map(function (p, i) {
      return '<tr><td>' + AR(placeOf(rows, i)) + '</td><td>' + esc(p.name) + '</td>' + p.pts.map(function (x) { return '<td>' + AR(x) + '</td>'; }).join('') + '<td><b>' + AR(total(p)) + '</b></td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function intro() {
    S.phase = 'intro'; save(); bar();
    var show = function () { if (S && S.active && S.phase === 'intro') reveal(); };
    if (S.fxStage !== S.stage && page.classList.contains('active')) {
      S.fxStage = S.stage; save(); screen('', '');
      var id = S.games[S.stage], fin = S.stage === S.games.length - 1; A.sfx(fin ? 'final' : S.stage ? 'move' : 'begin');
      A.fx({ world: world(S.stage), gameId: id, title: meta(id).name, sub: fin ? 'المرحلة النهائية' : 'المرحلة ' + AR(S.stage + 1) + ' من ' + AR(S.games.length), players: S.stage ? [] : Object.keys(S.participants).map(function (k) { return S.participants[k]; }), ms: S.stage ? 1900 : 2600, done: show });
    } else show();
  }
  function reveal() {
    var id = S.games[S.stage], m = meta(id), w = world(S.stage), fin = S.stage === S.games.length - 1, rk = ranking(), extra = '';
    if (fin) {
      extra = '<h1 class="finalhead">المرحلة النهائية</h1><div class="past">' + S.games.slice(Math.max(0, S.games.length - 4), S.games.length - 1).map(function (g, i) { return '<div style="--x:' + [120, 0, -120][i % 3] + 'px;--r:' + [12, 0, -12][i % 3] + 'deg">' + A.art(g) + '</div>'; }).join('') + '</div><p>✓ اكتملت ' + (S.games.length - 1 === 3 ? 'ثلاث' : AR(S.games.length - 1)) + ' مراحل</p>' +
        (rk.length ? '<div class="race">' + rk.slice(0, 3).map(function (p, i) { return '<div style="--d:' + (1 + i * .2) + 's">' + avatar(p) + '<b>' + esc(p.name) + '</b><small>' + (placeOf(rk, i) === 1 ? (rk[1] && total(rk[1]) === total(p) ? 'متعادل بالصدارة' : 'المتصدّر') : 'المركز ' + AR(placeOf(rk, i))) + ' · ' + AR(total(p)) + ' نقطة</small></div>'; }).join('') + '</div>' : '<p>لا متصدّر بعد.</p>') + '<p>أقصى نقاط المرحلة ١٠٠، بنفس القواعد وبدون مضاعفة.</p>';
    }
    screen('', hud() + track() + '<div class="reveal" style="--h:' + w.h + '">' + extra + '<span class="k">' + (fin ? 'اللعبة الأخيرة' : 'المرحلة ' + AR(S.stage + 1) + ' من ' + AR(S.games.length) + ' · ' + w.say) + '</span><h2>' + esc(m.name) + '</h2><div class="stage">' + A.art(id) + '</div><p>' + esc(m.desc) + '</p><button type="button" class="go" data-a="play">ابدأ المرحلة</button></div>');
  }
  function begin() {
    if (!S || S.phase !== 'lobby' || !Object.keys(S.participants).length) return;   // يمنع البدء مرتين
    lobbyClose(); S.stage = 0; S.fxStage = -1; intro();
  }
  function play() {
    var id = S.games[S.stage], m = meta(id);
    if (m.off || !m.runnable && typeof window[m.fn] !== 'function') { toast('هذه اللعبة غير متاحة الآن'); return; }
    S.phase = 'play'; save(); $('mx-session').hidden = true; bar();
    var fn = m.fn || ''; if (typeof window[fn] === 'function') window[fn](); else console.warn('[mix] دالة التشغيل غير موجودة:', fn);
    var sp = document.querySelector('.page.active'); carryOver(sp && sp.id);
  }
  function toast(msg) { try { window.toast(msg); } catch (e) {} }
  function endStage() {
    if (!S || S.phase !== 'play') return;
    var prev = ranking().map(function (p) { return p.id; });
    S.phase = 'results'; S.prevOrder = prev; S.stageDone = S.stage; save(); bar();
    window.show('dailymix'); results();
  }
  /* تخطّي لعبة في قائمة التشغيل: لا نقاط للمرحلة، وتنتقل القائمة للتالية مباشرة (لا يُلمس فوز اللعبة الأصلي) */
  function skipStage() {
    if (!S || S.kind !== 'playlist' || S.phase !== 'play' || S.stage >= S.games.length - 1) return;
    S.stageWins[S.stage] = []; S.skipped = (S.skipped || []).concat([S.stage]); S.stage++; S.phase = 'intro'; save(); bar();
    try { window.show('dailymix'); } catch (e) {} intro();
  }
  /* ملخص القائمة (نتيجة القائمة فقط، منفصل عن نتائج الألعاب ونقاط الحساب): مرة واحدة لكل جلسة، best-effort */
  function report(status) {
    if (!S || S.kind !== 'playlist' || S.reported) return;
    S.reported = true; save();
    var snap = JSON.parse(JSON.stringify(S));
    var write = function () {
      try {
        var f = window.__fb, C = window.EhsPlaylistCore, uid = f && f.auth && f.auth.currentUser && f.auth.currentUser.uid;
        if (!f || !C || !uid || !f.setDoc) return;
        var sum = C.summarize(snap, status, Date.now()), id = uid + '_' + Date.now().toString(36);
        sum.uid = uid; sum.endedAt = f.serverTimestamp();
        f.setDoc(f.doc(f.db, 'playlistSessions', id), sum).catch(function () {});
      } catch (e) {}
    };
    if (window.EhsPlaylistCore) write(); else { var sc = document.createElement('script'); sc.src = '/playlist/playlist-core.js'; sc.onload = write; document.head.appendChild(sc); }
  }
  function countUp(el, from, to) {
    var t0 = performance.now(), d = 900;
    (function f(t) { var p = Math.min(1, (t - t0) / d); el.textContent = AR(Math.round(from + (to - from) * p)); if (p < 1 && el.isConnected) requestAnimationFrame(f); })(t0);
  }
  function results() {
    var w = (S.stageWins[S.stage] || []).map(function (k) { return S.players[k]; }).filter(Boolean), win = w[0], last = S.stage === S.games.length - 1, rows = ranking(), wd = world(S.stage);
    var prev = S.prevOrder || [], was = rows.slice().sort(function (a, b) { var x = prev.indexOf(a.id), y = prev.indexOf(b.id); return (x < 0 ? 999 : x) - (y < 0 ? 999 : y); });
    var team = meta(S.games[S.stage]).team && w.length > 1;
    var head = '<section class="winner" style="--h:' + wd.h + '">' + A.motif(wd) + '<p>نتيجة المرحلة ' + AR(S.stage + 1) + ' · ' + esc(meta(S.games[S.stage]).name) + '</p>' +
      (win ? avatar(win) + '<h2>' + (team ? 'الفريق الفائز (' + AR(w.length) + ' لاعبين)' : esc(win.name)) + '</h2><span class="pts">+' + AR(win.pts[S.stage]) + '</span><p>' + (team ? 'كل عضو في الفريق الفائز' : 'الإجمالي ' + AR(total(win)) + ' نقطة') + '</p>' : '<h2>لا فائز مسجّل</h2><p>لم تُبلّغ اللعبة عن فائز، فلا نقاط لهذه المرحلة.</p>') + '</section>';
    var list = '<ol class="rank">' + rows.map(function (p, i) {
      var j = prev.indexOf(p.id), mv = j < 0 ? '' : j > i ? '▲ ' + AR(j - i) : j < i ? '▼ ' + AR(i - j) : '';
      return '<li data-id="' + esc(p.id) + '"><span class="pos">' + AR(placeOf(rows, i)) + '</span>' + avatar(p) + '<span class="nm"><b>' + esc(p.name) + '</b><small>' + (p.pts[S.stage] ? '+' + AR(p.pts[S.stage]) + ' هذه المرحلة ' : '') + mv + '</small></span><span class="tot" data-to="' + total(p) + '" data-from="' + (total(p) - p.pts[S.stage]) + '">' + AR(total(p) - p.pts[S.stage]) + '</span></li>';
    }).join('') + '</ol>';
    var nx = '';
    if (!last) { var nid = S.games[S.stage + 1]; nx = '<div class="next" style="--h:' + world(S.stage + 1).h + '">' + A.art(nid) + '<div><small>اللعبة القادمة</small><b>' + esc(meta(nid).name) + '</b></div></div>'; }
    var r = screen('', hud() + track() + '<div class="res">' + head + (rows.length ? list : '<p class="note">لا يوجد ترتيب بعد.</p>') + nx + '<div class="btns" style="grid-column:1/-1"><button type="button" class="go" data-a="advance">' + (last ? (S.kind === 'playlist' ? 'إعلان بطل القائمة' : 'إعلان بطل احسمها') : 'المرحلة التالية') + '</button></div></div>');
    /* الصفوف تبدأ بترتيبها السابق ثم تنتقل لترتيبها الجديد */
    var lis = [].slice.call(r.querySelectorAll('.rank li'));
    if (prev.length && lis.length && !reduced()) {
      var tops = lis.map(function (l) { return l.offsetTop; });
      lis.forEach(function (l, i) { var j = was.map(function (p) { return p.id; }).indexOf(l.dataset.id); if (j !== i) l.animate([{ transform: 'translateY(' + (tops[j] - tops[i]) + 'px)' }, { transform: 'translateY(' + (tops[j] - tops[i]) + 'px)', offset: .5 }, { transform: 'none' }], { duration: 1600, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
    }
    later(function () { [].forEach.call(r.querySelectorAll('.tot'), function (el) { countUp(el, +el.dataset.from, +el.dataset.to); }); if (win) A.sfx('points'); }, 500);
  }
  function advance() { if (S.stage >= S.games.length - 1) return final(); S.stage++; S.phase = 'intro'; intro(); }
  function confetti(cv) {
    if (reduced() || !cv) return;
    var x = cv.getContext('2d'), w = cv.width = innerWidth, h = cv.height = innerHeight, C = ['#FFC53D', '#A78BFF', '#7C3AED', '#EDE9FF'], t0 = performance.now();
    (function f(t) { var s = (t - t0) / 1000; x.clearRect(0, 0, w, h); if (s > 4.5 || !cv.isConnected) return; for (var i = 0; i < 130; i++) { var y = ((i * 61) % h) * -1 + s * (170 + i % 90) * 1.4; x.save(); x.translate((i * 137) % w + Math.sin(s * 2 + i) * 24, y); x.rotate(s * 3 + i); x.fillStyle = C[i % 4]; x.fillRect(-4, -7, 8, 14); x.restore(); } requestAnimationFrame(f); })(t0);
  }
  function final() {
    S.phase = 'final'; save(); bar(); report('completed');
    var rk = ranking(), tied = rk.length > 1 && total(rk[0]) === total(rk[1]) ? rk.filter(function (p) { return total(p) === total(rk[0]); }) : null;
    var pod = function (p, n, d) { return '<div class="pod p' + n + '">' + (p ? '<div class="seq" style="--d:' + d + 's;display:grid;justify-items:center;width:100%">' + avatar(p) + '<b>' + esc(p.name) + '</b><small>' + AR(total(p)) + ' نقطة</small></div>' : '') + '<div class="blk">' + AR(n) + '</div></div>'; };
    var stage, title;
    if (!rk.length) { title = 'لا بطل'; stage = '<p class="note">لم تُسجَّل نتائج في أي مرحلة.</p>'; }
    else if (tied) { title = 'تعادل على الصدارة'; stage = '<div class="tie seq" style="--d:1.4s">' + tied.map(function (p) { return '<div>' + avatar(p, ' style="--a:110px"') + '<h3>' + esc(p.name) + '</h3><p>' + AR(total(p)) + ' نقطة</p></div>'; }).join('') + '</div>'; }
    else { title = 'بطل احسمها'; stage = '<div class="podium">' + pod(rk[1], 2, 2.3) + pod(rk[0], 1, 3.2) + pod(rk[2], 3, 1.4) + '</div>'; }
    screen('', '<canvas class="confetti" aria-hidden="true"></canvas>' + hud() + track() + '<div class="champ"><div class="done4">' + S.games.map(function (g, i) { return '<div class="seq" style="--d:' + (i * .2) + 's">' + A.art(g) + '</div>'; }).join('') + '</div>' +
      stage + '<div class="seq" style="--d:' + (tied ? 2 : 3.9) + 's"><h2>' + title + '</h2>' + (rk[0] && !tied ? '<h3>' + esc(rk[0].name) + ' · ' + AR(total(rk[0])) + ' نقطة</h3>' : '') + '</div>' +
      '<h3>النتائج الكاملة</h3>' + rankTable() + '<p class="note">المشاركون بالنقاط: ' + AR(rk.length) + '</p><ul class="wins">' + S.games.map(function (g, i) { var w = S.stageWins[i] && S.players[S.stageWins[i][0]]; return '<li><b>' + esc(meta(g).name) + '</b> — ' + (w ? esc(w.name) : 'بلا فائز مسجّل') + '</li>'; }).join('') + '</ul>' +
      '<div class="btns"><button type="button" class="go" data-a="again">أعد لعب التشكيلة</button><button type="button" data-a="lib">العودة إلى مكتبة الألعاب</button></div></div>');
    if (rk.length) later(function () { A.sfx('champ'); if (!tied) confetti($('mx-session').querySelector('.confetti')); }, reduced() ? 0 : (tied ? 1400 : 3200));
  }
  r_actions();
  function r_actions() {
    $('mx-session').addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'); if (!a || !S) return;
      var k = a.dataset.a;
      if (k === 'mute') { a.textContent = A.toggleMute() ? 'الصوت مطفأ' : 'الصوت يعمل'; } else if (k === 'play') play(); else if (k === 'advance') advance(); else if (k === 'end') { if (confirm('إنهاء جلسة احسمها؟')) stop(); }
      else if (k === 'again') { var t = S.games.slice(), kw = S.keyword, pp = S.participants, dt = S.date, dy = S.day, kd = S.kind, nm = S.name, li = S.listId; stop(true); start({ games: t, date: dt, day: dy, kind: kd, name: nm, listId: li }); S.keyword = kw; S.participants = pp; save(); lobbyRender(); }
      else if (k === 'lib') { stop(); window.show('home'); }
      else if (k === 'begin') { begin(); }
      else if (k === 'kw') { var v = ($('mxl-in').value || '').trim(); if (v) { S.keyword = v.slice(0, 20); S._seen = {}; save(); lobbyRender(); } }
      else if (k === 'reset') { if (confirm('مسح كل المشاركين؟')) { S.participants = {}; S.kicked = {}; S._seen = {}; save(); lobbyRender(); } }
      else if (k === 'kick') { var kb = $('mxl-kick'); kb.hidden = !kb.hidden; kb.innerHTML = Object.keys(S.participants).map(function (id) { return '<button type="button" data-a="kick1" data-id="' + esc(id) + '">' + esc(S.participants[id].nickname) + ' ✕</button>'; }).join('') || 'لا مشاركين'; }
      else if (k === 'kick1') { var kid = a.dataset.id; delete S.participants[kid]; S.kicked[kid] = 1; save(); lobbyRender(); }
      
    });
  }


  /* ---------- ساحة الانتظار: انضمام واحد بكلمة واحدة تدوم عبر المراحل الأربع ---------- */
  var normKw = function (x) { return String(x || '').normalize('NFKC').replace(/[ً-ٰٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, '').toLowerCase(); };
  function lobbyListener(evt) {
    if (!S || !S.active || S.phase !== 'lobby') return;
    var list = (evt && evt.messages) || (evt && evt.type ? [evt] : []);
    list.forEach(function (m) {
      var type = m && (m.type || m.event); if (type !== 'chat' && type !== 'comment' && type !== 'WebcastChatMessage') return;
      var text = String(m.comment || m.content || (m.data && m.data.comment) || '').trim(); if (!text || normKw(text) !== normKw(S.keyword)) return;
      var id = m.msgId || m.eventId; if (id) { if (S._seen[id]) return; S._seen[id] = 1; }
      var u; try { u = window.extractUser(m); } catch (e) { return; }
      if (!u || !u.uniqueId || S.participants[u.uniqueId] || S.kicked[u.uniqueId]) return;
      try { if (typeof window.followGateAllows === 'function' && !window.followGateAllows('dailymix', u)) { toast('⚠️ ' + (u.nickname || u.uniqueId) + ' لازم يتابع عشان ينضم'); return; } } catch (e) {}
      S.participants[u.uniqueId] = { uniqueId: u.uniqueId, nickname: u.nickname || u.uniqueId, avatar: u.avatar || '', platform: u.platform || null, sid: u.sid || '', rawUniqueId: u.rawUniqueId || u.uniqueId };
      save(); lobbyRender(true);
    });
  }
  function lobbyOpen() {
    S.phase = 'lobby'; S._seen = {}; save();
    try { window.homeRegisterGameListener('dailymix', lobbyListener); } catch (e) { console.warn('[mix] تسجيل المستمع', e); }
    lobbyRender(); var r = root(); r.dataset.phase = 'lobby';
  }
  function lobbyClose() { try { window.homeUnregisterGameListener('dailymix'); } catch (e) {} }
  var connTimer = null;
  function lobbyShell() {
    var pads = [0, 1, 2, 3, 4].map(function (i) { return '<span class="pad" style="--d:' + (i * .35) + 's"><i style="--d:' + (i * .35) + 's"></i></span>'; }).join('');
    var r = screen('lobby', hud('<span class="conn" id="mxl-conn"></span>') + '<div class="stats"><span class="count"><b id="mxl-n">٠</b> مشارك</span><span class="date">' + (S.kind === 'playlist' ? 'قائمة: ' + esc(S.name) : 'ساحة انتظار احسمها · ' + esc(S.date)) + '</span></div>' + track() +
      '<div class="arena"><div class="portal" id="mxl-portal"><small>اكتب في الشات للانضمام</small><b class="kw" id="mxl-kw" dir="auto"></b><small>انضمامك يدوم للمراحل ' + (S.games.length === 4 ? 'الأربع' : AR(S.games.length)) + '</small></div>' +
      '<div class="floorwrap"><div class="ghosts">' + S.games.map(function (g, i) { return '<div style="--h:' + world(i).h + '">' + A.art(g) + '<b>' + esc(meta(g).name) + '</b></div>'; }).join('') + '</div><ul class="roster" id="mxl-grid"><li class="pads" id="mxl-pads">' + pads + '</li><li class="waiting" id="mxl-wait"></li></ul></div></div>' +
      '<div class="dock"><input id="mxl-in" maxlength="20" aria-label="الكلمة المفتاحية"><button type="button" data-a="kw">تغيير الكلمة</button><button type="button" data-a="kick">طرد لاعب</button><button type="button" data-a="reset">ريست</button><button type="button" class="go" data-a="begin">ابدأ المنافسة</button><div class="kicklist" id="mxl-kick" hidden></div></div>');
    $('mxl-in').value = S.keyword;
    r.firstChild.dataset.lobby = '1';
    clearInterval(connTimer); connTimer = setInterval(function () { var c = $('mxl-conn'); if (!c || !S || S.phase !== 'lobby') clearInterval(connTimer); else window.mixConn.paint(c); }, 1500);
  }
  function fly(li, p) {
    var from = $('mxl-portal').getBoundingClientRect(), to = li.querySelector('.av').getBoundingClientRect();
    if (reduced() || document.querySelectorAll('.mx-fly').length >= 3) { li.classList.add('in'); return; }
    var f = document.createElement('div'); f.className = 'mx-fly'; f.dir = 'rtl'; f.innerHTML = avatar(p) + '<span>' + esc(p.nickname) + '</span>'; document.body.appendChild(f);
    li.style.visibility = 'hidden';
    var sx = from.left + from.width / 2 - f.offsetWidth / 2, sy = from.top + from.height / 2, tx = to.left - f.offsetWidth + to.width, ty = Math.min(to.top, innerHeight - 90);
    f.animate([{ transform: 'translate(' + sx + 'px,' + sy + 'px) scale(.4)', opacity: 0 }, { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(1.15)', opacity: 1, offset: .3 }, { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(1)', offset: .55 }, { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(.6)', opacity: .9 }], { duration: 900, easing: 'ease-in-out' }).onfinish = function () { f.remove(); li.style.visibility = ''; li.classList.add('in'); };
  }
  /* يحدّث العناصر المتغيرة فقط: لا إعادة بناء للشاشة مع كل رسالة */
  function lobbyRender(added) {
    if (!$('mx-session').querySelector('[data-lobby]')) lobbyShell();
    var ids = Object.keys(S.participants), grid = $('mxl-grid'), n = ids.length, have = {};
    [].forEach.call(grid.querySelectorAll('.pl'), function (li) { if (S.participants[li.dataset.id]) have[li.dataset.id] = 1; else li.remove(); });
    grid.dataset.size = n && n <= 5 ? 'l' : n > 50 ? 's' : n > 20 ? 'm' : '';
    var fresh = [];
    ids.forEach(function (k) {
      if (have[k]) return; var p = S.participants[k], li = document.createElement('li');
      li.className = 'pl'; li.dataset.id = k; li.innerHTML = avatar(p) + '<b>' + esc(p.nickname) + '</b>'; grid.appendChild(li); fresh.push([li, p]);
    });
    $('mxl-pads').hidden = n > 0;
    $('mxl-wait').hidden = n > 0; $('mxl-wait').innerHTML = 'المنصات بانتظار أبطالها — اكتب <em>' + esc(S.keyword) + '</em> في الشات';
    $('mxl-kw').textContent = S.keyword;
    var num = $('mxl-n'), txt = AR(n); if (num.textContent !== txt) { num.textContent = txt; if (!reduced()) num.animate([{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 280); }
    window.mixConn.paint($('mxl-conn'));
    $('mx-session').querySelector('[data-a=begin]').disabled = !n;
    if (!$('mxl-kick').hidden) $('mxl-kick').hidden = true;
    if (added && fresh.length) {
      fly(fresh[fresh.length - 1][0], fresh[fresh.length - 1][1]); A.sfx('join');
      var po = $('mxl-portal'); po.classList.remove('hit'); void po.offsetWidth; po.classList.add('hit');
      grid.scrollTop = grid.scrollHeight;
    }
  }

  function connOn() { try { return typeof window.homeHasActiveConnection === 'function' && window.homeHasActiveConnection(); } catch (e) { return false; } }

  /* ---------- نقل المشاركين بين الألعاب: نعيد إرسال كلمة الانضمام بصيغة رسالة الشات الحقيقية ---------- */
  var watcher = null;
  function replayJoins() {
    Object.keys(S.participants).forEach(function (k) {
      var u = S.participants[k];
      try { window.homeDispatchToGameListeners({ type: 'chat', comment: S.keyword, msgId: 'mix-' + S.stage + '-' + k + '-' + Date.now(), user: { uniqueId: u.uniqueId, nickname: u.nickname, profilePictureUrl: u.avatar, avatarUrl: u.avatar, platform: u.platform, isFollower: true, followKnown: true } }); } catch (e) { console.warn('[mix] نقل مشارك', e); }
    });
  }
  function carryOver(startPage) {
    if (watcher) clearInterval(watcher);
    if (!Object.keys(S.participants).length) return;
    setTimeout(function () {                           // املأ كلمة الانضمام في صفحة الإعداد بنفس كلمة احسمها
      var pg = document.querySelector('.page.active'), inp = pg && [].slice.call(pg.querySelectorAll('input')).filter(function (i) { return (i.type === 'text' || !i.type) && /kw|keyword/i.test(i.id) && !/move|pull|team|hint/i.test(i.id); })[0];
      /* تُستبدل حتى الكلمة الافتراضية للعبة (انضم/دخول/زجاج…) بكلمة احسمها، وإلا لن ينضم المشاركون المنقولون */
      if (inp && inp.value !== S.keyword) { inp.value = S.keyword; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); }
    }, 500);
    var n = 0;
    watcher = setInterval(function () {
      var act = document.querySelector('.page.active'), id = act && act.id;
      if (++n > 400 || !S || S.phase !== 'play') { clearInterval(watcher); return; }
      if (id && id !== startPage && !/^pg-setup/.test(id) && id !== 'pg-dailymix') { clearInterval(watcher); setTimeout(replayJoins, 400); setTimeout(replayJoins, 2500); }
    }, 700);
  }

  function start(t) {
    hook();
    var games = t.games.slice();
    S = { active: true, v: 2, day: t.day, date: t.date, games: games, stage: 0, phase: 'lobby', keyword: 'احسمها', participants: {}, kicked: {}, _seen: {}, players: {}, stageWins: games.map(function () { return []; }), startedAt: Date.now() };
    if (t.kind === 'playlist') { S.kind = 'playlist'; S.name = String(t.name || '').slice(0, 40); S.listId = String(t.listId || ''); }
    save(); try { window.show('dailymix'); } catch (e) {} lobbyOpen();
  }
  function stop(keepNav) {
    if (S && S.kind === 'playlist' && S.phase !== 'final' && S.phase !== 'lobby') report('ended');
    lobbyClose(); A.cancelFx(); clearTimers(); if (watcher) clearInterval(watcher);
    S = null; try { sessionStorage.removeItem(KEY); } catch (e) {} bar(); var r = $('mx-session'); r.hidden = true; r.innerHTML = '';
    if (!keepNav) { try { if (window.mixPageRender) window.mixPageRender(); } catch (e) {} }
  }
  /* استعادة الجلسة بعد تحديث الصفحة: النقاط والمرحلة تُستعاد، وقائمة انضمام المرحلة الجارية تبدأ من جديد */
  function restore() {
    var v = load(); if (!v) return; S = v; hook();
    if (S.phase === 'play') { S.phase = 'intro'; save(); } if (S.phase === 'lobby') { S._seen = {}; }
  }
  window.addEventListener('beforeunload', function () { if (S && S.active) save(); });
  /* عند دخول صفحة احسمها أثناء جلسة: نعرض شاشة المرحلة الحالية (مثلاً بعد الرجوع من لعبة) */
  new MutationObserver(function () {
    if (!S || !S.active) return;
    if (page.classList.contains('active')) { if (S.phase === 'lobby') lobbyOpen(); else if (S.phase === 'intro') intro(); else if (S.phase === 'results') results(); else if (S.phase === 'final') final(); else if (S.phase === 'play') { /* رجوع أثناء اللعب: نبقى على الشريط */ } }
    else if (S.phase !== 'play') { /* غادر الصفحة وهي بين مرحلتين */ }
  }).observe(page, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('load', function () { setTimeout(restore, 800); });

  window.EhsMixSession = { start: start, stop: stop, state: function () { return S && { active: S.active, stage: S.stage, phase: S.phase, players: S.players, stageWins: S.stageWins, games: S.games }; }, _onWin: onWin, _endStage: endStage, _skip: skipStage, _report: report, POINTS: POINTS };
})();


