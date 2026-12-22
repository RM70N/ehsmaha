
// ==================== WHO AM I STATE ====================
let waiApiKey = '';
let waiUser = '';
let waiKeyword = '';
let waiCharName = '';
let waiDescription = '';
let waiEarlyBonusUntil = 0;   // BATMISH: الإجابة الصحيحة قبل هذا الوقت (ms) تنال نقطتين
let waiWinBonus = false;
let waiHint2 = '';               // تلميح إضافي اختياري يكتبه الستريمر
let waiGameStatus = 'waiting';
let waiParticipants = new Map();
let waiPendingFollowers = new Map();
let waiAttempts = new Map(); // uniqueId -> number of attempts used
let waiKicked = new Set();
let waiKickedDuringRound = new Set(); // uniqueIds مطرودين من الستريمر أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد (منفصل عن waiKicked الخاص باستنفاد المحاولات)
let waiWs = null;
let waiReconnectTimer = null;
let waiConnectedOnce = false;
let waiReconnectAttempts = 0;
let WAI_MAX_ATTEMPTS = 3;             // overridden per-round from moderator settings
let waiHintOnFailEnabled = false;     // مود إضافي: يظهر التلميح الثاني بعد أول محاولة خاطئة
let waiHint2Revealed = false;         // هل ظهر التلميح لهذا الراوند
let waiTimerEnabled = false;          // مود إضافي: وقت محدد لكل الراوند
let WAI_TIMER_SECONDS = 30;
let waiTimeLeft = 0;
let waiTimerInterval = null;

function goSetupWhoAmI() { show('setup-whoami'); modInitAdvancedSection('whoami'); }

// ==================== WHO AM I SETUP ====================
function launchWhoAmI() {
    waiApiKey = getTikTokApiKey();
  waiUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['wai'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['wai'];
  waiKeyword    = document.getElementById('wai-kw').value.trim();
  waiCharName   = document.getElementById('wai-charname').value.trim();
  waiDescription = document.getElementById('wai-desc').value.trim();
  waiHint2 = document.getElementById('wai-hint2').value.trim();

  if (!homeHasActiveConnection() || !waiUser) return waiSetStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!waiKeyword)     return waiSetStatus('err','⚠️ أدخل الكلمة المفتاحية');
  if (!waiCharName)    return waiSetStatus('err','⚠️ أدخل اسم الشخصية');
  if (!waiDescription) return waiSetStatus('err','⚠️ أدخل وصف الشخصية');

  scoreCurrentStreamer = waiUser;
  ownerRegisterActiveStreamer('wai', waiUser, gamePlatform['wai'], 'من أنا؟');
  contestNoteActivity();
  liveCommandsBoot('wai', waiLiveCommandHandlers);

  waiSetStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-wai-launch').disabled = true;
  initWAIDashboard();
  show('whoami');
  homeRegisterGameListener('wai', waiHandleEvent);
  document.getElementById('btn-wai-launch').disabled = false;
  document.getElementById('wai-status').className = 'status-msg';
}

function waiSetStatus(type, msg) {
  const el = document.getElementById('wai-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== WHO AM I DASHBOARD INIT ====================
function initWAIDashboard() {
  document.getElementById('wai-live-user').textContent = strongestStreamerBadgePrefix(waiUser) + '@' + waiUser;
  document.getElementById('wai-kw-show').textContent = waiKeyword;
  document.getElementById('wai-p-count').textContent = '0';
  document.getElementById('wai-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('wai-guesses-board').innerHTML = '<div class="empty"><div class="empty-icon">🎭</div><div class="empty-txt">اضغط "ابدأ الراوند" للبدء</div></div>';
  document.getElementById('wai-chat-list').innerHTML = '';
  document.getElementById('wai-desc-box').style.display = 'none';
  document.getElementById('wai-no-winner-box').style.display = 'none';
  waiParticipants.clear();
  waiPendingFollowers.clear();
  waiAttempts.clear();
  waiKicked.clear();
  waiKickedDuringRound.clear();
  waiGameStatus = 'waiting';
  waiSetWAIGameStatus('waiting');
  waiSetDot('connecting');
}

// ==================== WHO AM I TIKTOK CONNECTION ====================
function connectWaiKick() {
  if (waiReconnectTimer) { clearTimeout(waiReconnectTimer); waiReconnectTimer = null; }
  if (waiWs) { try { waiWs.close(1000); } catch(e){} waiWs = null; }
  waiSetDot('connecting');
  const kickUser = (document.getElementById('wai-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); waiSetDot('off'); return; }
  waiWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; waiHandleEvent(evt); },
    () => { waiSetDot('on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      waiSetDot('off');
      if (gamePlatform['wai'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      waiReconnectAttempts++;
      if (waiReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      waiReconnectTimer = setTimeout(connectWaiKick, 4000);
    }
  );
}

function connectWaiYouTube() {
  if (waiReconnectTimer) { clearTimeout(waiReconnectTimer); waiReconnectTimer = null; }
  if (waiWs) { try { waiWs.close(1000); } catch(e){} waiWs = null; }
  waiSetDot('connecting');
  const ytUser = (document.getElementById('wai-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); waiSetDot('off'); return; }
  waiWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; waiHandleEvent(evt); },
    () => { waiSetDot('on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      waiSetDot('off');
      if (gamePlatform['wai'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      waiReconnectAttempts++;
      if (waiReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      waiReconnectTimer = setTimeout(connectWaiYouTube, 6000);
    }
  );
}

function connectWaiTwitch() {
  if (waiReconnectTimer) { clearTimeout(waiReconnectTimer); waiReconnectTimer = null; }
  if (waiWs) { try { waiWs.close(1000); } catch(e){} waiWs = null; }
  waiSetDot('connecting');
  waiWs = twitchOpenIRC(waiUser,
    (displayName, uniqueId, message) => waiHandleEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { waiSetDot('on'); toast('✅ متصل بشات تويتش: ' + waiUser); },
    (e) => {
      waiSetDot('off');
      if (gamePlatform['wai'] !== 'twitch') return;
      waiReconnectAttempts++;
      if (waiReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      waiReconnectTimer = setTimeout(connectWaiTwitch, 4000);
    }
  );
}

function connectWAITikTok() {
  if (gamePlatform['wai'] === 'twitch') { connectWaiTwitch(); return; }
  if (gamePlatform['wai'] === 'kick') { connectWaiKick(); return; }
  if (gamePlatform['wai'] === 'youtube') { connectWaiYouTube(); return; }
  waiDisconnectWS();
  waiSetDot('connecting');
  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const waiWsStatus = tiktokGameBridgeStatusHandler(waiSetDot, waiUser, toast);
  let waiWsSock = null;
  waiWsSock = waiWs = tiktokOpenWS(waiUser, '',
    (data) => {
      if (data && data.type === 'bridge_status') { waiWsStatus(data); return; }
      waiHandleEvent(data);
    },
    () => {
      waiSetDot('on');
      waiReconnectAttempts = 0;
      connectWAITikTok._notLiveTries = 0;
      if (!waiConnectedOnce) { toast('✅ متصل ببث @' + waiUser); waiConnectedOnce = true; }
    },
    (e) => {
      if (!waiWsSock || waiWs !== waiWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { waiSetDot('off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      waiSetDot('off');
      if (e.code === 4404) {
        connectWAITikTok._notLiveTries = (connectWAITikTok._notLiveTries || 0) + 1;
        if (connectWAITikTok._notLiveTries <= 3) { waiReconnectTimer = setTimeout(connectWAITikTok, 4000 * connectWAITikTok._notLiveTries); return; }
        connectWAITikTok._notLiveTries = 0;
        toast('⚠️ الحساب @' + waiUser + ' مو شغال بث الآن');
      }
      else if (e.code === 4400) toast('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (e.code === 1000 || e.code === 4005) toast('📴 البث انتهى');
      else if (waiGameStatus !== 'finished' && waiReconnectAttempts < 10) {
        waiReconnectAttempts++;
        toast('🔄 الاتصال انقطع، إعادة المحاولة...');
        waiReconnectTimer = setTimeout(connectWAITikTok, 5000);
      }
    });
  if (!waiWsSock) { toast('❌ فشل الاتصال'); waiSetDot('off'); return; }
}

function waiDisconnectWS() {
  if (waiReconnectTimer) { clearTimeout(waiReconnectTimer); waiReconnectTimer = null; }
  if (waiWs) { try { waiWs.close(1000); } catch(e){} waiWs = null; }
}

// ==================== WHO AM I EVENT HANDLER ====================
function waiHandleEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('wai', text, user, { participantsMap: waiParticipants, joinFn: waiJoinParticipant })) return;
      waiAddChatMsg(user, text);

      if (waiGameStatus === 'waiting') {
        if (joinTextMatches(text, waiKeyword, 'wai', user)) waiJoinParticipant(user);
      } else if (waiGameStatus === 'active') {
        if (waiParticipants.has(user.uniqueId)) waiProcessGuess(user, text);
      }
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (waiPendingFollowers.has(user.uniqueId)) {
        waiPendingFollowers.delete(user.uniqueId);
        waiJoinParticipant(user);
      }
    }
  });
}

// ==================== WHO AM I GAME LOGIC ====================
function waiJoinParticipant(user) {
  if (waiParticipants.has(user.uniqueId)) return;
  if (waiKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  if (!followGateAllows('wai', user)) {
    waiPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  waiParticipants.set(user.uniqueId, user);
  waiAttempts.set(user.uniqueId, 0);

  document.getElementById('wai-p-count').textContent = waiParticipants.size;
  announceDeveloperJoinIfApplicable(user);
  const container = document.getElementById('wai-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();
  const tag = buildParticipantChip(user, waiParticipants.size, 'wai-ptag-' + user.uniqueId);
  container.appendChild(tag);
  toast('👤 ' + user.nickname + ' انضم!');
  liveRoundsMirror('wai', waiParticipants);
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك) — لا يوجد حامل/دور بهذه
// اللعبة، فقط يشيله من القائمة ومن سجلات المحاولات waiAttempts وwaiKicked.
function waiRemoveParticipant(uniqueId) {
  if (!waiParticipants.has(uniqueId)) return;
  waiParticipants.delete(uniqueId);
  waiAttempts.delete(uniqueId);
  waiKicked.delete(uniqueId);
  document.getElementById('wai-p-count').textContent = waiParticipants.size;
  const tag = document.getElementById('wai-ptag-' + uniqueId);
  if (tag) tag.remove();
  liveRoundsMirror('wai', waiParticipants);
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function waiKickParticipant(uniqueId) {
  const __u = waiParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (waiGameStatus === 'active') waiKickedDuringRound.add(uniqueId);
  waiRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function waiOpenKickModal() {
  kickModalOpen('wai', waiParticipants, waiKickParticipant);
}

function waiForceWin(user) {
  if (waiGameStatus === 'finished') return;
  waiGameStatus = 'finished';
  waiSetWAIGameStatus('finished');
  if (waiTimerInterval) { clearInterval(waiTimerInterval); waiTimerInterval = null; }
  waiShowWinner(user);
}

const waiLiveCommandHandlers = {
  join(payload) {
    waiJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    waiRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = waiParticipants.get(payload.uniqueId);
    if (!user) return;
    waiForceWin(user);
  },
  forceWinSelf(payload) {
    let user = waiParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      waiJoinParticipant(user);
      user = waiParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    waiForceWin(user);
  }
};

function waiProcessGuess(user, text) {
  const uid = user.uniqueId;
  const used = waiAttempts.get(uid) || 0;
  if (used >= WAI_MAX_ATTEMPTS) return;

  const norm = normalize(text);
  const normAnswer = normalize(waiCharName);
  const isCorrect = norm === normAnswer || norm.includes(normAnswer) || normAnswer.includes(norm) && normAnswer.length > 2;

  const newUsed = used + 1;
  waiAttempts.set(uid, newUsed);

  waiAddGuessRow(user, text, isCorrect);

  if (isCorrect) {
    waiWinBonus = Date.now() < waiEarlyBonusUntil;
    waiGameStatus = 'finished';
    waiSetWAIGameStatus('finished');
    if (waiTimerInterval) { clearInterval(waiTimerInterval); waiTimerInterval = null; }
    setTimeout(() => waiShowWinner(user), 600);
    return;
  }

  // مود إضافي: يكشف تلميح ثاني لأول مرة بعد أول محاولة خاطئة (لأي متابع) في الراوند
  if (waiHintOnFailEnabled && !waiHint2Revealed && waiHint2) {
    waiHint2Revealed = true;
    document.getElementById('wai-hint2-display').textContent = waiHint2;
    document.getElementById('wai-hint2-box').style.display = 'block';
    toast('💡 تلميح إضافي ظهر!');
  }

  if (newUsed >= WAI_MAX_ATTEMPTS) {
    toast('❌ @' + user.nickname + ' استنفد محاولاته');
  } else {
    toast('⚠️ @' + user.nickname + ' إجابة خاطئة — تبقى ' + (WAI_MAX_ATTEMPTS - newUsed) + ' محاولة');
  }

  // فحص لو الكل استنفد
  const allExhausted = [...waiParticipants.keys()].every(id => (waiAttempts.get(id) || 0) >= WAI_MAX_ATTEMPTS);
  if (allExhausted && waiGameStatus === 'active') {
    waiGameStatus = 'finished';
    waiSetWAIGameStatus('finished');
    if (waiTimerInterval) { clearInterval(waiTimerInterval); waiTimerInterval = null; }
    document.getElementById('wai-reveal-name').textContent = waiCharName;
    document.getElementById('wai-no-winner-box').style.display = 'block';
  }
}

function startWAIRound() {
  if (waiGameStatus === 'active') return;

  WAI_MAX_ATTEMPTS = modGetSetting('whoami', 'maxAttempts', 3);
  waiHintOnFailEnabled = modGetSetting('whoami', 'hintOnFailEnabled', false);
  waiTimerEnabled = modGetSetting('whoami', 'timerEnabled', false);
  WAI_TIMER_SECONDS = modGetSetting('whoami', 'timerSeconds', 30);
  waiHint2Revealed = false;

  waiGameStatus = 'active';
  contestNoteRoundStarted('wai');
  waiAttempts.clear();
  // يمنع بقاء المطرودين بالراوند السابق مطرودين بالراوند الجديد
  waiKickedDuringRound.clear();
  waiParticipants.forEach((_, uid) => waiAttempts.set(uid, 0));
  document.getElementById('wai-guesses-board').innerHTML = '';
  document.getElementById('wai-no-winner-box').style.display = 'none';
  document.getElementById('wai-desc-box').style.display = 'block';
  document.getElementById('wai-desc-display').textContent = waiDescription;
  document.getElementById('wai-hint2-box').style.display = 'none';
  waiSetWAIGameStatus('active');

  if (waiTimerEnabled) {
    waiStartTimer();
    toast('🎭 الراوند بدأ! عندكم ' + WAI_TIMER_SECONDS + ' ثانية لتخمين الشخصية');
  } else {
    document.getElementById('wai-timer-box').style.display = 'none';
    toast('🎭 الراوند بدأ! المتابعون يخمنون الشخصية من الوصف');
  }
}

function waiStartTimer() {
  if (waiTimerInterval) clearInterval(waiTimerInterval);
  waiTimeLeft = WAI_TIMER_SECONDS;
  const box = document.getElementById('wai-timer-box');
  const num = document.getElementById('wai-timer-num');
  box.style.display = 'block';
  box.classList.remove('danger');
  num.textContent = waiTimeLeft;
  waiTimerInterval = setInterval(() => {
    waiTimeLeft--;
    num.textContent = waiTimeLeft;
    if (waiTimeLeft <= 5) box.classList.add('danger');
    if (waiTimeLeft <= 0) {
      clearInterval(waiTimerInterval);
      waiTimerInterval = null;
      if (waiGameStatus === 'active') {
        waiGameStatus = 'finished';
        waiSetWAIGameStatus('finished');
        document.getElementById('wai-reveal-name').textContent = waiCharName;
        document.getElementById('wai-no-winner-box').style.display = 'block';
        toast('⏰ خلص الوقت! محد جاب الشخصية');
      }
    }
  }, 1000);
}

function resetWhoAmI() {
  if (!confirm('إعادة الضبط؟')) return;
  waiDisconnectWS();
  waiConnectedOnce = false;
  waiReconnectAttempts = 0;
  initWAIDashboard();
  homeRegisterGameListener('wai', waiHandleEvent);
  toast('🔄 تم إعادة الضبط');
}

// ==================== WHO AM I UI ====================
function waiAddGuessRow(user, text, isCorrect) {
  const board = document.getElementById('wai-guesses-board');
  const empty = board.querySelector('.empty');
  if (empty) empty.remove();

  const row = document.createElement('div');
  row.className = 'wai-guess-row ' + (isCorrect ? 'correct' : 'wrong');
  const badge = isCorrect
    ? '<span class="wai-guess-badge correct">✅ صح!</span>'
    : '<span class="wai-guess-badge wrong">❌ خطأ</span>';
  row.innerHTML = avatarHTML(user,'guess-av') +
    `<div class="wai-guess-user">@${esc(user.nickname)}</div>
     <div class="wai-guess-text">${esc(text)}</div>${badge}`;
  board.appendChild(row);
  board.scrollTop = board.scrollHeight;
}

function waiShowWinner(user) {
  const bonusEnabled = modGetSetting('whoami', 'speedBonusEnabled', false);
  const earlyBonus = waiWinBonus; waiWinBonus = false;
  recordWin(user, 'من أنا؟', (bonusEnabled || earlyBonus) ? 2 : 1);
  document.getElementById('waiw-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('waiw-label').textContent = user.nickname + ' — خمّن الشخصية وكانت: ' + waiCharName + ' 🎉';
  const disp = document.getElementById('waiw-char-display');
  disp.textContent = waiCharName;
  disp.style.display = 'block';
  const wrap = document.getElementById('waiw-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🎭', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname||'?')[0])}</div>`;
  }
  show('whoami-winner');
}

function waiSetWAIGameStatus(s) {
  const strip = document.getElementById('wai-status-strip');
  const btn = document.getElementById('wai-btn-round');
  strip.className = 'status-strip ' + (s === 'active' ? 'active' : s === 'finished' ? 'finished' : 'waiting');
  updateScorePanelForRound(s === 'active');
  if (s === 'waiting') {
    strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في شات البث';
    btn.textContent = '▶ ابدأ الراوند'; btn.disabled = false;
  } else if (s === 'active') {
    strip.innerHTML = '🎭 الراوند شغال — المتابعون يخمنون الشخصية من الوصف!';
    btn.textContent = '⏸ الراوند شغال...'; btn.disabled = true;
  } else if (s === 'finished') {
    strip.innerHTML = '🏆 انتهى الراوند!';
    btn.textContent = '▶ ابدأ راوند جديد'; btn.disabled = false;
  }
}

function waiSetDot(state) {
  const dot = document.getElementById('wai-dot');
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}

function waiAddChatMsg(user, text) {
  const list = document.getElementById('wai-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

// Load saved API key
