
// ==================== SNIPER STATE ====================
let sniperApiKey = '';
let sniperUser = '';
let sniperKeyword = '';
let sniperWs = null;
let sniperReconnectTimer = null;
let sniperGameStatus = 'waiting'; // waiting | active | finished
let sniperParticipants = new Map(); // uniqueId -> { user, cell }
let sniperKickedDuringRound = new Set(); // uniqueIds مطرودين أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد
let sniperRevivalEnabled = false;
let sniperRevivalMaxUses = 2;
let sniperEliminatedHistory = new Set();
let sniperRevivalCounts = new Map(); // uniqueId -> عدد مرات الانعاش بالهدايا هالراوند
let sniperRevivalBootedForStreamer = null;
let sniperRevivalMap = new Map();
let sniperRevivalUnsub = null;
let SNIPER_GRID_SIZE = 50;        // overridden per-round from moderator settings (1-100)
let sniperCells = Array.from({length: 51}, () => []); // index 1-N, array of uniqueIds hiding in that cell
let sniperPendingFollowers = new Map();
let selectedWeapon = 'sniper';
let sniperAmmo = { sniper: 25, bomb: 6, nuke: 4 }; // overridden per-round from moderator settings
let sniperConnectedOnce = false;
let sniperReconnectAttempts = 0;
let sniperCellCapacity = 2;      // overridden per-round from moderator settings
let sniperShieldEnabled = false; // مود إضافي: دروع تمتص ضربة واحدة
let sniperShieldCells = new Set(); // المربعات اللي فيها درع هالراوند (تُسحب عشوائياً)
let sniperGoldenZoneEnabled = false; // مود إضافي: منطقة انفجار ذهبية تمنح مكافأة
let sniperGoldenCells = new Set();   // المربعات اللي تعتبر "ذهبية" هالراوند
const SNIPER_SHIELD_COUNT = 3;
const SNIPER_GOLDEN_ZONE_SIZE = 3;

// ==================== SNIPER NAV ====================
function goSetupSniper() { show('setup-sniper'); modInitAdvancedSection('sniper'); }

// ==================== SNIPER SETUP ====================
function launchSniper() {
    sniperApiKey = getTikTokApiKey();
  sniperUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['sniper'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['sniper'];
  sniperKeyword = document.getElementById('sniper-kw').value.trim();

  if (!homeHasActiveConnection() || !sniperUser) return setSniperStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!sniperKeyword) return setSniperStatus('err','⚠️ أدخل الكلمة المفتاحية');

  scoreCurrentStreamer = sniperUser; // سجّل الستريمر الحالي
  ownerRegisterActiveStreamer('sniper', sniperUser, gamePlatform['sniper'], 'القناص');
  contestNoteActivity();
  liveCommandsBoot('sniper', sniperLiveCommandHandlers);
  sniperRevivalBoot(sniperUser);

  setSniperStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-sniper-launch').disabled = true;
  initSniperDashboard();
  show('sniper');
  homeRegisterGameListener('sniper', handleSniperTikTokEvent);
  document.getElementById('btn-sniper-launch').disabled = false;
  document.getElementById('sniper-status').className = 'status-msg';
}

function setSniperStatus(type, msg) {
  const el = document.getElementById('sniper-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== SNIPER DASHBOARD INIT ====================
function initSniperDashboard() {
  document.getElementById('sniper-live-user').textContent = strongestStreamerBadgePrefix(sniperUser) + '@' + sniperUser;
  document.getElementById('sniper-kw-show').textContent = sniperKeyword;
  document.getElementById('sniper-p-count').textContent = '0';
  document.getElementById('sniper-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('sniper-chat-list').innerHTML = '';
  document.getElementById('kill-log').innerHTML = '';
  document.getElementById('weapons-section').style.display = 'none';
  document.getElementById('sniper-btn-round').disabled = false;
  document.getElementById('sniper-btn-round').textContent = '▶ ابدأ الراوند';
  sniperParticipants.clear();
  sniperPendingFollowers.clear();
  sniperKickedDuringRound.clear();
  SNIPER_GRID_SIZE = modGetSetting('sniper', 'gridSize', 50);
  sniperCells = Array.from({length: SNIPER_GRID_SIZE + 1}, () => []);
  sniperCellCapacity = modGetSetting('sniper', 'cellCapacity', 2);
  sniperAmmo.sniper = modGetSetting('sniper', 'ammoSniper', 25);
  sniperAmmo.bomb = modGetSetting('sniper', 'ammoBomb', 6);
  sniperAmmo.nuke = modGetSetting('sniper', 'ammoNuke', 4);
  sniperShieldEnabled = modGetSetting('sniper', 'shieldEnabled', false);
  sniperGoldenZoneEnabled = modGetSetting('sniper', 'goldenZoneEnabled', false);
  sniperRevivalEnabled = modGetSetting('sniper', 'revivalEnabled', true);
  sniperRevivalMaxUses = modGetSetting('sniper', 'revivalMaxUses', 2);
  sniperEliminatedHistory.clear();
  sniperRevivalCounts.clear();
  sniperShieldCells = sniperShieldEnabled ? sniperPickRandomCells(SNIPER_SHIELD_COUNT) : new Set();
  sniperGoldenCells = sniperGoldenZoneEnabled ? sniperPickRandomCells(SNIPER_GOLDEN_ZONE_SIZE, sniperShieldCells) : new Set();
  selectedWeapon = 'sniper';
  sniperGameStatus = 'waiting';
  sniperConnectedOnce = false;
  sniperReconnectAttempts = 0;
  setSniperGameStatus('waiting');
  setDotById('sniper-dot', 'connecting');
  document.getElementById('sniper-grid-size-show').textContent = SNIPER_GRID_SIZE;
  document.getElementById('fire-input').max = SNIPER_GRID_SIZE;
  buildGrid();
}

function buildGrid() {
  const grid = document.getElementById('sniper-grid');
  grid.innerHTML = '';
  for (let i = 1; i <= SNIPER_GRID_SIZE; i++) {
    const cell = document.createElement('div');
    cell.className = 's-cell';
    cell.id = 's-cell-' + i;
    cell.innerHTML = `<div class="s-num">${i}</div><div class="s-name" id="s-name-${i}"></div>`;
    grid.appendChild(cell);
  }
}

// ==================== SNIPER TIKTOK ====================
function connectSniperKick() {
  if (sniperReconnectTimer) { clearTimeout(sniperReconnectTimer); sniperReconnectTimer = null; }
  if (sniperWs) { try { sniperWs.close(1000); } catch(e){} sniperWs = null; }
  setDotById('sniper-dot','connecting');
  const kickUser = (document.getElementById('sniper-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); setDotById('sniper-dot','off'); return; }
  sniperWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleSniperTikTokEvent(evt); },
    () => { setDotById('sniper-dot','on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      setDotById('sniper-dot','off');
      if (gamePlatform['sniper'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      sniperReconnectAttempts++;
      if (sniperReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      sniperReconnectTimer = setTimeout(connectSniperKick, 4000);
    }
  );
}

function connectSniperYouTube() {
  if (sniperReconnectTimer) { clearTimeout(sniperReconnectTimer); sniperReconnectTimer = null; }
  if (sniperWs) { try { sniperWs.close(1000); } catch(e){} sniperWs = null; }
  setDotById('sniper-dot','connecting');
  const ytUser = (document.getElementById('sniper-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); setDotById('sniper-dot','off'); return; }
  sniperWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleSniperTikTokEvent(evt); },
    () => { setDotById('sniper-dot','on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      setDotById('sniper-dot','off');
      if (gamePlatform['sniper'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      sniperReconnectAttempts++;
      if (sniperReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      sniperReconnectTimer = setTimeout(connectSniperYouTube, 6000);
    }
  );
}

function connectSniperTwitch() {
  if (sniperReconnectTimer) { clearTimeout(sniperReconnectTimer); sniperReconnectTimer = null; }
  if (sniperWs) { try { sniperWs.close(1000); } catch(e){} sniperWs = null; }
  setDotById('sniper-dot','connecting');
  sniperWs = twitchOpenIRC(sniperUser,
    (displayName, uniqueId, message) => handleSniperTikTokEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { setDotById('sniper-dot','on'); toast('✅ متصل بشات تويتش: ' + sniperUser); },
    (e) => {
      setDotById('sniper-dot','off');
      if (gamePlatform['sniper'] !== 'twitch') return;
      sniperReconnectAttempts++;
      if (sniperReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      sniperReconnectTimer = setTimeout(connectSniperTwitch, 4000);
    }
  );
}

function connectSniperTikTok() {
  if (gamePlatform['sniper'] === 'twitch') { connectSniperTwitch(); return; }
  if (gamePlatform['sniper'] === 'kick') { connectSniperKick(); return; }
  if (gamePlatform['sniper'] === 'youtube') { connectSniperYouTube(); return; }
  if (sniperReconnectTimer) { clearTimeout(sniperReconnectTimer); sniperReconnectTimer = null; }
  if (sniperWs) { try { sniperWs.close(1000); } catch(e){} sniperWs = null; }
  setDotById('sniper-dot', 'connecting');

  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  let sniperClosedOnce = false;
  const sniperWsStatus = tiktokGameBridgeStatusHandler((s) => setDotById('sniper-dot', s), sniperUser, toast);
  let sniperWsSock = null;
  sniperWsSock = sniperWs = tiktokOpenWS(sniperUser, '',
    (data) => {
      if (data && data.type === 'bridge_status') { sniperWsStatus(data); return; }
      handleSniperTikTokEvent(data);
    },
    () => {
      setDotById('sniper-dot','on');
      sniperReconnectAttempts = 0;
      connectSniperTikTok._notLiveTries = 0;
      if (!sniperConnectedOnce) { toast('✅ متصل ببث @' + sniperUser); sniperConnectedOnce = true; }
    },
    (e) => {
      if (!sniperWsSock || sniperWs !== sniperWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { setDotById('sniper-dot', 'off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      if (sniperClosedOnce) return;
      sniperClosedOnce = true;
      setDotById('sniper-dot','off');
      if (e.code === 4404) {
        connectSniperTikTok._notLiveTries = (connectSniperTikTok._notLiveTries || 0) + 1;
        if (connectSniperTikTok._notLiveTries <= 3) { sniperReconnectTimer = setTimeout(connectSniperTikTok, 4000 * connectSniperTikTok._notLiveTries); return; }
        connectSniperTikTok._notLiveTries = 0;
        toast('⚠️ البث مو شغال');
      }
      else if (e.code === 4400) { toast('❌ يوزر البث غير صحيح — تأكد من كتابته'); }
      else if (sniperGameStatus !== 'finished') {
        sniperReconnectAttempts++;
        if (sniperReconnectAttempts <= 5) {
          sniperReconnectTimer = setTimeout(connectSniperTikTok, 5000);
        } else {
          toast('⚠️ تعذّر الاتصال — تأكد إن البث مفتوح');
        }
      }
    });
  if (!sniperWsSock) { toast('❌ فشل الاتصال'); setDotById('sniper-dot','off'); return; }
}

function handleSniperTikTokEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;

    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('sniper', text, user, {
        participantsMap: sniperParticipants,
        joinFn: (u) => sniperJoinParticipant(u, null),
        chooseSlotFn: sniperAdminChooseSlot,
        eliminatedSet: sniperEliminatedHistory,
        isParticipant: (uid) => sniperParticipants.has(uid),
        statusCheckFn: () => sniperGameStatus !== 'finished' && sniperGameStatus !== 'waiting',
        reviveFn: (u) => {
          const revivedUser = Object.assign({}, u, { isFollower: true });
          setTimeout(() => sniperAdminChooseSlot(revivedUser), 3000);
        }
      })) return;

      addSniperChatMsg(user, text);

      if (sniperGameStatus === 'waiting') {
        // Join: كتب الكلمة المفتاحية
        if (joinTextMatches(text, sniperKeyword, 'sniper', user)) {
          sniperJoinParticipant(user, null);
        }
        // اختار رقم بعد الانضمام
        const num = parseChatNumber(text);
        if (!isNaN(num) && num >= 1 && num <= SNIPER_GRID_SIZE && sniperParticipants.has(user.uniqueId)) {
          sniperChooseCell(user, num);
        }
      }
    }

    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (sniperPendingFollowers.has(user.uniqueId)) {
        sniperPendingFollowers.delete(user.uniqueId);
        sniperJoinParticipant(user, null);
      }
    }

    if (type === 'WebcastGiftMessage' || type === 'gift') {
      const user = extractUser(msg);
      const giftName = msg.giftName || msg.gift?.name || msg.data?.giftName || 'هدية';
      const diamondCount = Number(msg.diamondCount || msg.gift?.diamond_count || msg.data?.diamondCount || 0) || 0;
      const repeatCount = Number(msg.repeatCount || msg.data?.repeatCount || 1) || 1;
      sniperHandleGift(user, giftName, diamondCount * repeatCount);
    }
  });
}

function sniperJoinParticipant(user, cell) {
  if (sniperParticipants.has(user.uniqueId)) return;
  if (sniperKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  if (!followGateAllows('sniper', user)) {
    sniperPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  sniperParticipants.set(user.uniqueId, { user, cell: null });
  document.getElementById('sniper-p-count').textContent = sniperParticipants.size;
  announceDeveloperJoinIfApplicable(user);
  const container = document.getElementById('sniper-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();
  const tag = buildParticipantChip(user, sniperParticipants.size, 'sniper-tag-' + user.uniqueId);
  container.appendChild(tag);
  toastFast('👤 ' + user.nickname + ' انضم! — اكتب رقمك من 1-' + SNIPER_GRID_SIZE);
  liveRoundsMirror('sniper', sniperParticipants);
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك) — يفرّغ مربعه أولاً لو كان
// مختبئاً بمربع، ثم يحذفه من الخريطة. لو صار المتبقّي لاعب واحد فقط، نفس
// سلوك الإقصاء الطبيعي (يفوز تلقائياً).
function sniperRemoveParticipant(uniqueId) {
  const entry = sniperParticipants.get(uniqueId);
  if (!entry) return;
  if (entry.cell !== null) {
    const arr = sniperCells[entry.cell];
    const idx = arr.indexOf(uniqueId);
    if (idx !== -1) arr.splice(idx, 1);
  }
  sniperParticipants.delete(uniqueId);
  document.getElementById('sniper-p-count').textContent = sniperParticipants.size;
  const tag = document.getElementById('sniper-tag-' + uniqueId);
  if (tag) tag.remove();
  liveRoundsMirror('sniper', sniperParticipants);
  if (sniperGameStatus === 'active') checkSniperWinner();
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function sniperKickParticipant(uniqueId) {
  const __v = sniperParticipants.get(uniqueId); const __u = __v && __v.user ? __v.user : __v;
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (sniperGameStatus === 'active') sniperKickedDuringRound.add(uniqueId);
  sniperRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function sniperOpenKickModal() {
  kickModalOpen('sniper', sniperParticipants, sniperKickParticipant);
}

function sniperForceWin(user) {
  if (sniperGameStatus === 'finished') return;
  sniperGameStatus = 'finished';
  setSniperGameStatus('finished');
  showSniperWinner(user);
}

const sniperLiveCommandHandlers = {
  join(payload) {
    const user = liveCommandBuildSyntheticUser(payload);
    sniperJoinParticipant(user, null);
    // امنحه مربعاً فعلياً لو فيه مكان فاضي — بالضبط كأن متابع حقيقي كتب رقماً
    if (sniperParticipants.has(user.uniqueId)) {
      for (let i = 1; i <= SNIPER_GRID_SIZE; i++) {
        if (sniperCells[i].length < sniperCellCapacity) { sniperChooseCell(user, i); break; }
      }
      // لو كل المربعات مليانة، يبقى مشاركاً بدون مربع (مقصود — راجع الخطة)
    }
  },
  leave(payload) {
    sniperRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const entry = sniperParticipants.get(payload.uniqueId);
    if (!entry) return;
    sniperForceWin(entry.user);
  },
  forceWinSelf(payload) {
    let entry = sniperParticipants.get(payload.uniqueId);
    if (!entry) {
      const user = liveCommandBuildSyntheticUser(payload);
      sniperJoinParticipant(user, null);
      entry = sniperParticipants.get(payload.uniqueId);
    }
    if (!entry) return;
    sniperForceWin(entry.user);
  }
};

function sniperChooseCell(user, num) {
  const p = sniperParticipants.get(user.uniqueId);
  if (!p) return;

  // إذا كان عنده مربع قديم، اطرده منه
  if (p.cell !== null) {
    const oldArr = sniperCells[p.cell];
    const idx = oldArr.indexOf(user.uniqueId);
    if (idx !== -1) oldArr.splice(idx, 1);
    updateCellUI(p.cell);
  }

  // المربع يقدر يستوعب أكثر من لاعب حسب إعداد المشرف (افتراضياً 2)
  if (sniperCells[num].length >= sniperCellCapacity) {
    toastFast('❌ المربع ' + num + ' مليان! اختر غيره');
    return;
  }

  p.cell = num;
  sniperCells[num].push(user.uniqueId);
  toastFast('📍 ' + user.nickname + ' اختبأ في مربع سري!');
}

function updateCellUI(num) {
  // الستريمر ما يشوف من مختبئ وين — ما نغيّر أي شي مرئي قبل القنص
  return;
}

// يختار `count` مربع عشوائي فريد من 1-SNIPER_GRID_SIZE، متجنّباً أي مربعات موجودة بـ `exclude`
// (يُستخدم لتوزيع مربعات الدرع والمنطقة الذهبية بدون تداخل بينهما).
function sniperPickRandomCells(count, exclude) {
  const excludeSet = exclude || new Set();
  const pool = [];
  for (let i = 1; i <= SNIPER_GRID_SIZE; i++) if (!excludeSet.has(i)) pool.push(i);
  const picked = new Set();
  while (picked.size < count && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    picked.add(pool[idx]);
    pool.splice(idx, 1);
  }
  return picked;
}

// ==================== SNIPER ROUND ====================
// يطرد أي مشارك ما اختار مربعه بعد (cell === null) قبل ما يبدأ الراوند —
// بدون هذا، هذا اللاعب يبقى بـsniperParticipants للأبد لأنه ما يدخل أي
// sniperCells[num] وما فيه أي طلقة تقدر تصيبه، فيبقى العدّاد عالق فوق صفر
// حتى لو انقنصت كل المربعات فعلياً (checkSniperWinner ما يوصل أبداً لـ
// size===0/1). نفس تنظيف sniperRemoveParticipant بالضبط، بس بالجملة.
function sniperKickUnassignedParticipants() {
  const toRemove = [];
  sniperParticipants.forEach((entry, uniqueId) => { if (entry.cell === null) toRemove.push(uniqueId); });
  toRemove.forEach(uniqueId => {
    sniperParticipants.delete(uniqueId);
    const tag = document.getElementById('sniper-tag-' + uniqueId);
    if (tag) tag.remove();
  });
  if (toRemove.length) {
    document.getElementById('sniper-p-count').textContent = sniperParticipants.size;
    liveRoundsMirror('sniper', sniperParticipants);
    toastFast('🚫 طُرد ' + toRemove.length + ' ما اختاروا مربع قبل بداية الراوند');
  }
}

function startSniperRound() {
  if (sniperGameStatus === 'active') return;
  sniperKickUnassignedParticipants();
  if (sniperParticipants.size === 0) { toast('⚠️ لا يوجد مشاركون'); return; }
  sniperGameStatus = 'active';
  setSniperGameStatus('active');
  document.getElementById('weapons-section').style.display = 'block';
  document.getElementById('sniper-btn-round').disabled = true;
  document.getElementById('sniper-btn-round').textContent = '⏸ الراوند شغال...';
  updateAmmoUI();
  selectWeapon('sniper');
  contestNoteRoundStarted('sniper');
  toast('🎯 الراوند بدأ! اختر سلاحك وابدأ الصيد');
}

function selectWeapon(w) {
  selectedWeapon = w;
  document.querySelectorAll('.weapon-btn').forEach(b => b.classList.remove('active-weapon'));
  document.getElementById('wp-' + w).classList.add('active-weapon');
}

function updateAmmoUI() {
  document.getElementById('ammo-sniper').textContent = sniperAmmo.sniper + ' طلقات';
  document.getElementById('ammo-bomb').textContent = sniperAmmo.bomb + ' استعمالات';
  document.getElementById('ammo-nuke').textContent = sniperAmmo.nuke + ' استعمالات';
  document.getElementById('wp-sniper').disabled = sniperAmmo.sniper <= 0;
  document.getElementById('wp-bomb').disabled = sniperAmmo.bomb <= 0;
  document.getElementById('wp-nuke').disabled = sniperAmmo.nuke <= 0;
}

function fireWeapon() {
  if (isGamePausedForRevival('sniper')) { toast('⏸️ الجولة متوقفة مؤقتاً بسبب إنعاش لاعب...'); return; } // الجولة مجمّدة أثناء أنيميشن الإنعاش
  const val = parseInt(document.getElementById('fire-input').value);
  if (isNaN(val) || val < 1 || val > SNIPER_GRID_SIZE) { toast('⚠️ أدخل رقم من 1 إلى ' + SNIPER_GRID_SIZE); return; }
  if (sniperAmmo[selectedWeapon] <= 0) { toast('⚠️ ما عندك طلقات!'); return; }

  let targets = [];
  if (selectedWeapon === 'sniper') {
    targets = [val];
  } else if (selectedWeapon === 'bomb') {
    // 4 مربعات: val, val+1, val+2, val+3
    targets = [val, val+1, val+2, val+3].filter(n => n >= 1 && n <= SNIPER_GRID_SIZE);
  } else if (selectedWeapon === 'nuke') {
    // 6 مربعات: val-1, val, val+1, val+2, val+3, val+4
    targets = [val-1, val, val+1, val+2, val+3, val+4].filter(n => n >= 1 && n <= SNIPER_GRID_SIZE);
  }

  sniperAmmo[selectedWeapon]--;
  updateAmmoUI();

  const eliminated = [];
  targets.forEach(num => {
    const uids = sniperCells[num].slice();
    const cell = document.getElementById('s-cell-' + num);
    if (cell) {
      cell.classList.add('hit-anim');
      setTimeout(() => cell.classList.remove('hit-anim'), 500);
    }

    // مود الدرع: يمتص الضربة مرة واحدة فقط، ثم يُستهلك ويختفي من هذا المربع
    if (sniperShieldEnabled && sniperShieldCells.has(num) && uids.length > 0) {
      sniperShieldCells.delete(num);
      toastFast('🛡️ مربع ' + num + ' كان فيه درع — امتص الضربة!');
      addKillLogItem(num, []);
      if (cell) cell.classList.add('missed');
      return;
    }

    const elimHere = [];
    const retriers = []; // مشتركين استخدموا إعادة محاولة بهذي الضربة — يُعاد إدخالهم بعد ما يتفرّغ المربع بالكامل
    if (uids.length > 0) {
      uids.forEach(uid => {
        const p = sniperParticipants.get(uid);
        const name = p ? p.user.nickname : uid;
        if (checkAndConsumeImmunity(uid, name)) return; // حصانة مشتراة — تنجو من هذي الطلقة
        if (sniperRevivalEnabled && checkAndConsumeRevival(uid, name, sniperRevivalMap, 'sniper')) return; // إنعاش بهدية — تنجو أيضاً
        elimHere.push({ num, name });
        eliminated.push({ num, name });
        sniperEliminatedHistory.add(uid); // يخليه مؤهّل لإنعاش لاحق بهدية
        if (p && checkAndConsumeRetry(uid, name)) retriers.push(p.user);
        sniperParticipants.delete(uid);
        // إزالة tag
        const tag = document.getElementById('sniper-tag-' + uid);
        if (tag) tag.style.opacity = '0.3';
      });
      sniperCells[num] = [];
      if (cell) { cell.classList.add('eliminated'); cell.classList.remove('occupied'); }
      document.getElementById('s-name-' + num).textContent = '❌';

      // إعادة محاولة مشتراة: بعد ما تفرّغ المربع كامل، رجّع أصحاب إعادة
      // المحاولة بمربع فاضٍ ثاني (نفس منطق sniperLiveCommandHandlers.join).
      retriers.forEach(user => {
        sniperJoinParticipant(user, null);
        if (sniperParticipants.has(user.uniqueId)) {
          for (let i = 1; i <= SNIPER_GRID_SIZE; i++) {
            if (sniperCells[i].length < sniperCellCapacity) { sniperChooseCell(user, i); break; }
          }
        }
      });

      // مود المنطقة الذهبية: إقصاء لاعب من مربع ذهبي يمنحك طلقة إضافية من نفس السلاح
      if (sniperGoldenZoneEnabled && sniperGoldenCells.has(num)) {
        sniperAmmo[selectedWeapon]++;
        updateAmmoUI();
        toastFast('⭐ مربع ذهبي! طلقة إضافية من ' + (selectedWeapon === 'sniper' ? 'القناص' : selectedWeapon === 'bomb' ? 'القنبلة' : 'النووية'));
      }
    } else {
      if (cell) cell.classList.add('missed');
    }
    addKillLogItem(num, elimHere);
  });

  document.getElementById('sniper-p-count').textContent = sniperParticipants.size;
  document.getElementById('fire-input').value = '';

  // فحص الفائز
  checkSniperWinner();
}

function addKillLogItem(num, elimList) {
  const log = document.getElementById('kill-log');
  const item = document.createElement('div');
  const hasPlayers = elimList && elimList.length > 0;
  item.className = 'kill-item ' + (hasPlayers ? 'has-player' : 'empty-hit');
  const weaponEmoji = selectedWeapon === 'sniper' ? '🔫' : selectedWeapon === 'bomb' ? '💣' : '☢️';
  if (hasPlayers) {
    const names = elimList.map(e => esc(e.name)).join('، ');
    item.innerHTML = `<div class="kill-icon">${weaponEmoji}</div><div><div class="kill-text">تم إقصاء ${names}</div><div class="kill-sub">مربع ${num}</div></div>`;
  } else {
    item.innerHTML = `<div class="kill-icon">${weaponEmoji}</div><div><div class="kill-text">مربع ${num} — لا يوجد لاعب</div></div>`;
  }
  log.insertBefore(item, log.firstChild);
  while (log.children.length > 20) log.removeChild(log.lastChild);
}

function checkSniperWinner() {
  const alive = [...sniperParticipants.values()];
  if (alive.length === 1) {
    sniperGameStatus = 'finished';
    setSniperGameStatus('finished');
    setTimeout(() => showSniperWinner(alive[0].user), 700);
  } else if (alive.length === 0) {
    toast('💥 الكل انقصى! لا يوجد فائز');
    setSniperGameStatus('finished');
  }
}

function showSniperWinner(user) {
  recordWin(user, 'القناص');
  document.getElementById('sw-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('sw-label').textContent = user.nickname + ' — آخر من بقي حياً! 🎉';
  const wrap = document.getElementById('sw-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🏆', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname || '?')[0])}</div>`;
  }
  show('sniper-winner');
}

function setSniperGameStatus(s) {
  const strip = document.getElementById('sniper-status-strip');
  strip.className = 'status-strip ' + s;
  updateScorePanelForRound(s === 'active');
  if (s === 'waiting') strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية ثم رقمك';
  else if (s === 'active') strip.innerHTML = '🎯 الراوند شغال — الستريمر يصطاد!';
  else if (s === 'finished') strip.innerHTML = '🏆 انتهى الراوند!';
}

function resetSniper() {
  if (!confirm('إعادة الضبط؟')) return;
  initSniperDashboard();
  toast('🔄 تم إعادة الضبط');
}

// ==================== إنعاش (REVIVAL) — القناص ====================
function sniperRevivalBoot(streamerUsername) {
  if (!fb || !streamerUsername) return;
  const lower = streamerUsername.trim().toLowerCase();
  if (sniperRevivalBootedForStreamer === lower) return;
  sniperRevivalBootedForStreamer = lower;
  sniperRevivalMap.clear();
  if (sniperRevivalUnsub) { sniperRevivalUnsub(); sniperRevivalUnsub = null; }

  sniperRevivalUnsub = fb.onSnapshot(fb.collection(fb.db, 'activeRevivals'), (snap) => {
    sniperRevivalMap.clear();
    snap.forEach(doc => {
      const data = doc.data();
      if (data.targetStreamerLower !== lower || !data.active || !(data.usesRemaining > 0)) return;
      sniperRevivalMap.set(data.uniqueId, { docId: doc.id, usesRemaining: data.usesRemaining });
    });
  }, (err) => { /* best-effort */ });
}

// إذا انعاش، يرجّعه للعبة عبر sniperJoinParticipant + يمنحه مربعاً فاضياً
// فوراً (نفس منطق sniperLiveCommandHandlers.join وretriers أعلاه).
function sniperHandleGift(user, giftName, diamondValue) {
  sniperLogGiftShare(user, giftName, diamondValue);

  if (!sniperRevivalEnabled) return;
  if (sniperParticipants.has(user.uniqueId)) return;
  if (!sniperEliminatedHistory.has(user.uniqueId)) return;
  if (sniperGameStatus === 'finished' || sniperGameStatus === 'waiting') return;
  if (!revivalCountAndCheck(sniperRevivalCounts, user.uniqueId, sniperRevivalMaxUses)) return;

  sniperEliminatedHistory.delete(user.uniqueId);
  triggerGiftRevivalFreeze('sniper', user.nickname || user.uniqueId, giftName, null, user);
  // isFollower=true إجباري — نفس سبب findball: اللاعب اجتاز فحص الفولو أول
  // انضمام، وإرسال هدية لا يضمن isFollower=true بحمولة الحدث نفسها.
  const revivedUser = Object.assign({}, user, { isFollower: true });
  setTimeout(() => {
    sniperJoinParticipant(revivedUser, null);
    if (sniperParticipants.has(revivedUser.uniqueId)) {
      for (let i = 1; i <= SNIPER_GRID_SIZE; i++) {
        if (sniperCells[i].length < sniperCellCapacity) { sniperChooseCell(revivedUser, i); break; }
      }
    }
  }, 3000);
  grantRevival(sniperUser, user.uniqueId, user.nickname).catch(() => {});
}

function sniperLogGiftShare(user, giftName, diamondValue) {
  if (!fb || !diamondValue) return;
  const shareValue = Math.round(diamondValue * REVIVAL_GIFT_SHARE_PERCENT) / 100;
  if (!shareValue) return;
  try {
    fb.setDoc(fb.doc(fb.collection(fb.db, 'giftShareLog')), {
      streamer: sniperUser || '', fromUid: user.uniqueId, fromNickname: user.nickname || user.uniqueId,
      giftName, diamondValue, sharePercent: REVIVAL_GIFT_SHARE_PERCENT, shareValue,
      account: REVIVAL_GIFT_SHARE_ACCOUNT, createdAt: fb.serverTimestamp()
    }).catch(() => {});
  } catch (e) { /* best-effort */ }
}

function addSniperChatMsg(user, text) {
  const list = document.getElementById('sniper-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user, 'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

function setDotById(id, state) {
  const dot = document.getElementById(id);
  if (!dot) return;
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}
