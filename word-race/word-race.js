// ==================== WORD RACE STATE ====================
let wrApiKey = '';
let wrUser = '';
let wrKeyword = '';
let wrAcceptOverride = null;  // BATMISH: صيغة الجواب المقبولة أثناء الحدث (الكلمة الممنوعة/سباق السلسلة)
let wrWord = '';            // الجملة/الكلمة السرية اللي يختارها الستريمر
let wrGameStatus = 'waiting';
let wrParticipants = new Map();
let wrPendingFollowers = new Map();
let wrKickedDuringRound = new Set(); // uniqueIds مطرودين أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد
let wrWs = null;
let wrReconnectTimer = null;
let wrReconnectAttempts = 0;
let wrConnectedOnce = false;

function goSetupWordRace() { show('setup-wordrace'); }

// ==================== LAUNCH ====================
function launchWordRace() {
    wrApiKey = getTikTokApiKey();
  wrUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['wr'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['wr'];
  wrKeyword = document.getElementById('wr-kw').value.trim();
  wrWord    = document.getElementById('wr-word').value.trim();

  if (!homeHasActiveConnection() || !wrUser) return wrSetStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!wrKeyword) return wrSetStatus('err','⚠️ أدخل الكلمة المفتاحية');
  if (!wrWord)    return wrSetStatus('err','⚠️ أدخل الجملة أو الكلمة');

  scoreCurrentStreamer = wrUser;
  ownerRegisterActiveStreamer('wr', wrUser, gamePlatform['wr'], 'سباق الكلمات السريع');
  contestNoteActivity();
  liveCommandsBoot('wr', wrLiveCommandHandlers);

  wrSetStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-wr-launch').disabled = true;
  initWRDashboard();
  show('wordrace');
  homeRegisterGameListener('wr', wrHandleEvent);
  document.getElementById('btn-wr-launch').disabled = false;
  document.getElementById('wr-status').className = 'status-msg';
}

function wrSetStatus(type, msg) {
  const el = document.getElementById('wr-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== DASHBOARD INIT ====================
function initWRDashboard() {
  document.getElementById('wr-live-user').textContent = strongestStreamerBadgePrefix(wrUser) + '@' + wrUser;
  document.getElementById('wr-kw-show').textContent = wrKeyword;
  document.getElementById('wr-p-count').textContent = '0';
  document.getElementById('wr-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('wr-guesses-board').innerHTML = '<div class="empty"><div class="empty-icon">🏁</div><div class="empty-txt">اضغط "ابدأ الراوند" للبدء</div></div>';
  document.getElementById('wr-chat-list').innerHTML = '';
  document.getElementById('wr-word-box').style.display = 'none';
  wrParticipants.clear();
  wrPendingFollowers.clear();
  wrKickedDuringRound.clear();
  wrGameStatus = 'waiting';
  wrConnectedOnce = false;
  wrSetWRGameStatus('waiting');
  wrSetDot('connecting');
}

// ==================== WEBSOCKET ====================
function connectWrKick() {
  if (wrReconnectTimer) { clearTimeout(wrReconnectTimer); wrReconnectTimer = null; }
  if (wrWs) { try { wrWs.close(1000); } catch(e){} wrWs = null; }
  wrSetDot('connecting');
  const kickUser = (document.getElementById('wr-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); wrSetDot('off'); return; }
  wrWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; wrHandleEvent(evt); },
    () => { wrSetDot('on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      wrSetDot('off');
      if (gamePlatform['wr'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      wrReconnectAttempts++;
      if (wrReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      wrReconnectTimer = setTimeout(connectWrKick, 4000);
    }
  );
}

function connectWrYouTube() {
  if (wrReconnectTimer) { clearTimeout(wrReconnectTimer); wrReconnectTimer = null; }
  if (wrWs) { try { wrWs.close(1000); } catch(e){} wrWs = null; }
  wrSetDot('connecting');
  const ytUser = (document.getElementById('wr-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); wrSetDot('off'); return; }
  wrWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; wrHandleEvent(evt); },
    () => { wrSetDot('on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      wrSetDot('off');
      if (gamePlatform['wr'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      wrReconnectAttempts++;
      if (wrReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      wrReconnectTimer = setTimeout(connectWrYouTube, 6000);
    }
  );
}

function connectWrTwitch() {
  if (wrReconnectTimer) { clearTimeout(wrReconnectTimer); wrReconnectTimer = null; }
  if (wrWs) { try { wrWs.close(1000); } catch(e){} wrWs = null; }
  wrSetDot('connecting');
  wrWs = twitchOpenIRC(wrUser,
    (displayName, uniqueId, message) => wrHandleEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { wrSetDot('on'); toast('✅ متصل بشات تويتش: ' + wrUser); },
    (e) => {
      wrSetDot('off');
      if (gamePlatform['wr'] !== 'twitch') return;
      wrReconnectAttempts++;
      if (wrReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      wrReconnectTimer = setTimeout(connectWrTwitch, 4000);
    }
  );
}

function connectWRTikTok() {
  if (gamePlatform['wr'] === 'twitch') { connectWrTwitch(); return; }
  if (gamePlatform['wr'] === 'kick') { connectWrKick(); return; }
  if (gamePlatform['wr'] === 'youtube') { connectWrYouTube(); return; }
  wrDisconnectWS();
  wrSetDot('connecting');
  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const wrWsStatus = tiktokGameBridgeStatusHandler(wrSetDot, wrUser, toast);
  let wrWsSock = null;
  wrWsSock = wrWs = tiktokOpenWS(wrUser, '',
    (d) => {
      if (d && d.type === 'bridge_status') { wrWsStatus(d); return; }
      wrHandleEvent(d);
    },
    () => { wrSetDot('on'); wrReconnectAttempts = 0; connectWRTikTok._notLiveTries = 0; if (!wrConnectedOnce) { toast('✅ متصل ببث @' + wrUser); wrConnectedOnce = true; } },
    (e) => {
      if (!wrWsSock || wrWs !== wrWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { wrSetDot('off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      wrSetDot('off');
      if (e.code === 4404) {
        connectWRTikTok._notLiveTries = (connectWRTikTok._notLiveTries || 0) + 1;
        if (connectWRTikTok._notLiveTries <= 3) { wrReconnectTimer = setTimeout(connectWRTikTok, 4000 * connectWRTikTok._notLiveTries); return; }
        connectWRTikTok._notLiveTries = 0;
        toast('⚠️ الحساب @' + wrUser + ' مو شغال بث الآن');
      }
      else if (e.code === 4400) toast('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (e.code === 1000 || e.code === 4005) toast('📴 البث انتهى');
      else if (wrGameStatus !== 'finished' && wrReconnectAttempts < 10) {
        wrReconnectAttempts++;
        toast('🔄 الاتصال انقطع، إعادة المحاولة...');
        wrReconnectTimer = setTimeout(connectWRTikTok, 5000);
      }
    });
  if (!wrWsSock) { toast('❌ فشل الاتصال'); wrSetDot('off'); return; }
}

function wrDisconnectWS() {
  if (wrReconnectTimer) { clearTimeout(wrReconnectTimer); wrReconnectTimer = null; }
  if (wrWs) { try { wrWs.close(1000); } catch(e){} wrWs = null; }
}

// ==================== EVENT HANDLER ====================
function wrHandleEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = msg.comment || msg.content || msg.data?.comment || '';
      if (!text) return;
      if (handleAdminChatCommand('wr', text, user, { participantsMap: wrParticipants, joinFn: wrJoinParticipant })) return;
      wrAddChatMsg(user, text);

      if (wrGameStatus === 'waiting') {
        if (joinTextMatches(text, wrKeyword, 'wr', user)) wrJoinParticipant(user);
      } else if (wrGameStatus === 'active') {
        if (wrParticipants.has(user.uniqueId)) wrProcessGuess(user, text);
      }
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (wrPendingFollowers.has(user.uniqueId)) {
        wrPendingFollowers.delete(user.uniqueId);
        wrJoinParticipant(user);
      }
    }
  });
}

// ==================== PARTICIPANTS ====================
function wrJoinParticipant(user) {
  if (wrParticipants.has(user.uniqueId)) return;
  if (wrKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  if (!followGateAllows('wr', user)) {
    wrPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  wrParticipants.set(user.uniqueId, user);
  document.getElementById('wr-p-count').textContent = wrParticipants.size;
  announceDeveloperJoinIfApplicable(user);

  const container = document.getElementById('wr-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();

  const tag = buildParticipantChip(user, wrParticipants.size, 'wrtag-' + user.uniqueId);
  container.appendChild(tag);
  toast('👤 ' + user.nickname + ' انضم!');
  liveRoundsMirror('wr', wrParticipants);
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك) — لا يوجد حامل/دور بهذه
// اللعبة، فقط يشيله من القائمة.
function wrRemoveParticipant(uniqueId) {
  if (!wrParticipants.has(uniqueId)) return;
  wrParticipants.delete(uniqueId);
  document.getElementById('wr-p-count').textContent = wrParticipants.size;
  const tag = document.getElementById('wrtag-' + uniqueId);
  if (tag) tag.remove();
  liveRoundsMirror('wr', wrParticipants);
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function wrKickParticipant(uniqueId) {
  const __u = wrParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (wrGameStatus === 'active') wrKickedDuringRound.add(uniqueId);
  wrRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function wrOpenKickModal() {
  kickModalOpen('wr', wrParticipants, wrKickParticipant);
}

function wrForceWin(user) {
  if (wrGameStatus === 'finished') return;
  wrGameStatus = 'finished';
  wrSetWRGameStatus('finished');
  wrShowWinner(user);
}

const wrLiveCommandHandlers = {
  join(payload) {
    wrJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    wrRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = wrParticipants.get(payload.uniqueId);
    if (!user) return;
    wrForceWin(user);
  },
  forceWinSelf(payload) {
    let user = wrParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      wrJoinParticipant(user);
      user = wrParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    wrForceWin(user);
  }
};

// ==================== GAME LOGIC ====================
function wrProcessGuess(user, text) {
  if (wrGameStatus !== 'active') return;
  const isCorrect = normalize(text) === normalize(wrAcceptOverride || wrWord);
  wrAddGuessRow(user, text, isCorrect);

  if (isCorrect) {
    wrGameStatus = 'finished';
    wrSetWRGameStatus('finished');
    setTimeout(() => wrShowWinner(user), 600);
  }
}

function startWRRound() {
  if (wrGameStatus === 'active') return;
  if (wrParticipants.size === 0) { toast('⚠️ لا يوجد مشاركون'); return; }

  wrGameStatus = 'active';
  contestNoteRoundStarted('wr');
  // يمنع بقاء المطرودين بالراوند السابق مطرودين بالراوند الجديد
  wrKickedDuringRound.clear();
  document.getElementById('wr-guesses-board').innerHTML = '';
  document.getElementById('wr-word-box').style.display = 'block';
  document.getElementById('wr-word-display').textContent = wrWord;

  wrSetWRGameStatus('active');
  toast('🏁 الراوند بدأ! أول واحد يكتب الجملة صح يفوز!');
}

function resetWordRace() {
  if (!confirm('إعادة الضبط؟')) return;
  wrDisconnectWS();
  wrReconnectAttempts = 0;
  initWRDashboard();
  homeRegisterGameListener('wr', wrHandleEvent);
  toast('🔄 تم إعادة الضبط');
}

// ==================== UI ====================
function wrAddGuessRow(user, text, isCorrect) {
  const board = document.getElementById('wr-guesses-board');
  const empty = board.querySelector('.empty');
  if (empty) empty.remove();

  const row = document.createElement('div');
  row.className = 'wr-guess-row ' + (isCorrect ? 'correct' : 'wrong');
  const badge = isCorrect
    ? '<span class="wr-guess-badge correct">✅ صح!</span>'
    : '<span class="wr-guess-badge wrong">❌ خطأ</span>';
  row.innerHTML = avatarHTML(user,'guess-av') +
    `<div class="wr-guess-user">@${esc(user.nickname)}</div>
     <div class="wr-guess-text">${esc(text)}</div>${badge}`;
  board.appendChild(row);
  board.scrollTop = board.scrollHeight;
}

function wrShowWinner(user) {
  recordWin(user, 'سباق الكلمات السريع');
  document.getElementById('wrw-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('wrw-label').textContent = user.nickname + ' — كتب الجملة صحيحة أول واحد! 🎉';
  const wrap = document.getElementById('wrw-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🏁', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname||'?')[0])}</div>`;
  }
  show('wordrace-winner');
}

function wrSetWRGameStatus(s) {
  const strip = document.getElementById('wr-status-strip');
  const btn = document.getElementById('wr-btn-round');
  strip.className = 'status-strip ' + (s === 'active' ? 'active' : s === 'finished' ? 'finished' : 'waiting');
  updateScorePanelForRound(s === 'active');
  if (s === 'waiting') {
    strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في شات البث';
    btn.textContent = '▶ ابدأ الراوند'; btn.disabled = false;
  } else if (s === 'active') {
    strip.innerHTML = '🏁 الراوند شغال — اكتبوا الجملة بالضبط!';
    btn.textContent = '⏸ الراوند شغال...'; btn.disabled = true;
  } else if (s === 'finished') {
    strip.innerHTML = '🏆 انتهى الراوند!';
    btn.textContent = '▶ ابدأ راوند جديد'; btn.disabled = false;
  }
}

function wrSetDot(state) {
  const dot = document.getElementById('wr-dot');
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}

function wrAddChatMsg(user, text) {
  const list = document.getElementById('wr-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

// Load saved API key for word race setup