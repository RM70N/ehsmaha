/* قوائم التشغيل — الواجهة (تُحمَّل عند فتح /playlists فقط). تصميم playlists.html وplaylist-builder.html المعتمدان
   مربوطان بالخدمة الحقيقية: EhsPlaylistCore (التحقق/الحدود) + Firestore (playlists/{uid}/items) + محرك جلسة احسمها (EhsMixSession).
   لا بيانات معاينة: القوائم والألعاب والأغلفة من الحساب والمكتبة الفعلية. */
(function () {
  'use strict';
  var Core = window.EhsPlaylistCore, host = document.getElementById('pg-playlists');
  if (!Core || !host || window.EhsPlaylist) return;
  var AR = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var ESC = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (s, r) { return (r || host).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || host).querySelectorAll(s)); };
  var reduced = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var toast = function (m) { try { window.toast(m); } catch (e) {} };

  var S = { lists: null, cfg: { enabled: true, maxGames: Core.DEF_MAX, disabledGames: [] }, err: '', view: 'list', pendDel: null, lastFocus: null };
  var B = { name: '', sel: [], q: '', cat: 'all', tab: 't', id: null, drag: null };   // حالة المنشئ

  host.className = 'page';

  /* ---------- مصادر البيانات الحقيقية ---------- */
  function f() { return window.__fb; }
  function uid() { try { var x = f(); return x && x.auth && x.auth.currentUser ? x.auth.currentUser.uid : null; } catch (e) { return null; } }
  function registry() { try { return window.EhsMix.today().registry || []; } catch (e) { return []; } }
  function regMap() { var m = {}; registry().forEach(function (g) { m[g.id] = g; }); return m; }
  function meta(id) { try { return window.EhsGameMeta ? window.EhsGameMeta.get(id) : null; } catch (e) { return null; } }
  function platforms() { try { return Object.keys(window.homeConnections || {}).filter(function (p) { return window.homeConnections[p]; }); } catch (e) { return []; } }
  function ctx(phase) { return { cfg: S.cfg, meta: meta, platforms: platforms(), phase: phase }; }
  function sessionState() { try { return window.EhsMixSession && window.EhsMixSession.state(); } catch (e) { return null; } }
  function iconOf(tag) { var c = document.querySelector('#pg-home .hlob-registry .gcard[data-tag="' + tag + '"] .gcard-icon svg'); return c ? c.outerHTML : ''; }
  var CAT_HUE = { mix: '#8B5CF6', '3d': '#22D3EE', chat: '#A78BFF', luck: '#F59E0B', guess: '#34D399', teams: '#22D3EE' };
  var CATS = { all: 'الكل', '3d': 'ثلاثية الأبعاد', chat: 'الشات', luck: 'حظ', guess: 'تخمين', teams: 'فِرق' };
  function gameOf(tag) { var g = regMap()[tag]; return g ? { tag: tag, name: g.name || tag, cat: g.cat, svg: iconOf(tag) } : { tag: tag, name: tag, cat: 'chat', svg: '' }; }
  /* غلاف اللعبة: صورة الصفحة الرئيسية الفعلية إن وُجدت (EH_HOME_IMG)، وإلا تكوين من أيقونة اللعبة الأصلية ولون فئتها */
  function coverHTML(tag, cls) {
    var g = gameOf(tag), real = window.EH_HOME_IMG && tag !== 'logo' && window.EH_HOME_IMG[tag], hue = CAT_HUE[g.cat] || '#A78BFF', h = 0;
    for (var i = 0; i < tag.length; i++) h = (h * 17 + tag.charCodeAt(i)) % 360;
    if (real) return '<span class="gc real ' + (cls || '') + '"><img src="' + real + '" alt="" draggable="false" loading="lazy"></span>';
    var rot = (h % 5) * 6 - 12, ox = (h % 7) * 5 - 15;
    return '<span class="gc ' + (cls || '') + '" style="--hue:' + hue + ';--rot:' + rot + 'deg;--ox:' + ox + '%"><i class="gc-ic" aria-hidden="true">' + g.svg + '</i><i class="gc-ic2" aria-hidden="true">' + g.svg + '</i></span>';
  }
  /* أسباب عدم الإتاحة/التنبيه لكل لعبة: من نفس قواعد EhsPlaylistCore (لا قائمة ثابتة) */
  function offReason(tag) {
    var g = regMap()[tag], m = meta(tag);
    if (!g) return 'غير متاحة حالياً';
    if (m && m.recOff) return 'غير متاحة ضمن القوائم';
    if ((S.cfg.disabledGames || []).indexOf(tag) >= 0) return 'استبعدتها الإدارة';
    if (!g.runnable) return 'غير متاحة حالياً';
    return null;
  }
  function warnReason(tag) { var g = regMap()[tag]; if (!g) return null; if (g.off) return 'تحت الصيانة'; if (g.team) return 'لعبة فِرق'; return null; }

  /* ---------- الخدمة (Firestore) ---------- */
  function load() {
    var x = f(), u = uid(); if (!x || !u) { S.lists = []; S.err = 'سجّل دخولك لإدارة قوائمك.'; return Promise.resolve(); }
    S.err = '';
    var cfg = x.getDoc(x.doc(x.db, 'config', 'playlists')).then(function (s) { if (s && s.exists && s.exists()) { var c = s.data() || {}; S.cfg = { enabled: c.enabled !== false, maxGames: Core.maxFor(c), disabledGames: Array.isArray(c.disabledGames) ? c.disabledGames : [] }; } }).catch(function () {});
    var lists = x.getDocs(x.collection(x.db, 'playlists', u, 'items')).then(function (sn) {
      var out = []; sn.forEach(function (d) { var v = d.data() || {}; out.push({ id: d.id, name: Core.cleanName(v.name), games: Core.cleanGames(v.games), updatedAt: v.updatedAt && v.updatedAt.toMillis ? v.updatedAt.toMillis() : 0 }); });
      S.lists = out.sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    }).catch(function () { S.lists = []; S.err = 'تعذّر تحميل قوائمك، جرّب مرة ثانية.'; });
    return Promise.all([cfg, lists]);
  }
  function newId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function write(id, name, games, createdAtFrom) {
    var x = f(), u = uid(); var data = { name: name, games: games, v: 1, createdAt: x.serverTimestamp(), updatedAt: x.serverTimestamp() };
    var ref = x.doc(x.db, 'playlists', u, 'items', id);
    if (!createdAtFrom) return x.setDoc(ref, data);
    return x.getDoc(ref).then(function (s) { data.createdAt = s.data().createdAt; return x.setDoc(ref, data); });
  }
  function saveBuilder() {
    var v = Core.validate({ name: B.name, games: B.sel }, registry(), ctx('save'));
    if (!uid()) { toast('سجّل دخولك أولاً'); return; }
    if (!v.ok) { issues(true); return; }
    if (!B.id && S.lists.length >= Core.LISTS_MAX) { toast('وصلت للحد الأقصى: ' + AR(Core.LISTS_MAX) + ' قائمة'); return; }
    var id = B.id || newId();
    write(id, v.name, v.games, !!B.id).then(function () {
      var d = $('#done'); $('#donep').textContent = '«' + v.name + '» · ' + AR(v.games.length) + ' ألعاب بالترتيب'; d.hidden = false; $('#doneb').focus();
    }).catch(function () { toast('تعذّر الحفظ، جرّب مرة ثانية'); });
  }
  function copyList(id) {
    var l = S.lists.filter(function (x) { return x.id === id; })[0]; if (!l || S.lists.length >= Core.LISTS_MAX) return;
    write(newId(), Core.cleanName(l.name + ' (نسخة)'), l.games.slice()).then(function () { var b = flipCapture($$('.card')); return load().then(function () { paintList(); flipPlay(b); toast('تم نسخ القائمة'); }); }).catch(function () { toast('تعذّر النسخ'); });
  }
  function delList(id) {
    var x = f(), u = uid(); if (!x || !u) return;
    var el = $('.card[data-id="' + id + '"]');
    var done = function () { S.lists = S.lists.filter(function (l) { return l.id !== id; }); var b = flipCapture($$('.card')); paintList(); flipPlay(b); toast('تم حذف القائمة'); };
    x.deleteDoc(x.doc(x.db, 'playlists', u, 'items', id)).then(function () { if (el && !reduced()) { el.classList.add('out'); setTimeout(done, 330); } else done(); }).catch(function () { toast('تعذّر الحذف'); });
  }
  function startList(id) {
    var l = S.lists.filter(function (x) { return x.id === id; })[0]; if (!l) return;
    if (sessionState()) { toast('هناك جلسة جارية، أنهِها أولاً أو تابعها'); return; }
    var v = Core.validate(l, registry(), ctx('start'));
    if (!v.ok) { var b = v.issues.filter(function (i) { return i.level === 'block'; })[0]; toast(b ? b.msg : 'القائمة غير جاهزة'); return; }
    var S2 = window.EhsMixSession, t = window.EhsMix.today();
    var go = function () { S2.start({ games: v.games, date: t.date, day: t.day, kind: 'playlist', name: v.name, listId: l.id }); };
    if (typeof window.homeHasActiveConnection === 'function' && !window.homeHasActiveConnection()) {
      try { window.homeSetQuickConnectResume(go); window.homeOpenQuickConnect(); } catch (e) { toast('اربط حساب البث أولاً'); }
      return;
    }
    go();
  }

  /* ---------- أدوات حركة (من التصميم المعتمد) ---------- */
  function flipCapture(els) { var m = new Map(); els.forEach(function (e) { m.set(e, e.getBoundingClientRect()); }); return m; }
  function flipPlay(before, o) {
    o = o || {}; if (reduced()) return;
    before.forEach(function (r0, e) {
      if (!e.isConnected) return;
      var r1 = e.getBoundingClientRect(), dx = r0.left - r1.left, dy = r0.top - r1.top; if (!dx && !dy) return;
      e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: o.dur || 300, easing: 'cubic-bezier(.22,.8,.24,1)' });
    });
  }
  var ICO = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2m-8 0 1 12h10l1-12M10 11v5m4-5v5"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="m6 14 6-6 6 6"/></svg>', dn: '<svg viewBox="0 0 24 24"><path d="m6 10 6 6 6-6"/></svg>',
    rm: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>', ok: '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
    grip: '<svg viewBox="0 0 24 24"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3.4"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>'
  };
  var topbar = function (fn) { return '<div class="topbar"><div class="tb-start" aria-hidden="true"></div><button type="button" class="back" data-act="' + fn + '">' + ICO.back + 'رجوع</button></div>'; };

  /* =====================  عرض القوائم (playlists.html)  ===================== */
  function listShell() {
    host.innerHTML = '<div class="plv"><div class="bgx" aria-hidden="true"></div>' + topbar('back') +
      '<main class="pl"><header class="hero"><div class="hero-t"><span class="kicker"><i></i>مكتبة التشغيل</span><h1>قوائم التشغيل</h1>' +
      '<p>رتّب ألعابك بنفسك وشغّلها بالتتابع في جلسة واحدة: مشاركون يدومون عبر المراحل، ونقاط للقائمة، وتتويج في النهاية. كل لعبة تبقى بقواعدها ونتيجتها الأصلية.</p></div>' +
      '<div class="hero-a"><div class="meter" id="meter" role="img"></div><button type="button" class="newbtn" id="newTop" data-act="new">' + ICO.plus + 'قائمة جديدة</button></div></header>' +
      '<div id="banners"></div><div class="grid" id="grid" aria-live="polite"></div></main>' +
      '<div class="modal" id="modal" hidden><div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">حذف القائمة؟</h2><p id="mp">لا يتأثر شيء آخر.</p><div class="mr"><button type="button" class="btn gh" id="mc">إلغاء</button><button type="button" class="btn dng" id="mo">حذف</button></div></div></div></div>';
  }
  function badOf(l) {
    var v = Core.validate(l, registry(), ctx('start')), out = [];
    v.issues.forEach(function (i) { if (i.level === 'block' && i.game && out.indexOf(i.game) < 0) out.push(i.game); });
    return { bad: out, ok: v.ok, issues: v.issues.filter(function (i) { return i.level === 'block'; }) };
  }
  function meter() {
    var n = (S.lists || []).length, M = Core.LISTS_MAX, t = '<div class="ticks" aria-hidden="true">';
    for (var i = 0; i < M; i++) t += '<i' + (i < n ? ' class="on"' : '') + ' style="transition-delay:' + (i * 18) + 'ms"></i>';
    $('#meter').innerHTML = '<span class="meter-t">' + AR(n) + ' من ' + AR(M) + ' قائمة</span>' + t + '</div>';
    $('#meter').setAttribute('aria-label', AR(n) + ' من ' + AR(M) + ' قائمة');
    $('#newTop').disabled = n >= M || S.cfg.enabled === false || !uid();
  }
  function banners() {
    var h = '';
    if (S.err) h += '<div class="bn off"><b>' + ESC(S.err) + '</b></div>';
    if (sessionState()) h += '<div class="bn"><i class="dot"></i><b>جلسة جارية الآن</b><span>أنهِها أو تابعها قبل بدء قائمة جديدة.</span><button type="button" class="btn gh" data-act="resume">متابعة الجلسة</button></div>';
    if (S.cfg.enabled === false) h += '<div class="bn off"><b>قوائم التشغيل متوقفة مؤقتاً</b><span>أوقفتها الإدارة. تبقى قوائمك محفوظة ويمكن تعديلها.</span></div>';
    $('#banners').innerHTML = h;
  }
  function card(p, i) {
    var g = p.games, st = badOf(p), bad = st.bad, n = g.length, shown = g.slice(0, 5);
    var fan = shown.map(function (t, j) {
      var k = j - (shown.length - 1) / 2, z = 10 - Math.abs(Math.round(k * 2));
      return '<div class="tile" style="--k:' + k.toFixed(2) + ';--z:' + z + ';--ay:' + (Math.abs(k) * 2).toFixed(1) + '"><span class="no">' + AR(j + 1) + '</span>' + coverHTML(t) + '</div>';
    }).join('');
    var seq = g.map(function (t, j) { var x = gameOf(t); return '<div class="sq"><span class="th">' + coverHTML(t) + '<b>' + AR(j + 1) + '</b></span><span class="nm">' + ESC(x.name) + '</span></div>'; }).join('');
    var iss = st.issues.length ? '<ul class="iss">' + st.issues.map(function (x) { return '<li>' + ESC(x.msg) + '</li>'; }).join('') + '</ul>' : '';
    var cant = S.cfg.enabled === false || !st.ok || !!sessionState();
    return '<article class="card" data-id="' + ESC(p.id) + '" style="--ix:' + Math.min(i, 8) + '">' +
      '<div class="cv' + (n === 1 ? ' solo' : '') + '"><div class="cv-bg" aria-hidden="true">' + coverHTML(g[0]) + '</div><div class="fan">' + fan + '</div>' +
      '<span class="cv-n">' + AR(n) + (n === 2 ? ' لعبتان' : n <= 10 ? ' ألعاب' : ' لعبة') + '</span>' +
      '<button type="button" class="play" data-act="start" data-id="' + ESC(p.id) + '" aria-label="ابدأ القائمة ' + ESC(p.name) + '"' + (cant ? ' disabled' : '') + '>' + ICO.play + '</button></div>' +
      '<div class="inf"><div><h3>' + ESC(p.name) + '</h3><p class="sub">' + AR(n) + ' ' + (n === 2 ? 'لعبتان بالترتيب' : 'ألعاب بالترتيب') + '</p></div>' +
      '<div class="seq">' + seq + '</div><p class="nms">' + ESC(g.map(function (t) { return gameOf(t).name; }).join(' ← ')) + '</p>' + iss +
      '<div class="acts"><button type="button" class="btn pri go" data-act="start" data-id="' + ESC(p.id) + '"' + (cant ? ' disabled' : '') + '>' + ICO.play + 'ابدأ</button>' +
      '<button type="button" class="btn gh" data-act="edit" data-id="' + ESC(p.id) + '">' + ICO.edit + 'تعديل</button>' +
      '<button type="button" class="btn gh" data-act="copy" data-id="' + ESC(p.id) + '"' + (S.lists.length >= Core.LISTS_MAX ? ' disabled' : '') + '>' + ICO.copy + 'نسخ</button>' +
      '<button type="button" class="btn dng" data-act="del" data-id="' + ESC(p.id) + '" aria-label="حذف">' + ICO.del + '</button></div></div></article>';
  }
  function paintList() {
    if (S.view !== 'list' || !$('#grid')) return;
    meter(); banners();
    var L = S.lists || [], h = '', grid = $('#grid'); grid.dataset.n = L.length;
    if (S.lists === null) h = '<div class="empty"><h2>جارٍ التحميل…</h2></div>';
    else if (!L.length) h = '<div class="empty"><div class="stack" aria-hidden="true"><i style="--k:-1"></i><i style="--k:0"></i><i style="--k:1"></i></div><h2>ما عندك قوائم بعد</h2><p>اجمع ألعابك في مسار واحد، وشغّلها بالتتابع في جلسة واحدة.</p><button type="button" class="newbtn" data-act="new"' + (S.cfg.enabled === false || !uid() ? ' disabled' : '') + '>' + ICO.plus + 'أنشئ أول قائمة</button></div>';
    else {
      h = L.map(card).join('');
      if (L.length < Core.LISTS_MAX && L.length >= 3) h += '<button type="button" class="ghost" data-act="new"' + (S.cfg.enabled === false ? ' disabled' : '') + '><span class="pl-ic">' + ICO.plus + '</span>قائمة جديدة<small>تبقى ' + AR(Core.LISTS_MAX - L.length) + ' من ' + AR(Core.LISTS_MAX) + '</small></button>';
    }
    grid.innerHTML = h;
  }
  function openDel(id) {
    var p = S.lists.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    S.pendDel = id; S.lastFocus = document.activeElement;
    $('#mt').textContent = 'حذف «' + p.name + '»؟'; $('#mp').textContent = 'تُحذف القائمة فقط. الألعاب نفسها لا تتأثر.';
    $('#modal').hidden = false; $('#mc').focus();
  }
  function closeDel() { var m = $('#modal'); if (m) m.hidden = true; S.pendDel = null; if (S.lastFocus && S.lastFocus.isConnected) S.lastFocus.focus(); }

  /* =====================  المنشئ (playlist-builder.html)  ===================== */
  function builderShell() {
    host.innerHTML = '<div class="plb"><div class="bgx" aria-hidden="true"></div>' + topbar('bback') +
      '<main class="bd"><header class="head"><div class="head-t"><span class="kicker">منشئ القوائم</span><h1 id="ttl">قائمة جديدة</h1></div>' +
      '<label class="nm"><span>اسم القائمة</span><input id="name" maxlength="' + Core.NAME_MAX + '" autocomplete="off" placeholder="مثال: ليلة التحدي"><small id="nmc"></small></label>' +
      '<div class="head-a"><button type="button" class="btn gh" id="cancel" data-act="bcancel">إلغاء</button><button type="button" class="btn pri" id="save" data-act="bsave">حفظ القائمة</button></div></header>' +
      '<div class="tabs" id="tabs" role="tablist"><button type="button" role="tab" id="tabT" aria-selected="true" data-p="t">المسار <b id="tcnt">٠</b></button><button type="button" role="tab" id="tabL" aria-selected="false" data-p="l">مكتبة الألعاب</button><i class="tabthumb" aria-hidden="true"></i></div>' +
      '<div class="split" id="split" data-p="t"><section class="pane path" id="pT" aria-label="مسار القائمة"><div class="path-h"><div class="ring" id="ring" role="img"></div><div><h2>مسار التشغيل</h2><p id="pathsub"></p></div></div>' +
      '<ul class="iss" id="issues" aria-live="polite"></ul><ol class="track" id="track"></ol><div class="hint" id="hint">اضغط «إضافة» على أي لعبة في المكتبة لتبدأ مسارك.</div>' +
      '<p class="note">كل لعبة تفتح إعدادها الأصلي عند دورها. نقاط القائمة (١٠٠/٧٥/٥٠ لكل مرحلة) منفصلة عن نقاط الحساب، وفوز اللعبة يُسجَّل كالعادة.</p></section>' +
      '<section class="pane lib" id="pL" aria-label="مكتبة الألعاب"><div class="lib-h"><h2>مكتبة الألعاب</h2><label class="srch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg><input id="q" type="search" placeholder="ابحث عن لعبة" autocomplete="off"></label></div>' +
      '<div class="chips" id="chips"></div><ul class="libl" id="lib"></ul></section></div></main>' +
      '<div class="sbar" id="sbar"><div class="sb-c" id="sbc"></div><button type="button" class="btn pri" id="save2" data-act="bsave">حفظ القائمة</button></div><div class="fly" id="fly" aria-hidden="true"></div>' +
      '<div class="done" id="done" hidden><div class="done-c"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><path d="m25 41 11 11 20-22"/></svg><h2>تم حفظ القائمة</h2><p id="donep"></p><button type="button" class="btn pri" id="doneb">تمام</button></div></div></div>';
  }
  var MAXG = function () { return Core.maxFor(S.cfg); };
  var PTS = [100, 75, 50];
  function stLine(i) { return 'المرحلة ' + AR(i + 1) + (i < 3 ? ' · <span class="pts">' + AR(PTS[i]) + ' نقطة</span>' : ''); }
  function libGames() { return registry().filter(function (g) { return CATS[g.cat] !== undefined; }); }
  function paintChips() {
    var cs = {}; libGames().forEach(function (g) { cs[g.cat] = 1; });
    $('#chips').innerHTML = ['all'].concat(Object.keys(CATS).filter(function (k) { return k !== 'all' && cs[k]; })).map(function (k) { return '<button type="button" data-c="' + k + '" aria-pressed="' + (B.cat === k) + '">' + CATS[k] + '</button>'; }).join('');
  }
  function paintLib() {
    var q = B.q.trim(), full = B.sel.length >= MAXG(), lib = $('#lib');
    var L = libGames().filter(function (g) { return (B.cat === 'all' || g.cat === B.cat) && (!q || g.name.indexOf(q) > -1); });
    lib.innerHTML = L.length ? L.map(function (g) {
      var inn = B.sel.indexOf(g.id) > -1, off = offReason(g.id), w = warnReason(g.id);
      var btn = inn ? '<button type="button" class="add" disabled aria-label="' + ESC(g.name) + ' مضافة">' + ICO.ok + '<span>مضافة</span></button>' :
        off ? '<button type="button" class="add" disabled>' + ESC(off) + '</button>' :
        '<button type="button" class="add" data-act="add" data-t="' + ESC(g.id) + '"' + (full ? ' disabled' : '') + ' aria-label="إضافة ' + ESC(g.name) + '">' + ICO.plus + '<span>' + (full ? 'مكتمل' : 'إضافة') + '</span></button>';
      return '<li class="lg' + (inn ? ' in' : '') + (off ? ' off' : '') + (full ? ' full' : '') + '" data-t="' + ESC(g.id) + '"><span class="cvr">' + coverHTML(g.id) + '</span><div style="min-width:0"><h3>' + ESC(g.name) + '</h3><p>' + ESC(CATS[g.cat] || '') + (w ? '<span class="tag warn">' + ESC(w) + '</span>' : '') + '</p></div>' + btn + '</li>';
    }).join('') : '<li class="empty-l">لا توجد ألعاب بهذا البحث.</li>';
  }
  function stHTML(t, i, n) {
    var g = gameOf(t);
    return '<li class="st" data-t="' + ESC(t) + '"><span class="stn">' + AR(i + 1) + '</span><div class="stc"><span class="cvr">' + coverHTML(t) + '</span><div style="min-width:0"><h3>' + ESC(g.name) + '</h3><p>' + stLine(i) + '</p></div></div>' +
      '<div class="sta"><button type="button" class="ib grip" aria-label="اسحب لإعادة الترتيب" tabindex="-1">' + ICO.grip + '</button>' +
      '<button type="button" class="ib" data-act="up" aria-label="رفع ' + ESC(g.name) + '"' + (i === 0 ? ' disabled' : '') + '>' + ICO.up + '</button>' +
      '<button type="button" class="ib" data-act="down" aria-label="خفض ' + ESC(g.name) + '"' + (i === n - 1 ? ' disabled' : '') + '>' + ICO.dn + '</button>' +
      '<button type="button" class="ib rm" data-act="rm" aria-label="حذف ' + ESC(g.name) + '">' + ICO.rm + '</button></div></li>';
  }
  function renumber() {
    var n = B.sel.length;
    $$('.st', $('#track')).forEach(function (el, i) {
      el.querySelector('.stn').textContent = AR(i + 1); el.querySelector('p').innerHTML = stLine(i);
      el.querySelector('[data-act=up]').disabled = i === 0; el.querySelector('[data-act=down]').disabled = i === n - 1;
    });
  }
  function bmeta() {
    var n = B.sel.length, MAX = MAXG(), MIN = Core.MIN, full = n >= MAX;
    $('#ring').innerHTML = '<svg viewBox="0 0 76 76"><circle class="tr" cx="38" cy="38" r="34"/><circle class="pg" cx="38" cy="38" r="34" style="stroke-dashoffset:' + (213.6 * (1 - n / MAX)).toFixed(1) + '"/></svg><b>' + AR(n) + '<small>من ' + AR(MAX) + '</small></b>';
    $('#ring').classList.toggle('full', full); $('#ring').setAttribute('aria-label', AR(n) + ' من ' + AR(MAX));
    $('#pathsub').textContent = full ? 'وصلت الحد الأقصى للقائمة.' : n < MIN ? 'اختر ' + AR(MIN) + ' ألعاب على الأقل.' : 'يمكنك إضافة ' + AR(MAX - n) + ' ' + ((MAX - n) > 2 && (MAX - n) < 11 ? 'ألعاب' : 'لعبة') + ' أخرى.';
    $('#hint').classList.toggle('on', n === 0); $('#tcnt').textContent = AR(n);
    $('#sbc').innerHTML = AR(n) + ' من ' + AR(MAX) + ' ألعاب<small>' + (n < MIN ? 'أضف لعبتين على الأقل' : 'جاهزة للحفظ') + '</small>';
    $('#nmc').textContent = AR(B.name.length) + ' / ' + AR(Core.NAME_MAX);
    $('#ttl').textContent = B.id ? 'تعديل القائمة' : 'قائمة جديدة';
    paintLib();
  }
  function bfull() { $('#track').innerHTML = B.sel.map(function (t, i) { return stHTML(t, i, B.sel.length); }).join(''); bmeta(); }
  /* الملاحظات: من تحقق EhsPlaylistCore الفعلي (يمنع) + تنبيهاته (w) */
  function issues(show) {
    var v = Core.validate({ name: B.name, games: B.sel }, registry(), ctx('save'));
    $('#issues').innerHTML = show ? v.issues.map(function (x) { return '<li' + (x.level === 'warn' ? ' class="w"' : '') + '>' + ESC(x.msg) + '</li>'; }).join('') : '';
    $('.nm').classList.toggle('bad', !!show && !B.name.trim());
    return v.ok;
  }
  function addGame(t, from) {
    var track = $('#track'), MAX = MAXG(); if (B.sel.length >= MAX || B.sel.indexOf(t) > -1 || offReason(t)) return;
    var src = from && from.querySelector('.cvr .gc'), r0 = src && src.getBoundingClientRect();
    B.sel.push(t);
    var li = document.createElement('li'); li.innerHTML = stHTML(t, B.sel.length - 1, B.sel.length); var el = li.firstChild;
    track.appendChild(el); renumber(); bmeta();
    var cvr = el.querySelector('.cvr .gc'), stc = el.querySelector('.stc'), split = $('#split');
    if (!reduced()) {
      stc.style.opacity = '0';
      if ((r0 && split.dataset.p !== 'l') || (r0 && window.innerWidth >= 1024)) {
        var r1 = cvr.getBoundingClientRect(), fl = $('#fly'), c = src.cloneNode(true);
        c.style.cssText = 'left:' + r0.left + 'px;top:' + r0.top + 'px;width:' + r0.width + 'px;height:' + r0.height + 'px;margin:0';
        fl.appendChild(c);
        var a = c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + (r1.left - r0.left) + 'px,' + (r1.top - r0.top) + 'px) scale(' + (r1.width / r0.width) + ',' + (r1.height / r0.height) + ')', opacity: .9 }], { duration: 520, easing: 'cubic-bezier(.5,0,.2,1)' });
        a.onfinish = function () { c.remove(); stc.style.opacity = ''; stc.animate([{ transform: 'scale(.96)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.34,1.56,.64,1)' }); };
      } else { stc.style.opacity = ''; stc.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' }); }
      if (window.innerWidth < 1024 && split.dataset.p === 'l') { var b = $('#tcnt'); b.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.34,1.56,.64,1)' }); }
    }
    if (B.sel.length >= MAX) toast('وصلت الحد الأقصى: ' + AR(MAX) + ' ألعاب');
    if ($('#issues').children.length) issues(true);
    if (window.innerWidth >= 1024) el.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  }
  function move(el, d) {
    var track = $('#track'), els = $$('.st', track), i = els.indexOf(el), j = i + d; if (j < 0 || j >= B.sel.length) return;
    var b = flipCapture(els);
    B.sel.splice(j, 0, B.sel.splice(i, 1)[0]);
    if (d > 0) track.insertBefore(el, els[j].nextSibling); else track.insertBefore(el, els[j]);
    renumber(); flipPlay(b, { dur: 300 });
    var fb = el.querySelector('[data-act=' + (d > 0 ? 'down' : 'up') + ']'); if (fb && !fb.disabled) fb.focus(); else el.querySelector('[data-act=' + (d > 0 ? 'up' : 'down') + ']').focus();
  }
  function removeGame(el) {
    var track = $('#track'), i = $$('.st', track).indexOf(el), nxt = el.nextElementSibling || el.previousElementSibling;
    var fin = function () { B.sel.splice(i, 1); var b = flipCapture($$('.st', track).filter(function (x) { return x !== el; })); el.remove(); renumber(); bmeta(); flipPlay(b, { dur: 280 }); if (nxt) { var fb = nxt.querySelector('.ib:not(:disabled)'); fb && fb.focus(); } if ($('#issues').children.length) issues(true); };
    if (reduced()) return fin();
    var h = el.offsetHeight; el.style.height = h + 'px'; el.classList.add('gone');
    var a = el.animate([{ height: h + 'px', opacity: 1, transform: 'none', paddingBlock: '10px' }, { height: '0px', opacity: 0, transform: 'translateX(40px)', paddingBlock: '0px' }], { duration: 300, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    a.onfinish = fin;
  }
  function setTab(p) {
    B.tab = p; $('#split').dataset.p = p; $('#tabs').dataset.p = p;
    $$('#tabs button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.p === p); });
    if (!reduced()) $(p === 'l' ? '#pL' : '#pT').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }
  /* سحب وإفلات (إضافة؛ الأسهم تبقى) — يعمل على نفس مصفوفة B.sel */
  function dragStart(e) {
    var g = e.target.closest('.grip'); if (!g) return; e.preventDefault();
    var el = g.closest('.st'); g.setPointerCapture(e.pointerId);
    B.drag = { el: el, y0: e.clientY, off: 0, id: e.pointerId }; el.classList.add('drag');
  }
  function dragMove(e) {
    var d = B.drag; if (!d || e.pointerId !== d.id) return; var track = $('#track');
    var el = d.el, all = $$('.st', track), els = all.filter(function (x) { return x !== el; });
    var dy = e.clientY - d.y0 - d.off; el.style.transform = 'translateY(' + dy + 'px)';
    var r = el.getBoundingClientRect(), mid = r.top + r.height / 2;
    for (var k = 0; k < els.length; k++) {
      var q = els[k].getBoundingClientRect(), qm = q.top + q.height / 2, idx = all.indexOf(el), ki = all.indexOf(els[k]);
      if ((ki > idx && mid > qm) || (ki < idx && mid < qm)) {
        el.style.transform = ''; var top0 = el.getBoundingClientRect().top, b = flipCapture(els);
        B.sel.splice(ki, 0, B.sel.splice(idx, 1)[0]);
        track.insertBefore(el, ki > idx ? els[k].nextSibling : els[k]);
        d.off += el.getBoundingClientRect().top - top0;
        el.style.transform = 'translateY(' + (e.clientY - d.y0 - d.off) + 'px)';
        renumber(); flipPlay(b, { dur: 220 }); break;
      }
    }
  }
  function dragEnd(e) {
    var d = B.drag; if (!d || (e && e.pointerId !== d.id)) return;
    var el = d.el, from = new DOMMatrix(getComputedStyle(el).transform).m42; el.classList.remove('drag');
    el.style.transform = ''; if (!reduced() && from) el.animate([{ transform: 'translateY(' + from + 'px)' }, { transform: 'none' }], { duration: 200, easing: 'ease-out' });
    B.drag = null;
  }

  /* ---------- التنقل بين العرضين ---------- */
  function showList() { S.view = 'list'; B.drag = null; listShell(); paintList(); }
  function showBuilder(l) {
    S.view = 'builder'; B.id = l ? l.id : null; B.name = l ? l.name : ''; B.sel = l ? l.games.slice() : []; B.q = ''; B.cat = 'all'; B.tab = 't'; B.drag = null;
    builderShell(); $('#name').value = B.name; paintChips(); bfull(); window.scrollTo(0, 0);
  }
  function reload() { return load().then(function () { if (S.view === 'list') paintList(); }); }

  /* ---------- أحداث (تفويض على الصفحة؛ تُربط مرة واحدة) ---------- */
  host.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act],[data-c],#tabs button,#mc,#mo,#doneb'); if (!t || !host.contains(t)) return;
    if (t.id === 'mc') return closeDel();
    if (t.id === 'mo') { var id = S.pendDel; closeDel(); if (id) delList(id); return; }
    if (t.id === 'doneb') { $('#done').hidden = true; reload().then(showList); return; }
    if (t.dataset.c) { B.cat = t.dataset.c; paintChips(); paintLib(); return; }
    if (t.closest('#tabs')) return setTab(t.dataset.p);
    var a = t.dataset.act, id2 = t.dataset.id;
    if (t.disabled) return;
    if (a === 'back') { try { window.playlistsBack(); } catch (er) { window.show('home'); } }
    else if (a === 'resume') { try { window.show('dailymix'); } catch (er) {} }
    else if (a === 'new') { if (S.cfg.enabled === false) return; showBuilder(null); }
    else if (a === 'edit') { var l = S.lists.filter(function (x) { return x.id === id2; })[0]; if (l) showBuilder(l); }
    else if (a === 'copy') copyList(id2);
    else if (a === 'del') openDel(id2);
    else if (a === 'start') startList(id2);
    else if (a === 'bback' || a === 'bcancel') { showList(); }
    else if (a === 'bsave') saveBuilder();
    else if (a === 'add') addGame(t.dataset.t, t.closest('.lg'));
    else if (a === 'up' || a === 'down') move(t.closest('.st'), a === 'up' ? -1 : 1);
    else if (a === 'rm') removeGame(t.closest('.st'));
  });
  host.addEventListener('input', function (e) {
    if (e.target.id === 'q') { B.q = e.target.value; paintLib(); }
    else if (e.target.id === 'name') { B.name = e.target.value.slice(0, Core.NAME_MAX); $('#nmc').textContent = AR(B.name.length) + ' / ' + AR(Core.NAME_MAX); if ($('#issues').children.length) issues(true); }
  });
  host.addEventListener('pointerdown', function (e) {
    if (S.view === 'builder') return dragStart(e);
    if (e.pointerType !== 'touch') return; var c = e.target.closest('.card'); if (!c || e.target.closest('button')) return;
    $$('.card.peek').forEach(function (x) { if (x !== c) x.classList.remove('peek'); }); c.classList.toggle('peek');
  });
  host.addEventListener('pointermove', function (e) {
    if (S.view === 'builder') return dragMove(e);
    var cv = e.target.closest && e.target.closest('.cv'); if (!cv || e.pointerType === 'touch' || reduced()) return;
    var r = cv.getBoundingClientRect(); cv.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3)); cv.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3));
  });
  host.addEventListener('pointerup', function (e) { if (S.view === 'builder') dragEnd(e); });
  host.addEventListener('pointercancel', function (e) { if (S.view === 'builder') dragEnd(e); });
  host.addEventListener('pointerleave', function (e) { var cv = e.target.closest && e.target.closest('.cv'); if (cv) { cv.style.setProperty('--mx', 0); cv.style.setProperty('--my', 0); } }, true);
  host.addEventListener('keydown', function (e) {
    var d = $('#done'); if (d && !d.hidden && e.key === 'Escape') { d.hidden = true; reload().then(showList); return; }
    var m = $('#modal'); if (!m || m.hidden) return;
    if (e.key === 'Escape') closeDel();
    if (e.key === 'Tab') { var b = [$('#mc'), $('#mo')], i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + 2) % 2].focus(); }
  });
  host.addEventListener('click', function (e) { if (e.target.id === 'modal') closeDel(); });

  window.EhsPlaylist = {
    open: function () { S.view = 'list'; listShell(); paintList(); return load().then(function () { if (S.view === 'list') paintList(); }); },
    _state: S
  };
})();
