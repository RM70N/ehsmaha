/* ===== إكس أو: ربط الإطار المستقل (xo.html) بالموقع: شات/متابعة/فوز/إدارة ===== */
/* متغيرات مرآة بأسماء اللعبة (تقرؤها أنظمة الموقع المشتركة عند الحاجة) */
var xoUser = '', xoKeyword = '', xoTurnSec = 20, xoLotAfter3 = true;
var xoGameStatus = 'waiting';                  // waiting -> active -> finished (مرآة لحالة الإطار)
var xoParticipants = new Map();                // uniqueId -> user (لاعبو البطولة الحالية، مرآة)
(function () {
  'use strict';
  var TAG = 'xo', dead = false, ready = false, queue = [], statusTimer = null, setupTimer = null, pendingCfg = null, siteUsers = new Map(), lastState = null;
  function $(id) { return document.getElementById(id); }
  function frame() { return $('xo-frame'); }
  function api() { if (dead) return null; try { var w = frame().contentWindow; return w && w.EhsemhaXO; } catch (e) { return null; } }
  function setStatus(kind, msg) { var n = $('xo-status'); if (!n) return; n.className = 'status-msg ' + (kind || ''); n.textContent = msg || ''; }
  function proxied(u) { if (!u) return ''; try { return (typeof avatarProxyUrl === 'function') ? avatarProxyUrl(u) : u; } catch (e) { return u; } }
  function plat() { try { return (typeof gamePlatform === 'object' && gamePlatform[TAG]) || 'tiktok'; } catch (e) { return 'tiktok'; } }
  function remember(u) { if (u && u.uniqueId) { siteUsers.set(String(u.uniqueId), u); if (siteUsers.size > 3000) siteUsers.delete(siteUsers.keys().next().value); } }
  function siteUser(u) {
    var uid = String((u && (u.uniqueId != null ? u.uniqueId : u.uid)) || '');
    var s = siteUsers.get(uid) || {};
    return Object.assign({}, s, { uniqueId: uid, nickname: (u && u.nickname) || s.nickname || uid, avatar: s.avatar || (u && u.avatar) || '', isFollower: !!((u && u.isFollower) || s.isFollower) });
  }
  function toXo(u) { return { uniqueId: u.uniqueId, nickname: u.nickname || u.rawUniqueId || u.uniqueId, avatar: proxied(u.avatar), isFollower: !!u.isFollower, followKnown: u.followKnown }; }
  function connState() { try { var o = (typeof homeConnOverall === 'function') ? homeConnOverall() : 'connected'; if (o === 'connected') return 'connected'; if (o === 'connecting' || o === 'reconnecting') return 'reconnecting'; return 'disconnected'; } catch (e) { return 'connected'; } }
  function foldDigits(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); }).trim(); }
  /* نفس تحقق الإطار: الكلمة إلزامية وليست رمزاً فقط (الرقم مسموح) */
  function validateKeyword(kw) {
    kw = String(kw || '').trim();
    if (!kw) return '⚠️ أدخل الكلمة المفتاحية للانضمام';
    var stripped = kw.replace(/[\s\-_.,،!؟?]/g, '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '');
    if (!stripped) return '⚠️ الكلمة المفتاحية لا يمكن أن تكون رموزاً فقط';
    return null;
  }
  function linkStateRender() {
    var n = $('xo-link-state'), t = $('xo-link-state-t'); if (!n || !t) return;
    var cs = connState(), ok = false;
    try { ok = (typeof homeHasActiveConnection === 'function') ? !!homeHasActiveConnection() : true; } catch (e) { ok = true; }
    n.className = 'xo-link-state ' + (ok && cs === 'connected' ? 'on' : 'off');
    t.textContent = ok ? (cs === 'connected' ? 'الشات متصل' : (cs === 'reconnecting' ? 'جارٍ إعادة الاتصال' : 'الشات غير متصل')) : 'غير مربوط: اربط بثك من الصفحة الرئيسية (ابدأ بثاً سريعاً)';
  }
  function syncState() {
    var a = api(); if (!a) return null;
    try {
      var s = a.getState(); lastState = s;
      xoGameStatus = s.phase === 'active' || s.phase === 'intro' || s.phase === 'result' || s.phase === 'stage' ? 'active' : (s.phase === 'finished' ? 'finished' : 'waiting');
      xoParticipants = new Map(s.players.map(function (id) { return [id, siteUser({ uniqueId: id })]; }));
      return s;
    } catch (e) { return null; }
  }
  function relay(ev) {
    var a = api();
    if (ready && a) { try { a.receiveEvent(ev); } catch (e) { console.error('[xo]', e); } }
    else if (queue.length < 200) queue.push(ev);
  }
  function xoHandleEvent(d) {
    var msgs = (d && d.messages) || (d && d.type ? [d] : []);
    for (var i = 0; i < msgs.length; i++) {
      var m = msgs[i], t = m.type || m.event;
      if (t === 'WebcastChatMessage' || t === 'chat' || t === 'comment') {
        var u = extractUser(m), txt = String(m.comment || m.content || (m.data && m.data.comment) || '').trim();
        if (!txt || !u || !u.uniqueId) continue;
        remember(u);
        relay({ type: 'chat', uniqueId: u.uniqueId, nickname: u.nickname || u.rawUniqueId || u.uniqueId, avatar: proxied(u.avatar), comment: txt, isFollower: !!u.isFollower, followKnown: u.followKnown, msgId: m.msgId || m.eventId || m.id || (m.data && (m.data.msgId || m.data.eventId)) || null });
      } else if (t === 'WebcastSocialMessage' || t === 'follow' || t === 'social') {
        var f = extractUser(m); if (!f || !f.uniqueId) continue;
        f.isFollower = true; remember(f);
        relay({ type: 'follow', uniqueId: f.uniqueId, nickname: f.nickname, avatar: proxied(f.avatar), isFollower: true });
      }
    }
  }
  function chooseSlot(u) {
    var a = api(); if (!a) return false;
    var st = a.has(u.uniqueId); if (st) return true;
    remember(u); a.join(toXo(u)); syncState();
    return !!a.has(u.uniqueId);
  }
  function adminBindings() {
    syncState();
    var all = new Map(); (api() ? api().members() : []).forEach(function (id) { all.set(id, siteUser({ uniqueId: id })); });
    return { participantsMap: { has: function (uid) { return all.has(uid); }, get: function (uid) { return all.get(uid); }, keys: function () { return all.keys(); }, size: all.size }, joinFn: null, chooseSlotFn: chooseSlot };
  }
  var HOOKS = {
    followGate: function (u) { try { return followGateAllows(TAG, siteUser(u)); } catch (e) { return true; } },
    lateJoinGate: function (u) { try { return (typeof lateJoinGate !== 'function') || lateJoinGate(TAG, siteUser(u)); } catch (e) { return true; } },
    matchKeyword: function (text, kw, u) { try { return (typeof joinTextMatches === 'function') ? !!joinTextMatches(text, kw, TAG, siteUser(u)) : undefined; } catch (e) { return undefined; } },
    adminCommand: function (text, u) { try { return !!(typeof handleAdminChatCommand === 'function' && handleAdminChatCommand(TAG, text, siteUser(u), adminBindings())); } catch (e) { return false; } },
    onJoin: function (u) { try { announceDeveloperJoinIfApplicable(siteUser(u)); } catch (e) {} syncState(); try { liveRoundsMirror(TAG, xoParticipants); } catch (e) {} },
    onRoundEnd: function () { syncState(); try { if (typeof contestNoteActivity === 'function') contestNoteActivity(); } catch (e) {} },
    onWin: function (u) { try { recordWin(siteUser(u), 'إكس أو'); } catch (e) {} },   // البطل النهائي فقط، ومرة واحدة
    onStatus: function () { syncState(); }
  };
  function onFrameLoad() {
    var a = api(); if (!a) return; ready = true;
    var cs = connState();
    try { a.setHooks(HOOKS); a.setLinkStatus(cs === 'connected', cs === 'connected' ? 'الشات متصل' : 'الشات غير متصل'); } catch (e) {}
    if (pendingCfg) { var ok = false; try { ok = a.open(pendingCfg); } catch (e) {} pendingCfg = null; if (!ok) setStatus('err', '⚠️ تعذّر فتح اللعبة'); }
    var q = queue.splice(0); q.forEach(function (ev) { try { a.receiveEvent(ev); } catch (e) {} });
    if (statusTimer) clearInterval(statusTimer); /* أداء: لا نترك مؤقّتاً سابقاً يتيماً إن أُعيد تحميل الإطار دون تفكيك (كان يتراكم مؤقّت لكل إطلاق) */
    statusTimer = setInterval(function () {
      var b = api(); if (!b) return;
      var c = connState(); try { b.setLinkStatus(c === 'connected', c === 'connected' ? 'الشات متصل' : 'الشات غير متصل'); } catch (e) {}
      var dot = $('xo-live-dot'); if (dot) dot.className = 'dot' + (c === 'connected' ? '' : (c === 'reconnecting' ? ' connecting' : ' off'));
      syncState();
    }, 1500);
  }
  function onMessage(e) {
    var d = e.data; if (!d || d.source !== 'ehsemha-xo') return;
    try { if (e.source !== frame().contentWindow) return; } catch (x) { return; }
    if (d.type === 'home') { xoGoHome(); return; }
    if (d.type === 'setup') { teardown(); show('setup-xo'); return; }
    if (d.type === 'start' && typeof contestNoteRoundStarted === 'function') { try { contestNoteRoundStarted(TAG); } catch (x) {} }
    if (d.type === 'finish' && typeof contestNoteActivity === 'function') { try { contestNoteActivity(); } catch (x) {} }
    syncState();
  }
  function goSetupXo() {
    show('setup-xo'); linkStateRender();
    if (setupTimer) clearInterval(setupTimer);
    setupTimer = setInterval(linkStateRender, 1500);
  }
  function launchXo() {
    xoUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
    try { gamePlatform[TAG] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform[TAG]; } catch (e) {}
    xoKeyword = ($('xo-join-kw').value || '').trim();
    var n = parseInt($('xo-turn-sec').value, 10); if (isNaN(n)) n = 20; xoTurnSec = Math.max(10, Math.min(60, n)); $('xo-turn-sec').value = xoTurnSec;
    xoLotAfter3 = !!$('xo-opt-lot').checked;
    if (typeof homeHasActiveConnection === 'function' && (!homeHasActiveConnection() || !xoUser)) { setStatus('err', '⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)'); return; }
    var err = validateKeyword(xoKeyword);
    if (err) { setStatus('err', err); return; }
    pendingCfg = { mode: 'link', kw: xoKeyword, turnSec: xoTurnSec, lotAfter3: xoLotAfter3 };
    try { scoreCurrentStreamer = xoUser; } catch (e) {}
    try { ownerRegisterActiveStreamer(TAG, xoUser, plat(), 'إكس أو'); } catch (e) {}
    try { contestNoteActivity(); } catch (e) {}
    try { liveCommandsBoot(TAG, xoLiveCommandHandlers); } catch (e) {}
    var lu = $('xo-live-user'); if (lu) lu.textContent = '@' + xoUser;
    if (setupTimer) { clearInterval(setupTimer); setupTimer = null; }
    dead = false; ready = false; queue = []; siteUsers.clear(); xoParticipants = new Map(); xoGameStatus = 'waiting';
    var f = frame(); f.onload = onFrameLoad; f.src = '/xo.html?embed=1&v=1';
    show(TAG);
    try { homeRegisterGameListener(TAG, xoHandleEvent); } catch (e) {}
    setStatus('', '');
  }
  function teardown() {
    try { homeUnregisterGameListener(TAG); } catch (e) {}
    var a0 = api(); dead = true;
    if (statusTimer) { clearInterval(statusTimer); statusTimer = null; }
    if (a0) { try { a0.destroy(); } catch (e) {} }
    ready = false; queue = []; pendingCfg = null;
    var f = frame(); if (f) { f.onload = null; f.src = 'about:blank'; }
    xoGameStatus = 'waiting'; xoParticipants = new Map();
  }
  function xoGoHome() { teardown(); if (typeof goHome === 'function') goHome(); else show('home'); }
  /* مغادرة صفحة اللعبة بأي طريقة (غير الأزرار): تنظيف الإطار والمؤقّتات */
  function xoOnShow(page) {
    if (page !== 'setup-xo' && setupTimer) { clearInterval(setupTimer); setupTimer = null; }
    if (page !== TAG && (ready || statusTimer || (frame() && frame().src && !/about:blank$/.test(frame().src)))) teardown();
  }
  var xoLiveCommandHandlers = {
    join: function (p) { chooseSlot(liveCommandBuildSyntheticUser(p)); },
    leave: function (p) { var a = api(); if (a) a.removePlayer(String(p.uniqueId)); syncState(); },
    forceWinOther: function (p) { var a = api(); if (a) a.forceWin(String(p.uniqueId)); },
    forceWinSelf: function (p) { var a = api(); if (!a) return; var uid = String(p.uniqueId); if (!a.has(uid)) chooseSlot(liveCommandBuildSyntheticUser(p)); a.forceWin(uid); }
  };
  function xoRemoveParticipant(uid) { var a = api(); if (a) a.removePlayer(String(uid)); syncState(); }
  function xoOpenKickModal() { syncState(); try { kickModalOpen(TAG, xoParticipants, xoRemoveParticipant); } catch (e) {} }
  function startXo() { var a = api(); return a ? a.start() : false; }
  function resetXo() { var a = api(); if (a) a.reset(); syncState(); }
  /* نلفّ show() مرة واحدة لتنظيف الإطار عند أي تنقّل، بدل تعديل الدالة الأصلية */
  if (typeof window.show === 'function' && !window.show.__xoWrapped) {
    var origShow = window.show;
    window.show = function (page) { var r = origShow.apply(this, arguments); try { xoOnShow(page); } catch (e) {} return r; };
    window.show.__xoWrapped = true;
  }
  window.addEventListener('message', onMessage);
  window.goSetupXo = goSetupXo; window.launchXo = launchXo; window.xoGoHome = xoGoHome; window.xoTeardown = teardown; window.xoOnShow = xoOnShow;
  window.xoHandleEvent = xoHandleEvent; window.xoRemoveParticipant = xoRemoveParticipant; window.xoOpenKickModal = xoOpenKickModal;
  window.startXo = startXo; window.resetXo = resetXo; window.xoApi = api; window.xoLiveCommandHandlers = xoLiveCommandHandlers;
  if (typeof TST_GAME_REGISTRY === 'object' && TST_GAME_REGISTRY) { TST_GAME_REGISTRY[TAG] = { pageId: TAG, participantsVar: null, joinFn: null, handleFn: 'xoHandleEvent', name: 'إكس أو' }; }
})();