/* إدارة احسمها داخل لوحة المالك: مراقبة التوزيع التلقائي (لا إعداد يومي مطلوب). كل البيانات مشتقة من المحرك والسجل الحيّ. */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var AR = function (n) { return Number(n).toLocaleString('ar-EG'); };
  function nm(t, id) { return esc(t.meta(id).name) + ' <small style="opacity:.6">(' + esc(id) + ')</small>'; }
  function list(t, ids) { return ids.length ? ids.map(function (i) { return '<li>' + nm(t, i) + '</li>'; }).join('') : '<li style="opacity:.6">لا شيء</li>'; }
  function sec(title, body) { return '<div style="margin:0 0 16px"><div style="font-weight:900;margin-bottom:6px">' + title + '</div>' + body + '</div>'; }
  window.mixOwnerBoot = function () {
    var box = document.getElementById('owner-mix-body'); if (!box) return;
    var t; try { t = window.EhsMix.today(); } catch (e) { box.innerHTML = '<div class="owner-empty">تعذّر تجهيز التوزيع: ' + esc(e.message) + '</div>'; return; }
    var eng = t.engine, E = window.EhsMixEngine, CFG = window.EHS_MIX_CONFIG, tomorrow = eng.lineup(t.day + 1), st = t.status;
    var frozen0 = CFG.frozen[0] || [], reg = t.registry;
    var discovered = reg.filter(function (g) { return frozen0.indexOf(g.id) < 0 && g.runnable; }).map(function (g) { return g.id; });
    var off = reg.filter(function (g) { return g.off; }).map(function (g) { return g.id; });
    var broken = reg.filter(function (g) { return !g.runnable; }).map(function (g) { return g.id; });
    var hist = []; for (var d = Math.max(CFG.epochDay, t.day - 13); d <= t.day; d++) hist.push(eng.lineup(d));
    var s = window.EhsMixSession && window.EhsMixSession.state();
    var health = [
      ['وقت الخادم', t.synced ? 'متزامن (ترويسة Date)' : 'غير متاح: يُستعمل وقت الجهاز'],
      ['ألعاب مؤهلة', AR(eng.currentIds.length) + ' من ' + AR(reg.length)],
      ['غير قابلة للتشغيل', broken.length ? broken.join('، ') : 'لا يوجد'],
      ['الدورة المجمَّدة 0', frozen0.length ? AR(frozen0.length) + ' لعبة' : 'لا يوجد'],
      ['حجم الدورة الحالية', AR(st.total)]
    ].map(function (r) { return '<li><b>' + r[0] + ':</b> ' + esc(r[1]) + '</li>'; }).join('');
    box.innerHTML =
      sec('تشكيلة اليوم (' + t.date + ')', '<ol>' + list(t, t.games) + '</ol>') +
      sec('تشكيلة الغد (' + tomorrow.date + ')', '<ol>' + list(t, tomorrow.games) + '</ol><div style="opacity:.7;font-size:12.5px">محسوبة بنفس المحرك الحتمي: لا تتغير إلا بإضافة/تعطيل ألعاب قبل منتصف الليل.</div>') +
      sec('الدورة الحالية رقم ' + AR(st.cycle + 1), '<div>اليوم ' + AR(st.dayInCycle) + ' — ظهر ' + AR(st.used) + ' من ' + AR(st.total) + '، متبقٍ ' + AR(st.remaining) + '</div>') +
      sec('الألعاب المستخدمة في الدورة', '<ul>' + list(t, st.usedIds) + '</ul>') +
      sec('الألعاب المتبقية في الدورة', '<ul>' + list(t, st.remainingIds) + '</ul>') +
      sec('ألعاب جديدة مكتشفة تلقائياً (لم تكن عند الإطلاق)', '<ul>' + list(t, discovered) + '</ul>') +
      sec('ألعاب مؤجلة (تحت الصيانة)', '<ul>' + list(t, off) + '</ul>' + (t.deferred.length ? '<div>أُجّلت اليوم: ' + t.deferred.map(function (i) { return esc(i); }).join('، ') + '</div>' : '')) +
      sec('الجلسات النشطة', s && s.active ? '<div>جلسة على هذا الجهاز: المرحلة ' + AR(s.stage + 1) + ' (' + esc(s.phase) + ') — ' + AR(Object.keys(s.players).length) + ' مشارك مسجَّل</div>' : '<div style="opacity:.7">لا جلسة على هذا الجهاز. (الجلسات مخزّنة محلياً على جهاز الستريمر ولا تُرسَل لقاعدة البيانات، فلا مراقبة عن بُعد.)</div>') +
      sec('سجل التشكيلات (آخر ' + AR(hist.length) + ' يوماً)', '<ul>' + hist.reverse().map(function (h) { return '<li><b>' + h.date + '</b>: ' + h.games.map(function (i) { return esc(t.meta(i).name); }).join(' · ') + '</li>'; }).join('') + '</ul>') +
      sec('صحة النظام', '<ul>' + health + '</ul>');
  };
})();
