/* إجابة بلا توأم — النقطة للإجابة الصحيحة التي لم يكتبها غيرك. لا فضل للسرعة. */
(function () {
'use strict';
var S = window.S3, $ = S.$, el = S.el;
var CATS = { daily: ['الحياة اليومية', '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'],
  food: ['الطعام', '<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M17 3c-3 3-3 8 0 10v8"/>'], travel: ['السفر', '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M9 8V5h6v3"/>'],
  school: ['المدرسة', '<path d="M2 9l10-5 10 5-10 5zM6 12v5c4 3 8 3 12 0v-5"/>'], tech: ['التقنية', '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'],
  animals: ['الحيوانات', '<circle cx="12" cy="16" r="4"/><circle cx="5" cy="10" r="2"/><circle cx="9" cy="5" r="2"/><circle cx="15" cy="5" r="2"/><circle cx="19" cy="10" r="2"/>'],
  colors: ['الألوان', '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>'], saudi: ['السعودية', '<path d="M12 21V9M12 9C9 4 5 5 3 8c4-1 6 0 9 1zM12 9c3-5 7-4 9-1-4-1-6 0-9 1zM12 9c0-4 1-6 4-7"/>'],
  jobs: ['المهن', '<path d="M14 6a4 4 0 0 0 5 5l-9 9a2 2 0 0 1-3-3l9-9"/>'], places: ['الأماكن', '<path d="M12 22s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'],
  sport: ['الرياضة', '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-2 5h-4l-2-5z"/>'], words: ['الكلمات', '<path d="M4 20L10 4h4l6 16M7 14h10"/>'],
  creative: ['التفكير الإبداعي', '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3 11v2h6v-2a6 6 0 0 0-3-11z"/>'], custom: ['سؤال الستريمر', '<path d="M12 4v16M4 12h16"/>'] };
var LETTERS = 'ابتجحخدرسشصطعفقكمنهو'.split('');
var BANK = null;
var cfg = { mode: 'classic', rounds: 7, dur: 30, own: [] };
var deck = [], round = 0, q = null, letter = '', answers = new Map(), groups = [], scores = new Map(), team = new Map(), clock = null, left = 0, sel = null, tie = null;

function load() {
  if (BANK) return BANK;
  var cat = 'daily'; BANK = [];
  $('nt-bank').textContent.split('\n').forEach(function (line) {
    line = line.trim(); if (line[0] === '#') { var c = line.slice(1).trim(); if (CATS[c]) cat = c; return; }
    var p = line.split('|'); if (p.length < 3) return;
    BANK.push({ cat: cat, level: +p[0], q: p[1], a: p[2].split(',').map(function (g) { return g.split('='); }) });
  });
  return BANK;
}

/* مفتاح المجموعة: المرادفات المعتمدة للسؤال تأخذ نفس المفتاح؛ غيرها يبقى كما كُتب بعد التطبيع */
function lookup(text) {
  var n = S.norm(text);
  if (q.a) for (var i = 0; i < q.a.length; i++) for (var j = 0; j < q.a[i].length; j++) if (S.norm(q.a[i][j]) === n) return { key: 'b' + i, label: q.a[i][0], known: true };
  return { key: 'x' + n, label: text, known: false };
}
function letterOk(text) { if (!letter) return true; return S.norm(text).charAt(0) === S.norm(letter).charAt(0); }

var G = S.create({
  tag: 'notwin', name: 'إجابة بلا توأم',
  onSetup: function () {
    try { var v = JSON.parse(localStorage.getItem('nt_cfg') || '{}'); ['kw', 'rounds', 'dur', 'own'].forEach(function (k) { if (v[k]) $('nt-' + k).value = v[k]; }); if (v.mode) setMode(v.mode); if (v.sound === false) $('nt-sound').checked = false; } catch (e) {}
    G.setupError('');
  },
  onOpen: function () { toLobby(); },
  onJoin: function (u) {
    if (cfg.mode === 'teams') { var a = 0; team.forEach(function (t) { if (t === 0) a++; }); team.set(u.uniqueId, a <= team.size - a ? 0 : 1); }
    scores.set(u.uniqueId, scores.get(u.uniqueId) || 0);
    if (G.phase === 'lobby') chip(u);
    if (G.phase === 'collect') chip(u);
    G.sfx('join'); meter();
  },
  onLeave: function (uid) { answers.delete(uid); scores.delete(uid); team.delete(uid); var c = $('nt-p-' + uid); if (c) c.remove(); meter(); },
  onMessage: function (p, text) {
    if (G.phase !== 'collect' || left <= 0 || answers.has(p.uniqueId) || (tie && !tie.has(p.uniqueId))) return;
    if (text.length > 30 || S.unsafe(text) || !S.norm(text)) return;
    answers.set(p.uniqueId, text); var c = $('nt-p-' + p.uniqueId); if (c) c.classList.add('done');
    G.sfx('pop'); meter();
    if (answers.size >= (tie ? tie.size : G.players.size)) close();
  },
  onReset: function () { clearInterval(clock); answers.clear(); scores.clear(); team.clear(); groups = []; tie = null; var a = $('nt-arena'); if (a) a.textContent = ''; }
});

function chip(u) {
  if ($('nt-p-' + u.uniqueId)) return;
  var c = el('div', 'nt-p'); c.id = 'nt-p-' + u.uniqueId;
  c.append(S.avatar(u), el('span', null, (cfg.mode === 'teams' ? (team.get(u.uniqueId) ? 'ب · ' : 'أ · ') : '') + u.nickname));
  $('nt-arena').appendChild(c);
}
function meter() {
  $('nt-done').textContent = G.phase === 'lobby' ? G.players.size : answers.size;
  $('nt-total').textContent = tie ? tie.size : G.players.size;
  $('nt-done-label').textContent = G.phase === 'lobby' ? 'مشارك' : 'جاوبوا';
  var s = $('nt-go'); if (s) s.disabled = G.players.size < 2;
}
function view(v) { $('pg-notwin').dataset.view = v; }
function actions(list) {
  var f = $('nt-actions'); f.textContent = '';
  list.forEach(function (a) { var b = el('button', 's3-btn' + (a[2] ? ' line' : ''), a[0]); b.onclick = a[1]; if (a[3]) b.id = a[3]; f.appendChild(b); });
}

function toLobby() {
  G.clear(); clearInterval(clock); G.phase = 'lobby'; view('lobby'); round = 0; tie = null; answers.clear();
  scores.forEach(function (_, k) { scores.set(k, 0); });
  var a = $('nt-arena'); a.textContent = '';
  var j = el('div', 'nt-join', 'اكتب في الشات للانضمام'); j.appendChild(el('b', null, G.keyword)); a.appendChild(j);
  G.players.forEach(chip); $('nt-clock').textContent = '';
  actions([['ابدأ الجولة الأولى', start, false, 'nt-go']]); meter();
}

function buildDeck() {
  if (cfg.mode === 'custom') return S.shuffle(cfg.own.map(function (t) { return { cat: 'custom', q: t, a: null }; }));
  var pool = BANK.slice();
  if (cfg.mode === 'fast') pool = pool.filter(function (x) { return x.level === 1; });
  if (cfg.mode === 'letters') pool = pool.filter(function (x) { return x.cat !== 'words' && !/حرف/.test(x.q); });
  S.shuffle(pool);
  if (cfg.mode !== 'cats') return pool;
  var by = {}; pool.forEach(function (x) { (by[x.cat] = by[x.cat] || []).push(x); });
  var cats = S.shuffle(Object.keys(by)), out = [];
  for (var i = 0; i < 60; i++) { var x = by[cats[i % cats.length]].pop(); if (x) out.push(x); }
  return out;
}
function start() { if (G.phase !== 'lobby' || G.players.size < 2) return; deck = buildDeck(); round = 0; next(); }

function next() {
  G.clear(); clearInterval(clock);
  if (round >= cfg.rounds && !tie) return final();
  if (!deck.length) deck = buildDeck();
  q = deck.pop(); round++; letter = '';
  if (cfg.mode === 'letters') {
    // حرف له 3 إجابات معروفة على الأقل، وإلا يجرّب سؤالاً آخر
    for (var tries = 0; tries < 40 && !letter; tries++) {
      var ok = S.shuffle(LETTERS.slice()).filter(function (l) { return q.a.filter(function (g) { return S.norm(g[0]).charAt(0) === S.norm(l); }).length >= 3; });
      if (ok.length) letter = ok[0]; else q = deck.pop() || (deck = buildDeck()).pop();
    }
  }
  answers.clear(); groups = []; sel = null; G.phase = 'collect'; view('collect');
  $('nt-round').textContent = tie ? 'جولة حسم' : 'الجولة ' + round + ' من ' + cfg.rounds;
  $('nt-cat').textContent = CATS[q.cat][0];
  $('nt-icon').innerHTML = '<svg viewBox="0 0 24 24">' + CATS[q.cat][1] + '</svg>';
  $('nt-qtext').textContent = q.q + (letter ? ' يبدأ بحرف «' + (letter === 'ا' ? 'أ' : letter) + '»' : '');
  var box = $('nt-q'); box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
  $('nt-arena').textContent = ''; G.players.forEach(function (u) { if (!tie || tie.has(u.uniqueId)) chip(u); });
  left = cfg.mode === 'fast' ? Math.min(cfg.dur, 15) : cfg.dur; $('nt-clock').textContent = left;
  actions([['أغلق الإجابات', close, true]]); meter();
  clock = setInterval(function () { $('nt-clock').textContent = --left; if (left <= 5 && left > 0) G.sfx('tick'); if (left <= 0) close(); }, 1000);
}

function close() {
  if (G.phase !== 'collect') return;
  clearInterval(clock); left = 0; G.phase = 'review'; view('review'); $('nt-clock').textContent = '';
  var by = new Map();
  answers.forEach(function (text, uid) {
    var m = lookup(text), g = by.get(m.key);
    if (!g) by.set(m.key, g = { label: m.label, uids: [], ok: !letterOk(text) ? false : (m.known || cfg.mode === 'custom' ? true : null) });
    g.uids.push(uid);
  });
  groups = [...by.values()].sort(function (a, b) { return (a.ok === null ? 0 : 1) - (b.ok === null ? 0 : 1); });
  review();
}
function who(uids) {
  var r = el('div', 's3-row');
  uids.forEach(function (id) { var u = G.players.get(id); if (!u) return; var a = S.avatar(u); a.title = u.nickname; r.appendChild(a); });
  return r;
}
/* مراجعة الستريمر: اعتماد غير الموجود بالبنك، رفض الخطأ، ودمج إجابتين بنفس المعنى */
function review() {
  var a = $('nt-arena'); a.textContent = '';
  if (!groups.length) a.appendChild(el('div', 'nt-join', 'ما وصلت ولا إجابة'));
  groups.forEach(function (g) {
    var box = el('div', 'nt-group' + (g.ok === null ? ' pend' : g.ok ? '' : ' no') + (sel === g ? ' sel' : ''));
    var row = el('div', 's3-row');
    var mk = function (t, on, fn) { var b = el('button', 'nt-mini' + (on ? ' on' : ''), t); b.onclick = fn; row.appendChild(b); };
    mk('صحيحة', g.ok === true, function () { g.ok = true; review(); });
    mk('خطأ', g.ok === false, function () { g.ok = false; review(); });
    mk(sel === g ? 'إلغاء' : sel ? 'ادمج هنا' : 'دمج', false, function () {
      if (sel === g) sel = null;
      else if (sel) { g.uids = g.uids.concat(sel.uids); g.ok = g.ok === null ? sel.ok : g.ok; groups.splice(groups.indexOf(sel), 1); sel = null; }
      else sel = g;
      review();
    });
    box.append(el('b', null, g.label), who(g.uids), row); a.appendChild(box);
  });
  var pend = groups.filter(function (g) { return g.ok === null; }).length;
  actions([[pend ? 'اكشف (غير المراجعة = خطأ: ' + pend + ')' : 'اكشف النتائج', reveal]].concat(pend ? [['اعتمد الباقي صحيح', function () { groups.forEach(function (g) { if (g.ok === null) g.ok = true; }); review(); }, true]] : []));
}

function reveal() {
  if (G.phase !== 'review') return;
  G.phase = 'reveal'; view('reveal'); sel = null; actions([]);
  var a = $('nt-arena'); a.textContent = '';
  // المرحلة 1: كل إجابة كبسولة، ثم المتطابقة تنجذب لبعضها
  var sets = groups.map(function (g) {
    return { g: g, caps: g.uids.map(function (id) { var u = G.players.get(id), c = el('div', 'nt-cap'); c.append(S.avatar(u), el('span', null, g.label)); return c; }) };
  });
  S.shuffle(sets.reduce(function (acc, s) { return acc.concat(s.caps); }, [])).forEach(function (c, i) { c.style.animationDelay = i * 40 + 'ms'; c.style.animationFillMode = 'backwards'; a.appendChild(c); });
  var dups = sets.filter(function (s) { return s.caps.length > 1; });
  G.later(function () {
    var base = a.getBoundingClientRect(), ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'nt-links'); a.appendChild(svg);
    dups.forEach(function (s) {
      var pts = s.caps.map(function (c) { var r = c.getBoundingClientRect(); return { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2, c: c }; });
      var cx = pts.reduce(function (t, p) { return t + p.x; }, 0) / pts.length, cy = pts.reduce(function (t, p) { return t + p.y; }, 0) / pts.length;
      pts.forEach(function (p) {
        var path = document.createElementNS(ns, 'path'); path.setAttribute('d', 'M' + p.x + ' ' + p.y + ' Q' + cx + ' ' + (cy - 40) + ' ' + cx + ' ' + cy); svg.appendChild(path);
        if (!S.reduced()) p.c.animate([{ transform: 'none' }, { transform: 'translate(' + (cx - p.x) * .75 + 'px,' + (cy - p.y) * .75 + 'px)' }], { duration: 900, delay: 500, fill: 'forwards', easing: 'ease-in' });
      });
    });
    if (dups.length) G.sfx('clash');
  }, sets.length ? 900 : 0);
  G.later(function () {
    a.textContent = '';
    var order = sets.slice().sort(function (x, y) { return y.caps.length - x.caps.length; });
    order.forEach(function (s, i) {
      G.later(function () {
        var g = s.g, n = g.uids.length, uni = n === 1 && g.ok === true;
        var box = el('div', 'nt-group ' + (g.ok !== true ? 'no' : uni ? 'uni' : 'dup'));
        var u = G.players.get(g.uids[0]);
        box.append(el('b', null, g.label + (n > 1 ? ' × ' + n : '')), who(g.uids), el('em', null, g.ok !== true ? 'غير صحيحة — 0' : uni ? u.nickname + ' +1' : 'إجابة مكررة — 0'));
        a.appendChild(box);
        if (uni) { scores.set(u.uniqueId, scores.get(u.uniqueId) + 1); G.sfx('pop'); spark(box); ranking(); }
      }, i * 500);
    });
    G.later(done, order.length * 500 + 700);
  }, dups.length ? 3200 : 1400);
}
function spark(from) {
  if (S.reduced()) return;
  var r = from.getBoundingClientRect(), t = $('nt-rank').getBoundingClientRect();
  for (var i = 0; i < 8; i++) {
    var d = el('i', 'nt-spark'); d.style.left = r.left + r.width / 2 + 'px'; d.style.top = r.top + 'px'; document.body.appendChild(d);
    d.animate([{ transform: 'none' }, { transform: 'translate(' + (t.left + t.width / 2 - r.left - r.width / 2 + i * 6) + 'px,' + (t.top - r.top) + 'px)', opacity: .2 }], { duration: 800, delay: i * 50 }).onfinish = d.remove.bind(d);
  }
}
function standings() {
  if (cfg.mode === 'teams') return [0, 1].map(function (t) {
    var n = 0; scores.forEach(function (v, id) { if (team.get(id) === t) n += v; });
    return { u: { nickname: t ? 'الفريق ب' : 'الفريق أ' }, n: n, members: [...G.players.values()].filter(function (u) { return team.get(u.uniqueId) === t; }) };
  }).sort(function (a, b) { return b.n - a.n; });
  return [...G.players.values()].map(function (u) { return { u: u, n: scores.get(u.uniqueId) || 0, members: [u] }; }).sort(function (a, b) { return b.n - a.n; });
}
function ranking() {
  var ol = $('nt-rank'), before = {};
  [...ol.children].forEach(function (li) { before[li.dataset.k] = li.getBoundingClientRect().top; });
  ol.textContent = '';
  standings().slice(0, 8).forEach(function (e, i) {
    var li = el('li'), k = e.u.uniqueId || e.u.nickname; li.dataset.k = k;
    li.append(el('i', null, i + 1), S.avatar(e.u), el('span', null, e.u.nickname), el('b', null, e.n)); ol.appendChild(li);
    if (before[k] && !S.reduced()) li.animate([{ transform: 'translateY(' + (before[k] - li.getBoundingClientRect().top) + 'px)' }, { transform: 'none' }], 450);
  });
}
function done() {
  G.phase = 'scored'; view('scored'); ranking();
  if (tie) { var top = standings().filter(function (e) { return tie.has(e.u.uniqueId); }); if (top.length === 1 || top[0].n > top[1].n) return void actions([['أعلن الفائز', final]]); tie = new Set(top.filter(function (e) { return e.n === top[0].n; }).map(function (e) { return e.u.uniqueId; })); actions([['جولة حسم ثانية', next], ['أعلن فائزين مشتركين', final, true]]); return; }
  actions([[round >= cfg.rounds ? 'النتيجة النهائية' : 'الجولة التالية', next]]);
}
function final() {
  var st = standings(), best = st.length ? st[0].n : 0, champs = st.filter(function (e) { return e.n === best && best > 0; });
  G.phase = 'final'; view('final'); $('nt-round').textContent = ''; $('nt-clock').textContent = '';
  var a = $('nt-arena'); a.textContent = '';
  var box = el('div', 'nt-champ'), row = el('div', 's3-row');
  champs.forEach(function (e) { if (cfg.mode === 'teams') row.appendChild(who(e.members.map(function (u) { return u.uniqueId; }))); else row.appendChild(S.avatar(e.u)); });
  box.append(row, el('h2', null, champs.length ? (champs.length > 1 ? 'فائزون مشتركون: ' : 'الفائز: ') + champs.map(function (e) { return e.u.nickname; }).join('، ') : 'ما فيه فائز هالمرة'));
  a.appendChild(box); ranking();
  var list = [['لعبة جديدة', function () { G.matchId++; toLobby(); }]];
  var canTie = !tie && champs.length > 1 && cfg.mode !== 'teams';
  if (canTie) list.push(['جولة حسم', function () { tie = new Set(champs.map(function (e) { return e.u.uniqueId; })); next(); }, true]);
  actions(list);
  var winners = champs.reduce(function (x, e) { return x.concat(e.members); }, []);
  // مع احتمال جولة الحسم: الفوز يُسجّل عند مغادرة شاشة التعادل لا قبلها
  if (canTie) { var mid = G.matchId; list[0][1] = function () { G.win(winners); G.matchId = mid + 1; toLobby(); }; actions(list); }
  else if (champs.length) G.win(winners);
  if (champs.length) G.sfx('win');
}

function setMode(m) {
  cfg.mode = m; $('pg-setup-notwin').dataset.mode = m;
  document.querySelectorAll('#nt-modes button').forEach(function (b) { b.setAttribute('aria-checked', b.dataset.m === m); });
}
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#nt-modes button'); if (b) setMode(b.dataset.m); });

function launch() {
  cfg.rounds = Math.min(30, Math.max(1, parseInt($('nt-rounds').value, 10) || 7));
  cfg.dur = Math.min(90, Math.max(10, parseInt($('nt-dur').value, 10) || 30));
  cfg.own = $('nt-own').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
  if (cfg.mode === 'custom' && !cfg.own.length) return G.setupError('⚠️ اكتب سؤالاً واحداً على الأقل');
  G.sound = $('nt-sound').checked;
  try { localStorage.setItem('nt_cfg', JSON.stringify({ kw: $('nt-kw').value, rounds: cfg.rounds, dur: cfg.dur, own: $('nt-own').value, mode: cfg.mode, sound: G.sound })); } catch (e) {}
  load(); G.open($('nt-kw').value);
}
window.NoTwin = { G: G, launch: launch, start: start, close: close, reveal: reveal, lookup: lookup, home: function () { G.end(); S.home(); },
  state: function () { return { phase: G.phase, round: round, q: q, groups: groups, scores: scores, left: left }; } };
window.goSetupNoTwin = G.goSetup;
})();
