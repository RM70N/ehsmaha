
// ==================== LETTER SCRAMBLE STATE ====================
let lscApiKey = '';
let lscUser = '';
let lscKeyword = '';
let lscWord = '';            // الكلمة الأصلية (سرية)
let lscScrambled = '';       // الكلمة المبعثرة المعروضة
let lscGameStatus = 'waiting';
let lscParticipants = new Map();
let lscPendingFollowers = new Map();
let lscKickedDuringRound = new Set(); // uniqueIds مطرودين أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد
let lscWs = null;
let lscReconnectTimer = null;
let lscReconnectAttempts = 0;
let lscConnectedOnce = false;
let LSC_MIN_LEN = 3;                 // overridden per-round from moderator settings
let LSC_MAX_LEN = 10;                // overridden per-round from moderator settings
let LSC_TIMER_SECONDS = 0;           // overridden per-round; 0 = بدون وقت (الوضع الأصلي)
let lscTimeLeft = 0;
let lscTimerInterval = null;
let lscHintEnabled = false;          // مود إضافي: يكشف موضع حرف واحد بعد مدة معيّنة
let LSC_HINT_AFTER_SECONDS = 10;
let lscHintTimeout = null;
let lscSpeedBonusEnabled = false;    // مود إضافي: نقطتان دائماً للفائز

function goSetupLetterScramble() { show('setup-letterscramble'); modInitAdvancedSection('letterscramble'); }

// ==================== SCRAMBLE HELPER ====================
function scrambleArabicWord(word) {
  const letters = Array.from(word);
  let scrambled;
  let attempts = 0;
  do {
    scrambled = [...letters];
    for (let i = scrambled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [scrambled[i], scrambled[j]] = [scrambled[j], scrambled[i]];
    }
    attempts++;
  } while (scrambled.join('') === letters.join('') && attempts < 20);
  return scrambled.join(' ');
}

// ==================== LAUNCH ====================
function launchLetterScramble() {
    lscApiKey = getTikTokApiKey();
  lscUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['lsc'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['lsc'];
  lscKeyword = document.getElementById('lsc-kw').value.trim();
  lscWord    = document.getElementById('lsc-word').value.trim();

  if (!homeHasActiveConnection() || !lscUser) return lscSetStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!lscKeyword) return lscSetStatus('err','⚠️ أدخل الكلمة المفتاحية');
  if (!lscWord)    return lscSetStatus('err','⚠️ أدخل الكلمة الصحيحة');
  LSC_MIN_LEN = modGetSetting('letterscramble', 'minLength', 3);
  LSC_MAX_LEN = modGetSetting('letterscramble', 'maxLength', 10);
  if (lscWord.length < LSC_MIN_LEN || lscWord.length > LSC_MAX_LEN)
    return lscSetStatus('err','⚠️ الكلمة يجب أن تكون بين ' + LSC_MIN_LEN + ' و' + LSC_MAX_LEN + ' حروف');

  scoreCurrentStreamer = lscUser;
  ownerRegisterActiveStreamer('lsc', lscUser, gamePlatform['lsc'], 'ترتيب الحروف');
  contestNoteActivity();
  liveCommandsBoot('lsc', lscLiveCommandHandlers);

  lscSetStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-lsc-launch').disabled = true;
  initLSCDashboard();
  show('letterscramble');
  homeRegisterGameListener('lsc', lscHandleEvent);
  document.getElementById('btn-lsc-launch').disabled = false;
  document.getElementById('lsc-status').className = 'status-msg';
}

function lscSetStatus(type, msg) {
  const el = document.getElementById('lsc-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== DASHBOARD INIT ====================
function initLSCDashboard() {
  document.getElementById('lsc-live-user').textContent = strongestStreamerBadgePrefix(lscUser) + '@' + lscUser;
  document.getElementById('lsc-kw-show').textContent = lscKeyword;
  document.getElementById('lsc-p-count').textContent = '0';
  document.getElementById('lsc-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('lsc-guesses-board').innerHTML = '<div class="empty"><div class="empty-icon">🔤</div><div class="empty-txt">اضغط "ابدأ الراوند" للبدء</div></div>';
  document.getElementById('lsc-chat-list').innerHTML = '';
  document.getElementById('lsc-word-box').style.display = 'none';
  lscParticipants.clear();
  lscPendingFollowers.clear();
  lscKickedDuringRound.clear();
  lscGameStatus = 'waiting';
  lscConnectedOnce = false;
  lscSetLSCGameStatus('waiting');
  lscSetDot('connecting');
}

// ==================== WEBSOCKET ====================
function connectLscKick() {
  if (lscReconnectTimer) { clearTimeout(lscReconnectTimer); lscReconnectTimer = null; }
  if (lscWs) { try { lscWs.close(1000); } catch(e){} lscWs = null; }
  lscSetDot('connecting');
  const kickUser = (document.getElementById('lsc-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); lscSetDot('off'); return; }
  lscWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; lscHandleEvent(evt); },
    () => { lscSetDot('on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      lscSetDot('off');
      if (gamePlatform['lsc'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      lscReconnectAttempts++;
      if (lscReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      lscReconnectTimer = setTimeout(connectLscKick, 4000);
    }
  );
}

function connectLscYouTube() {
  if (lscReconnectTimer) { clearTimeout(lscReconnectTimer); lscReconnectTimer = null; }
  if (lscWs) { try { lscWs.close(1000); } catch(e){} lscWs = null; }
  lscSetDot('connecting');
  const ytUser = (document.getElementById('lsc-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); lscSetDot('off'); return; }
  lscWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; lscHandleEvent(evt); },
    () => { lscSetDot('on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      lscSetDot('off');
      if (gamePlatform['lsc'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      lscReconnectAttempts++;
      if (lscReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      lscReconnectTimer = setTimeout(connectLscYouTube, 6000);
    }
  );
}

function connectLscTwitch() {
  if (lscReconnectTimer) { clearTimeout(lscReconnectTimer); lscReconnectTimer = null; }
  if (lscWs) { try { lscWs.close(1000); } catch(e){} lscWs = null; }
  lscSetDot('connecting');
  lscWs = twitchOpenIRC(lscUser,
    (displayName, uniqueId, message) => lscHandleEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { lscSetDot('on'); toast('✅ متصل بشات تويتش: ' + lscUser); },
    (e) => {
      lscSetDot('off');
      if (gamePlatform['lsc'] !== 'twitch') return;
      lscReconnectAttempts++;
      if (lscReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      lscReconnectTimer = setTimeout(connectLscTwitch, 4000);
    }
  );
}

function connectLSCTikTok() {
  if (gamePlatform['lsc'] === 'twitch') { connectLscTwitch(); return; }
  if (gamePlatform['lsc'] === 'kick') { connectLscKick(); return; }
  if (gamePlatform['lsc'] === 'youtube') { connectLscYouTube(); return; }
  lscDisconnectWS();
  lscSetDot('connecting');
  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const lscWsStatus = tiktokGameBridgeStatusHandler(lscSetDot, lscUser, toast);
  let lscWsSock = null;
  lscWsSock = lscWs = tiktokOpenWS(lscUser, '',
    (d) => {
      if (d && d.type === 'bridge_status') { lscWsStatus(d); return; }
      lscHandleEvent(d);
    },
    () => { lscSetDot('on'); lscReconnectAttempts = 0; connectLSCTikTok._notLiveTries = 0; if (!lscConnectedOnce) { toast('✅ متصل ببث @' + lscUser); lscConnectedOnce = true; } },
    (e) => {
      if (!lscWsSock || lscWs !== lscWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { lscSetDot('off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      lscSetDot('off');
      if (e.code === 4404) {
        connectLSCTikTok._notLiveTries = (connectLSCTikTok._notLiveTries || 0) + 1;
        if (connectLSCTikTok._notLiveTries <= 3) { lscReconnectTimer = setTimeout(connectLSCTikTok, 4000 * connectLSCTikTok._notLiveTries); return; }
        connectLSCTikTok._notLiveTries = 0;
        toast('⚠️ الحساب @' + lscUser + ' مو شغال بث الآن');
      }
      else if (e.code === 4400) toast('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (e.code === 1000 || e.code === 4005) toast('📴 البث انتهى');
      else if (lscGameStatus !== 'finished' && lscReconnectAttempts < 10) {
        lscReconnectAttempts++;
        toast('🔄 الاتصال انقطع، إعادة المحاولة...');
        lscReconnectTimer = setTimeout(connectLSCTikTok, 5000);
      }
    });
  if (!lscWsSock) { toast('❌ فشل الاتصال'); lscSetDot('off'); return; }
}

function lscDisconnectWS() {
  if (lscReconnectTimer) { clearTimeout(lscReconnectTimer); lscReconnectTimer = null; }
  if (lscWs) { try { lscWs.close(1000); } catch(e){} lscWs = null; }
}

// ==================== EVENT HANDLER ====================
function lscHandleEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = msg.comment || msg.content || msg.data?.comment || '';
      if (!text) return;
      if (handleAdminChatCommand('lsc', text, user, { participantsMap: lscParticipants, joinFn: lscJoinParticipant })) return;
      lscAddChatMsg(user, text);

      if (lscGameStatus === 'waiting') {
        if (joinTextMatches(text, lscKeyword, 'lsc', user)) lscJoinParticipant(user);
      } else if (lscGameStatus === 'active') {
        if (lscParticipants.has(user.uniqueId)) lscProcessGuess(user, text);
      }
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (lscPendingFollowers.has(user.uniqueId)) {
        lscPendingFollowers.delete(user.uniqueId);
        lscJoinParticipant(user);
      }
    }
  });
}

// ==================== PARTICIPANTS ====================
function lscJoinParticipant(user) {
  if (lscParticipants.has(user.uniqueId)) return;
  if (lscKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  if (!followGateAllows('lsc', user)) {
    lscPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  lscParticipants.set(user.uniqueId, user);
  document.getElementById('lsc-p-count').textContent = lscParticipants.size;
  announceDeveloperJoinIfApplicable(user);

  const container = document.getElementById('lsc-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();

  const tag = buildParticipantChip(user, lscParticipants.size, 'lsctag-' + user.uniqueId);
  container.appendChild(tag);
  toast('👤 ' + user.nickname + ' انضم!');
  liveRoundsMirror('lsc', lscParticipants);
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك) — لا يوجد حامل/دور بهذه
// اللعبة، فقط يشيله من القائمة.
function lscRemoveParticipant(uniqueId) {
  if (!lscParticipants.has(uniqueId)) return;
  lscParticipants.delete(uniqueId);
  document.getElementById('lsc-p-count').textContent = lscParticipants.size;
  const tag = document.getElementById('lsctag-' + uniqueId);
  if (tag) tag.remove();
  liveRoundsMirror('lsc', lscParticipants);
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function lscKickParticipant(uniqueId) {
  const __u = lscParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (lscGameStatus === 'active') lscKickedDuringRound.add(uniqueId);
  lscRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function lscOpenKickModal() {
  kickModalOpen('lsc', lscParticipants, lscKickParticipant);
}

function lscForceWin(user) {
  if (lscGameStatus === 'finished') return;
  lscGameStatus = 'finished';
  lscSetLSCGameStatus('finished');
  if (lscTimerInterval) { clearInterval(lscTimerInterval); lscTimerInterval = null; }
  if (lscHintTimeout) { clearTimeout(lscHintTimeout); lscHintTimeout = null; }
  lscShowWinner(user);
}

const lscLiveCommandHandlers = {
  join(payload) {
    lscJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    lscRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = lscParticipants.get(payload.uniqueId);
    if (!user) return;
    lscForceWin(user);
  },
  forceWinSelf(payload) {
    let user = lscParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      lscJoinParticipant(user);
      user = lscParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    lscForceWin(user);
  }
};

// ==================== GAME LOGIC ====================
function lscProcessGuess(user, text) {
  if (lscGameStatus !== 'active') return;
  const isCorrect = normalize(text) === normalize(lscWord);
  lscAddGuessRow(user, text, isCorrect);

  if (isCorrect) {
    lscGameStatus = 'finished';
    lscSetLSCGameStatus('finished');
    if (lscTimerInterval) { clearInterval(lscTimerInterval); lscTimerInterval = null; }
    if (lscHintTimeout) { clearTimeout(lscHintTimeout); lscHintTimeout = null; }
    setTimeout(() => lscShowWinner(user), 600);
  }
}

function startLSCRound() {
  if (lscGameStatus === 'active') return;
  if (lscParticipants.size === 0) { toast('⚠️ لا يوجد مشاركون'); return; }

  LSC_TIMER_SECONDS = modGetSetting('letterscramble', 'timerSeconds', 0);
  lscHintEnabled = modGetSetting('letterscramble', 'letterHintEnabled', false);
  LSC_HINT_AFTER_SECONDS = modGetSetting('letterscramble', 'hintAfterSeconds', 10);
  lscSpeedBonusEnabled = modGetSetting('letterscramble', 'speedBonusEnabled', false);

  lscGameStatus = 'active';
  contestNoteRoundStarted('lsc');
  // يمنع بقاء المطرودين بالراوند السابق مطرودين بالراوند الجديد
  lscKickedDuringRound.clear();
  document.getElementById('lsc-guesses-board').innerHTML = '';
  document.getElementById('lsc-hint-box').style.display = 'none';

  lscScrambled = scrambleArabicWord(lscWord);
  document.getElementById('lsc-word-box').style.display = 'block';
  document.getElementById('lsc-word-display').textContent = lscScrambled;
  document.getElementById('lsc-word-hint').textContent = 'اكتب الكلمة الصحيحة في الشات — ' + lscWord.length + ' حروف';

  lscSetLSCGameStatus('active');
  toast('🔤 الراوند بدأ! رتّبوا الحروف!');

  if (lscHintEnabled) {
    if (lscHintTimeout) clearTimeout(lscHintTimeout);
    lscHintTimeout = setTimeout(lscRevealLetterHint, LSC_HINT_AFTER_SECONDS * 1000);
  }

  if (LSC_TIMER_SECONDS > 0) lscStartTimer();
  else document.getElementById('lsc-timer-box').style.display = 'none';
}

// مود إضافي: يكشف مكان حرف واحد عشوائي من الكلمة الصحيحة بعد مدة معيّنة
function lscRevealLetterHint() {
  if (lscGameStatus !== 'active') return;
  const idx = Math.floor(Math.random() * lscWord.length);
  const letter = Array.from(lscWord)[idx];
  document.getElementById('lsc-hint-display').textContent = 'الحرف "' + letter + '" في الموضع رقم ' + (idx + 1);
  document.getElementById('lsc-hint-box').style.display = 'block';
  toast('💡 تلميح: الحرف "' + letter + '" في الموضع ' + (idx + 1) + '!');
}

function lscStartTimer() {
  if (lscTimerInterval) clearInterval(lscTimerInterval);
  lscTimeLeft = LSC_TIMER_SECONDS;
  const box = document.getElementById('lsc-timer-box');
  const num = document.getElementById('lsc-timer-num');
  box.style.display = 'block';
  box.classList.remove('danger');
  num.textContent = lscTimeLeft;
  lscTimerInterval = setInterval(() => {
    lscTimeLeft--;
    num.textContent = lscTimeLeft;
    if (lscTimeLeft <= 5) box.classList.add('danger');
    if (lscTimeLeft <= 0) {
      clearInterval(lscTimerInterval);
      lscTimerInterval = null;
      if (lscHintTimeout) { clearTimeout(lscHintTimeout); lscHintTimeout = null; }
      if (lscGameStatus === 'active') {
        lscGameStatus = 'finished';
        lscSetLSCGameStatus('finished');
        toast('⏰ خلص الوقت! محد رتّب الكلمة');
      }
    }
  }, 1000);
}

function resetLetterScramble() {
  if (!confirm('إعادة الضبط؟')) return;
  lscDisconnectWS();
  lscReconnectAttempts = 0;
  initLSCDashboard();
  homeRegisterGameListener('lsc', lscHandleEvent);
  toast('🔄 تم إعادة الضبط');
}

// ==================== UI ====================
function lscAddGuessRow(user, text, isCorrect) {
  const board = document.getElementById('lsc-guesses-board');
  const empty = board.querySelector('.empty');
  if (empty) empty.remove();

  const row = document.createElement('div');
  row.className = 'lsc-guess-row ' + (isCorrect ? 'correct' : 'wrong');
  const badge = isCorrect
    ? '<span class="lsc-guess-badge correct">✅ صح!</span>'
    : '<span class="lsc-guess-badge wrong">❌ خطأ</span>';
  row.innerHTML = avatarHTML(user,'guess-av') +
    `<div class="lsc-guess-user">@${esc(user.nickname)}</div>
     <div class="lsc-guess-text">${esc(text)}</div>${badge}`;
  board.appendChild(row);
  board.scrollTop = board.scrollHeight;
}

function lscShowWinner(user) {
  recordWin(user, 'ترتيب الحروف', lscSpeedBonusEnabled ? 2 : 1);
  document.getElementById('lscw-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('lscw-label').textContent = user.nickname + ' — رتّب الحروف وكانت الكلمة: ' + lscWord + ' 🎉' + (lscSpeedBonusEnabled ? ' (نقطتان 🎉)' : '');
  const disp = document.getElementById('lscw-answer-display');
  disp.textContent = lscWord;
  disp.style.display = 'block';
  const wrap = document.getElementById('lscw-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🔤', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname||'?')[0])}</div>`;
  }
  show('letterscramble-winner');
}

function lscSetLSCGameStatus(s) {
  const strip = document.getElementById('lsc-status-strip');
  const btn = document.getElementById('lsc-btn-round');
  strip.className = 'status-strip ' + (s === 'active' ? 'active' : s === 'finished' ? 'finished' : 'waiting');
  updateScorePanelForRound(s === 'active');
  if (s === 'waiting') {
    strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في شات البث';
    btn.textContent = '▶ ابدأ الراوند'; btn.disabled = false;
  } else if (s === 'active') {
    strip.innerHTML = '🔤 الراوند شغال — رتّبوا الحروف واكتبوا الكلمة في الشات!';
    btn.textContent = '⏸ الراوند شغال...'; btn.disabled = true;
  } else if (s === 'finished') {
    strip.innerHTML = '🏆 انتهى الراوند!';
    btn.textContent = '▶ ابدأ راوند جديد'; btn.disabled = false;
  }
}

function lscSetDot(state) {
  const dot = document.getElementById('lsc-dot');
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}

function lscAddChatMsg(user, text) {
  const list = document.getElementById('lsc-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

// Load saved API key for letter scramble setup
