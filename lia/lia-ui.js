/* LIA ON TOP — الواجهة (تُحمَّل فقط بعد موافقة قواعد RTDB على قراءة config). المرحلة 1: نظرة عامة، X2، الإحصائيات، سجل البثوث، الإعدادات. */
(function () {
  'use strict';
  var Lia = window.Lia; if (!Lia || Lia.ui) return;
  var BASE = Lia.BASE || '/lia/';
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-US'); };
  var IC = {
    moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z', gem: 'M6 4h12l4 6-10 11L2 10zM2 10h20M9 4l-2 6 5 11 5-11-2-6',
    x2: 'M4 5l7 14M11 5L4 19M14 5h5a2 2 0 0 1 0 5l-5 5v4h6', chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', clock: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
    gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .5-1-1 .5-2-3-1-1 2h-2l-1-2-3 1 .5 2-1 1L4 8l-1 3 2 1v2l-2 1 1 3 2-.5 1 1-.5 2 3 1 1-2h2l1 2 3-1-.5-2 1-1 2 .5 1-3-2-1z',
    crown: 'M3 8l4 4 5-7 5 7 4-4-2 11H5z', live: 'M12 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2', rules: 'M4 6h10M4 12h16M4 18h8M18 4v4M14 10v4M20 16v4', bolt: 'M13 2L4 14h7l-1 8 9-12h-7z', flag: 'M5 21V4M5 4h12l-2 4 2 4H5', users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 7M22 21a7 7 0 0 0-4-6', close: 'M6 6l12 12M18 6L6 18', trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3', back: 'M14 5l-7 7 7 7'
  };
  var icon = function (n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + IC[n] + '"/></svg>'; };
  var ROSE = '<svg viewBox="0 0 200 200" class="lia-rose %c" aria-hidden="true"><g fill="none" stroke="#9564BF" stroke-width="1.6"><circle cx="100" cy="100" r="14" fill="#29133F"/><path d="M100 86c-20-4-34 10-30 26 4 18 28 24 44 12 14-12 12-34-4-42-14-6-30 0-34 14"/><path d="M100 70c-30-8-52 16-44 44 8 28 46 38 68 16 20-20 14-54-12-62-22-6-44 8-48 28"/><path d="M100 52c-40-12-72 22-60 62 12 38 66 50 94 20 26-28 14-72-20-84"/></g><g stroke="#BDB8C8" stroke-width="1" opacity=".6"><path d="M100 188V150M80 176l20-14 20 14"/></g></svg>';

  var SECS = [
    { g: 'إدارة البث', items: [['overview', 'نظرة عامة', 'moon'], ['live', 'التحكم المباشر', 'live'], ['stats', 'إحصائيات البث', 'chart'], ['history', 'سجل البثوث', 'clock']] },
    { g: 'إدارة الألعاب', items: [['x2', 'مضاعفة الفوزات X2', 'x2'], ['rules', 'منشئ القواعد المخصصة', 'rules'], ['abilities', 'القدرات الحصرية', 'bolt'], ['challenges', 'استوديو التحديات', 'flag']] },
    { g: 'إدارة الجمهور', items: [['tournaments', 'البطولات', 'trophy'], ['community', 'مجتمع LiA', 'users']] },
    { g: 'الإعدادات', items: [['settings', 'الإعدادات والصلاحيات', 'gear']] }
  ];

  var cur = 'overview', dur = 15, sort = { k: 'wins', d: -1 }, q = '', timer = null, hist = null, histSel = null;
  var root, main, nav, fab, ext = {}, BUILTIN = { overview: 1, stats: 1, history: 1, x2: 1, settings: 1 };

  function build() {
    root = document.createElement('div'); root.className = 'lia-root'; root.id = 'lia-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'LIA ON TOP');
    root.innerHTML = '<div class="lia-bg"></div>' + ROSE.replace('%c', 'a') + ROSE.replace('%c', 'b') + '<div class="lia-stars"></div>' +
      '<div class="lia-shell"><header class="lia-head"><button class="lia-btn" id="lia-back" aria-label="العودة إلى احسمها">' + icon('back') + '</button>' +
      '<div class="lia-avatar"><img src="/assets/lia/avatar.webp" alt="LiA" width="72" height="72"></div>' +
      '<div class="lia-brand"><div class="lia-title">LIA ON TOP</div><div class="lia-sub">EHSMAHA EXCLUSIVE STREAMER STUDIO</div></div>' +
      '<div class="lia-status" id="lia-status"></div></header><div class="lia-body"><nav class="lia-nav" id="lia-nav"></nav><main class="lia-main" id="lia-main"></main></div></div>';
    document.body.appendChild(root);
    main = root.querySelector('#lia-main'); nav = root.querySelector('#lia-nav');
    root.querySelector('#lia-back').onclick = close;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('on')) close(); });
    fab = document.createElement('button'); fab.className = 'lia-fab'; fab.id = 'lia-fab'; fab.setAttribute('aria-label', 'فتح LIA ON TOP');
    fab.innerHTML = '<img src="/assets/lia/avatar.webp" alt="LiA" width="54" height="54">'; fab.onclick = open; document.body.appendChild(fab);
    nav.addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (b) go(b.dataset.s); });
    main.addEventListener('click', onMainClick); main.addEventListener('input', onMainInput); main.addEventListener('change', function (e) { var d = ext[cur]; if (d && d.change) d.change(e); });
  }
  function open() { root.classList.add('on'); document.documentElement.style.overflow = 'hidden'; renderAll(); tick(); }
  function close() { root.classList.remove('on'); document.documentElement.style.overflow = ''; clearInterval(timer); timer = null; }
  function go(s) { cur = s; if (s === 'history') loadHistory(); renderAll(); main.scrollTop = 0; }
  function tick() { clearInterval(timer); timer = setInterval(function () { if (!root.classList.contains('on')) return; renderStatus(); if (cur === 'x2') renderX2Live(); var d = ext[cur]; if (d && d.update) d.update(); }, 1000); }

  /* ---------- حالة حقيقية من الموقع ---------- */
  function connected() { try { var c = homeConnections && homeConnections.tiktok; return !!(c && c.ws && c.ws.readyState === 1); } catch (e) { return false; } }
  function curGame() { try { var k = Object.keys(homeGameListeners || {}); if (!k.length) return ''; var g = (window.EHS_OPS_GAMES || []).filter(function (x) { return x.tag === k[0]; })[0]; return g ? g.name : k[0]; } catch (e) { return ''; } }
  function mmss(ms) { var s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); s = s % 60; return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(s).padStart(2, '0'); }

  function renderStatus() {
    var el = root.querySelector('#lia-status'); if (!el) return;
    var x = Lia.x2Active(), g = curGame();
    el.innerHTML = '<span class="lia-chip ' + (connected() ? 'live' : '') + '"><i></i>' + (connected() ? 'البث متصل' : 'البث غير متصل') + '</span>' +
      (g ? '<span class="lia-chip">' + esc(g) + '</span>' : '') +
      (x ? '<span class="lia-chip x2"><i></i>X2 ' + mmss(Lia.x2Remaining()) + '</span>' : '');
  }
  function renderNav() {
    nav.innerHTML = SECS.map(function (g) { var its = g.items.filter(function (i) { return BUILTIN[i[0]] || ext[i[0]]; }); return its.length ? '<h6>' + esc(g.g) + '</h6>' + its.map(function (i) { return '<button data-s="' + i[0] + '" class="' + (cur === i[0] ? 'on' : '') + '">' + icon(i[2]) + '<span>' + esc(i[1]) + '</span></button>'; }).join('') : ''; }).join('');
  }
  function renderAll() { renderStatus(); renderNav(); main.innerHTML = '<section class="lia-sec" id="lia-sec">' + sectionHtml() + '</section>'; if (cur === 'x2') renderX2Live(); var d = ext[cur]; if (d && d.mount) d.mount(main); }
  function refresh(what) {
    if (!root || !root.classList.contains('on')) return;
    if (what === 'x2' && cur === 'x2') { renderX2Live(); }
    if (what === 'stats' && (cur === 'overview' || cur === 'stats')) { var s = main.scrollTop, a = document.activeElement && document.activeElement.id; main.innerHTML = '<section class="lia-sec" id="lia-sec" style="animation:none">' + sectionHtml() + '</section>'; main.scrollTop = s; if (a) { var f = document.getElementById(a); if (f) { f.focus(); try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) {} } } }
    if ((what === 'eng' || what === 'stats' || what === 'x2') && ext[cur] && ext[cur].update) ext[cur].update();
    renderStatus();
  }

  /* ---------- الأقسام ---------- */
  function players() { var s = Lia.session; return s ? Object.keys(s.players).map(function (k) { return s.players[k]; }) : []; }
  function sectionHtml() {
    if (ext[cur]) return ext[cur].html(); return ({ overview: overview, stats: stats, history: history, x2: x2, settings: settings })[cur]();
  }
  function card(k, v, s) { return '<div class="lia-card"><div class="k">' + esc(k) + '</div><div class="v">' + v + '</div>' + (s ? '<div class="s">' + s + '</div>' : '') + '</div>'; }
  function overview() {
    var s = Lia.session, t = s ? s.totals : { wins: 0, counted: 0, extra: 0 }, ps = players().sort(function (a, b) { return b.counted - a.counted; }), top = ps.slice(0, 3);
    var gm = s ? Object.keys(s.games).map(function (k) { return s.games[k]; }).sort(function (a, b) { return b.wins - a.wins; }) : [];
    var pod = top.length ? '<div class="lia-pod">' + [1, 0, 2].filter(function (i) { return top[i]; }).map(function (i) { var p = top[i]; return '<div class="' + (i === 0 ? 'p1' : '') + '"><div class="n">' + (i + 1) + '</div><b>' + esc(p.name) + '</b><div>' + fmt(p.wins) + ' انتصار</div><div style="color:var(--lav);font-size:12px">' + fmt(p.counted) + ' محتسبة</div></div>'; }).join('') + '</div>' : '<div class="lia-empty">لا توجد فوزات مسجّلة في هذه الجلسة بعد. تظهر هنا فور فوز أي لاعب في بثك.</div>';
    return '<h2 class="lia-h">نظرة عامة</h2><p class="lia-p">أرقام حقيقية من بثك الحالي. لا شيء هنا افتراضي.</p><div class="lia-grid">' +
      card('الانتصارات الفعلية', fmt(t.wins)) + card('الفوزات المحتسبة', fmt(t.counted), 'الفوزات الإضافية من X2: ' + fmt(t.extra)) + card('فوزات إضافية (قواعد/قدرات/تحديات)', fmt(t.bonus || 0)) + card('لاعبون فازوا', fmt(ps.length)) +
      card('ألعاب فاز فيها لاعبون', fmt(gm.length), gm[0] ? 'الأكثر: ' + esc(gm[0].name) : '') + '</div>' +
      '<h3 class="lia-h" style="font-size:16px">أكثر ثلاثة لاعبين فوزاً</h3>' + pod +
      '<div class="lia-card"><div class="k">إجراءات سريعة</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="lia-btn pri" data-a="go-x2">' + icon('x2').replace('<svg', '<svg width="16" height="16" style="vertical-align:middle;margin-inline-end:6px"') + 'مضاعفة الفوزات</button><button class="lia-btn" data-a="go-live">التحكم المباشر</button><button class="lia-btn" data-a="go-stats">إحصائيات البث</button></div></div>';
  }
  function stats() {
    var list = players().filter(function (p) { return !q || p.name.toLowerCase().indexOf(q.toLowerCase()) >= 0 || p.uid.indexOf(q.toLowerCase()) >= 0; });
    list.sort(function (a, b) { var x = a[sort.k], y = b[sort.k]; if (typeof x === 'string') return sort.d * x.localeCompare(y); return sort.d * ((x || 0) - (y || 0)); });
    var gm = Lia.session ? Object.keys(Lia.session.games).map(function (k) { return Lia.session.games[k]; }).sort(function (a, b) { return b.wins - a.wins; }) : [];
    var th = function (k, l) { return '<th data-sort="' + k + '">' + l + (sort.k === k ? (sort.d < 0 ? ' ▾' : ' ▴') : '') + '</th>'; };
    return '<h2 class="lia-h">إحصائيات البث</h2><p class="lia-p">من فوزات اللاعبين الفعلية في بثك الحالي. الجلسة الجديدة تبدأ بعد 3 ساعات بلا فوز. لا تُحسب مشاهدات ولا مشاركة بلا فوز في هذه المرحلة.</p>' +
      '<div style="display:flex;gap:8px;margin-bottom:12px"><input class="lia-in" id="lia-q" placeholder="ابحث عن لاعب…" value="' + esc(q) + '" autocomplete="off"><button class="lia-btn" data-a="csv"' + (list.length ? '' : ' disabled') + '>تصدير CSV</button></div>' +
      (list.length ? '<div class="lia-card" style="overflow:auto"><table class="lia-tbl"><thead><tr><th>#</th>' + th('name', 'اللاعب') + th('wins', 'الانتصارات') + th('counted', 'المحتسبة') + th('extra', 'إضافية X2') + '<th>ألعاب</th></tr></thead><tbody>' +
        list.map(function (p, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td>' + fmt(p.wins) + '</td><td>' + fmt(p.counted) + '</td><td>' + fmt(p.extra) + '</td><td>' + fmt(Object.keys(p.games).length) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="lia-empty">لا يوجد لاعبون مطابقون.</div>') +
      '<h3 class="lia-h" style="font-size:16px;margin-top:18px">حسب اللعبة</h3>' + (gm.length ? '<div class="lia-card" style="overflow:auto"><table class="lia-tbl"><thead><tr><th>اللعبة</th><th>انتصارات</th><th>محتسبة</th></tr></thead><tbody>' + gm.map(function (g) { return '<tr><td>' + esc(g.name) + '</td><td>' + fmt(g.wins) + '</td><td>' + fmt(g.counted) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="lia-empty">لا بيانات ألعاب بعد.</div>');
  }
  function loadHistory() {
    if (!Lia.perm('stats')) return; var fb = window.__fb;
    fb.rtdbGet(fb.rtdbRef(fb.rtdb, 'liaOnTop/sessions')).then(function (snap) { var v = snap.exists() ? snap.val() : {}; hist = Object.keys(v).map(function (k) { return v[k]; }).sort(function (a, b) { return b.startedAt - a.startedAt; }); if (cur === 'history') renderAll(); }).catch(function () { hist = []; if (cur === 'history') renderAll(); });
  }
  function history() {
    if (hist === null) return '<h2 class="lia-h">سجل البثوث</h2><div class="lia-empty">جارِ التحميل…</div>';
    var d = function (t) { return new Date(t).toLocaleString('ar'); };
    var sel = histSel && hist.filter(function (s) { return s.id === histSel; })[0];
    return '<h2 class="lia-h">سجل البثوث</h2><p class="lia-p">كل جلسة محفوظة في قاعدة البيانات. اضغط جلسة لعرض لاعبيها.</p>' +
      (hist.length ? '<div class="lia-card" style="overflow:auto"><table class="lia-tbl"><thead><tr><th>بداية الجلسة</th><th>انتصارات</th><th>محتسبة</th><th>لاعبون</th></tr></thead><tbody>' + hist.map(function (s) { return '<tr data-h="' + esc(s.id) + '" style="cursor:pointer"><td>' + d(s.startedAt) + '</td><td>' + fmt(s.totals && s.totals.wins) + '</td><td>' + fmt(s.totals && s.totals.counted) + '</td><td>' + fmt(Object.keys(s.players || {}).length) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="lia-empty">لا توجد جلسات محفوظة بعد.</div>') +
      (sel ? '<h3 class="lia-h" style="font-size:16px;margin-top:16px">لاعبو الجلسة</h3><div class="lia-card" style="overflow:auto"><table class="lia-tbl"><thead><tr><th>اللاعب</th><th>انتصارات</th><th>محتسبة</th></tr></thead><tbody>' + Object.keys(sel.players || {}).map(function (k) { return sel.players[k]; }).sort(function (a, b) { return b.counted - a.counted; }).map(function (p) { return '<tr><td>' + esc(p.name) + '</td><td>' + fmt(p.wins) + '</td><td>' + fmt(p.counted) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '');
  }
  function x2() {
    var max = +(Lia.config && Lia.config.x2MaxMinutes) || 60, opts = [5, 10, 15, 30, 45, 60].filter(function (m) { return m <= max; }); if (max > 0 && opts.indexOf(max) < 0 && max <= 240) opts.push(max);
    if (opts.indexOf(dur) < 0) dur = opts[0] || 1;
    var can = Lia.perm('x2');
    return '<h2 class="lia-h">مضاعفة الفوزات X2</h2><p class="lia-p">كل فوز في ألعاب بثك أثناء التفعيل يُسجَّل في لوحة الفائزين العامة فوزين بدل فوز. لا تتراكم فوق مضاعفات أخرى ولا تُطبَّق بأثر رجعي. مدتها ووقتها يحددهما الخادم.</p>' +
      '<div class="lia-card"><div class="lia-x2" id="lia-x2box"><div class="mark">X2</div><div style="flex:1;min-width:230px"><div id="lia-x2state"></div>' +
      (can ? '<div class="lia-dur" id="lia-dur">' + opts.map(function (m) { return '<button class="lia-btn ' + (m === dur ? 'on' : '') + '" data-d="' + m + '">' + (m === 60 ? 'ساعة' : m + ' دقيقة') + '</button>'; }).join('') + '</div><div style="display:flex;gap:8px"><button class="lia-btn pri" data-a="x2-start" id="lia-x2go">تفعيل X2</button><button class="lia-btn dng" data-a="x2-stop" id="lia-x2off">إيقاف</button></div>' : '<div class="lia-empty">لا تملك صلاحية تفعيل X2.</div>') +
      '</div></div></div><div class="lia-grid" style="margin-top:14px" id="lia-x2stats"></div>';
  }
  function renderX2Live() {
    var st = document.getElementById('lia-x2state'); if (!st) return; var on = Lia.x2Active(), box = document.getElementById('lia-x2box'), t = Lia.session ? Lia.session.totals : { wins: 0, counted: 0, extra: 0 };
    if (box) box.classList.toggle('on', on);
    st.innerHTML = on ? '<div class="k" style="color:var(--mut);font-weight:700">المضاعفة مفعّلة — المتبقي</div><div class="count">' + mmss(Lia.x2Remaining()) + '</div><div class="lia-p" style="margin:6px 0 0">تنتهي الساعة ' + new Date(Lia.x2EndsAt() - Lia.offset).toLocaleTimeString('ar') + '</div>' : '<div class="count" style="color:var(--mut)">غير مفعّلة</div>';
    var go = document.getElementById('lia-x2go'), off = document.getElementById('lia-x2off'); if (go) go.disabled = on; if (off) off.disabled = !on;
    var sx = document.getElementById('lia-x2stats'); if (sx) sx.innerHTML = card('الانتصارات الفعلية (الجلسة)', fmt(t.wins)) + card('الفوزات المحتسبة', fmt(t.counted)) + card('الفوزات الإضافية من X2', fmt(t.extra));
  }
  function settings() {
    var c = Lia.config || {}, P = c.perms || {}, names = { access: 'الوصول إلى اللوحة', x2: 'تفعيل X2', stats: 'الإحصائيات وحفظ الجلسات', rules: 'منشئ القواعد المخصصة', abilities: 'القدرات الحصرية', challenges: 'استوديو التحديات', tournaments: 'البطولات', community: 'مجتمع LiA' };
    return '<h2 class="lia-h">الإعدادات والصلاحيات</h2><p class="lia-p">يحدّدها مالك احسمها ويفرضها الخادم (قواعد قاعدة البيانات). لا تُعدَّل من هنا.</p><div class="lia-grid">' +
      card('حساب البث المرتبط', esc(c.tiktok ? '@' + c.tiktok : '—')) + card('الحد الأقصى لـ X2', fmt(c.x2MaxMinutes) + ' دقيقة') + card('أقصى فوزات إضافية لكل فوز', fmt(c.maxBonus || 3), 'حد يضعه المالك ويفرضه الخادم') + card('الحالة', c.enabled ? 'مفعّلة' : 'معطّلة') + '</div>' +
      '<div class="lia-card"><div class="k">الصلاحيات</div><div style="margin-top:8px">' + Object.keys(names).map(function (k) { return '<div style="display:flex;justify-content:space-between;padding:7px 0;border-top:1px solid rgba(189,184,200,.1)"><span>' + names[k] + '</span><b style="color:' + (P[k] === true ? '#34d399' : 'var(--mut)') + '">' + (P[k] === true ? 'مفعّلة' : 'غير مفعّلة') + '</b></div>'; }).join('') + '</div></div>';
  }

  /* ---------- أحداث الواجهة ---------- */
  function toast(m) { var t = document.createElement('div'); t.className = 'lia-toast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3200); }
  function onMainClick(e) {
    var sortTh = e.target.closest('[data-sort]'); if (sortTh) { var k = sortTh.dataset.sort; sort = { k: k, d: sort.k === k ? -sort.d : (k === 'name' ? 1 : -1) }; renderAll(); return; }
    var h = e.target.closest('[data-h]'); if (h) { histSel = h.dataset.h; renderAll(); return; }
    var d = e.target.closest('[data-d]'); if (d) { dur = +d.dataset.d; renderAll(); return; }
    if (ext[cur] && ext[cur].click && ext[cur].click(e)) return;
    var a = e.target.closest('[data-a]'); if (!a) return; var act = a.dataset.a;
    if (act === 'go-x2') go('x2'); else if (act === 'go-stats') go('stats'); else if (act === 'go-live') go('live');
    else if (act === 'x2-start') { a.disabled = true; Lia.startX2(dur).then(function () { toast('تم تفعيل X2 لمدة ' + dur + ' دقيقة'); }).catch(function (er) { a.disabled = false; toast('تعذّر التفعيل: ' + (er && er.message || er)); }); }
    else if (act === 'x2-stop') { Lia.stopX2().then(function () { toast('تم إيقاف X2'); }).catch(function (er) { toast('تعذّر الإيقاف: ' + (er && er.message || er)); }); }
    else if (act === 'csv') csv();
  }
  function onMainInput(e) { if (e.target.id === 'lia-q') { q = e.target.value; refresh('stats'); } var d = ext[cur]; if (d && d.input) d.input(e); }
  function csv() {
    var rows = [['name', 'uid', 'wins', 'counted', 'extra_x2']].concat(players().sort(function (a, b) { return b.counted - a.counted; }).map(function (p) { return [p.name, p.uid, p.wins, p.counted, p.extra]; }));
    var txt = '﻿' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = 'lia-stream-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- إعلان X2 السينمائي القصير (لا يعطّل اللعب) ---------- */
  var wasOn = false;
  function banner(txt, sub) { var b = document.createElement('div'); b.className = 'lia-banner'; b.innerHTML = '<div><div class="mark">' + txt + '</div><small>' + sub + '</small></div>'; document.body.appendChild(b); setTimeout(function () { b.remove(); }, 3700); }

  function watchX2() { var on = Lia.x2Active(); if (on && !wasOn) banner('X2', 'الفوزات مضاعفة الآن'); else if (!on && wasOn) banner('X2', 'انتهت المضاعفة'); wasOn = on; }
  setInterval(function () { if (Lia.allowed) watchX2(); }, 1000);   // يلتقط الانتهاء بالوقت أيضاً (بلا تغيّر بالقاعدة)
  build();
  Lia.ui = { open: open, close: close, go: go, root: root, esc: esc, fmt: fmt, card: card, toast: toast, icon: icon, mmss: mmss, rerender: renderAll,
    addSection: function (id, def) { ext[id] = def; renderNav(); }, curGame: curGame, connected: connected };
  Lia.on(function (what, arg) {
    if (what === 'config' || what === 'auth') fab.classList.toggle('on', !!Lia.allowed);
    if (what === 'x2') watchX2();
    if (what === 'toast') toast(arg);
    refresh(what);
  });
  fab.classList.toggle('on', !!Lia.allowed); wasOn = Lia.x2Active();
})();
