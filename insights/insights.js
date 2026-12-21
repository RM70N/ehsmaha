/* مركز إحصائيات الستريمر — الواجهة (تُحمَّل عند فتح /insights فقط). تصميم streamer-insights.html المعتمد مربوط بالبيانات الحقيقية.
   المصدر الوحيد: جلسات المستخدم نفسه في RTDB (استعلام uid تسمح به القواعد) عبر EhsInsightsCore (normalizeAll/select/aggregate/sessionsCsv/roundsCsv).
   لا بيانات وهمية: ما لا يُقاس يُعرض «غير متاح». */
(function () {
  'use strict';
  var Core = window.EhsInsightsCore, host = document.getElementById('pg-insights');
  if (!Core || !host || window.EhsInsights) return;
  var AR = function (n, d) { return Number(n).toLocaleString('ar-EG', d == null ? {} : { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var ESC = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (s, r) { return (r || host).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || host).querySelectorAll(s)); };
  var reduced = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var toast = function (m) { try { window.toast(m); } catch (e) {} };
  var RANGES = [['current', 'الجلسة الحالية'], ['last', 'آخر جلسة'], ['today', 'اليوم'], ['7d', 'آخر 7 أيام'], ['30d', 'آخر 30 يوماً'], ['custom', 'فترة مخصصة']];
  var S = { range: '7d', custom: { from: '', to: '' }, all: null, loading: false, err: '', uid: null, day: null, open: {} };
  var cacheKey = function (uid) { return 'ehs_ix_' + uid; };
  var TZ = 3 * 36e5, WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MO = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var ymd = function (ms) { return new Date(ms + TZ).toISOString().slice(0, 10); };
  var hm = function (ms) { return new Date(ms + TZ).toISOString().slice(11, 16); };
  var wd = function (ms) { return WD[new Date(ms + TZ).getUTCDay()]; };
  var longDate = function (ms) { var d = new Date(ms + TZ); return AR(d.getUTCDate()) + ' ' + MO[d.getUTCMonth()]; };
  var dayMs = function (day) { return Date.parse(day + 'T12:00:00+03:00'); };
  var minsTxt = function (ms) { return ms == null ? null : (ms < 6e4 ? AR(Math.round(ms / 1000)) + ' ث' : AR(Math.round(ms / 6000) / 10) + ' د'); };
  var NA = 'غير متاح';
  var STL = { live: 'جارية', ended: 'منتهية', lost: 'انقطعت', complete: 'مكتملة', running: 'جارية', stopped: 'متوقفة' };

  /* ---------- الأغلفة (نفس منطق قوائم التشغيل: صورة الرئيسية الفعلية أو تكوين من أيقونة اللعبة) ---------- */
  var CAT_HUE = { mix: '#8B5CF6', '3d': '#22D3EE', chat: '#A78BFF', luck: '#F59E0B', guess: '#34D399', teams: '#22D3EE' };
  function regOf(tag) { try { return (window.EhsMix.today().registry || []).filter(function (g) { return g.id === tag; })[0]; } catch (e) { return null; } }
  function coverHTML(tag) {
    var g = regOf(tag), ic = document.querySelector('#pg-home .hlob-registry .gcard[data-tag="' + String(tag).replace(/"/g, '') + '"] .gcard-icon svg'), svg = ic ? ic.outerHTML : '';
    var real = window.EH_HOME_IMG && tag !== 'logo' && window.EH_HOME_IMG[tag], hue = CAT_HUE[g ? g.cat : 'chat'] || '#A78BFF', h = 0;
    for (var i = 0; i < tag.length; i++) h = (h * 17 + tag.charCodeAt(i)) % 360;
    if (real) return '<span class="gc real"><img src="' + real + '" alt="" draggable="false" loading="lazy"></span>';
    var rot = (h % 5) * 6 - 12, ox = (h % 7) * 5 - 15;
    return '<span class="gc" style="--hue:' + hue + ';--rot:' + rot + 'deg;--ox:' + ox + '%"><i class="gc-ic" aria-hidden="true">' + svg + '</i><i class="gc-ic2" aria-hidden="true">' + svg + '</i></span>';
  }

  /* ---------- أدوات ---------- */
  var IC = {
    sess: '<circle cx="12" cy="12" r="2.2"/><path d="M7.600 7.600a6.200 6.200 0 0 0 0 8.800M16.400 7.600a6.200 6.200 0 0 1 0 8.800M4.700 4.700a10.300 10.300 0 0 0 0 14.600M19.300 4.700a10.300 10.300 0 0 1 0 14.600"/>',
    rounds: '<path d="M6 21V4"/><path d="M6 5h11.500l-2.500 3.700 2.500 3.800H6"/>',
    peak: '<circle cx="12" cy="8.500" r="3.200"/><path d="M5.800 20.500a6.200 6.200 0 0 1 12.400 0"/><circle cx="4.500" cy="11" r="1.900"/><circle cx="19.500" cy="11" r="1.900"/>',
    avg: '<circle cx="9" cy="8" r="3"/><path d="M3.500 19.500a5.500 5.500 0 0 1 11 0"/><path d="M17.500 5v9m4-6v6"/>',
    dur: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4.200l2.700 1.600M9.500 3h5M12 3v3"/>',
    conn: '<path d="M4.500 10.500a10.500 10.500 0 0 1 15 0M7.500 13.700a6.200 6.200 0 0 1 9 0"/><circle cx="12" cy="18" r="1.300"/>',
    drop: '<path d="M9.500 14.500a3.800 3.800 0 0 0 5.400 0l2.600-2.600a3.800 3.800 0 0 0-5.400-5.400l-.9.900"/><path d="M14.500 9.500a3.800 3.800 0 0 0-5.400 0l-2.600 2.600a3.800 3.800 0 0 0 5.400 5.400l.9-.9"/><path d="M4 20 20 4" stroke-dasharray="2 3"/>',
    games: '<rect x="3" y="7" width="18" height="11.500" rx="4"/><path d="M8 10.500v4.500M5.800 12.700h4.400M15.700 11.600h.01M18 13.800h.01"/>',
    live: '<circle cx="12" cy="12" r="2.600"/><path d="M6.500 12a5.500 5.500 0 0 1 5.500-5.500M17.500 12a5.500 5.500 0 0 1-5.500 5.500"/>',
    ended: '<path d="M5 12.500 9.500 17 19 7.500"/>', lost: '<path d="M13 3 5 13.500h6L10 21l8-10.500h-6z"/>', complete: '<path d="M5 12.500 9.500 17 19 7.500"/>',
    stopped: '<path d="M9 6v12M15 6v12"/>', running: '<path d="M8 5.500 18.500 12 8 18.500z"/>',
    chev: '<path d="m6 9 6 6 6-6"/>', dl: '<path d="M12 4v11m-4.500-4.500L12 15l4.500-4.500M5 19.500h14"/>', empty: '<rect x="3.500" y="4" width="17" height="16" rx="3"/><path d="M7.500 15.500v-3M12 15.500v-7M16.500 15.500v-5"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>'
  };
  var svg = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>'; };
  var stPill = function (k) { return '<span class="st ' + k + '">' + svg(k) + STL[k] + '</span>'; };
  function countTo(el, to, o) {
    o = o || {}; var dec = o.dec || 0, suf = o.suf || '', dur = o.dur == null ? 800 : o.dur, from = el._cv != null ? el._cv : 0;
    cancelAnimationFrame(el._cr);
    var fmt = function (v) { return AR(v, dec) + suf; };
    if (reduced() || dur === 0 || from === to) { el._cv = to; el.textContent = fmt(to); return; }
    var t0 = performance.now();
    (function tick(now) {
      var p = Math.min(1, (now - t0) / dur), v = from + (to - from) * (1 - Math.pow(1 - p, 4));
      el._cv = v; el.textContent = fmt(dec ? v : Math.round(v));
      if (p < 1 && el.isConnected) el._cr = requestAnimationFrame(tick); else { el._cv = to; el.textContent = fmt(to); }
    })(t0);
  }

  /* ---------- الهيكل ---------- */
  host.className = 'page';
  host.innerHTML =
    '<div class="topbar"><div class="tb-start" aria-hidden="true"></div><button type="button" class="back" onclick="insightsBack()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>رجوع</button></div>' +
    '<main class="ix"><section class="hero" aria-labelledby="ttl"><canvas class="hero-fx" id="fx" aria-hidden="true"></canvas><div class="hero-grid" aria-hidden="true"></div><div class="hero-in">' +
    '<div class="hero-brand"><span class="emblem"><svg viewBox="0 0 96 96" aria-hidden="true"><circle class="em-o" cx="48" cy="48" r="45"/><circle class="em-i" cx="48" cy="48" r="38" stroke-dasharray="2 5"/></svg><img alt="شعار احسمها" src="/assets/branding/icon-96.png"></span>' +
    '<div class="hero-txt"><span class="kicker">احسمها · مركز التحليل</span><h1 id="ttl">إحصائياتي كستريمر</h1><p>أرقام حقيقية من جلساتك أنت فقط داخل احسمها: الجلسات والجولات والاتصال والألعاب. لا يراها غيرك.</p></div></div>' +
    '<div class="hero-me"><span class="me-av" id="meAv"></span><span class="me-t"><b id="meName">—</b><small>الستريمر</small></span></div></div></section>' +
    '<section class="range" aria-label="الفترة الزمنية"><div class="seg" id="seg" role="group" aria-label="الفترة الزمنية"><div class="seg-in" id="segIn"><i class="seg-th" id="segTh"></i></div></div>' +
    '<div class="custom" id="custom"><div class="custom-in"><label>من <input type="date" id="ix-from"></label><label>إلى <input type="date" id="ix-to"></label></div></div></section>' +
    '<div id="body" aria-live="polite"></div></main><div class="tip" id="tip" role="tooltip" hidden></div>';
  var body = $('#body'), tip = $('#tip'), mode = '', cur = null;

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

  function paintSeg() {
    var inn = $('#segIn'); $$('button', inn).forEach(function (b) { b.remove(); });
    RANGES.forEach(function (r) { var b = document.createElement('button'); b.type = 'button'; b.dataset.r = r[0]; b.textContent = r[1]; b.setAttribute('aria-pressed', S.range === r[0]); inn.appendChild(b); });
    moveThumb(true); $('#custom').classList.toggle('on', S.range === 'custom');
  }
  function moveThumb(instant) {
    var b = $('#segIn button[aria-pressed=true]'), th = $('#segTh'); if (!b || !host.classList.contains('active')) return;
    if (instant) th.style.transition = 'none';
    th.style.width = b.offsetWidth + 'px'; th.style.transform = 'translateX(' + b.offsetLeft + 'px)';
    if (instant) { void th.offsetWidth; th.style.transition = ''; }
    try { b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: instant || reduced() ? 'auto' : 'smooth' }); } catch (e) {}
  }

  function buildFull() {
    mode = 'full';
    body.innerHTML =
      '<div class="kpis" id="kpis">' +
      '<article class="k k-peak" data-k="peak" style="--i:0"><span class="tag">الأعلى في لعبة واحدة</span><svg class="rings" viewBox="0 0 320 320" aria-hidden="true"><circle cx="160" cy="160" r="150"/><circle cx="160" cy="160" r="110"/><circle cx="160" cy="160" r="70"/></svg><div class="kh">' + svg('peak') + 'ذروة المشاركين</div><div><div class="kv tn">—</div><p class="ks"></p></div></article>' +
      '<article class="k k-conn" data-k="conn" style="--i:1"><div class="kh">' + svg('conn') + 'نجاح الاتصال</div><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="tr" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52"/></svg><div class="ring-v tn kv">—</div></div><p class="ks" style="text-align:center"></p></article>' +
      '<article class="k k-sess" data-k="sess" style="--i:2"><div class="kh">' + svg('sess') + 'جلسات اللعب</div><div class="kv tn">—</div><div class="split" aria-hidden="true"><i style="background:var(--v2)"></i><i style="background:var(--bad)"></i><i style="background:var(--ok)"></i></div><div class="legend" id="sessLg"></div></article>' +
      '<article class="k k-rounds" data-k="rounds" style="--i:3"><div class="kh">' + svg('rounds') + 'الجولات</div><div class="kv tn">—</div><div class="split" aria-hidden="true"><i style="background:var(--ok)"></i><i style="background:var(--warn)"></i></div><div class="legend" id="rndLg"></div></article>' +
      '<article class="k k-avg" data-k="avg" style="--i:4"><div class="kh">' + svg('avg') + 'متوسط المشاركين</div><div class="kv tn">—</div><p class="ks"></p></article>' +
      '<article class="k k-dur" data-k="dur" style="--i:5"><div class="kh">' + svg('dur') + 'متوسط مدة الجولة</div><div class="kv tn">—</div><p class="ks"></p></article>' +
      '<article class="k k-drop" data-k="drop" style="--i:6"><div class="kh">' + svg('drop') + 'مرات انقطاع الاتصال</div><div class="kv tn">—</div><p class="ks">انتقال من «متصل» إلى غيره</p></article>' +
      '<article class="k k-games" data-k="games" style="--i:7"><div class="kh">' + svg('games') + 'ألعاب مختلفة شغّلتها</div><div class="kv tn">—</div><p class="ks"></p></article></div>' +
      '<section class="panel" id="pChart" aria-labelledby="hChart"></section>' +
      '<section class="panel" id="pGames" aria-labelledby="hGames" style="animation-delay:.55s"></section>' +
      '<section class="panel" id="pSess" aria-labelledby="hSess" style="animation-delay:.65s"></section>' +
      '<section class="notes" id="notes"></section>';
    $('#notes').innerHTML = '<h3>كيف تُقرأ الأرقام</h3><ul>' +
      '<li>«المشاركون» هم اللاعبون المنضمون للعبة داخل احسمها، وليسوا مشاهدي البث (لا نستطيع قياس كل المشاهدين).</li>' +
      '<li>ذروة ومتوسط المشاركين وعدد مشاركي كل جولة يُسجَّلان من هذا الإصدار فصاعداً؛ الجلسات الأقدم تعرضها «غير متاح» ولا نقدّرها.</li>' +
      '<li>نجاح الاتصال = محاولات الاتصال التي وصلت إلى «متصل». الانقطاع = خروج الاتصال من «متصل».</li>' +
      '<li>الجلسة «انقطعت» إذا أُغلق المتصفح أو انقطعت الشبكة قبل إنهائها بشكل سليم.</li>' +
      '<li>لا تظهر هنا بعد (لأنها غير مسجّلة): المشاركون الفريدون والجدد والعائدون، تقييم الألعاب، أعطال اللعبة، والجولات المستعادة بعد الانقطاع.</li>' +
      '<li>تُحفظ الجلسات ' + AR(Core.RETENTION_DAYS) + ' يوماً ولا يُخزَّن نص الشات أو هويات المشاركين في هذه الإحصائيات.</li></ul>';
  }
  function buildState(kind, msg, sub, retry) {
    mode = kind;
    body.innerHTML = kind === 'load' ? '<div class="load"><div class="sk"></div><div class="sk" style="height:260px"></div></div>' :
      '<div class="empty swap"><svg viewBox="0 0 24 24">' + IC.empty + '</svg><h3>' + msg + '</h3><p>' + sub + '</p>' + (retry ? '<button type="button" class="btn pri" id="ix-retry">إعادة المحاولة</button>' : '') + '</div>';
  }

  function setK(key, o) {
    var el = $('.k[data-k=' + key + ']'); if (!el) return;
    var kv = $('.kv', el), na = o.val == null; el.classList.toggle('na', na);
    if (na) { cancelAnimationFrame(kv._cr); kv._cv = null; kv.textContent = NA; } else countTo(kv, o.val, { dec: o.dec || 0, suf: o.suf || '', dur: 850 });
    var ks = $('.ks', el); if (ks && o.sub != null) ks.textContent = o.sub;
  }
  function setSplit(sel, parts, total) { var is = $$('i', $(sel)); parts.forEach(function (v, i) { is[i].style.width = total ? (v / total * 100) + '%' : '0%'; }); }
  function paintKpis(A) {
    var succ = A.conn.successRate == null ? null : Math.round(A.conn.successRate * 100);
    setK('peak', { val: A.peak, sub: A.peak == null ? 'لم تُسجَّل بعد في هذه الجلسات' : 'أعلى عدد مشاركين في لعبة واحدة' });
    setK('avg', { val: A.avgParts, dec: 1, sub: A.avgParts == null ? '' : 'من ' + AR(A.partsCover) + ' جلسة فيها بيانات' });
    setK('dur', { val: A.avgRoundMs == null ? null : Math.round(A.avgRoundMs / 6000) / 10, dec: 1, suf: ' د', sub: A.avgRoundMs == null ? '' : 'للجولات المكتملة (' + AR(A.roundMsN) + ')' });
    setK('drop', { val: A.conn.drops });
    setK('games', { val: A.games.length, sub: A.games.length ? 'الأكثر تشغيلاً: ' + (A.games[0].name || A.games[0].tag) : '' });
    setK('sess', { val: A.sessions }); setK('rounds', { val: A.rounds });
    setSplit('.k-sess .split', [A.completed, A.lost, A.live], A.sessions);
    $('#sessLg').innerHTML = '<span><i style="background:var(--v2)"></i>' + AR(A.completed) + ' منتهية</span><span><i style="background:var(--bad)"></i>' + AR(A.lost) + ' انقطعت</span>' + (A.live ? '<span><i style="background:var(--ok)"></i>' + AR(A.live) + ' جارية</span>' : '');
    setSplit('.k-rounds .split', [A.roundsDone, A.rounds - A.roundsDone], A.rounds);
    $('#rndLg').innerHTML = '<span><i style="background:var(--ok)"></i>' + AR(A.roundsDone) + ' مكتملة</span>' + (A.rounds - A.roundsDone ? '<span><i style="background:var(--warn)"></i>' + AR(A.rounds - A.roundsDone) + ' غير مكتملة</span>' : '');
    var ck = $('.k-conn'), rv = $('.ring-v', ck), fg = $('.fg', ck);
    ck.classList.toggle('na', succ == null);
    if (succ == null) { cancelAnimationFrame(rv._cr); rv._cv = null; rv.textContent = NA; rv.style.fontSize = '20px'; rv.style.color = 'var(--mut)'; fg.style.strokeDashoffset = 326.7; $('.ks', ck).textContent = ''; }
    else { rv.style.fontSize = ''; rv.style.color = ''; countTo(rv, succ, { suf: '٪', dur: 1000 }); fg.classList.toggle('warn', succ < 70); fg.style.strokeDashoffset = 326.7 * (1 - succ / 100); $('.ks', ck).textContent = AR(A.conn.ok) + ' من ' + AR(A.conn.attempts) + ' محاولة وصلت لحالة «متصل»'; }
  }

  /* المخطط الزمني: الأيام وجلساتها من نفس بيانات Core.select (يوم الرياض) */
  var prevH = {};
  function niceTop(m) { return m <= 4 ? 4 : m <= 8 ? 8 : Math.ceil(m / 4) * 4; }
  function daysOf(sel, A) {
    var by = {}; sel.forEach(function (s) { var d = ymd(s.start); (by[d] = by[d] || []).push(s); });
    return A.perDay.map(function (d) { return { day: d.day, ms: dayMs(d.day), rounds: d.rounds, sessions: by[d.day] || [] }; });
  }
  function paintChart(A, pd) {
    var top = niceTop(Math.max.apply(null, pd.map(function (d) { return d.rounds; }).concat([1])));
    if (!S.day || !pd.some(function (d) { return d.day === S.day; })) S.day = pd.length ? pd[pd.length - 1].day : null;
    var many = pd.length > 12, h = '<div class="ph"><h2 id="hChart">الجولات حسب اليوم</h2><small>بتوقيت السعودية</small></div><div class="tl"><div><div class="plot"><div class="yax">';
    for (var i = 0; i <= 4; i++) h += '<span style="bottom:' + (i * 25) + '%">' + AR(top / 4 * i) + '</span>';
    h += '</div><div class="area">';
    for (i = 1; i <= 4; i++) h += '<i class="gl" style="bottom:' + (i * 25) + '%"></i>';
    h += '<div class="bars" id="bars">' + pd.map(function (d) {
      return '<div class="bar' + (d.day === S.day ? ' sel' : '') + '" data-day="' + d.day + '"><span class="col" style="height:' + (prevH[d.day] || 0) + '%" data-h="' + (d.rounds / top * 100) + '"><span class="val tn">' + AR(d.rounds) + '</span></span><button type="button" aria-label="' + wd(d.ms) + ' ' + longDate(d.ms) + ': ' + AR(d.rounds) + ' جولة في ' + AR(d.sessions.length) + ' جلسة"></button></div>';
    }).join('') + '</div></div><div class="xax">' + pd.map(function (d, k) {
      var show = !many || k % 2 === 0;
      return '<div class="xl' + (d.day === S.day ? ' sel' : '') + '" data-day="' + d.day + '">' + (show ? '<b class="tn">' + AR(+d.day.slice(8)) + '/' + AR(+d.day.slice(5, 7)) + '</b><span class="wd">' + wd(d.ms) + '</span>' : '') + '</div>';
    }).join('') + '</div></div><p class="tz">' + svg('clock').replace('<svg', '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"') + 'المحور الزمني بتوقيت السعودية (UTC+3)</p></div><aside class="detail" id="detail" aria-live="polite"></aside></div>';
    var p = $('#pChart'); p.innerHTML = h; p.classList.toggle('noanim', !!p._seen); p._seen = 1;
    prevH = {};
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      $$('#bars .col').forEach(function (c, k) { c.style.transitionDelay = (k * 45) + 'ms'; c.style.height = c.dataset.h + '%'; prevH[c.parentNode.dataset.day] = +c.dataset.h; c.parentNode.classList.add('in'); });
    }); });
    paintDetail(pd);
  }
  function paintDetail(pd) {
    var d = pd.filter(function (x) { return x.day === S.day; })[0], el = $('#detail'); if (!el || !d) return;
    el.innerHTML = '<div class="dd">' + wd(d.ms) + ' ' + longDate(d.ms) + '<small class="tn">' + d.day + '</small></div><div class="dm"><div><b class="tn">' + AR(d.rounds) + '</b><span>جولة</span></div><div><b class="tn">' + AR(d.sessions.length) + '</b><span>جلسة</span></div></div><ul class="dl">' + d.sessions.map(function (s) { return '<li><span class="tn">' + hm(s.start) + '</span><span>' + AR(s.nRounds) + ' جولة · ' + STL[s.state] + '</span></li>'; }).join('') + '</ul>';
    $$('#bars .bar').forEach(function (b) { b.classList.toggle('sel', b.dataset.day === S.day); });
    $$('.xl').forEach(function (b) { b.classList.toggle('sel', b.dataset.day === S.day); });
  }
  function paintGames(A) {
    var mx = Math.max.apply(null, A.games.map(function (g) { return g.rounds; }).concat([1]));
    $('#pGames').innerHTML = '<div class="ph"><h2 id="hGames">أداء الألعاب</h2><small>مرتّبة بعدد مرات التشغيل</small></div><div class="dos">' + A.games.map(function (g, i) {
      var p = Math.round((g.completion || 0) * 100), nm = g.name || g.tag;
      return '<article class="d" style="--i:' + i + '"><div class="d-top">' + coverHTML(g.tag) + '<span class="d-rk tn">' + AR(i + 1) + '</span><h3 class="d-nm">' + ESC(nm) + '</h3></div><div class="d-b">' +
        '<div class="dr"><span>الجولات</span><b class="tn">' + AR(g.rounds) + '</b><div class="share"><i data-w="' + (g.rounds / mx * 100) + '"></i></div></div>' +
        '<div class="dr"><span>إكمال الجولات</span><b class="tn">' + AR(p) + '٪</b><div class="pb"><i class="' + (p === 0 ? 'z' : '') + '" data-w="' + p + '"></i></div></div>' +
        '<div class="dr"><span>متوسط المشاركين</span>' + (g.avgParts == null ? '<b class="na">' + NA + '</b>' : '<b class="tn">' + AR(g.avgParts, g.avgParts % 1 ? 1 : 0) + '</b>') + (g.avgParts != null && g.partsN < g.rounds ? '<small>(من ' + AR(g.partsN) + ' جولة)</small>' : '') + '</div></div></article>';
    }).join('') + '</div>';
    requestAnimationFrame(function () { requestAnimationFrame(function () { $$('#pGames [data-w]').forEach(function (e) { e.style.width = e.dataset.w + '%'; }); }); });
  }
  function paintSessions(sel) {
    var lg = ['live', 'ended', 'lost', 'complete', 'stopped'].map(stPill).join('');
    $('#pSess').innerHTML = '<div class="ph"><h2 id="hSess">الجلسات</h2><small class="tn">' + AR(sel.length) + '</small><span class="sp"></span><button type="button" class="btn pri" id="ix-csv-all">' + svg('dl') + 'تنزيل جلسات الفترة CSV</button></div><div class="legend-s" aria-label="دليل الحالات">' + lg + '</div><div class="rail">' + sel.slice(0, 40).map(function (s, i) {
      var op = !!S.open[s.sid];
      return '<article class="ss' + (op ? ' open' : '') + '" data-s="' + s.state + '" data-sid="' + ESC(s.sid) + '" style="--i:' + i + '"><span class="node">' + svg(s.state) + '</span><button type="button" class="sh" aria-expanded="' + op + '"><span class="sd"><b>' + wd(s.start) + ' ' + longDate(s.start) + '</b><span>' + ESC(Core.iso(s.start)) + '</span></span>' + stPill(s.state) +
        '<span class="sm"><span class="mc"><b class="tn">' + AR(s.nRounds) + '</b> جولة</span>' + (s.durMs ? '<span class="mc"><b class="tn">' + minsTxt(s.durMs) + '</b> مدة</span>' : '') + (s.peak != null ? '<span class="mc">ذروة <b class="tn">' + AR(s.peak) + '</b></span>' : '') + '</span><span class="chev">' + svg('chev') + '</span></button>' +
        '<div class="sx"><div class="sx-in"><div class="sx-p"><div class="rs">' + (s.rounds.length ? s.rounds.map(function (r, j) {
          return '<div class="rc" style="--j:' + j + '">' + coverHTML(r.game) + '<div class="rc-t"><b>' + ESC(r.name || r.game) + '</b><div class="rc-m">' + stPill(r.state) + '</div><div class="rc-m"><span>المدة <b class="tn">' + (r.ms == null ? '—' : minsTxt(r.ms)) + '</b></span><span>المشاركون <b class="tn">' + (r.parts == null ? '—' : AR(r.parts)) + '</b></span></div></div></div>';
        }).join('') : '<p class="ks">لا جولات مسجّلة في هذه الجلسة.</p>') + '</div><div><button type="button" class="btn gh" data-csv="round" data-sid="' + ESC(s.sid) + '">' + svg('dl') + 'تنزيل تقرير الجلسة CSV</button></div></div></div></div></article>';
    }).join('') + '</div>';
  }

  /* ---------- الرسم الرئيسي ---------- */
  function paint() {
    if (S.loading) { if (mode !== 'load') buildState('load'); return; }
    if (S.err) { buildState('err', ESC(S.err), 'تحقق من اتصالك ثم أعد المحاولة.', true); return; }
    var all = S.all || [];
    if (!all.length) { buildState('empty', 'ما عندك جلسات مسجّلة بعد.', 'ابدأ بثاً وشغّل لعبة، وتظهر هنا جلساتك وجولاتك تلقائياً. تُحفظ الجلسات ' + AR(Core.RETENTION_DAYS) + ' يوماً.'); return; }
    var sel = Core.select(all, S.range, Date.now(), S.custom), A = Core.aggregate(sel); cur = { sel: sel, A: A };
    if (!sel.length) { buildState('empty', S.range === 'current' ? 'لا توجد جلسة جارية الآن.' : 'لا توجد جلسات في هذه الفترة.', 'جرّب فترة أطول من الأعلى.'); return; }
    var first = mode !== 'full'; if (first) buildFull();
    var pd = daysOf(sel, A); cur.pd = pd;
    paintKpis(A); paintChart(A, pd); paintGames(A); paintSessions(sel);
    if (!first) { ['#pGames', '#pSess'].forEach(function (s) { var e = $(s); e.classList.remove('swap'); void e.offsetWidth; e.classList.add('swap'); e.style.animation = 'ixa-swap .45s var(--ease)'; e.style.opacity = 1; e.style.transform = 'none'; }); }
    $('#ttl').dataset.n = sel.length;
  }

  /* ---------- التفاعلات ---------- */
  var tipT;
  function showTip(bar) {
    if (!cur || !cur.pd) return; var d = bar.dataset.day, col = $('.col', bar).getBoundingClientRect(), x = cur.pd.filter(function (p) { return p.day === d; })[0]; if (!x) return;
    tip.innerHTML = '<b>' + wd(x.ms) + ' ' + longDate(x.ms) + '</b><span class="tn">' + AR(x.rounds) + ' جولة في ' + AR(x.sessions.length) + ' جلسة</span>';
    tip.hidden = false; var w = tip.offsetWidth / 2 + 8, cx = Math.min(Math.max(col.left + col.width / 2, w), innerWidth - w);
    tip.style.left = cx + 'px'; tip.style.top = Math.max(60, col.top - 12) + 'px';
  }
  var hideTip = function () { tip.hidden = true; };
  function download(name, text) {
    var b = new Blob([text], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    window.__ixLastCsv = text; toast('بدأ تنزيل الملف');
  }
  body.addEventListener('pointerover', function (e) { var b = e.target.closest('.bar'); if (b && e.pointerType === 'mouse') showTip(b); });
  body.addEventListener('pointerout', function (e) { if (e.target.closest('.bar') && e.pointerType === 'mouse') hideTip(); });
  body.addEventListener('focusin', function (e) { var b = e.target.closest('.bar'); if (b) showTip(b); });
  body.addEventListener('focusout', function (e) { if (e.target.closest('.bar')) hideTip(); });
  window.addEventListener('scroll', hideTip, { passive: true });
  body.addEventListener('click', function (e) {
    var bar = e.target.closest('.bar');
    if (bar) { S.day = bar.dataset.day; paintDetail(cur.pd); showTip(bar); clearTimeout(tipT); tipT = setTimeout(function () { if (!matchMedia('(hover:hover)').matches) hideTip(); }, 1800); return; }
    var xl = e.target.closest('.xl'); if (xl && xl.dataset.day) { S.day = xl.dataset.day; paintDetail(cur.pd); return; }
    var sh = e.target.closest('.sh');
    if (sh) { var ss = sh.parentNode, o = !ss.classList.contains('open'); ss.classList.toggle('open', o); sh.setAttribute('aria-expanded', o); S.open[ss.dataset.sid] = o; return; }
    var c = e.target.closest('[data-csv]');
    if (c) { var s = (S.all || []).filter(function (x) { return x.sid === c.dataset.sid; })[0]; if (s) download('احسمها-جلسة-' + Core.iso(s.start).replace(/[: ]/g, '-') + '.csv', Core.roundsCsv(s)); return; }
    if (e.target.closest('#ix-csv-all')) { download('احسمها-جلسات-' + S.range + '.csv', Core.sessionsCsv(Core.select(S.all || [], S.range, Date.now(), S.custom))); return; }
    if (e.target.closest('#ix-retry')) open(true);
  });
  $('#segIn').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    S.range = b.dataset.r; $$('#segIn button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    $('#custom').classList.toggle('on', S.range === 'custom'); moveThumb(false); paint();
  });
  host.addEventListener('change', function (e) {
    if (e.target.id === 'ix-from' || e.target.id === 'ix-to') { S.custom = { from: $('#ix-from').value, to: $('#ix-to').value }; paint(); }
  });
  window.addEventListener('resize', function () { if (host.classList.contains('active')) moveThumb(true); });

  /* ---------- خلفية الهيدر (Canvas): تتوقف خارج الصفحة/الشاشة وعند إخفاء التبويب ---------- */
  var FX = { run: false, raf: 0, vis: true, off: 0, last: 0, W: 0, H: 0, L: [], io: null };
  function fxSize() {
    var c = $('#fx'), x = c.getContext('2d'), DPR = Math.min(devicePixelRatio || 1, 2), r = c.parentNode.getBoundingClientRect(); FX.W = r.width; FX.H = r.height;
    if (!FX.W) return; c.width = FX.W * DPR; c.height = FX.H * DPR; x.setTransform(DPR, 0, 0, DPR, 0, 0); FX.L = [];
    var n = FX.W < 600 ? 5 : 8; for (var k = 0; k < n; k++) { var s = [], v = .5; for (var i = 0; i < 260; i++) { v = Math.max(.08, Math.min(.92, v + (Math.random() - .5) * .34)); s.push(v); } FX.L.push({ s: s, y: FX.H * (.1 + .8 * k / (n - 1)), a: 14 + Math.random() * 16, sp: .25 + Math.random() * .5 }); }
    fxDraw();
  }
  function fxDraw() {
    var c = $('#fx'), x = c.getContext('2d'), W = FX.W, H = FX.H; x.clearRect(0, 0, W, H);
    FX.L.forEach(function (l, k) {
      var step = 14, o = FX.off * l.sp, i0 = Math.floor(o / step), fr = o % step;
      x.beginPath(); var g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(167,139,255,0)'); g.addColorStop(.35, 'rgba(167,139,255,.34)'); g.addColorStop(.85, 'rgba(124,58,237,.55)'); g.addColorStop(1, 'rgba(167,139,255,0)'); x.strokeStyle = g; x.lineWidth = 1;
      var py = 0;
      for (var i = 0, xx = -fr; xx < W + step; i++, xx += step) { var v = l.s[(i0 + i) % l.s.length], y = l.y - (v - .5) * l.a * 2; if (!i) x.moveTo(xx, y); else { x.lineTo(xx, py); x.lineTo(xx, y); } py = y; }
      x.stroke();
      if (k % 3 === 0) { x.fillStyle = 'rgba(237,233,255,.85)'; x.beginPath(); x.arc(W * .85, py, 2.2, 0, 7); x.fill(); }
    });
  }
  function fxLoop(t) {
    if (!FX.run || !FX.vis || document.hidden || !host.classList.contains('active')) { FX.raf = 0; return; }
    FX.raf = requestAnimationFrame(fxLoop); if (t - FX.last < 40) return; FX.last = t; FX.off += .55; fxDraw();
  }
  function fxStart() {
    fxSize(); if (reduced()) return; FX.run = true;
    if (!FX.io) { FX.io = new IntersectionObserver(function (en) { FX.vis = en[0].isIntersecting; if (FX.vis && FX.run && !FX.raf) FX.raf = requestAnimationFrame(fxLoop); }, { threshold: 0 }); FX.io.observe($('#fx')); }
    if (!FX.raf) FX.raf = requestAnimationFrame(fxLoop);
  }
  function fxStop() { FX.run = false; if (FX.raf) cancelAnimationFrame(FX.raf); FX.raf = 0; }
  window.addEventListener('resize', function () { if (host.classList.contains('active')) fxSize(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && FX.run && !FX.raf) FX.raf = requestAnimationFrame(fxLoop); });
  /* يوقف المؤثرات عند مغادرة الصفحة */
  new MutationObserver(function () { if (!host.classList.contains('active')) { fxStop(); hideTip(); } }).observe(host, { attributes: true, attributeFilter: ['class'] });

  function paintMe() {
    var name = (typeof currentUsername !== 'undefined' && currentUsername) ? currentUsername : '—';
    $('#meName').textContent = name;
    var av = $('#meAv'); if (typeof window.playerAvatarRender === 'function') window.playerAvatarRender(av, name !== '—' ? name : ''); else av.textContent = name.charAt(0).toUpperCase();
  }

  function open(force) {
    var uid = uidNow();
    if (S.uid !== uid) { S.uid = uid; S.all = null; S.day = null; S.open = {}; S.range = '7d'; S.custom = { from: '', to: '' }; mode = ''; cur = null; }   // تبديل الحساب: لا نُبقي بيانات الحساب السابق
    paintMe(); paintSeg(); S.loading = true; S.err = ''; mode = ''; paint(); fxStart();
    var t0 = Date.now();
    return load(force).then(function (raw) { S.all = Core.normalizeAll(raw || {}, Date.now()); S.loading = false; mode = ''; paint(); moveThumb(true); })
      .catch(function (e) { S.loading = false; S.err = 'تعذّر تحميل الإحصائيات.'; paint(); try { window.EhsHealth && window.EhsHealth.warn('insights_load_failed', String(e && e.code || e && e.message || e).slice(0, 80)); } catch (x) {} });
  }
  window.EhsInsights = { open: open, state: S, fx: FX };
})();
