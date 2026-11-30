/* ===== LIA ON TOP — الواجهة (إعادة تصميم بصرية كاملة، نفس العقد البرمجي مع Lia.*) ===== */
(function () {
  'use strict';
  var Lia = window.Lia; if (!Lia || Lia.ui) return;
  var AVATAR = window.__LIA_AVATAR_SRC || ((Lia.BASE || '/lia/') + '../assets/lia/avatar.webp');
  var RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-US'); };
  var ico = function (n, c) { return '<svg class="ic' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  var use = function (id, cls) { return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="' + (VB[id] || '0 0 24 24') + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; };
  var VB = { crystals: '0 0 200 216', rose: '0 0 210 210', gem: '0 0 100 100', moon: '0 0 64 64', emblem: '0 0 64 64', 'fil-div': '0 0 400 24', 'fil-corner': '0 0 120 120', x2m: '0 0 64 40' };

  var SECS = [
    { g: 'إدارة البث', items: [['overview', 'نظرة عامة', 'over'], ['live', 'التحكم المباشر', 'live'], ['stats', 'إحصائيات البث', 'stats'], ['history', 'سجل البثوث', 'hist']] },
    { g: 'إدارة الألعاب', items: [['x2', 'مضاعفة الفوزات X2', 'x2'], ['rules', 'منشئ القواعد المخصصة', 'rules'], ['abilities', 'القدرات الحصرية', 'bolt'], ['challenges', 'استوديو التحديات', 'flag']] },
    { g: 'إدارة الجمهور', items: [['tournaments', 'البطولات', 'trophy'], ['community', 'مجتمع LiA', 'users']] },
    { g: 'الإعدادات', items: [['settings', 'الإعدادات والصلاحيات', 'gear']] }
  ];

  var cur = 'overview', dur = 15, sort = { k: 'wins', d: -1 }, q = '', timer = null, hist = null, histSel = null;
  var root, main, nav, fab, statusEl, navInd, introT = 0, ext = {}, BUILTIN = { overview: 1, stats: 1, history: 1, x2: 1, settings: 1 };
  var navPlaced = false;

  /* ---------- مساعدات ---------- */
  function $(s, r) { return (r || main).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || main).querySelectorAll(s)); }
  function mmss(ms) { var s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); s = s % 60; return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(s).padStart(2, '0'); }
  function connected() { try { var c = window.homeConnections && window.homeConnections.tiktok; return !!(c && c.ws && c.ws.readyState === 1); } catch (e) { return false; } }
  function curGame() { try { var k = Object.keys(window.homeGameListeners || {}); if (!k.length) return ''; var g = (window.EHS_OPS_GAMES || []).filter(function (x) { return x.tag === k[0]; })[0]; return g ? g.name : k[0]; } catch (e) { return ''; } }
  function players() { var s = Lia.session; return s ? Object.keys(s.players).map(function (k) { return s.players[k]; }) : []; }
  function gamesList() { return Lia.session ? Object.keys(Lia.session.games).map(function (k) { return Lia.session.games[k]; }).sort(function (a, b) { return b.wins - a.wins; }) : []; }
  var pkey = function (p) { return String(p.uid || p.name || '?'); };
  var initial = function (n) { var a = Array.from(String(n || '?').trim()); return esc((a[0] || '?').toUpperCase()); };
  var LN = 'ar-u-nu-latn';
  function dparts(t) { var d = new Date(t); return { day: d.toLocaleDateString(LN, { day: 'numeric' }), mon: d.toLocaleDateString('ar', { month: 'long' }), time: d.toLocaleTimeString(LN, { hour: '2-digit', minute: '2-digit' }), full: d.toLocaleString('ar') }; }
  function durShort(ms) { var m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60); m = m % 60; return h ? h + 'س ' + m + 'د' : m + 'د'; }

  /* عدّاد ديناميكي: يتحرك فقط عند تغيّر القيمة الحقيقية */
  function setNum(el, to, first) {
    if (!el) return; to = Number(to) || 0;
    var from = el._v != null ? el._v : (first ? 0 : to);
    el._v = to; if (el._raf) cancelAnimationFrame(el._raf);
    if (RM || from === to) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), d = first ? 700 : 460;
    (function step(t) { var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(from + (to - from) * e)); if (k < 1) el._raf = requestAnimationFrame(step); else { el._raf = 0; if (first) { var tl = el.closest('.tile'); if (tl) { tl.classList.remove('sheen'); void tl.offsetWidth; tl.classList.add('sheen'); } } } })(t0);
    if (!first) { var pe = el.closest('.tile'); if (pe) { pe.classList.remove('pulse'); void pe.offsetWidth; pe.classList.add('pulse'); } }
  }

  /* ---------- الأصول ---------- */
  function mountSprite() {
    if (document.getElementById('lia-sprite')) return;
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'lia-sprite'; s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.setAttribute('aria-hidden', 'true'); s.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    s.innerHTML = liaSprite(); document.body.insertBefore(s, document.body.firstChild);
  }

  var FRAME = '<svg class="fr" viewBox="0 0 118 118" aria-hidden="true"><circle cx="59" cy="59" r="57" fill="url(#gGlow)" opacity=".8"/>' +
    '<circle class="fr-r1" cx="59" cy="59" r="51" fill="none" stroke="url(#gSil)" stroke-width="3.6" pathLength="1"/>' +
    '<g class="fr-s"><circle cx="59" cy="59" r="47" fill="none" stroke="#462361" stroke-width="1.8"/><circle cx="59" cy="59" r="48.8" fill="none" stroke="#ADA7BB" stroke-opacity=".55" stroke-width=".8" stroke-dasharray="1.2 3.2"/>' +
    [[59, 6, 7.5], [59, 112, 7.5], [6, 59, 6], [112, 59, 6]].map(function (g) { return '<g transform="translate(' + g[0] + ' ' + g[1] + ')"><path d="M0-' + g[2] + 'L' + g[2] * .7 + ' 0 0 ' + g[2] + ' -' + g[2] * .7 + ' 0Z" fill="url(#fcL)" stroke="#E0DCE7" stroke-width=".9" stroke-linejoin="round"/><path d="M0-' + g[2] + 'V' + g[2] + '" stroke="#F6F0FA" stroke-opacity=".55" stroke-width=".6"/></g>'; }).join('') +
    '<g transform="translate(25 100) rotate(150)"><path d="M0 0C5-6 15-6 21 0C15 6 5 6 0 0Z" fill="#1d1029" stroke="#ADA7BB" stroke-opacity=".8" stroke-width=".8"/><path d="M3 0H18" stroke="#ADA7BB" stroke-opacity=".5" stroke-width=".6"/></g>' +
    '<g transform="translate(93 100) rotate(30)"><path d="M0 0C5-6 15-6 21 0C15 6 5 6 0 0Z" fill="#1d1029" stroke="#ADA7BB" stroke-opacity=".8" stroke-width=".8"/><path d="M3 0H18" stroke="#ADA7BB" stroke-opacity=".5" stroke-width=".6"/></g>' +
    '<circle cx="24" cy="24" r="1.6" fill="#E0DCE7"/><circle cx="94" cy="24" r="1.6" fill="#E0DCE7"/></g></svg>';

  function build() {
    mountSprite();
    root = document.createElement('div'); root.className = 'lia-root'; root.id = 'lia-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'LIA ON TOP'); root.tabIndex = -1;
    var dust = ''; for (var i = 0; i < 18; i++) dust += '<i style="left:' + ((i * 53 + 7) % 100) + '%;top:' + ((i * 37 + 22) % 96) + '%;--d:' + (13 + (i * 7) % 14) + 's;--dl:-' + ((i * 3.3) % 20).toFixed(1) + 's"></i>';
    root.innerHTML =
      '<div class="lia-bg" aria-hidden="true"><div class="bg-base"></div><div class="bg-light"></div><div class="bg-pat"></div>' +
      '<svg class="bg-rose a" viewBox="0 0 210 210"><use href="#rose"/></svg><svg class="bg-rose b" viewBox="0 0 210 210"><use href="#rose"/></svg>' +
      '<svg class="bg-cry" viewBox="0 0 200 216"><use href="#crystals"/></svg><div class="bg-dust">' + dust + '</div></div>' +
      '<div class="lia-shell"><header class="lia-head">' +
      '<button type="button" class="hbtn" id="lia-back" aria-label="العودة إلى احسمها">' + ico('back') + '</button>' +
      '<button type="button" class="hbtn" id="lia-menu" aria-label="القائمة" aria-expanded="false">' + ico('menu') + '</button>' +
      '<div class="lia-avatar"><div class="im"><img src="' + AVATAR + '" alt="LiA" width="84" height="84"></div>' + FRAME + '</div>' +
      '<div class="lia-brand"><div class="lia-title" data-t="LIA ON TOP">LIA ON TOP</div><div class="lia-sub">EHSMAHA EXCLUSIVE STREAMER STUDIO</div></div>' +
      '<div class="lia-status" id="lia-status"></div><svg class="head-orn" viewBox="0 0 400 24" aria-hidden="true"><use href="#fil-div"/></svg></header>' +
      '<div class="lia-body"><nav class="lia-nav" id="lia-nav" aria-label="أقسام اللوحة"></nav><main class="lia-main" id="lia-main"></main></div></div><div class="lia-scrim" id="lia-scrim"></div>';
    document.body.appendChild(root);
    main = root.querySelector('#lia-main'); nav = root.querySelector('#lia-nav'); statusEl = root.querySelector('#lia-status');
    root.querySelector('#lia-back').onclick = close;
    root.querySelector('#lia-menu').onclick = function () { toggleMenu(); };
    root.querySelector('#lia-scrim').onclick = function () { toggleMenu(false); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('on')) { if (root.classList.contains('menu')) toggleMenu(false); else close(); } });
    fab = document.createElement('button'); fab.className = 'lia-fab'; fab.id = 'lia-fab'; fab.setAttribute('aria-label', 'فتح LIA ON TOP');
    fab.innerHTML = '<div class="im"><img src="' + AVATAR + '" alt="LiA" width="48" height="48"></div><svg viewBox="0 0 62 62" aria-hidden="true"><circle cx="31" cy="31" r="28" fill="none" stroke="url(#gSil)" stroke-width="3"/><circle cx="31" cy="31" r="25.4" fill="none" stroke="#462361" stroke-width="1.2"/><path d="M31 0l4 5-4 5-4-5Z" fill="url(#fcL)" stroke="#E0DCE7" stroke-width=".8"/></svg>';
    fab.onclick = open; document.body.appendChild(fab);
    buildNav(); buildStatus();
    nav.addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (b) { go(b.dataset.s); toggleMenu(false); } });
    main.addEventListener('click', onMainClick); main.addEventListener('input', onMainInput); main.addEventListener('change', function (e) { var d = ext[cur]; if (d && d.change) d.change(e); });
    window.addEventListener('resize', function () { moveInd(true); });
    if (!RM && window.matchMedia && matchMedia('(pointer:fine)').matches) {
      var raf = 0, px = 0, py = 0;
      root.addEventListener('pointermove', function (e) { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; if (!raf) raf = requestAnimationFrame(function () { raf = 0; root.style.setProperty('--px', px.toFixed(3)); root.style.setProperty('--py', py.toFixed(3)); }); }, { passive: true });
    }
  }
  function toggleMenu(f) { var on = f == null ? !root.classList.contains('menu') : f; root.classList.toggle('menu', on); root.querySelector('#lia-menu').setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) setTimeout(function () { moveInd(true); }, 30); }
  function buildNav() {
    nav.innerHTML = '<div class="nav-top">' + use('emblem', 'emb') + use('fil-div', 'nav-fil') + '</div><div class="nav-list" id="lia-navlist"><i class="nav-ind"></i>' +
      SECS.map(function (g) { var its = g.items.filter(function (i) { return BUILTIN[i[0]] || ext[i[0]]; }); return !its.length ? '' : '<h6>' + esc(g.g) + '</h6>' + its.map(function (i) { return '<button type="button" data-s="' + i[0] + '" title="' + esc(i[1]) + '"><span class="ni">' + ico(i[2]) + '</span><span class="nl">' + esc(i[1]) + '</span></button>'; }).join(''); }).join('') +
      '</div><div class="nav-foot" aria-hidden="true">' + use('crystals') + '</div>';
    navInd = nav.querySelector('.nav-ind');
  }
  function setNavActive() { $$('button', nav).forEach(function (b) { var on = b.dataset.s === cur; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); moveInd(!navPlaced); navPlaced = true; }
  function moveInd(instant) {
    var b = nav.querySelector('button.on'); if (!b || !navInd || !b.offsetParent) return;
    if (instant) navInd.style.transition = 'none';
    navInd.style.height = b.offsetHeight + 'px'; navInd.style.transform = 'translateY(' + b.offsetTop + 'px)';
    if (instant) { void navInd.offsetWidth; navInd.style.transition = ''; }
  }
  function buildStatus() {
    statusEl.innerHTML = '<span class="lia-chip" data-c="conn"><i></i><b></b></span><span class="lia-chip" data-c="game" hidden>' + ico('orbit') + '<b></b></span><span class="lia-chip x2" data-c="x2" hidden>' + ico('spark') + '<b></b></span>';
  }
  function renderStatus() {
    if (!statusEl) return;
    var x = Lia.x2Active(), g = curGame(), c = connected(), a = statusEl.children[0], b = statusEl.children[1], d = statusEl.children[2];
    a.classList.toggle('live', c); a.lastChild.textContent = c ? 'البث متصل' : 'البث غير متصل';
    b.hidden = !g; if (g) b.lastChild.textContent = g;
    d.hidden = !x; if (x) d.lastChild.textContent = 'X2 ' + mmss(Lia.x2Remaining());
  }

  function open() {
    root.classList.add('on'); document.documentElement.style.overflow = 'hidden';
    root.classList.remove('intro'); void root.offsetWidth; root.classList.add('intro'); clearTimeout(introT); introT = setTimeout(function () { root.classList.remove('intro'); }, 1700);
    renderAll(); tick(); navPlaced = false; setNavActive();
  }
  function close() { root.classList.remove('on', 'menu'); document.documentElement.style.overflow = ''; clearInterval(timer); timer = null; teardown(); }
  function go(s) { cur = s; if (s === 'history') loadHistory(); setNavActive(); mountSection(); main.scrollTop = 0; }
  function tick() { clearInterval(timer); timer = setInterval(function () { if (!root.classList.contains('on')) return; renderStatus(); if (cur === 'x2') renderX2Live(); var d = ext[cur]; if (d && d.update) d.update(true); }, 1000); }
  function renderAll() { renderStatus(); setNavActive(); mountSection(); }

  /* ---------- تركيب الأقسام ---------- */
  var sectionTimers = [];
  function teardown() { if (ext[cur] && ext[cur].teardown) { try { ext[cur].teardown(); } catch (e) { } } sectionTimers.forEach(clearTimeout); sectionTimers = []; x2Teardown(); podFigs = new Map(); rowMap = new Map(); gameMap = new Map(); }
  function later(fn, ms) { var t = setTimeout(fn, ms); sectionTimers.push(t); return t; }
  function mountSection() {
    teardown();
    var sec = document.createElement('section'); sec.className = 'lia-sec'; sec.id = 'lia-sec';
    sec.innerHTML = ext[cur] ? ext[cur].html() : ({ overview: overviewHtml, stats: statsHtml, history: historyHtml, x2: x2Html, settings: settingsHtml })[cur]();
    $$('.lia-sec>*', sec).forEach(function (el, i) { el.style.setProperty('--i', i); });
    main.replaceChildren(sec);
    if (ext[cur]) { if (ext[cur].mount) ext[cur].mount(main); } else ({ overview: function () { updateOverview(true); }, stats: function () { updateStats(true); }, history: function () { renderHistBody(); }, x2: mountX2, settings: function () { } })[cur]();
  }
  function refresh(what) {
    if (!root || !root.classList.contains('on')) return;
    if (what === 'x2' && cur === 'x2') renderX2Live();
    if (what === 'stats') { if (cur === 'overview') updateOverview(false); else if (cur === 'stats') updateStats(false); else if (cur === 'x2') renderX2Live(); }
    if ((what === 'eng' || what === 'stats' || what === 'x2') && ext[cur] && ext[cur].update) ext[cur].update();
    renderStatus();
  }

  /* =============== نظرة عامة: The Royal Overview =============== */
  var HERO_ART = '<svg viewBox="0 0 560 200" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">' +
    '<ellipse cx="390" cy="104" rx="210" ry="120" fill="url(#gGlow)" opacity=".7"/>' +
    '<use href="#moon" x="330" y="6" width="120" height="120"/>' +
    '<use href="#crystals" x="206" y="6" width="196" height="212"/>' +
    '<use href="#rose" x="-46" y="52" width="210" height="210"/><use href="#rose" x="118" y="132" width="120" height="120" opacity=".95"/>' +
    '<use class="twk" href="#star" x="450" y="36" width="14" height="14"/><use class="twk" href="#star" x="270" y="30" width="10" height="10"/><use class="twk" href="#star" x="482" y="104" width="9" height="9"/><use class="twk" href="#star" x="176" y="60" width="9" height="9"/>' +
    '</svg>';
  function tile(cls, slabCls, k, key, art, extra) {
    return '<article class="lia-card tile slab ' + cls + ' ' + slabCls + '"><div class="k">' + esc(k) + '</div><div class="v" data-n="' + key + '">0</div>' + (extra || '') + art + '</article>';
  }
  function overviewHtml() {
    return '<section class="hero slab"><div class="hero-art">' + HERO_ART + '</div><div class="hero-txt"><div class="eyebrow">جلسة البث الحالية</div><h2 class="lia-h">نظرة عامة</h2>' +
      '<p class="lia-p">أرقام حقيقية من بثك الحالي. لا شيء هنا افتراضي.</p>' +
      '<div class="hero-act"><button type="button" class="lia-btn pri" data-a="go-x2">' + ico('x2') + 'مضاعفة الفوزات</button><button type="button" class="lia-btn" data-a="go-live">' + ico('live') + 'التحكم المباشر</button><button type="button" class="lia-btn" data-a="go-stats">' + ico('stats') + 'إحصائيات البث</button></div></div>' +
      '<dl class="hero-meta"><div><dt>بداية الجلسة</dt><dd data-hm="start">—</dd></div><div><dt>آخر فوز</dt><dd data-hm="last">—</dd></div><div><dt>مضاعفة X2</dt><dd class="ar" data-hm="x2">غير مفعّلة</dd></div></dl></section>' +
      '<div class="tiles">' +
      tile('st-counted', '', 'الفوزات المحتسبة', 'counted', use('crystals', 'art'), '<div class="s" data-s="counted"></div><div class="split" data-split hidden><div class="bar"><i class="b" style="flex-grow:1"></i><i class="x" style="flex-grow:0"></i><i class="o" style="flex-grow:0"></i></div><ul><li class="lb"><i></i>أساسية <b data-sb>0</b></li><li class="lx"><i></i>إضافية من X2 <b data-sx>0</b></li><li class="lo"><i></i>من القواعد والقدرات <b data-so>0</b></li></ul></div>') +
      tile('st-wins', 'cut-a', 'الانتصارات الفعلية', 'wins', use('gem', 'art')) +
      tile('st-extra', 'cut-b', 'الفوزات الإضافية من X2', 'extra', use('x2m', 'art')) +
      tile('st-players', 'gable', 'لاعبون فازوا', 'players', use('rose', 'art')) +
      tile('st-games', 'sm', 'ألعاب فاز فيها لاعبون', 'games', ico('orbit', 'art'), '<div class="s" data-s="games"></div>') +
      '</div>' +
      '<div class="sec-h"><h3 class="lia-h sm">أكثر ثلاثة لاعبين فوزاً</h3>' + use('fil-div', 'div') + '</div>' +
      '<div class="pod-wrap"><div class="pod-glow"></div>' +
      '<div class="lia-empty" id="lia-pod-empty">' + use('crystals') + '<span>لا توجد فوزات مسجّلة في هذه الجلسة بعد. تظهر هنا فور فوز أي لاعب في بثك.</span></div>' +
      '<div class="pod-stage" id="lia-pod-stage" hidden>' + [2, 1, 3].map(slotHtml).join('') + '</div></div>';
  }
  function slotHtml(r) {
    return '<div class="slot s' + r + ' vacant" data-r="' + r + '">' +
      (r === 1 ? '<div class="sl-beam"></div>' + '<svg class="sl-rose a" viewBox="0 0 210 210" aria-hidden="true"><use href="#rose"/></svg><svg class="sl-rose b" viewBox="0 0 210 210" aria-hidden="true"><use href="#rose"/></svg>' : '') +
      (r !== 3 ? '<svg class="sl-art l" viewBox="0 0 200 216" aria-hidden="true"><use href="#crystals"/></svg>' : '') +
      '<svg class="sl-art r" viewBox="0 0 200 216" aria-hidden="true"><use href="#crystals"/></svg>' +
      '<div class="fig-hold"></div><div class="plinth slab"><span class="no">' + r + '</span>' + use('fil-div', 'eng') + '</div></div>';
  }
  var podFigs = new Map();
  function sigSvg() {
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#150c20"/><circle class="rg" cx="50" cy="50" r="44" fill="none" stroke-width="4.4"/><circle cx="50" cy="50" r="39.6" fill="none" stroke="#462361" stroke-width="1.6"/>' +
      '<circle cx="50" cy="50" r="47.4" fill="none" stroke="#ADA7BB" stroke-opacity=".5" stroke-width=".7" stroke-dasharray="1 3"/>' +
      [[50, 4], [50, 96], [4, 50], [96, 50]].map(function (p) { return '<path transform="translate(' + p[0] + ' ' + p[1] + ')" d="M0-5L3.6 0 0 5-3.6 0Z" fill="url(#fcL)" stroke="#E0DCE7" stroke-width=".8"/>'; }).join('') + '</svg>';
  }
  function makeFig(p) {
    var f = document.createElement('div'); f.className = 'fig'; f.dataset.k = pkey(p);
    f.innerHTML = '<div class="sig">' + sigSvg() + '<span class="ini"></span>' + ico('crown', 'crown') + '</div><div class="nm"></div><div class="nums"><span><b data-f="wins">0</b>انتصار</span><span><b data-f="counted">0</b>محتسبة</span></div>';
    return f;
  }
  function burst(slot) {
    if (RM) return; var hold = slot.querySelector('.fig-hold');
    for (var i = 0; i < 14; i++) {
      var s = document.createElement('i'); s.className = 'sp'; hold.appendChild(s);
      var a = i / 14 * Math.PI * 2, d = 60 + Math.random() * 50;
      s.animate([{ transform: 'rotate(45deg) translate(0,0) scale(1)', opacity: 1 }, { transform: 'rotate(45deg) translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(.2)', opacity: 0 }], { duration: 900 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = (function (el) { return function () { el.remove(); }; })(s);
    }
  }
  function updatePodium(top, first) {
    var stage = $('#lia-pod-stage'), emp = $('#lia-pod-empty'); if (!stage) return;
    var has = top.length > 0, wasEmpty = podFigs.size === 0;
    stage.hidden = !has; emp.hidden = has;
    if (!has) { podFigs.forEach(function (f) { f.remove(); }); podFigs = new Map(); return; }
    var intro = first || wasEmpty;
    if (intro) { stage.classList.add('intro'); later(function () { stage.classList.remove('intro'); }, 1700); }
    var slots = {}; $$('.slot', stage).forEach(function (s) { slots[s.dataset.r] = s; });
    var keys = top.map(pkey);
    podFigs.forEach(function (f, k) { if (keys.indexOf(k) < 0) { f.remove(); podFigs.delete(k); } });
    var old = new Map(); podFigs.forEach(function (f, k) { old.set(k, f.getBoundingClientRect()); });
    var risen = null;
    top.forEach(function (p, i) {
      var k = pkey(p), f = podFigs.get(k);
      if (!f) { f = makeFig(p); podFigs.set(k, f); f._rank = null; }
      f.querySelector('.nm').textContent = p.name; f.querySelector('.ini').innerHTML = initial(p.name);
      setNum(f.querySelector('[data-f=wins]'), p.wins, intro); setNum(f.querySelector('[data-f=counted]'), p.counted, intro);
      var hold = slots[i + 1].querySelector('.fig-hold'); if (f.parentNode !== hold) hold.appendChild(f);
      if (i === 0 && f._rank != null && f._rank !== 0) risen = f;
    });
    [1, 2, 3].forEach(function (r) { slots[r].classList.toggle('vacant', r > top.length); });
    if (!RM) top.forEach(function (p) {
      var k = pkey(p), f = podFigs.get(k), o = old.get(k); if (!o) return;
      var n = f.getBoundingClientRect(), dx = o.left - n.left, dy = o.top - n.top;
      if (Math.abs(dx) + Math.abs(dy) > 1) f.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    top.forEach(function (p, i) { podFigs.get(pkey(p))._rank = i; });
    if (risen) { risen.classList.remove('rise'); void risen.offsetWidth; risen.classList.add('rise'); burst(slots[1]); }
  }
  function updateOverview(first) {
    var s = Lia.session, t = s ? s.totals : { wins: 0, counted: 0, extra: 0 }, ps = players().sort(function (a, b) { return b.counted - a.counted; }), gm = gamesList();
    setNum($('[data-n=counted]'), t.counted, first); setNum($('[data-n=wins]'), t.wins, first); setNum($('[data-n=extra]'), t.extra, first);
    setNum($('[data-n=players]'), ps.length, first); setNum($('[data-n=games]'), gm.length, first);
    var gs = $('[data-s=games]'); if (gs) gs.textContent = gm[0] ? 'الأكثر: ' + gm[0].name : '';
    var sp = $('[data-split]');
    if (sp) {
      sp.hidden = !(t.counted > 0); var bon = t.bonus || 0, base = Math.max(0, t.counted - t.extra - bon);
      sp.querySelector('.b').style.flexGrow = base || 0.0001; sp.querySelector('.x').style.flexGrow = t.extra || 0.0001; sp.querySelector('.o').style.flexGrow = bon || 0.0001;
      sp.querySelector('[data-sb]').textContent = fmt(base); sp.querySelector('[data-sx]').textContent = fmt(t.extra); sp.querySelector('[data-so]').textContent = fmt(bon);
    }
    var hs = $('[data-hm=start]'); if (hs) { hs.textContent = s && s.startedAt ? dparts(s.startedAt).time : '—'; $('[data-hm=last]').textContent = s && s.lastAt && t.wins ? dparts(s.lastAt).time : '—'; $('[data-hm=x2]').textContent = Lia.x2Active() ? 'مفعّلة' : 'غير مفعّلة'; }
    updatePodium(ps.slice(0, 3), first);
  }

  /* =============== إحصائيات البث: The Analytics Gallery =============== */
  function statsHtml() {
    return '<header class="pg-h"><h2 class="lia-h">إحصائيات البث</h2><p class="lia-p">من فوزات اللاعبين الفعلية في بثك الحالي. الجلسة الجديدة تبدأ بعد 3 ساعات بلا فوز. لا تُحسب مشاهدات ولا مشاركة بلا فوز في هذه المرحلة.</p>' + use('fil-div', 'div') + '</header>' +
      '<div class="sum" id="lia-sum"><div><b data-m="players">0</b><span>لاعبون</span></div><div><b data-m="wins">0</b><span>انتصارات</span></div><div><b data-m="counted">0</b><span>محتسبة</span></div><div><b data-m="extra">0</b><span>إضافية X2</span></div></div>' +
      '<div class="tools"><label class="srch">' + ico('search') + '<input class="lia-in" id="lia-q" placeholder="ابحث عن لاعب…" value="' + esc(q) + '" autocomplete="off" aria-label="ابحث عن لاعب"></label>' +
      '<button type="button" class="lia-btn" data-a="csv">' + ico('csv') + 'تصدير CSV</button></div>' +
      '<div class="st-grid"><div><div class="tblwrap slab" id="lia-tw"><table class="lia-tbl" role="table"><thead role="rowgroup"><tr role="row"><th role="columnheader">#</th>' +
      [['name', 'اللاعب'], ['wins', 'الانتصارات'], ['counted', 'المحتسبة'], ['extra', 'إضافية X2']].map(function (c) { return '<th role="columnheader" data-sort="' + c[0] + '">' + c[1] + '</th>'; }).join('') + '<th role="columnheader">ألعاب</th></tr></thead><tbody id="lia-tb" role="rowgroup"></tbody></table></div>' +
      '<div class="lia-empty" id="lia-st-empty" hidden>' + use('crystals') + '<span>لا يوجد لاعبون مطابقون.</span></div></div>' +
      '<aside class="gm-card slab cut-b"><h3 class="lia-h sm">حسب اللعبة</h3><div class="donut" id="lia-donut" hidden><div style="position:relative"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="44" stroke="rgba(173,167,187,.12)"/></svg></div><div class="lg"></div></div>' +
      '<div class="glist" id="lia-gl"></div><div class="lia-empty" id="lia-g-empty" hidden>' + use('crystals') + '<span>لا بيانات ألعاب بعد.</span></div></aside></div>';
  }
  function listPlayers() {
    var list = players().filter(function (p) { return !q || p.name.toLowerCase().indexOf(q.toLowerCase()) >= 0 || p.uid.indexOf(q.toLowerCase()) >= 0; });
    list.sort(function (a, b) { var x = a[sort.k], y = b[sort.k]; if (typeof x === 'string') return sort.d * x.localeCompare(y); return sort.d * ((x || 0) - (y || 0)); });
    return list;
  }
  var rowMap = new Map(), gameMap = new Map();
  function rowHtml() {
    return '<td class="c-rk" role="cell"><span class="rk"></span></td><td class="c-pl" role="cell"><span class="msig"></span><span class="pn"></span></td>' +
      '<td class="c-w mval" role="cell"><b data-f="wins">0</b><span class="bar"><u></u></span></td><td class="c-c mval c" role="cell"><b data-f="counted">0</b><span class="bar"><u></u></span></td>' +
      '<td class="c-x" role="cell"><b data-f="extra">0</b></td><td class="c-g" role="cell"><b data-f="games">0</b></td>';
  }
  var DCOL = ['#E0DCE7', '#D2B8EA', '#9963BB', '#70428E', '#ADA7BB', '#462361'];
  function updateStats(first) {
    var tb = $('#lia-tb'); if (!tb) return;
    var list = listPlayers(), t = Lia.session ? Lia.session.totals : { wins: 0, counted: 0, extra: 0 }, all = players();
    ['players', 'wins', 'counted', 'extra'].forEach(function (k) { setNum($('[data-m=' + k + ']'), k === 'players' ? all.length : t[k], first); });
    $$('th[data-sort]').forEach(function (th) { if (th.dataset.sort === sort.k) th.setAttribute('aria-sort', sort.d < 0 ? 'descending' : 'ascending'); else th.removeAttribute('aria-sort'); });
    var csvb = $('[data-a=csv]'); if (csvb) csvb.disabled = !list.length;
    $('#lia-tw').hidden = !list.length; $('#lia-st-empty').hidden = !!list.length;
    var mw = Math.max.apply(null, [1].concat(list.map(function (p) { return p.wins; }))), mc = Math.max.apply(null, [1].concat(list.map(function (p) { return p.counted; })));
    var keys = list.map(pkey), old = new Map();
    rowMap.forEach(function (r, k) { if (r.isConnected) old.set(k, r.getBoundingClientRect()); });
    rowMap.forEach(function (r, k) { if (keys.indexOf(k) < 0) { r.remove(); rowMap.delete(k); } });
    var anchor = null;
    list.forEach(function (p, i) {
      var k = pkey(p), r = rowMap.get(k), isNew = !r;
      if (!r) { r = document.createElement('tr'); r.className = 'r'; r.setAttribute('role', 'row'); r.innerHTML = rowHtml(); rowMap.set(k, r); r._p = null; }
      r.className = 'r' + (i < 3 ? ' t' + (i + 1) : '') + (r.classList.contains('hit') ? ' hit' : '');
      r.querySelector('.rk').textContent = i + 1; r.querySelector('.pn').textContent = p.name; r.querySelector('.msig').innerHTML = initial(p.name);
      var gcount = Object.keys(p.games || {}).length, prev = r._p, ch = prev && (prev.wins !== p.wins || prev.counted !== p.counted);
      setNum(r.querySelector('[data-f=wins]'), p.wins, first || isNew); setNum(r.querySelector('[data-f=counted]'), p.counted, first || isNew);
      setNum(r.querySelector('[data-f=extra]'), p.extra, first || isNew); setNum(r.querySelector('[data-f=games]'), gcount, first || isNew);
      var bars = r.querySelectorAll('.bar u'); var w = p.wins / mw, c = p.counted / mc;
      if (isNew && !RM) { bars[0].style.setProperty('--p', 0); bars[1].style.setProperty('--p', 0); requestAnimationFrame(function () { requestAnimationFrame(function () { bars[0].style.setProperty('--p', w); bars[1].style.setProperty('--p', c); }); }); }
      else { bars[0].style.setProperty('--p', w); bars[1].style.setProperty('--p', c); }
      r._p = { wins: p.wins, counted: p.counted };
      if (ch && !first) { r.classList.remove('hit'); void r.offsetWidth; r.classList.add('hit'); }
      var want = anchor ? anchor.nextSibling : tb.firstChild; if (r !== want) tb.insertBefore(r, want);
      anchor = r;
      if (isNew && !first && !RM) r.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
      if (first && !RM) r.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: Math.min(i, 12) * 40, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    });
    if (!RM && !first) list.forEach(function (p) { var k = pkey(p), o = old.get(k); if (!o) return; var r = rowMap.get(k), n = r.getBoundingClientRect(), dy = o.top - n.top; if (Math.abs(dy) > 1) r.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
    updateGames(first);
  }
  function updateGames(first) {
    var gm = gamesList(), gl = $('#lia-gl'), dn = $('#lia-donut'); if (!gl) return;
    $('#lia-g-empty').hidden = gm.length > 0; gl.hidden = !gm.length; dn.hidden = !gm.length;
    var mx = Math.max.apply(null, [1].concat(gm.map(function (g) { return g.wins; }))), mcc = Math.max.apply(null, [1].concat(gm.map(function (g) { return g.counted; })));
    var keys = gm.map(function (g) { return g.name; });
    gameMap.forEach(function (r, k) { if (keys.indexOf(k) < 0) { r.remove(); gameMap.delete(k); } });
    var anchor = null;
    gm.forEach(function (g, i) {
      var r = gameMap.get(g.name), isNew = !r;
      if (!r) { r = document.createElement('div'); r.className = 'grow'; r.innerHTML = '<span class="gi">' + ico('gemi') + '</span><span class="gn"></span><b class="gv" data-f="wins">0</b><div class="gb"><i class="w"></i><i class="c"></i></div><div class="tag" hidden>' + '<svg class="ic" style="width:14px;height:14px;display:inline-block;vertical-align:-2px;margin-inline-end:5px" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-crown"/></svg>' + 'الأكثر انتصاراً</div>'; gameMap.set(g.name, r); r._w = null; }
      r.classList.toggle('top', i === 0 && gm.length > 0); r.querySelector('.tag').hidden = i !== 0;
      r.querySelector('.gn').textContent = g.name; r.querySelector('.gn').title = g.name;
      var ch = r._w != null && (r._w !== g.wins); r._w = g.wins;
      setNum(r.querySelector('[data-f=wins]'), g.wins, first || isNew);
      var w = r.querySelector('.w'), c = r.querySelector('.c');
      if (isNew && !RM) { w.style.setProperty('--p', 0); c.style.setProperty('--p', 0); requestAnimationFrame(function () { requestAnimationFrame(function () { w.style.setProperty('--p', g.wins / mx); c.style.setProperty('--p', g.counted / mcc); }); }); }
      else { w.style.setProperty('--p', g.wins / mx); c.style.setProperty('--p', g.counted / mcc); }
      if (ch) { r.classList.remove('hit'); void r.offsetWidth; r.classList.add('hit'); }
      var want = anchor ? anchor.nextSibling : gl.firstChild; if (r !== want) gl.insertBefore(r, want); anchor = r;
    });
    /* تمثيل بياني لنفس البيانات (انتصارات كل لعبة) */
    var tot = gm.reduce(function (a, g) { return a + g.wins; }, 0) || 1, top5 = gm.slice(0, 5), rest = gm.slice(5).reduce(function (a, g) { return a + g.wins; }, 0);
    var segs = top5.map(function (g) { return { n: g.name, v: g.wins }; }); if (rest) segs.push({ n: 'ألعاب أخرى', v: rest });
    var C = 2 * Math.PI * 44, off = 0, svg = dn.querySelector('svg');
    svg.innerHTML = '<circle cx="60" cy="60" r="44" stroke="rgba(173,167,187,.12)" fill="none" stroke-width="15"/>' + segs.map(function (s, i) { var len = s.v / tot * C, el = '<circle cx="60" cy="60" r="44" fill="none" stroke-width="15" stroke="' + DCOL[i % DCOL.length] + '" stroke-dasharray="' + Math.max(0, len - 2).toFixed(2) + ' ' + (C - Math.max(0, len - 2)).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '"/>'; off += len; return el; }).join('');
    dn.querySelector('.lg').innerHTML = segs.map(function (s, i) { return '<div><i style="background:' + DCOL[i % DCOL.length] + '"></i><span>' + esc(s.n) + '</span></div>'; }).join('');
  }

  /* =============== سجل البثوث: The Midnight Archive =============== */
  function loadHistory() {
    if (!Lia.perm('stats')) return; var fb = window.__fb;
    fb.rtdbGet(fb.rtdbRef(fb.rtdb, 'liaOnTop/sessions')).then(function (snap) { var v = snap.exists() ? snap.val() : {}; hist = Object.keys(v).map(function (k) { return v[k]; }).sort(function (a, b) { return b.startedAt - a.startedAt; }); if (cur === 'history') renderHistBody(); }).catch(function () { hist = []; if (cur === 'history') renderHistBody(); });
  }
  function historyHtml() {
    return '<header class="pg-h"><h2 class="lia-h">سجل البثوث</h2><p class="lia-p">كل جلسة محفوظة في قاعدة البيانات. اضغط جلسة لعرض لاعبيها.</p>' + use('fil-div', 'div') + '</header><div id="lia-hist"></div>';
  }
  function renderHistBody() {
    var el = $('#lia-hist'); if (!el) return;
    if (hist === null) { el.innerHTML = '<div class="hist-empty"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-hist"/></svg><div>جارِ التحميل…</div></div>'; return; }
    if (!hist.length) { el.innerHTML = '<div class="hist-empty"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-hist"/></svg><div>لا توجد جلسات محفوظة بعد.</div></div>'; return; }
    el.innerHTML = '<table class="lia-tbl arch" role="table"><tbody role="rowgroup">' + hist.map(function (s, i) {
      var d = dparts(s.startedAt), gms = Object.keys(s.games || {}).map(function (k) { return s.games[k]; }).sort(function (a, b) { return b.wins - a.wins; }), n = Object.keys(s.players || {}).length;
      return '<tr class="sess in' + (histSel === s.id ? ' open' : '') + '" role="row" data-h="' + esc(s.id) + '" style="--i:' + i + '" tabindex="0" aria-expanded="' + (histSel === s.id) + '"><td class="cd" role="cell" title="' + esc(d.full) + '"><div class="hd">' +
        '<div class="dt"><b>' + d.day + '</b><span>' + d.mon + '</span><small>' + d.time + '</small></div>' +
        '<div class="ms"><div><b>' + fmt(s.totals && s.totals.wins) + '</b><span>انتصارات</span></div><div><b>' + fmt(s.totals && s.totals.counted) + '</b><span>محتسبة</span></div><div><b>' + fmt(n) + '</b><span>لاعبون</span></div>' +
        (s.lastAt && s.lastAt > s.startedAt ? '<div><b>' + durShort(s.lastAt - s.startedAt) + '</b><span>مدة الجلسة</span></div>' : '') +
        (gms[0] ? '<div><b style="font-family:var(--f-ar);font-size:16px">' + esc(gms[0].name) + '</b><span>الأكثر انتصاراً</span></div>' : '') + '</div>' +
        '<span class="chev">' + ico('chev') + '</span></div><div class="det"><div class="det-in" data-det="' + esc(s.id) + '"></div></div></td></tr>';
    }).join('') + '</tbody></table>';
    if (histSel) fillDet(histSel);
  }
  function fillDet(id) {
    var s = hist && hist.filter(function (x) { return x.id === id; })[0], box = $('[data-det="' + id + '"]'); if (!s || !box) return;
    var ps = Object.keys(s.players || {}).map(function (k) { return s.players[k]; }).sort(function (a, b) { return b.counted - a.counted; });
    var gm = Object.keys(s.games || {}).map(function (k) { return s.games[k]; }).sort(function (a, b) { return b.wins - a.wins; });
    box.innerHTML = '<div class="det-pad"><div class="dgrid"><div><h4>لاعبو الجلسة</h4>' + (ps.length ? ps.map(function (p, i) { return '<div class="mrow"><span class="i">' + (i + 1) + '</span><span class="n">' + esc(p.name) + '</span><b>' + fmt(p.wins) + '<span class="l">انتصار</span></b><b class="c">' + fmt(p.counted) + '<span class="l">محتسبة</span></b></div>'; }).join('') : '<div class="lia-p">لا لاعبين في هذه الجلسة.</div>') + '</div>' +
      (gm.length ? '<div><h4>حسب اللعبة</h4>' + gm.map(function (g, i) { return '<div class="mrow"><span class="i">' + (i + 1) + '</span><span class="n">' + esc(g.name) + '</span><b>' + fmt(g.wins) + '<span class="l">انتصار</span></b><b class="c">' + fmt(g.counted) + '<span class="l">محتسبة</span></b></div>'; }).join('') + '</div>' : '') + '</div></div>';
  }
  function toggleHist(row) {
    var id = row.dataset.h, was = histSel === id;
    $$('.sess.open').forEach(function (r) { r.classList.remove('open'); r.setAttribute('aria-expanded', 'false'); });
    histSel = was ? null : id;
    if (!was) { fillDet(id); void row.offsetWidth; row.classList.add('open'); row.setAttribute('aria-expanded', 'true'); }
  }

  /* =============== X2: Amethyst Power Core =============== */
  function x2Scene() {
    var T = [280, 160], L = [170, 290], R = [390, 290], B = [280, 424], F = [280, 296], ML = [225, 225], MR = [335, 225], BL = [225, 357], BR = [335, 357];
    var fac = [[T, ML, F], [T, MR, F], [ML, L, F], [MR, R, F], [L, BL, F], [R, BR, F], [BL, B, F], [BR, B, F]];
    var dark = ['#241433', '#2e1a44', '#190e26', '#291739', '#150c20', '#1e1130', '#0f0816', '#170d22'], bright = ['#F6F0FA', '#D2B8EA', '#B58BD6', '#9963BB', '#9068B0', '#70428E', '#5a2f78', '#7a4a9c'];
    var poly = function (fills, ex) { return fac.map(function (f, i) { return '<polygon points="' + f.map(function (p) { return p.join(','); }).join(' ') + '" fill="' + fills[i] + '" ' + ex + '/>'; }).join(''); };
    var ring = function (rx, ry, rot, cls) {
      var e = function (ex) { return '<ellipse cx="280" cy="290" rx="' + rx + '" ry="' + ry + '" ' + ex + '/>'; };
      var half = function (clip) { return '<g transform="rotate(' + rot + ' 280 290)"><g clip-path="url(#' + clip + ')">' + e('fill="none" stroke="url(#gSil)" stroke-width="3.4" stroke-opacity=".85"') + e('fill="none" stroke="#462361" stroke-width="1" transform="translate(0 4)"') + '<g class="lit l3">' + e('class="comet ' + cls + '" pathLength="1000" fill="none" stroke="#fff" stroke-width="5.4" stroke-linecap="round"') + '</g></g></g>'; };
      return [half('clipB'), half('clipF')];
    };
    var r1 = ring(198, 54, -17, ''), r2 = ring(186, 46, 23, 'r2');
    var extr = ''; for (var i = 9; i >= 1; i--) extr += '<use href="#x2g" x="' + (i * .7).toFixed(1) + '" y="' + (i * 1.15).toFixed(1) + '" stroke="#26143a" stroke-width="22"/>';
    var spark = [[168, 214, 18], [402, 232, 14], [196, 410, 12], [376, 398, 16], [280, 128, 12]].map(function (s) { return '<use class="tw lit l4" href="#star" x="' + s[0] + '" y="' + s[1] + '" width="' + s[2] + '" height="' + s[2] + '"/>'; }).join('');
    var Cc = 2 * Math.PI * 162;
    return '<svg class="scene" viewBox="0 0 560 620" aria-hidden="true"><defs>' +
      '<clipPath id="clipB"><rect x="-200" y="-400" width="960" height="690"/></clipPath><clipPath id="clipF"><rect x="-200" y="290" width="960" height="700"/></clipPath>' +
      '<g id="x2g" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-88 -46L-12 46M-12 -46L-88 46"/><path d="M18 -30C18 -46 32 -52 52 -52C74 -52 90 -42 90 -22C90 -6 76 6 56 22L18 46H92"/></g>' +
      '<linearGradient id="gGlyph" gradientUnits="userSpaceOnUse" x1="0" y1="-60" x2="0" y2="60"><stop offset="0" stop-color="#F6F0FA"/><stop offset=".42" stop-color="#ADA7BB"/><stop offset=".55" stop-color="#E0DCE7"/><stop offset="1" stop-color="#7a7388"/></linearGradient>' +
      '<radialGradient id="archFill" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#241338"/><stop offset=".7" stop-color="#110a19"/><stop offset="1" stop-color="#08060C"/></radialGradient>' +
      '<radialGradient id="gemGlow" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".5" stop-color="#D2B8EA" stop-opacity=".35"/><stop offset="1" stop-color="#9963BB" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="gProg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6F0FA"/><stop offset=".5" stop-color="#D2B8EA"/><stop offset="1" stop-color="#9963BB"/></linearGradient></defs>' +
      '<circle cx="280" cy="290" r="210" fill="url(#gGlow)" opacity=".2"/>' +
      '<path d="M62 540V280C62 170 160 84 280 24C400 84 498 170 498 280V540Z" fill="url(#archFill)" stroke="url(#gSil)" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M76 540V282C76 180 166 98 280 44C394 98 484 180 484 282V540Z" fill="none" stroke="#70428E" stroke-opacity=".8" stroke-width="1.3"/>' +
      '<g fill="none" stroke="#ADA7BB" stroke-opacity=".6" stroke-width="1.2"><circle cx="280" cy="86" r="17"/><circle cx="280" cy="86" r="8"/><path d="M280 69V103M263 86H297"/><path d="M110 270C110 200 180 130 244 90M450 270C450 200 380 130 316 90" stroke-opacity=".35"/></g>' +
      '<path d="M280 56l6 8-6 8-6-8Z" fill="url(#gSil)"/>' +
      '<circle class="lit l1 pulse-halo" cx="280" cy="290" r="236" fill="url(#gGlow)"/>' +
      '<g class="spin" data-dur="90000" style="transform-origin:280px 290px"><circle cx="280" cy="290" r="186" fill="none" stroke="#ADA7BB" stroke-opacity=".6" stroke-width="7" stroke-dasharray="2 11.4"/><circle cx="280" cy="290" r="196" fill="none" stroke="#ADA7BB" stroke-opacity=".35" stroke-width="1"/>' +
      [0, 90, 180, 270].map(function (a) { return '<path transform="rotate(' + a + ' 280 290)" d="M280 94l6 9-6 9-6-9Z" fill="url(#gSil)" stroke="#fff" stroke-opacity=".5" stroke-width=".6"/>'; }).join('') + '</g>' +
      '<g class="spin" data-dur="150000" data-dir="-1" style="transform-origin:280px 290px"><circle cx="280" cy="290" r="174" fill="none" stroke="#9963BB" stroke-opacity=".6" stroke-width="2" stroke-dasharray="26 9 5 9"/></g>' +
      r1[0] + r2[0] +
      '<g class="gem-dark">' + poly(dark, 'stroke="#ADA7BB" stroke-opacity=".38" stroke-width="1.2" stroke-linejoin="round"') + '</g>' +
      '<g class="lit l2">' + poly(bright, 'stroke="#fff" stroke-opacity=".55" stroke-width="1.2" stroke-linejoin="round"') + '<polygon points="' + [T, R, B, L].map(function (p) { return p.join(','); }).join(' ') + '" fill="url(#gemGlow)"/></g>' +
      '<circle cx="280" cy="290" r="162" fill="none" stroke="#ADA7BB" stroke-opacity=".2" stroke-width="4"/>' +
      '<circle class="prog" id="lia-prog" cx="280" cy="290" r="162" fill="none" stroke="url(#gProg)" stroke-width="5.2" stroke-linecap="round" stroke-dasharray="' + Cc.toFixed(2) + '" stroke-dashoffset="' + Cc.toFixed(2) + '" transform="rotate(-90 280 290)" data-c="' + Cc.toFixed(2) + '"/>' +
      '<g class="glyph" transform="translate(280 292)">' + extr + '<use href="#x2g" stroke="#0b0710" stroke-width="28"/><use class="lit l3" href="#x2g" stroke="#B58BD6" stroke-width="27"/><use href="#x2g" stroke="url(#gGlyph)" stroke-width="20"/><use href="#x2g" stroke="#fff" stroke-opacity=".34" stroke-width="4.5"/><use class="glyph-sweep lit l4" href="#x2g" stroke="#fff" stroke-width="14" stroke-opacity=".85"/></g>' +
      r1[1] + r2[1] + spark +
      '<use href="#crystals" x="14" y="392" width="150" height="162"/><g transform="translate(560 0) scale(-1 1)"><use href="#crystals" x="14" y="392" width="150" height="162"/></g>' +
      '<path d="M44 540H516L500 562H60Z" fill="url(#gSilV)" stroke="#fff" stroke-opacity=".4" stroke-width=".8"/><path d="M60 562H500V572H60Z" fill="#180D23"/>' +
      '<use href="#rose" x="206" y="452" width="148" height="148"/><use href="#rose" x="106" y="486" width="96" height="96"/><use href="#rose" x="358" y="486" width="96" height="96"/><use href="#rose" x="170" y="506" width="70" height="70" opacity=".95"/><use href="#rose" x="320" y="506" width="70" height="70" opacity=".95"/>' +
      '</svg><canvas id="lia-fx" aria-hidden="true"></canvas>';
  }
  function x2Html() {
    var max = +(Lia.config && Lia.config.x2MaxMinutes) || 60, opts = [5, 10, 15, 30, 45, 60].filter(function (m) { return m <= max; }); if (max > 0 && opts.indexOf(max) < 0 && max <= 240) opts.push(max);
    if (opts.indexOf(dur) < 0) dur = opts[0] || 1;
    var can = Lia.perm('x2');
    var lbl = function (m) { return m === 60 ? '<b>1</b>ساعة' : '<b>' + m + '</b>دقيقة'; };
    return '<header class="pg-h"><h2 class="lia-h">مضاعفة الفوزات X2</h2><p class="lia-p">كل فوز في ألعاب بثك أثناء التفعيل يُسجَّل في لوحة الفائزين العامة فوزين بدل فوز. لا تتراكم فوق مضاعفات أخرى ولا تُطبَّق بأثر رجعي. مدتها ووقتها يحددهما الخادم.</p>' + use('fil-div', 'div') + '</header>' +
      '<div class="x2-grid"><div class="lia-card lia-x2 x2-stage slab" id="lia-x2box" data-state="off">' +
      use('fil-corner', 'corner c1') + use('fil-corner', 'corner c2') + use('fil-corner', 'corner c3') + use('fil-corner', 'corner c4') + '<div class="obj">' + x2Scene() + '</div></div>' +
      '<div class="x2-side"><div class="x2-ctl slab" id="lia-x2ctl"><div class="tag"><i></i><span>نواة المضاعفة</span></div><div id="lia-x2state"><div class="ttl dim">غير مفعّلة</div><div class="lbl" hidden>المتبقي</div><div class="count num" hidden></div><div class="ends" hidden></div></div>' +
      (can ? '<div><div class="lbl" style="font-size:12.5px;color:#b6a8c6;margin-bottom:8px">مدة التفعيل</div><div class="lia-dur" id="lia-dur" role="group" aria-label="مدة المضاعفة"><i class="dur-ind"></i>' + opts.map(function (m) { return '<button type="button" class="' + (m === dur ? 'on' : '') + '" data-d="' + m + '">' + lbl(m) + '</button>'; }).join('') + '</div></div>' +
        '<div class="acts"><button type="button" class="lia-btn pri" data-a="x2-start" id="lia-x2go">' + ico('spark') + '<span>تفعيل X2</span></button><button type="button" class="lia-btn dng" data-a="x2-stop" id="lia-x2off">' + ico('stop') + '<span>إيقاف</span></button></div>'
        : '<div class="x2-note">' + ico('lock') + '<span>لا تملك صلاحية تفعيل X2.</span></div>') +
      '</div><div class="x2-stats" id="lia-x2stats">' + [['الانتصارات الفعلية (الجلسة)', 'wins', 'cut-a'], ['الفوزات المحتسبة', 'counted', ''], ['الفوزات الإضافية من X2', 'extra', 'cut-b']].map(function (c) { return '<article class="lia-card slab sm"><div class="k">' + c[0] + '</div><div class="v" data-x="' + c[1] + '">0</div></article>'; }).join('') + '</div></div></div>';
  }
  var x2 = { spin: [], rate: 0, rampRaf: 0, fxRaf: 0, timers: [], ended: false, init: false };
  function x2Teardown() {
    x2.spin.forEach(function (a) { try { a.cancel(); } catch (e) { } }); x2.spin = []; cancelAnimationFrame(x2.rampRaf); cancelAnimationFrame(x2.fxRaf); x2.timers.forEach(clearTimeout); x2.timers = []; x2.init = false; x2.ended = false; x2.rate = 0;
  }
  function mountX2() {
    x2.init = false; x2.ended = false;
    if (!RM) $$('.scene .spin').forEach(function (g) { var d = +g.dataset.dur, dir = +g.dataset.dir || 1, a = g.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(' + 360 * dir + 'deg)' }], { duration: d, iterations: Infinity }); a.playbackRate = 0; x2.spin.push(a); });
    placeDur(true); renderX2Live();
  }
  function placeDur(instant) {
    var wrap = $('#lia-dur'), ind = wrap && wrap.querySelector('.dur-ind'), b = wrap && wrap.querySelector('button.on'); if (!b) return;
    if (instant) ind.style.transition = 'none';
    ind.style.width = b.offsetWidth + 'px'; ind.style.left = '0'; ind.style.right = 'auto'; ind.style.insetInlineStart = 'auto'; ind.style.transform = 'translateX(' + b.offsetLeft + 'px)';
    if (instant) { void ind.offsetWidth; ind.style.transition = ''; }
  }
  function ramp(to, ms) {
    cancelAnimationFrame(x2.rampRaf); if (RM) return; var from = x2.rate, t0 = performance.now();
    (function step(t) { var k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; x2.rate = from + (to - from) * e; x2.spin.forEach(function (a) { a.playbackRate = x2.rate; }); if (k < 1) x2.rampRaf = requestAnimationFrame(step); })(t0);
  }
  function fxIgnite() {
    var cv = $('#lia-fx'); if (RM || !cv) return; var r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); if (!r.width) return;
    cv.width = r.width * dpr; cv.height = r.height * dpr; var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var w = r.width, h = r.height, cx = w * .5, cy = h * (290 / 620), P = [], i; for (i = 0; i < 80; i++) P.push({ a: Math.random() * 6.283, d: w * (.42 + Math.random() * .5), s: .8 + Math.random() * 2.2, dl: Math.random() * .4 });
    var t0 = performance.now();
    (function frame(t) {
      var e = (t - t0) / 1000; g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
      P.forEach(function (p) { var k = Math.min(1, Math.max(0, (e - p.dl) / 1.0)), ease = k * k * k, d = p.d * (1 - ease); if (k >= 1) return; g.fillStyle = 'rgba(210,184,234,' + (0.25 + .65 * k).toFixed(2) + ')'; g.beginPath(); g.arc(cx + Math.cos(p.a + k * 1.6) * d, cy + Math.sin(p.a + k * 1.6) * d, p.s, 0, 6.283); g.fill(); });
      if (e > 1.15 && e < 1.9) { var k2 = (e - 1.15) / .75, rr = 40 + k2 * w * .36; g.strokeStyle = 'rgba(246,240,250,' + (0.8 * (1 - k2)).toFixed(2) + ')'; g.lineWidth = 3 * (1 - k2) + .5; g.beginPath(); g.arc(cx, cy, rr, 0, 6.283); g.stroke(); }
      if (e < 2) x2.fxRaf = requestAnimationFrame(frame); else g.clearRect(0, 0, w, h);
    })(t0);
  }
  function setState(s) { var b = $('#lia-x2box'); if (b) b.dataset.state = s; }
  function renderX2Live() {
    var st = $('#lia-x2state'); if (!st) return; var on = Lia.x2Active(), box = $('#lia-x2box'), t = Lia.session ? Lia.session.totals : { wins: 0, counted: 0, extra: 0 };
    box.classList.toggle('on', on); $('#lia-x2ctl').classList.toggle('on', on);
    var ph = box.dataset.state;
    if (!x2.init) { x2.init = true; setState(on ? 'on' : 'off'); if (on) { x2.rate = 1; x2.spin.forEach(function (a) { a.playbackRate = 1; }); } }
    else if (on && (ph === 'off' || ph === 'fading')) {
      x2.ended = false; x2.timers.forEach(clearTimeout); x2.timers = []; setState('igniting'); ramp(1, RM ? 1 : 1500); fxIgnite();
      x2.timers.push(setTimeout(function () { if (Lia.x2Active()) setState('on'); }, RM ? 50 : 2200));
    } else if (!on && (ph === 'on' || ph === 'igniting')) {
      x2.ended = true; x2.timers.forEach(clearTimeout); x2.timers = []; setState('fading'); ramp(0, 1300); x2.timers.push(setTimeout(function () { if (!Lia.x2Active()) setState('off'); }, RM ? 50 : 1500));
    }
    var ttl = st.querySelector('.ttl'), lbl = st.querySelector('.lbl'), cnt = st.querySelector('.count'), ends = st.querySelector('.ends');
    if (on) {
      ttl.textContent = 'مضاعفة الفوزات مفعّلة'; ttl.classList.remove('dim'); lbl.hidden = false; cnt.hidden = false; ends.hidden = false;
      cnt.textContent = mmss(Lia.x2Remaining()); ends.textContent = 'تنتهي الساعة ' + new Date(Lia.x2EndsAt() - Lia.offset).toLocaleTimeString(LN);
    } else { ttl.textContent = x2.ended ? 'انتهت المضاعفة' : 'غير مفعّلة'; ttl.classList.add('dim'); lbl.hidden = true; cnt.hidden = true; ends.hidden = true; }
    var pr = $('#lia-prog'); if (pr) { var C = +pr.dataset.c, total = ((Lia.x2 && Lia.x2.minutes) || 0) * 60000, f = on && total ? Math.min(1, Lia.x2Remaining() / total) : 0; pr.style.strokeDashoffset = (C * (1 - f)).toFixed(2); }
    var go = $('#lia-x2go'), off = $('#lia-x2off'); if (go) go.disabled = on; if (off) off.disabled = !on;
    $$('#lia-x2stats [data-x]').forEach(function (e) { setNum(e, t[e.dataset.x], !e._v && e._v !== 0); });
  }

  /* =============== الإعدادات والصلاحيات =============== */
  function settingsHtml() {
    var c = Lia.config || {}, P = c.perms || {}, names = { access: 'الوصول إلى اللوحة', x2: 'تفعيل X2', stats: 'الإحصائيات وحفظ الجلسات', rules: 'منشئ القواعد المخصصة', abilities: 'القدرات الحصرية', challenges: 'استوديو التحديات', tournaments: 'البطولات', community: 'مجتمع LiA' };
    var sw = function (on, onT, offT) { return '<span class="sw ' + (on ? 'on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-readonly="true"><span class="tr"></span><span>' + (on ? onT : offT) + '</span></span>'; };
    var row = function (i, n, d, v) { return '<div class="srow"><span class="si">' + ico(i) + '</span><div><div class="sn">' + n + '</div>' + (d ? '<div class="sd">' + d + '</div>' : '') + '</div>' + v + '</div>'; };
    return '<header class="pg-h"><h2 class="lia-h">الإعدادات والصلاحيات</h2><p class="lia-p">يحدّدها مالك احسمها ويفرضها الخادم (قواعد قاعدة البيانات). لا تُعدَّل من هنا.</p>' + use('fil-div', 'div') + '</header>' +
      '<div class="set-grid"><section class="lia-card set-card slab"><h3>' + ico('gear') + 'الإعدادات</h3>' + use('fil-div', 'div') +
      row('user', 'حساب البث المرتبط', '', '<span class="sv acc">' + esc(c.tiktok ? '@' + c.tiktok : '—') + '</span>') +
      row('clock', 'الحد الأقصى لـ X2', '', '<span class="sv">' + fmt(c.x2MaxMinutes) + ' دقيقة</span>') +
      row('gemi', 'أقصى فوزات إضافية لكل فوز', 'حدّ يضعه المالك ويفرضه الخادم', '<span class="sv">' + fmt(c.maxBonus || 3) + '</span>') +
      row('spark', 'الحالة', '', sw(!!c.enabled, 'مفعّلة', 'معطّلة')) + '</section>' +
      '<section class="lia-card set-card slab cut-b"><h3>' + ico('lock') + 'الصلاحيات</h3>' + use('fil-div', 'div') +
      Object.keys(names).map(function (k) { return row({ access: 'crown', x2: 'x2', stats: 'stats', rules: 'rules', abilities: 'bolt', challenges: 'flag', tournaments: 'trophy', community: 'users' }[k], names[k], '', sw(P[k] === true, 'مفعّلة', 'غير مفعّلة')); }).join('') +
      '<div class="ro-note">' + ico('lock') + '<span>تُدار هذه القيم من لوحة المالك فقط</span></div></section></div>' +
      '<div class="plate slab sm" aria-hidden="true"><svg class="pl-c l" viewBox="0 0 200 216"><use href="#crystals"/></svg><svg class="pl-r l" viewBox="0 0 210 210"><use href="#rose"/></svg>' +
      '<div class="pl-mid">' + use('emblem', 'pl-emb') + use('fil-div', 'pl-div') + '<span>LIA ON TOP</span></div>' +
      '<svg class="pl-r r" viewBox="0 0 210 210"><use href="#rose"/></svg><svg class="pl-c r" viewBox="0 0 200 216"><use href="#crystals"/></svg></div>';
  }

  /* ---------- أحداث الواجهة ---------- */
  function toast(m) {
    var bad = /^تعذّر/.test(m), t = document.createElement('div'); t.className = 'lia-toast' + (bad ? ' bad' : ''); t.setAttribute('role', 'status');
    t.innerHTML = ico(bad ? 'x' : 'check') + '<span></span>'; t.lastChild.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3200);
  }
  function flash(btn, cls, ms) { btn.classList.add(cls); setTimeout(function () { btn.classList.remove(cls); }, ms); }
  function onMainClick(e) {
    var sortTh = e.target.closest('[data-sort]'); if (sortTh) { var k = sortTh.dataset.sort; sort = { k: k, d: sort.k === k ? -sort.d : (k === 'name' ? 1 : -1) }; updateStats(false); return; }
    var h = e.target.closest('[data-h]'); if (h) { toggleHist(h); return; }
    var d = e.target.closest('[data-d]'); if (d) { dur = +d.dataset.d; $$('#lia-dur button').forEach(function (b) { b.classList.toggle('on', b === d); }); placeDur(false); return; }
    if (ext[cur] && ext[cur].click && ext[cur].click(e)) return;
    var a = e.target.closest('[data-a]'); if (!a) return; var act = a.dataset.a;
    if (act === 'go-x2') go('x2'); else if (act === 'go-stats') go('stats'); else if (act === 'go-live') go('live');
    else if (act === 'x2-start') { a.disabled = true; a.classList.add('is-loading'); Lia.startX2(dur).then(function () { a.classList.remove('is-loading'); flash(a, 'is-ok', 1400); toast('تم تفعيل X2 لمدة ' + dur + ' دقيقة'); }).catch(function (er) { a.classList.remove('is-loading'); a.disabled = false; flash(a, 'is-err', 1200); toast('تعذّر التفعيل: ' + (er && er.message || er)); }); }
    else if (act === 'x2-stop') { a.classList.add('is-loading'); Lia.stopX2().then(function () { a.classList.remove('is-loading'); toast('تم إيقاف X2'); }).catch(function (er) { a.classList.remove('is-loading'); flash(a, 'is-err', 1200); toast('تعذّر الإيقاف: ' + (er && er.message || er)); }); }
    else if (act === 'csv') csv();
  }
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && main && e.target.matches && e.target.matches('tr.sess')) { e.preventDefault(); toggleHist(e.target); } });
  function onMainInput(e) { if (e.target.id === 'lia-q') { q = e.target.value; updateStats(false); } var d = ext[cur]; if (d && d.input) d.input(e); }
  function csv() {
    var rows = [['name', 'uid', 'wins', 'counted', 'extra_x2']].concat(players().sort(function (a, b) { return b.counted - a.counted; }).map(function (p) { return [p.name, p.uid, p.wins, p.counted, p.extra]; }));
    var txt = '﻿' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = 'lia-stream-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- إعلان X2 السينمائي القصير (لا يعطّل اللعب) ---------- */
  var wasOn = false;
  function banner(txt, sub) { var b = document.createElement('div'); b.className = 'lia-banner'; b.innerHTML = '<div><div class="mark" data-t="' + esc(txt) + '">' + esc(txt) + '</div><span class="rule"></span><small>' + esc(sub) + '</small></div>'; document.body.appendChild(b); setTimeout(function () { b.remove(); }, 3700); }
  function watchX2() { var on = Lia.x2Active(); if (on && !wasOn) banner('X2', 'الفوزات مضاعفة الآن'); else if (!on && wasOn) banner('X2', 'انتهت المضاعفة'); wasOn = on; }
  setInterval(function () { if (Lia.allowed) watchX2(); }, 1000);
  build();
  Lia.ui = { open: open, close: close, go: go, root: root, esc: esc, fmt: fmt, ico: ico, use: use, mmss: mmss, toast: toast, flash: flash, setNum: setNum, later: later, curGame: curGame, connected: connected, initial: initial, RM: RM,
    remount: function () { if (root.classList.contains('on')) mountSection(); },
    addSection: function (id, def) { ext[id] = def; buildNav(); setNavActive(); } };
  Lia.on(function (what, arg) {
    if (what === 'toast') toast(arg);
    if (what === 'config' || what === 'auth') fab.classList.toggle('on', !!Lia.allowed);
    if (what === 'x2') watchX2();
    refresh(what);
  });
  fab.classList.toggle('on', !!Lia.allowed); wasOn = Lia.x2Active();
  window.__liaReady = true;
  document.dispatchEvent(new CustomEvent('lia-ui-ready'));
})();
