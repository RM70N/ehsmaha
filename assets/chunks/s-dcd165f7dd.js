
// ==================== MUSICAL CHAIRS STATE ====================
let chairsApiKey = '';
let chairsUser = '';
let chairsKeyword = '';
let chairsWs = null;
let chairsReconnectTimer = null;
let chairsReconnectAttempts = 0;
let chairsConnectedOnce = false;
let chairsGameStatus = 'waiting';      // waiting -> spinning -> claiming -> finished
let chairsParticipants = new Map();    // uniqueId -> user (joined via keyword, currently surviving)
let chairsPendingFollowers = new Map();
let chairsKickedDuringRound = new Set(); // uniqueIds مطرودين أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد
let chairsRevivalEnabled = false;      // مود إضافي: أي هدية تيك توك ترجّع لاعب مقصى للعبة
let chairsRevivalMaxUses = 2;
let chairsEliminatedHistory = new Set(); // uniqueIds انقصوا مرة على الأقل هالجلسة — شرط أهلية الإنعاش
let chairsRevivalCounts = new Map(); // uniqueId -> عدد مرات الانعاش بالهدايا هالراوند
let chairsRevivalBootedForStreamer = null;
let chairsRevivalMap = new Map();      // uniqueId -> { docId, usesRemaining } — نفس شكل findballRevivalMap
let chairsRevivalUnsub = null;
let chairsRoundNum = 0;
let chairsRoundSurvivorsLastCount = 0;
let chairsActiveChairNumbers = [];     // [num1, num2, ...] this round's chair numbers
let chairsClaims = new Map();          // chairNumber -> uniqueId who claimed it
let chairsClaimedUids = new Set();     // uniqueIds who already claimed a chair this round
let CHAIRS_SPIN_MIN_MS = 8000;
let CHAIRS_SPIN_RANDOM_MS = 3000;
let chairsSpinning = false;
let chairsAutoStartTimer = null; // مؤقّت بدء الدوران التلقائي (أول جولة أو الجولة التالية) بدون أي ضغطة يدوية
let chairsIsFinalRound = false;
let chairsImmunityEnabled = false;     // مود إضافي: لاعب عشوائي واحد بكل جولة ينجو تلقائياً
let chairsGoldenChairEnabled = false;  // مود إضافي: فرصة عشوائية كل جولة كرسي ذهبي = نقطتان
const CHAIRS_GOLDEN_CHAIR_CHANCE = 0.35; // فرصة ظهور كرسي ذهبي بكل جولة (لو المود مفعّل)
let chairsImmuneUid = null;            // uniqueId المحصّن هذي الجولة (أو null)
let chairsGoldenChairNumber = null;    // رقم الكرسي الذهبي هذي الجولة (أو null)

// ==================== MUSICAL CHAIRS — BACKGROUND SONG ====================
let chairsSongVideoId = '';       // extracted YouTube video ID, '' = no song configured
let chairsSongPlayer = null;      // YT.Player instance once ready
let chairsSongPlayerReady = false;
let chairsSongWantsPlaying = false; // desired play state — reconciled once the player becomes ready

// Chair count — evaluated fresh at the start of every round based on the
// current surviving-participant count: chairs = players - 1, so exactly one
// player is eliminated per round. 2 players falls out of the same formula as
// 1 chair (the final round, sudden win). Never drops below 1 chair while at
// least 2 players remain.
function chairsLookupChairCount(playerCount) {
  if (playerCount < 2) return 0; // fewer than 2 — not a valid round
  return Math.max(1, playerCount - 1);
}

function goSetupChairs() { show('setup-chairs'); modInitAdvancedSection('chairs'); }

// ==================== LAUNCH ====================
function launchChairs() {
    chairsApiKey = getTikTokApiKey();
  chairsUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['chairs'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['chairs'];
  chairsKeyword = document.getElementById('chairs-kw').value.trim();
  chairsSongVideoId = ''; // ميزة الأغاني أُزيلت — لا موسيقى في اللعبة

  if (!homeHasActiveConnection() || !chairsUser) return chairsSetStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!chairsKeyword) return chairsSetStatus('err','⚠️ أدخل الكلمة المفتاحية');

  scoreCurrentStreamer = chairsUser;
  ownerRegisterActiveStreamer('chairs', chairsUser, gamePlatform['chairs'], 'الكرسي المتحرك');
  contestNoteActivity();
  liveCommandsBoot('chairs', chairsLiveCommandHandlers);
  chairsRevivalBoot(chairsUser);

  chairsSetStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-chairs-launch').disabled = true;
  initChairsDashboard();
  show('chairs');
  homeRegisterGameListener('chairs', chairsHandleEvent);
  chairsSongBoot();
  document.getElementById('btn-chairs-launch').disabled = false;
  document.getElementById('chairs-status').className = 'status-msg';
}

function chairsSetStatus(type, msg) {
  const el = document.getElementById('chairs-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== DASHBOARD INIT ====================
function initChairsDashboard() {
  document.getElementById('chairs-live-user').textContent = strongestStreamerBadgePrefix(chairsUser) + '@' + chairsUser;
  document.getElementById('chairs-kw-show').textContent = chairsKeyword;
  document.getElementById('chairs-p-count').textContent = '0';
  document.getElementById('chairs-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('chairs-chat-list').innerHTML = '';
  document.getElementById('chairs-participants-box').style.display = 'flex';
  document.getElementById('chairs-round-bar').style.display = 'none';
  document.getElementById('chairs-circle-wrap').className = 'chairs-circle-wrap';
  document.getElementById('pg-chairs').classList.remove('rd-live');
  document.getElementById('chairs-circle').innerHTML = '';
  document.getElementById('chairs-reveal-wrap').className = 'chairs-reveal-wrap';
  document.getElementById('chairs-grid').innerHTML = '';
  document.getElementById('chairs-elim-overlay').classList.remove('show');
  chairsParticipants.clear();
  chairsPendingFollowers.clear();
  chairsKickedDuringRound.clear();
  chairsClaims.clear();
  chairsClaimedUids.clear();
  chairsActiveChairNumbers = [];
  chairsEliminatedHistory.clear();
  chairsRevivalCounts.clear();
  chairsRoundNum = 0;
  chairsIsFinalRound = false;
  chairsImmuneUid = null;
  chairsGoldenChairNumber = null;
  chairsSpinning = false;
  if (chairsAutoStartTimer) { clearTimeout(chairsAutoStartTimer); chairsAutoStartTimer = null; }
  chairsGameStatus = 'waiting';
  chairsConnectedOnce = false;
  chairsSetGameStatus('waiting');
  chairsSetDot('connecting');
  // زر "ابدأ الراوند" يظهر معطّلاً لين يتوفر مشاركان على الأقل — أول ما
  // يتوفروا يصير الزر فعّال، وضغطة واحدة منه تبدأ أول دوران، وبعدها يختفي
  // الزر ويكمل الدوران بين الجولات تلقائياً بدون أي ضغطة ثانية.
  const __chairsBtnReset = document.getElementById('chairs-btn-round');
  if (__chairsBtnReset) { __chairsBtnReset.style.display = ''; __chairsBtnReset.disabled = true; __chairsBtnReset.textContent = '▶ ابدأ الراوند'; }
}

// ==================== WEBSOCKET ====================
function connectChairsKick() {
  if (chairsReconnectTimer) { clearTimeout(chairsReconnectTimer); chairsReconnectTimer = null; }
  if (chairsWs) { try { chairsWs.close(1000); } catch(e){} chairsWs = null; }
  chairsSetDot('connecting');
  const kickUser = (document.getElementById('chairs-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); chairsSetDot('off'); return; }
  chairsWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; chairsHandleEvent(evt); },
    () => { chairsSetDot('on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      chairsSetDot('off');
      if (gamePlatform['chairs'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      chairsReconnectAttempts++;
      if (chairsReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      chairsReconnectTimer = setTimeout(connectChairsKick, 4000);
    }
  );
}

function connectChairsYouTube() {
  if (chairsReconnectTimer) { clearTimeout(chairsReconnectTimer); chairsReconnectTimer = null; }
  if (chairsWs) { try { chairsWs.close(1000); } catch(e){} chairsWs = null; }
  chairsSetDot('connecting');
  const ytUser = (document.getElementById('chairs-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); chairsSetDot('off'); return; }
  chairsWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; chairsHandleEvent(evt); },
    () => { chairsSetDot('on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      chairsSetDot('off');
      if (gamePlatform['chairs'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      chairsReconnectAttempts++;
      if (chairsReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      chairsReconnectTimer = setTimeout(connectChairsYouTube, 6000);
    }
  );
}

function connectChairsTwitch() {
  if (chairsReconnectTimer) { clearTimeout(chairsReconnectTimer); chairsReconnectTimer = null; }
  if (chairsWs) { try { chairsWs.close(1000); } catch(e){} chairsWs = null; }
  chairsSetDot('connecting');
  chairsWs = twitchOpenIRC(chairsUser,
    (displayName, uniqueId, message) => chairsHandleEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { chairsSetDot('on'); toast('✅ متصل بشات تويتش: ' + chairsUser); },
    (e) => {
      chairsSetDot('off');
      if (gamePlatform['chairs'] !== 'twitch') return;
      chairsReconnectAttempts++;
      if (chairsReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      chairsReconnectTimer = setTimeout(connectChairsTwitch, 4000);
    }
  );
}

function connectChairsTikTok() {
  if (gamePlatform['chairs'] === 'twitch') { connectChairsTwitch(); return; }
  if (gamePlatform['chairs'] === 'kick') { connectChairsKick(); return; }
  if (gamePlatform['chairs'] === 'youtube') { connectChairsYouTube(); return; }
  chairsDisconnectWS();
  chairsSetDot('connecting');
  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const chairsWsStatus = tiktokGameBridgeStatusHandler(chairsSetDot, chairsUser, toast);
  let chairsWsSock = null;
  chairsWsSock = chairsWs = tiktokOpenWS(chairsUser, '',
    (d) => {
      if (d && d.type === 'bridge_status') { chairsWsStatus(d); return; }
      chairsHandleEvent(d);
    },
    () => { chairsSetDot('on'); chairsReconnectAttempts = 0; connectChairsTikTok._notLiveTries = 0; if (!chairsConnectedOnce) { toast('✅ متصل ببث @' + chairsUser); chairsConnectedOnce = true; } },
    (e) => {
      if (!chairsWsSock || chairsWs !== chairsWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { chairsSetDot('off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      chairsSetDot('off');
      if (e.code === 4404) {
        connectChairsTikTok._notLiveTries = (connectChairsTikTok._notLiveTries || 0) + 1;
        if (connectChairsTikTok._notLiveTries <= 3) { chairsReconnectTimer = setTimeout(connectChairsTikTok, 4000 * connectChairsTikTok._notLiveTries); return; }
        connectChairsTikTok._notLiveTries = 0;
        toast('⚠️ الحساب @' + chairsUser + ' مو شغال بث الآن');
      }
      else if (e.code === 4400) toast('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (e.code === 1000 || e.code === 4005) toast('📴 البث انتهى');
      else if (chairsGameStatus !== 'finished' && chairsReconnectAttempts < 10) {
        chairsReconnectAttempts++;
        toast('🔄 الاتصال انقطع، إعادة المحاولة...');
        chairsReconnectTimer = setTimeout(connectChairsTikTok, 5000);
      }
    });
  if (!chairsWsSock) { toast('❌ فشل الاتصال'); chairsSetDot('off'); return; }
}

function chairsDisconnectWS() {
  if (chairsReconnectTimer) { clearTimeout(chairsReconnectTimer); chairsReconnectTimer = null; }
  if (chairsWs) { try { chairsWs.close(1000); } catch(e){} chairsWs = null; }
}

// ==================== BACKGROUND SONG (hidden YouTube audio) ====================
// Loads the YouTube IFrame API lazily — only when a streamer actually enters a
// song link — so games that never use this feature pay zero extra cost.
let chairsSongApiLoading = false;

function chairsLoadYouTubeIframeApi(onReady) {
  if (window.YT && window.YT.Player) { onReady(); return; }
  const prevCallback = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    if (typeof prevCallback === 'function') prevCallback();
    onReady();
  };
  if (chairsSongApiLoading) return;
  chairsSongApiLoading = true;
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(tag);
}

function chairsSongBoot() {
  chairsSongPlayerReady = false;
  chairsSongWantsPlaying = false;
  if (!chairsSongVideoId) return;

  chairsLoadYouTubeIframeApi(() => {
    const slot = document.getElementById('chairs-song-player-slot');
    slot.innerHTML = '<div id="chairs-song-player"></div>';
    chairsSongPlayer = new YT.Player('chairs-song-player', {
      videoId: chairsSongVideoId,
      playerVars: { autoplay: 0, controls: 0, disablekb: 1 },
      events: {
        onReady: () => {
          chairsSongPlayerReady = true;
          if (chairsSongWantsPlaying) chairsSongPlayer.playVideo();
        },
        onStateChange: (e) => {
          // 0 = ended — loop back to the start automatically if a round is
          // still in progress (chairsSongWantsPlaying tracks that intent).
          if (e.data === 0 && chairsSongWantsPlaying) {
            chairsSongPlayer.seekTo(0);
            chairsSongPlayer.playVideo();
          }
        }
      }
    });
  });
}

function chairsSongPlay() {
  if (!chairsSongVideoId) return;
  chairsSongWantsPlaying = true;
  if (chairsSongPlayerReady && chairsSongPlayer) chairsSongPlayer.playVideo();
}

function chairsSongPause() {
  chairsSongWantsPlaying = false;
  if (chairsSongPlayerReady && chairsSongPlayer) chairsSongPlayer.pauseVideo();
}

// ==================== EVENT HANDLER ====================
function chairsHandleEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('chairs', text, user, {
        participantsMap: chairsParticipants,
        joinFn: chairsJoinParticipant,
        eliminatedSet: chairsEliminatedHistory,
        isParticipant: (uid) => chairsParticipants.has(uid),
        statusCheckFn: () => chairsGameStatus !== 'finished' && chairsGameStatus !== 'waiting',
        reviveFn: (u) => setTimeout(() => chairsJoinParticipant(Object.assign({}, u, { isFollower: true })), 3000)
      })) return;
      chairsAddChatMsg(user, text);

      if (chairsGameStatus === 'waiting') {
        if (joinTextMatches(text, chairsKeyword, 'chairs', user)) chairsJoinParticipant(user);
        return;
      }

      if (chairsGameStatus === 'claiming') chairsProcessClaim(user, text);
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (chairsPendingFollowers.has(user.uniqueId)) {
        chairsPendingFollowers.delete(user.uniqueId);
        chairsJoinParticipant(user);
      }
    }
    // هدايا — نفس شكل اعثر على الكورة بالضبط (أي هدية تُحاسب عليها إمكانية الإنعاش)
    if (type === 'WebcastGiftMessage' || type === 'gift') {
      const user = extractUser(msg);
      const giftName = msg.giftName || msg.gift?.name || msg.data?.giftName || 'هدية';
      const diamondCount = Number(msg.diamondCount || msg.gift?.diamond_count || msg.data?.diamondCount || 0) || 0;
      const repeatCount = Number(msg.repeatCount || msg.data?.repeatCount || 1) || 1;
      chairsHandleGift(user, giftName, diamondCount * repeatCount);
    }
  });
}

// ==================== PARTICIPANTS ====================
function chairsJoinParticipant(user) {
  if (chairsParticipants.has(user.uniqueId)) return;
  if (chairsKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  if (!followGateAllows('chairs', user)) {
    chairsPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل اللعبة!');
    return;
  }
  chairsParticipants.set(user.uniqueId, user);
  document.getElementById('chairs-p-count').textContent = chairsParticipants.size;
  announceDeveloperJoinIfApplicable(user);

  const container = document.getElementById('chairs-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();

  const tag = buildParticipantChip(user, chairsParticipants.size, 'chairstag-' + user.uniqueId);
  container.appendChild(tag);

  // لو انضم وسط دوران/جولة حجز شغّالة، ما نقدر نضيفه لهالجولة (عدد ورقم
  // الكراسي محسوبة مسبقاً) — بس نسجّله في المشاركين حتى يُحتسب تلقائياً
  // بأول جولة جاية (الجولة القادمة تعيد حساب عدد الكراسي بناءً على العدد
  // الجديد، بدون ما نلمس الجولة الحالية الشغّالة).
  if (chairsGameStatus === 'spinning' || chairsGameStatus === 'claiming') {
    toastFast('👤 ' + user.nickname + ' انضم — بينتظر الجولة الجاية');
  } else {
    toast('👤 ' + user.nickname + ' انضم!');
  }
  liveRoundsMirror('chairs', chairsParticipants);

  // أول جولة تحتاج ضغطة يدوية من الستريمر على زر "ابدأ الراوند" — الزر
  // يصير فعّالاً أول ما يتوفر مشاركان فأكثر، وبعد الضغطة الأولى تكمل
  // الجولات تلقائياً بدون أي ضغطة ثانية (راجع chairsStartRoundClick).
  if (chairsGameStatus === 'waiting' && chairsRoundNum === 0 && chairsParticipants.size >= 2) {
    const __chairsBtn = document.getElementById('chairs-btn-round');
    if (__chairsBtn) __chairsBtn.disabled = false;
  }
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك). إذا كانت اللعبة بجولة حجز
// كراسي شغالة ولم يحجز هذا المشارك بعد، يُحذف من الجولة بدون أي تأثير على
// بقية اللاعبين أو الكراسي المتبقية — حتى لو كان آخر لاعب متبقٍ بجولة نهائية
// من لاعبين، تُحذف مشاركته فقط دون محاولة فرض فوز لأحد.
function chairsRemoveParticipant(uniqueId) {
  if (!chairsParticipants.has(uniqueId)) return;
  chairsParticipants.delete(uniqueId);
  chairsClaimedUids.delete(uniqueId);
  document.getElementById('chairs-p-count').textContent = chairsParticipants.size;
  const tag = document.getElementById('chairstag-' + uniqueId);
  if (tag) tag.remove();

  // لو انسحب مشارك قبل بدء أول جولة ورجع العدد أقل من اثنين، عطّل زر
  // "ابدأ الراوند" مرة ثانية لين يتوفر مشاركان فأكثر.
  if (chairsGameStatus === 'waiting' && chairsRoundNum === 0 && chairsParticipants.size < 2) {
    const __chairsBtn = document.getElementById('chairs-btn-round');
    if (__chairsBtn) __chairsBtn.disabled = true;
  }

  // إذا كان حاجزاً كرسياً هذه الجولة، حرّر الكرسي عشان ما يبقى محجوزاً لشخص غادر
  for (const [num, uid] of chairsClaims.entries()) {
    if (uid === uniqueId) {
      chairsClaims.delete(num);
      const cell = document.getElementById('chair-cell-' + num);
      if (cell) {
        cell.classList.remove('claimed');
        const nameEl = cell.querySelector('.chair-cell-name');
        if (nameEl) nameEl.textContent = 'شاغر';
      }
    }
  }
  liveRoundsMirror('chairs', chairsParticipants);
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function chairsKickParticipant(uniqueId) {
  const __u = chairsParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (chairsGameStatus !== 'waiting') chairsKickedDuringRound.add(uniqueId);
  chairsRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function chairsOpenKickModal() {
  kickModalOpen('chairs', chairsParticipants, chairsKickParticipant);
}

function chairsForceWin(user) {
  if (chairsGameStatus === 'finished') return;
  chairsSongPause();
  chairsGameStatus = 'finished';
  chairsSetGameStatus('finished');
  chairsShowWinner(user);
}

const chairsLiveCommandHandlers = {
  join(payload) {
    chairsJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    chairsRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = chairsParticipants.get(payload.uniqueId);
    if (!user) return;
    chairsForceWin(user);
  },
  forceWinSelf(payload) {
    let user = chairsParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      chairsJoinParticipant(user);
      user = chairsParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    // لو انضم للتو وسط دوران/جولة حجز شغّالة، ما له كرسي بهالجولة أصلاً —
    // فرض فوزه الآن غير منطقي، ينتظر الجولة الجاية بدل ما نفوّزه بلا كرسي.
    if (chairsGameStatus === 'spinning' || chairsGameStatus === 'claiming') {
      toast('⚠️ انضممت للتو وسط جولة شغّالة — بتشارك بالجولة الجاية، جرّب "فوزني" بعدها');
      return;
    }
    chairsForceWin(user);
  }
};

// ==================== ROUND START (manual, moderator-clicked) ====================
function chairsStartRoundClick() {
  if (isGamePausedForRevival('chairs')) { toast('⏸️ الجولة متوقفة مؤقتاً بسبب إنعاش لاعب...'); return; } // الجولة مجمّدة أثناء أنيميشن الإنعاش
  if (chairsGameStatus !== 'waiting' && chairsGameStatus !== 'finished-round') return;
  if (chairsRoundNum === 0 && chairsParticipants.size < 2) { toast('⚠️ لازم شخصان على الأقل قبل بدء الدوران'); return; }

  const playerCount = chairsParticipants.size;
  let chairCount = chairsLookupChairCount(playerCount);
  if (chairCount < 1) { toast('⚠️ عدد اللاعبين غير كافٍ لبدء جولة'); return; }

  CHAIRS_SPIN_MIN_MS = modGetSetting('chairs', 'spinMinMs', 8000);
  CHAIRS_SPIN_RANDOM_MS = modGetSetting('chairs', 'spinRandomMs', 3000);
  chairsImmunityEnabled = modGetSetting('chairs', 'immunityEnabled', false);
  chairsGoldenChairEnabled = modGetSetting('chairs', 'goldenChairEnabled', false);
  chairsRevivalEnabled = modGetSetting('chairs', 'revivalEnabled', true);
  chairsRevivalMaxUses = modGetSetting('chairs', 'revivalMaxUses', 2);

  // نسبة تخفيض الكراسي لا تُطبَّق على الجولة الأخيرة (شخصان، كرسي واحد) —
  // هذي الجولة يجب أن تبقى كرسي واحد دائماً بغض النظر عن الإعداد.
  if (chairCount > 1) {
    const reductionPercent = modGetSetting('chairs', 'chairReductionPercent', 100);
    chairCount = Math.max(1, Math.round(chairCount * reductionPercent / 100));
  }

  chairsRoundNum++;
  chairsIsFinalRound = (chairCount === 1);
  document.getElementById('chairs-participants-box').style.display = 'none';
  document.getElementById('chairs-round-bar').style.display = 'flex';
  document.getElementById('chairs-round-num').textContent = chairsRoundNum;
  document.getElementById('chairs-round-chairs').textContent = chairCount;
  document.getElementById('chairs-round-survivors').textContent = playerCount;
  document.getElementById('chairs-elim-overlay').classList.remove('show');
  document.getElementById('chairs-btn-round').disabled = true;
  document.getElementById('chairs-btn-round').style.display = 'none';
  document.getElementById('pg-chairs').classList.add('rd-live');

  chairsGameStatus = 'spinning';
  chairsSetGameStatus('spinning');
  contestNoteRoundStarted('chairs');
  chairsSpin(chairCount);
}

// ==================== SPIN ANIMATION ====================
// Reuses the RAF + easeOutCubic timing approach from spinRoulette(), applied
// to a CSS transform:rotate() on the whole avatar circle instead of a canvas.
function chairsSpin(chairCount) {
  if (chairsSpinning) return;
  chairsSpinning = true;
  try { sfx.click(soundManager.gain('chairs_spin_start')); } catch (e) {}

  const wrap = document.getElementById('chairs-circle-wrap');
  const circle = document.getElementById('chairs-circle');
  wrap.classList.add('show');
  wrap.classList.add('spinning');
  circle.innerHTML = '';

  const players = [...chairsParticipants.values()];
  const n = players.length;
  players.forEach((user, i) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    const x = 50 + 41 * Math.cos(angle);
    const y = 50 + 44 * Math.sin(angle);
    const slot = document.createElement('div');
    slot.className = 'chairs-avatar-slot';
    slot.id = 'chairs-slot-' + user.uniqueId;
    slot.style.left = x.toFixed(2) + '%';
    slot.style.top = y.toFixed(2) + '%';
    const nm = user.nickname || user.uniqueId;
    slot.innerHTML = '<div class="chairs-username-tag"><span class="rd-chip" style="background:' + rdGrad(i) + '">' +
                     rdChipInner(user) + '</span><span>' + esc(nm) + '</span></div>';
    circle.appendChild(slot);
  });
  chairsUpdateStageHead();
  chairsSetStageHint('الأسماء تدور… انتظر ظهور الكراسي');

  const extraSpins = (5 + Math.floor(Math.random() * 4)) * 360;
  const finalAngle = extraSpins + Math.random() * 360;
  const duration = CHAIRS_SPIN_MIN_MS + Math.random() * CHAIRS_SPIN_RANDOM_MS;
  const startTime = performance.now();
  let __lastTickSeg = -1;

  function animate(now) {
    const elapsed = now - startTime;
    const t = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
    const currentAngle = finalAngle * eased;
    circle.style.transform = 'rotate(' + currentAngle + 'deg)';
    // بطاقات الأسماء تبقى معتدلة (لا تميل مع دوران الدائرة) — مثل التصميم
    circle.style.setProperty('--rd-counter', 'rotate(' + (-currentAngle).toFixed(2) + 'deg)');

    // طقطقة روليت: صوت خفيف كل 30° — يتباعد تلقائيًا كل ما بطّأ الدوران (إحساس تشويقي)
    const seg = Math.floor(currentAngle / 30);
    if (seg !== __lastTickSeg) { __lastTickSeg = seg; try { sfx.tick(soundManager.gain('chairs_tick')); } catch (e) {} }

    if (t < 1) {
      requestAnimationFrame(animate);
    } else {
      chairsSpinning = false;
      wrap.classList.remove('spinning');
      chairsRevealChairs(chairCount);
    }
  }
  requestAnimationFrame(animate);
}

// يحدّث عدّاد المتبقّين ورقم الجولة أعلى مسرح الراوند الجديد
function chairsUpdateStageHead() {
  const r = document.getElementById('chairs-remain-num');
  if (r) r.textContent = rdAr(chairsParticipants.size);
  const n = document.getElementById('chairs-stage-round');
  if (n) n.textContent = rdAr(Math.max(1, chairsRoundNum));
}
function chairsSetStageHint(txt) {
  const el = document.getElementById('chairs-stage-hint');
  if (el) el.textContent = txt || '';
}

// ==================== CHAIRS REVEAL + CLAIM WINDOW ====================
function chairsRevealChairs(chairCount) {
  try { sfx.ding(soundManager.gain('chairs_reveal')); } catch (e) {}
  chairsClaims.clear();
  chairsClaimedUids.clear();
  chairsImmuneUid = null;
  chairsGoldenChairNumber = null;
  // يمنع بقاء المطرودين يدوياً بالراوند السابق مطرودين بالراوند الجديد —
  // منفصل تماماً عن إقصاء اللعبة نفسها (خسارة كرسي)، اللي تديره
  // chairsParticipants/chairsRemoveParticipant ومو له علاقة بهذا الـSet.
  chairsKickedDuringRound.clear();

  // أرقام الكراسي عشوائية من 1-100 كما هي؛ بس لو الكراسي أكثر من 100 (أكثر من
  // 101 لاعب) كانت الحلقة ما تنتهي أبداً (مستحيل 101 رقم مختلف من 100) وتجمّد
  // الصفحة كلها. النطاق يتوسّع فقط بهالحالة (رقم الكرسي بالشات يقبل حتى 3 خانات).
  const numbers = new Set();
  const chairNumberRange = Math.max(100, chairCount);
  while (numbers.size < chairCount) {
    numbers.add(1 + Math.floor(Math.random() * chairNumberRange));
  }
  chairsActiveChairNumbers = [...numbers];

  // مود الحصانة: لاعب عشوائي واحد ينجو تلقائياً هذي الجولة حتى لو ما أخذ كرسي
  // (لا تُطبَّق بالجولة الأخيرة — كرسي واحد، شخصان، لازم أحدهم يحجزه فعلياً ليفوز)
  if (chairsImmunityEnabled && !chairsIsFinalRound) {
    const players = [...chairsParticipants.keys()];
    chairsImmuneUid = players[Math.floor(Math.random() * players.length)];
  }

  // مود الكرسي الذهبي: فرصة عشوائية كل جولة تخلي كرسي واحد ذهبي (نقطتان بدل واحدة)
  if (chairsGoldenChairEnabled && Math.random() < CHAIRS_GOLDEN_CHAIR_CHANCE) {
    chairsGoldenChairNumber = chairsActiveChairNumbers[Math.floor(Math.random() * chairsActiveChairNumbers.length)];
  }

  // مقاسات الكراسي محسوبة كما في ملف التصميم: أعمدة = جذر العدد، والحجم يصغر كلما زادت
  const __chCols = Math.max(1, Math.ceil(Math.sqrt(chairsActiveChairNumbers.length)));
  const __chSize = Math.min(20, (46 - (__chCols - 1) * 1.6) / __chCols);
  const __chNumFs = (__chSize * 0.52).toFixed(2) + 'cqw';
  const __chTagFs = Math.max(2.1, __chSize * 0.17).toFixed(2) + 'cqw';
  const __chBox = __chSize.toFixed(2) + 'cqw';
  const grid = document.getElementById('chairs-grid');
  grid.style.gridTemplateColumns = 'repeat(' + __chCols + ',max-content)';
  grid.innerHTML = chairsActiveChairNumbers.map((num, i) => `
    <div class="chair-cell${num === chairsGoldenChairNumber ? ' golden' : ''}" id="chair-cell-${num}" style="width:${__chBox};height:${__chBox};animation:rdChairDrop .62s cubic-bezier(.16,1,.3,1) ${(i * 0.07).toFixed(2)}s both">
      <div class="chair-cell-num" style="font-size:${__chNumFs}">${num === chairsGoldenChairNumber ? '⭐' : ''}${rdAr(num)}</div>
      <div class="chair-cell-name" style="font-size:${__chTagFs}">شاغر</div>
    </div>
  `).join('');

  document.getElementById('chairs-reveal-wrap').classList.add('show');
  chairsSetStageHint('اكتب رقم الكرسي في الشات الآن');
  chairsGameStatus = 'claiming';
  chairsSetGameStatus('claiming');
  toast('🪑 اكتبوا رقم كرسيكم بالشات بسرعة! ' + chairCount + ' كرسي متاح فقط' + (chairsGoldenChairNumber ? ' — كرسي ' + chairsGoldenChairNumber + ' ذهبي ⭐' : ''));
  if (chairsImmuneUid) {
    const immuneUser = chairsParticipants.get(chairsImmuneUid);
    toastFast('🛡️ ' + (immuneUser.nickname || immuneUser.uniqueId) + ' محصّن هذي الجولة!');
    const immuneSlot = document.getElementById('chairs-slot-' + chairsImmuneUid);
    if (immuneSlot) immuneSlot.querySelector('.chairs-username-tag').classList.add('immune');
  }
}

// ==================== CHAIR CLAIM (chat command) ====================
// Modeled on aucProcessBid()'s parse/validate/dispatch shape.
function chairsProcessClaim(user, text) {
  if (isGamePausedForRevival('chairs')) return; // الجولة مجمّدة أثناء أنيميشن الإنعاش
  if (chairsGameStatus !== 'claiming') return;
  if (!chairsParticipants.has(user.uniqueId)) return;
  if (chairsClaimedUids.has(user.uniqueId)) return;

  const numRaw = normalize(foldChatDigits(text)).trim();
  if (!/^\d{1,3}$/.test(numRaw)) return;
  const num = parseInt(numRaw, 10);
  if (!chairsActiveChairNumbers.includes(num)) return;
  if (chairsClaims.has(num)) return; // already claimed by someone else

  chairsClaims.set(num, user.uniqueId);
  chairsClaimedUids.add(user.uniqueId);

  const cell = document.getElementById('chair-cell-' + num);
  if (cell) {
    cell.classList.add('claimed');
    cell.querySelector('.chair-cell-name').textContent = user.nickname || user.uniqueId;
  }
  const __claimSlot = document.getElementById('chairs-slot-' + user.uniqueId);
  if (__claimSlot) {
    const __tag = __claimSlot.querySelector('.chairs-username-tag');
    if (__tag) __tag.classList.add('claimed');
  }
  try { sfx.pop(soundManager.gain('chairs_claim')); } catch (e) {}
  toastFast('🪑 ' + (user.nickname || user.uniqueId) + ' حجز الكرسي رقم ' + num + '!');

  if (chairsClaims.size >= chairsActiveChairNumbers.length) {
    chairsResolveRound();
  }
}

// ==================== ROUND RESOLUTION ====================
function chairsResolveRound() {
  if (chairsGameStatus !== 'claiming') return;

  const survivorUids = new Set(chairsClaims.values());
  const eliminated = [];
  chairsParticipants.forEach((user, uid) => {
    if (!survivorUids.has(uid) && uid !== chairsImmuneUid) {
      // حصانة مشتراة: تنجيه من هذي الجولة بدل ما يُقصى
      if (checkAndConsumeImmunity(uid, user.nickname)) return;
      // إعادة محاولة مشتراة: خلاص انقصى بهذي الجولة (يظهر بشاشة الإقصاء
      // العابرة)، لكن ما يُحذف فعلياً من chairsParticipants فيبقى مشارك
      // بالجولة الجاية تلقائياً — نفس تصرف "لو انضم وسط جولة شغالة".
      if (checkAndConsumeRetry(uid, user.nickname)) return;
      // إنعاش بهدية تيك توك (أي هدية) — نفس منطق اعثر على الكورة، لكن هنا
      // اللاعب ما زال بالخريطة أصلاً (لم يُحذف بعد)، فقط نمنع إضافته لقائمة
      // المقصيين هذي الجولة.
      if (chairsRevivalEnabled && checkAndConsumeRevival(uid, user.nickname, chairsRevivalMap, 'chairs')) return;
      eliminated.push(user);
    }
  });

  // آخر جولة (كرسي واحد، لاعبان): من حجزه يفوز فوراً بغض النظر عن قائمة الإقصاء
  if (chairsIsFinalRound) {
    const winnerUid = [...chairsClaims.values()][0];
    const winner = winnerUid ? chairsParticipants.get(winnerUid) : null;
    chairsSongPause();
    chairsGameStatus = 'finished';
    chairsSetGameStatus('finished');
    if (winner) {
      const isGolden = chairsGoldenChairNumber !== null && chairsClaims.get(chairsGoldenChairNumber) === winnerUid;
      setTimeout(() => chairsShowWinner(winner, isGolden), 400);
    } else {
      toast('⚠️ لم يحجز أحد الكرسي الأخير — انتهت اللعبة بدون فائز');
    }
    return;
  }

  eliminated.forEach(user => {
    chairsParticipants.delete(user.uniqueId);
    chairsEliminatedHistory.add(user.uniqueId); // يخليه مؤهّل لإنعاش لاحق بهدية
  });
  liveRoundsMirror('chairs', chairsParticipants);

  document.getElementById('chairs-circle-wrap').classList.remove('show');
  document.getElementById('chairs-reveal-wrap').classList.remove('show');
  document.getElementById('pg-chairs').classList.remove('rd-live');

  if (eliminated.length) chairsShowElimOverlay(eliminated);

  chairsGameStatus = 'finished-round';
  chairsSetGameStatus('finished-round');

  document.getElementById('chairs-participants-box').style.display = 'flex';
  document.getElementById('chairs-p-count').textContent = chairsParticipants.size;
  document.getElementById('chairs-p-usernames').innerHTML = '';
  let chairsChipNum = 0;
  chairsParticipants.forEach(user => {
    chairsChipNum++;
    const tag = buildParticipantChip(user, chairsChipNum, 'chairstag-' + user.uniqueId);
    document.getElementById('chairs-p-usernames').appendChild(tag);
  });

  if (chairsParticipants.size <= 1) {
    const winner = chairsParticipants.size === 1 ? [...chairsParticipants.values()][0] : null;
    chairsSongPause();
    chairsGameStatus = 'finished';
    chairsSetGameStatus('finished');
    if (winner) setTimeout(() => chairsShowWinner(winner), eliminated.length ? 600 : 200);
    return;
  }

  // الزر يبقى مخفياً بعد أول ضغطة — الجولة التالية تبدأ بدوران تلقائي جديد
  // قصير وطبيعي بعد ظهور نافذة الإقصاء (أو مباشرة لو ما انقصى أحد هالجولة)
  if (chairsAutoStartTimer) clearTimeout(chairsAutoStartTimer);
  chairsAutoStartTimer = setTimeout(function chairsAutoStartNextRound() {
    chairsAutoStartTimer = null;
    if (chairsGameStatus !== 'finished-round') return;
    if (isGamePausedForRevival('chairs')) { chairsAutoStartTimer = setTimeout(chairsAutoStartNextRound, 600); return; }
    chairsStartRoundClick();
  }, eliminated.length ? 2200 : 1200);
}

function chairsShowElimOverlay(eliminatedUsers) {
  try { sfx.whoosh(soundManager.gain('chairs_eliminate')); } catch (e) {}
  const list = document.getElementById('chairs-elim-list');
  list.innerHTML = eliminatedUsers.map(user => `
    <div class="chairs-elim-item">
      <div class="chairs-elim-icon">💀</div>
      <div class="chairs-elim-name">${esc(user.nickname || user.uniqueId)}</div>
    </div>
  `).join('');
  document.getElementById('chairs-elim-sub').textContent = 'هؤلاء لم يحجزوا كرسياً في الوقت المحدد (' + eliminatedUsers.length + '):';
  document.getElementById('chairs-elim-overlay').classList.add('show');
}

function chairsCloseElimOverlay() {
  document.getElementById('chairs-elim-overlay').classList.remove('show');
}

// ==================== UI HELPERS ====================
function chairsShowWinner(user, isGolden) {
  recordWin(user, 'الكرسي المتحرك', isGolden ? 2 : 1);
  document.getElementById('chairsw-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('chairsw-label').textContent = user.nickname + ' — آخر من حجز كرسياً في الكرسي المتحرك! ' + (isGolden ? '⭐ (كرسي ذهبي — نقطتان!)' : '🎡');
  const wrap = document.getElementById('chairsw-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🎡', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname||'?')[0])}</div>`;
  }
  show('chairs-winner');
}

function chairsSetGameStatus(s) {
  const strip = document.getElementById('chairs-status-strip');
  const btn = document.getElementById('chairs-btn-round');
  strip.className = 'status-strip ' + (s === 'claiming' || s === 'spinning' ? 'active' : (s === 'finished' ? 'finished' : 'waiting'));
  updateScorePanelForRound(s === 'claiming' || s === 'spinning');
  if (s === 'waiting') {
    strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في شات البث';
    btn.textContent = '▶ ابدأ الراوند'; btn.disabled = (chairsParticipants.size < 2);
  } else if (s === 'spinning') {
    strip.innerHTML = '🎡 الدائرة تدور... استعدوا للكراسي!';
  } else if (s === 'claiming') {
    strip.innerHTML = '🪑 اكتبوا رقم كرسيكم بالشات بسرعة!';
  } else if (s === 'finished-round') {
    strip.innerHTML = '✅ انتهت الجولة — الجولة التالية تبدأ تلقائياً';
  } else if (s === 'finished') {
    strip.innerHTML = '🏆 انتهت اللعبة!';
  }
}

function chairsSetDot(state) {
  const dot = document.getElementById('chairs-dot');
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}

function resetChairs() {
  if (!confirm('إعادة الضبط؟')) return;
  chairsDisconnectWS();
  chairsSongPause();
  chairsReconnectAttempts = 0;
  initChairsDashboard();
  homeRegisterGameListener('chairs', chairsHandleEvent);
  toast('🔄 تم إعادة الضبط');
}

// ==================== إنعاش (REVIVAL) — الكرسي المتحرك ====================
// نفس شكل findballRevivalBoot/findballHandleGift بالضبط، لكن خريطة ومستمع
// منفصلين خاصين بهذي اللعبة (activeRevivals نفس المجموعة، لأنها موزّعة أصلاً
// حسب targetStreamerLower فما فيه تعارض بين لعبتين لنفس الستريمر).
function chairsRevivalBoot(streamerUsername) {
  if (!fb || !streamerUsername) return;
  const lower = streamerUsername.trim().toLowerCase();
  if (chairsRevivalBootedForStreamer === lower) return;
  chairsRevivalBootedForStreamer = lower;
  chairsRevivalMap.clear();
  if (chairsRevivalUnsub) { chairsRevivalUnsub(); chairsRevivalUnsub = null; }

  chairsRevivalUnsub = fb.onSnapshot(fb.collection(fb.db, 'activeRevivals'), (snap) => {
    chairsRevivalMap.clear();
    snap.forEach(doc => {
      const data = doc.data();
      if (data.targetStreamerLower !== lower || !data.active || !(data.usesRemaining > 0)) return;
      chairsRevivalMap.set(data.uniqueId, { docId: doc.id, usesRemaining: data.usesRemaining });
    });
  }, (err) => { /* best-effort */ });
}

function chairsHandleGift(user, giftName, diamondValue) {
  chairsLogGiftShare(user, giftName, diamondValue);

  if (!chairsRevivalEnabled) return;
  if (chairsParticipants.has(user.uniqueId)) return; // شغّال أصلاً، ما فيه داعي إنعاش
  if (!chairsEliminatedHistory.has(user.uniqueId)) return; // ما انقصى قبل — غير مؤهّل
  if (chairsGameStatus === 'finished' || chairsGameStatus === 'waiting') return;
  if (!revivalCountAndCheck(chairsRevivalCounts, user.uniqueId, chairsRevivalMaxUses)) return;

  chairsEliminatedHistory.delete(user.uniqueId);
  triggerGiftRevivalFreeze('chairs', user.nickname || user.uniqueId, giftName, null, user);
  setTimeout(() => chairsJoinParticipant(Object.assign({}, user, { isFollower: true })), 3000);
  grantRevival(chairsUser, user.uniqueId, user.nickname).catch(() => {});
}

function chairsLogGiftShare(user, giftName, diamondValue) {
  if (!fb || !diamondValue) return;
  const shareValue = Math.round(diamondValue * REVIVAL_GIFT_SHARE_PERCENT) / 100;
  if (!shareValue) return;
  try {
    fb.setDoc(fb.doc(fb.collection(fb.db, 'giftShareLog')), {
      streamer: chairsUser || '', fromUid: user.uniqueId, fromNickname: user.nickname || user.uniqueId,
      giftName, diamondValue, sharePercent: REVIVAL_GIFT_SHARE_PERCENT, shareValue,
      account: REVIVAL_GIFT_SHARE_ACCOUNT, createdAt: fb.serverTimestamp()
    }).catch(() => {});
  } catch (e) { /* best-effort */ }
}

function chairsAddChatMsg(user, text) {
  const list = document.getElementById('chairs-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

// Load saved API key for musical chairs setup
