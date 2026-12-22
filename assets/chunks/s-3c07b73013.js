
// ==================== CROWN STEAL STATE ====================
let csApiKey = '';
let csUser = '';
let csKeyword = '';
let csWs = null;
let csReconnectTimer = null;
let csReconnectAttempts = 0;
let csConnectedOnce = false;
let csGameStatus = 'waiting';     // waiting -> active -> finished
let csParticipants = new Map();   // uniqueId -> user (joined via keyword)
let csPendingFollowers = new Map();
let csKickedDuringRound = new Set(); // uniqueIds مطرودين أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد
let csHolderUid = null;           // uniqueId of current crown holder
let csStartTime = null;           // performance.now() when current hold started
let csRafId = null;
let csStealAttempts = new Map();  // uniqueId -> عدد محاولات "اسرق" بالراوند الحالي
let CS_HOLD_DURATION = 5; // seconds — overridden per-round from moderator settings
let CS_MAX_STEAL_ATTEMPTS = 2;  // كل شخص له محاولتين سرقة بالراوند — نفس الشيء
let csImmunityEnabled = false;   // مود إضافي: فرصة حماية مؤقتة لحامل التاج
let csSpeedupEnabled = false;    // مود إضافي: مدة الحمل تقل كل ما زادت محاولات السرقة
let csDoubleCrown = false;       // BATMISH: حدث «التاج المزدوج» — الفائز بالراوند ينال نقطتين
let csWinPts = 1;
let csImmuneUntil = 0;           // performance.now() timestamp — حامل التاج محمي حتى هذا الوقت
const CS_IMMUNITY_CHANCE = 0.25;    // فرصة تفعيل الحماية عند إمساك التاج
let CS_IMMUNITY_DURATION = 2;     // ثوانٍ حماية عند تفعيلها
let CS_SPEEDUP_STEP = 0.5;        // ثانية تُخصم من مدة الحمل لكل سرقة ناجحة
let CS_SPEEDUP_MIN = 2;           // أقل مدة حمل ممكنة مع التسارع

function goSetupCrownSteal() { show('setup-crownsteal'); modInitAdvancedSection('crownsteal'); }

// ==================== LAUNCH ====================
function launchCrownSteal() {
    csApiKey = getTikTokApiKey();
  csUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['cs'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['cs'];
  csKeyword = document.getElementById('cs-kw').value.trim();

  if (!homeHasActiveConnection() || !csUser) return csSetStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!csKeyword) return csSetStatus('err','⚠️ أدخل الكلمة المفتاحية');

  scoreCurrentStreamer = csUser;
  ownerRegisterActiveStreamer('cs', csUser, gamePlatform['cs'], 'سرقة التاج');
  contestNoteActivity();
  liveCommandsBoot('cs', csLiveCommandHandlers);

  csSetStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-cs-launch').disabled = true;
  initCSDashboard();
  show('crownsteal');
  homeRegisterGameListener('cs', csHandleEvent);
  document.getElementById('btn-cs-launch').disabled = false;
  document.getElementById('cs-status').className = 'status-msg';
}

function csSetStatus(type, msg) {
  const el = document.getElementById('cs-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== DASHBOARD INIT ====================
function initCSDashboard() {
  document.getElementById('cs-live-user').textContent = strongestStreamerBadgePrefix(csUser) + '@' + csUser;
  document.getElementById('cs-kw-show').textContent = csKeyword;
  document.getElementById('cs-p-count').textContent = '0';
  document.getElementById('cs-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('cs-chat-list').innerHTML = '';
  document.getElementById('cs-log').innerHTML = '';
  document.getElementById('cs-waiting-box').style.display = 'none';
  document.getElementById('cs-crown-box').className = 'cs-crown-box';
  document.getElementById('cs-participants-box').style.display = 'flex';
  if (csRafId) { cancelAnimationFrame(csRafId); csRafId = null; }
  csParticipants.clear();
  csPendingFollowers.clear();
  csKickedDuringRound.clear();
  csStealAttempts.clear();
  csHolderUid = null;
  csStartTime = null;
  csGameStatus = 'waiting';
  csConnectedOnce = false;
  csSetGameStatus('waiting');
  csSetDot('connecting');
}

// ==================== WEBSOCKET ====================
function connectCsKick() {
  if (csReconnectTimer) { clearTimeout(csReconnectTimer); csReconnectTimer = null; }
  if (csWs) { try { csWs.close(1000); } catch(e){} csWs = null; }
  csSetDot('connecting');
  const kickUser = (document.getElementById('cs-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); csSetDot('off'); return; }
  csWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; csHandleEvent(evt); },
    () => { csSetDot('on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      csSetDot('off');
      if (gamePlatform['cs'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      csReconnectAttempts++;
      if (csReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      csReconnectTimer = setTimeout(connectCsKick, 4000);
    }
  );
}

function connectCsYouTube() {
  if (csReconnectTimer) { clearTimeout(csReconnectTimer); csReconnectTimer = null; }
  if (csWs) { try { csWs.close(1000); } catch(e){} csWs = null; }
  csSetDot('connecting');
  const ytUser = (document.getElementById('cs-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); csSetDot('off'); return; }
  csWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; csHandleEvent(evt); },
    () => { csSetDot('on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      csSetDot('off');
      if (gamePlatform['cs'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      csReconnectAttempts++;
      if (csReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      csReconnectTimer = setTimeout(connectCsYouTube, 6000);
    }
  );
}

function connectCsTwitch() {
  if (csReconnectTimer) { clearTimeout(csReconnectTimer); csReconnectTimer = null; }
  if (csWs) { try { csWs.close(1000); } catch(e){} csWs = null; }
  csSetDot('connecting');
  csWs = twitchOpenIRC(csUser,
    (displayName, uniqueId, message) => csHandleEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { csSetDot('on'); toast('✅ متصل بشات تويتش: ' + csUser); },
    (e) => {
      csSetDot('off');
      if (gamePlatform['cs'] !== 'twitch') return;
      csReconnectAttempts++;
      if (csReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      csReconnectTimer = setTimeout(connectCsTwitch, 4000);
    }
  );
}

function connectCSTikTok() {
  if (gamePlatform['cs'] === 'twitch') { connectCsTwitch(); return; }
  if (gamePlatform['cs'] === 'kick') { connectCsKick(); return; }
  if (gamePlatform['cs'] === 'youtube') { connectCsYouTube(); return; }
  csDisconnectWS();
  csSetDot('connecting');
  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const csWsStatus = tiktokGameBridgeStatusHandler(csSetDot, csUser, toast);
  let csWsSock = null;
  csWsSock = csWs = tiktokOpenWS(csUser, '',
    (d) => {
      if (d && d.type === 'bridge_status') { csWsStatus(d); return; }
      csHandleEvent(d);
    },
    () => { csSetDot('on'); csReconnectAttempts = 0; connectCSTikTok._notLiveTries = 0; if (!csConnectedOnce) { toast('✅ متصل ببث @' + csUser); csConnectedOnce = true; } },
    (e) => {
      if (!csWsSock || csWs !== csWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { csSetDot('off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      csSetDot('off');
      if (e.code === 4404) {
        connectCSTikTok._notLiveTries = (connectCSTikTok._notLiveTries || 0) + 1;
        if (connectCSTikTok._notLiveTries <= 3) { csReconnectTimer = setTimeout(connectCSTikTok, 4000 * connectCSTikTok._notLiveTries); return; }
        connectCSTikTok._notLiveTries = 0;
        toast('⚠️ الحساب @' + csUser + ' مو شغال بث الآن');
      }
      else if (e.code === 4400) toast('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (e.code === 1000 || e.code === 4005) toast('📴 البث انتهى');
      else if (csGameStatus !== 'finished' && csReconnectAttempts < 10) {
        csReconnectAttempts++;
        toast('🔄 الاتصال انقطع، إعادة المحاولة...');
        csReconnectTimer = setTimeout(connectCSTikTok, 5000);
      }
    });
  if (!csWsSock) { toast('❌ فشل الاتصال'); csSetDot('off'); return; }
}

function csDisconnectWS() {
  if (csReconnectTimer) { clearTimeout(csReconnectTimer); csReconnectTimer = null; }
  if (csWs) { try { csWs.close(1000); } catch(e){} csWs = null; }
}

// ==================== EVENT HANDLER ====================
function csHandleEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('cs', text, user, {
        participantsMap: csParticipants,
        joinFn: csJoinParticipant,
        // سرقة التاج ما فيها "إنعاش هدايا" أصلاً (بلا EliminatedHistory) —
        // csKickedDuringRound هي أقرب معادل: مطرودين أثناء الراوند الحالي،
        // وcsJoinParticipant نفسها ترفض من هو فيها، فحذفه هو شرط الإنعاش.
        eliminatedSet: csKickedDuringRound,
        isParticipant: (uid) => csParticipants.has(uid),
        statusCheckFn: () => csGameStatus !== 'finished' && csGameStatus !== 'waiting',
        reviveFn: (u) => setTimeout(() => csJoinParticipant(Object.assign({}, u, { isFollower: true })), 3000)
      })) return;
      csAddChatMsg(user, text);

      if (csGameStatus === 'waiting') {
        if (joinTextMatches(text, csKeyword, 'cs', user)) csJoinParticipant(user);
        return;
      }

      if (csGameStatus !== 'active') return;
      if (!csParticipants.has(user.uniqueId)) return;

      if (normalize(text) === normalize('تاج')) {
        if (!csHolderUid) csGrabCrown(user);
      } else if (normalize(text) === normalize('اسرق')) {
        const usedAttempts = csStealAttempts.get(user.uniqueId) || 0;
        if (usedAttempts >= CS_MAX_STEAL_ATTEMPTS) return; // تجاوز عدد المحاولات المسموح — تجاهل (يقلل السبام)
        csStealAttempts.set(user.uniqueId, usedAttempts + 1);
        if (csHolderUid && user.uniqueId !== csHolderUid) csStealCrown(user);
      }
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (csPendingFollowers.has(user.uniqueId)) {
        csPendingFollowers.delete(user.uniqueId);
        csJoinParticipant(user);
      }
    }
  });
}

// ==================== PARTICIPANTS ====================
function csJoinParticipant(user) {
  if (csParticipants.has(user.uniqueId)) return;
  if (csKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  if (!followGateAllows('cs', user)) {
    csPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  csParticipants.set(user.uniqueId, user);
  document.getElementById('cs-p-count').textContent = csParticipants.size;
  announceDeveloperJoinIfApplicable(user);

  const container = document.getElementById('cs-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();

  const tag = buildParticipantChip(user, csParticipants.size, 'cstag-' + user.uniqueId);
  container.appendChild(tag);
  toast('👤 ' + user.nickname + ' انضم!');
  liveRoundsMirror('cs', csParticipants);
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك). إذا كان هو حامل التاج
// حالياً، يوقف العد ويرجع الحالة لوضع "بانتظار من يمسك التاج" — ما فيه حامل
// طبيعي "تالي" يترقّى له.
function csRemoveParticipant(uniqueId) {
  if (!csParticipants.has(uniqueId)) return;
  csParticipants.delete(uniqueId);
  csStealAttempts.delete(uniqueId);
  document.getElementById('cs-p-count').textContent = csParticipants.size;
  const tag = document.getElementById('cstag-' + uniqueId);
  if (tag) tag.remove();

  if (csHolderUid === uniqueId) {
    if (csRafId) { cancelAnimationFrame(csRafId); csRafId = null; }
    csHolderUid = null;
    document.getElementById('cs-crown-box').className = 'cs-crown-box';
    document.getElementById('cs-waiting-box').style.display = 'flex';
  }
  liveRoundsMirror('cs', csParticipants);
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function csKickParticipant(uniqueId) {
  const __u = csParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (csGameStatus !== 'waiting') csKickedDuringRound.add(uniqueId);
  csRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function csOpenKickModal() {
  kickModalOpen('cs', csParticipants, csKickParticipant);
}

function csForceWin(user) {
  if (csGameStatus === 'finished') return;
  if (csRafId) { cancelAnimationFrame(csRafId); csRafId = null; }
  csGameStatus = 'finished';
  csSetGameStatus('finished');
  csShowWinner(user);
}

const csLiveCommandHandlers = {
  join(payload) {
    csJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    csRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = csParticipants.get(payload.uniqueId);
    if (!user) return;
    csForceWin(user);
  },
  forceWinSelf(payload) {
    let user = csParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      csJoinParticipant(user);
    }
    csForceWin(user);
  }
};

// ==================== ROUND START ====================
function startCrownStealRound() {
  if (csGameStatus === 'active') return;
  if (csParticipants.size === 0) { toast('⚠️ لا يوجد مشاركون'); return; }

  CS_HOLD_DURATION = modGetSetting('crownsteal', 'holdDuration', 5);
  CS_MAX_STEAL_ATTEMPTS = modGetSetting('crownsteal', 'maxStealAttempts', 2);
  csImmunityEnabled = modGetSetting('crownsteal', 'immunityEnabled', false);
  CS_IMMUNITY_DURATION = modGetSetting('crownsteal', 'immunityDuration', 2);
  CS_SPEEDUP_STEP = modGetSetting('crownsteal', 'speedupStep', 5) / 10;
  CS_SPEEDUP_MIN = modGetSetting('crownsteal', 'speedupMin', 2);
  csSpeedupEnabled = modGetSetting('crownsteal', 'speedupEnabled', false);
  csImmuneUntil = 0;

  csGameStatus = 'active';
  csSetGameStatus('active');
  contestNoteRoundStarted('cs');
  csHolderUid = null;
  csStealAttempts.clear();
  // يمنع بقاء المطرودين بالراوند السابق مطرودين بالراوند الجديد
  csKickedDuringRound.clear();
  document.getElementById('cs-participants-box').style.display = 'none';
  document.getElementById('cs-waiting-box').style.display = 'flex';
  document.getElementById('cs-crown-box').className = 'cs-crown-box';
  document.getElementById('cs-btn-round').disabled = true;
  document.getElementById('cs-btn-round').textContent = '⏸ الراوند شغال...';
  document.getElementById('cs-log').innerHTML = '';

  toast('👑 الراوند بدأ! اكتبوا "تاج" بالشات لتمسكوا التاج أول!');
}

// ==================== CROWN GRAB ====================
function csGrabCrown(user) {
  csHolderUid = user.uniqueId;
  document.getElementById('cs-waiting-box').style.display = 'none';
  document.getElementById('cs-crown-box').className = 'cs-crown-box show';
  document.getElementById('cs-holder-name').textContent = user.nickname || user.uniqueId;

  addCSLogItem('👑', (user.nickname || user.uniqueId) + ' أمسك التاج!', 'العد بدأ من جديد — ' + CS_HOLD_DURATION + ' ثوانٍ');
  toast('👑 ' + user.nickname + ' أمسك التاج! العد بدأ...');

  csMaybeGrantImmunity(user);
  csStartCountdown();
}

// مود إضافي: فرصة عشوائية (CS_IMMUNITY_CHANCE) تمنح حامل التاج حماية مؤقتة
// من السرقة لمدة CS_IMMUNITY_DURATION ثانية بعد إمساكه التاج.
function csMaybeGrantImmunity(user) {
  if (!csImmunityEnabled) { csImmuneUntil = 0; return; }
  if (Math.random() < CS_IMMUNITY_CHANCE) {
    csImmuneUntil = performance.now() + CS_IMMUNITY_DURATION * 1000;
    addCSLogItem('🛡️', (user.nickname || user.uniqueId) + ' حصل على حماية مؤقتة!', CS_IMMUNITY_DURATION + ' ثوانٍ ما يقدر أحد يسرقه');
    toastFast('🛡️ ' + user.nickname + ' محمي مؤقتاً!');
  } else {
    csImmuneUntil = 0;
  }
}

// ==================== STEAL ====================
function csStealCrown(thief) {
  if (csImmunityEnabled && performance.now() < csImmuneUntil) {
    toastFast('🛡️ حامل التاج محمي حالياً — حاول لاحقاً');
    return;
  }

  const prevHolder = csParticipants.get(csHolderUid);
  const prevName = prevHolder ? prevHolder.nickname : csHolderUid;

  addCSLogItem('🔁', (thief.nickname || thief.uniqueId) + ' سرق التاج من ' + prevName + '!', 'العد يرجع للصفر');
  toast('🔁 ' + thief.nickname + ' سرق التاج من ' + prevName + '!');

  // مود إضافي: كل سرقة ناجحة تقلّل مدة الحمل المطلوبة للفوز، يزيد التوتر تدريجياً
  if (csSpeedupEnabled) {
    CS_HOLD_DURATION = Math.max(CS_SPEEDUP_MIN, CS_HOLD_DURATION - CS_SPEEDUP_STEP);
  }

  csHolderUid = thief.uniqueId;
  document.getElementById('cs-holder-name').textContent = thief.nickname || thief.uniqueId;

  csMaybeGrantImmunity(thief);
  csStartCountdown(); // restart from zero
}

// ==================== COUNTDOWN ====================
function csStartCountdown() {
  if (csRafId) { cancelAnimationFrame(csRafId); csRafId = null; }
  csStartTime = performance.now();

  const circle = document.getElementById('cs-timer-circle');
  const numEl = document.getElementById('cs-timer-num');
  const emoji = document.getElementById('cs-crown-emoji');
  const circumference = 351.86;
  circle.classList.remove('danger');
  emoji.classList.remove('danger');

  function tick() {
    if (csGameStatus !== 'active' || !csHolderUid) return;
    const elapsed = (performance.now() - csStartTime) / 1000;
    const remaining = Math.max(0, CS_HOLD_DURATION - elapsed);

    numEl.textContent = remaining.toFixed(1);
    const fraction = remaining / CS_HOLD_DURATION;
    circle.style.strokeDashoffset = circumference * (1 - fraction);

    if (remaining <= 1.5) { circle.classList.add('danger'); emoji.classList.add('danger'); }
    else { circle.classList.remove('danger'); emoji.classList.remove('danger'); }

    if (remaining <= 0) {
      csRafId = null;
      csFinishRound();
      return;
    }
    csRafId = requestAnimationFrame(tick);
  }
  csRafId = requestAnimationFrame(tick);
}

function csFinishRound() {
  if (csGameStatus !== 'active' || !csHolderUid) return;
  csGameStatus = 'finished';
  csWinPts = csDoubleCrown ? 2 : 1;
  csSetGameStatus('finished');
  const winner = csParticipants.get(csHolderUid);
  if (winner) {
    setTimeout(() => csShowWinner(winner), 500);
  }
}

// ==================== UI HELPERS ====================
function addCSLogItem(icon, text, sub) {
  const log = document.getElementById('cs-log');
  const item = document.createElement('div');
  item.className = 'cs-log-item';
  item.innerHTML = `<div class="cs-log-icon">${icon}</div><div><div class="cs-log-text">${esc(text)}</div><div class="cs-log-sub">${esc(sub)}</div></div>`;
  log.insertBefore(item, log.firstChild);
  while (log.children.length > 20) log.removeChild(log.lastChild);
}

function csShowWinner(user) {
  recordWin(user, 'سرقة التاج', csWinPts); csWinPts = 1;
  document.getElementById('csw-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('csw-label').textContent = user.nickname + ' — صمد 5 ثوانٍ بدون أن يُسرق منه التاج! 👑';
  const wrap = document.getElementById('csw-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '👑', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname||'?')[0])}</div>`;
  }
  show('crownsteal-winner');
}

function csSetGameStatus(s) {
  const strip = document.getElementById('cs-status-strip');
  const btn = document.getElementById('cs-btn-round');
  strip.className = 'status-strip ' + (s === 'active' ? 'active' : s === 'finished' ? 'finished' : 'waiting');
  updateScorePanelForRound(s === 'active');
  if (s === 'waiting') {
    strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في شات البث';
    btn.textContent = '▶ ابدأ الراوند'; btn.disabled = false;
  } else if (s === 'active') {
    strip.innerHTML = '👑 الراوند شغال — أول من يكتب "تاج" يمسكه، ثم "اسرق" للسرقة!';
    btn.textContent = '⏸ الراوند شغال...'; btn.disabled = true;
  } else if (s === 'finished') {
    strip.innerHTML = '🏆 انتهى الراوند!';
    btn.textContent = '▶ ابدأ راوند جديد'; btn.disabled = false;
  }
}

function csSetDot(state) {
  const dot = document.getElementById('cs-dot');
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}

function resetCrownSteal() {
  if (!confirm('إعادة الضبط؟')) return;
  csDisconnectWS();
  csReconnectAttempts = 0;
  initCSDashboard();
  homeRegisterGameListener('cs', csHandleEvent);
  toast('🔄 تم إعادة الضبط');
}

function csAddChatMsg(user, text) {
  const list = document.getElementById('cs-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

// Load saved API key for crown steal setup
