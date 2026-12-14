/* نواة ألعاب (البطاقة الأخيرة · ورّط الستريمر · إجابة بلا توأم): كل الربط بأنظمة احسمها في مكان واحد.
   لا اتصال ولا حسابات ولا نقاط خاصة: homeRegisterGameListener / extractUser / followGateAllows / recordWin. */
(function () {
'use strict';
var games = {};
function $(id) { return document.getElementById(id); }
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function rnd(n) { var a = new Uint32Array(1), lim = 4294967296 - 4294967296 % n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function reduced() { return matchMedia('(prefers-reduced-motion:reduce)').matches; }
function toast(m) { try { window.toast(m); } catch (e) {} }

/* ---------- تطبيع العربية ---------- */
function norm(s) {
  var t = String(s || '').normalize('NFKC')
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '').trim();
  // «ال» التعريف تُشال بألف وصل فقط (أل/إل جزء من الكلمة: ألوان، ألماس)
  t = t.split(/\s+/).map(function (w) { return /^(وال|ال)/.test(w) && w.replace(/^و?ال/, '').length >= 2 ? w.replace(/^(و)?ال/, '$1') : w; }).join(' ');
  return t.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; })
    .toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

/* ---------- تصفية ما يظهر على الشاشة ---------- */
var BAD = ['كسمك','كس امك','قحبه','شرموط','منيوك','زبي','طيز','عرص','ديوث','لوطي','ابن الكلب','ابن القحبه','انيك','ينيك','متناك','fuck','shit','bitch','dick','pussy','nigg'].map(norm);
function unsafe(text) {
  var s = String(text || '');
  if (/(https?:|www\.|\.com\b|@[\w.]{3,}|[\w.]+@[\w.]+)/i.test(s)) return 'رابط أو حساب';
  if (/[\d٠-٩]([\s\-]?[\d٠-٩]){6,}/.test(s)) return 'رقم شخصي';
  var n = norm(s);
  return BAD.some(function (b) { return n.indexOf(b) >= 0; }) ? 'كلام مسيء' : '';
}

/* ---------- صوت مُولّد (بلا ملفات) ---------- */
var AC = null;
function tone(f, d, o) {
  o = o || {};
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    var t = AC.currentTime + (o.at || 0), osc = AC.createOscillator(), g = AC.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.12, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(g); g.connect(AC.destination); osc.start(t); osc.stop(t + d + 0.03);
  } catch (e) {}
}

function avatar(u, cls) {
  var a = el('span', 's3-av ' + (cls || '')), first = Array.from((u && u.nickname) || '؟')[0];
  if (u && u.avatar) {
    var i = el('img'); i.alt = ''; i.referrerPolicy = 'no-referrer';
    i.onerror = function () { a.textContent = first; };
    i.src = u.avatar; a.appendChild(i);
  } else a.textContent = first;
  return a;
}

function linked() { try { return homeHasActiveConnection(); } catch (e) { return false; } }
function connected() { return Object.keys(homeConnections).some(function (p) { var s = homeConnState[p]; return !!(homeConnections[p] && s && s.state === 'connected'); }); }
function streamerName() { var p = Object.keys(homeConnections)[0]; return (p && homeConnections[p] && homeConnections[p].username) || localStorage.getItem(STREAMER_USER_STORAGE_KEY) || ''; }

/* cfg: {tag, name, onOpen(), onMessage(player,text), onJoin(u), onLeave(uid), onReset(), onConn(bool)} */
function create(cfg) {
  var G = { tag: cfg.tag, name: cfg.name, players: new Map(), kicked: new Set(), phase: 'idle', sound: true, keyword: '' };
  var pending = new Map(), seen = new Set(), timers = new Set(), gen = 0, connTimer = null, recorded = -1;

  G.later = function (fn, ms) { var g = gen, t = setTimeout(function () { timers.delete(t); if (g === gen) fn(); }, ms); timers.add(t); return t; };
  G.clear = function () { gen++; timers.forEach(clearTimeout); timers.clear(); };
  G.sfx = function (name) {
    if (!G.sound) return;
    if (name === 'join') { tone(520, .09); tone(780, .12, { at: .07 }); }
    else if (name === 'tick') tone(900, .05, { type: 'square', vol: .04 });
    else if (name === 'flip') tone(320, .16, { type: 'triangle', to: 120 });
    else if (name === 'deal') tone(220 + rnd(120), .06, { type: 'triangle', vol: .07 });
    else if (name === 'suspense') for (var i = 0; i < 6; i++) tone(110 + i * 12, .14, { at: i * .17, type: 'sawtooth', vol: .05 });
    else if (name === 'out') tone(300, .5, { to: 70, type: 'triangle' });
    else if (name === 'win') [523, 659, 784, 1047].forEach(function (f, i) { tone(f, .35, { at: i * .12, type: 'triangle' }); });
    else if (name === 'pop') tone(640, .08, { to: 900 });
    else if (name === 'boing') tone(180, .3, { to: 520, type: 'triangle' });
    else if (name === 'clash') { tone(150, .25, { type: 'square', vol: .06 }); tone(158, .25, { type: 'square', vol: .06 }); }
    else if (name === 'talk') for (var k = 0; k < 7; k++) tone(240 + rnd(180), .06, { at: k * .09, type: 'square', vol: .035 });
  };
  G.tone = function (f, d, o) { if (G.sound) tone(f, d, o); };

  G.join = function (u) {
    if (!u || !u.uniqueId || G.players.has(u.uniqueId) || G.kicked.has(u.uniqueId)) return false;
    if (!followGateAllows(G.tag, u)) { pending.set(u.uniqueId, u); toast('⚠️ ' + (u.nickname || u.uniqueId) + ' لازم يتابع عشان ينضم'); return false; }
    G.players.set(u.uniqueId, u);
    try { announceDeveloperJoinIfApplicable(u); } catch (e) {}
    cfg.onJoin(u); G.mirror();
    return true;
  };
  G.remove = function (uid) { if (!G.players.delete(uid)) return; cfg.onLeave(uid); G.mirror(); };
  G.kick = function (uid) {
    var u = G.players.get(uid);
    if (!u || checkAndConsumeImmunity(u.uniqueId, u.nickname)) return;
    G.kicked.add(uid); G.remove(uid); toast('🚫 تم طرد ' + u.nickname);
  };
  G.mirror = function () { try { liveRoundsMirror(G.tag, G.players); } catch (e) {} };

  /* فوز واحد لكل مباراة: matchId يمنع التكرار */
  G.matchId = 0;
  G.win = function (users) {
    if (recorded === G.matchId) return; recorded = G.matchId;
    users.forEach(function (u) { if (!/^sim_/.test(u.uniqueId)) { try { recordWin(u, G.name, 1); } catch (e) { console.warn('[' + G.tag + '] recordWin', e); } } });
  };

  G.event = function (data) {
    var list = data.messages || (data.type ? [data] : []);
    list.forEach(function (msg) {
      var type = msg.type || msg.event;
      if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
        var text = String(msg.comment || msg.content || (msg.data && msg.data.comment) || '').trim();
        if (!text) return;
        var id = msg.msgId || msg.eventId || (msg.data && msg.data.msgId);
        if (id) { if (seen.has(id)) return; seen.add(id); if (seen.size > 4000) seen.delete(seen.values().next().value); }
        var u = extractUser(msg);
        if (handleAdminChatCommand(G.tag, text, u, { participantsMap: G.players, joinFn: G.join })) return;
        if (G.phase === 'idle' || G.kicked.has(u.uniqueId)) return;
        if (!G.players.has(u.uniqueId)) {
          var hit = false; try { hit = joinTextMatches(text, G.keyword, G.tag, u); } catch (e) {}
          if ((G.phase === 'lobby' || (G.canLate && G.canLate())) && (hit || norm(text) === norm(G.keyword))) G.join(u);
          return;
        }
        cfg.onMessage(G.players.get(u.uniqueId), text);
      } else if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
        var f = extractUser(msg);
        if (pending.has(f.uniqueId)) { pending.delete(f.uniqueId); f.isFollower = true; G.join(f); }
      }
    });
  };

  var live = {
    join: function (p) { G.join(liveCommandBuildSyntheticUser(p)); },
    leave: function (p) { G.remove(p.uniqueId); }
  };

  G.goSetup = function () { show('setup-' + G.tag); cfg.onSetup(); };
  G.setupError = function (m) { var e = $(G.tag + '-status'); if (e) { e.className = 'status-msg' + (m ? ' err' : ''); e.textContent = m || ''; } };
  /* يتحقق من الربط والكلمة ثم يفتح غرفة الانتظار */
  G.open = function (kw) {
    if (!linked()) {
      G.setupError('⚠️ اربط بثك أولاً (زر «ربط البث»)');
      try { homeSetQuickConnectResume(G.goSetup); homeOpenQuickConnect(); } catch (e) {}
      return false;
    }
    if (!norm(kw)) { G.setupError('⚠️ أدخل الكلمة المفتاحية'); return false; }
    G.setupError('');
    G.keyword = kw.trim();
    var s = streamerName();
    try { scoreCurrentStreamer = s; } catch (e) {}
    try { ownerRegisterActiveStreamer(G.tag, s, localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY), G.name); } catch (e) {}
    try { contestNoteActivity(); liveCommandsBoot(G.tag, live); } catch (e) {}
    G.clear(); G.players.clear(); G.kicked.clear(); pending.clear(); seen.clear(); G.mirror();
    G.phase = 'lobby'; G.matchId++;
    show(G.tag);
    homeRegisterGameListener(G.tag, G.event);
    if (!connTimer) connTimer = setInterval(function () { var p = $('pg-' + G.tag); if (p) p.dataset.conn = connected() ? 'on' : 'off'; }, 1000);
    cfg.onOpen();
    return true;
  };
  G.end = function () {
    G.clear(); G.phase = 'idle'; G.players.clear(); G.kicked.clear(); pending.clear(); seen.clear(); G.mirror();
    try { homeUnregisterGameListener(G.tag); } catch (e) {}
    clearInterval(connTimer); connTimer = null;
    cfg.onReset();
  };
  G.askReset = function () {
    if (!confirm('إعادة ضبط اللعبة ومسح اللاعبين؟')) return;
    var kw = G.keyword; G.end(); G.open(kw);
  };
  G.askKick = function () { kickModalOpen(G.tag, G.players, G.kick); };
  games[cfg.tag] = G;
  return G;
}

/* مغادرة صفحتي اللعبة تنهيها */
function onShow(page) {
  Object.keys(games).forEach(function (t) { if (page !== t && page !== 'setup-' + t && games[t].phase !== 'idle') games[t].end(); });
}

window.S3 = { home: function () { show($("pg-s3hub") ? "s3hub" : "home"); }, create: create, games: games, onShow: onShow, norm: norm, unsafe: unsafe, rnd: rnd, shuffle: shuffle, el: el, $: $, avatar: avatar, reduced: reduced };
})();
