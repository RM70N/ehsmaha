/* ورّط الستريمر: الشات يكتب، الستريمر يختار الفائز (لا عشوائي ولا ذكاء اصطناعي)، ثم يتمثل المشهد. */
(function () {
'use strict';
var S = window.S3, $ = S.$, el = S.el, Sc = window.SpotScene;
var CATS = { work: ['الدوام', 'office'], food: ['المطاعم', 'food'], travel: ['السفر', 'airport'], school: ['المدرسة', 'school'], shopping: ['التسوق', 'shop'],
  tech: ['التقنية', 'tech'], gathering: ['الجمعات', 'majlis'], fantasy: ['المواقف الخيالية', 'city'], excuses: ['الأعذار', 'street'], mixup: ['سوء التفاهم', 'city'] };
var TYPES = { excuse: ['عطنا عذر', 'وش عذرك؟!'], reply: ['وش تقول؟', 'ها؟ وش تقول؟'], fix: ['اخترع الحل', 'وش الحل الحين؟'], next: ['وش صار بعدها؟', 'وبعدين؟!'],
  title: ['عنوان الموقف', 'وش تسمي اللي صار؟'], dub: ['رد الدبلجة', '...'], one: ['جملة واحدة', 'بجملة وحدة، قل'], explain: ['تفسير غريب', 'فسّر لي هذا!'] };
var bank = null, cfg = {}, deck = [], round = 0, cur = null, answers = [], wins = new Map(), clock = null, left = 0, big = null, lastType = '';

function load() {
  if (bank) return bank;
  var cat = 'work'; bank = [];
  $('ps-bank').textContent.split('\n').forEach(function (line) {
    line = line.trim(); if (!line) return;
    if (line[0] === '#') { var k = line.slice(1).trim(); if (CATS[k]) cat = k; return; }
    var a = line.split('|'); if (TYPES[a[0]]) bank.push({ cat: cat, type: a[0], text: a[1], env: a[2] || CATS[cat][1] });
  });
  return bank;
}
function chips(id, map) {
  var f = $(id); if (f.querySelector('label')) return;
  Object.keys(map).forEach(function (k) { var l = el('label'), i = el('input'); i.type = 'checkbox'; i.value = k; i.checked = true; l.append(i, map[k][0]); f.appendChild(l); });
}
var picked = function (id) { return [...document.querySelectorAll('#' + id + ' input:checked')].map(function (i) { return i.value; }); };

var G = S.create({
  tag: 'spot', name: 'ورّط الستريمر',
  onSetup: function () {
    chips('ps-cats', CATS); chips('ps-types', TYPES);
    try { var v = JSON.parse(localStorage.getItem('ps_cfg') || '{}'); ['kw', 'rounds', 'dur', 'scene'].forEach(function (k) { if (v[k]) $('ps-' + k).value = v[k]; }); } catch (e) {}
    G.setupError('');
  },
  onOpen: function () { toLobby(); },
  onJoin: function (u) { if (G.phase === 'lobby') ticket(u); G.sfx('join'); meter(); },
  onLeave: function (uid) { answers = answers.filter(function (a) { return a.u.uniqueId !== uid; }); wins.delete(uid); var t = $('ps-t-' + uid); if (t) t.remove(); if (G.phase === 'review') room(); meter(); },
  onMessage: function (u, text) {
    if (G.phase !== 'collect' || left <= 0 || answers.some(function (a) { return a.u.uniqueId === u.uniqueId; })) return;
    if (text.length > 80 || !S.norm(text) || S.unsafe(text)) return;
    answers.push({ u: u, text: text, star: false, open: !cfg.blur });
    var t = el('div', 'ps-ticket done'); t.append(S.avatar(u), el('span', null, u.nickname)); $('ps-room').appendChild(t);
    G.sfx('pop'); meter();
  },
  onReset: function () { clearInterval(clock); answers = []; wins.clear(); big = null; var r = $('ps-room'); if (r) r.textContent = ''; hush(); }
});

function ticket(u) { if ($('ps-t-' + u.uniqueId)) return; var t = el('div', 'ps-ticket'); t.id = 'ps-t-' + u.uniqueId; t.append(S.avatar(u), el('span', null, u.nickname)); $('ps-room').appendChild(t); }
function meter() {
  $('ps-count').textContent = G.phase === 'collect' || G.phase === 'review' ? answers.length : G.players.size;
  $('ps-count-label').textContent = G.phase === 'collect' || G.phase === 'review' ? 'إجابة' : 'مشارك';
  var go = $('ps-go'); if (go) go.disabled = G.players.size < 1;
}
function view(v) { $('pg-spot').dataset.view = v; }
function actions(list) {
  var f = $('ps-actions'); f.textContent = '';
  list.forEach(function (a) { var b = el('button', 's3-btn' + (a[2] ? ' line' : ''), a[0]); b.onclick = a[1]; if (a[3]) b.id = a[3]; f.appendChild(b); });
}
function hush() { var b = $('ps-bubble'); if (b) { b.hidden = true; $('ps-credit').hidden = true; } }
function bubble(at, text) { var b = $('ps-bubble'); b.hidden = true; void b.offsetWidth; b.dataset.at = at; b.textContent = text; b.hidden = false; }

function toLobby() {
  G.clear(); clearInterval(clock); G.phase = 'lobby'; view('lobby'); round = 0; answers = []; wins.clear(); hush();
  $('ps-stage').classList.remove('open'); $('ps-view').textContent = ''; $('ps-clock').textContent = ''; $('ps-round').textContent = '';
  var r = $('ps-room'); r.textContent = '';
  var j = el('div', 'ps-join', 'احجز مقعدك، اكتب في الشات'); j.appendChild(el('b', null, G.keyword)); r.appendChild(j);
  G.players.forEach(ticket);
  actions([['ابدأ العرض', function () { if (G.phase === 'lobby' && G.players.size) next(); }, false, 'ps-go']]); meter();
}
function draw() {
  if (!deck.length) deck = S.shuffle(load().filter(function (x) { return cfg.cats.indexOf(x.cat) >= 0 && cfg.types.indexOf(x.type) >= 0; }));
  // ينوّع: لا يكرر نفس نوع الجولة مرتين متتاليتين إن أمكن
  for (var i = deck.length - 1; i >= 0; i--) if (deck[i].type !== lastType) return deck.splice(i, 1)[0];
  return deck.pop();
}
function next() {
  G.clear(); clearInterval(clock); hush();
  if (round >= cfg.rounds) return final();
  cur = draw(); if (!cur) return;
  lastType = cur.type; round++; answers = []; big = null;
  G.phase = 'collect'; view('collect');
  $('ps-round').textContent = 'الجولة ' + round + ' من ' + cfg.rounds;
  $('ps-type').textContent = TYPES[cur.type][0] + ' · ' + CATS[cur.cat][0]; $('ps-text').textContent = cur.text;
  var k = $('ps-card'); k.style.animation = 'none'; void k.offsetWidth; k.style.animation = '';
  $('ps-room').textContent = ''; $('ps-stage').classList.remove('open');
  left = cfg.dur; $('ps-clock').textContent = left; G.sfx('flip'); meter();
  actions([['أغلق الإجابات', close], ['موقف ثاني', function () { round--; next(); }, true]]);
  clock = setInterval(function () { $('ps-clock').textContent = --left; if (left <= 5 && left > 0) G.sfx('tick'); if (left <= 0) close(); }, 1000);
}
function close() {
  if (G.phase !== 'collect') return;
  clearInterval(clock); left = 0; $('ps-clock').textContent = ''; G.phase = 'review'; view('review'); room(); meter();
}
/* غرفة المراجعة: قراءة، ترتيب، قائمة مختصرة، تكبير، حذف، اعتماد */
function room() {
  var r = $('ps-room'); r.textContent = '';
  var list = big ? [big] : answers;
  if (!answers.length) r.appendChild(el('div', 'ps-join', 'ما وصلت ولا إجابة'));
  list.forEach(function (a) {
    var box = el('article', 'ps-script' + (a.star ? ' star' : '') + (a.open ? '' : ' blur') + (big ? ' big' : '')), head = el('div', 's3-row');
    head.append(S.avatar(a.u), el('b', null, a.u.nickname));
    var text = el('p', null, a.text); text.tabIndex = 0; text.onclick = function () { a.open = !a.open; room(); }; text.onkeydown = function (e) { if (e.key === 'Enter') text.onclick(); };
    var row = el('div', 's3-row');
    var mk = function (t, on, fn, label) { var b = el('button', 'ps-mini' + (on ? ' on' : ''), t); b.onclick = fn; if (label) b.setAttribute('aria-label', label); row.appendChild(b); };
    mk('اعتمد الفائز', true, function () { play(a); });
    mk('القائمة المختصرة', a.star, function () { a.star = !a.star; room(); });
    mk(big ? 'تصغير' : 'تكبير', false, function () { big = big ? null : a; a.open = true; room(); });
    mk('▲', false, function () { var i = answers.indexOf(a); if (i > 0) { answers[i] = answers[i - 1]; answers[i - 1] = a; room(); } }, 'قدّم');
    mk('▼', false, function () { var i = answers.indexOf(a); if (i < answers.length - 1) { answers[i] = answers[i + 1]; answers[i + 1] = a; room(); } }, 'أخّر');
    mk('حذف', false, function () { answers.splice(answers.indexOf(a), 1); if (big === a) big = null; room(); meter(); });
    box.append(head, text, row); r.appendChild(box);
  });
  var acts = [['تخطّي الجولة', next, true]];
  if (answers.some(function (a) { return a.star; })) acts.unshift(['اعرض المختصرة فقط', function () { answers = answers.filter(function (a) { return a.star; }); big = null; room(); meter(); }]);
  actions(acts);
}

/* المشهد: دخول ← سؤال الطرف الثاني ← جواب الفائز ← ردة الفعل ← الكاتب */
function play(a) {
  if (G.phase !== 'review') return;
  G.clear(); G.phase = 'scene'; view('scene'); $('ps-room').textContent = ''; hush();
  wins.set(a.u.uniqueId, (wins.get(a.u.uniqueId) || 0) + 1);
  var second = { office: 'boss', school: 'boss', majlis: 'boss', food: 'lady', shop: 'lady', airport: 'lady', phone: 'kid', tech: 'kid' }[cur.env] || ['boss', 'lady', 'kid'][S.rnd(3)];
  Sc.mount($('ps-view'), cur.env, cur.text, second);
  var k = cfg.scene, t = 0, at = function (ms, fn) { t += ms * k; G.later(fn, t); };
  var react = [['happy', 'laugh'], ['shock', 'shock'], ['angry', null], ['smug', 'sit']][S.rnd(4)];
  at(200, function () { $('ps-stage').classList.add('open'); Sc.camera(1, 400, 250); G.sfx('suspense'); });
  at(900, function () { Sc.set('ps-hero', 'calm', 'walk'); Sc.move('ps-hero', 590); bubble('top', cur.text); });
  at(1500, function () { Sc.set('ps-hero', 'calm'); });
  at(1700, function () { hush(); Sc.camera(1.6, 230, 260); Sc.set('ps-other', 'shock', 'shock'); G.sfx('boing'); });
  at(900, function () { Sc.set('ps-other', cur.type === 'dub' ? 'smug' : 'angry', 'talk'); if (cur.type !== 'dub') bubble('other', TYPES[cur.type][1]); G.sfx('talk'); });
  at(2000, function () { hush(); Sc.set('ps-other', 'calm'); Sc.camera(1.55, 570, 260); Sc.set('ps-hero', 'smug'); });
  at(1100, function () {
    // عنوان الموقف يظهر كلافتة، ودبلجة الطرف الثاني تطلع على لسانه، والباقي حوار للبطل
    if (cur.type === 'title') { Sc.camera(1, 400, 250); bubble('top', '«' + a.text + '»'); G.sfx('win'); }
    else if (cur.type === 'dub') { Sc.camera(1.6, 230, 260); Sc.set('ps-other', 'happy', 'talk'); bubble('other', a.text); G.sfx('talk'); }
    else { Sc.set('ps-hero', 'happy', 'talk'); bubble('hero', a.text); G.sfx('talk'); }
  });
  at(3600, function () { Sc.set('ps-hero', 'happy'); Sc.set('ps-other', react[0], react[1]); Sc.camera(1, 400, 250); G.sfx(react[1] === 'shock' ? 'boing' : 'pop'); });
  at(1800, function () { credit(a); });
  at(900, function () { done(); });
  actions([['تخطّي المشهد', function () {
    G.clear(); $('ps-stage').classList.add('open'); Sc.move('ps-hero', 590); Sc.set('ps-hero', 'happy'); Sc.camera(1, 400, 250);
    bubble(cur.type === 'title' ? 'top' : cur.type === 'dub' ? 'other' : 'hero', a.text); credit(a); done();
  }, true]]);
}
function credit(a) { var c = $('ps-credit'); c.textContent = ''; c.append(S.avatar(a.u), el('span', null, 'كتابة: ' + a.u.nickname)); c.hidden = false; G.sfx('win'); }
function done() { if (G.phase !== 'scene') return; G.phase = 'scored'; actions([[round >= cfg.rounds ? 'ختام العرض' : 'الجولة التالية', next]]); }
function final() {
  G.phase = 'final'; view('final'); hush(); $('ps-round').textContent = ''; $('ps-clock').textContent = '';
  var best = Math.max(0, ...wins.values()), champs = [...G.players.values()].filter(function (u) { return best && wins.get(u.uniqueId) === best; });
  var r = $('ps-room'); r.textContent = '';
  var box = el('div', 'ps-champ'), row = el('div', 's3-row');
  champs.forEach(function (u) { row.appendChild(S.avatar(u)); });
  box.append(row, el('h2', null, champs.length ? 'نجم العرض: ' + champs.map(function (u) { return u.nickname; }).join('، ') : 'انتهى العرض'), el('p', null, best ? 'إجابات فازت: ' + best : ''));
  r.appendChild(box);
  if (champs.length) { G.win(champs); G.sfx('win'); }
  actions([['عرض جديد', function () { G.matchId++; toLobby(); }]]);
}
function launch() {
  cfg = { cats: picked('ps-cats'), types: picked('ps-types'), rounds: Math.min(20, Math.max(1, parseInt($('ps-rounds').value, 10) || 5)),
    dur: Math.min(180, Math.max(15, parseInt($('ps-dur').value, 10) || 60)), scene: +$('ps-scene').value || 1, blur: $('ps-blur').checked };
  if (!load().some(function (x) { return cfg.cats.indexOf(x.cat) >= 0 && cfg.types.indexOf(x.type) >= 0; })) return G.setupError('⚠️ اختر نوع موقف ونوع جولة على الأقل');
  deck = []; G.sound = $('ps-sound').checked;
  try { localStorage.setItem('ps_cfg', JSON.stringify({ kw: $('ps-kw').value, rounds: cfg.rounds, dur: cfg.dur, scene: $('ps-scene').value })); } catch (e) {}
  G.open($('ps-kw').value);
}
window.Spot = { G: G, launch: launch, close: close, play: play, home: function () { G.end(); S.home(); },
  state: function () { return { phase: G.phase, round: round, cur: cur, answers: answers, wins: wins }; } };
window.goSetupSpot = G.goSetup;
})();
