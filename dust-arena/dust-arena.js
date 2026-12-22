/* ===== ميدان الغبار — DUST ARENA: ربط الإطار المستقل (dust-arena3d.html) بالموقع =====
   طبقة تمرير فقط: شات البث ← واجهة اللعبة (EhsemhaDustArena.receiveEvent)، شرط الفولو، حالة الاتصال، تسجيل الفوز، الخروج.
   منطق اللعبة كله (الانضمام، اختيار المتنافسين، الرقم، الإجابات، الحسم، التأهل، التتويج) يبقى داخل اللعبة.
   الهيدر الموحّد (الرئيسية/طرد لاعب/لاعب متأخر/ريست) يعمل داخل اللعبة بمحركها نفسه، و«الرئيسية» تعود هنا عبر onHome. */
(function () {
  'use strict';
  var TAG = 'dustarena', NAME = 'ميدان الغبار', SRC = '/dust-arena3d.html?embed=1&v=1';
  var QUEUE_MAX = 300, QUEUE_TTL_MS = 15000, READY_TIMEOUT_MS = 45000, DEDUPE_MAX = 3000;
  var active = false, ready = false, queue = [], timer = null, pollTimer = null, readyTimer = null, users = new Map(), seen = new Set(), streamer = '', lastLink = null, gen = 0, champDone = false;
  function $(id) { return document.getElementById(id); }
  function frame() { return $(TAG + '-frame'); }
  function proxied(u) { if (!u) return ''; try { return (typeof avatarProxyUrl === 'function') ? avatarProxyUrl(u) : u; } catch (e) { return u; } }
  function connState() { try { var o = (typeof homeConnOverall === 'function') ? homeConnOverall() : 'connected'; if (o === 'connected') return 'connected'; if (o === 'connecting' || o === 'reconnecting') return 'reconnecting'; return 'disconnected'; } catch (e) { return 'connected'; } }
  function plat() { try { return (typeof gamePlatform === 'object' && gamePlatform[TAG]) || 'tiktok'; } catch (e) { return 'tiktok'; } }
  function setStatus(kind, msg) { var n = $(TAG + '-status'); if (!n) return; n.className = 'status-msg ' + (kind || ''); n.textContent = msg || ''; }
  /* واجهة اللعبة الرسمية (نفس النطاق): تظهر بعد تحميل ملف اللعبة وجاهزيتها (data-ready) */
  function api() { try { var w = frame().contentWindow; return w && w.EhsemhaDustArena && typeof w.EhsemhaDustArena.receiveEvent === 'function' ? w.EhsemhaDustArena : null; } catch (e) { return null; } }
  function gameReady() { try { return frame().contentDocument.documentElement.getAttribute('data-ready') === '1'; } catch (e) { return false; } }
  function remember(u) { if (u && u.uniqueId) { users.set(String(u.uniqueId), u); if (users.size > 3000) users.delete(users.keys().next().value); } }
  function siteUser(u) { var uid = String((u && (u.uniqueId || u.userId)) || ''), s = users.get(uid) || {}; return Object.assign({}, s, { uniqueId: uid, nickname: (u && u.nickname) || s.nickname || uid, avatar: s.avatar || (u && u.avatar) || '', isFollower: !!(s.isFollower || (u && u.isFollower)) }); }
  /* استعادة الجولة (Game Core): لقطة مُنظَّفة لقائمة المشاركين والإعدادات كل ~4.5ث في sessionStorage؛ تُستعاد بعد ريفرش/انقطاع
     لنفس الستريمر خلال 30 دقيقة. لا نستأنف مواجهة منتصف الطريق (لا نختلق إجابات): تعود اللعبة لشاشة الانتظار بنفس المشاركين. */
  var SNAP_KEY = 'dustarena', snapTick = 0, snaps = null;
  function snapStore() { if (snaps) return snaps; try { if (window.EhsGameCore && window.sessionStorage) snaps = window.EhsGameCore.createSnapshots(window.sessionStorage, { maxAgeMs: 30 * 60 * 1000 }); } catch (e) {} return snaps; }
  function saveSnap(a) {
    try {
      var S = snapStore(); if (!S || !a || !ready || champDone) return; var st = a.getState(); if (!st || !st.players || !st.players.length || st.phase === 'setup') return;
      S.save(SNAP_KEY, { phase: st.phase, settings: { keyword: st.settings && st.settings.keyword, maxPlayers: st.settings && st.settings.maxPlayers, mode: st.settings && st.settings.mode, answerSec: st.settings && st.settings.answerSec },
        players: st.players.filter(function (p) { return !isSim(p.uid); }).map(function (p) { var u = users.get(String(p.uid)) || {}; return { uniqueId: String(p.uid), nickname: p.name, avatar: u.avatar || '', isFollower: !!u.isFollower }; }) }, { streamer: streamer });
    } catch (e) {}
  }
  function clearSnap() { try { var S = snapStore(); if (S) S.clear(SNAP_KEY); } catch (e) {} }
  function restoreSnap(a) {
    try {
      var S = snapStore(); var s = S && S.load(SNAP_KEY); if (!s || !s.meta || s.meta.streamer !== streamer || !s.state.players || !s.state.players.length) return 0;
      if (s.state.settings && s.state.settings.mode) a.configure({ mode: s.state.settings.mode, answerSec: s.state.settings.answerSec, maxPlayers: s.state.settings.maxPlayers });
      a.openLobby(); var n = 0;
      s.state.players.forEach(function (p) { try { remember(p); var r = a.join(p); if (!r || r.ok !== false) n++; } catch (e) {} });
      if (n) { try { if (typeof toast === 'function') toast('♻️ استُعيد ' + n + ' مشارك بعد الانقطاع — ابدأ البطولة من جديد'); } catch (e) {} try { window.EhsHealth && window.EhsHealth.info('round_restored', 'dustarena ' + n); } catch (e) {} }
      return n;
    } catch (e) { return 0; }
  }
  /* منع تكرار نفس الرسالة (إعادة إرسال/تعدد قنوات) — بمعرّف الحدث إن وُجد */
  function isDup(id) { if (!id) return false; id = String(id); if (seen.has(id)) return true; seen.add(id); if (seen.size > DEDUPE_MAX) seen.delete(seen.values().next().value); return false; }
  /* نفس تطبيع الكلمة المفتاحية داخل اللعبة (normAr) لنعرف أن الرسالة محاولة انضمام */
  function norm(s) { return String(s).toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/^[!#@\s]+/, '').replace(/\s+/g, ' ').trim(); }
  function isSim(uid) { return /^(test|late|sim)[_-]/.test(String(uid || '')); }
  function send(a, ev) { try { a.receiveEvent(ev); } catch (e) { console.error('[' + TAG + ']', e); } }
  function deliver(ev) {
    var a = api();
    if (a && ready) send(a, ev);
    else { if (queue.length >= QUEUE_MAX) queue.shift(); queue.push({ ev: ev, t: Date.now() }); }
  }
  function flush() {
    var a = api(); if (!a) return;
    var now = Date.now(), q = queue.splice(0);
    q.forEach(function (x) { if (now - x.t <= QUEUE_TTL_MS) send(a, x.ev); });
  }
  /* شرط المتابعة بالموقع: يُطبَّق على محاولات الانضمام فقط (كلمة مفتاحية من لاعب غير مسجّل) */
  function joinAllowed(u, txt) {
    var a = api(); if (!a || !ready) return true;
    try {
      var st = a.getState(); if (!st || !st.settings) return true;
      if (norm(txt) !== norm(st.settings.keyword)) return true;
      if (st.players.some(function (p) { return String(p.uid) === String(u.uniqueId); })) return true;
      if (typeof followGateAllows !== 'function') return true;
      if (followGateAllows(TAG, siteUser(u)) === false) { try { if (typeof toast === 'function') toast('⚠️ ' + (u.nickname || u.uniqueId) + ' لازم يتابع عشان ينضم'); } catch (e) {} return false; }
    } catch (e) {}
    return true;
  }
  function handleEvent(d) {
    if (!active) return;
    var msgs = (d && d.messages) || (d && d.type ? [d] : []);
    for (var i = 0; i < msgs.length; i++) {
      var m = msgs[i], t = m.type || m.event;
      if (t === 'WebcastChatMessage' || t === 'chat' || t === 'comment') {
        var u = extractUser(m), txt = String(m.comment || m.content || (m.data && m.data.comment) || '').trim();
        if (!txt || !u || !u.uniqueId) continue;
        var mid = m.msgId || m.eventId || m.id || (m.data && (m.data.msgId || m.data.eventId));
        if (isDup(mid)) continue;
        remember(u);
        if (!joinAllowed(u, txt)) continue;
        var ev = { type: 'chat', uniqueId: String(u.uniqueId), nickname: u.nickname || u.rawUniqueId || u.uniqueId, avatar: proxied(u.avatar), comment: txt, isFollower: !!u.isFollower };
        if (mid) ev.msgId = String(mid);
        var ts = Number(m.createTime || m.timestamp || m.msgTimestamp || 0); ev.ts = ts > 1e11 ? ts : Date.now();
        deliver(ev);
      } else if (t === 'WebcastSocialMessage' || t === 'follow' || t === 'social') {
        var f = extractUser(m); if (f && f.uniqueId) { f.isFollower = true; remember(f); }
      }
    }
  }
  /* حالة الاتصال تُدفع للعبة (شارة «متصل بالبث») عند التغيّر فقط */
  function pushLink(force) {
    var a = api(); if (!a || !ready) return;
    var ok = connState() === 'connected';
    if (!force && lastLink === ok) return;
    lastLink = ok;
    try { a.setLinkStatus(ok, ok ? 'متصل بالبث' : (connState() === 'reconnecting' ? 'جارٍ إعادة الاتصال…' : 'انقطع الاتصال')); } catch (e) {}
  }
  function note() { try { if (typeof contestNoteActivity === 'function') contestNoteActivity(); } catch (e) {} }
  var HOOKS = {
    onJoin: note,
    onHome: function () { goHomeFrom(); },
    onWin: function () { note(); },                       // فوز بمواجهة = تأهل داخل البطولة: لا يُسجَّل فوزاً دائماً
    onChampion: function (u) {                            // الفوز النهائي بالبطولة: يُسجَّل مرة واحدة فقط وبمشارك حقيقي
      note();
      if (champDone || !u || u.uniqueId == null || isSim(u.uniqueId)) return;
      champDone = true; clearSnap();
      try { recordWin(siteUser(u), NAME); } catch (e) { console.error('[' + TAG + ']', e); try { window.EhsHealth && window.EhsHealth.error('result_save_failed', TAG + ': ' + (e && e.message || e)); } catch (x) {} }
    }
  };
  function onReady(g) {
    if (g !== gen || !active) return;
    var a = api(); if (!a) return;
    ready = true; clearTimeout(readyTimer); readyTimer = null; clearInterval(pollTimer); pollTimer = null;
    try { a.setHooks(HOOKS); } catch (e) {}
    try { var kw = ($(TAG + '-kw') || {}).value; if (kw && kw.trim()) a.configure({ keyword: kw.trim().slice(0, 24) }); } catch (e) {}
    restoreSnap(a);
    lastLink = null; pushLink(true); flush(); setStatus('', '');
  }
  function onFrameLoad() {
    var g = gen;
    clearInterval(timer);
    timer = setInterval(function () {
      pushLink(false); if (++snapTick % 3 === 0) saveSnap(api());
      try { var a = api(); if (a && ready && champDone) { var ph = a.getState().phase; if (ph !== 'champion') champDone = false; } } catch (e) {}   // بطولة جديدة بعد «إعادة»/«ريست»
    }, 1500);
    clearInterval(pollTimer);
    pollTimer = setInterval(function () { if (g === gen && active && !ready && api() && gameReady()) onReady(g); }, 120);   // الجاهزية الحقيقية من اللعبة (لا مؤقت افتراضي)
    clearTimeout(readyTimer);
    readyTimer = setTimeout(function () {
      if (g !== gen || ready || !active) return;
      setStatus('err', 'تعذّر تجهيز اللعبة ثلاثية الأبعاد على هذا الجهاز — تأكد أن المتصفح يدعم WebGL ثم أعد المحاولة');
      try { if (typeof toast === 'function') toast('⚠️ تعذّر تحميل لعبة ميدان الغبار'); } catch (e) {}
      try { window.EhsHealth && window.EhsHealth.critical('game_init_failed', TAG + ': لم تصبح اللعبة جاهزة خلال ' + (READY_TIMEOUT_MS / 1000) + 'ث'); } catch (e) {}
    }, READY_TIMEOUT_MS);
  }
  function launch() {
    if (active && !ready && frame() && frame().src && /dust-arena3d/.test(frame().src)) return;   // ضغط متكرر أثناء التحميل
    streamer = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
    try { gamePlatform[TAG] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform[TAG]; } catch (e) {}
    if (typeof homeHasActiveConnection === 'function' && (!homeHasActiveConnection() || !streamer)) { setStatus('err', 'اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)'); return; }
    try { scoreCurrentStreamer = streamer; } catch (e) {}
    try { ownerRegisterActiveStreamer(TAG, streamer, plat(), NAME); } catch (e) {}
    note();
    if (active) teardown();   // لا نترك جلسة قديمة (إطار/اشتراك/رسائل) تعيش مع الجديدة
    gen++; active = true; ready = false; queue = []; users.clear(); seen.clear(); lastLink = null; champDone = false;
    var f = frame(); f.onload = onFrameLoad; f.src = SRC;
    show(TAG);
    try { homeRegisterGameListener(TAG, handleEvent); } catch (e) {}
    setStatus('', '');
  }
  function teardown() {
    clearSnap();   // خروج/تبديل صفحة بقرار المستخدم = لا استعادة لاحقة (الريفرش لا يمرّ من هنا)
    active = false; gen++;
    try { homeUnregisterGameListener(TAG); } catch (e) {}
    if (timer) { clearInterval(timer); timer = null; }
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (readyTimer) { clearTimeout(readyTimer); readyTimer = null; }
    var a = api(); if (a) { try { a.destroy(); } catch (e) {} }   // تنظيف الرسم/الصوت/المؤقتات قبل إزالة الإطار
    ready = false; queue = []; lastLink = null;
    var f = frame(); if (f) { f.onload = null; f.src = 'about:blank'; }
  }
  function goHomeFrom() { teardown(); if (typeof goHome === 'function') goHome(); else show('home'); }
  window.launchDustArena = launch;
  window.goSetupDustArena = function () {
    show('setup-' + TAG);
    var put = function () { try { var h = $('dsa-hero'); if (h && !h.querySelector('img') && window.EhsHomeArt) h.insertAdjacentHTML('afterbegin', window.EhsHomeArt(TAG)); } catch (e) {} };
    /* الرئيسية (مصدر الغلاف) تُبنى عند الحاجة: نطلبها ونضيف الغلاف حين تجهز، مرة واحدة */
    if (window.EhsHomeArt) put(); else if (!heroWait) { heroWait = true; window.addEventListener('ehs-home-ready', put, { once: true }); if (window.ehsHomeEnsure) window.ehsHomeEnsure(); }
  };
  var heroWait = false;
  window.dustarenaHandleEvent = handleEvent;
  window.dustarenaApi = api;
  window.ehsDaGoHome = goHomeFrom;
  window.ehsDaOnShow = function (page) { if (page !== TAG && (active || timer || pollTimer || readyTimer)) teardown(); };
  if (typeof TST_GAME_REGISTRY === 'object' && TST_GAME_REGISTRY) { TST_GAME_REGISTRY[TAG] = { pageId: TAG, participantsVar: null, joinFn: null, handleFn: 'dustarenaHandleEvent', name: NAME }; }
})();
