
// ==================== ELIMINATION VOTING STATE ====================
let evApiKey = '';
let evUser = '';
let evKeyword = '';
let evWs = null;
let evReconnectTimer = null;
let evConnectedOnce = false;
let evReconnectAttempts = 0;
let evGameStatus = 'waiting'; // waiting | active | finished
let evParticipants = new Map();     // uniqueId -> user (لاعبون أحياء فقط)
let evPendingFollowers = new Map();
let evKickedDuringRound = new Set();
let evPlayerNumbers = new Map();     // uniqueId -> رقم ثابت (نفس أسلوب الروليت)
let evNextPlayerNumber = 1;
let evVotes = new Map();             // targetUid -> عدد الأصوات بالجولة الحالية
let evVoterChoice = new Map();       // voterUid -> targetUid (آخر صوت له بهالجولة، صوت واحد فقط)
let evEliminatedOrder = [];          // [{uniqueId, nickname, round}] بترتيب الخروج
let evRoundNum = 0;
let evMaxPlayers = 12;
let evRoundTime = 25;
let evTieBreakMode = 'random';
let evCountdownInterval = null;
let evTimerPaused = false;
let evTimerRemaining = 0;
let evExtendedTieUids = null; // لو تفعّل وضع "تمديد" — قائمة uids المتعادلين المسموح التصويت عليهم فقط

// ==================== ELIMINATION VOTING NAV ====================
function goSetupEv() { show('setup-ev'); }

// مطابقة أسماء متسامحة: نفس normalize() العامة + توحيد الهاء/التاء المربوطة
// وحذف كل المسافات وعلامات الترقيم — حتى "أحمد!" أو "أحمد." أو "ا ح م د" تُطابق "أحمد"
function evNormalizeName(s) {
  return normalize(s).replace(/ه/g, 'ت').replace(/[\s\-_.,،!؟?]/g, '');
}

// ==================== ELIMINATION VOTING SETUP ====================
function launchEv() {
    evApiKey = getTikTokApiKey();
  evUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['ev'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['ev'];
  evKeyword = document.getElementById('ev-kw').value.trim();
  evMaxPlayers = Math.max(3, Math.min(40, parseInt(document.getElementById('ev-maxplayers').value, 10) || 12));
  evRoundTime  = Math.max(10, Math.min(120, parseInt(document.getElementById('ev-roundtime').value, 10) || 25));
  evTieBreakMode = document.getElementById('ev-tiebreak').value === 'extend' ? 'extend' : 'random';

  if (!homeHasActiveConnection() || !evUser) return setEvStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!evKeyword) return setEvStatus('err','⚠️ أدخل الكلمة المفتاحية');

  scoreCurrentStreamer = evUser;
  ownerRegisterActiveStreamer('ev', evUser, gamePlatform['ev'], 'التصويت بالإقصاء');
  contestNoteActivity();
  liveCommandsBoot('ev', evLiveCommandHandlers);
  setEvStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-ev-launch').disabled = true;
  initEvDashboard();
  show('ev');
  homeRegisterGameListener('ev', handleEvTikTokEvent);
  document.getElementById('btn-ev-launch').disabled = false;
  document.getElementById('ev-status').className = 'status-msg';
}

function setEvStatus(type, msg) {
  const el = document.getElementById('ev-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== ELIMINATION VOTING DASHBOARD INIT ====================
function initEvDashboard() {
  document.getElementById('ev-live-user').textContent = strongestStreamerBadgePrefix(evUser) + '@' + evUser;
  document.getElementById('ev-kw-show').textContent = evKeyword;
  document.getElementById('ev-p-count').textContent = '0';
  document.getElementById('ev-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('ev-chat-list').innerHTML = '';
  document.getElementById('ev-participants-overlay').style.display = '';
  document.getElementById('ev-round-wrap').style.display = 'none';
  document.getElementById('ev-grid').innerHTML = '';
  document.getElementById('ev-log-list').innerHTML = '<div class="empty" style="font-size:12px;color:var(--muted);">لسا ما صار إقصاء</div>';
  document.getElementById('ev-out-list').innerHTML = '<div class="empty" style="font-size:12px;color:var(--muted);">لا يوجد مُقصون بعد</div>';
  document.getElementById('ev-btn-round').disabled = false;
  document.getElementById('ev-btn-round').textContent = '▶ ابدأ اللعبة';

  if (evCountdownInterval) { clearInterval(evCountdownInterval); evCountdownInterval = null; }
  evParticipants.clear();
  evPendingFollowers.clear();
  evKickedDuringRound.clear();
  evPlayerNumbers.clear();
  evNextPlayerNumber = 1;
  evVotes.clear();
  evVoterChoice.clear();
  evEliminatedOrder = [];
  evRoundNum = 0;
  evTimerPaused = false;
  evExtendedTieUids = null;
  evGameStatus = 'waiting';
  setEvGameStatus('waiting');
  setDotById('ev-dot','connecting');
}

function setEvGameStatus(s) {
  evGameStatus = s;
  const strip = document.getElementById('ev-status-strip');
  strip.className = 'status-strip ' + s;
  if (s === 'waiting') strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في الشات';
  else if (s === 'active') strip.innerHTML = '🗳️ صوّتوا بالشات باسم اللاعب اللي تبونه يتقدّم!';
  else if (s === 'finished') strip.innerHTML = '🏆 انتهت اللعبة!';
}

// ==================== ELIMINATION VOTING TIKTOK/KICK/YOUTUBE/TWITCH ====================
function connectEvKick() {
  if (evReconnectTimer) { clearTimeout(evReconnectTimer); evReconnectTimer = null; }
  if (evWs) { try { evWs.close(1000); } catch(e){} evWs = null; }
  setDotById('ev-dot','connecting');
  const kickUser = (document.getElementById('ev-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); setDotById('ev-dot','off'); return; }
  evWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleEvTikTokEvent(evt); },
    () => { setDotById('ev-dot','on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      setDotById('ev-dot','off');
      if (gamePlatform['ev'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      evReconnectAttempts++;
      if (evReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      evReconnectTimer = setTimeout(connectEvKick, 4000);
    }
  );
}

function connectEvYouTube() {
  if (evReconnectTimer) { clearTimeout(evReconnectTimer); evReconnectTimer = null; }
  if (evWs) { try { evWs.close(1000); } catch(e){} evWs = null; }
  setDotById('ev-dot','connecting');
  const ytUser = (document.getElementById('ev-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); setDotById('ev-dot','off'); return; }
  evWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleEvTikTokEvent(evt); },
    () => { setDotById('ev-dot','on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      setDotById('ev-dot','off');
      if (gamePlatform['ev'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      evReconnectAttempts++;
      if (evReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      evReconnectTimer = setTimeout(connectEvYouTube, 6000);
    }
  );
}

function connectEvTwitch() {
  if (evReconnectTimer) { clearTimeout(evReconnectTimer); evReconnectTimer = null; }
  if (evWs) { try { evWs.close(1000); } catch(e){} evWs = null; }
  setDotById('ev-dot','connecting');
  evWs = twitchOpenIRC(evUser,
    (displayName, uniqueId, message) => handleEvTikTokEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { setDotById('ev-dot','on'); toast('✅ متصل بشات تويتش: ' + evUser); },
    (e) => {
      setDotById('ev-dot','off');
      if (gamePlatform['ev'] !== 'twitch') return;
      evReconnectAttempts++;
      if (evReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      evReconnectTimer = setTimeout(connectEvTwitch, 4000);
    }
  );
}

function connectEvTikTok() {
  if (gamePlatform['ev'] === 'twitch') { connectEvTwitch(); return; }
  if (gamePlatform['ev'] === 'kick') { connectEvKick(); return; }
  if (gamePlatform['ev'] === 'youtube') { connectEvYouTube(); return; }
  if (evReconnectTimer) { clearTimeout(evReconnectTimer); evReconnectTimer = null; }
  if (evWs) { try { evWs.close(1000); } catch(e){} evWs = null; }
  setDotById('ev-dot','connecting');

  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  let evClosedOnce = false;
  const evWsStatus = tiktokGameBridgeStatusHandler((s) => setDotById('ev-dot', s), evUser, toast);
  let evWsSock = null;
  evWsSock = evWs = tiktokOpenWS(evUser, '',
    (data) => {
      if (data && data.type === 'bridge_status') { evWsStatus(data); return; }
      handleEvTikTokEvent(data);
    },
    () => {
      setDotById('ev-dot','on');
      evReconnectAttempts = 0;
      connectEvTikTok._notLiveTries = 0;
      if (!evConnectedOnce) { toast('✅ متصل ببث @' + evUser); evConnectedOnce = true; }
    },
    (e) => {
      if (!evWsSock || evWs !== evWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { setDotById('ev-dot', 'off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      if (evClosedOnce) return;
      evClosedOnce = true;
      setDotById('ev-dot','off');
      if (e.code === 4404) {
        connectEvTikTok._notLiveTries = (connectEvTikTok._notLiveTries || 0) + 1;
        if (connectEvTikTok._notLiveTries <= 3) { evReconnectTimer = setTimeout(connectEvTikTok, 4000 * connectEvTikTok._notLiveTries); return; }
        connectEvTikTok._notLiveTries = 0;
        toast('⚠️ البث مو شغال');
      }
      else if (e.code === 4400) { toast('❌ يوزر البث غير صحيح — تأكد من كتابته'); }
      else if (evGameStatus !== 'finished') {
        evReconnectAttempts++;
        if (evReconnectAttempts <= 5) evReconnectTimer = setTimeout(connectEvTikTok, 5000);
        else toast('⚠️ تعذّر الاتصال — تأكد إن البث مفتوح');
      }
    });
  if (!evWsSock) { toast('❌ فشل الاتصال'); setDotById('ev-dot','off'); return; }
}

function handleEvTikTokEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      // ملاحظة: evJoinParticipant نفسها ترفض الانضمام لو evGameStatus !== 'waiting'
      // (التصويت بالإقصاء لا يدعم انضماماً متأخراً بمنطقه الأساسي) — أمر
      // "دخول" الإداري هنا يعمل فقط أثناء الانتظار، تماماً كالمتابعين العاديين.
      if (handleAdminChatCommand('ev', text, user, { participantsMap: evParticipants, joinFn: evJoinParticipant })) return;

      if (evGameStatus === 'waiting') {
        if (joinTextMatches(text, evKeyword, 'ev', user)) evJoinParticipant(user);
      } else if (evGameStatus === 'active') {
        evProcessVote(user, text);
      }

      addEvChatMsg(user, text);
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (evPendingFollowers.has(user.uniqueId)) {
        evPendingFollowers.delete(user.uniqueId);
        evJoinParticipant(user);
      }
    }
  });
}

// ==================== ELIMINATION VOTING JOIN/LEAVE ====================
function evJoinParticipant(user) {
  if (evParticipants.has(user.uniqueId)) return;
  if (evKickedDuringRound.has(user.uniqueId)) return;
  if (evGameStatus !== 'waiting') return; // ما يقدر ينضم كلاعب بعد ما اللعبة تبدأ
  if (evParticipants.size >= evMaxPlayers) { toastFast('⚠️ اللعبة مكتملة — أقصى عدد لاعبين ' + evMaxPlayers); return; }
  if (!followGateAllows('ev', user)) {
    evPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل اللعبة!');
    return;
  }
  evParticipants.set(user.uniqueId, user);
  const playerNumber = evNextPlayerNumber++;
  evPlayerNumbers.set(user.uniqueId, playerNumber);
  document.getElementById('ev-p-count').textContent = evParticipants.size;
  announceDeveloperJoinIfApplicable(user);
  const container = document.getElementById('ev-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();
  const tag = buildParticipantChip(user, playerNumber, 'ev-tag-' + user.uniqueId);
  container.appendChild(tag);
  toastFast('👤 ' + user.nickname + ' انضم! (رقمه: ' + playerNumber + ')');
  liveRoundsMirror('ev', evParticipants);
}

function evRemoveParticipant(uniqueId) {
  if (!evParticipants.has(uniqueId)) return;
  evParticipants.delete(uniqueId);
  evPlayerNumbers.delete(uniqueId);
  evVotes.delete(uniqueId);
  document.getElementById('ev-p-count').textContent = evParticipants.size;
  const tag = document.getElementById('ev-tag-' + uniqueId);
  if (tag) tag.remove();
  const card = document.getElementById('ev-card-' + uniqueId);
  if (card) card.remove();
  liveRoundsMirror('ev', evParticipants);
  if (evGameStatus === 'active') evCheckForWinner();
}

function evKickParticipant(uniqueId) {
  if (evGameStatus === 'active') evKickedDuringRound.add(uniqueId);
  evRemoveParticipant(uniqueId);
  toast('🚫 تم طرد اللاعب');
}

function evOpenKickModal() {
  kickModalOpen('ev', evParticipants, evKickParticipant);
}

const evLiveCommandHandlers = {
  join(payload) {
    evJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    evRemoveParticipant(payload.uniqueId);
  }
};

// ==================== ELIMINATION VOTING VOTE PROCESSING ====================
// صوت واحد فقط لكل مستخدم شات بكل جولة — يعتمد آخر صوت له فقط (لو صوّت أكثر
// من مرة نطرح صوته القديم من هدفه السابق ونضيفه للهدف الجديد).
function evProcessVote(user, text) {
  if (evTimerPaused) return; // المؤقت متوقف مؤقتاً — التصويت معلّق
  const eligibleUids = evExtendedTieUids || Array.from(evParticipants.keys());

  let targetUid = null;
  // أولاً نحاول مطابقة رقم اللاعب (نفس رقم البطاقة المعروض) — لو الرسالة رقم صريح
  const numMatch = text.trim().match(/^\d{1,4}$/);
  if (numMatch) {
    const num = parseInt(numMatch[0], 10);
    for (const uid of eligibleUids) {
      if (!evParticipants.has(uid)) continue;
      if (evPlayerNumbers.get(uid) === num) { targetUid = uid; break; }
    }
  }
  // لو ما كان رقم أو ما طابق رقم لاعب، نجرّب مطابقة الاسم كالمعتاد
  if (!targetUid) {
    const normalizedVote = evNormalizeName(text);
    if (!normalizedVote) return;
    for (const uid of eligibleUids) {
      if (!evParticipants.has(uid)) continue;
      const candidate = evParticipants.get(uid);
      if (evNormalizeName(candidate.nickname || candidate.uniqueId) === normalizedVote) { targetUid = uid; break; }
    }
  }
  if (!targetUid) return; // ما يطابق اسم أو رقم أي لاعب حالي مؤهّل للتصويت عليه
  if (targetUid === user.uniqueId) return; // ما يصوّت لنفسه (لو كان هو نفسه لاعب مشارك)

  const prevChoice = evVoterChoice.get(user.uniqueId);
  if (prevChoice === targetUid) return; // نفس الصوت السابق بالضبط — ما يغيّر شي
  if (prevChoice) {
    evVotes.set(prevChoice, Math.max(0, (evVotes.get(prevChoice) || 0) - 1));
    evUpdateCardVoteUI(prevChoice);
  }
  evVoterChoice.set(user.uniqueId, targetUid);
  evVotes.set(targetUid, (evVotes.get(targetUid) || 0) + 1);
  evUpdateCardVoteUI(targetUid, true);
  evHighlightLowest();
}

function evUpdateCardVoteUI(uid, bump) {
  const el = document.getElementById('ev-votes-' + uid);
  if (!el) return;
  el.textContent = evVotes.get(uid) || 0;
  if (bump) {
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
}

function evHighlightLowest() {
  const cards = document.querySelectorAll('.ev-card:not(.eliminated)');
  if (!cards.length) return;
  let min = Infinity;
  evParticipants.forEach((u, uid) => { min = Math.min(min, evVotes.get(uid) || 0); });
  cards.forEach(card => {
    const uid = card.id.replace('ev-card-', '');
    card.classList.toggle('lowest', (evVotes.get(uid) || 0) === min);
  });
}

// ==================== ELIMINATION VOTING GRID RENDERING ====================
function evRenderGrid() {
  const grid = document.getElementById('ev-grid');
  grid.innerHTML = '';
  evParticipants.forEach((user, uid) => {
    const card = document.createElement('div');
    card.className = 'ev-card';
    card.id = 'ev-card-' + uid;
    const numwrap = document.createElement('div');
    numwrap.className = 'ev-card-numwrap';
    // عنصر DOM حقيقي (مو outerHTML) — عشان إطار الأفتار (framesApplyToChip
    // غير متزامن) يقدر يضيف حلقة الإطار له بعد ما يتعلق فعلاً بالمستند.
    numwrap.appendChild(buildParticipantChip(user, evPlayerNumbers.get(uid) || 0, null));
    const votesSpan = document.createElement('span');
    votesSpan.className = 'ev-card-votes';
    votesSpan.id = 'ev-votes-' + uid;
    votesSpan.textContent = '0';
    numwrap.appendChild(votesSpan);
    card.appendChild(numwrap);
    grid.appendChild(card);
  });
}

// ==================== ELIMINATION VOTING ROUND CONTROL ====================
function startEvRound() {
  if (evGameStatus === 'active') return;
  if (evParticipants.size < 2) { toast('⚠️ تحتاج لاعبين اثنين على الأقل'); return; }
  evGameStatus = 'active';
  setEvGameStatus('active');
  document.getElementById('ev-btn-round').disabled = true;
  document.getElementById('ev-btn-round').textContent = '⏸ اللعبة شغالة...';
  document.getElementById('ev-participants-overlay').style.display = 'none';
  document.getElementById('ev-round-wrap').style.display = 'flex';
  evRenderGrid();
  contestNoteRoundStarted('ev');
  toast('🗳️ اللعبة بدأت! صوّتوا بالشات باسم اللاعب اللي تبونه يتقدّم');
  evStartNewVotingRound(evRoundTime);
}

function evStartNewVotingRound(duration) {
  evRoundNum++;
  evVotes.clear();
  evVoterChoice.clear();
  evExtendedTieUids = null;
  evParticipants.forEach((u, uid) => { evVotes.set(uid, 0); evUpdateCardVoteUI(uid); });
  document.querySelectorAll('.ev-card').forEach(c => c.classList.remove('lowest'));
  evRunTimer(duration);
}

function evRunTimer(duration) {
  if (evCountdownInterval) { clearInterval(evCountdownInterval); evCountdownInterval = null; }
  evTimerPaused = false;
  document.getElementById('ev-btn-pause').textContent = '⏸ إيقاف المؤقت';
  document.getElementById('ev-timer-wrap').style.display = 'block';
  evTimerRemaining = duration;
  evUpdateEvTimerUI(evTimerRemaining, duration);
  evCountdownInterval = setInterval(() => {
    if (evTimerPaused) return;
    evTimerRemaining -= 0.1;
    if (evTimerRemaining <= 0) {
      clearInterval(evCountdownInterval);
      evCountdownInterval = null;
      evUpdateEvTimerUI(0, duration);
      evResolveRoundEnd();
      return;
    }
    evUpdateEvTimerUI(evTimerRemaining, duration);
  }, 100);
}

function evUpdateEvTimerUI(remaining, total) {
  const circumference = 238.76;
  const fraction = Math.max(0, remaining / total);
  const offset = circumference * (1 - fraction);
  const circle = document.getElementById('ev-circle');
  const numEl = document.getElementById('ev-timer-num');
  circle.style.strokeDashoffset = offset;
  if (fraction > 0.5) circle.style.stroke = 'var(--green)';
  else if (fraction > 0.25) circle.style.stroke = 'var(--gold)';
  else circle.style.stroke = 'var(--red)';
  numEl.textContent = Math.ceil(remaining);
}

function evTogglePauseTimer() {
  if (evGameStatus !== 'active') return;
  evTimerPaused = !evTimerPaused;
  document.getElementById('ev-btn-pause').textContent = evTimerPaused ? '▶ استئناف المؤقت' : '⏸ إيقاف المؤقت';
  toastFast(evTimerPaused ? '⏸ تم إيقاف المؤقت' : '▶ تم استئناف المؤقت');
}

function evSkipRound() {
  if (evGameStatus !== 'active') return;
  if (evCountdownInterval) { clearInterval(evCountdownInterval); evCountdownInterval = null; }
  evResolveRoundEnd();
}

function evResolveRoundEnd() {
  if (evGameStatus !== 'active') return;
  const alive = Array.from(evParticipants.keys());
  if (alive.length < 2) { evCheckForWinner(); return; }

  // لو هذي جولة تمديد (بعد تعادل)، المقارنة تنحصر فقط على اللاعبين
  // المتعادلين أصلاً — الباقي غير مؤهل للإقصاء بهذه الجولة الممددة أصلاً
  const contenders = evExtendedTieUids ? evExtendedTieUids.filter(uid => evParticipants.has(uid)) : alive;
  let min = Infinity;
  contenders.forEach(uid => { min = Math.min(min, evVotes.get(uid) || 0); });
  const lowestUids = contenders.filter(uid => (evVotes.get(uid) || 0) === min);

  if (lowestUids.length > 1) {
    if (evTieBreakMode === 'extend' && evExtendedTieUids === null) {
      // تمديد 10 ثوانٍ إضافية — التصويت ينحصر على المتعادلين فقط بهذه الجولة الممددة
      evExtendedTieUids = lowestUids;
      evVotes.clear();
      evVoterChoice.clear();
      lowestUids.forEach(uid => evVotes.set(uid, 0));
      document.querySelectorAll('.ev-card').forEach(c => c.classList.remove('lowest'));
      toast('⏱️ تعادل! تمديد 10 ثوانٍ للتصويت على المتعادلين فقط');
      evRunTimer(10);
      return;
    }
    // قرعة عشوائية بين المتعادلين (أو انتهت جولة التمديد الإضافية بتعادل مستمر)
    const idx = Math.floor(Math.random() * lowestUids.length);
    evEliminateUid(lowestUids[idx], true);
  } else {
    evEliminateUid(lowestUids[0], false);
  }

  evExtendedTieUids = null;
  if (!evCheckForWinner()) {
    setTimeout(() => evStartNewVotingRound(evRoundTime), 2200);
  }
}

function evEliminateUid(uid, wasTieBreak) {
  const user = evParticipants.get(uid);
  if (!user) return;
  const nickname = user.nickname || user.uniqueId;
  const votes = evVotes.get(uid) || 0;

  const card = document.getElementById('ev-card-' + uid);
  if (card) { fxEliminate(card); card.classList.add('eliminated'); }

  evEliminatedOrder.push({ uniqueId: uid, nickname, round: evRoundNum });
  evAddLogItem(nickname, votes, wasTieBreak);
  evAddOutItem(nickname, evEliminatedOrder.length);

  evParticipants.delete(uid);
  evPlayerNumbers.delete(uid);
  evVotes.delete(uid);
  document.getElementById('ev-p-count').textContent = evParticipants.size;
  const tag = document.getElementById('ev-tag-' + uid);
  if (tag) tag.remove();

  toast('🚫 ' + nickname + ' أُقصي بأقل الأصوات (' + votes + ' صوت)' + (wasTieBreak ? ' — بالقرعة' : ''));
}

function evAddLogItem(nickname, votes, wasTieBreak) {
  const list = document.getElementById('ev-log-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'ev-log-item';
  item.innerHTML = '🚫 <span>الجولة ' + evRoundNum + ': ' + esc(nickname) + ' أُقصي بـ' + votes + ' صوت' + (wasTieBreak ? ' (قرعة)' : '') + '</span>';
  list.prepend(item);
}

function evAddOutItem(nickname, rank) {
  const list = document.getElementById('ev-out-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'ev-out-item';
  item.innerHTML = '<span class="ev-out-rank">#' + rank + '</span> <span>' + esc(nickname) + '</span>';
  list.prepend(item);
}

function evCheckForWinner() {
  if (evParticipants.size === 1) {
    if (evCountdownInterval) { clearInterval(evCountdownInterval); evCountdownInterval = null; }
    const winnerUid = Array.from(evParticipants.keys())[0];
    const winnerUser = evParticipants.get(winnerUid);
    evFinishGame(winnerUser);
    return true;
  }
  if (evParticipants.size === 0) {
    evGameStatus = 'finished';
    setEvGameStatus('finished');
    return true;
  }
  return false;
}

function evFinishGame(winnerUser) {
  evGameStatus = 'finished';
  setEvGameStatus('finished');
  document.getElementById('ev-btn-round').disabled = true;
  document.getElementById('ev-btn-round').textContent = '🏆 انتهت اللعبة';
  if (winnerUser) {
    recordWin(winnerUser, 'التصويت بالإقصاء');
    setTimeout(() => evShowWinner(winnerUser), 1200);
  }
}

function evShowWinner(user) {
  document.getElementById('ev-w-name').textContent = user.nickname || user.uniqueId;
  const wrap = document.getElementById('ev-w-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🏆', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname || '?')[0])}</div>`;
  }
  show('ev-winner');
}

function resetEv() {
  initEvDashboard();
  toast('🔄 تم إعادة ضبط اللعبة بالكامل');
}

// ==================== ELIMINATION VOTING CHAT LOG ====================
function addEvChatMsg(user, text) {
  const list = document.getElementById('ev-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}
