
// ==================== HZ STATE (ضربة الحظ) ====================
let hzApiKey = '';
let hzUser = '';
let hzKeyword = '';
let hzGameStatus = 'waiting'; // waiting | active | finished
let hzParticipants = new Map(); // uniqueId -> { user, cell }
let hzKickedDuringRound = new Set();
let hzRevivalEnabled = false;
let hzRevivalMaxUses = 2;
let hzEliminatedHistory = new Set();
let hzRevivalCounts = new Map();
let hzRevivalBootedForStreamer = null;
let hzRevivalMap = new Map();
let hzRevivalUnsub = null;
let HZ_GRID_SIZE = 60;            // overridden per-round from moderator settings (1-100)
let hzCells = Array.from({length: 61}, () => null); // index 1-N -> uniqueId مختبئ أو null
let hzPendingFollowers = new Map();
let hzConnectedOnce = false;
let hzReconnectAttempts = 0;
let hzMaxClicks = 15;             // overridden per-round from moderator settings — عدد الضغطات المسموحة للستريمر بالراوند
let hzClicksUsed = 0;
// BATMISH (أحداث خاصة): صناديق مكافأة / درع نجاة لاعب / فتح صندوقين بنقرة واحدة — كلها فارغة افتراضياً ولا تؤثر على اللعبة العادية
let hzBonusCells = new Set(), hzBonusClicks = 3, hzShield = new Set(), hzDoubleNext = false;
let hzMystery = new Set();   // BATMISH حدث «الصندوق الغامض»: صناديق لا يُعرف مفعولها إلا عند فتحها

// ==================== HZ NAV ====================
function goSetupHz() { show('setup-hz'); modInitAdvancedSection('hz'); }

// ==================== HZ SETUP ====================
function launchHz() {
  hzApiKey = getTikTokApiKey();
  hzUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['hz'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['hz'];
  hzKeyword = document.getElementById('hz-kw').value.trim();

  if (!homeHasActiveConnection() || !hzUser) return setHzStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!hzKeyword) return setHzStatus('err','⚠️ أدخل الكلمة المفتاحية');

  scoreCurrentStreamer = hzUser;
  ownerRegisterActiveStreamer('hz', hzUser, gamePlatform['hz'], 'مين بالصندوق؟');
  contestNoteActivity();
  liveCommandsBoot('hz', hzLiveCommandHandlers);
  hzRevivalBoot(hzUser);

  setHzStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-hz-launch').disabled = true;
  initHzDashboard();
  show('hz');
  homeRegisterGameListener('hz', handleHzTikTokEvent);
  document.getElementById('btn-hz-launch').disabled = false;
  document.getElementById('hz-status').className = 'status-msg';
}

function setHzStatus(type, msg) {
  const el = document.getElementById('hz-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== HZ DASHBOARD INIT ====================
function initHzDashboard() {
  document.getElementById('hz-live-user').textContent = strongestStreamerBadgePrefix(hzUser) + '@' + hzUser;
  document.getElementById('hz-kw-show').textContent = hzKeyword;
  document.getElementById('hz-p-count').textContent = '0';
  document.getElementById('hz-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('hz-chat-list').innerHTML = '';
  document.getElementById('hz-kill-log').innerHTML = '';
  document.getElementById('hz-strike-section').style.display = 'none';
  document.getElementById('hz-btn-round').disabled = false;
  document.getElementById('hz-btn-round').textContent = '▶ ابدأ الراوند';
  hzParticipants.clear();
  hzPendingFollowers.clear();
  hzKickedDuringRound.clear();
  HZ_GRID_SIZE = modGetSetting('hz', 'gridSize', 60);
  hzCells = Array.from({length: HZ_GRID_SIZE + 1}, () => null);
  hzMaxClicks = modGetSetting('hz', 'maxClicks', 15);
  hzClicksUsed = 0;
  hzRevivalEnabled = modGetSetting('hz', 'revivalEnabled', true);
  hzRevivalMaxUses = modGetSetting('hz', 'revivalMaxUses', 2);
  hzEliminatedHistory.clear();
  hzRevivalCounts.clear();
  hzGameStatus = 'waiting';
  hzConnectedOnce = false;
  hzReconnectAttempts = 0;
  setHzGameStatus('waiting');
  setDotById('hz-dot', 'connecting');
  buildHzGrid();
}

function buildHzGrid() {
  const grid = document.getElementById('hz-grid');
  grid.innerHTML = '';
  for (let i = 1; i <= HZ_GRID_SIZE; i++) {
    const cell = document.createElement('div');
    cell.className = 'hz-cell';
    cell.id = 'hz-cell-' + i;
    cell.innerHTML = '<div class="hz-mark">❔</div>';
    cell.onclick = () => hzCellClick(i);
    grid.appendChild(cell);
  }
  updateHzClicksDisplay();
}

function updateHzClicksDisplay() {
  const el = document.getElementById('hz-clicks-count');
  if (el) el.textContent = Math.max(hzMaxClicks - hzClicksUsed, 0);
}

// ==================== HZ EVENTS ====================
function handleHzTikTokEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;

    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('hz', text, user, {
        participantsMap: hzParticipants,
        joinFn: (u) => hzJoinParticipant(u),
        chooseSlotFn: null,
        eliminatedSet: hzEliminatedHistory,
        isParticipant: (uid) => hzParticipants.has(uid),
        statusCheckFn: () => hzGameStatus !== 'finished' && hzGameStatus !== 'waiting',
        reviveFn: (u) => {
          const revivedUser = Object.assign({}, u, { isFollower: true });
          setTimeout(() => hzJoinParticipant(revivedUser), 3000);
        }
      })) return;

      addHzChatMsg(user, text);

      if (hzGameStatus === 'waiting' && joinTextMatches(text, hzKeyword, 'hz', user)) {
        hzJoinParticipant(user);
      }
    }

    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (hzPendingFollowers.has(user.uniqueId)) {
        hzPendingFollowers.delete(user.uniqueId);
        hzJoinParticipant(user);
      }
    }

    if (type === 'WebcastGiftMessage' || type === 'gift') {
      const user = extractUser(msg);
      const giftName = msg.giftName || msg.gift?.name || msg.data?.giftName || 'هدية';
      const diamondCount = Number(msg.diamondCount || msg.gift?.diamond_count || msg.data?.diamondCount || 0) || 0;
      const repeatCount = Number(msg.repeatCount || msg.data?.repeatCount || 1) || 1;
      hzHandleGift(user, giftName, diamondCount * repeatCount);
    }
  });
}

// يضم متابعاً ويوزّعه فوراً على صندوق فارغ عشوائي — بدون أي اختيار منه؛ هذا هو
// الفرق الجوهري عن القناص (اللي يختار المتابع رقمه بنفسه). حتى المتابع نفسه
// لا يُخبَر بأي رقم — التشويق كله بيد الحظ عند الضربة لاحقاً.
function hzJoinParticipant(user) {
  if (hzParticipants.has(user.uniqueId)) return;
  if (hzKickedDuringRound.has(user.uniqueId)) return;
  if (!followGateAllows('hz', user)) {
    hzPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  const freeCells = [];
  for (let i = 1; i <= HZ_GRID_SIZE; i++) if (!hzCells[i]) freeCells.push(i);
  if (freeCells.length === 0) { toastFast('⚠️ كل صناديق الحظ ممتلئة! انتظر الجولة الجاية'); return; }
  const cellNum = freeCells[Math.floor(Math.random() * freeCells.length)];
  hzCells[cellNum] = user.uniqueId;
  hzParticipants.set(user.uniqueId, { user, cell: cellNum });
  document.getElementById('hz-p-count').textContent = hzParticipants.size;
  announceDeveloperJoinIfApplicable(user);
  const container = document.getElementById('hz-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();
  const tag = buildParticipantChip(user, hzParticipants.size, 'hz-tag-' + user.uniqueId);
  container.appendChild(tag);
  // ملاحظة: الصندوق يبقى بمظهره الافتراضي (❔) بدون أي تغيير لونه — يبقى سرياً حتى عن الستريمر
  toastFast('🍀 ' + user.nickname + ' اختبأ بصندوق حظ سري!');
  liveRoundsMirror('hz', hzParticipants);
}

function hzRemoveParticipant(uniqueId) {
  const entry = hzParticipants.get(uniqueId);
  if (!entry) return;
  if (entry.cell !== null && hzCells[entry.cell] === uniqueId) {
    hzCells[entry.cell] = null;
  }
  hzParticipants.delete(uniqueId);
  document.getElementById('hz-p-count').textContent = hzParticipants.size;
  const tag = document.getElementById('hz-tag-' + uniqueId);
  if (tag) tag.remove();
  liveRoundsMirror('hz', hzParticipants);
  if (hzGameStatus === 'active') checkHzWinner();
}

function hzKickParticipant(uniqueId) {
  const __v = hzParticipants.get(uniqueId); const __u = __v && __v.user ? __v.user : __v;
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (hzGameStatus === 'active') hzKickedDuringRound.add(uniqueId);
  hzRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function hzOpenKickModal() {
  kickModalOpen('hz', hzParticipants, hzKickParticipant);
}

function hzForceWin(user) {
  if (hzGameStatus === 'finished') return;
  hzGameStatus = 'finished';
  setHzGameStatus('finished');
  showHzWinner(user);
}

const hzLiveCommandHandlers = {
  join(payload) {
    const user = liveCommandBuildSyntheticUser(payload);
    hzJoinParticipant(user);
  },
  leave(payload) {
    hzRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const entry = hzParticipants.get(payload.uniqueId);
    if (!entry) return;
    hzForceWin(entry.user);
  },
  forceWinSelf(payload) {
    let entry = hzParticipants.get(payload.uniqueId);
    if (!entry) {
      const user = liveCommandBuildSyntheticUser(payload);
      hzJoinParticipant(user);
      entry = hzParticipants.get(payload.uniqueId);
    }
    if (!entry) return;
    hzForceWin(entry.user);
  }
};

// ==================== HZ ROUND ====================
function startHzRound() {
  if (hzGameStatus === 'active') return;
  if (hzParticipants.size === 0) { toast('⚠️ لا يوجد مشاركون'); return; }
  hzGameStatus = 'active';
  setHzGameStatus('active');
  document.getElementById('hz-strike-section').style.display = 'block';
  document.getElementById('hz-btn-round').disabled = true;
  document.getElementById('hz-btn-round').textContent = '⏸ الراوند شغال...';
  contestNoteRoundStarted('hz');
  updateHzClicksDisplay();
  toast('🍀 الراوند بدأ! اضغط على أي صندوق تبيه — عندك ' + hzMaxClicks + ' ضغطة فقط!');
}

// الميكانيكية الأساسية: الستريمر يضغط بنفسه على أي صندوق يبيه (كل الصناديق
// متشابهة بالشكل تماماً — سرية ولا تدل على شيء) وله عدد محدود من الضغطات
// الكلية بالراوند. إذا خلصت الضغطات، كل من بقي مختبئاً (ما انكشف) يفوز تلقائياً.
function hzCellClick(num, free) {
  if (hzGameStatus !== 'active') return;
  if (isGamePausedForRevival('hz')) { toast('⏸️ الجولة متوقفة مؤقتاً بسبب إنعاش لاعب...'); return; }
  if (hzClicksUsed >= hzMaxClicks && !free) return;
  const cellEl = document.getElementById('hz-cell-' + num);
  if (!cellEl || cellEl.classList.contains('hz-opened')) return; // هذا الصندوق انفتح مسبقاً

  if (!free) hzClicksUsed++;
  updateHzClicksDisplay();
  if (hzBonusCells.has(num)) { hzBonusCells.delete(num); hzMaxClicks += hzBonusClicks; cellEl.classList.add('hz-bonus-hit'); updateHzClicksDisplay(); toast('✨ صندوق أسطوري! +' + hzBonusClicks + ' ضغطات إضافية'); }
  if (hzMystery.has(num)) {   // BATMISH: الصندوق الغامض — نتيجة عشوائية تُكشف عند الفتح
    hzMystery.delete(num); cellEl.classList.add('hz-bonus-hit');
    const mr = Math.floor(Math.random() * 4);
    if (mr === 0) { hzMaxClicks += 2; updateHzClicksDisplay(); toast('❓ الصندوق الغامض: +2 ضغطات!'); }
    else if (mr === 1) { const sh = [...hzParticipants.keys()].filter(u => !hzShield.has(u)); if (sh.length) { hzShield.add(sh[Math.floor(Math.random() * sh.length)]); toast('❓ الصندوق الغامض: لاعب مختبئ نال درعاً!'); } else { hzMaxClicks += 2; updateHzClicksDisplay(); toast('❓ الصندوق الغامض: +2 ضغطات!'); } }
    else if (mr === 2) { hzDoubleNext = true; toast('❓ الصندوق الغامض: نقرتك القادمة تفتح صندوقين!'); }
    else { hzMaxClicks = Math.max(hzClicksUsed, hzMaxClicks - 1); updateHzClicksDisplay(); toast('❓ الصندوق الغامض: فخ! ضغطة أقل'); }
  }
  if (hzDoubleNext && !free) {
    hzDoubleNext = false; const others = [];
    for (let n = 1; n <= HZ_GRID_SIZE; n++) { const e = document.getElementById('hz-cell-' + n); if (e && n !== num && !e.classList.contains('hz-opened')) others.push(n); }
    if (others.length) { const o = others[Math.floor(Math.random() * others.length)]; setTimeout(() => hzCellClick(o, true), 700); }
  }

  const uid = hzCells[num];
  if (!uid) {
    // صندوق فارغ — محد مختبئ فيه
    cellEl.classList.add('hz-opened');
    cellEl.innerHTML = '<div class="hz-mark">🍀</div>';
    addHzKillLogItem(num, null);
  } else {
    const p = hzParticipants.get(uid);
    const name = p ? p.user.nickname : uid;

    if (checkAndConsumeImmunity(uid, name) || hzShield.delete(uid) || (hzRevivalEnabled && checkAndConsumeRevival(uid, name, hzRevivalMap, 'hz'))) {
      cellEl.classList.add('hz-missed-flash');
      setTimeout(() => cellEl.classList.remove('hz-missed-flash'), 500);
      addHzKillLogItem(num, null);
    } else {
      hzEliminatedHistory.add(uid);
      let retrierUser = null;
      if (p && checkAndConsumeRetry(uid, name)) retrierUser = p.user;

      hzParticipants.delete(uid);
      hzCells[num] = null;
      cellEl.classList.add('hz-opened', 'eliminated');
      const avatarUrl = p && p.user ? p.user.avatar : '';
      cellEl.innerHTML = '<div class="hz-reveal-av">' + avatarImgWithFallback(avatarUrl, 'hz-reveal-img', '💥', uid) + '</div><div class="hz-reveal-name">' + esc(name) + '</div>';
      const tag = document.getElementById('hz-tag-' + uid);
      if (tag) tag.style.opacity = '0.3';
      addHzKillLogItem(num, name);

      if (retrierUser) {
        setTimeout(() => hzJoinParticipant(retrierUser), 400);
      }
    }
  }

  document.getElementById('hz-p-count').textContent = hzParticipants.size;
  checkHzWinner();
  if (hzGameStatus === 'active' && hzClicksUsed >= hzMaxClicks) hzFinishByClicksLimit();
}

// خلصت الضغطات المسموحة للستريمر — كل من بقي مختبئاً (ما انكشف) ينجو ويفوز
function hzFinishByClicksLimit() {
  if (hzGameStatus === 'finished') return;
  const survivors = [...hzParticipants.values()];
  hzGameStatus = 'finished';
  setHzGameStatus('finished');
  if (survivors.length === 0) {
    toast('🍀 خلصت الضغطات! ما فيه ناجين هالمرة');
    return;
  }
  survivors.forEach(p => recordWin(p.user, 'مين بالصندوق؟'));
  showHzWinner(survivors.map(p => p.user));
}

function addHzKillLogItem(num, name) {
  const log = document.getElementById('hz-kill-log');
  const item = document.createElement('div');
  const hasPlayer = !!name;
  item.className = 'hz-kill-item ' + (hasPlayer ? 'hz-has-player' : 'hz-empty-hit');
  if (hasPlayer) {
    item.innerHTML = '<div class="hz-kill-icon">🍀</div><div><div class="hz-kill-text">الصندوق أصاب ' + esc(name) + '</div><div class="hz-kill-sub">صندوق ' + num + '</div></div>';
  } else {
    item.innerHTML = '<div class="hz-kill-icon">🛡️</div><div><div class="hz-kill-text">صندوق ' + num + ' — نجا هذا الدور!</div></div>';
  }
  log.insertBefore(item, log.firstChild);
  while (log.children.length > 20) log.removeChild(log.lastChild);
}

function checkHzWinner() {
  const alive = [...hzParticipants.values()];
  if (alive.length === 0 && hzGameStatus === 'active') {
    hzGameStatus = 'finished';
    toast('💥 كل الصناديق فُتحت! لا يوجد فائز');
    setHzGameStatus('finished');
  }
}

// يقبل مستخدم واحد (فوز بأمر إشرافي) أو مصفوفة مستخدمين (نجوا بعد انتهاء الضغطات)
function showHzWinner(userOrUsers) {
  const users = Array.isArray(userOrUsers) ? userOrUsers : [userOrUsers];
  const single = users.length === 1;
  const nameWrap = document.getElementById('hzw-name');
  const avWrap = document.getElementById('hzw-avatar-wrap');
  const listWrap = document.getElementById('hzw-list');

  if (single) {
    const user = users[0];
    recordWin(user, 'مين بالصندوق؟');
    nameWrap.style.display = '';
    avWrap.style.display = '';
    listWrap.style.display = 'none';
    nameWrap.textContent = user.nickname || user.uniqueId;
    document.getElementById('hzw-label').textContent = (user.nickname || user.uniqueId) + ' — نجا بالحظ! 🍀';
    if (user.avatar) {
      avWrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🏆', user.uniqueId);
    } else {
      avWrap.innerHTML = '<div class="w-avatar-fb">' + esc((user.nickname || '?')[0]) + '</div>';
    }
  } else {
    nameWrap.style.display = 'none';
    avWrap.style.display = 'none';
    listWrap.style.display = '';
    document.getElementById('hzw-label').textContent = 'خلصت الضغطات — كل من نجا فاز بالكأس! 🏆🍀';
    listWrap.innerHTML = '';
    users.forEach((user, idx) => {
      const chip = buildParticipantChip(user, idx + 1, null);
      listWrap.appendChild(chip);
    });
  }
  show('hz-winner');
}

function setHzGameStatus(s) {
  const strip = document.getElementById('hz-status-strip');
  strip.className = 'status-strip ' + s;
  updateScorePanelForRound(s === 'active');
  roundBtnSync('hz-btn-round', s, { idle: '▶ ابدأ الراوند', running: '⏸ الراوند شغال...', again: '▶ ابدأ راوند جديد' }, startHzRound, initHzDashboard);
  if (s === 'waiting') strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية';
  else if (s === 'active') strip.innerHTML = '🍀 الراوند شغال — اضغط على أي صندوق تبيه!';
  else if (s === 'finished') strip.innerHTML = '🏆 انتهى الراوند!';
}

function resetHz() {
  if (!confirm('إعادة الضبط؟')) return;
  initHzDashboard();
  toast('🔄 تم إعادة الضبط');
}

// ==================== إنعاش (REVIVAL) — ضربة الحظ ====================
function hzRevivalBoot(streamerUsername) {
  if (!fb || !streamerUsername) return;
  const lower = streamerUsername.trim().toLowerCase();
  if (hzRevivalBootedForStreamer === lower) return;
  hzRevivalBootedForStreamer = lower;
  hzRevivalMap.clear();
  if (hzRevivalUnsub) { hzRevivalUnsub(); hzRevivalUnsub = null; }

  hzRevivalUnsub = fb.onSnapshot(fb.collection(fb.db, 'activeRevivals'), (snap) => {
    hzRevivalMap.clear();
    snap.forEach(doc => {
      const data = doc.data();
      if (data.targetStreamerLower !== lower || !data.active || !(data.usesRemaining > 0)) return;
      hzRevivalMap.set(data.uniqueId, { docId: doc.id, usesRemaining: data.usesRemaining });
    });
  }, (err) => { /* best-effort */ });
}

function hzHandleGift(user, giftName, diamondValue) {
  hzLogGiftShare(user, giftName, diamondValue);

  if (!hzRevivalEnabled) return;
  if (hzParticipants.has(user.uniqueId)) return;
  if (!hzEliminatedHistory.has(user.uniqueId)) return;
  if (hzGameStatus === 'finished' || hzGameStatus === 'waiting') return;
  if (!revivalCountAndCheck(hzRevivalCounts, user.uniqueId, hzRevivalMaxUses)) return;

  hzEliminatedHistory.delete(user.uniqueId);
  triggerGiftRevivalFreeze('hz', user.nickname || user.uniqueId, giftName, null, user);
  const revivedUser = Object.assign({}, user, { isFollower: true });
  setTimeout(() => { hzJoinParticipant(revivedUser); }, 3000);
  grantRevival(hzUser, user.uniqueId, user.nickname).catch(() => {});
}

function hzLogGiftShare(user, giftName, diamondValue) {
  if (!fb || !diamondValue) return;
  const shareValue = Math.round(diamondValue * REVIVAL_GIFT_SHARE_PERCENT) / 100;
  if (!shareValue) return;
  try {
    fb.setDoc(fb.doc(fb.collection(fb.db, 'giftShareLog')), {
      streamer: hzUser || '', fromUid: user.uniqueId, fromNickname: user.nickname || user.uniqueId,
      giftName, diamondValue, sharePercent: REVIVAL_GIFT_SHARE_PERCENT, shareValue,
      account: REVIVAL_GIFT_SHARE_ACCOUNT, createdAt: fb.serverTimestamp()
    }).catch(() => {});
  } catch (e) { /* best-effort */ }
}

function addHzChatMsg(user, text) {
  const list = document.getElementById('hz-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user, 'chat-av') + '<div class="chat-bubble"><div class="chat-name">' + esc(user.nickname) + '</div><div class="chat-txt">' + esc(text) + '</div></div>';
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}
