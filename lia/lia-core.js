/* LIA ON TOP — النواة (تُحمَّل لكل الزوار وهي صغيرة ولا تفعل شيئاً إلا لحساب مصرّح له).
 * الصلاحية الحقيقية تُفرض بقواعد Realtime Database (liaOnTop/*): قراءة config محصورة بالمالك وبحساب LiA المثبَّت فقط،
 * وكتابة X2 محصورة بالحساب المثبَّت وبحدّ المالك وبوقت الخادم (now). إخفاء الزر بالواجهة ليس حماية.
 * لا تحمّل CSS/واجهة إلا بعد نجاح قراءة config (أي بعد موافقة القواعد). */
(function () {
  'use strict';
  if (window.Lia) return;
  var OWNER_EMAIL = 'malshaifan1@gmail.com';
  var BASE = ((document.currentScript && document.currentScript.src) || '/lia/lia-core.js').replace(/[^/]*$/, '');
  var norm = function (u) { return String(u == null ? '' : u).trim().replace(/^@+/, '').replace(/^(tiktok|twitch|kick|youtube):/i, '').toLowerCase(); };
  var enc = function (k) { return String(k).replace(/[.$#\[\]\/%]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); }).slice(0, 120) || '_'; };

  var Lia = window.Lia = {
    config: null, allowed: false, isOwner: false, uid: '',
    x2: {}, offset: 0, _gifting: false,
    session: null, listeners: [], _unsubs: [], _loaded: false,
    on: function (fn) { this.listeners.push(fn); return function () { Lia.listeners = Lia.listeners.filter(function (f) { return f !== fn; }); }; },
    emit: function (what, arg) { this.listeners.forEach(function (f) { try { f(what, arg); } catch (e) {} }); },
    now: function () { return Date.now() + this.offset; },               // وقت الخادم التقريبي
    // نهاية X2 = بداية الخادم + المدة، أو لحظة الإيقاف إن كانت أبكر (كلها قيم يفرضها الخادم بالقواعد)
    x2EndsAt: function () { var x = this.x2 || {}; if (!x.startedAt || !x.minutes) return 0; var e = x.startedAt + x.minutes * 60000; return x.stoppedAt ? Math.min(e, x.stoppedAt) : e; },
    x2Active: function () { return this.allowed && this.now() < this.x2EndsAt(); },
    x2Remaining: function () { return Math.max(0, this.x2EndsAt() - this.now()); },
    perm: function (k) { return !!(this.allowed && (this.isOwner || (this.config && this.config.perms && this.config.perms[k] === true))); },
    norm: norm, enc: enc
  };

  function fbx() { return window.__fb || null; }
  function rref(path) { var fb = fbx(); return fb.rtdbRef(fb.rtdb, path); }

  /* ---------- مضاعفة الفوزات: يستدعيها recordWin بمعرّف ستريمر البث الحالي ---------- */
  window.__liaWinMultiplier = function (streamer) {
    try {
      if (!Lia.allowed || Lia._gifting || !Lia.x2Active() || !Lia.config) return 1;
      return norm(streamer) && norm(streamer) === norm(Lia.config.tiktok) ? 2 : 1;
    } catch (e) { return 1; }
  };

  /* ---------- جمع إحصائيات الجلسة من الفوزات الحقيقية ---------- */
  var GAP = 3 * 3600 * 1000;           // فجوة 3 ساعات بلا فوز = جلسة بث جديدة
  var saveTimer = null;
  function newSession(t) { return { id: 's' + t.toString(36), startedAt: t, lastAt: t, totals: { wins: 0, counted: 0, extra: 0, bonus: 0 }, games: {}, players: {}, x2Runs: 0 }; }
  function persistSoon() {
    if (saveTimer || !Lia.session || !Lia.perm('stats')) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      try { var s = Lia.session; fbx().rtdbSet(rref('liaOnTop/sessions/' + s.id), s); } catch (e) {}
    }, 8000);
  }
  /* يُستدعى من recordWin بعد احتساب الفوز فعلياً: base = المحتسب قبل X2، counted = بعده */
  window.__liaOnWin = function (ev) {
    try {
      if (!Lia.allowed || !Lia.config || norm(ev.streamer) !== norm(Lia.config.tiktok)) return;
      var t = Date.now(), s = Lia.session, counted = +ev.counted || 0, pk = enc(norm(ev.uid) || ev.name || '?');
      if (!s || t - s.lastAt > GAP) { s = Lia.session = newSession(t); }
      s.totals.bonus = s.totals.bonus || 0;
      if (Lia._gifting) {   // هدية/جائزة من LiA: فوزات إضافية محتسبة، وليست انتصاراً فعلياً
        s.totals.counted += counted; s.totals.bonus += counted;
        var gp = s.players[pk] || (s.players[pk] = { name: ev.name || norm(ev.uid), uid: norm(ev.uid), raw: String(ev.uid || ''), wins: 0, counted: 0, extra: 0, bonus: 0, games: {}, first: t, last: t });
        gp.counted += counted; gp.bonus = (gp.bonus || 0) + counted; Lia.emit('stats'); persistSoon(); return;
      }
      var base = +ev.base || 0, bonus = Math.max(0, +ev.bonus || 0), extra = Math.max(0, counted - base - bonus);
      s.lastAt = t; s.totals.wins += 1; s.totals.counted += counted; s.totals.extra += extra; s.totals.bonus += bonus;
      var g = s.games[enc(ev.game || '—')] || (s.games[enc(ev.game || '—')] = { name: ev.game || '—', wins: 0, counted: 0 }); g.wins++; g.counted += counted;
      var p = s.players[pk] || (s.players[pk] = { name: ev.name || norm(ev.uid), uid: norm(ev.uid), raw: String(ev.uid || ''), wins: 0, counted: 0, extra: 0, bonus: 0, games: {}, first: t, last: t });
      p.name = ev.name || p.name; p.wins++; p.counted += counted; p.extra += extra; p.bonus = (p.bonus || 0) + bonus; p.last = t; p.games[enc(ev.game || '—')] = (p.games[enc(ev.game || '—')] || 0) + 1;
      try { if (Lia.afterWin) Lia.afterWin(ev, s, pk, t); } catch (e) {}
      Lia.emit('stats'); persistSoon();
      if (Lia.x2Active()) audit('x2.win', { player: norm(ev.uid), game: ev.game, base: base, counted: counted });
    } catch (e) { /* لا نكسر احتساب الفوز أبداً */ }
  };

  function audit(type, data) {
    try { if (!Lia.allowed) return; var fb = fbx(); fb.rtdbSet(fb.rtdbRef(fb.rtdb, 'liaOnTop/audit/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), { at: fb.rtdbServerTimestamp(), by: Lia.uid, type: type, data: data || null }); } catch (e) {}
  }
  Lia.audit = audit;

  /* ---------- مضاعفة X2: بدء/إيقاف (الحد الأقصى يفرضه الخادم بالقواعد أيضاً) ---------- */
  Lia.startX2 = function (minutes) {
    var fb = fbx(); if (!this.perm('x2')) return Promise.reject(new Error('no-permission'));
    var max = +(this.config && this.config.x2MaxMinutes) || 60; minutes = Math.round(+minutes);
    if (!(minutes >= 1) || minutes > max) return Promise.reject(new Error('الحد الأقصى ' + max + ' دقيقة'));
    // startedAt = وقت الخادم (القواعد تشترط === now) والمدة minutes ≤ حد المالك؛ نهاية X2 تُشتق منهما عند الجميع
    return fb.rtdbSet(rref('liaOnTop/x2'), { startedAt: fb.rtdbServerTimestamp(), minutes: minutes, by: this.uid })
      .then(function () { if (Lia.session) Lia.session.x2Runs++; audit('x2.start', { minutes: minutes }); });
  };
  Lia.stopX2 = function () {
    var fb = fbx(); if (!this.perm('x2')) return Promise.reject(new Error('no-permission'));
    if (!Lia.x2Active()) return Promise.resolve();
    return fb.rtdbUpdate(rref('liaOnTop/x2'), { stoppedAt: fb.rtdbServerTimestamp() }).then(function () { audit('x2.stop', {}); });
  };

  /* ---------- الإقلاع: نقرأ config فقط لحساب مسجّل؛ القواعد هي القرار ---------- */
  function boot() {
    var fb = fbx(); if (!fb || !fb.auth || !fb.rtdb || !fb.rtdbOnValue) return;
    fb.onAuthStateChanged(fb.auth, function (user) {
      Lia._unsubs.forEach(function (u) { try { u(); } catch (e) {} }); Lia._unsubs = [];
      Lia.allowed = false; Lia.config = null; Lia.isOwner = false; Lia.uid = user ? user.uid : '';
      Lia.emit('auth');
      if (!user) return;
      Lia.isOwner = String(user.email || '').toLowerCase() === OWNER_EMAIL;
      Lia._unsubs.push(fb.rtdbOnValue(rref('.info/serverTimeOffset'), function (s) { Lia.offset = +s.val() || 0; }, function () {}));
      Lia._unsubs.push(fb.rtdbOnValue(rref('liaOnTop/config'), function (snap) {
        var c = snap.exists() ? snap.val() : null; Lia.config = c;
        // المالك لا يرى اللوحة ولا يستخدمها: تظهر لحساب LiA المثبَّت (uid) فقط. المالك يضبط الإعدادات من لوحة المالك لا من هنا.
        Lia.allowed = !!(c && c.uid === user.uid && c.enabled === true && !Lia.isOwner);
        if (Lia.allowed) { loadUi(); Lia._unsubs.push(fb.rtdbOnValue(rref('liaOnTop/x2'), function (s) { Lia.x2 = s.exists() ? s.val() : {}; Lia.emit('x2'); }, function () {})); }
        Lia.emit('config');
      }, function () { Lia.allowed = false; Lia.emit('config'); }));   // مرفوض بالقواعد = ليست LiA ولا المالك: لا شيء يظهر
    });
  }
  function chain(files) { var f = files.shift(); if (!f) return; var x = document.createElement('script'); x.src = BASE + f; x.onload = function () { chain(files); }; document.head.appendChild(x); }
  function loadUi() {
    if (Lia._loaded) return; Lia._loaded = true;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = BASE + 'lia.css'; document.head.appendChild(l);
    var s = document.createElement('script'); s.src = BASE + 'lia-engine.js'; s.onload = function () { chain(['lia-sprite.js', 'lia-ui.js', 'lia-sections.js']); }; document.head.appendChild(s);
  }
  Lia.BASE = BASE;
  if (fbx() && fbx().auth) boot(); else window.addEventListener('fb-ready', boot, { once: true });
})();
