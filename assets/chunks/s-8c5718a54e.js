
// ==================== LAST LETTER STATE ====================
let llApiKey = '';
let llUser = '';
let llKeyword = '';
let llStartWord = '';
let llWs = null;
let llReconnectTimer = null;
let llConnectedOnce = false;
let llReconnectAttempts = 0;
let llGameStatus = 'waiting'; // waiting | active | finished
let llParticipants = new Map();     // uniqueId -> user
let llPendingFollowers = new Map();
let llKickedDuringRound = new Set(); // uniqueIds مطرودين أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد
let llBanLetter = '';       // BATMISH: حرف ممنوع (أي كلمة تحتويه تُقصي قائلها)
let llReturnNext = false;   // BATMISH: الدور الحالي/القادم يبدأ بأول حرف من الكلمة السابقة
let llMinLen = 0;           // BATMISH: أقل عدد حروف للكلمة المقبولة
let llChainLeft = 0;        // BATMISH: عدد الأدوار المتبقية التي يجب ألا تقصر فيها الكلمة عن سابقتها
let llRevivalEnabled = false;
let llRevivalMaxUses = 2;
let llEliminatedHistory = new Set();
let llRevivalCounts = new Map(); // uniqueId -> عدد مرات الانعاش بالهدايا هالراوند
let llRevivalBootedForStreamer = null;
let llRevivalMap = new Map();
let llRevivalUnsub = null;
let llQueue = [];                   // [ uniqueId ] — ترتيب اللعب (الأحياء)
let llEliminated = new Set();       // uniqueIds الخاسرين
let llCurrentIdx = 0;               // index في llQueue
let llCurrentWord = '';             // آخر كلمة قيلت
let llUsedWords = new Set();        // الكلمات المستخدمة
let llCountdownInterval = null;
let llSecondsLeft = 10;
let LL_TURN_SECONDS = 10; // overridden per-round from moderator settings, see startLastLetterRound()
const LL_CIRCUMFERENCE = 276.46;

// ==================== LAST LETTER NAV ====================
function goSetupLastLetter() { show('setup-lastletter'); modInitAdvancedSection('lastletter'); }

// ==================== LAST LETTER SETUP ====================
function launchLastLetter() {
    llApiKey = getTikTokApiKey();
  llUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['ll'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['ll'];
  llKeyword  = document.getElementById('ll-kw').value.trim();
  llStartWord = document.getElementById('ll-startword').value.trim();

  if (!homeHasActiveConnection() || !llUser) return setLLStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!llKeyword)   return setLLStatus('err','⚠️ أدخل الكلمة المفتاحية');
  if (!llStartWord) return setLLStatus('err','⚠️ أدخل الكلمة الأولى');

  scoreCurrentStreamer = llUser;
  ownerRegisterActiveStreamer('ll', llUser, gamePlatform['ll'], 'آخر حرف');
  contestNoteActivity();
  liveCommandsBoot('ll', llLiveCommandHandlers);
  llRevivalBoot(llUser);

  setLLStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-ll-launch').disabled = true;
  initLLDashboard();
  show('lastletter');
  homeRegisterGameListener('ll', handleLLTikTokEvent);
  document.getElementById('btn-ll-launch').disabled = false;
  document.getElementById('ll-status').className = 'status-msg';
}

function setLLStatus(type, msg) {
  const el = document.getElementById('ll-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// load saved key
// ==================== LAST LETTER DASHBOARD INIT ====================
function initLLDashboard() {
  document.getElementById('ll-live-user').textContent = strongestStreamerBadgePrefix(llUser) + '@' + llUser;
  document.getElementById('ll-kw-show').textContent = llKeyword;
  document.getElementById('ll-p-count').textContent = '0';
  document.getElementById('ll-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('ll-chat-list').innerHTML = '';
  document.getElementById('ll-elim-log').innerHTML = '';
  document.getElementById('ll-stage').style.display = 'none';
  document.getElementById('ll-chain-wrap').style.display = 'none';
  document.getElementById('ll-queue-wrap').style.display = 'none';

  llParticipants.clear();
  llPendingFollowers.clear();
  llKickedDuringRound.clear();
  llQueue = [];
  llEliminated.clear();
  llEliminatedHistory.clear();
  llRevivalCounts.clear();
  llCurrentIdx = 0;
  llCurrentWord = llStartWord;
  llUsedWords.clear();
  llUsedWords.add(normalize(llStartWord));
  llGameStatus = 'waiting';
  setLLGameStatus('waiting');
  setDotById('ll-dot','connecting');

  document.getElementById('ll-btn-round').disabled = false;
  document.getElementById('ll-btn-round').textContent = '▶ ابدأ الراوند';
}

// ==================== LAST LETTER TIKTOK ====================
function connectLlKick() {
  if (llReconnectTimer) { clearTimeout(llReconnectTimer); llReconnectTimer = null; }
  if (llWs) { try { llWs.close(1000); } catch(e){} llWs = null; }
  setDotById('ll-dot','connecting');
  const kickUser = (document.getElementById('ll-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); setDotById('ll-dot','off'); return; }
  llWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleLLTikTokEvent(evt); },
    () => { setDotById('ll-dot','on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      setDotById('ll-dot','off');
      if (gamePlatform['ll'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      llReconnectAttempts++;
      if (llReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      llReconnectTimer = setTimeout(connectLlKick, 4000);
    }
  );
}

function connectLlYouTube() {
  if (llReconnectTimer) { clearTimeout(llReconnectTimer); llReconnectTimer = null; }
  if (llWs) { try { llWs.close(1000); } catch(e){} llWs = null; }
  setDotById('ll-dot','connecting');
  const ytUser = (document.getElementById('ll-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); setDotById('ll-dot','off'); return; }
  llWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleLLTikTokEvent(evt); },
    () => { setDotById('ll-dot','on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      setDotById('ll-dot','off');
      if (gamePlatform['ll'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      llReconnectAttempts++;
      if (llReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      llReconnectTimer = setTimeout(connectLlYouTube, 6000);
    }
  );
}

function connectLlTwitch() {
  if (llReconnectTimer) { clearTimeout(llReconnectTimer); llReconnectTimer = null; }
  if (llWs) { try { llWs.close(1000); } catch(e){} llWs = null; }
  setDotById('ll-dot','connecting');
  llWs = twitchOpenIRC(llUser,
    (displayName, uniqueId, message) => handleLLTikTokEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { setDotById('ll-dot','on'); toast('✅ متصل بشات تويتش: ' + llUser); },
    (e) => {
      setDotById('ll-dot','off');
      if (gamePlatform['ll'] !== 'twitch') return;
      llReconnectAttempts++;
      if (llReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      llReconnectTimer = setTimeout(connectLlTwitch, 4000);
    }
  );
}

function connectLLTikTok() {
  if (gamePlatform['ll'] === 'twitch') { connectLlTwitch(); return; }
  if (gamePlatform['ll'] === 'kick') { connectLlKick(); return; }
  if (gamePlatform['ll'] === 'youtube') { connectLlYouTube(); return; }
  if (llReconnectTimer) { clearTimeout(llReconnectTimer); llReconnectTimer = null; }
  if (llWs) { try { llWs.close(1000); } catch(e){} llWs = null; }
  setDotById('ll-dot','connecting');

  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  let llClosedOnce = false;
  const llWsStatus = tiktokGameBridgeStatusHandler((s) => setDotById('ll-dot', s), llUser, toast);
  let llWsSock = null;
  llWsSock = llWs = tiktokOpenWS(llUser, '',
    (data) => {
      if (data && data.type === 'bridge_status') { llWsStatus(data); return; }
      handleLLTikTokEvent(data);
    },
    () => {
      setDotById('ll-dot','on');
      llReconnectAttempts = 0;
      connectLLTikTok._notLiveTries = 0;
      if (!llConnectedOnce) { toast('✅ متصل ببث @' + llUser); llConnectedOnce = true; }
    },
    (e) => {
      if (!llWsSock || llWs !== llWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { setDotById('ll-dot', 'off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      if (llClosedOnce) return; llClosedOnce = true;
      setDotById('ll-dot','off');
      if (e.code === 4404) {
        connectLLTikTok._notLiveTries = (connectLLTikTok._notLiveTries || 0) + 1;
        if (connectLLTikTok._notLiveTries <= 3) { llReconnectTimer = setTimeout(connectLLTikTok, 4000 * connectLLTikTok._notLiveTries); return; }
        connectLLTikTok._notLiveTries = 0;
        toast('⚠️ البث مو شغال');
      }
      else if (e.code === 4400) toast('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (llGameStatus !== 'finished') {
        llReconnectAttempts++;
        if (llReconnectAttempts <= 5) llReconnectTimer = setTimeout(connectLLTikTok, 5000);
        else toast('⚠️ تعذّر الاتصال');
      }
    });
  if (!llWsSock) { toast('❌ فشل الاتصال'); setDotById('ll-dot','off'); return; }
}

function handleLLTikTokEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('ll', text, user, {
        participantsMap: llParticipants,
        joinFn: llJoinParticipant,
        eliminatedSet: llEliminatedHistory,
        isParticipant: (uid) => llParticipants.has(uid),
        statusCheckFn: () => llGameStatus !== 'finished' && llGameStatus !== 'waiting',
        reviveFn: (u) => {
          const revivedUser = Object.assign({}, u, { isFollower: true });
          setTimeout(() => {
            llJoinParticipant(revivedUser);
            if (llGameStatus === 'active' && llParticipants.has(revivedUser.uniqueId) && llQueue.indexOf(revivedUser.uniqueId) === -1) {
              llQueue.push(revivedUser.uniqueId);
              renderQueue();
            }
          }, 3000);
        }
      })) return;
      addLLChatMsg(user, text);

      if (llGameStatus === 'waiting') {
        if (joinTextMatches(text, llKeyword, 'll', user)) llJoinParticipant(user);
      } else if (llGameStatus === 'active') {
        llProcessAnswer(user, text);
      }
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (llPendingFollowers.has(user.uniqueId)) {
        llPendingFollowers.delete(user.uniqueId);
        llJoinParticipant(user);
      }
    }
    if (type === 'WebcastGiftMessage' || type === 'gift') {
      const user = extractUser(msg);
      const giftName = msg.giftName || msg.gift?.name || msg.data?.giftName || 'هدية';
      const diamondCount = Number(msg.diamondCount || msg.gift?.diamond_count || msg.data?.diamondCount || 0) || 0;
      const repeatCount = Number(msg.repeatCount || msg.data?.repeatCount || 1) || 1;
      llHandleGift(user, giftName, diamondCount * repeatCount);
    }
  });
}

// ==================== LAST LETTER JOIN ====================
function llJoinParticipant(user) {
  if (llParticipants.has(user.uniqueId)) return;
  if (llKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  if (!followGateAllows('ll', user)) {
    llPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  llParticipants.set(user.uniqueId, user);
  document.getElementById('ll-p-count').textContent = llParticipants.size;
  announceDeveloperJoinIfApplicable(user);
  const container = document.getElementById('ll-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();
  const tag = buildParticipantChip(user, llParticipants.size, 'll-ptag-' + user.uniqueId);
  container.appendChild(tag);
  toastFast('👤 ' + user.nickname + ' انضم!');
  liveRoundsMirror('ll', llParticipants);
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك) — يشيله من llParticipants
// وكذلك من llQueue لو كان الراوند شغّال، مع تعديل llCurrentIdx بنفس منطق
// llEliminate() الحالي، وإعادة بدء دور اللاعب الحالي لو كان هو نفسه من غادر.
function llRemoveParticipant(uniqueId) {
  if (!llParticipants.has(uniqueId)) return;
  llParticipants.delete(uniqueId);
  document.getElementById('ll-p-count').textContent = llParticipants.size;
  const tag = document.getElementById('ll-ptag-' + uniqueId);
  if (tag) tag.remove();

  const idx = llQueue.indexOf(uniqueId);
  if (idx !== -1) {
    const wasCurrentTurn = (idx === llCurrentIdx);
    llQueue.splice(idx, 1);
    if (llCurrentIdx >= llQueue.length) llCurrentIdx = 0;
    renderQueue();

    if (llQueue.length === 1) {
      const winnerUid = llQueue[0];
      const winner = llParticipants.get(winnerUid);
      setTimeout(() => showLLWinner(winner), 800);
    } else if (llQueue.length === 0) {
      llGameStatus = 'finished';
      setLLGameStatus('finished');
    } else if (wasCurrentTurn) {
      if (llCountdownInterval) { clearInterval(llCountdownInterval); llCountdownInterval = null; }
      setTimeout(() => startTurnFor(llCurrentIdx), 600);
    }
  }
  liveRoundsMirror('ll', llParticipants);
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function llKickParticipant(uniqueId) {
  const __u = llParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (llGameStatus === 'active') llKickedDuringRound.add(uniqueId);
  llRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function llOpenKickModal() {
  kickModalOpen('ll', llParticipants, llKickParticipant);
}

function llForceWin(user) {
  if (llGameStatus === 'finished') return;
  showLLWinner(user);
}

const llLiveCommandHandlers = {
  join(payload) {
    const user = liveCommandBuildSyntheticUser(payload);
    llJoinParticipant(user);
    // لو الراوند شغّال فعلاً، الطابور llQueue انبنى مسبقاً عند بداية الراوند —
    // نضيفه له يدوياً حتى ياخذ دوره ويقدر يُفوَّز.
    if (llGameStatus === 'active' && llParticipants.has(user.uniqueId) && llQueue.indexOf(user.uniqueId) === -1) {
      llQueue.push(user.uniqueId);
      renderQueue();
    }
  },
  leave(payload) {
    llRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = llParticipants.get(payload.uniqueId);
    if (!user) return;
    llForceWin(user);
  },
  forceWinSelf(payload) {
    let user = llParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      llJoinParticipant(user);
      if (llGameStatus === 'active' && llQueue.indexOf(user.uniqueId) === -1) {
        llQueue.push(user.uniqueId);
        renderQueue();
      }
    }
    llForceWin(user);
  }
};

function startLastLetterRound() {
  if (llGameStatus === 'active') return;
  if (llParticipants.size < 2) { toast('⚠️ لازم لاعبين اثنين على الأقل'); return; }

  LL_TURN_SECONDS = modGetSetting('lastletter', 'turnSeconds', 10);
  llRevivalEnabled = modGetSetting('lastletter', 'revivalEnabled', true);
  llRevivalMaxUses = modGetSetting('lastletter', 'revivalMaxUses', 2);

  llGameStatus = 'active';
  setLLGameStatus('active');
  contestNoteRoundStarted('ll');

  // بناء الطابور بشكل عشوائي
  llQueue = [...llParticipants.keys()].sort(() => Math.random() - 0.5);
  llEliminated.clear();
  llCurrentIdx = 0;
  llCurrentWord = llStartWord;
  llUsedWords.clear();
  llUsedWords.add(normalize(llStartWord));

  document.getElementById('ll-stage').style.display = 'flex';
  document.getElementById('ll-chain-wrap').style.display = 'block';
  document.getElementById('ll-queue-wrap').style.display = 'block';
  document.getElementById('ll-btn-round').disabled = true;
  document.getElementById('ll-btn-round').textContent = '⏸ الراوند شغال...';

  // أضف الكلمة الأولى للسلسلة
  addWordToChain(llStartWord, true);
  renderQueue();
  startTurnFor(llCurrentIdx);
  toast('🔡 الراوند بدأ! سلسلة الكلمات انطلقت');
}

function startTurnFor(idx) {
  const uid = llQueue[idx];
  if (!uid) return;
  const user = llParticipants.get(uid);
  if (!user) return;

  // عرض اللاعب الحالي
  const lastChar = llReqChar(llCurrentWord);
  document.getElementById('ll-cur-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('ll-cur-letter').textContent = lastChar;

  // صورة اللاعب
  const wrap = document.getElementById('ll-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'll-player-avatar', esc((user.nickname||'?')[0]), user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="ll-player-avatar-fb">${esc((user.nickname||'?')[0])}</div>`;
  }

  renderQueue();
  startLLCountdown();
  toast(`🎤 دور @${user.nickname} — اجب بكلمة تبدأ بـ "${lastChar}"`);
}

function startLLCountdown() {
  if (llCountdownInterval) clearInterval(llCountdownInterval);
  llSecondsLeft = LL_TURN_SECONDS;
  updateLLTimer(llSecondsLeft, LL_TURN_SECONDS);

  llCountdownInterval = setInterval(() => {
    if (isGamePausedForRevival('ll')) return; // الجولة مجمّدة أثناء أنيميشن الإنعاش
    llSecondsLeft--;
    updateLLTimer(llSecondsLeft, LL_TURN_SECONDS);
    if (llSecondsLeft <= 0) {
      clearInterval(llCountdownInterval);
      llCountdownInterval = null;
      // انتهى الوقت — الشخص يُقصى
      const uid = llQueue[llCurrentIdx];
      const user = llParticipants.get(uid);
      llEliminate(uid, user, 'انتهى وقته ⏰');
    }
  }, 1000);
}

function updateLLTimer(remaining, total) {
  const fraction = Math.max(0, remaining / total);
  const offset = LL_CIRCUMFERENCE * (1 - fraction);
  const circle = document.getElementById('ll-timer-circle');
  const numEl = document.getElementById('ll-timer-num');
  circle.style.strokeDashoffset = offset;
  if (fraction > 0.5) circle.style.stroke = 'var(--green)';
  else if (fraction > 0.25) circle.style.stroke = 'var(--gold)';
  else circle.style.stroke = 'var(--red)';
  numEl.textContent = Math.max(0, remaining);
  numEl.className = 'll-timer-num' + (remaining <= 3 ? ' danger' : '');
}

// ==================== LAST LETTER ANSWER PROCESSING ====================
function llProcessAnswer(user, text) {
  if (isGamePausedForRevival('ll')) return; // الجولة مجمّدة أثناء أنيميشن الإنعاش
  if (llGameStatus !== 'active') return;
  const currentUid = llQueue[llCurrentIdx];
  if (user.uniqueId !== currentUid) return; // مو دوره

  const word = text.trim();
  const normWord = normalize(word);
  const requiredChar = llReqChar(llCurrentWord);

  // تحقق أول حرف
  const firstChar = llGetFirstChar(word);
  if (firstChar !== requiredChar) {
    // كلمة خطأ — يُقصى
    clearInterval(llCountdownInterval); llCountdownInterval = null;
    llEliminate(currentUid, user, `كلمة خطأ — المطلوب تبدأ بـ "${requiredChar}" ❌`);
    return;
  }

  // تحقق التكرار
  if (llUsedWords.has(normWord)) {
    clearInterval(llCountdownInterval); llCountdownInterval = null;
    llEliminate(currentUid, user, `كلمة مكررة! "${word}" قيلت قبل ❌`);
    return;
  }

  // BATMISH: قواعد الأحداث الخاصة (الحرف الممنوع / الطول الأدنى / سلسلة لا تقصر)
  if (llBanLetter && normWord.includes(normalize(llBanLetter))) {
    clearInterval(llCountdownInterval); llCountdownInterval = null;
    llEliminate(currentUid, user, `الحرف الممنوع "${llBanLetter}" موجود في كلمتك ❌`);
    return;
  }
  if (llMinLen > 0 && normWord.length < llMinLen) {
    clearInterval(llCountdownInterval); llCountdownInterval = null;
    llEliminate(currentUid, user, `الكلمة أقصر من ${llMinLen} حروف ❌`);
    return;
  }
  if (llChainLeft > 0 && normWord.length < normalize(llCurrentWord).length) {
    clearInterval(llCountdownInterval); llCountdownInterval = null;
    llEliminate(currentUid, user, `تحدي السلسلة: لا تقصر عن "${llCurrentWord}" ❌`);
    return;
  }
  // صحيح!
  clearInterval(llCountdownInterval); llCountdownInterval = null;
  if (llReturnNext) llReturnNext = false;
  if (llChainLeft > 0) llChainLeft--;
  llUsedWords.add(normWord);
  llCurrentWord = word;
  addWordToChain(word, true);
  toastFast(`✅ ${user.nickname} قال "${word}"!`);

  // انتقل للاعب التالي
  llNextPlayer();
}

function llReqChar(word) { return llReturnNext ? llGetFirstChar(word) : llGetLastChar(word); }

function llGetLastChar(word) {
  const norm = normalize(word);
  return norm[norm.length - 1] || '';
}

function llGetFirstChar(word) {
  return normalize(word)[0] || '';
}

function llEliminate(uid, user, reason) {
  const name = user ? (user.nickname || uid) : uid;
  if (checkAndConsumeImmunity(uid, name)) return; // حصانة مشتراة — ينجو من الإقصاء
  if (llRevivalEnabled && checkAndConsumeRevival(uid, name, llRevivalMap, 'll')) return; // إنعاش بهدية — ينجو أيضاً
  llEliminated.add(uid);
  llEliminatedHistory.add(uid); // يخليه مؤهّل لإنعاش لاحق بهدية

  // أضف لسجل الإقصاء
  addLLElimItem(name, reason);

  // نحذفه من المشاركين فعلياً (لا نتركه "عالق" فيها) — وإلا لو حاول يدخل
  // الراوند مرة ثانية عبر "دخول الراوند"، llJoinParticipant() بترفضه
  // ظناً إنه لسا مشارك، مع إنه مقصى فعلياً من الطابور.
  llParticipants.delete(uid);
  document.getElementById('ll-p-count').textContent = llParticipants.size;
  const tag = document.getElementById('ll-ptag-' + uid);
  if (tag) tag.remove();
  liveRoundsMirror('ll', llParticipants);

  // أزل من الطابور
  llQueue.splice(llCurrentIdx, 1);
  // لا نزيد الـ index لأن الشخص التالي أصبح في نفس الموقع
  if (llCurrentIdx >= llQueue.length) llCurrentIdx = 0;

  // إعادة محاولة مشتراة: يرجع فوراً لنفس الراوند — لازم يكون قبل فحص الفائز
  // مباشرة حتى ما يُعلَن فوز مبكر بسبب نقصه المؤقت من الطابور.
  if (user && checkAndConsumeRetry(uid, name)) {
    llJoinParticipant(user);
    if (llParticipants.has(uid) && llQueue.indexOf(uid) === -1) llQueue.push(uid);
  }

  renderQueue();

  // فحص الفائز
  if (llQueue.length === 1) {
    setTimeout(() => {
      const winnerUid = llQueue[0];
      const winner = llParticipants.get(winnerUid);
      showLLWinner(winner);
    }, 800);
    return;
  } else if (llQueue.length === 0) {
    llGameStatus = 'finished';
    setLLGameStatus('finished');
    return;
  }

  // ابدأ دور اللاعب التالي بعد ثانية
  setTimeout(() => startTurnFor(llCurrentIdx), 1200);
}

function llNextPlayer() {
  llCurrentIdx = (llCurrentIdx + 1) % llQueue.length;
  setTimeout(() => startTurnFor(llCurrentIdx), 600);
}

// ==================== LAST LETTER UI ====================
function addWordToChain(word, isLatest) {
  const container = document.getElementById('ll-chain-words');
  // إزالة latest من الكلمة القديمة
  container.querySelectorAll('.ll-word-tag.latest').forEach(el => el.classList.remove('latest'));
  const tag = document.createElement('div');
  tag.className = 'll-word-tag' + (isLatest ? ' latest' : '');
  tag.textContent = word;
  container.appendChild(tag);
  container.scrollTop = container.scrollHeight;
}

function renderQueue() {
  const list = document.getElementById('ll-queue-list');
  list.innerHTML = '';
  llQueue.forEach((uid, idx) => {
    const user = llParticipants.get(uid);
    const name = user ? (user.nickname || uid) : uid;
    const tag = document.createElement('div');
    tag.className = 'll-queue-tag' + (idx === llCurrentIdx ? ' active-player' : '');
    tag.textContent = (idx === llCurrentIdx ? '🎤 ' : '') + immunityTagPrefix(uid) + name;
    list.appendChild(tag);
  });
}

function addLLElimItem(name, reason) {
  const log = document.getElementById('ll-elim-log');
  const item = document.createElement('div');
  item.className = 'll-elim-item';
  item.innerHTML = `<div class="ll-elim-icon">💀</div><div><div class="ll-elim-text">تم إقصاء ${esc(name)}</div><div class="ll-elim-sub">${esc(reason)}</div></div>`;
  log.insertBefore(item, log.firstChild);
}

function showLLWinner(user) {
  if (llCountdownInterval) { clearInterval(llCountdownInterval); llCountdownInterval = null; }
  llGameStatus = 'finished';
  setLLGameStatus('finished');
  if (!user) return;
  recordWin(user, 'آخر حرف');
  document.getElementById('ll-w-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('ll-w-label').textContent = user.nickname + ' — آخر من بقي في السلسلة! 🎉';
  const wrap = document.getElementById('ll-w-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🏆', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname || '?')[0])}</div>`;
  }
  setTimeout(() => show('lastletter-winner'), 1000);
}

function setLLGameStatus(s) {
  const strip = document.getElementById('ll-status-strip');
  strip.className = 'status-strip ' + (s === 'active' ? 'active' : s === 'finished' ? 'finished' : 'waiting');
  updateScorePanelForRound(s === 'active');
  roundBtnSync('ll-btn-round', s, { idle: '▶ ابدأ الراوند', running: '⏸ الراوند شغال...', again: '▶ ابدأ راوند جديد' }, startLastLetterRound, initLLDashboard);
  if (s === 'waiting')   strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في الشات';
  else if (s === 'active')   strip.innerHTML = '🔡 الراوند شغال — السلسلة تكمل!';
  else if (s === 'finished') strip.innerHTML = '🏆 انتهى الراوند!';
}

function resetLastLetter() {
  if (!confirm('إعادة الضبط؟')) return;
  if (llCountdownInterval) { clearInterval(llCountdownInterval); llCountdownInterval = null; }
  llConnectedOnce = false;
  llReconnectAttempts = 0;
  initLLDashboard();
  homeRegisterGameListener('ll', handleLLTikTokEvent);
  toast('🔄 تم إعادة الضبط');
}

// ==================== إنعاش (REVIVAL) — آخر حرف ====================
function llRevivalBoot(streamerUsername) {
  if (!fb || !streamerUsername) return;
  const lower = streamerUsername.trim().toLowerCase();
  if (llRevivalBootedForStreamer === lower) return;
  llRevivalBootedForStreamer = lower;
  llRevivalMap.clear();
  if (llRevivalUnsub) { llRevivalUnsub(); llRevivalUnsub = null; }

  llRevivalUnsub = fb.onSnapshot(fb.collection(fb.db, 'activeRevivals'), (snap) => {
    llRevivalMap.clear();
    snap.forEach(doc => {
      const data = doc.data();
      if (data.targetStreamerLower !== lower || !data.active || !(data.usesRemaining > 0)) return;
      llRevivalMap.set(data.uniqueId, { docId: doc.id, usesRemaining: data.usesRemaining });
    });
  }, (err) => { /* best-effort */ });
}

function llHandleGift(user, giftName, diamondValue) {
  llLogGiftShare(user, giftName, diamondValue);

  if (!llRevivalEnabled) return;
  if (llParticipants.has(user.uniqueId)) return;
  if (!llEliminatedHistory.has(user.uniqueId)) return;
  if (llGameStatus === 'finished' || llGameStatus === 'waiting') return;
  if (!revivalCountAndCheck(llRevivalCounts, user.uniqueId, llRevivalMaxUses)) return;

  llEliminatedHistory.delete(user.uniqueId);
  triggerGiftRevivalFreeze('ll', user.nickname || user.uniqueId, giftName, null, user);
  const revivedUser = Object.assign({}, user, { isFollower: true });
  setTimeout(() => {
    llJoinParticipant(revivedUser);
    // llJoinParticipant وحدها ما تكفي — لازم يُضاف لـllQueue يدوياً وإلا يبقى
    // "مشارك" بدون أي دور فعلي أبداً (نفس منطق llLiveCommandHandlers.join).
    if (llGameStatus === 'active' && llParticipants.has(revivedUser.uniqueId) && llQueue.indexOf(revivedUser.uniqueId) === -1) {
      llQueue.push(revivedUser.uniqueId);
      renderQueue();
    }
  }, 3000);
  grantRevival(llUser, user.uniqueId, user.nickname).catch(() => {});
}

function llLogGiftShare(user, giftName, diamondValue) {
  if (!fb || !diamondValue) return;
  const shareValue = Math.round(diamondValue * REVIVAL_GIFT_SHARE_PERCENT) / 100;
  if (!shareValue) return;
  try {
    fb.setDoc(fb.doc(fb.collection(fb.db, 'giftShareLog')), {
      streamer: llUser || '', fromUid: user.uniqueId, fromNickname: user.nickname || user.uniqueId,
      giftName, diamondValue, sharePercent: REVIVAL_GIFT_SHARE_PERCENT, shareValue,
      account: REVIVAL_GIFT_SHARE_ACCOUNT, createdAt: fb.serverTimestamp()
    }).catch(() => {});
  } catch (e) { /* best-effort */ }
}

function addLLChatMsg(user, text) {
  const list = document.getElementById('ll-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}
