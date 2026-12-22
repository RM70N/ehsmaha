// ==================== CHAT RACE STATE ====================
let crApiKey = '';
let crUser = '';
let crKeyword = '';
let crWs = null;
let crReconnectTimer = null;
let crConnectedOnce = false;
let crReconnectAttempts = 0;
let crGameStatus = 'waiting'; // waiting | active | finished
let crParticipants = new Map(); // uniqueId -> user
let crPendingFollowers = new Map();
let crKickedDuringRound = new Set();
let crProgress = new Map();     // uniqueId -> عدد الخطوات الحالي
let crTrackLength = 20;         // عدد الخطوات المطلوبة للفوز
let crMaxRacers = 10;
let crCarEmojis = ['🚗','🚕','🚙','🚓','🚑','🚒','🏎️','🛻','🚐','🚌'];
let crCarAssign = new Map();    // uniqueId -> إيموجي سيارة ثابت

// ==================== CHAT RACE NAV ====================
function goSetupCr() { show('setup-cr'); }

// ==================== CHAT RACE SETUP ====================
function launchCr() {
    crApiKey = getTikTokApiKey();
  crUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['cr'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['cr'];
  crKeyword = document.getElementById('cr-kw').value.trim();
  crTrackLength = Math.max(5, Math.min(200, parseInt(document.getElementById('cr-tracklen').value, 10) || 20));
  crMaxRacers = Math.max(2, Math.min(30, parseInt(document.getElementById('cr-maxracers').value, 10) || 10));

  if (!homeHasActiveConnection() || !crUser) return setCrStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!crKeyword) return setCrStatus('err','⚠️ أدخل الكلمة المفتاحية');

  scoreCurrentStreamer = crUser;
  ownerRegisterActiveStreamer('cr', crUser, gamePlatform['cr'], 'سباق الشات');
  contestNoteActivity();
  liveCommandsBoot('cr', crLiveCommandHandlers);
  setCrStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-cr-launch').disabled = true;
  initCrDashboard();
  show('cr');
  homeRegisterGameListener('cr', handleCrTikTokEvent);
  document.getElementById('btn-cr-launch').disabled = false;
  document.getElementById('cr-status').className = 'status-msg';
}

function setCrStatus(type, msg) {
  const el = document.getElementById('cr-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== CHAT RACE DASHBOARD INIT ====================
function initCrDashboard() {
  document.getElementById('cr-live-user').textContent = strongestStreamerBadgePrefix(crUser) + '@' + crUser;
  document.getElementById('cr-kw-show').textContent = crKeyword;
  document.getElementById('cr-p-count').textContent = '0';
  document.getElementById('cr-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('cr-chat-list').innerHTML = '';
  document.getElementById('cr-participants-overlay').style.display = '';
  document.getElementById('cr-track-wrap').style.display = 'none';
  document.getElementById('cr-track-wrap').innerHTML = '';
  document.getElementById('cr-btn-round').disabled = false;
  document.getElementById('cr-btn-round').textContent = '▶ ابدأ السباق';

  crParticipants.clear();
  crPendingFollowers.clear();
  crKickedDuringRound.clear();
  crProgress.clear();
  crCarAssign.clear();
  crGameStatus = 'waiting';
  setCrGameStatus('waiting');
  setDotById('cr-dot','connecting');
}

function setCrGameStatus(s) {
  crGameStatus = s;
  const strip = document.getElementById('cr-status-strip');
  strip.className = 'status-strip ' + s;
  if (s === 'waiting') strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في الشات';
  else if (s === 'active') strip.innerHTML = '🏎️ السباق شغال — اكتبوا بالشات عشان تتحرك سياراتكم!';
  else if (s === 'finished') strip.innerHTML = '🏆 انتهى السباق!';
}

// ==================== CHAT RACE TIKTOK/KICK/YOUTUBE/TWITCH ====================
function connectCrKick() {
  if (crReconnectTimer) { clearTimeout(crReconnectTimer); crReconnectTimer = null; }
  if (crWs) { try { crWs.close(1000); } catch(e){} crWs = null; }
  setDotById('cr-dot','connecting');
  const kickUser = (document.getElementById('cr-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); setDotById('cr-dot','off'); return; }
  crWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleCrTikTokEvent(evt); },
    () => { setDotById('cr-dot','on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      setDotById('cr-dot','off');
      if (gamePlatform['cr'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      crReconnectAttempts++;
      if (crReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      crReconnectTimer = setTimeout(connectCrKick, 4000);
    }
  );
}

function connectCrYouTube() {
  if (crReconnectTimer) { clearTimeout(crReconnectTimer); crReconnectTimer = null; }
  if (crWs) { try { crWs.close(1000); } catch(e){} crWs = null; }
  setDotById('cr-dot','connecting');
  const ytUser = (document.getElementById('cr-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); setDotById('cr-dot','off'); return; }
  crWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleCrTikTokEvent(evt); },
    () => { setDotById('cr-dot','on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      setDotById('cr-dot','off');
      if (gamePlatform['cr'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      crReconnectAttempts++;
      if (crReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      crReconnectTimer = setTimeout(connectCrYouTube, 6000);
    }
  );
}

function connectCrTwitch() {
  if (crReconnectTimer) { clearTimeout(crReconnectTimer); crReconnectTimer = null; }
  if (crWs) { try { crWs.close(1000); } catch(e){} crWs = null; }
  setDotById('cr-dot','connecting');
  crWs = twitchOpenIRC(crUser,
    (displayName, uniqueId, message) => handleCrTikTokEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { setDotById('cr-dot','on'); toast('✅ متصل بشات تويتش: ' + crUser); },
    (e) => {
      setDotById('cr-dot','off');
      if (gamePlatform['cr'] !== 'twitch') return;
      crReconnectAttempts++;
      if (crReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      crReconnectTimer = setTimeout(connectCrTwitch, 4000);
    }
  );
}

function connectCrTikTok() {
  if (gamePlatform['cr'] === 'twitch') { connectCrTwitch(); return; }
  if (gamePlatform['cr'] === 'kick') { connectCrKick(); return; }
  if (gamePlatform['cr'] === 'youtube') { connectCrYouTube(); return; }
  if (crReconnectTimer) { clearTimeout(crReconnectTimer); crReconnectTimer = null; }
  if (crWs) { try { crWs.close(1000); } catch(e){} crWs = null; }
  setDotById('cr-dot','connecting');

  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  let crClosedOnce = false;
  const crWsStatus = tiktokGameBridgeStatusHandler((s) => setDotById('cr-dot', s), crUser, toast);
  let crWsSock = null;
  crWsSock = crWs = tiktokOpenWS(crUser, '',
    (data) => {
      if (data && data.type === 'bridge_status') { crWsStatus(data); return; }
      handleCrTikTokEvent(data);
    },
    () => {
      setDotById('cr-dot','on');
      crReconnectAttempts = 0;
      connectCrTikTok._notLiveTries = 0;
      if (!crConnectedOnce) { toast('✅ متصل ببث @' + crUser); crConnectedOnce = true; }
    },
    (e) => {
      if (!crWsSock || crWs !== crWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { setDotById('cr-dot', 'off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      if (crClosedOnce) return;
      crClosedOnce = true;
      setDotById('cr-dot','off');
      if (e.code === 4404) {
        connectCrTikTok._notLiveTries = (connectCrTikTok._notLiveTries || 0) + 1;
        if (connectCrTikTok._notLiveTries <= 3) { crReconnectTimer = setTimeout(connectCrTikTok, 4000 * connectCrTikTok._notLiveTries); return; }
        connectCrTikTok._notLiveTries = 0;
        toast('⚠️ البث مو شغال');
      }
      else if (e.code === 4400) { toast('❌ يوزر البث غير صحيح — تأكد من كتابته'); }
      else if (crGameStatus !== 'finished') {
        crReconnectAttempts++;
        if (crReconnectAttempts <= 5) crReconnectTimer = setTimeout(connectCrTikTok, 5000);
        else toast('⚠️ تعذّر الاتصال — تأكد إن البث مفتوح');
      }
    });
  if (!crWsSock) { toast('❌ فشل الاتصال'); setDotById('cr-dot','off'); return; }
}

function handleCrTikTokEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      // ملاحظة: crJoinParticipant نفسها ترفض الانضمام لو crGameStatus !== 'waiting'
      // (سباق الشات لا يدعم انضماماً متأخراً بمنطقه الأساسي) — أمر "دخول"
      // الإداري هنا يعمل فقط أثناء الانتظار، تماماً كالمتابعين العاديين.
      if (handleAdminChatCommand('cr', text, user, { participantsMap: crParticipants, joinFn: crJoinParticipant })) return;

      // انضمام
      if (crGameStatus === 'waiting') {
        if (joinTextMatches(text, crKeyword, 'cr', user)) crJoinParticipant(user);
      }
      // كل رسالة شات من متسابق مسجل أثناء السباق = خطوة واحدة لسيارته
      else if (crGameStatus === 'active' && crParticipants.has(user.uniqueId)) {
        crAdvance(user.uniqueId, 1, false);
      }

      addCrChatMsg(user, text);
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (crPendingFollowers.has(user.uniqueId)) {
        crPendingFollowers.delete(user.uniqueId);
        crJoinParticipant(user);
      }
    }
    if (type === 'WebcastGiftMessage' || type === 'gift') {
      const user = extractUser(msg);
      const giftName = msg.giftName || msg.gift?.name || msg.data?.giftName || 'هدية';
      const diamondCount = Number(msg.diamondCount || msg.gift?.diamond_count || msg.data?.diamondCount || 0) || 0;
      const repeatCount = Number(msg.repeatCount || msg.data?.repeatCount || 1) || 1;
      crHandleGift(user, giftName, diamondCount * repeatCount);
    }
  });
}

// ==================== CHAT RACE JOIN/LEAVE ====================
function crJoinParticipant(user) {
  if (crParticipants.has(user.uniqueId)) return;
  if (crKickedDuringRound.has(user.uniqueId)) return;
  if (crGameStatus !== 'waiting') return; // ما يقدر ينضم بعد ما السباق يبدأ
  if (crParticipants.size >= crMaxRacers) { toastFast('⚠️ السباق مكتمل — أقصى عدد متسابقين ' + crMaxRacers); return; }
  if (!followGateAllows('cr', user)) {
    crPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل السباق!');
    return;
  }
  crParticipants.set(user.uniqueId, user);
  crProgress.set(user.uniqueId, 0);
  crCarAssign.set(user.uniqueId, crCarEmojis[(crParticipants.size - 1) % crCarEmojis.length]);
  document.getElementById('cr-p-count').textContent = crParticipants.size;
  announceDeveloperJoinIfApplicable(user);
  const container = document.getElementById('cr-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();
  const tag = buildParticipantChip(user, crParticipants.size, 'cr-tag-' + user.uniqueId);
  container.appendChild(tag);
  toastFast('🏎️ ' + user.nickname + ' انضم للسباق!');
  liveRoundsMirror('cr', crParticipants);
}

function crRemoveParticipant(uniqueId) {
  if (!crParticipants.has(uniqueId)) return;
  crParticipants.delete(uniqueId);
  crProgress.delete(uniqueId);
  crCarAssign.delete(uniqueId);
  document.getElementById('cr-p-count').textContent = crParticipants.size;
  const tag = document.getElementById('cr-tag-' + uniqueId);
  if (tag) tag.remove();
  const lane = document.getElementById('cr-lane-' + uniqueId);
  if (lane) lane.remove();
  liveRoundsMirror('cr', crParticipants);
}

function crKickParticipant(uniqueId) {
  if (crGameStatus === 'active') crKickedDuringRound.add(uniqueId);
  crRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المتسابق');
}

function crOpenKickModal() {
  kickModalOpen('cr', crParticipants, crKickParticipant);
}

const crLiveCommandHandlers = {
  join(payload) {
    crJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    crRemoveParticipant(payload.uniqueId);
  }
};

// ==================== CHAT RACE GIFT (تعزيز سرعة) ====================
function crHandleGift(user, giftName, diamondValue) {
  if (!crParticipants.has(user.uniqueId)) return;
  if (crGameStatus !== 'active') return;
  // كل هدية = دفعة أكبر من رسالة عادية — القيمة تتدرج حسب سعر الهدية
  // بالماس (بدون بيانات قيمة = خطوتين افتراضياً بدل خطوة واحدة موحدة)
  let steps = 2;
  if (diamondValue >= 500) steps = 5;
  else if (diamondValue >= 100) steps = 4;
  else if (diamondValue >= 20) steps = 3;
  crAdvance(user.uniqueId, steps, true, giftName);
}

function crShowBoostFlash(user, giftName) {
  const el = document.createElement('div');
  el.className = 'cr-boost-flash';
  el.innerHTML = '🎁 <span>' + esc(user.nickname || user.uniqueId) + ' عزّز سيارته بـ' + esc(giftName) + '!</span>';
  const lane = document.getElementById('cr-lane-' + user.uniqueId);
  if (lane) {
    const rect = lane.getBoundingClientRect();
    el.style.top = (rect.top + rect.height / 2 - 20) + 'px';
    el.style.right = (window.innerWidth - rect.right + 10) + 'px';
  } else {
    el.style.top = '50%';
    el.style.right = '50%';
  }
  document.body.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1400);
}

// ==================== CHAT RACE TRACK / MOVEMENT ====================
function crRenderTrack() {
  const wrap = document.getElementById('cr-track-wrap');
  wrap.innerHTML = '';
  crParticipants.forEach((user, uid) => {
    const lane = document.createElement('div');
    lane.className = 'cr-lane';
    lane.id = 'cr-lane-' + uid;
    lane.innerHTML =
      '<div class="cr-lane-track"></div>' +
      '<div class="cr-car" id="cr-car-' + uid + '">' +
        '<span class="cr-car-name">' + esc(user.nickname || uid) + '</span>' +
        '<span class="cr-car-emoji">' + (crCarAssign.get(uid) || '🚗') + '</span>' +
      '</div>';
    wrap.appendChild(lane);
    crUpdateCarPosition(uid);
  });
}

function crUpdateCarPosition(uid) {
  const car = document.getElementById('cr-car-' + uid);
  if (!car) return;
  const progress = crProgress.get(uid) || 0;
  const pct = Math.min(1, progress / crTrackLength);
  // المسار يتحرك من اليمين (البداية) لليسار (خط النهاية عند العلم 🏁)؛ نحسب
  // المسافة المتبقية كنسبة من عرض المضمار (يُطرح عرض تقريبي للسيارة/العلم)
  const lane = document.getElementById('cr-lane-' + uid);
  const laneWidth = lane ? lane.clientWidth : 700;
  const usable = Math.max(40, laneWidth - 70);
  const rightPx = Math.max(6, usable - (usable * pct));
  car.style.right = rightPx + 'px';
}

function crAdvance(uid, steps, isBoost, giftName) {
  if (!crParticipants.has(uid)) return;
  const cur = crProgress.get(uid) || 0;
  const next = cur + steps;
  crProgress.set(uid, next);
  crUpdateCarPosition(uid);
  if (isBoost) {
    const car = document.getElementById('cr-car-' + uid);
    if (car) {
      car.classList.add('boosted');
      setTimeout(() => car.classList.remove('boosted'), 550);
    }
    crShowBoostFlash(crParticipants.get(uid), giftName || 'هدية');
  }
  if (next >= crTrackLength) {
    crFinishRace(uid);
  }
}

// ==================== CHAT RACE ROUND CONTROL ====================
function startCrRound() {
  if (crGameStatus === 'active') return;
  if (crParticipants.size === 0) { toast('⚠️ لا يوجد متسابقون'); return; }
  crGameStatus = 'active';
  setCrGameStatus('active');
  document.getElementById('cr-btn-round').disabled = true;
  document.getElementById('cr-btn-round').textContent = '⏸ السباق شغال...';
  document.getElementById('cr-participants-overlay').style.display = 'none';
  document.getElementById('cr-track-wrap').style.display = 'flex';
  crRenderTrack();
  contestNoteRoundStarted('cr');
  toast('🏎️ السباق بدأ! اكتبوا بالشات عشان تتحركون');
}

function crFinishRace(winnerUid) {
  if (crGameStatus === 'finished') return;
  crGameStatus = 'finished';
  setCrGameStatus('finished');
  const winnerUser = crParticipants.get(winnerUid);
  const lane = document.getElementById('cr-lane-' + winnerUid);
  if (lane) lane.classList.add('winner');
  document.getElementById('cr-btn-round').disabled = true;
  document.getElementById('cr-btn-round').textContent = '🏁 انتهى السباق';
  if (winnerUser) {
    recordWin(winnerUser, 'سباق الشات');
    setTimeout(() => crShowWinner(winnerUser), 1200);
  }
}

function crShowWinner(user) {
  document.getElementById('cr-w-name').textContent = user.nickname || user.uniqueId;
  const wrap = document.getElementById('cr-w-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🏎️', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname || '?')[0])}</div>`;
  }
  show('cr-winner');
}

function resetCr() {
  initCrDashboard();
  toast('🔄 تم إعادة ضبط السباق');
}

// ==================== CHAT RACE CHAT LOG ====================
function addCrChatMsg(user, text) {
  const list = document.getElementById('cr-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}