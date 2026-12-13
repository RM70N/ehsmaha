/* البطاقة الأخيرة — بطاقة واحدة لكل لاعب. ترتيب deck هو نتيجة الخلط الحقيقية، والحركة (FLIP) تعكسه. */
(function () {
'use strict';
var S = window.S3, $ = S.$, el = S.el;
var cfg = { max: 60, dur: 20, speed: 1 };
var deck = [];               // [{u, gone, node}] — الموضع = رقم البطاقة - 1
var picks = new Map(), picker = null, last = null, clock = null, left = 0, stepSkip = null, finals = false, music = null;

var G = S.create({
  tag: 'lastcard', name: 'البطاقة الأخيرة',
  onSetup: function () {
    try { var v = JSON.parse(localStorage.getItem('lc_cfg') || '{}'); ['kw', 'max', 'dur', 'speed'].forEach(function (k) { if (v[k]) $('lc-' + k).value = v[k]; }); if (v.sound === false) $('lc-sound').checked = false; } catch (e) {}
    G.setupError('');
  },
  onOpen: function () { $('lc-kw-show').textContent = G.keyword; toLobby(); },
  onJoin: function (u) {
    if (G.players.size > cfg.max) { G.players.delete(u.uniqueId); return; }
    var c = { u: u, gone: false };
    c.node = card(c);
    if (G.phase === 'lobby') { deck.push(c); $('lc-board').appendChild(c.node); }
    else {                                      // متأخر أثناء الجولة: بطاقة مقلوبة برقم جديد في الآخر
      c.node.classList.add('down'); deck.push(c); number(c, deck.length); $('lc-board').appendChild(c.node);
    }
    G.sfx('join'); count();
  },
  onLeave: function (uid) {
    var i = deck.findIndex(function (c) { return c.u.uniqueId === uid; });
    if (i < 0) return;
    if (G.phase === 'lobby') { deck[i].node.remove(); deck.splice(i, 1); }
    else { deck[i].gone = true; deck[i].node.classList.add('gone'); }
    count();
    if (G.phase === 'turn') { if (alive().length < 2) finish(); else if (picker && picker.uniqueId === uid) nextTurn(); }
  },
  onMessage: function (p, text) {
    if (G.phase !== 'turn' || !picker || p.uniqueId !== picker.uniqueId) return;
    var n = S.norm(text).match(/^\d{1,3}$/);
    if (!n) return;
    var c = deck[+n[0] - 1];
    if (c && !c.gone) reveal(c);
  },
  onReset: function () { stopClock(); stopMusic(); deck = []; picks.clear(); picker = last = null; var b = $('lc-board'); if (b) b.textContent = ''; }
});

function card(c) {
  var n = el('div', 'lc-card'), inner = el('div', 'lc-inner');
  var f = el('div', 'lc-face lc-front'), b = el('div', 'lc-face lc-back-face');
  f.append(el('small'), S.avatar(c.u), el('b', null, c.u.nickname));
  b.append(el('b'), el('span', null, 'احسمها'));
  inner.append(f, b); n.appendChild(inner);
  return n;
}
function number(c, n) { c.node.querySelector('.lc-front small').textContent = n; c.node.querySelector('.lc-back-face b').textContent = n; }
function alive() { return deck.filter(function (c) { return !c.gone; }); }
function count() {
  var n = alive().length;
  $('lc-count').textContent = n;
  $('lc-count-label').textContent = G.phase === 'lobby' ? 'مشارك' : 'بطاقة باقية';
  $('lc-start').disabled = G.phase === 'lobby' && n < 2;
}
function view(v) { $('pg-lastcard').dataset.view = v; }
function stage(on) { var s = $('lc-stage'); s.textContent = ''; s.classList.toggle('on', !!on); return s; }
function ms(x) { return S.reduced() ? Math.min(x, 500) : x * cfg.speed; }
/* خطوة قابلة للتخطي */
function step(ms_, fn) { var done = false; stepSkip = function () { if (done) return; done = true; stepSkip = null; fn(); }; G.later(function () { if (stepSkip) stepSkip(); }, ms_); }
function stopClock() { clearInterval(clock); clock = null; }
function stopMusic() { clearInterval(music); music = null; finals = false; var p = $('pg-lastcard'); if (p) p.classList.remove('finals'); }

function toLobby() {
  G.clear(); stopClock(); stopMusic(); G.phase = 'lobby'; picks.clear(); picker = last = null; stepSkip = null;
  deck = [...G.players.values()].map(function (u) { var c = { u: u, gone: false }; c.node = card(c); return c; });
  var b = $('lc-board'); b.textContent = ''; b.className = 'lc-board'; deck.forEach(function (c) { b.appendChild(c.node); });
  $('lc-turn').textContent = ''; $('lc-finalists').textContent = ''; stage(false); view('lobby'); count();
}

function start() {
  if (G.phase === 'win') { G.matchId++; return toLobby(); }
  if (G.phase !== 'lobby' || deck.length < 2) return;
  G.phase = 'shuffle'; view('play'); count();
  var b = $('lc-board'), r = b.getBoundingClientRect();
  deck.forEach(function (c) { c.node.classList.add('down'); });
  G.sfx('flip');
  var center = function (c, i) {
    var x = c.node.getBoundingClientRect();
    return 'translate(' + (r.left + r.width / 2 - x.left - x.width / 2) + 'px,' + (Math.min(r.height / 2, innerHeight / 3) - (x.top - r.top) - x.height / 2) + 'px) rotate(' + ((i % 7) - 3) * 3 + 'deg)';
  };
  var to = deck.map(center);
  var T = ms(700);
  deck.forEach(function (c, i) { c.node.animate([{ transform: 'none' }, { transform: to[i] }], { duration: T, delay: ms(300), fill: 'forwards', easing: 'ease-in-out' }); });
  G.later(function () {
    // ثلاث طبقات تتبادل أماكنها فوق الكومة
    deck.forEach(function (c, i) {
      var dx = (i % 3 - 1) * 110;
      c.node.animate([{ transform: to[i] }, { transform: to[i] + ' translateX(' + dx + 'px)' }, { transform: to[i] + ' translateX(' + -dx + 'px)' }, { transform: to[i] }], { duration: ms(900), fill: 'forwards' });
    });
    for (var k = 0; k < 10; k++) G.later(function () { G.sfx('deal'); }, ms(90) * k);
  }, ms(1050));
  G.later(function () {
    S.shuffle(deck);                               // الخلط الحقيقي
    deck.forEach(function (c, i) { c.node.getAnimations().forEach(function (a) { a.cancel(); }); number(c, i + 1); b.appendChild(c.node); });
    deck.forEach(function (c, i) {
      var from = center(c, i);
      c.node.animate([{ transform: from }, { transform: 'none' }], { duration: ms(600), delay: Math.min(i * ms(30), ms(900)), fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    G.later(nextTurn, ms(1600));
  }, ms(2050));
}

/* عدالة: الأقل اختياراً أولاً، ولا يتكرر نفس اللاعب إذا فيه غيره */
function choosePicker() {
  var pool = alive().map(function (c) { return c.u; });
  if (pool.length > 1 && last) pool = pool.filter(function (u) { return u.uniqueId !== last; });
  var min = Math.min.apply(null, pool.map(function (u) { return picks.get(u.uniqueId) || 0; }));
  pool = pool.filter(function (u) { return (picks.get(u.uniqueId) || 0) === min; });
  return pool[S.rnd(pool.length)];
}
function nextTurn() {
  stopClock(); stepSkip = null; stage(false);
  if (alive().length < 2) return finish();
  G.phase = 'turn'; picker = choosePicker(); last = picker.uniqueId; picks.set(last, (picks.get(last) || 0) + 1);
  if (alive().length <= 3) enterFinals();
  var b = $('lc-board'); b.classList.remove('dim'); b.classList.add('picking');
  var t = $('lc-turn'), box = el('div'), num = el('span', 'lc-clock');
  box.append(el('strong', null, picker.nickname), el('span', null, 'اكتب رقم البطاقة التي تريد اختيارها'));
  t.textContent = ''; t.append(S.avatar(picker), box, num);
  left = cfg.dur; num.textContent = left; count();
  clock = setInterval(function () {
    num.textContent = --left;
    if (left <= 5 && left > 0) G.sfx('tick');
    if (left <= 0) { stopClock(); box.lastChild.textContent = 'انتهى الوقت، ينتقل الدور بدون إقصاء'; G.phase = 'wait'; G.later(nextTurn, 1400); }
  }, 1000);
}
function enterFinals() {
  var ul = $('lc-finalists'); ul.textContent = '';
  alive().forEach(function (c) { var li = el('li'); li.append(S.avatar(c.u), el('span', null, c.u.nickname)); ul.appendChild(li); });
  if (finals) return;
  finals = true; $('pg-lastcard').classList.add('finals');
  var i = 0, notes = [110, 110, 131, 147];
  music = setInterval(function () { G.tone(notes[i % 4] * (i % 8 > 3 ? 1.5 : 1), .22, { type: 'sawtooth', vol: .035 }); i++; }, 330);
}

function reveal(c) {
  stopClock(); G.phase = 'reveal'; c.gone = true;
  var board = $('lc-board'); board.classList.remove('picking'); board.classList.add('dim');
  var s = stage(true), big = card(c);
  number(c, deck.indexOf(c) + 1); big = c.node.cloneNode(true); big.classList.add('down'); big.classList.remove('gone');
  big.querySelectorAll('img').forEach(function (i) { i.referrerPolicy = 'no-referrer'; });
  s.style.setProperty('--sp', cfg.speed);
  s.appendChild(big); c.node.classList.add('gone'); count();
  step(ms(650), function () {
    big.classList.add('spin'); G.sfx('suspense');
    step(ms(1350), function () {
      big.classList.remove('down', 'spin'); G.sfx('flip');
      step(ms(800), function () {
        s.appendChild(el('h2', null, c.u.nickname + ' خرج من الجولة'));
        step(ms(1500), function () {
          big.classList.add('shred'); G.sfx('out'); burst(s);
          step(ms(900), nextTurn);
        });
      });
    });
  });
}
function burst(s) {
  if (S.reduced()) return;
  for (var i = 0; i < 26; i++) {
    var p = el('i', 'lc-bit'), a = i / 26 * 6.283, d = 120 + S.rnd(200);
    p.style.setProperty('--x', Math.cos(a) * d + 'px'); p.style.setProperty('--y', Math.sin(a) * d + 'px'); p.style.setProperty('--r', S.rnd(360) + 'deg');
    s.appendChild(p);
  }
}
function finish() {
  stopClock(); stopMusic(); stepSkip = null;
  var w = alive()[0];
  if (!w) return toLobby();
  G.phase = 'win'; view('win'); $('lc-turn').textContent = ''; $('lc-finalists').textContent = '';
  var s = stage(true), big = w.node.cloneNode(true);
  w.node.classList.add('gone'); big.classList.add('down'); s.appendChild(big);
  G.later(function () {
    big.classList.remove('down'); G.sfx('win');
    s.appendChild(el('h2', null, 'الفائز: ' + w.u.nickname));
    var again = el('button', 's3-btn', 'جولة جديدة'); again.onclick = start; s.appendChild(again);
    burst(s); G.later(function () { burst(s); }, 700);
    G.win([w.u]);
  }, ms(900));
}

function launch() {
  cfg.max = Math.min(200, Math.max(2, parseInt($('lc-max').value, 10) || 60));
  cfg.dur = Math.min(60, Math.max(8, parseInt($('lc-dur').value, 10) || 20));
  cfg.speed = parseFloat($('lc-speed').value) || 1;
  G.sound = $('lc-sound').checked;
  try { localStorage.setItem('lc_cfg', JSON.stringify({ kw: $('lc-kw').value, max: cfg.max, dur: cfg.dur, speed: $('lc-speed').value, sound: G.sound })); } catch (e) {}
  return G.open($('lc-kw').value);
}
G.canLate = function () { return $('lc-late').checked && (G.phase === 'turn' || G.phase === 'wait' || G.phase === 'reveal'); };
window.LastCard = {
  G: G, launch: launch, start: start,
  quick: function () { if (!$('lc-kw').value.trim()) $('lc-kw').value = 'انضم'; launch(); },
  skip: function () { if (stepSkip) stepSkip(); else if (G.phase === 'turn') nextTurn(); },
  home: function () { G.end(); S.home(); },
  state: function () { return { phase: G.phase, deck: deck, alive: alive().length, picker: picker }; }
};
window.goSetupLastCard = G.goSetup;
})();
