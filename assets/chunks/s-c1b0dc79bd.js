
// ==================== BOX STATE ====================
let boxApiKey = '';
let boxUser = '';
let boxKeyword = '';
let boxWs = null;
let boxReconnectTimer = null;
let boxConnectedOnce = false;
let boxReconnectAttempts = 0;
let boxGameStatus = 'waiting'; // waiting | active | finished
let boxParticipants = new Map(); // uniqueId -> user (اللاعبون الأحياء)
let boxPendingFollowers = new Map();
let boxKickedDuringRound = new Set(); // uniqueIds مطرودين أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد
let boxRevivalEnabled = false;
let boxRevivalMaxUses = 2;
let boxEliminatedHistory = new Set();
let boxRevivalCounts = new Map(); // uniqueId -> عدد مرات الانعاش بالهدايا هالراوند
let boxRevivalBootedForStreamer = null;
let boxRevivalMap = new Map();
let boxRevivalUnsub = null;
let boxTurnOrder = [];      // قائمة دور اللعب الحالية (uids)
let boxTurnIdx = 0;         // مؤشر الدور الحالي
let boxImmuneSet = new Map();   // uid -> عدد ضربات الإقصاء المتبقية اللي الحصانة تحميها (عادي: 1، ذهبي: 2)
let boxImmunityUsedUp = false;  // الحصانة ظهرت واستُخدمت مرة بالفعل في اللعبة كلها
let boxArrangement = [];    // ترتيب المحتوى الحالي بالصناديق
let boxPrevArrangement = null; // الترتيب السابق (غير مستخدم حالياً لمنع التكرار، محفوظ للتوافق)
let boxAwaitingPick = false;
let boxCountdownInterval = null;
let boxTimeLimit = 15;
let BOX_COUNT = 3;                    // overridden per-round from moderator settings
let BOX_TIME_LIMIT_DEFAULT = 15;      // overridden per-round from moderator settings
let boxGoldenBoxEnabled = false;      // مود إضافي: صندوق ذهبي (جائزة مضاعفة) + إقصاء ثنائي
let boxDoubleImmunityEnabled = false; // مود إضافي: فرصة ظهور صندوقي حصانة

// ==================== BOX NAV ====================
function goSetupBox() { show('setup-box'); modInitAdvancedSection('box'); }

// ==================== BOX SETUP ====================
function launchBox() {
    boxApiKey = getTikTokApiKey();
  boxUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['box'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['box'];
  boxKeyword = document.getElementById('box-kw').value.trim();

  if (!homeHasActiveConnection() || !boxUser) return setBoxStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!boxKeyword) return setBoxStatus('err','⚠️ أدخل الكلمة المفتاحية');

  scoreCurrentStreamer = boxUser; // سجّل الستريمر الحالي
  ownerRegisterActiveStreamer('box', boxUser, gamePlatform['box'], 'الصندوق العشوائي');
  contestNoteActivity();
  liveCommandsBoot('box', boxLiveCommandHandlers);
  boxRevivalBoot(boxUser);
  setBoxStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-box-launch').disabled = true;
  initBoxDashboard();
  show('box');
  homeRegisterGameListener('box', handleBoxTikTokEvent);
  document.getElementById('btn-box-launch').disabled = false;
  document.getElementById('box-status').className = 'status-msg';
}

function setBoxStatus(type, msg) {
  const el = document.getElementById('box-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== BOX DASHBOARD INIT ====================
function initBoxDashboard() {
  document.getElementById('box-live-user').textContent = strongestStreamerBadgePrefix(boxUser) + '@' + boxUser;
  document.getElementById('box-kw-show').textContent = boxKeyword;
  document.getElementById('box-p-count').textContent = '0';
  document.getElementById('box-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('box-chat-list').innerHTML = '';
  document.getElementById('box-elim-log').innerHTML = '';
  document.getElementById('box-participants-overlay').style.display = '';
  document.getElementById('box-turn-banner').style.display = 'none';
  document.getElementById('box-timer-wrap').style.display = 'none';
  document.getElementById('box-stage').style.display = 'none';
  document.getElementById('box-reveal-banner').className = 'box-reveal-banner';
  document.getElementById('box-btn-round').disabled = false;
  document.getElementById('box-btn-round').textContent = '▶ ابدأ اللعبة';

  boxParticipants.clear();
  boxPendingFollowers.clear();
  boxKickedDuringRound.clear();
  boxTurnOrder = [];
  boxTurnIdx = 0;
  boxImmuneSet.clear();
  boxImmunityUsedUp = false;
  boxArrangement = [];
  boxPrevArrangement = null;
  boxAwaitingPick = false;
  boxEliminatedHistory.clear();
  boxRevivalCounts.clear();
  boxGameStatus = 'waiting';
  if (boxCountdownInterval) { clearInterval(boxCountdownInterval); boxCountdownInterval = null; }
  setBoxGameStatus('waiting');
  setDotById('box-dot','connecting');
}

// ==================== BOX TIKTOK ====================
function connectBoxKick() {
  if (boxReconnectTimer) { clearTimeout(boxReconnectTimer); boxReconnectTimer = null; }
  if (boxWs) { try { boxWs.close(1000); } catch(e){} boxWs = null; }
  setDotById('box-dot','connecting');
  const kickUser = (document.getElementById('box-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); setDotById('box-dot','off'); return; }
  boxWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleBoxTikTokEvent(evt); },
    () => { setDotById('box-dot','on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      setDotById('box-dot','off');
      if (gamePlatform['box'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      boxReconnectAttempts++;
      if (boxReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      boxReconnectTimer = setTimeout(connectBoxKick, 4000);
    }
  );
}

function connectBoxYouTube() {
  if (boxReconnectTimer) { clearTimeout(boxReconnectTimer); boxReconnectTimer = null; }
  if (boxWs) { try { boxWs.close(1000); } catch(e){} boxWs = null; }
  setDotById('box-dot','connecting');
  const ytUser = (document.getElementById('box-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); setDotById('box-dot','off'); return; }
  boxWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleBoxTikTokEvent(evt); },
    () => { setDotById('box-dot','on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      setDotById('box-dot','off');
      if (gamePlatform['box'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      boxReconnectAttempts++;
      if (boxReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      boxReconnectTimer = setTimeout(connectBoxYouTube, 6000);
    }
  );
}

function connectBoxTwitch() {
  if (boxReconnectTimer) { clearTimeout(boxReconnectTimer); boxReconnectTimer = null; }
  if (boxWs) { try { boxWs.close(1000); } catch(e){} boxWs = null; }
  setDotById('box-dot','connecting');
  boxWs = twitchOpenIRC(boxUser,
    (displayName, uniqueId, message) => handleBoxTikTokEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { setDotById('box-dot','on'); toast('✅ متصل بشات تويتش: ' + boxUser); },
    (e) => {
      setDotById('box-dot','off');
      if (gamePlatform['box'] !== 'twitch') return;
      boxReconnectAttempts++;
      if (boxReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      boxReconnectTimer = setTimeout(connectBoxTwitch, 4000);
    }
  );
}

function connectBoxTikTok() {
  if (gamePlatform['box'] === 'twitch') { connectBoxTwitch(); return; }
  if (gamePlatform['box'] === 'kick') { connectBoxKick(); return; }
  if (gamePlatform['box'] === 'youtube') { connectBoxYouTube(); return; }
  if (boxReconnectTimer) { clearTimeout(boxReconnectTimer); boxReconnectTimer = null; }
  if (boxWs) { try { boxWs.close(1000); } catch(e){} boxWs = null; }
  setDotById('box-dot','connecting');

  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  let boxClosedOnce = false;
  const boxWsStatus = tiktokGameBridgeStatusHandler((s) => setDotById('box-dot', s), boxUser, toast);
  let boxWsSock = null;
  boxWsSock = boxWs = tiktokOpenWS(boxUser, '',
    (data) => {
      if (data && data.type === 'bridge_status') { boxWsStatus(data); return; }
      handleBoxTikTokEvent(data);
    },
    () => {
      setDotById('box-dot','on');
      boxReconnectAttempts = 0;
      connectBoxTikTok._notLiveTries = 0;
      if (!boxConnectedOnce) { toast('✅ متصل ببث @' + boxUser); boxConnectedOnce = true; }
    },
    (e) => {
      if (!boxWsSock || boxWs !== boxWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { setDotById('box-dot', 'off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      if (boxClosedOnce) return;
      boxClosedOnce = true;
      setDotById('box-dot','off');
      if (e.code === 4404) {
        connectBoxTikTok._notLiveTries = (connectBoxTikTok._notLiveTries || 0) + 1;
        if (connectBoxTikTok._notLiveTries <= 3) { boxReconnectTimer = setTimeout(connectBoxTikTok, 4000 * connectBoxTikTok._notLiveTries); return; }
        connectBoxTikTok._notLiveTries = 0;
        toast('⚠️ البث مو شغال');
      }
      else if (e.code === 4400) { toast('❌ يوزر البث غير صحيح — تأكد من كتابته'); }
      else if (boxGameStatus !== 'finished') {
        boxReconnectAttempts++;
        if (boxReconnectAttempts <= 5) boxReconnectTimer = setTimeout(connectBoxTikTok, 5000);
        else toast('⚠️ تعذّر الاتصال — تأكد إن البث مفتوح');
      }
    });
  if (!boxWsSock) { toast('❌ فشل الاتصال'); setDotById('box-dot','off'); return; }
}

function handleBoxTikTokEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('box', text, user, {
        participantsMap: boxParticipants,
        joinFn: boxJoinParticipant,
        eliminatedSet: boxEliminatedHistory,
        isParticipant: (uid) => boxParticipants.has(uid),
        statusCheckFn: () => boxGameStatus !== 'finished' && boxGameStatus !== 'waiting',
        reviveFn: (u) => {
          const revivedUser = Object.assign({}, u, { isFollower: true });
          setTimeout(() => {
            boxJoinParticipant(revivedUser);
            if (boxParticipants.has(revivedUser.uniqueId) && !boxTurnOrder.includes(revivedUser.uniqueId)) {
              boxTurnOrder.push(revivedUser.uniqueId);
            }
          }, 3000);
        }
      })) return;

      // اختيار صندوق — فقط صاحب الدور الحالي
      if (boxGameStatus === 'active' && boxAwaitingPick) {
        const currentUid = boxTurnOrder[boxTurnIdx];
        if (currentUid === user.uniqueId) {
          const arabicDigits = { '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9' };
          const n = text.trim().replace(/[٠-٩]/g, d => arabicDigits[d]).replace(/[^0-9]/g, '');
          const picked = parseInt(n, 10);
          if (picked >= 1 && picked <= BOX_COUNT) boxPick(picked);
        }
      }

      // انضمام
      if (boxGameStatus === 'waiting') {
        if (joinTextMatches(text, boxKeyword, 'box', user)) boxJoinParticipant(user);
      }

      addBoxChatMsg(user, text);
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (boxPendingFollowers.has(user.uniqueId)) {
        boxPendingFollowers.delete(user.uniqueId);
        boxJoinParticipant(user);
      }
    }
    if (type === 'WebcastGiftMessage' || type === 'gift') {
      const user = extractUser(msg);
      const giftName = msg.giftName || msg.gift?.name || msg.data?.giftName || 'هدية';
      const diamondCount = Number(msg.diamondCount || msg.gift?.diamond_count || msg.data?.diamondCount || 0) || 0;
      const repeatCount = Number(msg.repeatCount || msg.data?.repeatCount || 1) || 1;
      boxHandleGift(user, giftName, diamondCount * repeatCount);
    }
  });
}

function boxJoinParticipant(user) {
  if (boxParticipants.has(user.uniqueId)) return;
  if (boxKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  if (!followGateAllows('box', user)) {
    boxPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  boxParticipants.set(user.uniqueId, user);
  document.getElementById('box-p-count').textContent = boxParticipants.size;
  announceDeveloperJoinIfApplicable(user);
  const container = document.getElementById('box-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();
  const tag = buildParticipantChip(user, boxParticipants.size, 'box-tag-p-' + user.uniqueId);
  container.appendChild(tag);
  toastFast('👤 ' + user.nickname + ' انضم!');
  liveRoundsMirror('box', boxParticipants);
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك) — بنفس أسلوب boxEliminate:
// يشيله من boxParticipants وboxImmuneSet، وإذا كان الراوند شغّال يشيله كذلك
// من boxTurnOrder. لو كان هو صاحب الدور الحالي فعلياً (كان ينتظر يفتح صندوق)
// نلغي المؤقت وننتقل للدور التالي، ثم نفحص الفوز التلقائي بنفس منطق
// boxAfterElimination.
function boxRemoveParticipant(uniqueId) {
  if (!boxParticipants.has(uniqueId)) return;
  const wasCurrentTurn = boxGameStatus === 'active' && boxTurnOrder[boxTurnIdx] === uniqueId;

  boxParticipants.delete(uniqueId);
  boxImmuneSet.delete(uniqueId);
  document.getElementById('box-p-count').textContent = boxParticipants.size;
  const tag = document.getElementById('box-tag-p-' + uniqueId);
  if (tag) tag.remove();

  if (boxGameStatus === 'active') {
    boxTurnOrder = boxTurnOrder.filter(u => boxParticipants.has(u));
    if (boxTurnIdx >= boxTurnOrder.length) boxTurnIdx = 0;

    if (wasCurrentTurn) {
      boxAwaitingPick = false;
      if (boxCountdownInterval) { clearInterval(boxCountdownInterval); boxCountdownInterval = null; }
      document.getElementById('box-timer-wrap').style.display = 'none';
    }
    boxAfterElimination();
  }
  liveRoundsMirror('box', boxParticipants);
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function boxKickParticipant(uniqueId) {
  const __u = boxParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (boxGameStatus === 'active') boxKickedDuringRound.add(uniqueId);
  boxRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function boxOpenKickModal() {
  kickModalOpen('box', boxParticipants, boxKickParticipant);
}

function boxForceWin(user) {
  if (boxGameStatus === 'finished') return;
  if (boxCountdownInterval) { clearInterval(boxCountdownInterval); boxCountdownInterval = null; }
  boxAwaitingPick = false;
  showBoxWinner(user);
}

const boxLiveCommandHandlers = {
  join(payload) {
    boxJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    boxRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = boxParticipants.get(payload.uniqueId);
    if (!user) return;
    boxForceWin(user);
  },
  forceWinSelf(payload) {
    let user = boxParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      boxJoinParticipant(user);
      user = boxParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    boxForceWin(user);
  }
};

// ==================== BOX ROUND/TURN ====================
function shuffleArr(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function startBoxRound() {
  if (boxGameStatus === 'active') return;
  if (boxParticipants.size < 2) { toast('⚠️ يجب أن يكون هناك لاعبان على الأقل'); return; }

  BOX_COUNT = modGetSetting('box', 'boxCount', 3);
  BOX_TIME_LIMIT_DEFAULT = modGetSetting('box', 'timeLimit', 15);
  boxGoldenBoxEnabled = modGetSetting('box', 'goldenBoxEnabled', false);
  boxDoubleImmunityEnabled = modGetSetting('box', 'doubleImmunityEnabled', false);
  boxRevivalEnabled = modGetSetting('box', 'revivalEnabled', true);
  boxRevivalMaxUses = modGetSetting('box', 'revivalMaxUses', 2);

  boxGameStatus = 'active';
  setBoxGameStatus('active');
  contestNoteRoundStarted('box');
  document.getElementById('box-btn-round').disabled = true;
  document.getElementById('box-btn-round').textContent = '⏸ اللعبة شغالة...';
  document.getElementById('box-participants-overlay').style.display = 'none';
  document.getElementById('box-turn-banner').style.display = 'flex';
  document.getElementById('box-stage').style.display = 'flex';

  boxTurnOrder = shuffleArr([...boxParticipants.keys()]);
  boxTurnIdx = 0;
  toast('🎁 اللعبة بدأت! كل واحد يختار صندوقه بدوره');
  boxStartTurn();
}

// يبني محتوى الصناديق حسب BOX_COUNT: يوزّع إقصاء/حصانة بالتساوي قدر الإمكان
// (الإقصاء ياخذ الفائض الفردي)، ثم يستبدل عشوائياً بفرصة 60% صندوق إقصاء
// بـ"إقصاء ثنائي" وصندوق حصانة بـ"ذهبي" إذا مفعّلين، أو يضيف حصانة ثانية.
function boxBuildContents() {
  const n = BOX_COUNT;
  const elimCount = Math.ceil(n / 2);
  const immuneCount = n - elimCount;
  let contents = [];
  for (let i = 0; i < elimCount; i++) contents.push('elim');
  for (let i = 0; i < immuneCount; i++) contents.push('immune');

  if (boxGoldenBoxEnabled && Math.random() < 0.6) {
    const elimIdx = contents.indexOf('elim');
    const immuneIdx = contents.indexOf('immune');
    if (elimIdx !== -1) contents[elimIdx] = 'elim2'; // إقصاء ثنائي
    if (immuneIdx !== -1) contents[immuneIdx] = 'golden'; // جائزة مضاعفة
  }
  if (boxDoubleImmunityEnabled && Math.random() < 0.5) {
    const elimIdx = contents.lastIndexOf('elim');
    if (elimIdx !== -1) contents[elimIdx] = 'immune';
  }

  return shuffleArr(contents);
}

function boxRenderStage() {
  const stage = document.getElementById('box-stage');
  stage.innerHTML = '';
  for (let i = 1; i <= BOX_COUNT; i++) {
    const item = document.createElement('div');
    item.className = 'box-item';
    item.id = 'box-item-' + i;
    item.setAttribute('data-n', i);
    item.innerHTML = `<div class="box-num">${i}️⃣</div><div class="box-shape">🎁</div><div class="box-result-tag" id="box-tag-${i}"></div>`;
    stage.appendChild(item);
  }
}

function boxStartTurn() {
  // تخطّي أي لاعب مقصى (احتياطاً)
  while (boxTurnOrder.length && !boxParticipants.has(boxTurnOrder[boxTurnIdx])) {
    boxTurnOrder.splice(boxTurnIdx, 1);
    if (boxTurnIdx >= boxTurnOrder.length) boxTurnIdx = 0;
  }
  if (boxTurnOrder.length === 0) return;

  const uid = boxTurnOrder[boxTurnIdx];
  const user = boxParticipants.get(uid);
  document.getElementById('box-turn-name').textContent = user ? (user.nickname || user.uniqueId) : '—';
  document.getElementById('box-turn-immune').style.display = boxImmuneSet.has(uid) ? 'inline-block' : 'none';
  document.getElementById('box-reveal-banner').className = 'box-reveal-banner';

  // جهّز الصناديق (تُبنى من جديد كل دور لأن العدد قد يتغيّر من إعدادات المشرف)
  boxRenderStage();

  boxArrangement = boxBuildContents();
  boxPrevArrangement = boxArrangement;

  boxAwaitingPick = true;
  boxTimeLimit = BOX_TIME_LIMIT_DEFAULT;
  boxRunTimer(boxTimeLimit);
}

function boxRunTimer(timeLimit) {
  if (boxCountdownInterval) { clearInterval(boxCountdownInterval); boxCountdownInterval = null; }
  document.getElementById('box-timer-wrap').style.display = 'block';
  updateBoxTimerUI(timeLimit, timeLimit);
  let remaining = timeLimit;
  boxCountdownInterval = setInterval(() => {
    if (isGamePausedForRevival('box')) return; // الجولة مجمّدة أثناء أنيميشن الإنعاش
    remaining -= 0.1;
    if (remaining <= 0) {
      clearInterval(boxCountdownInterval);
      boxCountdownInterval = null;
      updateBoxTimerUI(0, timeLimit);
      if (boxAwaitingPick) boxPick(1 + Math.floor(Math.random() * BOX_COUNT)); // اختيار تلقائي عشوائي
      return;
    }
    updateBoxTimerUI(remaining, timeLimit);
  }, 100);
}

function updateBoxTimerUI(remaining, total) {
  const circumference = 238.76;
  const fraction = Math.max(0, remaining / total);
  const offset = circumference * (1 - fraction);
  const circle = document.getElementById('box-circle');
  const numEl = document.getElementById('box-timer-num');
  circle.style.strokeDashoffset = offset;
  if (fraction > 0.5) circle.style.stroke = 'var(--green)';
  else if (fraction > 0.25) circle.style.stroke = 'var(--gold)';
  else circle.style.stroke = 'var(--red)';
  numEl.textContent = Math.ceil(remaining);
}

function boxPick(n) {
  if (isGamePausedForRevival('box')) return; // الجولة مجمّدة أثناء أنيميشن الإنعاش
  if (!boxAwaitingPick) return;
  boxAwaitingPick = false;
  if (boxCountdownInterval) { clearInterval(boxCountdownInterval); boxCountdownInterval = null; }
  document.getElementById('box-timer-wrap').style.display = 'none';

  const uid = boxTurnOrder[boxTurnIdx];
  const user = boxParticipants.get(uid);
  const name = user ? (user.nickname || user.uniqueId) : '—';
  const content = boxArrangement[n - 1];
  const item = document.getElementById('box-item-' + n);
  const tag = document.getElementById('box-tag-' + n);

  item.classList.add('picked');

  setTimeout(() => {
    const banner = document.getElementById('box-reveal-banner');

    if (content === 'elim' || content === 'elim2') {
      const isDouble = content === 'elim2';
      if (boxImmuneSet.has(uid)) {
        // محمي بالحصانة — ينجو ويُستهلك ضربة واحدة من رصيد الحماية
        const remaining = boxImmuneSet.get(uid) - 1;
        if (remaining <= 0) boxImmuneSet.delete(uid); else boxImmuneSet.set(uid, remaining);
        item.classList.add('opened','elim');
        item.querySelector('.box-shape').textContent = '💀';
        tag.textContent = isDouble ? 'إقصاء ثنائي' : 'إقصاء';
        banner.className = 'box-reveal-banner saved show';
        banner.textContent = '🛡️ ' + name + ' فتح صندوق الإقصاء لكن نجا !' + (remaining > 0 ? ' (تبقى ' + remaining + ' حماية)' : '');
        toastFast('🛡️ ' + name + ' نجا بسبب الحصانة!');
        if (remaining <= 0) document.getElementById('box-turn-immune').style.display = 'none';
        // مود الإقصاء الثنائي: حتى لو الصامد نجا بالحصانة، لازم شخص ثاني عشوائي ينقصي
        if (isDouble) boxEliminateRandomOther(uid);
        setTimeout(boxAdvanceTurn, 2200);
      } else {
        item.classList.add('opened','elim');
        item.querySelector('.box-shape').textContent = '💀';
        tag.textContent = isDouble ? 'إقصاء ثنائي' : 'إقصاء';
        banner.className = 'box-reveal-banner elim show';
        boxEliminate(uid, name);
        let secondName = null;
        if (isDouble) secondName = boxEliminateRandomOther(uid);
        banner.textContent = secondName
          ? '💀 ' + name + ' وَ' + secondName + ' انقصوا معاً — صندوق الإقصاء الثنائي!'
          : '💀 ' + name + ' حصل على صندوق الإقصاء — تم إقصاؤه!';
        toastFast('💀 ' + name + ' تم إقصاؤه!' + (secondName ? ' ومعه ' + secondName : ''));
        setTimeout(() => boxAfterElimination(), 2200);
      }
    } else if (content === 'immune' || content === 'golden') {
      const isGolden = content === 'golden';
      boxImmuneSet.set(uid, isGolden ? 2 : 1);
      item.classList.add('opened','immune');
      item.querySelector('.box-shape').textContent = isGolden ? '⭐' : '🛡️';
      tag.textContent = isGolden ? 'حصانة ذهبية' : 'حصانة';
      banner.className = 'box-reveal-banner immune show';
      banner.textContent = isGolden
        ? '⭐ ' + name + ' حصل على الصندوق الذهبي — حصانة تحمي دورتين!'
        : '🛡️ ' + name + ' حصل على صندوق الحصانة!';
      toastFast((isGolden ? '⭐ ' : '🛡️ ') + name + ' حصل على حصانة!');
      setTimeout(boxAdvanceTurn, 2200);
    } else if (content === 'sacrifice') {   // BATMISH: صندوق التضحية — يتنازل الفاتح عن حصانته ويمنحها للاعب آخر
      const others = [...boxParticipants.keys()].filter(u => u !== uid);
      const had = boxImmuneSet.has(uid);
      if (had) boxImmuneSet.delete(uid);
      const target = others.length ? others[Math.floor(Math.random() * others.length)] : null;
      if (target) boxImmuneSet.set(target, (boxImmuneSet.get(target) || 0) + 1);
      const tUser = target ? boxParticipants.get(target) : null;
      item.classList.add('opened','immune');
      item.querySelector('.box-shape').textContent = '🎁';
      tag.textContent = 'تضحية';
      banner.className = 'box-reveal-banner immune show';
      banner.textContent = '🎁 ' + name + (had ? ' تنازل عن حصانته ومنحها' : ' ضحّى بصندوقه ومنح حصانة') + (tUser ? ' لـ ' + (tUser.nickname || tUser.uniqueId) : ' (لا أحد غيره)') + '!';
      toastFast('🎁 صندوق التضحية!');
      setTimeout(boxAdvanceTurn, 2200);
    } else {
      item.classList.add('opened','empty');
      item.querySelector('.box-shape').textContent = '🌀';
      tag.textContent = 'ولا شيء';
      banner.className = 'box-reveal-banner empty show';
      banner.textContent = '🌀 ' + name + ' فتح الصندوق — ولا شيء، استمر باللعب!';
      toastFast('🌀 ' + name + ' ولا شيء هالمرة');
      setTimeout(boxAdvanceTurn, 2200);
    }
  }, 450);
}

// يقصي لاعباً عشوائياً آخر من الباقين على قيد الحياة (لمود صندوق الإقصاء الثنائي).
// يتجاهل من هو محمي بالحصانة — يختار من بين غير المحميين إن أمكن.
function boxEliminateRandomOther(excludeUid) {
  const candidates = [...boxParticipants.keys()].filter(id => id !== excludeUid && !boxImmuneSet.has(id) && !immunityMap.has(id));
  const pool = candidates.length ? candidates : [...boxParticipants.keys()].filter(id => id !== excludeUid);
  if (!pool.length) return null;
  const pickedUid = pool[Math.floor(Math.random() * pool.length)];
  const user = boxParticipants.get(pickedUid);
  const name = user ? (user.nickname || user.uniqueId) : '—';
  boxEliminate(pickedUid, name);
  return name;
}

function boxEliminate(uid, name) {
  if (checkAndConsumeImmunity(uid, name)) return; // حصانة مشتراة — ينجو من الإقصاء
  if (boxRevivalEnabled && checkAndConsumeRevival(uid, name, boxRevivalMap, 'box')) return; // إنعاش بهدية — ينجو أيضاً
  const user = boxParticipants.get(uid);
  boxParticipants.delete(uid);
  boxEliminatedHistory.add(uid); // يخليه مؤهّل لإنعاش لاحق بهدية
  boxImmuneSet.delete(uid);
  document.getElementById('box-p-count').textContent = boxParticipants.size;
  const tagP = document.getElementById('box-tag-p-' + uid);
  if (tagP) tagP.style.opacity = '0.3';
  addBoxElimItem(name);

  // إعادة محاولة مشتراة: يرجع فوراً لنفس الراوند، ولازم نضيفه أيضاً لترتيب
  // الأدوار (boxTurnOrder) وإلا يبقى بالمشاركين بدون ما ياخذ دوره أبداً.
  if (user && checkAndConsumeRetry(uid, name)) {
    boxJoinParticipant(user);
    if (boxParticipants.has(uid) && !boxTurnOrder.includes(uid)) boxTurnOrder.push(uid);
  }
}

function boxAfterElimination() {
  const alive = boxParticipants.size;
  if (alive === 1) {
    const winner = [...boxParticipants.values()][0];
    setTimeout(() => showBoxWinner(winner), 500);
  } else if (alive === 0) {
    boxGameStatus = 'finished';
    setBoxGameStatus('finished');
  } else {
    boxAdvanceTurn();
  }
}

function boxAdvanceTurn() {
  if (boxGameStatus === 'finished') return;
  if (boxParticipants.size <= 1) { boxAfterElimination(); return; }
  // احذف اللاعبين المقصيين من قائمة الدور
  boxTurnOrder = boxTurnOrder.filter(u => boxParticipants.has(u));
  if (boxTurnOrder.length === 0) return;
  boxTurnIdx = (boxTurnIdx + 1) % boxTurnOrder.length;
  boxStartTurn();
}

function showBoxWinner(user) {
  boxGameStatus = 'finished';
  setBoxGameStatus('finished');
  recordWin(user, 'الصندوق العشوائي');
  document.getElementById('box-w-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('box-w-label').textContent = (user.nickname || user.uniqueId) + ' — آخر من بقي في اللعبة! 🎉';
  const wrap = document.getElementById('box-w-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🎁', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname || '?')[0])}</div>`;
  }
  setTimeout(() => show('box-winner'), 1000);
}

function addBoxElimItem(name) {
  const log = document.getElementById('box-elim-log');
  const item = document.createElement('div');
  item.className = 'box-elim-item';
  item.innerHTML = `<div class="box-elim-icon">💀</div><div><div class="box-elim-text">${esc(name)} فتح صندوق الإقصاء</div></div>`;
  log.insertBefore(item, log.firstChild);
}

function setBoxGameStatus(s) {
  const strip = document.getElementById('box-status-strip');
  strip.className = 'status-strip ' + (s === 'active' ? 'active' : s === 'finished' ? 'finished' : 'waiting');
  updateScorePanelForRound(s === 'active');
  roundBtnSync('box-btn-round', s, { idle: '▶ ابدأ اللعبة', running: '⏸ اللعبة شغالة...', again: '▶ ابدأ لعبة جديدة' }, startBoxRound, initBoxDashboard);
  if (s === 'waiting')  strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في الشات';
  else if (s === 'active')   strip.innerHTML = '🎁 اللعبة شغالة — اختر رقم صندوقك بالشات (1، 2، 3)!';
  else if (s === 'finished') strip.innerHTML = '🏆 انتهت اللعبة!';
}

function resetBox() {
  if (!confirm('إعادة الضبط؟')) return;
  if (boxCountdownInterval) { clearInterval(boxCountdownInterval); boxCountdownInterval = null; }
  boxConnectedOnce = false;
  boxReconnectAttempts = 0;
  initBoxDashboard();
  homeRegisterGameListener('box', handleBoxTikTokEvent);
  toast('🔄 تم إعادة الضبط');
}

// ==================== إنعاش (REVIVAL) — الصندوق العشوائي ====================
function boxRevivalBoot(streamerUsername) {
  if (!fb || !streamerUsername) return;
  const lower = streamerUsername.trim().toLowerCase();
  if (boxRevivalBootedForStreamer === lower) return;
  boxRevivalBootedForStreamer = lower;
  boxRevivalMap.clear();
  if (boxRevivalUnsub) { boxRevivalUnsub(); boxRevivalUnsub = null; }

  boxRevivalUnsub = fb.onSnapshot(fb.collection(fb.db, 'activeRevivals'), (snap) => {
    boxRevivalMap.clear();
    snap.forEach(doc => {
      const data = doc.data();
      if (data.targetStreamerLower !== lower || !data.active || !(data.usesRemaining > 0)) return;
      boxRevivalMap.set(data.uniqueId, { docId: doc.id, usesRemaining: data.usesRemaining });
    });
  }, (err) => { /* best-effort */ });
}

// عند الإنعاش يرجّعه للمشاركين ولازم يُضاف لترتيب الأدوار (boxTurnOrder) وإلا
// يبقى بالمشاركين بدون ما ياخذ دوره أبداً — نفس منطق فرع إعادة المحاولة.
function boxHandleGift(user, giftName, diamondValue) {
  boxLogGiftShare(user, giftName, diamondValue);

  if (!boxRevivalEnabled) return;
  if (boxParticipants.has(user.uniqueId)) return;
  if (!boxEliminatedHistory.has(user.uniqueId)) return;
  if (boxGameStatus === 'finished' || boxGameStatus === 'waiting') return;
  if (!revivalCountAndCheck(boxRevivalCounts, user.uniqueId, boxRevivalMaxUses)) return;

  boxEliminatedHistory.delete(user.uniqueId);
  triggerGiftRevivalFreeze('box', user.nickname || user.uniqueId, giftName, null, user);
  const revivedUser = Object.assign({}, user, { isFollower: true });
  setTimeout(() => {
    boxJoinParticipant(revivedUser);
    if (boxParticipants.has(revivedUser.uniqueId) && !boxTurnOrder.includes(revivedUser.uniqueId)) {
      boxTurnOrder.push(revivedUser.uniqueId);
    }
  }, 3000);
  grantRevival(boxUser, user.uniqueId, user.nickname).catch(() => {});
}

function boxLogGiftShare(user, giftName, diamondValue) {
  if (!fb || !diamondValue) return;
  const shareValue = Math.round(diamondValue * REVIVAL_GIFT_SHARE_PERCENT) / 100;
  if (!shareValue) return;
  try {
    fb.setDoc(fb.doc(fb.collection(fb.db, 'giftShareLog')), {
      streamer: boxUser || '', fromUid: user.uniqueId, fromNickname: user.nickname || user.uniqueId,
      giftName, diamondValue, sharePercent: REVIVAL_GIFT_SHARE_PERCENT, shareValue,
      account: REVIVAL_GIFT_SHARE_ACCOUNT, createdAt: fb.serverTimestamp()
    }).catch(() => {});
  } catch (e) { /* best-effort */ }
}

function addBoxChatMsg(user, text) {
  const list = document.getElementById('box-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

