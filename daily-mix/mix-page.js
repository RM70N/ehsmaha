/* صفحة احسمها اليومية: المسار والبوابة ومعلومات التوزيع الحقيقية (من EhsMix) */
(function () {
  'use strict';
  var page = document.getElementById('pg-dailymix');
  if (!page) return;
  var $ = function (id) { return document.getElementById(id); }, T = null, countdown = null;
  var CAT = { chat: 'شات جماعي', teams: 'فرق', luck: 'حظ وإقصاء', guess: 'تخمين', '3d': 'ثلاثية الأبعاد', mix: 'تجربة متعددة الألعاب' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var AR = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var gateKey = function (d) { return 'ehsMixGate:' + d; };

  function connState() {
    var on = false, label = 'البث غير مربوط — سيُطلب الربط عند البدء';
    try {
      on = typeof window.homeHasActiveConnection === 'function' && window.homeHasActiveConnection();
      if (on) label = 'البث مربوط' + (window.scoreCurrentStreamer ? ' — @' + window.scoreCurrentStreamer : '');
    } catch (e) {}
    return { on: on, label: label };
  }

  function render() {
    var t; try { t = window.EhsMix.today(); } catch (e) { $('mx-main').insertAdjacentHTML('afterbegin', '<p class="mxp-note">تعذّر تجهيز تشكيلة اليوم: ' + esc(e.message) + '</p>'); return; }
    T = t; var st = t.status;
    $('mx-date').textContent = 'تشكيلة يوم ' + t.date;
    $('mx-i-date').textContent = t.date;
    $('mx-i-used').textContent = AR(st.used) + ' من ' + AR(st.total);
    $('mx-i-left').textContent = AR(st.remaining) + ' لعبة';
    $('mx-i-note').textContent = (t.synced ? '' : 'تعذّر قراءة وقت الخادم الآن؛ يُستعمل وقت الجهاز مؤقتاً وقد يختلف عن توقيت الرياض. ') + (t.deferred.length ? 'مؤجَّلة لصيانتها اليوم: ' + t.deferred.map(function (id) { return t.meta(id).name; }).join('، ') + '.' : '');
    var sess = window.EhsMixSession && window.EhsMixSession.state && window.EhsMixSession.state();
    $('mx-track').innerHTML = t.games.map(function (id, i) {
      var m = t.meta(id), cls = sess ? (i < sess.stage ? ' done' : i === sess.stage ? ' now' : '') : '';
      var cover = window.EhsHomeArt ? window.EhsHomeArt(id) : '';
      return '<li class="mxp-st' + cls + '"><span class="num">' + AR(i + 1) + '</span><article class="mxp-card"><div class="mxp-cover">' + cover + '</div><div class="mxp-body"><span class="mxp-chip">' + esc(CAT[m.cat] || m.cat) + '</span><h3>' + esc(m.name) + '</h3><p class="mxp-how">' + esc(m.desc) + '</p><span class="mxp-ready' + (m.off ? ' off' : '') + '"><i></i>' + (m.off ? 'تحت الصيانة' : 'جاهزة') + '</span><button type="button" class="mxp-more" data-more="' + esc(id) + '">التفاصيل</button></div></article></li>';
    }).join('');
    var c = connState(); $('mx-conn').classList.toggle('on', c.on); $('mx-conn-text').textContent = c.label;
    $('mx-go-hint').textContent = c.on ? 'ستبدأ المرحلة الأولى بلعبتها الأصلية على نفس اتصال البث.' : 'سيُفتح الربط السريع ثم تبدأ التجربة مباشرة.';
    tick();
  }
  function fmt(ms) { ms = Math.max(0, ms); var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = function (n) { return String(n).padStart(2, '0'); }; return p(h) + ':' + p(m) + ':' + p(x); }
  function tick() { if (!T) return; $('mx-i-next').textContent = fmt(T.nextChange - window.EhsMix.now()); if (T.nextChange - window.EhsMix.now() <= 0) render(); }
  function startTimers() { stopTimers(); countdown = setInterval(tick, 1000); }
  function stopTimers() { if (countdown) clearInterval(countdown); countdown = null; }

  /* البوابة */
  function gate(force) {
    var g = $('mx-gate'); if (!g || !T) return;
    var key = gateKey(T.date), seen = false; try { seen = !!localStorage.getItem(key); } catch (e) {}
    if (seen && !force) { $('mx-replay').hidden = false; return; }
    $('mx-gate-frames').innerHTML = T.games.map(function (id, i) { return '<div class="mx-gf" style="animation-delay:' + (0.5 + i * 0.35) + 's">' + (window.EhsHomeArt ? window.EhsHomeArt(id) : '') + '</div>'; }).join('');
    g.hidden = false; g.setAttribute('aria-hidden', 'false');
    var close = function () { g.hidden = true; g.setAttribute('aria-hidden', 'true'); $('mx-replay').hidden = false; try { localStorage.setItem(key, '1'); } catch (e) {} clearTimeout(gt); };
    var gt = setTimeout(close, 6000);
    $('mx-gate-skip').onclick = close;
    g.style.animation = 'none'; void g.offsetWidth; g.style.animation = '';
  }
  $('mx-replay').onclick = function () { gate(true); };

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
  new MutationObserver(function () {
    if (page.classList.contains('active')) { render(); gate(false); startTimers(); } else stopTimers();
  }).observe(page, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('ehs-mix-ready', function () { if (page.classList.contains('active')) render(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stopTimers(); else if (page.classList.contains('active')) startTimers(); });
})();
