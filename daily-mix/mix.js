/*
 * احسمها — تجربة الألعاب الأربع اليومية: ربط المحرك بالموقع.
 *  - الوقت من ترويسة Date لخادم الاستضافة (لا ساعة الجهاز) ثم يوم الرياض.
 *  - الألعاب المؤهلة تُكتشف من سجل مكتبة الستريمر الحقيقي (#pg-home .hlob-registry) لا من قائمة يدوية.
 *  - تُستبعد «احسمها» نفسها، والألعاب غير القابلة للتشغيل أو المعطّلة تُؤجَّل.
 */
(function () {
  'use strict';
  var E = window.EhsMixEngine, CFG = window.EHS_MIX_CONFIG;
  if (!E || !CFG) { console.warn('[mix] المحرك/الإعداد غير محمّلين'); return; }
  var SELF = 'dailymix';
  var offset = 0, synced = false, engine = null, sig = '';

  function syncTime() {
    var t0 = Date.now();
    return fetch('/?_mixt=' + t0, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
      var d = r.headers.get('date'), t1 = Date.now();
      if (d && isFinite(Date.parse(d))) { offset = Date.parse(d) - (t0 + t1) / 2; synced = true; }
    }).catch(function () { /* بلا شبكة: نبقى على ساعة الجهاز ونعلن ذلك في الواجهة */ });
  }
  function now() { return Date.now() + offset; }

  function registry() {
    return [].slice.call(document.querySelectorAll('#pg-home .hlob-registry .gcard[data-tag]')).filter(function (c) { return c.dataset.tag !== SELF && !c.dataset.feature; }).map(function (c) {
      var fn = (c.getAttribute('onclick') || '').split('(')[0].trim(), slot = c.querySelector('[data-badge-slot]');
      var badge = slot ? ['maintenance', 'new', 'update'].filter(function (b) { return slot.classList.contains(b); })[0] || '' : '';
      var txt = function (s) { var e = c.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
      return { id: c.dataset.tag, cat: c.dataset.category || '?', team: (c.dataset.category === 'teams') || ((c.dataset.extraCats || '').split(/\s+/).indexOf('teams') >= 0), fn: fn, runnable: !!fn && typeof window[fn] === 'function', off: c.classList.contains('disabled') || badge === 'maintenance', badge: badge, name: txt('.gcard-name'), desc: txt('.gcard-desc') };
    });
  }

  function build() {
    var reg = registry(), s = reg.map(function (g) { return g.id + (g.off ? '!' : '') + (g.runnable ? '' : '?'); }).join();
    if (engine && s === sig) return engine;
    sig = s;
    var eligible = reg.filter(function (g) { return g.runnable; }), disabled = {};
    eligible.forEach(function (g) { if (g.off) disabled[g.id] = true; });
    engine = new E.Engine({ games: eligible.map(function (g) { return { id: g.id, cat: g.cat }; }), frozen: CFG.frozen, epochDay: CFG.epochDay, disabled: disabled });
    engine._reg = {}; reg.forEach(function (g) { engine._reg[g.id] = g; });
    return engine;
  }

  function today() {
    var eng = build(), day = Math.max(E.riyadhDay(now()), CFG.epochDay), l = eng.lineup(day);
    return {
      day: day, date: l.date, games: l.games, deferred: l.deferred, status: eng.cycleStatus(day), nextChange: E.nextChangeMs(now()),
      synced: synced, meta: function (id) { return eng._reg[id] || { id: id, name: id, desc: '', cat: '?' }; }, preview: function (n) { return eng.preview(day + 1, n); },
      engine: eng, registry: Object.keys(eng._reg).map(function (k) { return eng._reg[k]; })
    };
  }

  /* غلاف الكرت: الألعاب الأربع الفعلية لليوم (لا غلاف ثابت) */
  function coverHtml() {
    var t; try { t = today(); } catch (e) { return '<div class="mx-cover mx-empty"><b>احسمها</b></div>'; }
    var art = function (id) { return window.EhsHomeArt ? window.EhsHomeArt(id) : ''; };
    var order = ['mx-l1', 'mx-l2', 'mx-l3', 'mx-l4'];
    var layers = t.games.map(function (id, i) { var m = t.meta(id); return '<div class="mx-l ' + order[i] + '" data-id="' + id + '"><div class="mx-img">' + art(id) + '</div><span class="mx-name">' + m.name + '</span></div>'; }).join('');
    return '<div class="mx-cover" aria-hidden="true"><svg class="mx-lines" viewBox="0 0 320 200" preserveAspectRatio="none"><path d="M70 150 L160 100 L250 60 M70 60 L160 100 L250 150" /></svg>' + layers + '<div class="mx-badge">تشكيلة اليوم</div><div class="mx-logo"><img src="/assets/branding/icon-96.png" alt="" width="34" height="34"><b>احسمها</b></div></div>';
  }
  function refreshCards() { [].forEach.call(document.querySelectorAll('#pg-home [data-tag="' + SELF + '"] .art'), function (el) { el.innerHTML = coverHtml(); }); }

  window.EhsMix = { today: today, coverHtml: coverHtml, refreshCards: refreshCards, syncTime: syncTime, now: now, SELF: SELF, isSynced: function () { return synced; } };
  syncTime().then(function () { refreshCards(); document.dispatchEvent(new CustomEvent('ehs-mix-ready')); });
  window.addEventListener('load', function () { setTimeout(refreshCards, 1500); });
  function watchRegistry() { var r = document.querySelector('#pg-home .hlob-registry'); if (!r) return; new MutationObserver(function () { clearTimeout(window.__mixRT); window.__mixRT = setTimeout(refreshCards, 500); }).observe(r, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); }
  watchRegistry();
})();
