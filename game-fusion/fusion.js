/* دمج الألعاب (gamefusion) — واجهة الدمج المعتمدة (fusion-redesign) مربوطة بسجل المكتبة الحقيقي وبث احسمها وحساب الستريمر.
   تُشغَّل مرة واحدة عبر EhsFusion.open() بعد تحميل المحرك والعوالم والأغلفة كسولاً. */
window.EhsFusionBoot = function (D) {
'use strict';
var root = document.getElementById('pg-gamefusion');
var F = window.Fusion, K = window.Kits, $ = function (s, r) { return (r || root).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || root).querySelectorAll(s)); };
var offs = [];
/* مستمعات المستند لا تعمل إلا لما يقع داخل صفحة الدمج (حتى لا تتأثر بقية الموقع) */
function listen(t, fn) { var w = function (e) { if (t !== 'keydown' && !(e.target && e.target.nodeType && root.contains(e.target))) return; fn(e); }; document.addEventListener(t, w); offs.push(function () { document.removeEventListener(t, w); }); }
/* يحلّ محل body:has(#pg-gamefusion.active:is([data-view=play],[data-view=setup])) — مراقب خفيف على عنصر واحد بدل محدِّد :has على الـbody */
var __imm = function () { document.body.classList.toggle('gf-immersive', root.classList.contains('active') && (root.dataset.view === 'play' || root.dataset.view === 'setup')); };
var __immMO = new MutationObserver(__imm); __immMO.observe(root, { attributes: true, attributeFilter: ['class', 'data-view'] }); __imm();
offs.push(function () { __immMO.disconnect(); document.body.classList.remove('gf-immersive'); });
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var G = {}, names = {};
function index() { Object.keys(G).forEach(function (k) { delete G[k]; delete names[k]; }); D.games.forEach(function (g) { G[g.id] = g; names[g.id] = g.name; }); }
index();
var holder = function (id) { return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><rect width="320" height="200" fill="#2a1c4c"/><text x="160" y="108" text-anchor="middle" fill="#EDE9FF" font-size="24" font-family="sans-serif">' + String((G[id] && G[id].name) || id).replace(/[<&]/g, '') + '</text></svg>'); };
var cover = function (id) { return D.covers[id] ? 'data:image/webp;base64,' + D.covers[id] : holder(id); };
var IMG = {}; var img = function (id) { if (!IMG[id]) { IMG[id] = new Image(); IMG[id].src = cover(id); } return IMG[id]; };
var col = function (id) { return D.col[id] || '#A78BFF'; };
var ready = function (ids) { return Promise.all(ids.map(function (i) { return img(i).decode().catch(function () {}); })); };
var CATS = { chat: 'شات جماعي', teams: 'فرق', luck: 'حظ وإقصاء', guess: 'تخمين', '3d': 'ثلاثية الأبعاد' };
var has = function (g, c) { return g.cat === c || g.extra.split(' ').indexOf(c) >= 0; };
var is3d = function (g) { return has(g, '3d'); };
var SMART = ['main','guessword','wai','rw','lsc','wr','draw','pgs','tt10','fg','ig','hq','wesh','ek','notwin','glz','volcanic-lands','harfnajat','ll','spaceodyssey'];
var FILTERS = [['all', 'الكل', function () { return true; }], ['2d', '2D', function (g) { return !is3d(g); }], ['3d', '3D', is3d], ['luck', 'حظ وإقصاء', function (g) { return has(g, 'luck'); }], ['smart', 'ذكاء وتخمين', function (g) { return has(g, 'guess') || SMART.indexOf(g.id) >= 0; }], ['teams', 'فرق', function (g) { return has(g, 'teams'); }], ['fast', 'سريعة', function (g) { return F.T[g.id].secs <= 16; }], ['new', 'الجديدة', function (g) { return /new/.test(g.badge); }]];
var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
var weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;

/* ── التخزين: حساب الستريمر (Firestore: gameFusions) + نسخة محلية لكل حساب — الطبقة في fusion-home.js ── */
var Store = {
  list: function () { return window.EhsFusionStore.list().filter(function (f) { return f && F.A[f.base] && F.T[f.add] && f.base !== f.add; }); },
  get: function (id) { return window.EhsFusionStore.get(id); },
  put: function (f, o) { return window.EhsFusionStore.put(f, o); },
  remove: function (id) { return window.EhsFusionStore.remove(id); }
};
var TRANSPARENT = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', covCache = {}, covTry = {};
/* الغلاف لا يُخزَّن: يُركَّب من تعريفه (اللعبتان + نمط التكوين + الاسم) عند العرض */
function coverFor(f) {
  var k = f.id + ':' + f.style + ':' + f.name + ':' + f.base + ':' + f.add;
  if (covCache[k]) return covCache[k];
  var A = img(f.base), B = img(f.add);
  if (!(A.complete && A.width && B.complete && B.width)) {
    if ((covTry[k] = (covTry[k] || 0) + 1) < 4) ready([f.base, f.add]).then(function () { if (root.dataset.view === 'lib') renderLibrary(); });
    return TRANSPARENT;
  }
  return (covCache[k] = coverData(F.compose(f.base, f.add, names, f.settings), f.style || 0, f.name));
}

/* ══ الصوت: محرك صغير مصمم للدمج ══ */
var ac, noiseBuf, sfxOn = true, muted = false;
try { muted = localStorage.getItem('ehs.gamefusion.mute') === '1'; } catch (e) {}
function audio() { if (!sfxOn || muted) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } }
function tone(out, f, at, dur, o) {
  o = o || {}; var t = ac.currentTime + at, osc = ac.createOscillator(), g = ac.createGain();
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.v || .09, t + (o.a || .015)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  osc.connect(g); g.connect(out || ac.destination); osc.start(t); osc.stop(t + dur + .05);
}
function whoosh(out, at, dur, from, to, v) {
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  var t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v || .12, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(out || ac.destination); s.start(t); s.stop(t + dur + .05);
}
var play = function (fn) { if (audio()) fn(); };
var SFX = {
  pickA: function () { play(function () { tone(0, 110, 0, .35, { v: .16 }); tone(0, 330, .02, .22, { type: 'triangle' }); whoosh(0, 0, .28, 300, 1800, .07); }); },
  pickB: function () { play(function () { tone(0, 146.8, 0, .35, { v: .16 }); tone(0, 494, .02, .22, { type: 'triangle' }); whoosh(0, 0, .28, 500, 2800, .07); }); },
  drop: function () { play(function () { tone(0, 392, 0, .18, { type: 'triangle', to: 196, v: .06 }); }); },
  link: function () { play(function () { tone(0, 220, .3, .5, { to: 880, type: 'sawtooth', v: .025 }); whoosh(0, .3, .5, 400, 3000, .06); }); },
  core: function () { play(function () { [261.6, 392, 523.3].forEach(function (f, i) { tone(0, f, .75 + i * .07, .7, { v: .06 }); }); }); },
  save: function () { play(function () { [523, 784, 1046].forEach(function (f, i) { tone(0, f, i * .08, .35, { type: 'triangle', v: .07 }); }); }); },
  out: function () { play(function () { tone(0, 220, 0, .3, { type: 'square', to: 70, v: .06 }); whoosh(0, 0, .3, 2000, 200, .08); }); },
  win: function () { play(function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(0, f, i * .11, .5, { type: 'triangle' }); }); tone(0, 130, 0, .9, { v: .14 }); }); },
  turn: function () { play(function () { tone(0, 588, 0, .09, { type: 'triangle', v: .05 }); }); },
  /* خط صوتي للمشهد كاملاً؛ يرجع دالة إيقاف */
  cinema: function () {
    if (!audio()) return function () {};
    var bus = ac.createGain(); bus.connect(ac.destination);
    tone(bus, 60, 0, .5, { v: .22 }); whoosh(bus, 0, .6, 150, 1200, .14);
    whoosh(bus, .55, .5, 300, 1600, .09); tone(bus, 196, .62, .7, { type: 'triangle' }); tone(bus, 98, .62, .7, { v: .12 });
    whoosh(bus, 1.35, .5, 500, 2600, .09); tone(bus, 247, 1.42, .7, { type: 'triangle' }); tone(bus, 123, 1.42, .7, { v: .12 });
    tone(bus, 80, 2.2, 1.3, { to: 640, type: 'sawtooth', v: .03, a: .9 }); for (var i = 0; i < 10; i++) tone(bus, 392 * Math.pow(2, [0, 3, 7, 10, 12][i % 5] / 12), 2.25 + i * .11, .14, { type: 'triangle', v: .035 });
    whoosh(bus, 3.4, 1.1, 200, 5000, .13);
    tone(bus, 55, 4.5, 1.1, { v: .3, a: .01 }); [261.6, 329.6, 392, 523.3, 784].forEach(function (f, i) { tone(bus, f, 4.5 + i * .035, 1.2, { type: 'triangle', v: .06 }); });
    return function (soft) { try { bus.gain.setTargetAtTime(0, ac.currentTime, soft ? .35 : .03); setTimeout(function () { bus.disconnect(); }, 1400); } catch (e) {} };
  }
};

var S = { a: null, b: null, filter: 'all', q: '', libq: '', cfg: null, editing: null, game: null, players: [] };

/* ══ حلقة رسم واحدة للعناصر الحية: تعمل فقط للمرئي منها ══ */
var anims = [], araf = 0, alast = 0;
function animate(cv, draw, fps) { if (!cv) return; anims = anims.filter(function (a) { return a.cv !== cv && a.cv.isConnected; }); anims.push({ cv: cv, draw: draw, gap: 1000 / (fps || (weak ? 20 : 30)), next: 0, done: false }); wake(); }
function wake() { if (!araf && !document.hidden) araf = requestAnimationFrame(tick); }
function tick(now) {
  araf = 0; anims = anims.filter(function (a) { return a.cv.isConnected; });
  var live = false;
  if ($('#fusion').classList.contains('on')) return;
  anims.forEach(function (a) {
    if (!a.cv.offsetParent || (calm && a.done)) return; live = true; if (now < a.next) return; a.next = now + a.gap;
    var r = a.cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    var d = Math.min(weak ? 1 : 2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w || !h) return;
    if (a.cv.width !== w || a.cv.height !== h) { a.cv.width = w; a.cv.height = h; }
    var c = a.cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, r.width, r.height); a.draw(c, r.width, r.height, calm ? 1.2 : now / 1000); a.done = true;
  });
  if (live) araf = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', wake); addEventListener('scroll', wake, { passive: true }); addEventListener('resize', function () { anims.forEach(function (a) { a.done = false; }); wake(); });

function view(v) { var RR = window.EhsFusionRenderers; if (RR) { if (v !== 'setup') RR.setup.hide(); if (v !== 'play') RR.lobby.hide(); } if (v !== 'play') { stopLoop(); endLive(); } $$('.view').forEach(function (e) { e.classList.toggle('on', e.id === 'v-' + v); }); root.dataset.view = v; window.scrollTo(0, 0); wake(); }

/* ══ المكتبة ══ */
function tile(g, extra) {
  return '<article class="gtile" style="--c:' + col(g.id) + '"><div class="art"><img src="' + cover(g.id) + '" alt="" loading="lazy">' + (/new/.test(g.badge) ? '<span class="flagnew">جديد</span>' : '') + '</div><img class="mech" src="' + K.icon(g.id) + '" alt=""><div class="meta"><h3>' + esc(g.name) + '</h3><span>' + (CATS[g.cat] || '') + (is3d(g) && g.cat !== '3d' ? ' · 3D' : '') + '</span></div>' + extra + '</article>';
}
function gameCard(g) { return tile(g, '<button class="use" data-use="' + g.id + '" aria-label="ادمج ' + esc(g.name) + '">ادمجها</button>'); }
function fusionCard() {
  return '<article class="fx-card"><div class="fx-art"><div class="half h1"><img src="' + cover('cw') + '" alt=""></div><div class="half h2"><img src="' + cover('rou') + '" alt=""></div><canvas id="fxc" aria-hidden="true"></canvas>' +
    '<div class="reactor" aria-hidden="true"><i></i><i></i><img src="' + D.logo + '" alt=""></div><div class="say">اصنع دمجك</div></div><div class="fx-body"><h2>دمج الألعاب</h2><p>اختر لعبتين واصنع تجربة جديدة.</p><button class="forge" data-lab><span>ادخل غرفة الدمج</span></button></div></article>';
}
function savedCard(f) {
  return '<article class="scard" style="--a:' + col(f.base) + ';--b:' + col(f.add) + '"><div class="scard-art"><img src="' + coverFor(f) + '" alt=""><span class="seal">دمج خاص</span></div><div class="scard-body"><h3>' + esc(f.name) + '</h3><div class="pair"><img src="' + cover(f.base) + '" alt=""><span>' + esc(names[f.base]) + '</span><b>×</b><img src="' + cover(f.add) + '" alt=""><span>' + esc(names[f.add]) + '</span></div><div class="row"><button class="btn gold" data-run="' + esc(f.id) + '">تشغيل</button><button class="btn ghost" data-edit="' + esc(f.id) + '">تعديل</button><button class="btn ghost" data-del="' + esc(f.id) + '">حذف</button></div></div></article>';
}
function renderLibrary() {
  var q = F.norm(S.libq), m = function (s) { return !q || F.norm(s).indexOf(q) >= 0; };
  var saved = Store.list().filter(function (f) { return m(f.name + ' ' + names[f.base] + ' ' + names[f.add]); });
  $('#libhero').innerHTML = m('دمج الألعاب') ? fusionCard() : '';
  $('#libsaved').innerHTML = saved.length ? '<h2 class="sec">دمجاتك</h2><div class="sgrid">' + saved.map(savedCard).join('') + '</div>' : '';
  $('#libgrid').innerHTML = D.games.filter(function (g) { return m(g.name + ' ' + g.desc); }).map(gameCard).join('');
  var n = D.games.length; $('#libcount').textContent = n + ' لعبة · ' + (n * (n - 1) / 2) + ' تركيبة · ' + (n * (n - 1)) + ' مرتّبة · ' + Store.list().length + ' دمج محفوظ';
  animate($('#fxc'), function (c, w, h, t) {
    var hot = $('.fx-card').matches(':hover,:focus-within'), T = hot ? t : .6, R = h * .42;
    K.scene(c, 'cw', T, w * (hot ? .7 : .78), h * .5, R, hot ? 1 : .55); K.scene(c, 'rou', T, w * (hot ? .3 : .22), h * .5, R, hot ? 1 : .55);
  });
}

/* ══ غرفة الدمج ══ */
function renderPicks() {
  var f = FILTERS.filter(function (x) { return x[0] === S.filter; })[0][2], q = F.norm(S.q);
  $('#picks').innerHTML = D.games.filter(function (g) { return f(g) && (!q || F.norm(g.name).indexOf(q) >= 0); }).map(function (g) {
    return '<button class="pick" data-pick="' + g.id + '" style="--c:' + col(g.id) + '" title="' + esc(F.T[g.id].gives) + '"><span class="art"><img src="' + cover(g.id) + '" alt="" loading="lazy"></span><img class="mech" src="' + K.icon(g.id) + '" alt=""><span class="nm">' + esc(g.name) + '</span><span class="ct">' + (CATS[g.cat] || '') + '</span><i class="state"></i></button>';
  }).join('') || '<p class="note">ما فيه لعبة بهذا الاسم. امسح البحث أو غيّر التصنيف.</p>';
  $$('#filters button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.f === S.filter); });
  syncPicks();
}
function syncPicks() {
  $$('#picks .pick').forEach(function (b) { var s = S.a === b.dataset.pick ? 'a' : S.b === b.dataset.pick ? 'b' : ''; b.dataset.sel = s; b.setAttribute('aria-pressed', !!s); $('.state', b).textContent = s ? 'تم الاختيار · ' + (s === 'a' ? 'أساسية' : 'مضافة') : ''; });
}
var SIGIL = {
  a: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6l18 10-18 10L6 16z"/><path d="M6 25l18 10 18-10M6 33l18 10 18-10"/></svg>',
  b: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17" stroke-dasharray="20 7"/><path d="M27 8L15 27h9l-3 14 13-20h-9z"/></svg>'
};
var SAMPLES = { a: ['cw', 'volcanic-lands', 'cr'], b: ['rou', 'lastcard', 'main'] };
function slot(side) {
  var id = S[side], role = side === 'a' ? 'اللعبة الأساسية' : 'اللعبة المضافة';
  var waiting = !id && (side === 'a' ? !S.a : !!S.a);
  var inner = id
    ? '<img class="pcover" src="' + cover(id) + '" alt=""><canvas data-pad="' + side + '" aria-hidden="true"></canvas><div class="plabel"><small>' + role + '</small><b>' + esc(names[id]) + '</b><em>' + esc(side === 'a' ? F.A[id].world : F.T[id].gives) + '</em></div><button class="x" data-clear="' + side + '" aria-label="إلغاء ' + esc(names[id]) + '">✕</button>'
    : '<div class="fan" aria-hidden="true">' + SAMPLES[side].map(function (s) { return '<img src="' + cover(s) + '" alt="">'; }).join('') + '</div><canvas data-pad="' + side + '" aria-hidden="true"></canvas><div class="plabel empty">' + SIGIL[side] + '<b>' + role + '</b><em>' + (waiting ? (side === 'a' ? 'اختر من المكتبة' : 'بانتظار اختيارك') : side === 'a' ? 'العالم والهدف' : 'الميكانيكية الجديدة') + '</em></div>';
  var note = side === 'a' && id ? '<div class="rdnote" role="note">شكل وتصميم الراوند راح يكون بطابع (' + esc(names[id]) + ')</div>' : '';
  return '<div class="pad ' + side + (id ? ' full' : '') + (waiting ? ' wait' : '') + '" style="--c:' + (id ? col(id) : side === 'a' ? '#FFC53D' : '#A78BFF') + '"><div class="pin">' + inner + '</div>' + note + '</div>';
}
function cfgNow() { return S.a && S.b && F.compose(S.a, S.b, names, S.cfg && S.cfg.base === S.a && S.cfg.add === S.b ? S.cfg.settings : null); }
function ratio(cfg) { return '<div class="ratio">' + cfg.events.filter(function (e) { return e.pct; }).map(function (e) { return '<div style="flex:' + e.pct + '"><b>' + e.pct + '٪</b> ' + esc(e.label) + '</div>'; }).join('') + '</div>'; }
function renderBench() {
  var ch = $('#chamber'), cfg = cfgNow(), n = !!S.a + !!S.b;
  ch.style.setProperty('--a', S.a ? col(S.a) : '#4b3a86'); ch.style.setProperty('--b', S.b ? col(S.b) : '#4b3a86');
  ch.dataset.n = n;
  $('#bench').innerHTML = slot('a') +
    '<div class="core"><svg viewBox="0 0 120 120" aria-hidden="true"><g class="r1"><circle cx="60" cy="60" r="54"/></g><g class="r2"><path class="ha' + (S.a ? ' lit' : '') + '" d="M60 18A42 42 0 0 1 60 102"/><path class="hb' + (S.b ? ' lit' : '') + '" d="M60 102A42 42 0 0 1 60 18"/></g><g class="r3"><path d="M60 34l26 26-26 26-26-26z"/></g></svg><button class="swap" data-swap ' + (n === 2 ? '' : 'disabled') + ' aria-label="بدّل ترتيب اللعبتين" title="بدّل الترتيب">⇄</button></div>' +
    slot('b') + '<svg class="wires" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path class="' + (S.a ? 'on' : '') + '" style="stroke:var(--a)" d="M78 0V9H50V20"/><path class="' + (S.b ? 'on' : '') + '" style="stroke:var(--b)" d="M22 0V9H50V20"/></svg>';
  var rev = cfg && F.compose(S.b, S.a, names);
  $('#status').innerHTML = '<i class="' + (S.a ? 'on' : '') + '" style="--c:var(--a)"></i><i class="' + (S.b ? 'on' : '') + '" style="--c:var(--b)"></i><span>' + (n === 2 ? 'التركيبة جاهزة' : n ? 'باقي لعبة وحدة' : 'اختر اللعبة الأساسية') + '</span>';
  $('#preview').innerHTML = cfg ? '<h2>' + esc(cfg.name) + '</h2><p>' + esc(cfg.win) + '</p>' + ratio(cfg) + '<p class="note">لو عكست الترتيب: العالم «' + esc(F.A[S.b].world) + '»، و' + esc(rev.win) + '</p>' : '<p class="note">' + (S.a ? esc(F.A[S.a].law) : S.b ? esc(F.T[S.b].gives) : 'الأساسية تحدد العالم والفوز، والمضافة تغيّر طريقة اللعب داخله.') + '</p>';
  var forge = function () { return '<button class="forge' + (cfg ? ' ready' : '') + '" ' + (cfg ? 'data-fuse' : 'disabled') + '><img class="h ha" src="' + (S.a ? K.icon(S.a) : D.logo) + '" alt=""><span>' + (cfg ? 'ابدأ الدمج' : 'اختر لعبتين') + '</span><img class="h hb" src="' + (S.b ? K.icon(S.b) : D.logo) + '" alt=""></button>'; };
  $('#forgebox').innerHTML = forge();
  $('#dock').innerHTML = ['a', 'b'].map(function (s) { var id = S[s]; return '<button class="mini" ' + (id ? 'data-clear="' + s + '" aria-label="إلغاء ' + esc(names[id]) + '"' : 'disabled aria-label="خانة فارغة"') + ' style="--c:' + (id ? col(id) : '#4b3a86') + '">' + (id ? '<img src="' + cover(id) + '" alt="">' : SIGIL[s]) + '</button>'; }).join('') + forge().replace('data-fuse', 'data-fuse data-docked');
  ['a', 'b'].forEach(function (side) {
    animate($('#bench canvas[data-pad="' + side + '"]'), function (c, w, h, t) {
      var id = S[side];
      if (!id) { K.scene(c, side === 'a' ? 'cw' : 'rou', t * .25, w / 2, h * .42, Math.min(w, h) * .42, .14); return; }
      var k = K.kit(id, t), born = Math.min(1, (performance.now() - (S.born || 0)) / 700);
      /* عناصر اللعبة تدور حول المنصة */
      k.items.slice(0, 6).forEach(function (it, i) { var a = i / Math.min(6, k.items.length) * 6.283 + t * .25, rx = w * .4, ry = h * .3; K.item(c, it, w / 2 + Math.cos(a) * rx * born, h * .4 + Math.sin(a) * ry * born, Math.min(w, h) * .5, Math.min(1, .3 / it.s + .25), born * .95); });
    });
  });
}
function choose(id) {
  var was = S.a === id ? 'a' : S.b === id ? 'b' : null, from = $('[data-pick="' + id + '"]'), back = was && $('.pad.' + was);
  var fromR = was ? back.getBoundingClientRect() : from && from.getBoundingClientRect();
  if (S.a === id) S.a = null; else if (S.b === id) S.b = null; else if (!S.a) S.a = id; else S.b = id;
  S.editing = S.editing && Store.get(S.editing) ? S.editing : null; S.born = performance.now();
  var side = S.a === id ? 'a' : S.b === id ? 'b' : null;
  if (side) { (side === 'a' ? SFX.pickA : SFX.pickB)(); if (S.a && S.b) { SFX.link(); SFX.core(); } } else SFX.drop();
  syncPicks(); renderBench();
  if (!fromR || calm || root.classList.contains('still')) return;
  var target = side ? $('.pad.' + side) : from; if (!target) return;
  var tr = target.getBoundingClientRect();
  /* على الجوال: إذا المنصة خارج الشاشة يطير الغلاف للشريط السفلي */
  if (side && (tr.bottom < 60 || tr.top > innerHeight)) tr = $$('#dock .mini')[side === 'a' ? 0 : 1].getBoundingClientRect();
  if (!tr.width) return;
  [0, 1, 2].forEach(function (i) {
    var fl = img(id).cloneNode(); fl.className = 'flyer'; fl.style.cssText = '--c:' + col(id) + ';left:' + fromR.left + 'px;top:' + fromR.top + 'px;width:' + fromR.width + 'px;height:' + fromR.width * .625 + 'px'; root.appendChild(fl);
    var dx = tr.left - fromR.left, dy = tr.top - fromR.top, sc = tr.width / fromR.width;
    fl.animate([{ transform: 'translate(0,0) scale(1.08)', opacity: i ? .35 / i : 1 }, { transform: 'translate(' + dx * .45 + 'px,' + (dy * .45 - 60) + 'px) scale(' + (1 + sc) * .55 + ') rotate(' + (side === 'b' ? 6 : -6) + 'deg)', opacity: i ? .3 / i : 1, offset: .5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')', opacity: 0 }], { duration: 560, delay: i * 55, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' }).onfinish = function () { fl.remove(); };
  });
}
function openLab(preset) { if (preset) { S.a = preset; S.b = null; } S.cfg = null; S.editing = null; S.born = performance.now(); view('lab'); renderPicks(); renderBench(); }

/* ══ المشهد السينمائي (٥٫٨ ثوانٍ) ══ */
var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, seg = function (t, a, b) { return clamp((t - a) / (b - a)); };
var out = function (p) { return 1 - Math.pow(1 - p, 3); }, io = function (p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
var lerp = function (a, b, p) { return a + (b - a) * p; };
function coverFit(c, im, x, y, w, h) { if (!im.width) return; var s = Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); c.restore(); }
function txt(c, s, x, y, size, color, max, weight) { var fs = size; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; do { c.font = (weight || 800) + ' ' + fs + 'px Alexandria,Tajawal,sans-serif'; fs -= 2; } while (max && c.measureText(s).width > max && fs > 11); c.fillStyle = color; c.fillText(s, x, y); }
/* عالم لعبة كاملاً مع كاميرا 2.5D: خلفية الغلاف ثم طبقة العالم ثم العناصر بعمق متفاوت */
function world(c, W, H, id, t, p, alpha, role, sub, dir) {
  if (alpha <= 0) return;
  var cam = out(p), R = Math.min(W * .42, H * .3), cx = W / 2 + dir * (1 - cam) * W * .25, cy = H * .47;
  c.save(); c.globalAlpha = alpha;
  c.save(); c.globalAlpha = alpha * .28; var z = 1.15 + p * .18; coverFit(c, img(id), W / 2 - W * z / 2 - dir * p * 30, H / 2 - H * z / 2, W * z, H * z); c.restore();
  c.fillStyle = 'rgba(9,4,20,.45)'; c.fillRect(0, 0, W, H);
  var k = K.kit(id, t);
  c.save(); c.translate(cx - dir * p * 26, cy); c.scale(.85 + cam * .2, .85 + cam * .2); k.back(c, R); c.restore();
  k.items.forEach(function (it, i) { var depth = 1 + ((i % 3) - 1) * .16, q = out(clamp(p * 1.8 - i * .06)); K.item(c, it, cx + it.x * R * depth * (.3 + .7 * q) - dir * p * 40 * (depth - 1) * 3, cy + it.y * R * depth, R, depth * q * 1.05); });
  c.globalAlpha = alpha * out(clamp(p * 2));
  c.fillStyle = col(id); c.fillRect(W / 2 - 34, H * .13 - 30, 68, 4);
  txt(c, names[id], W / 2, H * .13, Math.min(46, W * .09), '#F3EFFF', W * .9);
  txt(c, role + ' · ' + sub, W / 2, H * .13 + 38, Math.min(18, W * .042), '#C4B0FF', W * .9, 500);
  c.restore();
}
function ringRatio(c, x, y, r, cfg, p) {
  var ev = cfg.events.filter(function (e) { return e.pct; }), a = -Math.PI / 2;
  ev.forEach(function (e, i) { var span = e.pct / 100 * 6.283 * out(p); c.beginPath(); c.arc(x, y, r, a, a + span - (ev.length > 1 ? .04 : 0)); c.strokeStyle = i ? col(cfg.base) : '#FFC53D'; c.lineWidth = Math.max(6, r * .07); c.stroke(); a += span; });
}
var cine = null;
function fuse(cfg, done) {
  if (cine) return;
  var box = $('#fusion'), cv = $('canvas', box), c = cv.getContext('2d'), still = !cfg.settings.motion || calm;
  var A = cfg.base, B = cfg.add, made = new Image(); made.src = coverData(cfg, 0, null, true);
  var DUR = still ? 1.1 : 5.8, t0 = null, stop = SFX.cinema(), raf = 0, finished = false;
  var from = ['a', 'b'].map(function (s) { var el = $('.pad.' + s); var r = el && el.getBoundingClientRect(); return r && r.width && r.bottom > 0 && r.top < innerHeight ? [r.left + r.width / 2, r.top + r.height / 2, r.width] : null; });
  var finish = function (skipped) { if (finished) return; finished = true; cancelAnimationFrame(raf); stop(!skipped); cine = null; root.classList.remove('charging'); box.classList.remove('on'); $('#skip').onclick = null; done(); wake(); };
  cine = { finish: finish };
  $('#skip').onclick = function () { finish(true); };
  delete cv.dataset.t; root.classList.add('charging'); box.classList.add('on'); $('#skip').focus();
  function frame(now) {
    if (t0 === null) t0 = now;
    var el = (now - t0) / 1000, t = still ? 4.6 + el : Math.min(el, DUR), W = innerWidth, H = innerHeight, d = weak ? 1 : Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
    var mx = W / 2, my = H * .47, R = Math.min(W * .42, H * .3), ca = col(A), cb = col(B);
    c.fillStyle = '#090414'; c.globalAlpha = still ? 1 : seg(t, 0, .35); c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    /* أرضية المشهد: حلقات منظورية */
    c.save(); c.translate(mx, H * .8); c.scale(1, .28); for (var i = 1; i < 7; i++) { c.beginPath(); c.arc(0, 0, i * W * .11 * (still ? 1 : .9 + seg(t, 0, .6) * .1), 0, 6.283); c.strokeStyle = 'rgba(196,176,255,' + (.14 - i * .016) + ')'; c.lineWidth = 3; c.stroke(); } c.restore();
    if (t < .75) { /* ١: الدخول — الغلافان ينسحبان للمركز وتتصل خطوط الطاقة */
      var p = io(seg(t, 0, .6)), fade = 1 - seg(t, .6, .75);
      [A, B].forEach(function (id, k) { var f = from[k] || [k ? -W * .2 : W * 1.2, my, W * .3], side = k ? -1 : 1, x = lerp(f[0], mx + side * Math.min(W * .24, 260), p), y = lerp(f[1], my, p), w = lerp(f[2], Math.min(W * .42, 320), p);
        c.globalAlpha = fade; coverFit(c, img(id), x - w / 2, y - w * .31, w, w * .62); c.strokeStyle = col(id); c.lineWidth = 3; c.strokeRect(x - w / 2, y - w * .31, w, w * .62); });
      c.globalAlpha = fade * seg(t, .2, .5);
      for (var j = -2; j <= 2; j++) { c.beginPath(); c.moveTo(mx + Math.min(W * .24, 260) * .5, my + j * 14); c.bezierCurveTo(mx + 30, my + j * 50, mx - 30, my - j * 50, mx - Math.min(W * .24, 260) * .5, my - j * 14); c.strokeStyle = j % 2 ? ca : cb; c.lineWidth = 2; c.setLineDash([14, 10]); c.lineDashOffset = -t * 220; c.stroke(); }
      c.setLineDash([]); c.globalAlpha = 1;
    }
    /* ٢ و٣: عالم كل لعبة */
    world(c, W, H, A, t, seg(t, .6, 1.5), seg(t, .6, .8) * (1 - seg(t, 1.35, 1.55)), 'العالم', F.A[A].world, 1);
    world(c, W, H, B, t, seg(t, 1.4, 2.3), seg(t, 1.4, 1.6) * (1 - seg(t, 2.15, 2.35)), 'الميكانيكية', F.T[B].title, -1);
    /* ٤: تفاعل — عناصر الأساسية تأخذ مدارها حول تكوين المضافة وتتصل به */
    var mixA = seg(t, 2.2, 2.45) * (1 - seg(t, 3.9, 4.4));
    if (mixA > 0 && !still) {
      var q = io(seg(t, 2.25, 3.1)), gather = io(seg(t, 3.4, 4.4)), ka = K.kit(A, t), kb = K.kit(B, t), nodes = [];
      c.save(); c.globalAlpha = mixA;
      c.save(); c.translate(mx, my); c.globalAlpha = mixA * .8; c.scale(1 - gather * .6, 1 - gather * .6); ka.back(c, R * 1.15); c.rotate(gather * 1.2); kb.back(c, R * .8); c.restore();
      var bn = kb.items.slice(0, 9);
      bn.forEach(function (it, i) { var x = mx + lerp(-W * .5, it.x * R * .62, q) * (1 - gather), y = my + it.y * R * .62 * (1 - gather); nodes.push([x, y]); K.item(c, it, x, y, R, .72 * (1 - gather * .6), mixA); });
      ka.items.slice(0, 10).forEach(function (it, i, all) {
        var a = i / all.length * 6.283 + seg(t, 2.4, 4.4) * 2.6, ox = Math.cos(a) * R * 1.12, oy = Math.sin(a) * R * .92;
        var x = mx + lerp(W * .55 + it.x * R, ox, q) * (1 - gather), y = my + lerp(it.y * R, oy, q) * (1 - gather), n = nodes[i % nodes.length];
        var link = seg(t, 2.75 + i * .045, 3.15 + i * .045);
        if (link > 0 && n) { var ex = lerp(x, n[0], out(link)), ey = lerp(y, n[1], out(link)); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2, (y + ey) / 2 - 40, ex, ey); c.strokeStyle = i % 2 ? ca : cb; c.lineWidth = 2; c.stroke(); c.beginPath(); c.arc(ex, ey, 4, 0, 6.283); c.fillStyle = '#FFC53D'; c.fill(); }
        K.item(c, it, x, y, R, .7 * (1 - gather * .6), mixA);
      });
      var rp = seg(t, 2.9, 3.5);
      if (rp > 0) { ringRatio(c, mx, my, Math.min(R * 1.3, H * .8 - my - 28) * (1 - gather * .5), cfg, rp);
        var ev = cfg.events.filter(function (e) { return e.pct; });
        ev.forEach(function (e, i) { var y = H * .8 + i * 40; c.globalAlpha = mixA * out(seg(t, 2.95 + i * .2, 3.25 + i * .2)); txt(c, e.pct + '٪  ' + e.label, mx, y, Math.min(24, W * .05), i ? '#F3EFFF' : '#FFC53D', W * .9); }); }
      c.restore();
    }
    /* ٥: إعادة التشكيل — شرائح من العالمين تبني البطاقة والخطوط تصير إطاراً */
    var cw = Math.min(W * .86, 560, H * .72), ch = cw * .625, cy = H * .46, rf = seg(t, 3.45, 4.5);
    if (rf > 0 && t < 4.55 && !still) {
      var N = weak ? 7 : 12;
      for (var s = 0; s < N; s++) { var pr = out(clamp(rf * 1.6 - (s / N) * .6)), dir = s % 2 ? 1 : -1, sw = cw / N, x = mx - cw / 2 + s * sw, y = cy - ch / 2 + (1 - pr) * dir * H * .7, im = img(s % 2 ? A : B);
        if (!im.width || pr <= 0) continue; c.save(); c.beginPath(); c.rect(x, y, sw + 1, ch); c.clip(); c.globalAlpha = Math.min(1, pr * 1.3); coverFit(c, im, mx - cw / 2, y, cw, ch); c.restore(); }
      var fr = io(seg(t, 3.9, 4.5)), per = 2 * (cw + ch) + 40; c.setLineDash([per * fr, per]); c.strokeStyle = '#FFC53D'; c.lineWidth = 3; c.strokeRect(mx - cw / 2 - 6, cy - ch / 2 - 6, cw + 12, ch + 12); c.setLineDash([]);
    }
    /* ٦: الكشف — البطاقة تعيش: عناصر اللعبتين تتحرك حولها */
    var rv = still ? seg(el, 0, .3) : seg(t, 4.4, 4.9);
    if (rv > 0 && made.complete) {
      var e = out(rv), lit = seg(t, 4.45, 5.3);
      c.save(); c.translate(mx, cy);
      /* أشعة الإضاءة النهائية */
      c.save(); c.rotate(t * .12); c.globalAlpha = .1 * e; for (var r = 0; r < 14; r++) { c.rotate(6.283 / 14); c.beginPath(); c.moveTo(0, 0); c.lineTo(cw, -cw * .06); c.lineTo(cw, cw * .06); c.fillStyle = r % 2 ? ca : cb; c.fill(); } c.restore();
      var sc = lerp(1.18, 1, e), tilt = still ? 0 : (1 - e) * .5 + Math.sin(t * 1.4) * .03; c.transform(sc * Math.cos(tilt), sc * Math.sin(tilt) * .12, 0, sc, 0, 0); c.globalAlpha = e;
      c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(-cw / 2 + 10, -ch / 2 + 18, cw, ch);
      c.drawImage(made, -cw / 2, -ch / 2, cw, ch); c.strokeStyle = '#FFC53D'; c.lineWidth = 3; c.strokeRect(-cw / 2 - 6, -ch / 2 - 6, cw + 12, ch + 12);
      if (lit < 1) { c.save(); c.beginPath(); c.rect(-cw / 2, -ch / 2, cw, ch); c.clip(); c.globalAlpha = .28; c.fillStyle = '#fff'; c.transform(1, 0, -.4, 1, 0, 0); c.fillRect(lerp(-cw, cw, lit), -ch / 2, cw * .14, ch); c.restore(); }
      c.restore();
      [A, B].forEach(function (id, k) { K.kit(id, t).items.slice(0, 3).forEach(function (it, i) { var side = k ? -1 : 1; K.item(c, it, mx + side * (cw * .54 + Math.sin(t * 1.3 + i * 2) * 8), cy + (i - 1) * ch * .34 + Math.sin(t * 2 + i + k) * 6, Math.min(cw, 420) * .2, Math.min(1.2, .34 / it.s), e); }); });
      c.globalAlpha = still ? 1 : out(seg(t, 4.7, 5.1));
      txt(c, 'تم الدمج', mx, Math.max(46, cy - ch / 2 - 62), Math.min(44, W * .09), '#FFC53D');
      txt(c, cfg.name, mx, cy + ch / 2 + 48, Math.min(30, W * .06), '#F3EFFF', W * .9);
      txt(c, cfg.win, mx, cy + ch / 2 + 84, 16, '#C4B0FF', W * .9, 500);
      c.globalAlpha = 1;
    }
    cv.dataset.t = t.toFixed(2);
    if (el < DUR) raf = requestAnimationFrame(frame); else finish(false);
  }
  raf = requestAnimationFrame(frame);
}

/* ══ الغلاف المركّب: ثلاثة تكوينات بأصول اللعبتين ══ */
var STYLES = ['المشهد', 'الحلقة', 'الطبقات'];
var cache = {};
function coverData(cfg, style, title, noTitle) {
  var cv = document.createElement('canvas'); cv.width = 640; cv.height = 400; var c = cv.getContext('2d'), A = img(cfg.base), B = img(cfg.add), ca = col(cfg.base), cb = col(cfg.add);
  var card = function (im, x, y, w, rot, edge) { c.save(); c.translate(x, y); c.rotate(rot); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 24; c.shadowOffsetY = 12; c.fillStyle = '#140a2c'; c.fillRect(-w / 2, -w * .31, w, w * .62); c.shadowColor = 'transparent'; coverFit(c, im, -w / 2, -w * .31, w, w * .62); c.strokeStyle = edge; c.lineWidth = 4; c.strokeRect(-w / 2, -w * .31, w, w * .62); c.restore(); };
  var beam = function (color, x, a) { c.save(); c.globalAlpha = a; c.fillStyle = color; c.beginPath(); c.moveTo(x, -20); c.lineTo(x + 70, -20); c.lineTo(x - 90, 420); c.lineTo(x - 250, 420); c.fill(); c.restore(); };
  var bits = function (id, pts, R, sc) { var k = K.kit(id, 1.1); pts.forEach(function (p, i) { var it = k.items[(i * 2) % k.items.length]; K.item(c, it, p[0], p[1], R, Math.min(1.6, sc / it.s), 1); }); };
  c.fillStyle = '#120a24'; c.fillRect(0, 0, 640, 400);
  c.globalAlpha = style === 2 ? .7 : .45; coverFit(c, B, -20, -20, 680, 440); c.globalAlpha = 1;
  beam(cb, 520, .22); beam(ca, 260, .2);
  if (style === 0) { /* المشهد: عالم المضافة خلفاً وعناصر الأساسية في المقدمة */
    c.save(); c.translate(320, 170); c.globalAlpha = .8; K.kit(cfg.add, 1.1).back(c, 230); c.restore();
    K.scene(c, cfg.add, 1.1, 320, 160, 190, .55);
    c.save(); c.translate(320, 190); c.beginPath(); for (var i = 0; i < 6; i++) { var a = i / 6 * 6.283; c.lineTo(Math.cos(a) * 138, Math.sin(a) * 138); } c.closePath(); c.save(); c.clip(); coverFit(c, A, -200, -140, 400, 280); c.restore(); c.beginPath(); for (var j = 0; j < 6; j++) c.lineTo(Math.cos(j / 6 * 6.283) * 138, Math.sin(j / 6 * 6.283) * 138); c.closePath(); c.strokeStyle = '#FFC53D'; c.lineWidth = 6; c.stroke(); c.restore();
    bits(cfg.base, [[96, 238], [548, 228], [150, 92]], 100, .9);
  } else if (style === 1) { /* الحلقة: الأساسية في القلب وميكانيكية المضافة تطوّقها */
    c.save(); c.beginPath(); c.arc(320, 176, 112, 0, 6.283); c.clip(); coverFit(c, A, 170, 60, 300, 232); c.restore();
    [[120, ca, 8, []], [146, '#FFC53D', 3, [30, 14]], [168, cb, 2, [6, 10]]].forEach(function (r) { c.beginPath(); c.arc(320, 176, r[0], 0, 6.283); c.setLineDash(r[3]); c.strokeStyle = r[1]; c.lineWidth = r[2]; c.stroke(); }); c.setLineDash([]);
    bits(cfg.add, [0, 1, 2, 3, 4, 5].map(function (i) { var a = i / 6 * 6.283 - .5; return [320 + Math.cos(a) * 214, 176 + Math.sin(a) * 138]; }), 100, .66);
  } else { /* الطبقات */
    card(B, 408, 138, 330, .1, cb); card(A, 246, 196, 360, -.07, ca);
    bits(cfg.add, [[548, 250], [590, 76]], 100, .72); bits(cfg.base, [[66, 84], [96, 286], [452, 262]], 100, .66);
  }
  var shade = c.createLinearGradient(0, 260, 0, 400); shade.addColorStop(0, 'rgba(9,4,20,0)'); shade.addColorStop(.55, 'rgba(9,4,20,.94)'); c.fillStyle = shade; c.fillRect(0, 260, 640, 140);
  c.fillStyle = ca; c.fillRect(320, 396, 320, 4); c.fillStyle = cb; c.fillRect(0, 396, 320, 4);
  if (!noTitle) { txt(c, title || cfg.name, 320, 348, 40, '#F3EFFF', 600); txt(c, 'احسمها · دمج خاص', 320, 380, 15, '#FFC53D', 600, 700); }
  return cv.toDataURL('image/jpeg', .84);
}

/* ══ صفحة النتيجة: إصدار جديد ══ */
var SET = { 'الجولة': [['maxPlayers', 'عدد المشاركين', 2, 60], ['turnSeconds', 'ثواني الدور (٠ = حسب اللعبة)', 0, 120], ['maxTurns', 'حد الأدوار', 5, 100]], 'ميزان الدمج': [['strength', 'قوة اللعبة المضافة ٪', 10, 100], ['target', 'هدف الفوز', 2, 40]] };
function rulePanels(cfg) {
  var a = F.A[cfg.base], t = F.T[cfg.add];
  var first = { country: 'المؤشر يختار دولة فتنكشف', player: 'صاحب القرار يحدد لاعباً برقمه', card: 'بطاقة تنقلب وصاحبها يخرج', box: 'صندوق يُفتح: إقصاء أو حصانة', bomb: 'القنبلة تنتقل بالأرقام', risk: 'خاطر أو انسحب' }[a.kind] || a.law;
  var second = t.decision === 'player' ? 'يتبدّل القرار: اختيار لاعب مباشرة' : t.gives;
  return [['من ' + names[cfg.base], first, 'p0'], ['من ' + names[cfg.add], second, 'p1'], ['الفوز', cfg.win, 'p2']].map(function (p) { return '<figure class="rp"><canvas id="' + p[2] + '" aria-hidden="true"></canvas><figcaption><small>' + esc(p[0]) + '</small>' + esc(p[1]) + '</figcaption></figure>'; }).join('');
}
function pointer(c, x, y) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 24); c.lineTo(7, 18); c.lineTo(12, 28); c.lineTo(17, 25); c.lineTo(12, 16); c.lineTo(21, 15); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#140a2c'; c.lineWidth = 2; c.stroke(); c.restore(); }
/* المؤشر يتنقل بين عناصر العالم ويثبت على المختار */
function pickDemo(c, w, h, t, shape, n) {
  var i = Math.floor(t / 1.8) % n, p = io(clamp((t / 1.8 % 1) * 1.8)), prev = (i + n - 1) % n;
  var pos = function (k) { return [w * (.18 + (k % 3) * .32), h * (.3 + Math.floor(k / 3) * .4)]; };
  for (var k = 0; k < n; k++) { var q = pos(k), on = k === i && p > .92; c.save(); c.translate(q[0], q[1]); if (on) { c.beginPath(); c.arc(0, 0, h * .2, 0, 6.283); c.strokeStyle = '#FFC53D'; c.lineWidth = 3; c.stroke(); c.scale(1.12, 1.12); } K.shape[shape](c, h * .3, k); c.restore(); }
  var a = pos(prev), b = pos(i); pointer(c, lerp(a[0], b[0], p) + 6, lerp(a[1], b[1], p) + 6);
}
function animatePanels(cfg) {
  var a = F.A[cfg.base], t = F.T[cfg.add];
  var shapeOf = { country: 'flag', player: 'player', card: 'card', box: 'box' };
  animate($('#p0'), function (c, w, h, T) { if (shapeOf[a.kind]) { if (a.kind === 'country') { c.save(); c.translate(w / 2, h / 2); K.kit('cw', T).back(c, w * .48); c.restore(); } pickDemo(c, w, h, T, shapeOf[a.kind], 6); } else K.scene(c, cfg.base, T, w / 2, h / 2, Math.min(w, h * 1.3) * .44); });
  animate($('#p1'), function (c, w, h, T) { if (t.decision === 'player') pickDemo(c, w, h, T, 'player', 6); else if (t.decision === 'country') pickDemo(c, w, h, T, 'flag', 6); else K.scene(c, cfg.add, T, w / 2, h / 2, Math.min(w, h * 1.3) * .44); });
  animate($('#p2'), function (c, w, h, T) { ringRatio(c, w / 2, h / 2, h * .38, cfg, clamp((T % 6) / 1.2)); c.save(); c.translate(w / 2, h / 2 + Math.sin(T * 2) * 3); K.shape.crown(c, h * .42); c.restore(); });
}
function renderResult() {
  var cfg = S.cfg, s = cfg.settings, a = F.A[cfg.base];
  var num = function (f) { return '<div class="stp"><label for="set-' + f[0] + '">' + f[1] + '</label><div><button type="button" data-step="' + f[0] + '" data-d="-1" aria-label="أقل">−</button><input id="set-' + f[0] + '" type="number" data-set="' + f[0] + '" min="' + f[2] + '" max="' + f[3] + '" value="' + s[f[0]] + '"><button type="button" data-step="' + f[0] + '" data-d="1" aria-label="أكثر">+</button></div></div>'; };
  var tog = function (f) { return '<label class="tog"><input type="checkbox" data-set="' + f[0] + '"' + (s[f[0]] ? ' checked' : '') + '><i></i>' + f[1] + '</label>'; };
  $('#v-result').innerHTML = '<div class="release" style="--a:' + col(cfg.base) + ';--b:' + col(cfg.add) + '">' +
    '<header class="hero"><img class="hbg" src="' + cover(cfg.add) + '" alt=""><div class="hcover"><img alt="غلاف ' + esc(cfg.name) + '" src="' + coverData(cfg, 0) + '"></div><div class="htext"><span class="seal">إصدار جديد</span><h1>' + esc(cfg.name) + '</h1><div class="pair"><img src="' + cover(cfg.base) + '" alt=""><span>' + esc(names[cfg.base]) + '</span><b>×</b><img src="' + cover(cfg.add) + '" alt=""><span>' + esc(names[cfg.add]) + '</span></div><p>' + esc(cfg.why) + '</p><div class="row cta"><button class="btn gold big" data-start>ابدأ اللعب</button><button class="btn" data-save>احفظ الدمج</button><button class="btn ghost" data-back>تعديل الدمج</button></div></div></header>' +
    '<div class="status-msg" id="gamefusion-status" role="alert"></div><h2 class="sec">كيف تنلعب</h2><div class="panels">' + rulePanels(cfg) + '</div>' + ratio(cfg) + '<p class="note">' + esc(cfg.timing) + ' · ' + esc(cfg.join) + '</p>' +
    '<div class="cmds"><span>أوامر الشات</span>' + cfg.commands.filter(function (v, i, l) { return v && l.indexOf(v) === i; }).map(function (v) { return '<b>' + esc(v) + '</b>'; }).join('') + '</div>' +
    '<details class="fold"><summary>القواعد كاملة</summary><ul>' + cfg.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></details>' +
    '<details class="fold" id="setfold"><summary>إعدادات الدمج</summary><div class="setgrid"><fieldset><legend>الانضمام</legend><div class="stp"><label for="set-keyword">الكلمة المفتاحية</label><input id="set-keyword" type="text" data-set="keyword" value="' + esc(s.keyword) + '" maxlength="20"></div></fieldset>' +
    Object.keys(SET).map(function (k) { return '<fieldset><legend>' + k + '</legend>' + SET[k].filter(function (f) { return f[0] !== 'target' || s.target; }).map(num).join('') + '</fieldset>'; }).join('') +
    '<fieldset><legend>المؤثرات والقوانين</legend>' + [['sfx', 'المؤثرات الصوتية'], ['motion', 'المؤثرات البصرية'], ['late', 'السماح باللاعب المتأخر']].concat(a.type === 'pick' ? [['selfPick', 'السماح باختيار النفس'], ['shields', 'الحصانة']] : []).map(tog).join('') + '</fieldset></div></details></div>';
  view('result'); animatePanels(cfg);
}
function setSetting(el) {
  var k = el.dataset.set, v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Math.round(Math.max(+el.min, Math.min(+el.max, +el.value || +el.min))) : (el.value.trim() || 'دخول');
  var s = Object.assign({}, S.cfg.settings); s[k] = v; S.cfg = F.compose(S.cfg.base, S.cfg.add, names, s); sfxOn = s.sfx;
  root.classList.toggle('still', !s.motion);
  var y = scrollY, open = $('#setfold').open, f = document.activeElement && document.activeElement.id; renderResult(); $('#setfold').open = open; window.scrollTo(0, y); if (f && $('#' + f)) $('#' + f).focus();
}
function saveDialog() {
  var cf = S.cfg, ed = S.editing && Store.get(S.editing), dl = $('#dlg'), cur = ed ? ed.style : 0;
  var ideas = [cf.name, 'حرب ' + names[cf.base] + ' المتطورة', 'تحدي ' + names[cf.base] + ' و' + names[cf.add]];
  var shots = STYLES.map(function (n, i) { return coverData(cf, i, ed ? ed.name : null); });
  dl.innerHTML = '<form method="dialog"><h2>احفظ الدمج</h2><img class="big" id="bigcov" alt="معاينة الغلاف" src="' + shots[cur] + '"><div class="styles" role="radiogroup" aria-label="تكوين الغلاف">' + STYLES.map(function (n, i) { return '<label><input type="radio" name="cv" value="' + i + '"' + (i === cur ? ' checked' : '') + '><img src="' + shots[i] + '" alt=""><span>' + n + '</span></label>'; }).join('') + '</div><label class="fld">اسم الدمج<input type="text" id="fname" maxlength="40" value="' + esc(ed ? ed.name : ideas[0]) + '"></label><div class="ideas">' + ideas.map(function (n) { return '<button type="button" data-idea>' + esc(n) + '</button>'; }).join('') + '</div><p class="note">' + esc(cf.win) + ' · ' + cf.rules.length + ' قواعد · تنحفظ إعداداتك الحالية</p><div class="row"><button type="button" class="btn gold" id="okSave">تأكيد الحفظ</button><button class="btn ghost">إلغاء</button></div></form>';
  dl.showModal();
  var redraw = function () { var i = +$('input[name=cv]:checked', dl).value; $('#bigcov').src = coverData(cf, i, $('#fname').value.trim() || cf.name); };
  redraw();
  dl.onchange = redraw; $('#fname').oninput = redraw;
  $$('[data-idea]', dl).forEach(function (b) { b.onclick = function () { $('#fname').value = b.textContent; redraw(); }; });
  $('#okSave').onclick = function () {
    var name = $('#fname').value.trim() || cf.name, style = +$('input[name=cv]:checked', dl).value;
    var f = { id: ed ? ed.id : 'gf-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name, base: cf.base, add: cf.add, rulesVersion: F.VERSION, settings: cf.settings, style: style, created: ed ? ed.created : new Date().toISOString(), lastPlayed: ed ? ed.lastPlayed : null };
    S.editing = f.id; dl.close(); SFX.save();
    Store.put(f).then(function (r) { toast(r.cloud ? 'انحفظ «' + name + '» في حسابك وظهر في المكتبة' : r.local ? 'انحفظ «' + name + '» على هذا الجهاز فقط (' + r.why + ')' : 'تعذّر حفظ الدمج: ' + r.why); renderLibrary(); });
    renderLibrary();
  };
}
function toast(m) { var t = $('#gf-toast'); t.textContent = m; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(function () { t.hidden = true; }, 3500); }
function loadSaved(id, run) {
  var f = Store.get(id); if (!f) return;
  if (!G[f.base] || !G[f.add]) return toast('إحدى لعبتي هذا الدمج غير متاحة حالياً (صيانة أو أُزيلت من المكتبة)');
  S.a = f.base; S.b = f.add; S.cfg = F.compose(f.base, f.add, names, f.settings); S.editing = id; sfxOn = S.cfg.settings.sfx; root.classList.toggle('still', !S.cfg.settings.motion);
  ready([f.base, f.add]).then(function () { if (run) { f.lastPlayed = new Date().toISOString(); Store.put(f); startLobby(); } else renderResult(); });
}

/* ══ اللعب: بث احسمها الحقيقي (S3 ← homeRegisterGameListener / extractUser / followGateAllows / recordWin) أو وضع تجربة معلن ══ */
var TEST = ['أحمد','محمد','خالد','عبدالله','سلطان','نورة','سارة','فهد','ريم','تركي','لمى','ماجد'];
var HUE = ['#FFC53D','#A78BFF','#34D399','#F87171','#22D3EE','#EC4899','#FB923C','#a3e635'];
var isTest = function (p) { var m = S.byId[p.id]; return !!(m && m.test); };
var av = function (p) { var m = S.byId[p.id], u = m && m.avatar; return '<span class="av" style="background:' + HUE[(p.num - 1) % 8] + '">' + (u ? '<img src="' + esc(u) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : esc(Array.from(p.name)[0] || '؟')) + '</span>'; };
var loop = 0, auto = false, ui = {}, live = null, idc = 0;
S.byId = {}; S.mode = 'live';
function stopLoop() { clearInterval(loop); loop = 0; }
function setMode(m) { S.mode = m; root.dataset.mode = m; var e = $('#gf-env'); e.textContent = m === 'test' ? 'وضع تجربة: مشاركون ورسائل تجريبية ولا تُحتسب نتائجه' : ''; e.className = 'env' + (m === 'test' ? ' test' : ''); }
function showPlay() { view('play'); buildPlay(); renderPlay(); syncHeader(); }
/* ربط البث: كل شيء عبر نواة ألعاب الستريمر المشتركة (لا نظام مستقل) */
function liveCtl() {
  if (live) return live;
  if (!window.S3) return null;
  live = window.S3.create({ tag: 'gamefusion', name: 'دمج الألعاب',
    onSetup: function () {},
    onOpen: function () { setMode('live'); S.players = []; S.byId = {}; S.game = null; ui = { who: '' }; showPlay(); },
    onJoin: liveJoin, onLeave: liveLeave, onMessage: liveMsg,
    onReset: function () { stopLoop(); S.game = null; S.players = []; S.byId = {}; } });
  live.goSetup = function () { try { window.show('gamefusion'); } catch (e) {} startLobby(); };   // يُستأنف بعد الربط السريع
  live.canLate = function () { return !!(S.mode === 'live' && S.cfg && S.cfg.settings.late && S.game && !S.game.winners); };
  return live;
}
function endLive() { if (live && live.phase !== 'idle') live.end(); }
function liveJoin(u) {
  if (S.players.length >= S.cfg.settings.maxPlayers) { live.players.delete(u.uniqueId); toast('اكتمل عدد المشاركين'); return; }
  var p = { id: u.uniqueId, name: String(u.nickname || u.uniqueId).slice(0, 24), avatar: u.avatar || '', user: u };
  S.players.push(p); S.byId[p.id] = p; SFX.drop();
  if (S.game && !S.game.winners) S.game.addPlayer(p);
  renderPlay();
}
function liveLeave(uid) {
  S.players = S.players.filter(function (p) { return p.id !== uid; });
  if (S.game && !S.game.winners) { S.game.remove(uid); after(); } else renderPlay();
}
function liveMsg(user, text) { if (S.game && !S.game.winners) { S.game.message(user.uniqueId, text); afterSoon(); } }
function afterSoon() { if (ui.soon) return; ui.soon = setTimeout(function () { ui.soon = 0; after(); }, 120); }
function openSetup() {
  var RR = window.EhsFusionRenderers; if (!S.cfg) return;
  view('setup');
  RR.setup.show({ cfg: S.cfg, names: names, onStart: function (o) { startLobby(false, o); }, onTest: function (o) { startLobby(true, o); }, onBack: function () { view('result'); } });
}
function startLobby(test, opts) {
  S.game = null; auto = false; stopLoop();
  if (opts) { S.cfg = F.compose(S.cfg.base, S.cfg.add, names, Object.assign({}, S.cfg.settings, opts)); }
  if (test) {
    endLive(); setMode('test'); idc = 0; S.byId = {}; S.players = [];
    TEST.slice(0, 5).forEach(addPlayer); showPlay(); return;
  }
  var L = liveCtl(); if (!L) return toast('تعذّر تهيئة ربط البث');
  if (L.phase !== 'idle') L.end();
  L.open(S.cfg.settings.keyword);   // يتحقق من الربط والكلمة ثم يفتح غرفة الانتظار (onOpen يعرضها)، وإلا يفتح الربط السريع ويستأنف
}
function addPlayer(name) {
  name = String(name).trim().slice(0, 18);
  if (!name || (S.cfg && S.players.length >= S.cfg.settings.maxPlayers) || S.players.some(function (p) { return p.name === name; })) return false;
  var hue = HUE[idc % 8], svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="' + hue + '"/><circle cx="32" cy="25" r="11" fill="#150a2c" opacity=".75"/><path d="M10 60c2-14 12-20 22-20s20 6 22 20z" fill="#150a2c" opacity=".75"/></svg>';
  var p = { id: 'sim_' + (++idc), name: name, test: true, avatar: 'data:image/svg+xml;utf8,' + encodeURIComponent(svg) }; S.players.push(p); S.byId[p.id] = p;
  if (S.game && !S.game.winners && S.cfg.settings.late) S.game.addPlayer(p);
  return true;
}
function buildPlay() {
  var d3 = F.A[S.cfg.base].d3 || is3d(G[S.cfg.base]), test = S.mode === 'test';
  var sim = '<div class="box"><b>محاكي الشات</b><div class="row" style="margin:8px 0"><select id="who" aria-label="المرسل" style="flex:1"></select></div><form id="chat" class="row"><input type="text" id="msg" placeholder="اكتب الرسالة" autocomplete="off" style="flex:1" aria-label="رسالة الشات"><button class="btn sm">أرسل</button></form><div class="row" style="margin-top:8px"><button class="btn sm ghost" data-bot>رد تجريبي</button><button class="btn sm ghost" data-auto aria-pressed="false">لعب تلقائي</button></div></div>';
  var add = '<form id="addp" class="row" style="margin:8px 0"><input type="text" id="pname" placeholder="اسم مشارك تجريبي" style="flex:1" aria-label="اسم المشارك"><button class="btn sm ghost">أضف</button></form>';
  /* الراوند بالشاشة الكاملة: لا عمود جانبي. أدوات الاختبار (محاكي الشات/المشاركون/السجل) في نافذة منفصلة تُفتح وتُغلق، وتوجد في وضع التجربة فقط */
  $('#v-play').innerHTML = '<div class="play" style="--a:' + col(S.cfg.base) + ';--b:' + col(S.cfg.add) + '"><div class="stage' + (d3 ? ' d3' : '') + '" id="stage"></div></div>' +
    (test ? '<button class="gf-tools-btn" data-tools aria-label="أدوات الاختبار">أدوات الاختبار</button><p class="gf-testtag">وضع تجربة: لا تُحتسب النتائج</p>' : '') +
    '<dialog id="gf-tools" class="gf-tools"><div class="row" style="justify-content:space-between"><h2>أدوات الاختبار</h2><button class="btn sm ghost" data-tools-close>إغلاق</button></div><p class="note">محاكاة معلنة للاختبار فقط، لا تُحتسب نتائجها.</p>' + (test ? sim : '') + '<div class="box"><b>المشاركون <span id="count"></span></b>' + (test ? add : '') + '<div class="plist" id="plist"></div></div><div class="box"><b>سجل الجولة</b><div class="log" id="log" aria-live="polite"></div></div></dialog>';
  ui = { who: '' }; syncHeader();
}
/* الهيدر الموحّد الحقيقي لألعاب الستريمر (ehsmaha-stream-header): الأزرار تعمل مع حالة اللعبة المدمجة نفسها */
var hdr = null;
function mountHeader() {
  if (hdr || !window.EhsmahaStreamerHeader) return;
  var liveOn = function () { return S.mode === 'live' && live && live.phase !== 'idle'; };
  hdr = window.EhsmahaStreamerHeader.mount($('#gf-header'), { actions: {
    home: function () { leave(); try { window.show('home'); } catch (e) {} },
    kick: function () { if (liveOn()) live.askKick(); else toast('الطرد متاح مع البث المباشر؛ في التجربة احذف المشارك من أدوات الاختبار'); },
    late: function () { S.cfg.settings.late = !S.cfg.settings.late; toast(S.cfg.settings.late ? 'استقبال اللاعبين المتأخرين مفتوح' : 'استقبال اللاعبين المتأخرين مغلق'); syncHeader(); renderPlay(); },
    reset: function () { if (liveOn()) live.askReset(); else if (S.cfg) startLobby(true); }
  } });
}
function syncHeader() { if (!hdr) return; hdr.setLate({ on: !!(S.cfg && S.cfg.settings.late), count: 0 }); hdr.setDisabled('kick', !(S.mode === 'live' && live && live.phase !== 'idle') && S.mode !== 'test'); }
function begin() {
  if (S.players.length < 2) return toast('لازم مشاركين اثنين على الأقل');
  stopLoop();
  if (S.mode === 'live' && live) { live.matchId++; live.phase = 'play'; }   // matchId جديد لكل جولة: فوز واحد مسجَّل لكل جولة
  S.game = new F.Game(S.cfg, S.players.slice(0, S.cfg.settings.maxPlayers)); S.recorded = false; advanceTurn(); loop = setInterval(step, 250);
}
/* نهاية الجولة: يُسجَّل الفوز مرة واحدة فقط وللمشاركين الحقيقيين وحدهم (ids التجربة sim_ تُستثنى أيضاً داخل النواة) */
function recordResult(g) {
  if (S.mode !== 'live' || !live) return;
  var users = (g.winners || []).map(function (w) { var m = S.byId[w.id]; return m && !m.test ? m.user : null; }).filter(Boolean);
  if (users.length) live.win(users);
  live.phase = 'lobby';
}
function leave() { var RR0 = window.EhsFusionRenderers; if (RR0) { RR0.setup.hide(); RR0.lobby.hide(); } var s0 = $('#stage'); if (s0 && s0._r) { s0._r.unmount(); s0._r = null; s0._g = null; } stopLoop(); if (cine) cine.finish(true); endLive(); S.game = null; if (ac) try { ac.suspend(); } catch (e) {} }
function advanceTurn() { var g = S.game; ui.cine = false; ui.drawn = null; g.next(); SFX.turn(); ui.shown = g.phase; renderPlay(); }
function step() {
  var g = S.game; if (!g || g.winners) return;
  if (g.phase === 'trial' || g.phase === 'pick') {
    if (auto && (ui.bt = (ui.bt || 0) + 1) % 5 === 0 && !(g.phase === 'trial' && g.trial.hostAct && g.x.elapsed() > 5)) { g.botStep(); after(); }
    if (g.phase === 'trial' && g.trial.hostAct && auto && g.x.elapsed() > 5) { if (g.state.host === 'sniper') g.host(1 + Math.floor(Math.random() * 16)); else if (g.state.host === 'open') g.host(1); else if (g.state.host === 'choose') g.host(Object.keys(g.state.v)[0]); after(); }
    if (g.tick()) return after();
    var bar = $('.timer i'); if (bar) bar.style.transform = 'scaleX(' + Math.max(0, 1 - g.x.elapsed() / g.secs) + ')';
    liveChallenge(); var st0 = $('#stage'); if (st0 && st0._r && st0._r.tick) st0._r.tick(g);
  } else if ((auto || S.mode === 'live') && g.phase === 'result' && (ui.rt = (ui.rt || 0) + 1) > (auto ? 7 : 24)) { ui.rt = 0; advanceTurn(); }   /* مباشر: الدور التالي تلقائياً بعد ٦ ثوانٍ (والزر يدوياً متاح) */
}
/* يُستدعى بعد أي فعل */
function after() {
  var g = S.game; if (!g) return;
  var outs = g.fx.filter(function (f) { return f.t === 'out'; });
  if (outs.length && ui.fxTurn !== g.turn + ':' + outs.length) { ui.fxTurn = g.turn + ':' + outs.length; SFX.out(); }
  if (g.winners) { SFX.win(); stopLoop(); if (!S.recorded) { S.recorded = true; recordResult(g); } }
  if (g.phase !== ui.shown) { ui.shown = g.phase; }
  renderPlay();
}
function challengeHtml(g) {
  var t = g.state, T = g.trial, el = g.x.elapsed(), h = '';
  if (t.flag) { var f = t.flag, cols = f[2].split(','); h += '<svg width="180" height="110" viewBox="0 0 180 110" role="img" aria-label="علم">' + (f[1] === 'v' || f[1] === 'h' ? cols.map(function (c, i) { return f[1] === 'v' ? '<rect x="' + i * 180 / cols.length + '" width="' + 180 / cols.length + '" height="110" fill="' + c + '"/>' : '<rect y="' + i * 110 / cols.length + '" height="' + 110 / cols.length + '" width="180" fill="' + c + '"/>'; }).join('') : '<rect width="180" height="110" fill="' + f[1] + '"/><circle cx="90" cy="55" r="32" fill="' + f[3] + '"/>') + '</svg>'; }
  if (t.marks) h += t.marks.slice(-3).map(function (m) { return '<div class="tiles">' + m.map(function (c) { return '<b class="' + ['', 'y', 'g'][c[1]] + '">' + esc(c[0]) + '</b>'; }).join('') + '</div>'; }).join('');
  if (t.big) h += '';
  if (t.opts) h += '<div class="tiles">' + t.opts.map(function (o, i) { return '<span class="opt">' + (i + 1) + ' · ' + esc(o) + '</span>'; }).join('') + '</div>';
  if (t.list) h += '<div class="tiles">' + t.list.map(function (w, i) { return '<span class="opt">' + (t.got[i] ? esc(w) : i + 1) + '</span>'; }).join('') + '</div>';
  if (t.tries) h += t.tries.slice(-5).map(function (r) { return '<p>' + r[0] + ' — ' + r[1] + ' في مكانه، ' + r[2] + ' في غير مكانه</p>'; }).join('');
  if (t.grid) { var C = ['#c2334d', '#2563c9', '#12805a', '#b38416']; h += el < t.peek ? '<p>احفظ الألوان ' + Math.ceil(t.peek - el) + '</p>' : '<p>اختر المنصة</p>'; h += '<div class="xob">' + t.grid.map(function (c, i) { return '<div style="background:' + (el < t.peek ? C[c] : '') + '">' + (i + 1) + '</div>'; }).join('') + '</div>'; }
  if (t.before) { var C2 = ['#c2334d', '#2563c9', '#12805a', '#b38416'], after_ = el >= t.peek; h += '<p>' + (after_ ? 'بعد' : 'قبل — ركّز') + '</p><div class="tiles">' + t.before.map(function (c, i) { return '<b style="background:' + C2[after_ && i === t.change ? (c + 2) % 4 : c] + '">' + (i + 1) + '</b>'; }).join('') + '</div>'; }
  if (t.swaps) { var pos = [0, 1, 2], k = Math.min(t.swaps.length, Math.floor(el / .7)), at = t.start; t.swaps.slice(0, k).forEach(function (s) { if (at === s[0]) at = s[1]; else if (at === s[1]) at = s[0]; }); h += '<div class="tiles">' + pos.map(function (i) { return '<b style="min-width:72px;height:72px;border-radius:40px 40px 8px 8px">' + (el < 1.4 && i === t.start ? '●' : i + 1) + '</b>'; }).join('') + '</div><p class="note">' + (el < 1.4 ? 'الكورة هنا' : k < t.swaps.length ? 'تبديل: ' + (t.swaps[Math.max(0, k - 1)][0] + 1) + ' مع ' + (t.swaps[Math.max(0, k - 1)][1] + 1) : 'اختر') + '</p>'; }
  if (t.clock) h += '<p style="font:800 40px var(--disp)">' + (el < 2 ? el.toFixed(1) : '؟') + '</p>';
  if (t.light) { var red = T.red(g.x); h += '<b class="opt" style="background:' + (red ? '#b3202a' : '#12805a') + ';min-width:180px">' + (red ? 'أحمر: اثبت' : 'أخضر: تحرك') + '</b>'; }
  if (t.crown) h += '<p>' + (t.holder ? 'التاج مع ' + esc(g.x.name(t.holder)) + ' · ' + Math.max(0, 5 - (el - t.at)).toFixed(0) + ' ث' : 'التاج حر') + '</p>';
  if (t.chairs) h += '<div class="tiles">' + t.chairs.map(function (c) { return '<b>' + c + (t.sat[c] ? ' ' + esc(g.x.name(t.sat[c])) : '') + '</b>'; }).join('') + '</div>';
  if (T.meter) h += Object.keys(T.meter(t)).map(function (p) { return '<div style="width:min(360px,90%)">' + esc(g.x.name(p)) + '<div class="timer"><i style="transform:scaleX(' + Math.min(1, T.meter(t)[p] / T.max) + ')"></i></div></div>'; }).join('');
  if (t.rope) h += '<p>الفريق ١: ' + t.c[0] + ' | الفريق ٢: ' + t.c[1] + '</p>';
  if (t.xo) h += '<div class="xob">' + t.b.map(function (v, i) { return '<div>' + (v || i + 1) + '</div>'; }).join('') + '</div>';
  if (t.tower) h += '<p>ضغط البرج ' + t.stress + ' من ١٠٠</p><div class="tiles" style="max-width:420px">' + t.load.map(function (l, i) { return t.gone[i] ? '<b style="opacity:.2">–</b>' : '<b>' + (i + 1) + '<small style="font-size:11px">ضغط ' + l + '</small></b>'; }).join('') + '</div>';
  if (t.maze) { h += '<div class="xob" style="grid-template-columns:repeat(5,48px);direction:ltr">'; for (var y = 0; y < 5; y++) for (var xx = 0; xx < 5; xx++) { var key = xx + ',' + y, who = Object.keys(t.pos).filter(function (p) { return t.pos[p].join() === key; }); h += '<div style="height:48px;' + (t.walls.indexOf(key) >= 0 ? 'background:var(--ac)' : '') + '">' + (key === '0,0' ? 'تاج' : who.length ? who.map(function (p) { return g.x.num(p); }).join(' ') : '') + '</div>'; } h += '</div>'; }
  if (t.host === 'sniper') h += '<p class="note">الستريمر: اضغط ٣ مربعات</p><div class="xob" style="grid-template-columns:repeat(4,56px)">' + Array.apply(null, Array(16)).map(function (_, i) { return '<button class="btn sm ' + (t.shots.indexOf(i + 1) >= 0 ? 'gold' : 'ghost') + '" data-host="' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') + '</div>';
  if (t.host === 'open') h += '<div class="row">' + [1, 2, 3, 4].map(function (i) { return '<button class="btn sm ghost" data-host="' + i + '">افتح صندوق ' + i + '</button>'; }).join('') + '</div>';
  if (t.host === 'choose') h += Object.keys(t.v).map(function (p) { return '<button class="btn sm ghost" data-hostid="' + p + '">' + esc(g.x.name(p)) + ': ' + esc(t.v[p]) + '</button>'; }).join('');
  if (t.judge) h += '<div class="row">' + t.ok.map(function (p) { return '<button class="btn sm ghost" data-hostid="' + p + '">ارفض ' + esc(g.x.name(p)) + '</button>'; }).join('') + '</div>';
  return h;
}
/* تحديث الأجزاء المتحركة فقط */
function liveChallenge() { var g = S.game, c = $('#ch'); if (!c || g.phase !== 'trial' || g.state.draw) return; var h = challengeHtml(g); if (c._h !== h) { c._h = h; c.innerHTML = h; } }

function pname(g, p, extra) { return av(p) + '<b>' + esc(p.name) + '</b><span class="note">' + (extra || '') + '</span>'; }
function arenaHtml(g) {
  var a = g.a, t = g.cfg.settings.target, ps = g.players, turn = g.turnPlayer(), outNow = g.fx.filter(function (f) { return f.t === 'out'; }).map(function (f) { return f.id; });
  var cls = function (p) { return (p.shield ? ' shield' : '') + (turn === p.id ? ' turn' : '') + (!p.alive ? ' gone' : ''); };
  var vis = function (p) { return p.alive || outNow.indexOf(p.id) >= 0; };
  if (a.type === 'pick') {
    var k = a.kind, list = ps.filter(vis);
    if (k === 'country' || k === 'card') list = list.slice().sort(function (x, y) { return x.slot - y.slot; });
    var head = g.cfg.base === 'rou' ? wheel(g) : '';
    return head + '<div class="g-cells">' + list.map(function (p) {
      var inner = k === 'country' ? '<span class="n">' + p.slot + '</span><b style="font-size:19px">' + p.country + '</b><span class="note">' + (p.shield ? 'محصّنة' : 'سرية') + '</span>'
        : k === 'card' ? '<span class="n">' + p.slot + '</span>' + (p.alive ? '<b style="font-size:19px">' + (a.face || 'بطاقة') + '</b><span class="note">مقلوبة</span>' : pname(g, p))
        : '<span class="n">' + p.num + '</span>' + pname(g, p, (a.face || '') + (p.shield ? ' · حصانة' : ''));
      return '<div class="cell' + cls(p) + '">' + inner + '</div>'; }).join('') + '</div>';
  }
  if (a.type === 'climb') { var H = Math.max(10, Math.max.apply(null, ps.map(function (p) { return p.h; })) + 2), px = 200 / H; return '<div class="towers">' + ps.map(function (p) { return '<div class="tw" style="opacity:' + (p.alive ? 1 : .3) + '">' + av(p) + '<span>' + esc(p.name) + '</span><s style="height:' + Math.max(0, p.h) * px + 'px"></s></div>'; }).join('') + '<div class="lava" style="height:' + Math.max(0, g.lava) * px + 'px"></div></div>'; }
  if (a.type === 'team') return '<div class="lanes">' + [0, 1].map(function (k) { var m = ps.filter(function (p) { return p.team === k; }); return '<div class="lane"><b>الفريق ' + (k + 1) + '</b><div class="tr"><span class="av" style="background:' + HUE[k] + ';right:calc(' + Math.min(1, g.team[k] / t) * 100 + '% - ' + Math.min(1, g.team[k] / t) * 36 + 'px)">' + (k + 1) + '</span></div><b>' + g.team[k] + '/' + t + '</b></div><p class="note">' + m.map(function (p) { return esc(p.name); }).join('، ') + '</p>'; }).join('') + '</div>';
  var board = a.line ? '<div class="xob" style="margin-bottom:12px">' + g.board.map(function (v) { return '<div>' + (v ? av(g.map[v]) : '') + '</div>'; }).join('') + '</div>' : '';
  return board + '<div class="lanes">' + ps.map(function (p) { var f = a.line ? Math.min(1, p.score / 9) : Math.min(1, p.score / t); return '<div class="lane"><b>' + esc(p.name) + '</b><div class="tr"><span class="av" style="background:' + HUE[(p.num - 1) % 8] + ';right:calc(' + f * 100 + '% - ' + f * 36 + 'px)">' + p.num + '</span></div><b>' + p.score + (a.line ? '' : '/' + t) + '</b></div>'; }).join('') + '</div>' + (a.unit ? '<p class="note">وحدة التقدم: ' + a.unit + '</p>' : '');
}
function wheel(g) {
  var al = g.alive(), n = al.length, by = g.pick && g.map[g.pick.by], i = by ? Math.max(0, al.indexOf(by)) : 0, rot = 720 - (i + .5) * 360 / n;
  return '<svg class="wheel" viewBox="0 0 200 200" role="img" aria-label="دائرة المشاركين"><g data-rot="' + rot + '">' + al.map(function (p, k) { var a0 = k / n * 6.283 - 1.5708, a1 = (k + 1) / n * 6.283 - 1.5708, am = (a0 + a1) / 2; var P = function (a, r) { return (100 + Math.cos(a) * r).toFixed(1) + ' ' + (100 + Math.sin(a) * r).toFixed(1); }; return (n > 1 ? '<path d="M100 100L' + P(a0, 92) + 'A92 92 0 0 1 ' + P(a1, 92) + 'Z" fill="' + (k % 2 ? '#2a1c4c' : '#4c1d95') + '"/>' : '') + '<text x="' + P(am, 64).split(' ')[0] + '" y="' + P(am, 64).split(' ')[1] + '" fill="#fff" font-size="11" text-anchor="middle" transform="rotate(' + (-rot) + ' ' + P(am, 64) + ')">' + esc(p.name) + '</text>'; }).join('') + '</g><path d="M93 2h14l-7 16z" fill="#FFC53D"/></svg>';
}
function promptText(g) {
  if (g.phase === 'trial') return [g.trial.title, g.state.q, g.trial.cmd];
  if (g.phase === 'pick') { var n = g.map[g.pick.by].name, k = g.pick.kind; return ['القرار عند ' + n, { country: 'اختر دولة برقمها أو اسمها', player: 'اختر لاعباً برقمه', card: 'اختر رقماً لتكشفه', box: 'اختر صندوقاً ١ أو ٢ أو ٣', bomb: 'القنبلة معك! مرّرها برقم لاعب', risk: 'اكتب ١ للمخاطرة أو ٢ للانسحاب' }[k], '']; }
  return ['نتيجة الدور', g.log[0] || '', g.note];
}
/* ── الراوند بتصميم اللعبة الأساسية الأصلي: محرك الدمج مصدر الحالة، والمحوّل يقرأها ويعرضها (OriginalGameRenderers) ── */
function fxPanel(g) {
  var H = window.EhsFusionRenderers.helpers;
  if (g.phase === 'trial') return { title: g.trial.title, sub: g.trial.cmd + (g.state.q ? ' — ' + g.state.q : ''), html: '<div class="ch" id="ch"></div>' };
  if (g.phase !== 'pick') return null;
  var k = g.pick.kind, by = g.map[g.pick.by], sub = 'القرار عند ' + by.name + ' · ' + { country: 'رقم الدولة أو اسمها', player: 'اكتب رقم اللاعب في الشات', card: 'اكتب رقم البطاقة', box: 'اكتب ١ أو ٢ أو ٣', bomb: 'اكتب رقم لاعب لتمرير القنبلة', risk: 'اكتب ١ للمخاطرة أو ٢ للانسحاب' }[k];
  var cells = function (list) { return '<div class="rd-roster-grid">' + list.map(function (x) { return '<div class="rd-rcell"><div class="rd-rcell-num">' + x[0] + '</div><div class="rd-rcell-name">' + esc(x[1]) + '</div></div>'; }).join('') + '</div>'; };
  if (k === 'player' || k === 'bomb') return { title: k === 'bomb' ? 'مرّر القنبلة: اختر رقم اللاعب.' : 'اختر رقم اللاعب الذي تريد إقصاءه.', sub: sub, html: '<div class="rd-roster-grid">' + H.rosterCells(g, { user: userOf }, true) + '</div>' };
  if (k === 'country') return { title: 'اختر الدولة التي تريد إقصاءها.', sub: sub, html: '<div class="rd-cgrid">' + H.countryCards(g, { user: userOf }) + '</div>' };
  if (k === 'card') return { title: 'اختر رقم البطاقة.', sub: sub, html: cells(g.alive().slice().sort(function (a, b) { return a.slot - b.slot; }).map(function (p) { return [p.slot, 'بطاقة مقلوبة']; })) };
  if (k === 'box') return { title: 'اختر صندوقاً.', sub: sub, html: cells([[1, 'صندوق'], [2, 'صندوق'], [3, 'صندوق']]) };
  return { title: 'خاطر أو لا؟', sub: sub, html: cells([[1, 'خاطر'], [2, 'انسحب']]) };
}
var userOf = function (id) { var m = S.byId[id], p = S.game && S.game.map[id]; return { nickname: (p && p.name) || (m && m.name) || '', uniqueId: id, avatar: (m && m.avatar) || '' }; };
function origRender(st, g, R) {
  if (st._r !== R || st._g !== g) {
    if (st._r) st._r.unmount();
    st.classList.add('orig'); st.innerHTML = '<div class="fxo-host"></div>'; st._r = R; st._g = g;
    st._ctx = { esc: esc, user: userOf, panel: fxPanel, nextBtn: function (gg) { return gg.phase === 'result' && !gg.winners ? 1 : 0; }, again: function () { begin(); }, lobby: function () { stopLoop(); S.game = null; if (live && S.mode === 'live' && live.phase !== 'idle') live.phase = 'lobby'; renderPlay(); } };
    R.mount($('.fxo-host', st), g, st._ctx);
  }
  R.update(g, st._ctx);
  if (g.phase === 'trial' && g.state.draw && !ui.drawn && $('#ch', st)) pad($('#ch', st), g.state.secret);
}
function renderPlay() {
  var st = $('#stage'); if (!st) return; var g = S.game;
  var roster = g ? g.players : S.players.map(function (p, i) { return { id: p.id, name: p.name, num: i + 1, alive: true }; });
  var kwEl = $('#gf-kw'); if (kwEl) { kwEl.textContent = '«' + S.cfg.settings.keyword + '»'; $('#gf-cnt').textContent = (g ? g.players.length : S.players.length) + ' / ' + S.cfg.settings.maxPlayers; $('#gf-late').textContent = S.cfg.settings.late ? 'الانضمام المتأخر: مفتوح' : 'الانضمام المتأخر: مغلق'; }
  var who = $('#who'), turn = g && g.turnPlayer(), cur = turn || ui.who;
  if (who) { who.innerHTML = roster.filter(function (p) { return p.alive; }).map(function (p) { return '<option value="' + p.id + '">' + p.num + ' · ' + esc(p.name) + (turn === p.id ? ' (صاحب الدور)' : '') + '</option>'; }).join('') + (g ? '' : '<option value="new">متابع جديد</option>'); if (cur) who.value = cur; if (!who.value && who.options.length) who.selectedIndex = 0; }
  $('#count').textContent = '(' + roster.filter(function (p) { return p.alive; }).length + ')';
  $('#plist').innerHTML = roster.map(function (p) { return '<div class="' + (p.alive ? '' : 'out') + '">' + av(p) + p.num + ' · ' + esc(p.name) + (isTest(p) ? ' <span class="note">تجريبي</span>' : '') + (g || S.mode !== 'test' ? '' : '<button data-rm="' + p.id + '" aria-label="حذف ' + esc(p.name) + '">حذف</button>') + '</div>'; }).join('');
  $('#log').innerHTML = g ? g.log.slice(0, 30).map(function (m) { return '<p>' + esc(m) + '</p>'; }).join('') : '';
  var bg = '<img class="bgart" src="' + cover(S.cfg.base) + '" alt="">';
  var R = window.EhsFusionRenderers && window.EhsFusionRenderers.get(S.cfg.base);
  if (g && R) { if (window.EhsFusionRenderers.lobby) window.EhsFusionRenderers.lobby.hide(); origRender(st, g, R); return; }
  if (st._r) { st._r.unmount(); st._r = null; st._g = null; st.classList.remove('orig'); }
  var RRl = window.EhsFusionRenderers; if (g && RRl) RRl.lobby.hide();
  if (!g && RRl && RRl.lobby.supports(S.cfg.base)) {
    st.innerHTML = '';
    if (RRl.lobby.show({ cfg: S.cfg, keyword: S.cfg.settings.keyword, players: S.players.map(function (p) { var m = S.byId[p.id] || {}; return { id: p.id, name: p.name, avatar: p.avatar || m.avatar, user: m.user }; }), onStart: begin })) return;
  }
  if (!g) { st.innerHTML = bg + '<div class="prompt" style="padding-top:60px"><h2>الانضمام مفتوح</h2><p>اكتبوا «' + esc(S.cfg.settings.keyword) + '» · ' + S.players.length + ' من ' + S.cfg.settings.maxPlayers + '</p></div><div class="g-cells">' + roster.map(function (p) { return '<div class="cell">' + pname(g, p, isTest(p) ? 'تجريبي' : '') + '</div>'; }).join('') + '</div><p style="text-align:center;margin-top:20px"><button class="btn gold" data-begin>ابدأ الجولة</button></p>'; return; }
  var t = promptText(g), direct = g.pick && g.pick.added && g.pick.kind === 'player' && g.cfg.add === 'rou' && (g.phase === 'pick' || g.phase === 'result');
  var keep = g.phase === 'trial' && g.state.draw && ui.drawn && $('.pad', st);
  var html = bg + '<div class="hud"><span>الدور ' + g.turn + '</span><span>' + esc(g.a.world) + '</span><span>' + (g.isAdded ? 'من ' + esc(names[g.cfg.add]) : 'من ' + esc(names[g.cfg.base])) + '</span></div><div class="timer"><i></i></div><div class="prompt"><h2>' + esc(t[0]) + '</h2><p>' + esc(t[1]) + '</p><p class="note">' + esc(t[2]) + '</p></div>' + (g.phase === 'trial' ? '<div class="ch" id="ch">' + (g.state.draw ? '' : challengeHtml(g)) + '</div>' : '') + '<div class="arena">' + arenaHtml(g) + '</div>' + (g.phase === 'result' && !g.winners ? '<p style="text-align:center;margin-top:16px"><button class="btn" data-next>الدور التالي</button></p>' : '');
  if (direct) { var outFx = g.fx.filter(function (f) { return f.t === 'out'; })[0];
    html += '<div class="cine"' + (ui.cine ? ' style="animation:none"' : '') + '><h2>تبدّل القرار!</h2><p style="text-align:center">هذه المرة اختر لاعباً بدلاً من دولة.</p>' + wheel(g) + '<p style="text-align:center;margin-bottom:12px" data-by>' + pname(g, g.map[g.pick.by], ' · صاحب القرار') + '</p><div class="g-cells">' + g.players.filter(function (p) { return p.alive || (outFx && outFx.id === p.id); }).map(function (p) { return '<div class="cell' + (outFx && outFx.id === p.id ? ' gone" style="animation-delay:.7s;transform:scale(1.1)' : '') + (p.id === g.pick.target ? '" data-target="1' : '') + '"><span class="n">' + p.num + '</span>' + pname(g, p) + '</div>'; }).join('') + '</div>' + (g.phase === 'result' && !g.winners ? '<p style="text-align:center;margin-top:16px"><button class="btn gold" data-next>رجوع للساحة</button></p>' : '') + '</div>';
  }
  if (g.winners && g.phase === 'end') html += '<div class="win"' + (direct ? ' style="animation:cin .5s 1.6s both"' : '') + '><canvas class="confetti" aria-hidden="true"></canvas><img src="' + cover(g.cfg.base) + '" alt="" class="wbg"><p>' + esc(g.cfg.name) + '</p><h2>' + g.winners.map(function (p) { return esc(p.name); }).join('، ') + '</h2><p>فاز بالجولة</p><div class="row" style="justify-content:center"><button class="btn gold" data-begin>إعادة الجولة</button><button class="btn ghost" data-lobby>تغيير المشاركين</button></div></div>';
  if (keep) { $('.hud', st).firstChild.textContent = 'الدور ' + g.turn; return; }
  st.innerHTML = html;
  if (g.winners && g.phase === 'end') crown($('.win', st), g);
  $$('.wheel g', st).forEach(function (w) { var v = 'rotate(' + w.dataset.rot + 'deg)'; if (ui.spun === g.turn) { w.style.transition = 'none'; w.style.transform = v; } else requestAnimationFrame(function () { requestAnimationFrame(function () { w.style.transform = v; }); }); });
  if (g.turn) setTimeout(function () { ui.spun = g.turn; }, 1700);
  if (direct) { ui.cine = true; if (g.pick.target) { var tg = $('.cine [data-target]', st), by = $('.cine [data-by] .av', st); if (tg && by) { var c = $('.cine', st).getBoundingClientRect(), a1 = by.getBoundingClientRect(), a2 = tg.getBoundingClientRect(), x1 = a1.left + a1.width / 2 - c.left, y1 = a1.top + a1.height / 2 - c.top, dx = a2.left + a2.width / 2 - c.left - x1, dy = a2.top + a2.height / 2 - c.top - y1; var b = document.createElement('i'); b.className = 'beam'; b.style.cssText = 'left:' + x1 + 'px;top:' + y1 + 'px;width:' + Math.hypot(dx, dy) + 'px;transform:rotate(' + Math.atan2(dy, dx) + 'rad)'; $('.cine', st).appendChild(b); } } }
  if (g.phase === 'trial' && g.state.draw) pad($('#ch'), g.state.secret);
}
function pad(box, secret) {
  box.innerHTML = '<p class="note">للستريمر فقط — ارسم: <button class="btn sm ghost" type="button" data-reveal="' + esc(secret) + '">أظهر الكلمة</button></p><canvas class="pad" width="420" height="220" aria-label="لوحة الرسم"></canvas>';
  var c = $('canvas', box), x = c.getContext('2d'), down = false; ui.drawn = 1; x.lineWidth = 4; x.lineCap = 'round'; x.strokeStyle = '#1d2a6b';
  var at = function (e) { var r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  c.onpointerdown = function (e) { down = true; x.beginPath(); x.moveTo.apply(x, at(e)); c.setPointerCapture(e.pointerId); }; c.onpointermove = function (e) { if (down) { x.lineTo.apply(x, at(e)); x.stroke(); } }; c.onpointerup = function () { down = false; };
}

/* ══ الأحداث ══ */
listen('click', function (e) {
  var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
  if ('lab' in d) openLab(); else if (d.use) openLab(d.use); else if ('home' in d) { renderLibrary(); view('lib'); } else if ('gohome' in d) { leave(); try { window.show('home'); } catch (e0) {} }
  else if ('kick' in d) { if (live && live.phase !== 'idle') live.askKick(); } else if ('reset' in d) { if (S.mode === 'live' && live && live.phase !== 'idle') live.askReset(); else if (S.cfg) startLobby(true); }
  else if ('late' in d) { S.cfg.settings.late = !S.cfg.settings.late; b.setAttribute('aria-pressed', S.cfg.settings.late); toast(S.cfg.settings.late ? 'استقبال اللاعبين المتأخرين مفتوح' : 'استقبال اللاعبين المتأخرين مغلق'); renderPlay(); }
  else if ('tools' in d) { var td = $('#gf-tools'); if (td && !td.open) td.showModal(); } else if ('tools-close' in d || d.toolsClose !== undefined) { var td2 = $('#gf-tools'); if (td2 && td2.open) td2.close(); }
  else if ('test' in d) { if (S.cfg) startLobby(true); }
  else if (d.run) loadSaved(d.run, true); else if (d.edit) loadSaved(d.edit, false);
  else if (d.del) { var f = Store.get(d.del); if (f && confirm('تحذف «' + f.name + '»؟ الألعاب الأساسية ما تتأثر.')) { Store.remove(d.del); if (S.editing === d.del) S.editing = null; renderLibrary(); } }
  else if (d.f) { S.filter = d.f; renderPicks(); } else if (d.pick) choose(d.pick);
  else if (d.clear) { if (S[d.clear]) choose(S[d.clear]); }
  else if ('swap' in d) { var t = S.a; S.a = S.b; S.b = t; S.born = performance.now(); SFX.link(); syncPicks(); renderBench(); }
  else if (d.step) { var inp = $('#set-' + d.step); inp.value = +inp.value + +d.d * (d.step === 'strength' ? 5 : 1); setSetting(inp); }
  else if ('mute' in d) { muted = !muted; try { localStorage.setItem('ehs.gamefusion.mute', muted ? '1' : '0'); } catch (e2) {} muteBtn(); if (muted && ac) ac.suspend(); else SFX.turn(); }
  else if ('fuse' in d) {
    var cfg = cfgNow(); if (!cfg || cine || b.classList.contains('firing')) return; S.cfg = cfg; sfxOn = cfg.settings.sfx; root.classList.toggle('still', !cfg.settings.motion);
    b.classList.add('firing'); play(function () { tone(0, 90, 0, .3, { to: 45, v: .25 }); tone(0, 700, 0, .25, { to: 1400, type: 'triangle', v: .05 }); });
    ready([cfg.base, cfg.add]).then(function () { setTimeout(function () { b.classList.remove('firing'); fuse(cfg, renderResult); }, calm || !cfg.settings.motion ? 0 : 280); });
  }
  else if ('back' in d) { view('lab'); renderPicks(); renderBench(); }
  else if ('start' in d) openSetup(); else if ('save' in d) saveDialog(); else if ('rules' in d) renderResult();
  else if ('begin' in d) begin(); else if ('lobby' in d) { stopLoop(); S.game = null; if (live && S.mode === 'live' && live.phase !== 'idle') live.phase = 'lobby'; renderPlay(); }
  else if ('next' in d) advanceTurn();
  else if ('bot' in d) { if (S.game) { S.game.botStep(); after(); } else { var free = TEST.filter(function (n) { return !S.players.some(function (p) { return p.name === n; }); })[0]; if (free) addPlayer(free); renderPlay(); } }
  else if ('auto' in d) { auto = !auto; b.setAttribute('aria-pressed', auto); b.classList.toggle('gold', auto); if (auto && !S.game) begin(); }
  else if (d.rm) { S.players = S.players.filter(function (p) { return p.id !== d.rm; }); renderPlay(); }
  else if (d.host) { S.game.host(+d.host); after(); } else if (d.hostid) { S.game.host(d.hostid); after(); }
  else if (d.reveal) b.textContent = d.reveal;
});
listen('submit', function (e) {
  if (e.target.id === 'addp') { e.preventDefault(); if (!addPlayer($('#pname').value)) toast('الاسم فاضي أو مكرر أو العدد مكتمل'); $('#pname').value = ''; if (S.game) toast('ينضم في الجولة القادمة'); renderPlay(); }
  if (e.target.id === 'chat') { e.preventDefault(); var m = $('#msg').value.trim(), who = $('#who').value; if (!m) return; $('#msg').value = ''; ui.who = who;
    if (!S.game) { if (F.norm(m) === F.norm(S.cfg.settings.keyword)) { var n = TEST.filter(function (t) { return !S.players.some(function (p) { return p.name === t; }); })[0] || 'متابع ' + (S.players.length + 1); if (who === 'new') addPlayer(n); else toast('هذا المشارك منضم'); } else toast('للانضمام اكتب «' + S.cfg.settings.keyword + '»'); renderPlay(); return; }
    if (!S.game.message(who, m)) toast('الرسالة ما انقبلت: تأكد من صاحب الدور أو الرقم'); after(); }
});
listen('change', function (e) { if (e.target.dataset.set) setSetting(e.target); if (e.target.id === 'who') ui.who = e.target.value; });
listen('input', function (e) { if (e.target.id === 'q') { S.q = e.target.value; renderPicks(); } if (e.target.id === 'libq') { S.libq = e.target.value; renderLibrary(); } });

function muteBtn() { var m = $('[data-mute]'); m.setAttribute('aria-pressed', muted); m.textContent = muted ? 'الصوت مكتوم' : 'الصوت شغال'; }
function crown(win, g) {
  if (!win) return; var t0 = performance.now(), A = g.cfg.base, B = g.cfg.add;
  animate($('.confetti', win), function (c, w, h) {
    var t = (performance.now() - t0) / 1000, ka = K.kit(A, t), kb = K.kit(B, t);
    for (var i = 0; i < (weak ? 12 : 24); i++) { var k = i % 2 ? ka : kb, it = k.items[i % k.items.length], x = (i * 137 % 100) / 100 * w, y = ((t * (40 + i % 5 * 18) + i * 71) % (h + 80)) - 40; c.save(); c.translate(x, y); c.rotate(t * (i % 3 - 1) + i); c.globalAlpha = .75; it.draw(c, 34); c.restore(); }
  });
}
listen('keydown', function (e) { if (e.key === 'Escape' && cine) cine.finish(true); });
muteBtn();
$('#filters').innerHTML = FILTERS.map(function (f) { return '<button data-f="' + f[0] + '">' + f[1] + '</button>'; }).join('');
D.games.forEach(function (g) { img(g.id); });
mountHeader();
renderLibrary();
/* مغادرة الصفحة (أي تنقل في الموقع) تُنظّف المؤقتات والصوت وتُنهي جلسة البث دون المساس بالاتصال المشترك */
new MutationObserver(function () { if (!root.classList.contains('active') && (S.game || loop || live && live.phase !== 'idle' || cine)) leave(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
function refresh() { index(); D.games.forEach(function (g) { img(g.id); }); if (root.dataset.view === 'lab') { renderPicks(); } renderLibrary(); }
var api = { S: S, Store: Store, coverData: coverData, coverFor: coverFor, view: view, openLab: openLab, loadSaved: loadSaved, startLobby: startLobby, begin: begin, refresh: refresh, leave: leave, game: function () { return S.game; }, live: function () { return live; }, add: addPlayer, after: after, toast: toast, offs: offs };
window.__gf = api;
return api;
};
