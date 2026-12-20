
/* ==========================================================================
   خمن الدولة (flagguess) — لعبة ستريمر: يظهر علم والمشاركون يكتبون اسم الدولة بالشات. 5 راوندات.
   مدمجة بتطبيق احسمها مباشرة (نفس مسار بقية الألعاب):
     - البث: homeRegisterGameListener / homeConnections (مركز الربط الموحّد) — لا اتصال خاص باللعبة.
     - الانضمام: كلمة مفتاحية + بوابة المتابعة + أوامر الأدمن + «لاعب متأخر» المركزي (محوّل fg).
     - الهيدر الموحّد (رئيسية/طرد/متأخر/ريست) يركّبه ehsmaha-stream-header-glue على صفحة pg-flagguess.
     - الفوز: recordWin → لوحة الفائزين/المستويات كبقية الألعاب.
   بيانات الأعلام (2MB) تُحمَّل كسولاً من /flag-guess/flags.json عند فتح الإعداد فقط (لا تُضمَّن بـ index.html).
   ========================================================================== */
(function () {
'use strict';
var TAG = 'flagguess', NAME = 'خمن الدولة', ROUNDS = 5, REVEAL_MS = 650, NEXT_MS = 4000;
var BANNED = { il: 1, ir: 1 };
var DATA_URL = '/flag-guess/flags.json';
var DATA = null, BANK = [], ANSWERS = {}, dataPromise = null;
var $ = function (id) { return document.getElementById(id); };

/* ---------- مطابقة الإجابات: تطابق كامل فقط ---------- */
function norm(s) {
  return String(s || '').normalize('NFKC')
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')   // التشكيل والتطويل
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627').replace(/\u0649/g, '\u064a').replace(/\u0629/g, '\u0647').replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064a')   // أإآٱ→ا · ى→ي · ة→ه · ؤ→و · ئ→ي
    .toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}
function buildAnswers() {
  ANSWERS = {};
  var owner = {};
  BANK.forEach(function (c) {
    var set = new Set();
    c.aliases.forEach(function (a) {
      var n = norm(a); if (!n) return;
      set.add(n);
      if (/^ال/.test(a) && n.length > 4) set.add(n.slice(2));      // المغرب = مغرب
    });
    set.forEach(function (n) { (owner[n] = owner[n] || []).push(c.id); });
    ANSWERS[c.id] = set;
  });
  Object.keys(owner).forEach(function (n) {                           // اسم يدل على دولتين = مرفوض
    if (owner[n].length > 1) owner[n].forEach(function (id) { ANSWERS[id].delete(n); });
  });
}
function isCorrect(id, text) { return !!(ANSWERS[id] && ANSWERS[id].has(norm(text))); }

/* ---------- تحميل بيانات الأعلام (مرة واحدة، يُعاد المحاولة عند الفشل) ---------- */
function loadData() {
  if (DATA) return Promise.resolve(DATA);
  if (dataPromise) return dataPromise;
  dataPromise = fetch(DATA_URL, { credentials: 'same-origin' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (d) {
      if (!d || !d.countries || !d.flags) throw new Error('bad data');
      DATA = d;
      BANK = d.countries.filter(function (c) { return !BANNED[c.id] && d.flags[c.id]; });
      buildAnswers();
      return d;
    })
    .catch(function (e) { dataPromise = null; throw e; });
  return dataPromise;
}

/* ---------- اختيار الأعلام ---------- */
var deck = [];
function rnd(n) { var a = new Uint32Array(1), lim = 4294967296 - 4294967296 % n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; }
function draw(exclude) {
  for (;;) {
    if (!deck.length) {
      deck = BANK.filter(function (c) { return !exclude.has(c.id); });
      for (var i = deck.length - 1; i > 0; i--) { var j = rnd(i + 1), t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    }
    var c = deck.pop();
    if (c && !BANNED[c.id] && !exclude.has(c.id)) return c;
  }
}
function flagURL(id) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(DATA.flags[id]); }

/* ---------- ربط المنصة ---------- */
function connected() {
  return Object.keys(homeConnections).some(function (p) { var s = homeConnState[p]; return !!(homeConnections[p] && s && s.state === 'connected'); });
}
function linked() { try { return homeHasActiveConnection(); } catch (e) { return false; } }   // بث مربوط (قد يكون الاتصال بالشات ما زال يتهيأ)
function streamerName() {
  var p = Object.keys(homeConnections)[0];
  return (p && homeConnections[p] && homeConnections[p].username) || localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
}
function toastMsg(m) { try { window.toast(m); } catch (e) {} }

/* ---------- الحالة ---------- */
var players = new Map(), kicked = new Set(), pending = new Map();
var phase = 'idle';   // idle | lobby | loading | live | locked | final
var keyword = '', duration = 20000;
var matchId = 0, round = 0, rounds = [], used = new Set(), current = null, seq = 0, recorded = 0;
var acc = 0, since = 0, ticker = null, timers = new Set(), audio = null, connTimer = null, view_ = 'lobby';

function later(fn, ms) {
  var m = matchId, t = setTimeout(function () { timers.delete(t); if (m === matchId) fn(); }, ms);
  timers.add(t);
}
function clearAll() { matchId++; timers.forEach(clearTimeout); timers.clear(); clearInterval(ticker); ticker = null; }

/* ---------- أحداث الشات ---------- */
function onEvent(data) {
  var list = data.messages || (data.type ? [data] : []);
  list.forEach(function (msg) {
    var type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      var text = String(msg.comment || msg.content || (msg.data && msg.data.comment) || '').trim();
      if (!text) return;
      var u = extractUser(msg);
      if (handleAdminChatCommand(TAG, text, u, { participantsMap: players, joinFn: join })) return;
      onChat(u, text);
    } else if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      var f = extractUser(msg);
      if (pending.has(f.uniqueId)) { pending.delete(f.uniqueId); f.isFollower = true; join(f); }
    }
  });
}
function joinMatches(text, u) {
  try { if (joinTextMatches(text, keyword, TAG, u)) return true; } catch (e) {}
  return !!norm(keyword) && norm(text) === norm(keyword);
}
function onChat(u, text) {
  if (phase === 'idle' || kicked.has(u.uniqueId)) return;
  if (!players.has(u.uniqueId)) {
    // الانضمام بغرفة الانتظار فقط؛ المتأخر أثناء الراوند يدخله نظام «لاعب متأخر» المركزي (محوّل fg)
    if (phase === 'lobby' && joinMatches(text, u)) join(u);
    return;
  }
  if (phase !== 'live' || !connected()) return;
  if (elapsed() >= duration) return endRound(null);
  if (current && isCorrect(current.id, text)) endRound(players.get(u.uniqueId));
}
function join(u) {
  if (!u || !u.uniqueId || players.has(u.uniqueId) || kicked.has(u.uniqueId)) return false;
  if (!followGateAllows(TAG, u)) { pending.set(u.uniqueId, u); toastMsg('⚠️ ' + (u.nickname || u.uniqueId) + ' لازم يتابع عشان ينضم'); return false; }
  players.set(u.uniqueId, u);
  var box = $('fg-p-usernames'), ph = box.querySelector('.p-empty-placeholder'); if (ph) ph.remove();
  box.appendChild(buildParticipantChip(u, players.size, 'fgtag-' + u.uniqueId));
  try { announceDeveloperJoinIfApplicable(u); } catch (e) {}
  syncCount(); renderRank(); mirror();
  return true;
}
function kick(uid) {
  var u = players.get(uid);
  if (!u || checkAndConsumeImmunity(u.uniqueId, u.nickname)) return;
  removePlayer(uid); kicked.add(uid);
  toastMsg('🚫 تم طرد ' + u.nickname);
}
function removePlayer(uid) {
  if (!players.has(uid)) return;
  players.delete(uid);
  var tag = document.getElementById('fgtag-' + uid); if (tag) tag.remove();
  var box = $('fg-p-usernames'); if (box && !box.children.length) box.innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  syncCount(); renderRank(); mirror();
}
function mirror() { try { liveRoundsMirror(TAG, players); } catch (e) {} }

/* ---------- عناصر العرض ---------- */
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function avatar(u) {
  var a = el('span', 'fg-av'), first = Array.from(u.nickname || '؟')[0];
  if (u.avatar) {
    var i = el('img'); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.src = u.avatar;
    i.onerror = function () { a.textContent = first; };
    a.appendChild(i);
  } else a.textContent = first;
  return a;
}
function syncCount() {
  $('fg-p-count').textContent = players.size;
  var s = $('fg-btn-round'); if (s) s.disabled = !players.size || phase !== 'lobby';
  stripSet(phase === 'lobby' || phase === 'idle' ? 'waiting' : null);
}
/* الترتيب من الإجابات المسجلة فقط: العدد، ثم مجموع الزمن، ثم أسبقية الاستقبال */
function standings() {
  var s = new Map();
  players.forEach(function (u, id) { s.set(id, { u: u, n: 0, ms: 0, first: Infinity }); });
  rounds.forEach(function (r) {
    var e = r.uid && s.get(r.uid); if (!e) return;
    e.n++; e.ms += r.ms; e.first = Math.min(e.first, r.seq);
  });
  return Array.from(s.values()).sort(function (a, b) { return (b.n - a.n) || (a.ms - b.ms) || (a.first - b.first) || 0; });
}
var rankNodes = new Map();
function renderRank() {
  var ol = $('fg-rank'), before = new Map();
  rankNodes.forEach(function (n, id) { before.set(id, n.getBoundingClientRect().top); });
  var list = standings(), alive = new Set();
  list.forEach(function (e, i) {
    var id = e.u.uniqueId, li = rankNodes.get(id); alive.add(id);
    if (!li) {
      li = el('li'); li.append(el('span', 'fg-pos'), avatar(e.u), el('span', 'fg-name', e.u.nickname), el('span', 'fg-score'));
      rankNodes.set(id, li);
    }
    li.children[0].textContent = i + 1;
    li.children[3].textContent = e.n;
    li.classList.toggle('lead', i === 0 && e.n > 0);
    if (ol.children[i] !== li) ol.insertBefore(li, ol.children[i] || null);
  });
  rankNodes.forEach(function (n, id) { if (!alive.has(id)) { n.remove(); rankNodes.delete(id); } });
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  rankNodes.forEach(function (n, id) {
    var d = before.has(id) ? before.get(id) - n.getBoundingClientRect().top : 0;
    if (d && n.animate) n.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 350, easing: 'ease-out' });
  });
}
/* العرض: lobby = المعتاد (شاشة الانتظار القياسية) · round/final = المسرح */
function view(v) {
  view_ = v;
  $('pg-flagguess').dataset.view = v;
  var box = $('fg-participants-box'), round_ = $('fg-round'), fin = $('fg-final');
  box.style.display = v === 'lobby' ? '' : 'none';
  round_.style.display = v === 'round' ? 'grid' : 'none';
  fin.style.display = v === 'final' ? 'flex' : 'none';
  $('fg-btn-round').style.display = v === 'lobby' ? '' : 'none';
  stripSet(v === 'lobby' ? 'waiting' : v === 'round' ? 'active' : 'finished');
}
function stripSet(state) {
  if (!state) return;
  var s = $('fg-status-strip'); if (!s) return;
  s.className = 'status-strip ' + state;
  s.textContent = state === 'waiting' ? '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في الشات'
    : state === 'active' ? '🏳️ الراوند جاري — اكتبوا اسم الدولة في الشات' : '🏆 انتهت اللعبة';
}

/* ---------- المؤقت ---------- */
function elapsed() { return acc + (since ? performance.now() - since : 0); }
function pageActive() { var p = $('pg-flagguess'); return !!p && p.classList.contains('active'); }
function paintTimer() {
  var left = Math.max(0, duration - elapsed()), t = $('fg-timer');
  $('fg-secs').textContent = Math.ceil(left / 1000);
  $('fg-fill').style.transform = 'scaleX(' + (left / duration) + ')';
  t.classList.toggle('warn', left <= 5000 && left > 2500);
  t.classList.toggle('danger', left <= 2500);
}
function tick() {
  var run = connected() && pageActive();
  $('fg-pause').hidden = connected();
  if (!run && since) { acc = elapsed(); since = 0; }
  else if (run && !since) since = performance.now();
  paintTimer();
  if (elapsed() >= duration) endRound(null);
}

/* ---------- الراوند ---------- */
function startMatch() {
  if (phase !== 'lobby' || !players.size) return;
  if (!connected()) return toastMsg('البث غير متصل حالياً');
  clearAll(); phase = 'loading';
  round = 0; rounds = []; used = new Set(); seq = 0;
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {}
  renderRank(); view('round'); nextRound();
}
function nextRound() {
  if (round >= ROUNDS) return finish();
  round++; phase = 'loading'; current = null; acc = 0; since = 0;
  $('fg-num').textContent = 'الراوند ' + round + ' / ' + ROUNDS;
  $('fg-ask').hidden = false; $('fg-answer').hidden = true;
  $('fg-frame').className = 'fg-frame';
  $('fg-flag').removeAttribute('src');
  Array.from($('fg-steps').children).forEach(function (li, i) { li.className = i + 1 < round ? 'done' : i + 1 === round ? 'now' : ''; });
  paintTimer();
  var pg = $('pg-flagguess'); pg.classList.remove('fg-sweep'); void pg.offsetWidth; pg.classList.add('fg-sweep');
  loadFlag(0);
}
function loadFlag(tries) {
  var c = draw(used), m = matchId, img = new Image();
  used.add(c.id);
  img.src = flagURL(c.id);
  var ok = function () {
    if (m !== matchId) return;
    current = c;
    $('fg-flag').src = img.src;
    $('fg-frame').classList.add('show');
    later(function () {                       // المؤقت والإجابات بعد اكتمال ظهور العلم
      phase = 'live';
      try { contestNoteRoundStarted(TAG); } catch (e) {}
      ticker = setInterval(tick, 100); tick();
    }, REVEAL_MS);
  };
  var bad = function () {
    if (m !== matchId) return;
    if (tries < 5) loadFlag(tries + 1);       // علم تالف: يُستبدل ولا يُحتسب الراوند
    else { toastMsg('تعذر تحميل الأعلام'); toLobby(); }
  };
  if (img.decode) img.decode().then(ok, bad); else { img.onload = ok; img.onerror = bad; }
}
function endRound(winner) {
  if (phase !== 'live') return;
  phase = 'locked';                            // القفل قبل أي أنيميشن
  var ms = Math.min(elapsed(), duration);
  clearInterval(ticker); ticker = null; acc = ms; since = 0;
  rounds.push({ round: round, id: current.id, uid: winner ? winner.uniqueId : null, name: winner ? winner.nickname : null, ms: winner ? ms : 0, seq: winner ? ++seq : 0 });
  paintTimer();
  $('fg-pause').hidden = true;
  $('fg-ask').hidden = true; $('fg-answer').hidden = false;
  $('fg-country').textContent = current.nameAr;
  var v = $('fg-verdict'), w = $('fg-winner');
  v.className = 'fg-verdict' + (winner ? ' ok' : '');
  v.textContent = winner ? 'إجابة صحيحة!' : 'انتهى الوقت — لم يفز أحد بهذا الراوند';
  w.textContent = '';
  if (winner) {
    $('fg-frame').classList.add('win');
    w.append(avatar(winner), el('span', 'fg-name', 'فائز الراوند: ' + winner.nickname), el('span', 'fg-plus', '+1'));
    beep([660, 880]);
  }
  Array.from($('fg-steps').children)[round - 1].className = 'done';
  renderRank();
  later(nextRound, NEXT_MS);
}
function beep(notes) {
  if (!audio) return;
  try {
    notes.forEach(function (f, i) {
      var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .12;
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .25);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .26);
    });
  } catch (e) {}
}

/* ---------- النهاية ---------- */
function finish() {
  phase = 'final';
  view('final');
  var body = document.querySelector('#pg-flagguess .fg-finalbody'), cd = $('fg-countdown');
  body.hidden = true;
  [3, 2, 1].forEach(function (n, i) { later(function () { cd.replaceChildren(el('span', '', n)); }, i * 600); });
  later(function () { cd.textContent = ''; body.hidden = false; showResult(); }, 1800);
}
function showResult() {
  var list = standings(), top = list[0], has = !!(top && top.n > 0);
  $('fg-final').classList.toggle('none', !has);
  $('fg-ftitle').textContent = has ? 'حسمها!' : 'لم يفز أحد في هذا القيم';
  var champ = $('fg-champ'); champ.textContent = '';
  var pod = $('fg-podium'); pod.textContent = '';
  if (has) {
    champ.append(avatar(top.u), el('div', 'fg-name', top.u.nickname), el('small', '', top.n + ' من ' + ROUNDS + ' إجابات صحيحة'));
    list.filter(function (e) { return e.n > 0; }).slice(0, 3).forEach(function (e, i) {
      var li = el('li'); li.append(el('small', '', ['الأول', 'الثاني', 'الثالث'][i]), el('span', 'fg-name', e.u.nickname), el('small', '', e.n + ' صحيحة · ' + (e.ms / 1000).toFixed(1) + ' ث'));
      pod.appendChild(li);
    });
    if (recorded !== matchId) { recorded = matchId; try { recordWin(top.u, NAME, 1); } catch (e) { console.warn('[flagguess] recordWin', e); } }   // مرة واحدة لكل قيم
    beep([523, 659, 784, 1047]); celebrate();
  }
  var h = $('fg-history'); h.textContent = '';
  rounds.forEach(function (r) {
    var li = el('li'), img = el('img'), c = BANK.find(function (x) { return x.id === r.id; });
    img.src = flagURL(r.id); img.alt = c.nameAr;
    li.append(el('b', '', 'ر' + r.round), img, el('span', '', c.nameAr), el('span', 'fg-name', r.uid && players.has(r.uid) ? r.name : '—'));
    h.appendChild(li);
  });
}
function celebrate() {
  var box = $('fg-final');
  for (var i = 0; i < 14; i++) {
    var s = el('i', 'fg-shape');
    s.style.cssText = 'left:50%;top:22%;--dx:' + (rnd(520) - 260) + 'px;--dy:' + (rnd(300) - 110) + 'px;' + (i % 2 ? 'border-radius:50%;' : '') + (i % 3 ? '' : 'border-color:var(--fg-gold)');
    box.appendChild(s);
    later(s.remove.bind(s), 1700);
  }
}

/* ---------- التنقل والإعداد ---------- */
function toLobby() {
  clearAll(); phase = 'lobby'; rounds = []; round = 0;
  $('fg-pause').hidden = true; $('fg-countdown').textContent = '';
  view('lobby'); renderRank(); syncCount();
}
function emptyRoom() {
  players.clear(); kicked.clear(); pending.clear(); rankNodes.clear();
  $('fg-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  $('fg-rank').textContent = '';
  $('fg-p-count').textContent = '0';
  mirror();
}
function resetAll() {
  clearAll(); phase = 'idle'; emptyRoom();
  try { homeUnregisterGameListener(TAG); } catch (e) {}
  if (connTimer) { clearInterval(connTimer); connTimer = null; }
}
function setStatus(type, msg) { var e = $('fg-status'); if (!e) return; e.className = 'status-msg' + (type ? ' ' + type : ''); e.textContent = msg || ''; }

function goSetupFlagGuess() {
  show('setup-flagguess');
  try { $('fg-kw').value = localStorage.getItem('fg_kw') || ''; $('fg-dur').value = localStorage.getItem('fg_dur') || 20; } catch (e) {}
  setStatus('', '');
  loadData().then(function () { setStatus('', ''); }, function () { setStatus('err', '⚠️ تعذّر تحميل بيانات الأعلام — تحقق من الاتصال ثم أعد فتح الإعداد'); });
}
function connectNow() {
  toastMsg('اربط بثك أولاً');
  try { homeSetQuickConnectResume(goSetupFlagGuess); homeOpenQuickConnect(); } catch (e) { toastMsg('اربط بثك من الصفحة الرئيسية'); }
}
function launchFlagGuess() {
  var kw = $('fg-kw').value.trim();
  if (!linked()) { setStatus('err', '⚠️ اربط بثك أولاً (زر «ربط البث»)'); connectNow(); return; }
  if (!norm(kw)) { setStatus('err', '⚠️ أدخل الكلمة المفتاحية'); return; }
  var btn = $('btn-fg-launch');
  setStatus('load', '⏳ جاري تحميل الأعلام…'); btn.disabled = true;
  loadData().then(function () {
    btn.disabled = false;
    if (!linked()) { setStatus('err', '⚠️ انقطع اتصال البث — اربطه ثم أعد المحاولة'); return; }
    keyword = kw;
    duration = Math.min(90, Math.max(10, parseInt($('fg-dur').value, 10) || 20)) * 1000;
    $('fg-dur').value = duration / 1000;
    try { localStorage.setItem('fg_kw', kw); localStorage.setItem('fg_dur', duration / 1000); } catch (e) {}
    var s = streamerName();
    scoreCurrentStreamer = s;
    ownerRegisterActiveStreamer(TAG, s, localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY), NAME);
    contestNoteActivity();
    liveCommandsBoot(TAG, liveHandlers);
    clearAll(); emptyRoom();
    $('fg-kw-show').textContent = kw;
    $('fg-live-user').textContent = strongestStreamerBadgePrefix(s) + '@' + s;
    show('flagguess'); toLobby();
    homeRegisterGameListener(TAG, onEvent);
    refreshConn(); startConnWatch();
    setStatus('', '');
  }, function () { btn.disabled = false; setStatus('err', '⚠️ تعذّر تحميل بيانات الأعلام — تحقق من الاتصال'); });
}

/* أوامر المالك الحيّة (راوندات): انضمام/مغادرة/فوز */
var liveHandlers = {
  join: function (p) { join(liveCommandBuildSyntheticUser(p)); },
  leave: function (p) { removePlayer(p.uniqueId); },
  forceWinOther: function (p) { var u = players.get(p.uniqueId); if (u && phase === 'live') endRound(u); },
  forceWinSelf: function (p) {
    var u = players.get(p.uniqueId);
    if (!u) { join(liveCommandBuildSyntheticUser(p)); u = players.get(p.uniqueId); }
    if (u && phase === 'live') endRound(u);
  }
};

/* ---------- حالة الاتصال (نقطة + نص) ---------- */
function refreshConn() {
  var on = connected();
  var dot = $('fg-dot'); if (dot) dot.className = 'dot ' + (on ? 'on' : 'off');
}
function startConnWatch() { if (!connTimer) connTimer = setInterval(function () { if (pageActive()) refreshConn(); }, 1000); }

/* ---------- أزرار الصفحة (يضغطها الهيدر الموحّد برمجياً) ---------- */
function resetClick() { if (confirm('إعادة ضبط اللعبة ومسح اللاعبين؟')) { emptyRoom(); toLobby(); try { homeRegisterGameListener(TAG, onEvent); } catch (e) {} } }
function kickClick() { kickModalOpen(TAG, players, kick); }
function againClick() { toLobby(); }

/* مغادرة صفحات اللعبة (أي تنقّل خارجها) ينهي القيم وينظّف المؤقتات والمستمع */
function onShow(page) {
  if (page !== 'flagguess' && page !== 'setup-flagguess' && phase !== 'idle') resetAll();
  if (page !== 'flagguess' && connTimer) { clearInterval(connTimer); connTimer = null; }
}

window.goSetupFlagGuess = goSetupFlagGuess;
window.launchFlagGuess = launchFlagGuess;
window.fgStartMatch = startMatch;
window.fgResetClick = resetClick;
window.fgKickClick = kickClick;
window.fgAgain = againClick;
window.flagGuessOnShow = onShow;
window.FlagGuess = {
  onEvent: onEvent, norm: norm, isCorrect: isCorrect, loadData: loadData, join: join, kick: kick,
  phase: function () { return phase; }, keyword: function () { return keyword; }, players: function () { return players; },
  kicked: function () { return kicked; }, reset: resetAll,
  bank: function () { return BANK; },
  state: function () { return { phase: phase, round: round, rounds: rounds, current: current, players: players, used: used, standings: standings(), duration: duration }; }
};
})();

