/* صفحة تشكيلة اليوم + الافتتاحية (بديلة mix-page.js بنفس الواجهة: goDailyMix و mixPageRender) */
(function () {
  'use strict';
  var page = document.getElementById('pg-dailymix'); if (!page) return;
  var A = window.MixArena, $ = function (id) { return document.getElementById(id); }, T = null, countdown = null, gt = 0;
  var CAT = { chat: 'شات جماعي', teams: 'فرق', luck: 'حظ وإقصاء', guess: 'تخمين', '3d': 'ثلاثية الأبعاد' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var AR = function (n) { return Number(n).toLocaleString('ar-EG'); };

  /* حالة الاتصال من المصدر الحقيقي homeConnState: connected|connecting|not_live|reconnecting|failed|disabled */
  var LABEL = { ready: 'البث مربوط ومستعد', notlive: 'الحساب مربوط والبث غير مباشر', reconnecting: 'البث يعيد الاتصال…', failed: 'تعذّر الاتصال بالبث', checking: 'جارٍ التحقق من الاتصال…', none: 'لم تربط البث بعد' };
  function conn() {
    var st = [];
    try { st = Object.keys(homeConnections).filter(function (p) { return homeConnections[p]; }).map(function (p) { return (homeConnState[p] || {}).state || 'connecting'; }); } catch (e) {}
    var has = function (s) { return st.indexOf(s) >= 0; };
    var s = has('connected') ? 'ready' : has('not_live') ? 'notlive' : has('reconnecting') ? 'reconnecting' : has('connecting') ? 'checking' : (has('failed') || has('disabled')) ? 'failed' : 'none';
    return { s: s, label: LABEL[s] };
  }
  function connPaint(el) { if (!el) return; var c = conn(); if (el.dataset.s === c.s) return; el.dataset.s = c.s; el.innerHTML = '<i></i><span>' + c.label + '</span>'; }
  window.mixConn = { state: conn, paint: connPaint };

  function render() {
    var t; try { t = window.EhsMix.today(); } catch (e) { $('mx-road').innerHTML = '<li class="note">تعذّر تجهيز تشكيلة اليوم: ' + esc(e.message) + '</li>'; return; }
    T = t; var st = t.status, sess = window.EhsMixSession && window.EhsMixSession.state && window.EhsMixSession.state();
    $('mx-date').textContent = 'تشكيلة يوم ' + new Date(t.date + 'T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long' });
    $('mx-road').innerHTML = t.games.map(function (id, i) {
      var m = t.meta(id), w = A.world(id, m.cat), cls = sess ? (i < sess.stage ? ' done' : i === sess.stage ? ' now' : '') : '';
      return '<li class="st-wrap" style="--h:' + w.h + '"><article class="st' + cls + '"><div class="sky">' + A.motif(w) + '<span class="num">' + AR(i + 1) + '</span></div>' + A.art(id) +
        '<div class="info"><h3>' + esc(m.name) + '</h3><p>' + esc(m.desc) + '</p><div class="meta"><span class="kind">' + w.say + ' · ' + esc(CAT[m.cat] || m.cat) + '</span><span class="ready' + (m.off ? ' off' : '') + '">' + (m.off ? 'تحت الصيانة' : '● جاهزة') + '</span></div><button type="button" data-more="' + esc(id) + '">تفاصيل اللعبة</button></div></article>' + (i < 3 ? '<span class="link"></span>' : '') + '</li>';
    }).join('');
    $('mx-facts').innerHTML = '<li><b>٤</b> مراحل</li><li><b>٣+</b> مشاركين (توصية)</li><li><b>٢٠–٣٥</b> دقيقة تقريباً</li><li><b>' + AR(st.used) + '/' + AR(st.total) + '</b> ظهر في الدورة</li><li>تتغيّر بعد <b id="mx-next" dir="ltr">—</b></li>';
    var c = conn(); connPaint($('mx-conn'));
    $('mx-hint').textContent = (c.s === 'ready' ? 'المرحلة الأولى تبدأ بلعبتها الأصلية على نفس اتصال البث.' : 'سيُفتح الربط السريع قبل ساحة الانتظار.') + (t.synced ? '' : ' تعذّر قراءة وقت الخادم، نستعمل وقت الجهاز مؤقتاً.') + (t.deferred.length ? ' مؤجَّلة للصيانة: ' + t.deferred.map(function (d) { return t.meta(d).name; }).join('، ') : '');
    tick();
  }
  function tick() {
    if (!T) return; var ms = T.nextChange - window.EhsMix.now(); if (ms <= 0) { render(); return; }
    var s = Math.floor(ms / 1000), p = function (n) { return String(n).padStart(2, '0'); };
    if ($('mx-next')) $('mx-next').textContent = p(Math.floor(s / 3600)) + ':' + p(Math.floor(s % 3600 / 60)) + ':' + p(s % 60);
    connPaint($('mx-conn'));
  }
  function stopTimers() { clearInterval(countdown); countdown = null; }
  function startTimers() { stopTimers(); countdown = setInterval(tick, 1000); }

  function closeGate() { var g = $('mx-gate'); clearTimeout(gt); g.hidden = true; g.innerHTML = ''; $('mx-replay').hidden = false; try { localStorage.setItem('ehsMixGate:' + T.date, '1'); } catch (e) {} }
  function gate(force) {
    var g = $('mx-gate'); if (!g || !T) return;
    var seen = false; try { seen = !!localStorage.getItem('ehsMixGate:' + T.date); } catch (e) {}
    if (seen && !force) { $('mx-replay').hidden = false; return; }
    g.innerHTML = '<div class="cam"><svg class="lines" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice"><path pathLength="1" d="M0 120L500 500 1000 120M0 880L500 500 1000 880M0 500H1000"/><circle pathLength="1" cx="500" cy="500" r="190" style="animation-delay:.2s"/><circle pathLength="1" cx="500" cy="500" r="360" style="animation-delay:.35s"/></svg><div class="floor"></div><div class="worlds">' +
      T.games.map(function (id, i) { var w = A.world(id, T.meta(id).cat); return '<div class="w" style="--h:' + w.h + ';--d:' + (1.2 + i * .3) + 's">' + A.art(id) + '</div>'; }).join('') +
      '</div><div class="links"></div></div><div class="title"><h2>احسمها</h2><p>أربع ألعاب... بطل واحد.</p><p class="date">تشكيلة اليوم</p></div><button type="button">تخطّي</button>';
    g.hidden = false; g.querySelector('button').onclick = closeGate;
    A.sfx('intro'); clearTimeout(gt); gt = setTimeout(closeGate, matchMedia('(prefers-reduced-motion: reduce)').matches ? 1200 : 5200);
  }
  $('mx-replay').onclick = function () { gate(true); };
  $('mx-mute').onclick = function () { this.textContent = A.toggleMute() ? 'الصوت مطفأ' : 'الصوت يعمل'; };
  $('mx-mute').textContent = A.isMuted() ? 'الصوت مطفأ' : 'الصوت يعمل';
  page.addEventListener('click', function (e) { var m = e.target.closest('[data-more]'); if (m && window.EhsHomeOpen) { window.show('home'); setTimeout(function () { window.EhsHomeOpen(m.dataset.more); }, 150); } });
  $('mx-go').onclick = function () {
    var S = window.EhsMixSession; if (!S) return;
    if (typeof window.homeHasActiveConnection === 'function' && !window.homeHasActiveConnection()) {
      try { window.homeSetQuickConnectResume(function () { S.start(T); }); window.homeOpenQuickConnect(); } catch (e) { console.warn('[mix] ربط البث', e); }
      return;
    }
    S.start(T);
  };
  window.goDailyMix = function () { window.show('dailymix'); };
  window.mixPageRender = render;
  var was = false;
  new MutationObserver(function () {
    var on = page.classList.contains('active'); if (on === was) return; was = on;
    if (on) { render(); if (!(window.EhsMixSession && window.EhsMixSession.state())) gate(false); startTimers(); } else { stopTimers(); if (!$('mx-gate').hidden) closeGate(); A.cancelFx(); }
  }).observe(page, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('ehs-mix-ready', function () { if (page.classList.contains('active')) render(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stopTimers(); else if (page.classList.contains('active')) startTimers(); });
})();

