/* قوائم التشغيل — الواجهة (تُحمَّل عند فتح /playlists فقط). تعتمد على playlist-core.js وتشغّل القائمة بمحرك جلسة «احسمها» نفسه. */
(function () {
  'use strict';
  var Core = window.EhsPlaylistCore, host = document.getElementById('pg-playlists');
  if (!Core || !host || window.EhsPlaylist) return;
  var ar = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var S = { lists: null, cfg: { enabled: true, maxGames: Core.DEF_MAX, disabledGames: [] }, edit: null, q: '', err: '' };

  host.className = 'page eh-progression';
  host.innerHTML = '<div class="eh-wrap"><button type="button" class="eh-back" onclick="playlistsBack()"><svg class="ic ic-back" viewBox="0 0 24 24" aria-hidden="true" style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>رجوع</button>' +
    '<header class="pl-hero"><h1>قوائم التشغيل</h1><p>رتّب ألعابك بنفسك وشغّلها بالتتابع في جلسة واحدة: مشاركون يدومون عبر المراحل، ونقاط للقائمة، وتتويج في النهاية. كل لعبة تبقى بقواعدها ونتيجتها الأصلية.</p></header>' +
    '<div id="pl-body" aria-live="polite"></div></div>';
  var body = function () { return document.getElementById('pl-body'); };

  function f() { return window.__fb; }
  function uid() { try { var x = f(); return x && x.auth && x.auth.currentUser ? x.auth.currentUser.uid : null; } catch (e) { return null; } }
  function registry() { try { return window.EhsMix.today().registry || []; } catch (e) { return []; } }
  function regMap() { var m = {}; registry().forEach(function (g) { m[g.id] = g; }); return m; }
  function meta(id) { try { return window.EhsGameMeta ? window.EhsGameMeta.get(id) : null; } catch (e) { return null; } }
  function platforms() { try { return Object.keys(window.homeConnections || {}).filter(function (p) { return window.homeConnections[p]; }); } catch (e) { return []; } }
  function ctx(phase) { return { cfg: S.cfg, meta: meta, platforms: platforms(), phase: phase }; }
  function toast(m) { try { window.toast(m); } catch (e) {} }
  function sessionState() { try { return window.EhsMixSession && window.EhsMixSession.state(); } catch (e) { return null; } }

  /* ---------- البيانات ---------- */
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
  function save() {
    var x = f(), u = uid(), e = S.edit; if (!x || !u || !e) return;
    var v = Core.validate({ name: e.name, games: e.games }, registry(), ctx('save'));
    if (!v.ok) { paint(); return; }
    if (!e.id && S.lists.length >= Core.LISTS_MAX) { toast('وصلت للحد الأقصى: ' + ar(Core.LISTS_MAX) + ' قائمة'); return; }
    var id = e.id || newId(), old = S.lists.filter(function (l) { return l.id === id; })[0];
    var data = { name: v.name, games: v.games, v: 1, createdAt: x.serverTimestamp(), updatedAt: x.serverTimestamp() };
    var pr;
    if (old) { delete data.createdAt; pr = x.getDoc(x.doc(x.db, 'playlists', u, 'items', id)).then(function (s) { data.createdAt = s.data().createdAt; return x.setDoc(x.doc(x.db, 'playlists', u, 'items', id), data); }); }
    else pr = x.setDoc(x.doc(x.db, 'playlists', u, 'items', id), data);
    pr.then(function () { S.edit = null; toast('حُفظت القائمة'); return load(); }).then(paint).catch(function () { toast('تعذّر الحفظ، جرّب مرة ثانية'); });
  }
  function del(id) {
    var x = f(), u = uid(); if (!x || !u) return;
    if (!confirm('حذف القائمة؟ لا يتأثر شيء آخر.')) return;
    x.deleteDoc(x.doc(x.db, 'playlists', u, 'items', id)).then(function () { S.lists = S.lists.filter(function (l) { return l.id !== id; }); paint(); }).catch(function () { toast('تعذّر الحذف'); });
  }
  function start(id) {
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

  /* ---------- العرض ---------- */
  var nameOf = function (id, R) { return R[id] ? R[id].name : id; };
  function issuesHtml(v) {
    if (!v.issues.length) return '';
    return '<ul class="pl-iss">' + v.issues.map(function (i) { return '<li class="' + i.level + '">' + (i.level === 'block' ? 'يمنع: ' : 'تنبيه: ') + esc(i.msg) + '</li>'; }).join('') + '</ul>';
  }
  function listView() {
    var R = regMap(), live = sessionState();
    var h = '';
    if (live) h += '<div class="pl-live"><b>جلسة جارية الآن</b><span class="pl-note">أنهِها أو تابعها قبل بدء قائمة جديدة.</span><button type="button" class="pl-btn pri sm" data-pl="resume">متابعة الجلسة</button></div>';
    if (S.cfg.enabled === false) h += '<div class="pl-live"><b>قوائم التشغيل متوقفة مؤقتاً من إدارة الموقع.</b></div>';
    if (S.err) h += '<div class="pl-empty">' + esc(S.err) + '</div>';
    h += '<div class="pl-bar"><button type="button" class="pl-btn pri" data-pl="new"' + (S.cfg.enabled === false || !uid() ? ' disabled' : '') + '>قائمة جديدة</button><span class="pl-note">' + ar((S.lists || []).length) + ' من ' + ar(Core.LISTS_MAX) + ' قائمة</span></div>';
    if (!S.lists) return h + '<div class="pl-empty">جارٍ التحميل…</div>';
    if (!S.lists.length) return h + '<div class="pl-empty">لا قوائم بعد. أنشئ قائمتك الأولى: اختر لعبتين أو أكثر ورتّبهما.</div>';
    return h + '<div class="pl-grid">' + S.lists.map(function (l) {
      var v = Core.validate(l, registry(), ctx('start'));
      return '<article class="pl-card"><h3>' + esc(l.name) + '</h3><small>' + ar(l.games.length) + ' ألعاب بالترتيب</small><div class="pl-chips">' + l.games.map(function (g, i) { return '<span class="pl-chip">' + ar(i + 1) + '. ' + esc(nameOf(g, R)) + '</span>'; }).join('') + '</div>' +
        (v.ok ? '' : issuesHtml({ issues: v.issues.filter(function (i) { return i.level === 'block'; }) })) +
        '<div class="pl-acts"><button type="button" class="pl-btn pri sm" data-pl="start" data-id="' + esc(l.id) + '"' + (!v.ok || live ? ' disabled' : '') + '>ابدأ</button><button type="button" class="pl-btn sm" data-pl="edit" data-id="' + esc(l.id) + '">تعديل</button><button type="button" class="pl-btn sm" data-pl="dup" data-id="' + esc(l.id) + '">نسخ</button><button type="button" class="pl-btn sm bad" data-pl="del" data-id="' + esc(l.id) + '">حذف</button></div></article>';
    }).join('') + '</div>';
  }
  function editView() {
    var e = S.edit, R = regMap(), max = Core.maxFor(S.cfg), v = Core.validate({ name: e.name, games: e.games }, registry(), ctx('save'));
    var q = S.q.trim().toLowerCase(), pool = registry().filter(function (g) { return e.games.indexOf(g.id) < 0 && (!q || g.name.toLowerCase().indexOf(q) >= 0); });
    var picked = e.games.map(function (id, i) {
      return '<li class="pl-row"><span class="pl-num">' + ar(i + 1) + '</span><b>' + esc(nameOf(id, R)) + '</b>' +
        '<button type="button" data-pl="up" data-i="' + i + '" aria-label="تقديم"' + (i === 0 ? ' disabled' : '') + '>▲</button><button type="button" data-pl="dn" data-i="' + i + '" aria-label="تأخير"' + (i === e.games.length - 1 ? ' disabled' : '') + '>▼</button><button type="button" data-pl="rm" data-i="' + i + '" aria-label="إزالة">✕</button></li>';
    }).join('');
    var avail = pool.map(function (g) {
      var m = meta(g.id), blocked = (m && m.recOff) || !g.runnable || (S.cfg.disabledGames || []).indexOf(g.id) >= 0;
      return '<li class="pl-row"><b>' + esc(g.name) + '</b>' + (g.off ? '<small>صيانة</small>' : '') + (g.team ? '<small>فرق</small>' : '') + '<button type="button" data-pl="add" data-id="' + esc(g.id) + '"' + (blocked || e.games.length >= max ? ' disabled' : '') + ' aria-label="إضافة ' + esc(g.name) + '">＋</button></li>';
    }).join('');
    return '<div class="pl-edit"><div class="pl-box"><h2>' + (e.id ? 'تعديل القائمة' : 'قائمة جديدة') + '</h2><label for="pl-name">اسم القائمة</label><input type="text" id="pl-name" maxlength="' + Core.NAME_MAX + '" value="' + esc(e.name) + '" placeholder="مثال: ليلة التحدي"></div>' +
      '<div class="pl-cols"><section class="pl-box"><h2>ألعاب القائمة (' + ar(e.games.length) + ' من ' + ar(max) + ')</h2>' + (picked ? '<ol class="pl-list" style="padding:0">' + picked + '</ol>' : '<p class="pl-note">أضف لعبتين على الأقل من المكتبة.</p>') + '</section>' +
      '<section class="pl-box"><h2>المكتبة</h2><input type="search" id="pl-q" placeholder="ابحث عن لعبة" value="' + esc(S.q) + '" aria-label="ابحث عن لعبة"><ul class="pl-list">' + (avail || '<li class="pl-note">لا نتائج.</li>') + '</ul></section></div>' +
      issuesHtml(v) + '<p class="pl-note">كل لعبة تفتح إعدادها الأصلي عند دورها. نقاط القائمة (١٠٠/٧٥/٥٠ لكل مرحلة) منفصلة عن نقاط الحساب، وفوز اللعبة يُسجَّل كالعادة.</p>' +
      '<div class="pl-acts"><button type="button" class="pl-btn pri" data-pl="save"' + (v.ok ? '' : ' disabled') + '>حفظ القائمة</button><button type="button" class="pl-btn" data-pl="cancel">إلغاء</button></div></div>';
  }
  function paint() {
    var b = body(); if (!b) return;
    var keep = document.activeElement && document.activeElement.id, pos = document.activeElement && document.activeElement.selectionStart;
    b.innerHTML = S.edit ? editView() : listView();
    if (keep) { var el = document.getElementById(keep); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } }
  }
  function swap(i, j) { var g = S.edit.games; if (j < 0 || j >= g.length) return; var t = g[i]; g[i] = g[j]; g[j] = t; }

  host.addEventListener('input', function (ev) {
    if (!S.edit) return;
    if (ev.target.id === 'pl-name') { S.edit.name = ev.target.value; var v = Core.validate({ name: S.edit.name, games: S.edit.games }, registry(), ctx('save')); var sv = host.querySelector('[data-pl=save]'); if (sv) sv.disabled = !v.ok; var ul = host.querySelector('.pl-iss'); if (ul) ul.outerHTML = issuesHtml(v) || '<ul class="pl-iss"></ul>'; }
    else if (ev.target.id === 'pl-q') { S.q = ev.target.value; paint(); }
  });
  host.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-pl]'); if (!t) return;
    var k = t.dataset.pl, id = t.dataset.id, i = +t.dataset.i;
    if (k === 'new') { S.edit = { id: null, name: '', games: [] }; S.q = ''; }
    else if (k === 'edit') { var l = S.lists.filter(function (x) { return x.id === id; })[0]; if (l) { S.edit = { id: l.id, name: l.name, games: l.games.slice() }; S.q = ''; } }
    else if (k === 'dup') { var d = S.lists.filter(function (x) { return x.id === id; })[0]; if (d) { S.edit = { id: null, name: Core.cleanName(d.name + ' (نسخة)'), games: d.games.slice() }; S.q = ''; } }
    else if (k === 'del') return del(id);
    else if (k === 'start') return start(id);
    else if (k === 'resume') { try { window.show('dailymix'); } catch (e) {} return; }
    else if (k === 'cancel') S.edit = null;
    else if (k === 'save') return save();
    else if (k === 'add') { if (S.edit.games.length < Core.maxFor(S.cfg) && S.edit.games.indexOf(id) < 0) S.edit.games.push(id); }
    else if (k === 'rm') S.edit.games.splice(i, 1);
    else if (k === 'up') swap(i, i - 1);
    else if (k === 'dn') swap(i, i + 1);
    paint();
  });

  window.EhsPlaylist = { open: function () { S.edit = null; paint(); return load().then(paint); }, _state: S };
})();
