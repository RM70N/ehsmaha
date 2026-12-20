/* مركز إحصائيات الستريمر — الواجهة (تُحمَّل عند فتح /insights فقط). تعتمد على insights-core.js.
   المصدر الوحيد: جلسات المستخدم نفسه في RTDB (استعلام uid تسمح به القواعد). لا بيانات وهمية: ما لا يُقاس يُعرض «غير متاح». */
(function () {
  'use strict';
  var Core = window.EhsInsightsCore, host = document.getElementById('pg-insights');
  if (!Core || !host || window.EhsInsights) return;
  var ar = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var RANGES = [['current', 'الجلسة الحالية'], ['last', 'آخر جلسة'], ['today', 'اليوم'], ['7d', 'آخر 7 أيام'], ['30d', 'آخر 30 يوماً'], ['custom', 'فترة مخصصة']];
  var S = { range: '7d', custom: { from: '', to: '' }, all: null, loading: false, err: '' };
  var cacheKey = function (uid) { return 'ehs_ix_' + uid; };

  host.className = 'page eh-progression';
  host.innerHTML =
    '<div class="eh-wrap"><button type="button" class="eh-back" onclick="insightsBack()"><svg class="ic ic-back" viewBox="0 0 24 24" aria-hidden="true" style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>رجوع</button>' +
    '<header class="ix-hero"><h1>إحصائياتي كستريمر</h1><p>أرقام حقيقية من جلساتك أنت فقط داخل احسمها: الجلسات والجولات والاتصال والألعاب. لا يراها غيرك.</p></header>' +
    '<div class="ix-tabs" id="ix-tabs" role="group" aria-label="الفترة الزمنية"></div>' +
    '<div class="ix-custom" id="ix-custom" hidden><label>من <input type="date" id="ix-from"></label><label>إلى <input type="date" id="ix-to"></label></div>' +
    '<div id="ix-body" aria-live="polite"></div></div>';

  function uidNow() { try { var f = window.__fb; return f && f.auth && f.auth.currentUser ? f.auth.currentUser.uid : null; } catch (e) { return null; } }

  /* قراءة جلسات المستخدم: استعلام واحد بحد 60 جلسة، مخزَّن 5 دقائق لعدم تكرار القراءات */
  function load(force) {
    var uid = uidNow(); if (!uid || !window.__fb) return Promise.resolve(null);
    if (!force) { try { var c = JSON.parse(sessionStorage.getItem(cacheKey(uid))); if (c && Date.now() - c.at < 300000) return Promise.resolve(c.data); } catch (e) {} }
    var f = window.__fb, q = f.rtdbQuery(f.rtdbRef(f.rtdb, 'opsSessions'), f.rtdbOrderByChild('uid'), f.rtdbEqualTo(uid), f.rtdbLimitToLast(60));
    return f.rtdbGet(q).then(function (sn) {
      var v = (sn && sn.val && sn.val()) || {};
      try { sessionStorage.setItem(cacheKey(uid), JSON.stringify({ at: Date.now(), data: v })); } catch (e) {}
      return v;
    });
  }

  function kpi(i, label, value, sub, na) { return '<div class="ix-kpi' + (na ? ' na' : '') + '" style="--i:' + i + '"><b>' + value + '</b><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; }
  var pct = function (x) { return x == null ? null : Math.round(x * 100); };
  var mins = function (ms) { return ms == null ? null : (ms < 60000 ? ar(Math.round(ms / 1000)) + ' ث' : ar(Math.round(ms / 6000) / 10) + ' د'); };
  var NA = 'غير متاح';

  function render() {
    var tabs = document.getElementById('ix-tabs'), body = document.getElementById('ix-body');
    tabs.innerHTML = RANGES.map(function (r) { return '<button type="button" class="ix-tab" data-r="' + r[0] + '" aria-pressed="' + (S.range === r[0]) + '">' + r[1] + '</button>'; }).join('');
    document.getElementById('ix-custom').hidden = S.range !== 'custom';
    if (S.loading) { body.innerHTML = '<div class="ix-load">جاري تحميل إحصائياتك…</div>'; return; }
    if (S.err) { body.innerHTML = '<div class="eh-state"><p>' + esc(S.err) + '</p><button type="button" class="ix-btn" id="ix-retry">إعادة المحاولة</button></div>'; return; }
    var list = S.all || [];
    if (!list.length) {
      body.innerHTML = '<div class="eh-state"><p>ما عندك جلسات مسجّلة بعد.</p><p class="ix-note">ابدأ بثاً وشغّل لعبة، وتظهر هنا جلساتك وجولاتك تلقائياً. تُحفظ الجلسات ' + ar(Core.RETENTION_DAYS) + ' يوماً.</p></div>'; return;
    }
    var sel = Core.select(list, S.range, Date.now(), S.custom), A = Core.aggregate(sel);
    if (!sel.length) {
      body.innerHTML = '<div class="eh-state"><p>' + (S.range === 'current' ? 'لا توجد جلسة جارية الآن.' : 'لا توجد جلسات في هذه الفترة.') + '</p><p class="ix-note">جرّب فترة أطول من الأعلى.</p></div>'; return;
    }
    var succ = pct(A.conn.successRate);
    var h = '<div class="ix-kpis">' +
      kpi(0, 'جلسات اللعب', ar(A.sessions), ar(A.completed) + ' منتهية · ' + ar(A.lost) + ' انقطعت' + (A.live ? ' · ' + ar(A.live) + ' جارية' : '')) +
      kpi(1, 'الجولات', ar(A.rounds), ar(A.roundsDone) + ' مكتملة') +
      kpi(2, 'ذروة المشاركين', A.peak == null ? NA : ar(A.peak), A.peak == null ? 'لم تُسجَّل بعد في هذه الجلسات' : 'أعلى عدد مشاركين في لعبة واحدة', A.peak == null) +
      kpi(3, 'متوسط المشاركين', A.avgParts == null ? NA : ar(A.avgParts), A.avgParts == null ? '' : 'من ' + ar(A.partsCover) + ' جلسة فيها بيانات', A.avgParts == null) +
      kpi(4, 'متوسط مدة الجولة', A.avgRoundMs == null ? NA : mins(A.avgRoundMs), A.avgRoundMs == null ? '' : 'للجولات المكتملة (' + ar(A.roundMsN) + ')', A.avgRoundMs == null) +
      kpi(5, 'نجاح الاتصال', succ == null ? NA : ar(succ) + '٪', succ == null ? '' : ar(A.conn.ok) + ' من ' + ar(A.conn.attempts) + ' محاولة وصلت لحالة «متصل»', succ == null) +
      kpi(6, 'مرات انقطاع الاتصال', ar(A.conn.drops), 'انتقال من «متصل» إلى غيره') +
      kpi(7, 'ألعاب مختلفة شغّلتها', ar(A.games.length), A.games.length ? 'الأكثر تشغيلاً: ' + esc(A.games[0].name || A.games[0].tag) : '') + '</div>';
    // مخطط يومي
    var mx = Math.max.apply(null, A.perDay.map(function (d) { return d.rounds; }).concat([1]));
    if (A.perDay.length > 1 || A.rounds) h += '<section class="ix-card"><h2>الجولات حسب اليوم <small>بتوقيت السعودية</small></h2><div class="ix-chart">' + A.perDay.map(function (d) { return '<div class="ix-bar" title="' + esc(d.day) + ': ' + ar(d.rounds) + ' جولة في ' + ar(d.sessions) + ' جلسة"><i data-h="' + Math.max(4, Math.round(d.rounds / mx * 100)) + '"></i><em>' + ar(d.rounds) + '</em><small>' + esc(d.day.slice(5)) + '</small></div>'; }).join('') + '</div></section>';
    // الألعاب
    if (A.games.length) h += '<section class="ix-card"><h2>الألعاب <small>مرتّبة بعدد مرات التشغيل</small></h2><table><thead><tr><th>اللعبة</th><th>الجولات</th><th>إكمال الجولات</th><th>متوسط المشاركين</th></tr></thead><tbody>' + A.games.map(function (g) {
      var p = pct(g.completion); return '<tr><td>' + esc(g.name || g.tag) + '</td><td>' + ar(g.rounds) + '</td><td><span class="ix-pct">' + ar(p) + '٪</span><span class="ix-prog"><i data-w="' + p + '"></i></span></td><td>' + (g.avgParts == null ? NA : ar(g.avgParts) + (g.partsN < g.rounds ? ' <small class="ix-note">(من ' + ar(g.partsN) + ' جولة)</small>' : '')) + '</td></tr>'; }).join('') + '</tbody></table></section>';
    // الجلسات
    h += '<section class="ix-card"><h2>الجلسات <small>' + ar(sel.length) + '</small></h2><div class="ix-sess">' + sel.slice(0, 40).map(function (s, i) {
      var stl = { ended: 'منتهية', lost: 'انقطعت', live: 'جارية' }[s.state];
      return '<details data-sid="' + esc(s.sid) + '"><summary>' + esc(Core.iso(s.start)) + ' <span class="st ' + s.state + '">' + stl + '</span><span class="m">' + ar(s.nRounds) + ' جولة' + (s.durMs ? ' · ' + mins(s.durMs) : '') + (s.peak != null ? ' · ذروة ' + ar(s.peak) : '') + '</span></summary><div class="ix-det">' +
        (s.rounds.length ? '<table><thead><tr><th>اللعبة</th><th>المدة</th><th>الحالة</th><th>المشاركون</th></tr></thead><tbody>' + s.rounds.map(function (r) { return '<tr><td>' + esc(r.name) + '</td><td>' + (r.ms == null ? '—' : mins(r.ms)) + '</td><td>' + (r.state === 'complete' ? 'مكتملة' : r.state === 'running' ? 'جارية' : 'متوقفة') + '</td><td>' + (r.parts == null ? '—' : ar(r.parts)) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="ix-note">لا جولات مسجّلة في هذه الجلسة.</p>') +
        '<div><button type="button" class="ix-btn ghost" data-csv="round" data-sid="' + esc(s.sid) + '">تنزيل تقرير الجلسة CSV</button></div></div></details>'; }).join('') + '</div>' +
      '<p style="margin-top:12px"><button type="button" class="ix-btn" id="ix-csv-all">تنزيل جلسات الفترة CSV</button></p></section>';
    h += '<section class="ix-note"><b>كيف تُقرأ الأرقام</b><ul>' +
      '<li>«المشاركون» هم اللاعبون المنضمون للعبة داخل احسمها، وليسوا مشاهدي البث (لا نستطيع قياس كل المشاهدين).</li>' +
      '<li>ذروة ومتوسط المشاركين وعدد مشاركي كل جولة يُسجَّلان من هذا الإصدار فصاعداً؛ الجلسات الأقدم تعرضها «غير متاح» ولا نقدّرها.</li>' +
      '<li>نجاح الاتصال = محاولات الاتصال التي وصلت إلى «متصل». الانقطاع = خروج الاتصال من «متصل».</li>' +
      '<li>الجلسة «انقطعت» إذا أُغلق المتصفح أو انقطعت الشبكة قبل إنهائها بشكل سليم.</li>' +
      '<li>لا تظهر هنا بعد (لأنها غير مسجّلة): المشاركون الفريدون والجدد والعائدون، تقييم الألعاب، أعطال اللعبة، والجولات المستعادة بعد الانقطاع.</li>' +
      '<li>تُحفظ الجلسات ' + ar(Core.RETENTION_DAYS) + ' يوماً ولا يُخزَّن نص الشات أو هويات المشاركين في هذه الإحصائيات.</li></ul></section>';
    body.innerHTML = h;
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      body.querySelectorAll('.ix-bar i').forEach(function (e) { e.style.height = e.dataset.h + '%'; });
      body.querySelectorAll('.ix-prog i').forEach(function (e) { e.style.width = e.dataset.w + '%'; });
    }); });
  }

  function download(name, text) {
    var b = new Blob([text], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    window.__ixLastCsv = text;
  }
  host.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.r) { S.range = t.dataset.r; render(); }
    else if (t.id === 'ix-retry') open(true);
    else if (t.id === 'ix-csv-all') download('احسمها-جلسات-' + S.range + '.csv', Core.sessionsCsv(Core.select(S.all || [], S.range, Date.now(), S.custom)));
    else if (t.dataset.csv === 'round') { var s = (S.all || []).filter(function (x) { return x.sid === t.dataset.sid; })[0]; if (s) download('احسمها-جلسة-' + Core.iso(s.start).replace(/[: ]/g, '-') + '.csv', Core.roundsCsv(s)); }
  });
  host.addEventListener('change', function (e) {
    if (e.target.id === 'ix-from' || e.target.id === 'ix-to') { S.custom = { from: document.getElementById('ix-from').value, to: document.getElementById('ix-to').value }; render(); }
  });

  function open(force) {
    S.loading = true; S.err = ''; render();
    load(force).then(function (raw) { S.all = Core.normalizeAll(raw || {}, Date.now()); S.loading = false; render(); })
      .catch(function (e) { S.loading = false; S.err = 'تعذّر تحميل الإحصائيات. تحقق من اتصالك وأعد المحاولة.'; render(); try { window.EhsHealth && window.EhsHealth.warn('insights_load_failed', String(e && e.code || e)); } catch (x) {} });
  }
  window.EhsInsights = { open: open, state: S };
})();
