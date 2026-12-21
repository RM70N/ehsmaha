/* ===== شد الحبل 3D: ربط الإطار المستقل (tug3d.html) بالموقع: شات/متابعة/فوز/إدارة/لاعب متأخر ===== */
/* متغيرات حالة بأسماء اللعبة القديمة (تقرؤها أنظمة الموقع المشتركة: التحديث التلقائي، السجل، المتأخر…) */
var tugUser = '', tugTeamAName = '', tugTeamBName = '', tugTeamAKw = '', tugTeamBKw = '', tugPullKw = '';
var tugGameStatus = 'waiting';                 // waiting -> active -> finished (مرآة لحالة الإطار)
var tugTeamA = new Map(), tugTeamB = new Map(); // uniqueId -> user (مرآة)
var tugOptRubberband = false, tugOptGoldenPull = false, tugOptStreak = false, tugOptTeamBalance = false, tugOptLateJoin = false;
/* نفس tugNormalize/tugValidateWords الأصليتين (التحقق يتم قبل فتح اللعبة) */
function tugNormalize(s) {
  return normalize(s)
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/ه/g, 'ت')
    .replace(/[\s\-_.,،!؟?]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .trim();
}
function tugValidateWords(teamAName, teamBName, teamAKw, teamBKw, pullKw) {
  if (!teamAName) return '⚠️ أدخل اسم الفريق الأول';
  if (!teamBName) return '⚠️ أدخل اسم الفريق الثاني';
  if (!teamAKw) return '⚠️ أدخل الكلمة المفتاحية للفريق الأول';
  if (!teamBKw) return '⚠️ أدخل الكلمة المفتاحية للفريق الثاني';
  if (!pullKw) return '⚠️ أدخل كلمة السحب';
  const a = tugNormalize(teamAKw), b = tugNormalize(teamBKw), p = tugNormalize(pullKw);
  if (!a || !b || !p) return '⚠️ الكلمات المفتاحية لا يمكن أن تكون رموزاً فقط';
  if (a === b) return '⚠️ كلمة انضمام الفريق الأول تطابق كلمة انضمام الفريق الثاني — اختر كلمتين مختلفتين';
  if (p === a || p === b) return '⚠️ كلمة السحب تطابق كلمة انضمام أحد الفريقين — اختر كلمة سحب مختلفة';
  return null;
}
(function () {
  'use strict';
  var TAG = 'tug', dead = false, ready = false, queue = [], statusTimer = null, pendingCfg = null, siteUsers = new Map(), lastState = null;
  function $(id) { return document.getElementById(id); }
  function frame() { return $('tug-frame'); }
  function api() { if (dead) return null; try { var w = frame().contentWindow; return w && w.EhsemhaTug3D; } catch (e) { return null; } }
  function setStatus(kind, msg) { var n = $('tug-status'); if (!n) return; n.className = 'status-msg ' + (kind || ''); n.textContent = msg || ''; }
  function proxied(u) { if (!u) return ''; try { return (typeof avatarProxyUrl === 'function') ? avatarProxyUrl(u) : u; } catch (e) { return u; } }
  function plat() { try { return (typeof gamePlatform === 'object' && gamePlatform[TAG]) || 'tiktok'; } catch (e) { return 'tiktok'; } }
  function remember(u) { if (u && u.uniqueId) { siteUsers.set(String(u.uniqueId), u); if (siteUsers.size > 3000) siteUsers.delete(siteUsers.keys().next().value); } }
  /* مستخدم الموقع الكامل (فيه المنصة/المتابعة…) من مستخدم الإطار */
  function siteUser(u) {
    var uid = String((u && (u.uniqueId != null ? u.uniqueId : u.uid)) || '');
    var s = siteUsers.get(uid) || {};
    return Object.assign({}, s, { uniqueId: uid, nickname: (u && u.nickname) || s.nickname || uid, avatar: s.avatar || (u && u.avatar) || '', isFollower: !!((u && u.isFollower) || s.isFollower) });
  }
  function toTug(u) { return { uniqueId: u.uniqueId, nickname: u.nickname || u.rawUniqueId || u.uniqueId, avatar: proxied(u.avatar), isFollower: !!u.isFollower, followKnown: u.followKnown }; }
  function allMembers() { return new Map([...tugTeamA, ...tugTeamB]); }
  function syncState() {
    var a = api(); if (!a) return null;
    try {
      var s = a.getState(); lastState = s;
      tugGameStatus = s.status === 'active' ? 'active' : (s.status === 'finished' ? 'finished' : 'waiting');
      tugTeamA = new Map(s.teamA.map(function (id) { return [id, siteUser({ uniqueId: id })]; }));
      tugTeamB = new Map(s.teamB.map(function (id) { return [id, siteUser({ uniqueId: id })]; }));
      tugOptLateJoin = !!s.latejoin;
      return s;
    } catch (e) { return null; }
  }
  function relay(ev) {
    var a = api();
    if (ready && a) { try { a.receiveEvent(ev); } catch (e) { console.error('[tug3d]', e); } }
    else if (queue.length < 200) queue.push(ev);
  }
  function handleTugEvent(d) {
    var msgs = (d && d.messages) || (d && d.type ? [d] : []);
    for (var i = 0; i < msgs.length; i++) {
      var m = msgs[i], t = m.type || m.event;
      if (t === 'WebcastChatMessage' || t === 'chat' || t === 'comment') {
        var u = extractUser(m), txt = String(m.comment || m.content || (m.data && m.data.comment) || '').trim();
        if (!txt || !u || !u.uniqueId) continue;
        remember(u);
        relay({ type: 'chat', uniqueId: u.uniqueId, nickname: u.nickname || u.rawUniqueId || u.uniqueId, avatar: proxied(u.avatar), comment: txt, isFollower: !!u.isFollower, followKnown: u.followKnown });
      } else if (t === 'WebcastSocialMessage' || t === 'follow' || t === 'social') {
        var f = extractUser(m); if (!f || !f.uniqueId) continue;
        f.isFollower = true; remember(f);
        relay({ type: 'follow', uniqueId: f.uniqueId, nickname: f.nickname, avatar: proxied(f.avatar), isFollower: true });
      }
    }
  }
  function connState() { try { var o = (typeof homeConnOverall === 'function') ? homeConnOverall() : 'connected'; if (o === 'connected') return 'connected'; if (o === 'connecting' || o === 'reconnecting') return 'reconnecting'; return 'disconnected'; } catch (e) { return 'connected'; } }
  function chooseSlot(u) {
    var a = api(); if (!a) return false;
    if (a.teamOf(u.uniqueId)) return true;
    var s = a.getState(), team = s.teamA.length <= s.teamB.length ? 'a' : 'b';
    remember(u);
    a.join(toTug(u), team);
    syncState();
    return a.teamOf(u.uniqueId) === team;
  }
  function adminBindings() {
    syncState();
    var all = allMembers();
    return {
      participantsMap: { has: function (uid) { return all.has(uid); }, get: function (uid) { return all.get(uid); }, keys: function () { return all.keys(); }, size: all.size },
      joinFn: null, chooseSlotFn: chooseSlot
    };
  }
  var HOOKS = {
    followGate: function (u) { try { return followGateAllows(TAG, siteUser(u)); } catch (e) { return true; } },
    lateJoinGate: function (u) { try { return (typeof lateJoinGate !== 'function') || lateJoinGate(TAG, siteUser(u)); } catch (e) { return true; } },
    adminCommand: function (text, u) { try { return !!(typeof handleAdminChatCommand === 'function' && handleAdminChatCommand(TAG, text, siteUser(u), adminBindings())); } catch (e) { return false; } },
    onJoin: function (u) { try { announceDeveloperJoinIfApplicable(siteUser(u)); } catch (e) {} syncState(); try { liveRoundsMirror(TAG, allMembers()); } catch (e) {} },
    onRoundEnd: function () { syncState(); try { if (typeof contestNoteActivity === 'function') contestNoteActivity(); } catch (e) {} },
    onWin: function (u) { try { recordWin(siteUser(u), 'شد الحبل'); } catch (e) {} },   // مرة لكل عضو بالفريق الفائز (كما كانت)
    onStatus: function () { syncState(); }
  };
  function onFrameLoad() {
    var a = api(); if (!a) return; ready = true;
    try { a.setHooks(HOOKS); a.setLinkStatus(connState() === 'connected', connState() === 'connected' ? 'الشات متصل' : 'الشات غير متصل'); } catch (e) {}
    if (pendingCfg) { var ok = false; try { ok = a.open(pendingCfg); } catch (e) {} pendingCfg = null; if (!ok) setStatus('err', '⚠️ تعذّر فتح اللعبة'); }
    var q = queue.splice(0); q.forEach(function (ev) { try { a.receiveEvent(ev); } catch (e) {} });
    if (statusTimer) clearInterval(statusTimer); /* أداء: لا نترك مؤقّتاً سابقاً يتيماً إن أُعيد تحميل الإطار دون تفكيك (كان يتراكم مؤقّت لكل إطلاق) */
    statusTimer = setInterval(function () {
      var b = api(); if (!b) return;
      var cs = connState(); try { b.setLinkStatus(cs === 'connected', cs === 'connected' ? 'الشات متصل' : 'الشات غير متصل'); } catch (e) {}
      var dot = $('tug-live-dot'); if (dot) dot.className = 'dot' + (cs === 'connected' ? '' : (cs === 'reconnecting' ? ' connecting' : ' off'));
      syncState();
    }, 1500);
  }
  function onMessage(e) {
    var d = e.data; if (!d || d.source !== 'ehsemha-tug3d') return;
    try { if (e.source !== frame().contentWindow) return; } catch (x) { return; }
    if (d.type === 'home') { tugGoHome(); return; }
    if (d.type === 'setup') { teardown(); show('setup-tug'); return; }
    if (d.type === 'late-open' && window.__lateJoin) { try { window.__lateJoin.sync(TAG); window.__lateJoin.open(); } catch (x) {} }
    if (d.type === 'start' && typeof contestNoteRoundStarted === 'function') { try { contestNoteRoundStarted(TAG); } catch (x) {} }
    if (d.type === 'finish' && typeof contestNoteActivity === 'function') { try { contestNoteActivity(); } catch (x) {} }
    syncState();
  }
  function goSetupTug() { show('setup-tug'); }
  function launchTug() {
    tugUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
    try { gamePlatform[TAG] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform[TAG]; } catch (e) {}
    tugTeamAName = ($('tug-team-a-name').value || '').trim(); tugTeamBName = ($('tug-team-b-name').value || '').trim();
    tugTeamAKw = ($('tug-team-a-kw').value || '').trim(); tugTeamBKw = ($('tug-team-b-kw').value || '').trim(); tugPullKw = ($('tug-pull-kw').value || '').trim();
    if (typeof homeHasActiveConnection === 'function' && (!homeHasActiveConnection() || !tugUser)) { setStatus('err', '⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)'); return; }
    var err = tugValidateWords(tugTeamAName, tugTeamBName, tugTeamAKw, tugTeamBKw, tugPullKw);
    if (err) { setStatus('err', err); return; }
    tugOptRubberband = $('tug-opt-rubberband').checked; tugOptGoldenPull = $('tug-opt-goldenpull').checked; tugOptStreak = $('tug-opt-streak').checked;
    tugOptTeamBalance = $('tug-opt-teambalance').checked; tugOptLateJoin = $('tug-opt-latejoin').checked;
    pendingCfg = { mode: 'link', nameA: tugTeamAName, nameB: tugTeamBName, kwA: tugTeamAKw, kwB: tugTeamBKw, pullKw: tugPullKw,
      opts: { rubberband: tugOptRubberband, goldenpull: tugOptGoldenPull, streak: tugOptStreak, teambalance: tugOptTeamBalance, latejoin: tugOptLateJoin } };
    try { scoreCurrentStreamer = tugUser; } catch (e) {}
    try { ownerRegisterActiveStreamer(TAG, tugUser, plat(), 'شد الحبل'); } catch (e) {}
    try { contestNoteActivity(); } catch (e) {}
    try { liveCommandsBoot(TAG, tugLiveCommandHandlers); } catch (e) {}
    var lu = $('tug-live-user'); if (lu) lu.textContent = '@' + tugUser;
    dead = false; ready = false; queue = []; siteUsers.clear(); tugTeamA = new Map(); tugTeamB = new Map(); tugGameStatus = 'waiting';
    var f = frame(); f.onload = onFrameLoad; f.src = '/tug3d.html?embed=1&v=1';
    show(TAG);
    try { homeRegisterGameListener(TAG, handleTugEvent); } catch (e) {}
    setStatus('', '');
  }
  function teardown() {
    try { homeUnregisterGameListener(TAG); } catch (e) {}
    var a0 = api(); dead = true;
    if (statusTimer) { clearInterval(statusTimer); statusTimer = null; }
    if (a0) { try { a0.destroy(); } catch (e) {} }
    ready = false; queue = []; pendingCfg = null;
    var f = frame(); if (f) { f.onload = null; f.src = 'about:blank'; }
    tugGameStatus = 'waiting'; tugTeamA = new Map(); tugTeamB = new Map();
  }
  function tugGoHome() { teardown(); if (typeof goHome === 'function') goHome(); else show('home'); }
  /* مغادرة صفحة اللعبة بأي طريقة (غير الأزرار): تنظيف الإطار والمؤقّتات */
  function tugOnShow(page) { if (page !== TAG && (ready || statusTimer || (frame() && frame().src && !/about:blank$/.test(frame().src)))) teardown(); }
  /* أوامر المالك الحيّة (انضمام/مغادرة/فوز) */
  var tugLiveCommandHandlers = {
    join: function (p) { chooseSlot(liveCommandBuildSyntheticUser(p)); },
    leave: function (p) { var a = api(); if (a) a.removePlayer(String(p.uniqueId)); syncState(); },
    forceWinOther: function (p) { var a = api(); if (!a) return; var t = a.teamOf(String(p.uniqueId)); if (t) a.forceWin(t); },
    forceWinSelf: function (p) { var a = api(); if (!a) return; var uid = String(p.uniqueId); if (!a.teamOf(uid)) chooseSlot(liveCommandBuildSyntheticUser(p)); var t = a.teamOf(uid); if (t) a.forceWin(t); }
  };
  function tugRemoveParticipant(uid) { var a = api(); if (a) a.removePlayer(String(uid)); syncState(); }
  function tugTeamOf(uid) { var a = api(); return a ? a.teamOf(String(uid)) : null; }
  function tugJoinTeam(u, team) { var a = api(); if (!a) return false; remember(u); var r = a.join(toTug(u), team); syncState(); return r; }
  function startTugRound() { var a = api(); return a ? a.start() : false; }
  function resetTug() { var a = api(); if (a) a.reset(); syncState(); }
  function tugOpenKickModal() { syncState(); try { kickModalOpen(TAG, allMembers(), tugRemoveParticipant); } catch (e) {} }
  function tugAdminChooseSlot(u) { return chooseSlot(u); }
  window.addEventListener('message', onMessage);
  window.goSetupTug = goSetupTug; window.launchTug = launchTug; window.tugGoHome = tugGoHome; window.tugTeardown = teardown; window.tugOnShow = tugOnShow;
  window.tugHandleEvent = handleTugEvent; window.tugRemoveParticipant = tugRemoveParticipant; window.tugTeamOf = tugTeamOf; window.tugJoinTeam = tugJoinTeam;
  window.startTugRound = startTugRound; window.resetTug = resetTug; window.tugOpenKickModal = tugOpenKickModal; window.tugAdminChooseSlot = tugAdminChooseSlot; window.tugApi = api;
  window.tugLiveCommandHandlers = tugLiveCommandHandlers;
  if (typeof TST_GAME_REGISTRY === 'object' && TST_GAME_REGISTRY) { TST_GAME_REGISTRY[TAG] = { pageId: TAG, participantsVar: null, joinFn: null, handleFn: 'tugHandleEvent', name: 'شد الحبل' }; }
})();