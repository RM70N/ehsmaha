
// ==================== REVERSE WORD STATE ====================
let rwApiKey = '';
let rwUser = '';
let rwKeyword = '';
let rwWord = '';         // الكلمة الأصلية
let rwDoubleRev = false;   // BATMISH: العكس المزدوج — الجواب الصحيح هو الكلمة الأصلية (عكس العكس)
let rwWinInfo = null;      // BATMISH: كلمة/جواب الفائز وقت الفوز
let rwAnswer = '';       // العكس الصحيح
let rwGameStatus = 'waiting';
let rwParticipants = new Map();
let rwPendingFollowers = new Map();
let rwKicked = new Set();
let rwKickedDuringRound = new Set(); // uniqueIds مطرودين من الستريمر أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد (منفصل عن rwKicked الخاص باستنفاد المحاولات)
let rwWs = null;
let rwReconnectTimer = null;
let rwConnectedOnce = false;
let rwReconnectAttempts = 0;
let RW_MAX_ATTEMPTS = 0;              // overridden per-round from moderator settings; 0 = بدون حد (الوضع الأصلي)
let rwAttempts = new Map();           // uniqueId -> عدد المحاولات المستخدمة (يُفعّل فقط إذا RW_MAX_ATTEMPTS > 0)
let RW_TIMER_SECONDS = 0;             // overridden per-round; 0 = بدون وقت (الوضع الأصلي)
let rwTimeLeft = 0;
let rwTimerInterval = null;
let rwLuckyEnabled = false;           // مود إضافي: لاعب محظوظ عشوائي يأخذ محاولة إضافية
let rwLuckyUid = null;
let rwSpeedBonusEnabled = false;      // مود إضافي: نقطتان دائماً للفائز بدل نقطة

function goSetupReverseWord() { show('setup-reverseword'); modInitAdvancedSection('reverseword'); }

// ==================== REVERSE HELPER ====================
function reverseArabicWord(str) {
  // Reverse the characters of the string properly (handles Arabic correctly)
  return [...str.trim()].reverse().join('');
}

// ==================== LAUNCH ====================
function launchReverseWord() {
    rwApiKey = getTikTokApiKey();
  rwUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['rw'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['rw'];
  rwKeyword = document.getElementById('rw-kw').value.trim();
  rwWord    = document.getElementById('rw-word').value.trim();

  if (!homeHasActiveConnection() || !rwUser) return rwSetStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!rwKeyword)  return rwSetStatus('err','⚠️ أدخل الكلمة المفتاحية');
  if (!rwWord)     return rwSetStatus('err','⚠️ أدخل الكلمة التي يجب عكسها');

  rwAnswer = reverseArabicWord(rwWord);

  scoreCurrentStreamer = rwUser;
  ownerRegisterActiveStreamer('rw', rwUser, gamePlatform['rw'], 'عكس الكلمة');
  contestNoteActivity();
  liveCommandsBoot('rw', rwLiveCommandHandlers);

  rwSetStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-rw-launch').disabled = true;
  initRWDashboard();
  show('reverseword');
  homeRegisterGameListener('rw', rwHandleEvent);
  document.getElementById('btn-rw-launch').disabled = false;
  document.getElementById('rw-status').className = 'status-msg';
}

function rwSetStatus(type, msg) {
  const el = document.getElementById('rw-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== DASHBOARD INIT ====================
function initRWDashboard() {
  document.getElementById('rw-live-user').textContent = strongestStreamerBadgePrefix(rwUser) + '@' + rwUser;
  document.getElementById('rw-kw-show').textContent = rwKeyword;
  document.getElementById('rw-p-count').textContent = '0';
  document.getElementById('rw-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('rw-guesses-board').innerHTML = '<div class="empty"><div class="empty-icon">🔁</div><div class="empty-txt">اضغط "ابدأ الراوند" للبدء</div></div>';
  document.getElementById('rw-chat-list').innerHTML = '';
  document.getElementById('rw-word-box').style.display = 'none';
  document.getElementById('rw-no-winner-box').style.display = 'none';
  rwParticipants.clear();
  rwPendingFollowers.clear();
  rwKicked.clear();
  rwKickedDuringRound.clear();
  rwGameStatus = 'waiting';
  rwSetRWGameStatus('waiting');
  rwSetDot('connecting');
}

// ==================== WEBSOCKET ====================
function connectRwKick() {
  if (rwReconnectTimer) { clearTimeout(rwReconnectTimer); rwReconnectTimer = null; }
  if (rwWs) { try { rwWs.close(1000); } catch(e){} rwWs = null; }
  rwSetDot('connecting');
  const kickUser = (document.getElementById('rw-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); rwSetDot('off'); return; }
  rwWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; rwHandleEvent(evt); },
    () => { rwSetDot('on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      rwSetDot('off');
      if (gamePlatform['rw'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      rwReconnectAttempts++;
      if (rwReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      rwReconnectTimer = setTimeout(connectRwKick, 4000);
    }
  );
}

function connectRwYouTube() {
  if (rwReconnectTimer) { clearTimeout(rwReconnectTimer); rwReconnectTimer = null; }
  if (rwWs) { try { rwWs.close(1000); } catch(e){} rwWs = null; }
  rwSetDot('connecting');
  const ytUser = (document.getElementById('rw-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); rwSetDot('off'); return; }
  rwWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; rwHandleEvent(evt); },
    () => { rwSetDot('on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      rwSetDot('off');
      if (gamePlatform['rw'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      rwReconnectAttempts++;
      if (rwReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      rwReconnectTimer = setTimeout(connectRwYouTube, 6000);
    }
  );
}

function connectRwTwitch() {
  if (rwReconnectTimer) { clearTimeout(rwReconnectTimer); rwReconnectTimer = null; }
  if (rwWs) { try { rwWs.close(1000); } catch(e){} rwWs = null; }
  rwSetDot('connecting');
  rwWs = twitchOpenIRC(rwUser,
    (displayName, uniqueId, message) => rwHandleEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { rwSetDot('on'); toast('✅ متصل بشات تويتش: ' + rwUser); },
    (e) => {
      rwSetDot('off');
      if (gamePlatform['rw'] !== 'twitch') return;
      rwReconnectAttempts++;
      if (rwReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      rwReconnectTimer = setTimeout(connectRwTwitch, 4000);
    }
  );
}

function connectRWTikTok() {
  if (gamePlatform['rw'] === 'twitch') { connectRwTwitch(); return; }
  if (gamePlatform['rw'] === 'kick') { connectRwKick(); return; }
  if (gamePlatform['rw'] === 'youtube') { connectRwYouTube(); return; }
  rwDisconnectWS();
  rwSetDot('connecting');
  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const rwWsStatus = tiktokGameBridgeStatusHandler(rwSetDot, rwUser, toast);
  let rwWsSock = null;
  rwWsSock = rwWs = tiktokOpenWS(rwUser, '',
    (data) => {
      if (data && data.type === 'bridge_status') { rwWsStatus(data); return; }
      rwHandleEvent(data);
    },
    () => {
      rwSetDot('on');
      rwReconnectAttempts = 0;
      connectRWTikTok._notLiveTries = 0;
      if (!rwConnectedOnce) { toast('✅ متصل ببث @' + rwUser); rwConnectedOnce = true; }
    },
    (e) => {
      if (!rwWsSock || rwWs !== rwWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { rwSetDot('off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      rwSetDot('off');
      if (e.code === 4404) {
        connectRWTikTok._notLiveTries = (connectRWTikTok._notLiveTries || 0) + 1;
        if (connectRWTikTok._notLiveTries <= 3) { rwReconnectTimer = setTimeout(connectRWTikTok, 4000 * connectRWTikTok._notLiveTries); return; }
        connectRWTikTok._notLiveTries = 0;
        toast('⚠️ الحساب @' + rwUser + ' مو شغال بث الآن');
      }
      else if (e.code === 4400) toast('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (e.code === 1000 || e.code === 4005) toast('📴 البث انتهى');
      else if (rwGameStatus !== 'finished' && rwReconnectAttempts < 10) {
        rwReconnectAttempts++;
        toast('🔄 الاتصال انقطع، إعادة المحاولة...');
        rwReconnectTimer = setTimeout(connectRWTikTok, 5000);
      }
    });
  if (!rwWsSock) { toast('❌ فشل الاتصال'); rwSetDot('off'); return; }
}

function rwDisconnectWS() {
  if (rwReconnectTimer) { clearTimeout(rwReconnectTimer); rwReconnectTimer = null; }
  if (rwWs) { try { rwWs.close(1000); } catch(e){} rwWs = null; }
}

// ==================== EVENT HANDLER ====================
function rwHandleEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = msg.comment || msg.content || msg.data?.comment || '';
      if (!text) return;
      if (handleAdminChatCommand('rw', text, user, { participantsMap: rwParticipants, joinFn: rwJoinParticipant })) return;
      rwAddChatMsg(user, text);

      if (rwGameStatus === 'waiting') {
        if (joinTextMatches(text, rwKeyword, 'rw', user)) rwJoinParticipant(user);
      } else if (rwGameStatus === 'active') {
        // فقط المشاركين (وليس المطرودين)
        if (rwParticipants.has(user.uniqueId)) rwProcessGuess(user, text);
      }
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (rwPendingFollowers.has(user.uniqueId)) {
        rwPendingFollowers.delete(user.uniqueId);
        rwJoinParticipant(user);
      }
    }
  });
}

// ==================== PARTICIPANTS ====================
function rwJoinParticipant(user) {
  if (rwParticipants.has(user.uniqueId)) return;
  if (rwKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  if (!followGateAllows('rw', user)) {
    rwPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  if (rwKicked.has(user.uniqueId)) {
    rwKicked.delete(user.uniqueId); // رجع بالكلمة المفتاحية — إلغاء الطرد
  }
  rwParticipants.set(user.uniqueId, user);
  document.getElementById('rw-p-count').textContent = rwParticipants.size;
  announceDeveloperJoinIfApplicable(user);

  const container = document.getElementById('rw-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();

  const tag = buildParticipantChip(user, rwParticipants.size, 'rwtag-' + user.uniqueId);
  container.appendChild(tag);
  toast('👤 ' + user.nickname + ' انضم!');
  liveRoundsMirror('rw', rwParticipants);
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك) — لا يوجد حامل/دور بهذه
// اللعبة، فقط يشيله من القائمة ومن سجلات المحاولات rwAttempts وrwKicked.
function rwRemoveParticipant(uniqueId) {
  if (!rwParticipants.has(uniqueId)) return;
  rwParticipants.delete(uniqueId);
  rwAttempts.delete(uniqueId);
  rwKicked.delete(uniqueId);
  document.getElementById('rw-p-count').textContent = rwParticipants.size;
  const tag = document.getElementById('rwtag-' + uniqueId);
  if (tag) tag.remove();
  liveRoundsMirror('rw', rwParticipants);
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function rwKickParticipant(uniqueId) {
  const __u = rwParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (rwGameStatus === 'active') rwKickedDuringRound.add(uniqueId);
  rwRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function rwOpenKickModal() {
  kickModalOpen('rw', rwParticipants, rwKickParticipant);
}

function rwForceWin(user) {
  if (rwGameStatus === 'finished') return;
  rwGameStatus = 'finished';
  rwSetRWGameStatus('finished');
  if (rwTimerInterval) { clearInterval(rwTimerInterval); rwTimerInterval = null; }
  rwShowWinner(user);
}

const rwLiveCommandHandlers = {
  join(payload) {
    rwJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    rwRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = rwParticipants.get(payload.uniqueId);
    if (!user) return;
    rwForceWin(user);
  },
  forceWinSelf(payload) {
    let user = rwParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      rwJoinParticipant(user);
      user = rwParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    rwForceWin(user);
  }
};

// ==================== GAME LOGIC ====================
function rwProcessGuess(user, text) {
  if (rwGameStatus !== 'active') return;
  const uid = user.uniqueId;

  // حد المحاولات (0 = بدون حد، السلوك الأصلي)
  if (RW_MAX_ATTEMPTS > 0) {
    const used = rwAttempts.get(uid) || 0;
    const limit = RW_MAX_ATTEMPTS + (rwLuckyEnabled && uid === rwLuckyUid ? 1 : 0);
    if (used >= limit) return;
    rwAttempts.set(uid, used + 1);
  }

  const normGuess = normalize(text);
  const normAnswer = normalize(rwDoubleRev ? rwWord : rwAnswer);
  const isCorrect = normGuess === normAnswer;

  rwAddGuessRow(user, text, isCorrect);

  if (isCorrect) {
    rwWinInfo = { word: rwWord, answer: rwDoubleRev ? rwWord : rwAnswer, shown: rwDoubleRev ? rwAnswer : rwWord };
    rwGameStatus = 'finished';
    rwSetRWGameStatus('finished');
    if (rwTimerInterval) { clearInterval(rwTimerInterval); rwTimerInterval = null; }
    setTimeout(() => rwShowWinner(user), 600);
  }
}

function startRWRound() {
  if (rwGameStatus === 'active') return;

  RW_MAX_ATTEMPTS = modGetSetting('reverseword', 'maxAttempts', 0);
  RW_TIMER_SECONDS = modGetSetting('reverseword', 'timerSeconds', 0);
  rwLuckyEnabled = modGetSetting('reverseword', 'luckyPlayerEnabled', false);
  rwSpeedBonusEnabled = modGetSetting('reverseword', 'speedBonusEnabled', false);
  rwAttempts.clear();
  // يمنع بقاء المطرودين بالراوند السابق مطرودين بالراوند الجديد
  rwKickedDuringRound.clear();
  rwLuckyUid = null;
  if (rwLuckyEnabled && rwParticipants.size > 0) {
    const uids = [...rwParticipants.keys()];
    rwLuckyUid = uids[Math.floor(Math.random() * uids.length)];
  }

  rwGameStatus = 'active';
  contestNoteRoundStarted('rw');
  document.getElementById('rw-guesses-board').innerHTML = '';
  document.getElementById('rw-no-winner-box').style.display = 'none';

  // إظهار الكلمة
  const wordBox = document.getElementById('rw-word-box');
  wordBox.style.display = 'block';
  document.getElementById('rw-word-display').textContent = rwWord;
  document.getElementById('rw-answer-hint').textContent = 'اكتب عكسها في الشات — ' + rwWord.length + ' حروف';

  rwSetRWGameStatus('active');

  if (rwLuckyUid) {
    const luckyUser = rwParticipants.get(rwLuckyUid);
    if (luckyUser) toast('🍀 ' + (luckyUser.nickname || luckyUser.uniqueId) + ' لاعب محظوظ هالراوند — له محاولة إضافية!');
  }

  if (RW_TIMER_SECONDS > 0) {
    rwStartTimer();
    toast('🔁 الراوند بدأ! الكلمة: ' + rwWord + ' — اعكسوها خلال ' + RW_TIMER_SECONDS + ' ثانية!');
  } else {
    document.getElementById('rw-timer-box').style.display = 'none';
    toast('🔁 الراوند بدأ! الكلمة: ' + rwWord + ' — اعكسوها!');
  }
}

function rwStartTimer() {
  if (rwTimerInterval) clearInterval(rwTimerInterval);
  rwTimeLeft = RW_TIMER_SECONDS;
  const box = document.getElementById('rw-timer-box');
  const num = document.getElementById('rw-timer-num');
  box.style.display = 'block';
  box.classList.remove('danger');
  num.textContent = rwTimeLeft;
  rwTimerInterval = setInterval(() => {
    rwTimeLeft--;
    num.textContent = rwTimeLeft;
    if (rwTimeLeft <= 5) box.classList.add('danger');
    if (rwTimeLeft <= 0) {
      clearInterval(rwTimerInterval);
      rwTimerInterval = null;
      if (rwGameStatus === 'active') {
        rwGameStatus = 'finished';
        rwSetRWGameStatus('finished');
        document.getElementById('rw-no-winner-box').style.display = 'block';
        toast('⏰ خلص الوقت! محد عكس الكلمة');
      }
    }
  }, 1000);
}

function resetReverseWord() {
  if (!confirm('إعادة الضبط؟')) return;
  rwDisconnectWS();
  rwConnectedOnce = false;
  rwReconnectAttempts = 0;
  initRWDashboard();
  homeRegisterGameListener('rw', rwHandleEvent);
  toast('🔄 تم إعادة الضبط');
}

// ==================== UI ====================
function rwAddGuessRow(user, text, isCorrect) {
  const board = document.getElementById('rw-guesses-board');
  const empty = board.querySelector('.empty');
  if (empty) empty.remove();

  const row = document.createElement('div');
  row.className = 'rw-guess-row ' + (isCorrect ? 'correct' : 'wrong');
  const badge = isCorrect
    ? '<span class="rw-guess-badge correct">✅ صح!</span>'
    : '<span class="rw-guess-badge wrong">❌ خطأ</span>';
  row.innerHTML = avatarHTML(user,'guess-av') +
    `<div class="rw-guess-user">@${esc(user.nickname)}</div>
     <div class="rw-guess-text">${esc(text)}</div>${badge}`;
  board.appendChild(row);
  board.scrollTop = board.scrollHeight;
}

function rwShowWinner(user) {
  recordWin(user, 'عكس الكلمة', rwSpeedBonusEnabled ? 2 : 1);
  document.getElementById('rww-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('rww-label').textContent = user.nickname + ' — عكس الكلمة وكانت: ' + (rwWinInfo ? rwWinInfo.shown : rwWord) + ' ← ' + (rwWinInfo ? rwWinInfo.answer : rwAnswer) + ' 🎉' + (rwSpeedBonusEnabled ? ' (نقطتان 🎉)' : '');
  const disp = document.getElementById('rww-answer-display');
  disp.textContent = rwWinInfo ? rwWinInfo.answer : rwAnswer;
  rwWinInfo = null;
  disp.style.display = 'block';
  const wrap = document.getElementById('rww-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🔁', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname||'?')[0])}</div>`;
  }
  show('reverseword-winner');
}

function rwSetRWGameStatus(s) {
  const strip = document.getElementById('rw-status-strip');
  const btn = document.getElementById('rw-btn-round');
  strip.className = 'status-strip ' + (s === 'active' ? 'active' : s === 'finished' ? 'finished' : 'waiting');
  updateScorePanelForRound(s === 'active');
  if (s === 'waiting') {
    strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في شات البث';
    btn.textContent = '▶ ابدأ الراوند'; btn.disabled = false;
  } else if (s === 'active') {
    strip.innerHTML = '🔁 الراوند شغال — اكتب عكس الكلمة في الشات!';
    btn.textContent = '⏸ الراوند شغال...'; btn.disabled = true;
  } else if (s === 'finished') {
    strip.innerHTML = '🏆 انتهى الراوند!';
    btn.textContent = '▶ ابدأ راوند جديد'; btn.disabled = false;
  }
}

function rwSetDot(state) {
  const dot = document.getElementById('rw-dot');
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}

function rwAddChatMsg(user, text) {
  const list = document.getElementById('rw-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

// Load saved API key for reverse word setup
