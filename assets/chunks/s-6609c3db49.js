
// ==================== ROULETTE STATE ====================
let rouApiKey = '';
let rouUser = '';
let rouKeyword = '';
let rouWs = null;
let rouReconnectTimer = null;
let rouGameStatus = 'waiting';
let rouParticipants = new Map();   // uniqueId -> user
let rouPendingFollowers = new Map();
let rouKickedDuringRound = new Set(); // uniqueIds مطرودين أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد
let rouRevivalEnabled = false;
let rouRevivalMaxUses = 2;
let rouEliminatedHistory = new Set();
let rouElimUsers = new Map();   // BATMISH: بيانات المقصَيْن هذه الجولة (لحدث «العودة المفاجئة»)
let rouRevivalCounts = new Map(); // uniqueId -> عدد مرات الانعاش بالهدايا هالراوند
let rouRevivalBootedForStreamer = null;
let rouRevivalMap = new Map();
let rouRevivalUnsub = null;
let rouPlayerNumbers = new Map();  // uniqueId -> رقم ثابت يُعطى عند الانضمام
let rouNextPlayerNumber = 1;
let rouActivePlayers = [];         // array of nicknames still in wheel
let rouRoundNo = 1;                // رقم الجولة المعروض في شاشة الراوند الجديدة
let rouSpinning = false;
let rouPendingMention = null;      // { loserName, loserIdx } — ينتظر منشن من الخاسر
let rouConnectedOnce = false;
let rouReconnectAttempts = 0;
let ROU_SPIN_MIN_MS = 4000;            // overridden per-round from moderator settings
let ROU_SPIN_RANDOM_MS = 1500;         // overridden per-round from moderator settings
let rouImmunityEnabled = false;        // مود إضافي: حصانة عشوائية لاعب واحد تنجيه من الإقصاء مرة
let rouImmuneName = null;
let rouImmunityUsed = false;
let rouDoubleElimEnabled = false;      // مود إضافي: فرصة عشوائية تقصي شخصين بدل واحد بنفس اللفة
let rouDoubleElimArmed = false;
let rouForceDoubleElim = false;       // BATMISH (أحداث خاصة): يفعّل الإقصاء المزدوج لأول لفة قادمة مرة واحدة
const ROU_DOUBLE_ELIM_CHANCE = 0.3;
let rouAutoSpinArmed = false; // بعد أول ضغطة على "ابدأ الاختيار" بالراوند، يختفي الزر ويصير اللف تلقائي بالكامل

// شبكة أمان لدور الإقصاء: لو صاحب الدور (الخاسر) ما سوى أي محاولة إقصاء صحيحة
// خلال هذي المهلة (سكت تماماً، أو كتب رقم غلط/شخص مو موجود)، نلف تلقائياً
// للاعب تالٍ بدل ما تعلّق اللعبة على نفس الشخص للأبد.
let rouPendingMentionTimer = null;
const ROU_PENDING_MENTION_TIMEOUT_MS = 15000;

function rouClearPendingMentionTimer() {
  if (rouPendingMentionTimer) { clearTimeout(rouPendingMentionTimer); rouPendingMentionTimer = null; }
}

function rouArmPendingMentionTimer() {
  rouClearPendingMentionTimer();
  rouPendingMentionTimer = setTimeout(function rouPendingMentionTimeout() {
    rouPendingMentionTimer = null;
    if (rouGameStatus !== 'active' || !rouPendingMention || rouSpinning) return;
    if (isGamePausedForRevival('rou')) { rouArmPendingMentionTimer(); return; } // يعيد جدولة المهلة أثناء أنيميشن الإنعاش
    const timedOutLoser = rouPendingMention.loserName;
    rouPendingMention = null;
    __rouStageSig = null;
    const result = document.getElementById('spin-result');
    if (result) { result.textContent = '⏱️ ' + timedOutLoser + ' ما استهدف أحد بالوقت — لفة جديدة تلقائياً!'; result.className = 'spin-result show'; }
    const btn = document.getElementById('btn-spin');
    if (btn) { btn.style.display = ''; btn.disabled = false; }
    if (rouActivePlayers.length > 1) spinRoulette();
  }, ROU_PENDING_MENTION_TIMEOUT_MS);
}

// Palette متناسق مع الموقع
const rouPalette = [
  '#7c3aed','#a855f7','#6d28d9','#8b5cf6',
  '#4c1d95','#c084fc','#5b21b6','#9333ea',
  '#3b0764','#d946ef','#7e22ce','#e879f9',
];

// ==================== ROULETTE NAV ====================
function goSetupRoulette() { show('setup-roulette'); modInitAdvancedSection('roulette'); }

// ==================== ROULETTE SETUP ====================
function launchRoulette() {
    rouApiKey = getTikTokApiKey();
  rouUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['rou'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['rou'];
  rouKeyword = document.getElementById('rou-kw').value.trim();

  if (!homeHasActiveConnection() || !rouUser) return setRouStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!rouKeyword) return setRouStatus('err','⚠️ أدخل الكلمة المفتاحية');

  scoreCurrentStreamer = rouUser; // سجّل الستريمر الحالي
  ownerRegisterActiveStreamer('rou', rouUser, gamePlatform['rou'], 'دائرة الإقصاء');
  contestNoteActivity();
  liveCommandsBoot('rou', rouLiveCommandHandlers);
  rouRevivalBoot(rouUser);

  setRouStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-rou-launch').disabled = true;
  initRouletteDashboard();
  show('roulette');
  homeRegisterGameListener('rou', handleRouTikTokEvent);
  document.getElementById('btn-rou-launch').disabled = false;
  document.getElementById('rou-status').className = 'status-msg';
}

function setRouStatus(type, msg) {
  const el = document.getElementById('rou-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== ROULETTE DASHBOARD INIT ====================
function initRouletteDashboard() {
  document.getElementById('rou-live-user').textContent = strongestStreamerBadgePrefix(rouUser) + '@' + rouUser;
  document.getElementById('rou-kw-show').textContent = rouKeyword;
  document.getElementById('rou-p-count').textContent = '0';
  document.getElementById('rou-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('rou-chat-list').innerHTML = '';
  document.getElementById('rou-elim-log').innerHTML = '';
  document.getElementById('spin-result').className = 'spin-result';
  document.getElementById('spin-result').textContent = '';
  const ws = document.getElementById('rou-wheel-section');
  ws.style.display = 'none';
  const __rouPBox0 = document.querySelector('#pg-roulette .participants-overlay');
  if (__rouPBox0) __rouPBox0.style.display = '';
  document.getElementById('pg-roulette').classList.remove('rd-live');
  rouRoundNo = 1;
  __rouStageSig = null;
  rouParticipants.clear();
  rouPendingFollowers.clear();
  rouKickedDuringRound.clear();
  rouPlayerNumbers.clear();
  rouNextPlayerNumber = 1;
  rouActivePlayers = [];
  rouSpinning = false;
  rouPendingMention = null;
  rouClearPendingMentionTimer();
  rouEliminatedHistory.clear(); rouElimUsers.clear();
  rouRevivalCounts.clear();
  rouConnectedOnce = false;
  rouReconnectAttempts = 0;
  rouGameStatus = 'waiting';
  setRouGameStatus('waiting');
  setDotById('rou-dot', 'connecting');
  rouAutoSpinArmed = false;
  const __rouSpinBtnInit = document.getElementById('btn-spin');
  if (__rouSpinBtnInit) { __rouSpinBtnInit.style.display = ''; __rouSpinBtnInit.disabled = false; }
}

// ==================== ROULETTE TIKTOK ====================
function connectRouKick() {
  if (rouReconnectTimer) { clearTimeout(rouReconnectTimer); rouReconnectTimer = null; }
  if (rouWs) { try { rouWs.close(1000); } catch(e){} rouWs = null; }
  setDotById('rou-dot','connecting');
  const kickUser = (document.getElementById('rou-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); setDotById('rou-dot','off'); return; }
  rouWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleRouTikTokEvent(evt); },
    () => { setDotById('rou-dot','on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      setDotById('rou-dot','off');
      if (gamePlatform['rou'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      rouReconnectAttempts++;
      if (rouReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      rouReconnectTimer = setTimeout(connectRouKick, 4000);
    }
  );
}

function connectRouYouTube() {
  if (rouReconnectTimer) { clearTimeout(rouReconnectTimer); rouReconnectTimer = null; }
  if (rouWs) { try { rouWs.close(1000); } catch(e){} rouWs = null; }
  setDotById('rou-dot','connecting');
  const ytUser = (document.getElementById('rou-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); setDotById('rou-dot','off'); return; }
  rouWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleRouTikTokEvent(evt); },
    () => { setDotById('rou-dot','on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      setDotById('rou-dot','off');
      if (gamePlatform['rou'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      rouReconnectAttempts++;
      if (rouReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      rouReconnectTimer = setTimeout(connectRouYouTube, 6000);
    }
  );
}

function connectRouTwitch() {
  if (rouReconnectTimer) { clearTimeout(rouReconnectTimer); rouReconnectTimer = null; }
  if (rouWs) { try { rouWs.close(1000); } catch(e){} rouWs = null; }
  setDotById('rou-dot','connecting');
  rouWs = twitchOpenIRC(rouUser,
    (displayName, uniqueId, message) => handleRouTikTokEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { setDotById('rou-dot','on'); toast('✅ متصل بشات تويتش: ' + rouUser); },
    (e) => {
      setDotById('rou-dot','off');
      if (gamePlatform['rou'] !== 'twitch') return;
      rouReconnectAttempts++;
      if (rouReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      rouReconnectTimer = setTimeout(connectRouTwitch, 4000);
    }
  );
}

function connectRouletteTikTok() {
  if (gamePlatform['rou'] === 'twitch') { connectRouTwitch(); return; }
  if (gamePlatform['rou'] === 'kick') { connectRouKick(); return; }
  if (gamePlatform['rou'] === 'youtube') { connectRouYouTube(); return; }
  if (rouReconnectTimer) { clearTimeout(rouReconnectTimer); rouReconnectTimer = null; }
  if (rouWs) { try { rouWs.close(1000); } catch(e){} rouWs = null; }
  setDotById('rou-dot','connecting');

  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const rouWsStatus = tiktokGameBridgeStatusHandler((s) => setDotById('rou-dot', s), rouUser, toast);
  let rouWsSock = null;
  rouWsSock = rouWs = tiktokOpenWS(rouUser, '',
    (data) => {
      if (data && data.type === 'bridge_status') { rouWsStatus(data); return; }
      handleRouTikTokEvent(data);
    },
    () => {
      setDotById('rou-dot','on');
      rouReconnectAttempts = 0;
      connectRouletteTikTok._notLiveTries = 0;
      if (!rouConnectedOnce) { toast('✅ متصل ببث @' + rouUser); rouConnectedOnce = true; }
    },
    (e) => {
      if (!rouWsSock || rouWs !== rouWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { setDotById('rou-dot', 'off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      setDotById('rou-dot','off');
      if (e.code === 4404) {
        connectRouletteTikTok._notLiveTries = (connectRouletteTikTok._notLiveTries || 0) + 1;
        if (connectRouletteTikTok._notLiveTries <= 3) { rouReconnectTimer = setTimeout(connectRouletteTikTok, 4000 * connectRouletteTikTok._notLiveTries); return; }
        connectRouletteTikTok._notLiveTries = 0;
        toast('⚠️ البث مو شغال');
      }
      else if (e.code === 4400) { toast('❌ يوزر البث غير صحيح — تأكد من كتابته'); }
      else if (rouGameStatus !== 'finished') {
        rouReconnectAttempts++;
        if (rouReconnectAttempts <= 5) {
          rouReconnectTimer = setTimeout(connectRouletteTikTok, 5000);
        } else {
          toast('⚠️ تعذّر الاتصال — تأكد إن البث مفتوح');
        }
      }
    });
  if (!rouWsSock) { toast('❌ فشل الاتصال'); setDotById('rou-dot','off'); return; }
}

function handleRouTikTokEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('rou', text, user, {
        participantsMap: rouParticipants,
        joinFn: rouJoinParticipant,
        eliminatedSet: rouEliminatedHistory,
        isParticipant: (uid) => rouParticipants.has(uid),
        statusCheckFn: () => rouGameStatus !== 'finished' && rouGameStatus !== 'waiting',
        reviveFn: (u) => {
          const revivedUser = Object.assign({}, u, { isFollower: true });
          setTimeout(() => {
            rouJoinParticipant(revivedUser);
            if (rouParticipants.has(revivedUser.uniqueId) && !rouActivePlayers.includes(revivedUser.nickname)) {
              rouActivePlayers.push(revivedUser.nickname);
            }
          }, 3000);
        }
      })) return;
      addRouChatMsg(user, text);
      if (rouGameStatus === 'waiting') {
        if (joinTextMatches(text, rouKeyword, 'rou', user)) {
          rouJoinParticipant(user);
        }
      }
      // الخاسر (اللي وقفت عليه العجلة) هو الوحيد اللي يقدر يستهدف من يريد
      // إقصاءه (أو شخصين لو الإقصاء المزدوج مفعّل هالجولة) بكتابة رقم اللاعب
      // بالشات. أي شخص ثاني يكتب رقم بهذي اللحظة يُتجاهل تماماً.
      if (rouGameStatus === 'active' && rouPendingMention && normalize(user.nickname) === normalize(rouPendingMention.loserName)) {
        {
          const resolved = rouResolveNamesByNumbers(text);
          // attempted=false (رسالة بدون أي رقم) = شات عادي، نتجاهله وننتظر محاولة فعلية.
          // attempted=true = فيها رقم/أرقام؛ حتى لو ما طابقت أحداً (رقم غلط، شخص
          // مو موجود...)، لازم تمر عبر rouEliminateByMention عشان تُعامل كمحاولة
          // فاشلة صريحة تحرّك الدور تلقائياً، بدل ما تختفي بصمت وتعلّق اللعبة.
          if (resolved.attempted) {
            const targets = rouDoubleElimArmed ? resolved.names.slice(0, 2) : resolved.names.slice(0, 1);
            rouEliminateByMention(rouPendingMention.loserName, targets);
          }
        }
      }
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (rouPendingFollowers.has(user.uniqueId)) {
        rouPendingFollowers.delete(user.uniqueId);
        rouJoinParticipant(user);
      }
    }
    if (type === 'WebcastGiftMessage' || type === 'gift') {
      const user = extractUser(msg);
      const giftName = msg.giftName || msg.gift?.name || msg.data?.giftName || 'هدية';
      const diamondCount = Number(msg.diamondCount || msg.gift?.diamond_count || msg.data?.diamondCount || 0) || 0;
      const repeatCount = Number(msg.repeatCount || msg.data?.repeatCount || 1) || 1;
      rouHandleGift(user, giftName, diamondCount * repeatCount);
    }
  });
}

function rouJoinParticipant(user) {
  if (rouParticipants.has(user.uniqueId)) return;
  if (rouKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  if (!followGateAllows('rou', user)) {
    rouPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  rouParticipants.set(user.uniqueId, user);
  const playerNumber = rouNextPlayerNumber++;
  rouPlayerNumbers.set(user.uniqueId, playerNumber);
  document.getElementById('rou-p-count').textContent = rouParticipants.size;
  announceDeveloperJoinIfApplicable(user);
  const container = document.getElementById('rou-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();
  const tag = buildParticipantChip(user, playerNumber, 'rou-tag-' + user.uniqueId);
  container.appendChild(tag);
  toast('👤 ' + user.nickname + ' انضم للدائرة! (رقمه: ' + playerNumber + ')');

  // انضمام وسط راوند شغّال (مثلاً عبر "دخول الراوند" بلوحة المالك): rouParticipants
  // لوحده ما يكفي — الروليت (العجلة/الاستهداف) تتحرك فقط عبر rouActivePlayers،
  // فلازم نضيفه لها هنا صراحة وإلا يضل موجود بالقائمة بس غايب عن العجلة تماماً
  // (نفس أسلوب cwJoinParticipant بحرب الدول).
  if (rouGameStatus === 'active' && !rouActivePlayers.includes(user.nickname)) {
    rouActivePlayers.push(user.nickname);
    drawWheel(0);
    toastFast('🎡 ' + user.nickname + ' انضم للعجلة وسط الراوند!');
  }

  liveRoundsMirror('rou', rouParticipants);
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك). لو الراوند شغّال فعلاً
// (بدأ الدوران وrouActivePlayers مبني)، يشيله أيضاً من rouActivePlayers بنفس
// أسلوب rouEliminateByMention، ويفحص الفوز التلقائي لو بقي لاعب واحد.
function rouRemoveParticipant(uniqueId) {
  const user = rouParticipants.get(uniqueId);
  if (!user) return;
  rouParticipants.delete(uniqueId);
  rouPlayerNumbers.delete(uniqueId);
  document.getElementById('rou-p-count').textContent = rouParticipants.size;
  const tag = document.getElementById('rou-tag-' + uniqueId);
  if (tag) tag.remove();

  if (rouGameStatus === 'active') {
    const idx = rouActivePlayers.findIndex(n => normalize(n) === normalize(user.nickname));
    if (idx !== -1) rouActivePlayers.splice(idx, 1);
    if (rouActivePlayers.length > 0) drawWheel(0);

    if (rouActivePlayers.length === 1) {
      rouGameStatus = 'finished';
      setRouGameStatus('finished');
      const winnerEntry = [...rouParticipants.entries()][0];
      if (winnerEntry) showRouWinner(winnerEntry[1]);
    } else if (rouActivePlayers.length === 0) {
      rouGameStatus = 'finished';
      setRouGameStatus('finished');
    } else {
      // لو كان اللاعب المطرود هو نفسه المنتظر إقصاؤه (نتيجة اللفة الحالية)،
      // خلاص انطرد فعلاً — نلغي الانتظار ونرجّع زر اللف شغّال عشان الراوند
      // ما يعلق (كان يضل معطّل للأبد بدون هذا التصحيح).
      if (rouPendingMention && normalize(rouPendingMention.loserName) === normalize(user.nickname)) {
        rouPendingMention = null;
        rouClearPendingMentionTimer();
        const result = document.getElementById('spin-result');
        if (result) { result.textContent = '🚫 تم طرد ' + user.nickname + ' — اضغط ابدأ الاختيار مرة ثانية!'; result.className = 'spin-result show'; }
      }
      if (!rouSpinning) { const btn = document.getElementById('btn-spin'); if (btn) btn.disabled = false; }
    }
  }
  liveRoundsMirror('rou', rouParticipants);
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function rouKickParticipant(uniqueId) {
  const __u = rouParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (rouGameStatus === 'active') rouKickedDuringRound.add(uniqueId);
  rouRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function rouOpenKickModal() {
  kickModalOpen('rou', rouParticipants, rouKickParticipant);
}

function rouForceWin(user) {
  if (rouGameStatus === 'finished') return;
  rouGameStatus = 'finished';
  setRouGameStatus('finished');
  showRouWinner(user);
}

const rouLiveCommandHandlers = {
  join(payload) {
    rouJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    rouRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = rouParticipants.get(payload.uniqueId);
    if (!user) return;
    rouForceWin(user);
  },
  forceWinSelf(payload) {
    let user = rouParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      rouJoinParticipant(user);
      user = rouParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    rouForceWin(user);
  }
};

// ==================== ROULETTE ROUND ====================
function startRouletteRound() {
  if (rouGameStatus === 'active') return;
  if (rouParticipants.size < 2) { toast('⚠️ يجب أن يكون هناك لاعبان على الأقل'); return; }

  ROU_SPIN_MIN_MS = modGetSetting('roulette', 'spinMinMs', 4000);
  ROU_SPIN_RANDOM_MS = modGetSetting('roulette', 'spinRandomMs', 1500);
  rouImmunityEnabled = modGetSetting('roulette', 'immunityEnabled', false);
  rouDoubleElimEnabled = modGetSetting('roulette', 'doubleElimEnabled', false);
  rouRevivalEnabled = modGetSetting('roulette', 'revivalEnabled', true);
  rouRevivalMaxUses = modGetSetting('roulette', 'revivalMaxUses', 2);
  rouImmuneName = null;
  rouImmunityUsed = false;
  rouDoubleElimArmed = false;

  rouGameStatus = 'active';
  setRouGameStatus('active');
  contestNoteRoundStarted('rou');
  rouPendingMention = null;
  rouClearPendingMentionTimer();
  rouActivePlayers = [...rouParticipants.values()].map(u => u.nickname);

  if (rouImmunityEnabled && rouActivePlayers.length > 0) {
    rouImmuneName = rouActivePlayers[Math.floor(Math.random() * rouActivePlayers.length)];
    toast('🛡️ ' + rouImmuneName + ' محصّن هالراوند — ينجو من أول محاولة إقصاء له!');
  }

  rouRoundNo = 1;
  document.getElementById('rou-wheel-section').style.display = 'flex';
  document.getElementById('rou-btn-round').disabled = true;
  document.getElementById('rou-btn-round').textContent = '⏸ الراوند شغال...';
  // زر "ابدأ الاختيار" يرجع يظهر مع كل راوند جديد (لو كان مختفياً من راوند سابق)
  const __rouSpinBtnNewRound = document.getElementById('btn-spin');
  if (__rouSpinBtnNewRound) { __rouSpinBtnNewRound.style.display = ''; __rouSpinBtnNewRound.disabled = false; }
  rouAutoSpinArmed = false;
  // شاشة الانتظار تختفي أثناء الراوند — لوحة اللاعبين وأرقامهم صارت داخل مسرح الراوند
  const __rouPBox = document.querySelector('#pg-roulette .participants-overlay');
  if (__rouPBox) __rouPBox.style.display = 'none';
  document.getElementById('pg-roulette').classList.add('rd-live');
  __rouStageSig = null;
  drawWheel(0);
  const __rouHint = document.getElementById('spin-result');
  __rouHint.textContent = 'اضغط لإطلاق حلقة الطاقة';
  __rouHint.className = 'spin-result show';
  toast('🎯 الدائرة جاهزة — اضغط ابدأ!');
}

// ==================== حلقة الطاقة — رسم شاشة الراوند الجديدة ====================
// نفس مدخل الدالة القديمة (زاوية بالراديان) لكن بدل كانفس العجلة نحرّك حلقة
// الطاقة في التصميم الجديد: العلامة المضيئة أعلى الحلقة هي التي تختار اللاعب.
let __rouStageSig = null;

function drawWheel(rotationAngle) {
  const ring = document.getElementById('rou-ring');
  if (!ring) return;
  const n = rouActivePlayers.length;
  if (n === 0) return;
  const step = 360 / n;

  const sig = rouActivePlayers.join('|') + '#' + (rouPendingMention ? rouPendingMention.loserName : '');
  if (sig !== __rouStageSig) { __rouStageSig = sig; rouRenderStage(); }

  const deg = -rotationAngle * 180 / Math.PI - step / 2;
  ring.style.transform = 'rotate(' + deg.toFixed(2) + 'deg)';

  const live = (((Math.round(deg / step) % n) + n) % n);
  const lit = rouSpinning || !!rouPendingMention;
  const nodes = document.getElementById('rou-nodes');
  if (nodes) {
    const kids = nodes.children;
    for (let i = 0; i < kids.length; i++) kids[i].classList.toggle('live', lit && i === live);
  }
}

// يبني لوحة اللاعبين وأرقامهم + عُقد اللاعبين حول الحلقة + لافتة صاحب الدور
function rouRenderStage() {
  const roster = document.getElementById('rou-roster');
  const nodes = document.getElementById('rou-nodes');
  const box = document.getElementById('rou-circle-box');
  if (!roster || !nodes || !box) return;

  const chooserName = rouPendingMention ? rouPendingMention.loserName : null;
  const numByName = new Map();
  const userByName = new Map();
  rouParticipants.forEach((u, uid) => { numByName.set(normalize(u.nickname), rouPlayerNumbers.get(uid)); userByName.set(normalize(u.nickname), u); });

  let rhtml = '', nhtml = '';
  const n = rouActivePlayers.length;
  const step = 360 / Math.max(1, n);
  const ns = n <= 12 ? 1 : Math.max(0.45, 12 / n);
  box.style.setProperty('--rd-ns', ns.toFixed(2));

  rouActivePlayers.forEach((nm, i) => {
    const num = numByName.get(normalize(nm));
    const numAr = rdAr(num == null ? (i + 1) : num);
    const isChooser = chooserName && normalize(nm) === normalize(chooserName);
    const rosterUser = userByName.get(normalize(nm)) || nm;
    rhtml += '<div class="rd-rcell' + (isChooser ? ' chooser' : '') + '">' +
               '<div class="rd-rcell-chip" style="background:' + rdGrad(i) + '">' + rdChipInner(rosterUser) + '</div>' +
               '<div class="rd-rcell-num">' + numAr + '</div>' +
               '<div class="rd-rcell-name">' + esc(nm) + '</div>' +
             '</div>';
    const a = (i * step - 90) * Math.PI / 180;
    const x = 50 + 42 * Math.cos(a);
    const y = 50 + 40 * Math.sin(a);
    nhtml += '<div class="rd-pnode" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%">' +
               '<div class="rd-pnode-av" style="background:' + rdGrad(i) + '">' +
                 '<div class="rd-pnode-glow"></div>' + numAr +
               '</div>' +
               '<div class="rd-pnode-name">' + esc(nm) + '</div>' +
             '</div>';
  });
  roster.innerHTML = rhtml;
  nodes.innerHTML = nhtml;

  const cn = document.getElementById('rou-center-num'); if (cn) cn.textContent = rdAr(n);
  const rn = document.getElementById('rou-remain-num'); if (rn) rn.textContent = rdAr(n);
  const rr = document.getElementById('rou-round-num'); if (rr) rr.textContent = rdAr(rouRoundNo);

  const cb = document.getElementById('rou-chooser');
  if (cb) {
    if (chooserName) {
      document.getElementById('rou-chooser-name').textContent = chooserName;
      cb.className = 'rd-chooser show';
    } else {
      cb.className = 'rd-chooser';
    }
  }
}

function spinRoulette() {
  if (isGamePausedForRevival('rou')) { toast('⏸️ الجولة متوقفة مؤقتاً بسبب إنعاش لاعب...'); return; } // الجولة مجمّدة أثناء أنيميشن الإنعاش
  if (rouSpinning) return;
  if (rouActivePlayers.length <= 1) return;

  rouClearPendingMentionTimer(); // بدأنا لفة جديدة — ما نحتاج مهلة الدور السابق
  rouSpinning = true;
  // بعد أول ضغطة على "ابدأ الاختيار" بهذا الراوند، يختفي الزر نهائياً ويكمل
  // اللف تلقائياً بعد كل إقصاء بدون أي تدخل من الستريمر
  if (!rouAutoSpinArmed) {
    rouAutoSpinArmed = true;
    const __rouSpinBtnHide = document.getElementById('btn-spin');
    if (__rouSpinBtnHide) __rouSpinBtnHide.style.display = 'none';
  }
  document.getElementById('btn-spin').disabled = true;
  document.getElementById('spin-result').className = 'spin-result';

  // اختار الخاسر عشوائياً
  const loserIdx = Math.floor(Math.random() * rouActivePlayers.length);
  const loserName = rouActivePlayers[loserIdx];

  // حساب زاوية الدوران للإشارة تشير على الخاسر
  const n = rouActivePlayers.length;
  const sliceAngle = (2 * Math.PI) / n;

  // الزاوية المطلوبة: الإشارة (أعلى = -π/2) تشير على منتصف شريحة الخاسر
  // منتصف شريحة الخاسر = loserIdx * sliceAngle + sliceAngle/2
  // نريد هذه الزاوية تكون عند -π/2 (أعلى) بعد الدوران
  const targetAngle = -(loserIdx * sliceAngle + sliceAngle / 2);

  // نضيف عدة لفات كاملة للتأثير
  const extraSpins = (5 + Math.floor(Math.random() * 4)) * 2 * Math.PI;
  const finalAngle = targetAngle - extraSpins;

  // انيميشن
  const duration = ROU_SPIN_MIN_MS + Math.random() * ROU_SPIN_RANDOM_MS;
  const startTime = performance.now();
  let currentAngle = 0;

  function animate(now) {
    const elapsed = now - startTime;
    const t = Math.min(elapsed / duration, 1);
    // easeOutCubic
    const eased = 1 - Math.pow(1 - t, 3);
    currentAngle = finalAngle * eased;
    drawWheel(currentAngle);

    if (t < 1) {
      requestAnimationFrame(animate);
    } else {
      // انتهى الدوران
      rouSpinning = false;

      // مود إضافي: فرصة عشوائية تفعّل إقصاء مزدوج بهذه اللفة
      rouDoubleElimArmed = (rouDoubleElimEnabled && Math.random() < ROU_DOUBLE_ELIM_CHANCE) || rouForceDoubleElim;
      rouForceDoubleElim = false;

      // عرض اسم الشخص اللي وقع عليه الروليت وانتظر استهدافه (رقم اللاعب بكل المنصات)
      const result = document.getElementById('spin-result');
      const actionHint = 'اكتب رقم لاعب بالشات لتقصيه! (أو رقمك أنت لتخرج)';
      const doubleMsg = rouDoubleElimArmed ? ' — اكتب رقمين هالمرة (إقصاء مزدوج)!' : '';
      result.textContent = `🎯 ${loserName} — ${actionHint}${doubleMsg}`;
      result.className = 'spin-result show';

      // حفظ الخاسر في الانتظار قبل تحديث المسرح ليظهر باللافتة والتظليل
      rouPendingMention = { loserName, loserIdx };
      rouArmPendingMentionTimer(); // يضمن انتقال الدور تلقائياً لو ما صارت محاولة إقصاء صحيحة
      __rouStageSig = null;
      drawWheel(finalAngle);

      // انتقال تلقائي لعرض لوحة اللاعبين لحظة ما تقف العجلة على شخص
      const pOverlay = document.querySelector('#pg-roulette .participants-overlay');
      if (pOverlay) {
        pOverlay.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        pOverlay.classList.remove('rou-landed-flash');
        void pOverlay.offsetWidth;
        pOverlay.classList.add('rou-landed-flash');
      }

    }
  }

  requestAnimationFrame(animate);
}

// يحوّل نص شات (كيك/يوتيوب/تويتش) لأرقام لاعبين لأسماء اللاعبين المطابقة —
// يقبل رقماً واحداً أو رقمين مفصولين بمسافة (للإقصاء المزدوج)، مطابقة دقيقة
// 100% بدون أي تخمين بالاسم. يرجع مصفوفة أسماء (نفس شكل مدخل rouEliminateByMention).
// يرجع { names, attempted }. attempted=false يعني الرسالة ما فيها أرقام إطلاقاً
// (شات عادي، نتجاهله). attempted=true تعني كان فيها رقم/أرقام حتى لو ما
// طابقت أي لاعب فعلي حالياً — الفرق مهم عشان نفرّق "ما حاول" عن "حاول وفشل"
// ونعامل الفشل كفشل إقصاء صريح (يحرّك الدور) بدل ما يختفي بصمت.
function rouResolveNamesByNumbers(text) {
  const nums = foldChatDigits(text).trim().match(/\d{1,4}/g);
  if (!nums) return { names: [], attempted: false };
  const names = [];
  nums.slice(0, 2).forEach(numRaw => {
    const num = parseInt(numRaw, 10);
    for (const [uid, n] of rouPlayerNumbers.entries()) {
      if (n === num && rouParticipants.has(uid)) {
        const nickname = rouParticipants.get(uid).nickname;
        if (nickname && !names.includes(nickname)) names.push(nickname);
        break;
      }
    }
  });
  return { names, attempted: true };
}

function rouEliminateByMention(loserName, mentionedNames) {
  if (isGamePausedForRevival('rou')) return; // الجولة مجمّدة أثناء أنيميشن الإنعاش
  rouPendingMention = null;
  rouClearPendingMentionTimer();
  const eliminatedNames = [];
  const eliminatedUsers = [];
  const savedNames = [];

  mentionedNames.forEach(mentionedName => {
    const normMentioned = normalize(mentionedName);
    const targetName = rouActivePlayers.find(n => normalize(n) === normMentioned);
    if (!targetName) return; // المنشن مو في اللعبة — تجاهل

    // مود الحصانة العشوائية: تنجي اللاعب المحصّن من أول محاولة إقصاء فقط
    if (rouImmunityEnabled && !rouImmunityUsed && normalize(targetName) === normalize(rouImmuneName)) {
      rouImmunityUsed = true;
      savedNames.push(targetName);
      toastFast('🛡️ ' + targetName + ' نجا!');
      return;
    }

    const uid = [...rouParticipants.entries()].find(([,u]) => normalize(u.nickname) === normalize(targetName))?.[0];
    if (uid && checkAndConsumeImmunity(uid, targetName)) { savedNames.push(targetName); return; } // حصانة مشتراة
    if (uid && rouRevivalEnabled && checkAndConsumeRevival(uid, targetName, rouRevivalMap, 'rou')) { savedNames.push(targetName); return; } // إنعاش بهدية

    const targetIdx = rouActivePlayers.indexOf(targetName);
    rouActivePlayers.splice(targetIdx, 1);
    eliminatedNames.push(targetName);

    const rouUser = uid ? rouParticipants.get(uid) : null;
    if (rouUser) eliminatedUsers.push(rouUser); else eliminatedUsers.push({ nickname: targetName, avatar: '' });
    if (uid) {
      const tag = document.getElementById('rou-tag-' + uid);
      if (tag) tag.style.opacity = '0.3';
      rouParticipants.delete(uid);
      rouEliminatedHistory.add(uid); // يخليه مؤهّل لإنعاش لاحق بهدية
      if (rouUser) rouElimUsers.set(uid, rouUser);
    }
    addRouElimItem(targetName, loserName);

    // إعادة محاولة مشتراة: يرجع فوراً لنفس الراوند — لازم نعيد اسمه لمصفوفة
    // rouActivePlayers نفسها (هي اللي تحرّك الروليت)، مو مجرد rouParticipants.
    if (uid && rouUser && checkAndConsumeRetry(uid, targetName)) {
      rouJoinParticipant(rouUser);
      if (rouParticipants.has(uid) && !rouActivePlayers.includes(rouUser.nickname)) rouActivePlayers.push(rouUser.nickname);
    }
  });

  // مؤثر كف عند حدوث إقصاء فعلي (لاعب واحد أو أكثر) — بطاقة أفتار+يوزر تيك توك
  // تنعرض لكل مطرود (بفاصل يكفي لانتهاء الأنيميشن السابق تماماً لو إقصاء مزدوج) بدل مؤثر المسدس العام
  eliminatedUsers.forEach((u, i) => {
    setTimeout(() => { try { rdElimOverlay('rou-stage', u, 'اختاره ' + loserName, 'roulette_slap'); } catch (e) {} }, i * 2700);
  });
  if (eliminatedNames.length) rouRoundNo++;

  const result = document.getElementById('spin-result');
  if (eliminatedNames.length === 0 && savedNames.length > 0) {
    result.textContent = `🛡️ ${savedNames.join(' و')} نجا!`;
  } else if (eliminatedNames.length > 1) {
    result.textContent = `💀 تم إقصاء ${eliminatedNames.join(' و')} بواسطة ${loserName}! (إقصاء مزدوج)`;
  } else if (eliminatedNames.length === 1) {
    result.textContent = `💀 تم إقصاء ${eliminatedNames[0]} بواسطة ${loserName}!`;
  } else {
    // ما انقصى أحد ولا نجا أحد (رقم غلط أو منشن غير موجود) — لا نعلّق اللعبة:
    // نعيد إظهار الزر كخيار يدوي فوري، ونجدول لفة تلقائية بعد فترة قصيرة حتى
    // لو الستريمر ما تفاعل، عشان الدور دايماً ينتقل للاعب تالٍ.
    const __rouSpinBtnRetry = document.getElementById('btn-spin');
    if (__rouSpinBtnRetry) { __rouSpinBtnRetry.style.display = ''; __rouSpinBtnRetry.disabled = false; }
    result.textContent = `⚠️ ${loserName} ما استهدف لاعباً صالحاً — لفة جديدة تلقائياً بعد قليل!`;
    result.className = 'spin-result show';
    setTimeout(function rouAutoSpinAfterFail() {
      if (rouGameStatus !== 'active' || rouActivePlayers.length <= 1 || rouSpinning) return;
      if (isGamePausedForRevival('rou')) { setTimeout(rouAutoSpinAfterFail, 600); return; }
      spinRoulette();
    }, 4000);
    return;
  }
  result.className = 'spin-result show';

  // إعادة رسم شاشة الراوند
  if (rouActivePlayers.length > 0) { __rouStageSig = null; drawWheel(0); }

  // فحص الفائز
  if (rouActivePlayers.length === 1) {
    setTimeout(() => {
      rouGameStatus = 'finished';
      setRouGameStatus('finished');
      const winnerEntry = [...rouParticipants.entries()][0];
      if (winnerEntry) showRouWinner(winnerEntry[1]);
    }, 1800);
  } else if (rouActivePlayers.length === 0) {
    rouGameStatus = 'finished';
    setRouGameStatus('finished');
  } else {
    // لف تلقائي للجولة التالية بعد ما تخلص أنيميشن الكف — بدون انتظار ضغطة
    // الستريمر على زر "لف الروليت" مرة ثانية، فقط أول لف بكل راوند يدوي.
    const slapDelay = Math.max(0, eliminatedUsers.length) * 2700 + 900;
    setTimeout(function rouAutoSpinRetry() {
      if (rouGameStatus !== 'active' || rouActivePlayers.length <= 1 || rouSpinning) return;
      if (isGamePausedForRevival('rou')) { setTimeout(rouAutoSpinRetry, 600); return; } // ينتظر لين تخلص أنيميشن الإنعاش
      spinRoulette();
    }, slapDelay);
  }
}


function addRouElimItem(name, by) {
  const log = document.getElementById('rou-elim-log');
  const item = document.createElement('div');
  item.className = 'elim-item';
  const sub = by ? `منشن من ${esc(by)}` : 'حظ أوفر!';
  item.innerHTML = `<div class="elim-icon">💀</div><div><div class="elim-text">تم إقصاء ${esc(name)}</div><div class="elim-sub">${sub}</div></div>`;
  log.insertBefore(item, log.firstChild);
}

function showRouWinner(user) {
  recordWin(user, 'دائرة الإقصاء');
  document.getElementById('rou-w-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('rou-w-label').textContent = user.nickname + ' — آخر من بقي بدائرة الإقصاء! 🎉';
  const wrap = document.getElementById('rou-w-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🏆', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname || '?')[0])}</div>`;
  }
  show('rou-winner');
}

function setRouGameStatus(s) {
  const strip = document.getElementById('rou-status-strip');
  strip.className = 'status-strip ' + s;
  updateScorePanelForRound(s === 'active');
  roundBtnSync('rou-btn-round', s, { idle: '▶ ابدأ الراوند', running: '⏸ الراوند شغال...', again: '▶ ابدأ راوند جديد' }, startRouletteRound, initRouletteDashboard);
  if (s === 'waiting') strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في الشات';
  else if (s === 'active') strip.innerHTML = '🎯 دائرة الإقصاء شغالة — الحظ يقرر!';
  else if (s === 'finished') strip.innerHTML = '🏆 انتهى الراوند!';
}

function resetRoulette() {
  if (!confirm('إعادة الضبط؟')) return;
  initRouletteDashboard();
  toast('🔄 تم إعادة الضبط');
}

// ==================== إنعاش (REVIVAL) — الروليت ====================
function rouRevivalBoot(streamerUsername) {
  if (!fb || !streamerUsername) return;
  const lower = streamerUsername.trim().toLowerCase();
  if (rouRevivalBootedForStreamer === lower) return;
  rouRevivalBootedForStreamer = lower;
  rouRevivalMap.clear();
  if (rouRevivalUnsub) { rouRevivalUnsub(); rouRevivalUnsub = null; }

  rouRevivalUnsub = fb.onSnapshot(fb.collection(fb.db, 'activeRevivals'), (snap) => {
    rouRevivalMap.clear();
    snap.forEach(doc => {
      const data = doc.data();
      if (data.targetStreamerLower !== lower || !data.active || !(data.usesRemaining > 0)) return;
      rouRevivalMap.set(data.uniqueId, { docId: doc.id, usesRemaining: data.usesRemaining });
    });
  }, (err) => { /* best-effort */ });
}

// عند الإنعاش يرجّع اللاعب لـrouParticipants (rouJoinParticipant) ولازم كمان
// يضيف اسمه لمصفوفة rouActivePlayers (هي اللي تحرّك الروليت فعلياً)، نفس
// منطق فرع إعادة المحاولة بـrouEliminateByMention.
function rouHandleGift(user, giftName, diamondValue) {
  rouLogGiftShare(user, giftName, diamondValue);

  if (!rouRevivalEnabled) return;
  if (rouParticipants.has(user.uniqueId)) return;
  if (!rouEliminatedHistory.has(user.uniqueId)) return;
  if (rouGameStatus === 'finished' || rouGameStatus === 'waiting') return;
  if (!revivalCountAndCheck(rouRevivalCounts, user.uniqueId, rouRevivalMaxUses)) return;

  rouEliminatedHistory.delete(user.uniqueId);
  triggerGiftRevivalFreeze('rou', user.nickname || user.uniqueId, giftName, null, user);
  const revivedUser = Object.assign({}, user, { isFollower: true });
  setTimeout(() => {
    rouJoinParticipant(revivedUser);
    if (rouParticipants.has(revivedUser.uniqueId) && !rouActivePlayers.includes(revivedUser.nickname)) {
      rouActivePlayers.push(revivedUser.nickname);
    }
  }, 3000);
  grantRevival(rouUser, user.uniqueId, user.nickname).catch(() => {});
}

function rouLogGiftShare(user, giftName, diamondValue) {
  if (!fb || !diamondValue) return;
  const shareValue = Math.round(diamondValue * REVIVAL_GIFT_SHARE_PERCENT) / 100;
  if (!shareValue) return;
  try {
    fb.setDoc(fb.doc(fb.collection(fb.db, 'giftShareLog')), {
      streamer: rouUser || '', fromUid: user.uniqueId, fromNickname: user.nickname || user.uniqueId,
      giftName, diamondValue, sharePercent: REVIVAL_GIFT_SHARE_PERCENT, shareValue,
      account: REVIVAL_GIFT_SHARE_ACCOUNT, createdAt: fb.serverTimestamp()
    }).catch(() => {});
  } catch (e) { /* best-effort */ }
}

function addRouChatMsg(user, text) {
  const list = document.getElementById('rou-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user, 'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}
