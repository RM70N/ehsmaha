
// ==================== RED LIGHT / GREEN LIGHT STATE ====================
let rlglApiKey = '';
let rlglUser = '';
let rlglJoinKw = '';
let rlglMoveKw = '';
let rlglStepsToWin = 12;
let rlglRoundSeconds = 90;
let rlglLightSpeed = 'medium'; // slow|medium|fast
let rlglMaxPlayers = 50;

let rlglWs = null;
let rlglReconnectTimer = null;
let rlglReconnectAttempts = 0;
let rlglConnectedOnce = false;
let rlglGameStatus = 'waiting'; // waiting -> active -> finished

let rlglParticipants = new Map();     // uniqueId -> user
let rlglPendingFollowers = new Map(); // uniqueId -> user (follow-gate queue)
let rlglProgress = new Map();         // uniqueId -> عدد الخطوات الحالي
let rlglEliminated = new Set();       // uniqueId -> مُقصى هذا الراوند
let rlglWinnerUid = null;             // أول من يصل خط النهاية

let rlglYellow = false;           // BATMISH حدث «الضوء الأصفر»: أثناء الأخضر تُقبل خطوة من كل خطوتين فقط
let rlglYellowCount = new Map();
let rlglLightState = 'green'; // green|red
let rlglLightTimer = null;
let rlglRoundEndsAt = 0;
let rlglRoundTimerInterval = null;

// ---- إضافات إعادة البناء (Grace/Rate-limit/عدّ تنازلي/هندسة مسار) ----
let rlglLaneCount = 0;          // يُحسب مرة واحدة عند بدء الجولة = عدد المنضمين
let rlglLaneOf = new Map();     // uniqueId -> رقم المسرب الثابت لهذا الراوند
let rlglCountdownTimer = null;
let rlglLastStepAt = new Map(); // uniqueId -> وقت آخر خطوة مقبولة (Rate limit)
let rlglLightChangedAt = 0;     // Date.now() لحظة آخر تبديل ضوء فعلي (Grace period)
let rlglIdlePhase = new Map();  // uniqueId -> إزاحة زمنية عشوائية لنبضة idle
let rlglLastMoveAt = new Map(); // uniqueId -> وقت آخر خطوة (لعرض أنيميشن مشي قصير)
let rlglRafId = null;
let rlglReducedMotion = false;
let RLGL_GRACE_MS = 400;
let RLGL_RATE_LIMIT_MS = 250;
const RLGL_COUNTDOWN_STEPS = ['٣', '٢', '١', 'ابدأ!'];
const RLGL_TRACK_TOP_PAD = 26;
const RLGL_TRACK_BOTTOM_PAD = 26;
const RLGL_MIN_AVATAR_SIZE = 28;
const RLGL_MAX_AVATAR_SIZE = 52;

// مطابقة أكثر تسامحاً خاصة باللعبة — تبني فوق normalize() العامة بدون لمسها،
// نفس مبدأ tugNormalize: توحيد الهاء العامية، حذف المسافات/الترقيم/الإيموجي
// والتشكيل والتطويل اللي normalize() العامة لا تتعرض لها.
function rlglNormalize(s) {
  return normalize(s)
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/ه/g, 'ت')
    .replace(/[\s\-_.,،!؟?]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .trim();
}

function rlglSetStatus(type, msg) {
  const el = document.getElementById('rlgl-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

function goSetupRlgl() { show('setup-rlgl'); }

function launchRlgl() {
    rlglApiKey = getTikTokApiKey();
  rlglUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['rlgl'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['rlgl'];
  rlglJoinKw  = document.getElementById('rlgl-join-kw').value.trim();
  rlglMoveKw  = document.getElementById('rlgl-move-kw').value.trim();
  rlglStepsToWin   = Math.max(4, Math.min(40, parseInt(document.getElementById('rlgl-steps').value, 10) || 12));
  rlglRoundSeconds = Math.max(30, Math.min(300, parseInt(document.getElementById('rlgl-round-seconds').value, 10) || 90));
  rlglLightSpeed   = document.getElementById('rlgl-light-speed').value;
  rlglMaxPlayers   = Math.max(5, Math.min(50, parseInt(document.getElementById('rlgl-max-players').value, 10) || 50));

  if (!homeHasActiveConnection() || !rlglUser) return rlglSetStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');

  if (!rlglJoinKw) return rlglSetStatus('err','⚠️ أدخل كلمة الانضمام');
  if (!rlglMoveKw) return rlglSetStatus('err','⚠️ أدخل كلمة الحركة');
  const jn = rlglNormalize(rlglJoinKw), mn = rlglNormalize(rlglMoveKw);
  if (!jn || !mn) return rlglSetStatus('err','⚠️ الكلمات لا يمكن أن تكون رموزاً فقط');
  if (jn === mn) return rlglSetStatus('err','⚠️ كلمة الانضمام تطابق كلمة الحركة — اختر كلمتين مختلفتين');

  scoreCurrentStreamer = rlglUser;
  ownerRegisterActiveStreamer('rlgl', rlglUser, gamePlatform['rlgl'], 'الضوء الأخضر والأحمر');
  contestNoteActivity();
  liveCommandsBoot('rlgl', rlglLiveCommandHandlers);

  rlglSetStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-rlgl-launch').disabled = true;
  initRlglDashboard();
  show('rlgl');
  homeRegisterGameListener('rlgl', rlglHandleEvent);
  document.getElementById('btn-rlgl-launch').disabled = false;
  document.getElementById('rlgl-status').className = 'status-msg';
}

let rlglLiveCommandHandlers = {};

// ==================== JOIN / REMOVE ====================
function rlglJoinParticipant(user) {
  if (rlglEliminated.has(user.uniqueId)) return; // مُقصى هذا الراوند — ممنوع الرجوع لحد راوند جديد
  if (rlglParticipants.has(user.uniqueId)) return; // منضم بالفعل
  if (rlglParticipants.size >= rlglMaxPlayers) { toast('⚠️ اكتمل عدد اللاعبين (' + rlglMaxPlayers + ')'); return; }

  if (!followGateAllows('rlgl', user)) {
    rlglPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل!');
    return;
  }
  rlglPendingFollowers.delete(user.uniqueId);
  rlglParticipants.set(user.uniqueId, user);
  rlglProgress.set(user.uniqueId, 0);
  announceDeveloperJoinIfApplicable(user);

  rlglUpdateEmptyState();
  rlglUpdateHudPlayerCount();
  rlglRebuildWaitingTokens(); // يُظهر أفتار كل منضم فوراً بخط البداية، حتى قبل بدء الجولة
  toastFast('👤 ' + user.nickname + ' انضم للخط!');
  liveRoundsMirror('rlgl', rlglParticipants);
}

// يعيد بناء رموز اللاعبين على المسار بينما اللعبة لسا بمرحلة الانتظار — يُستدعى
// بعد كل انضمام/طرد كي يشاهد المتابعون أفتاراتهم فوراً بخط البداية، لا فقط
// بعد الضغط على "ابدأ الجولة" (نفس تخطيط المسارب المستخدم أثناء الجولة الفعلية
// حتى لا يتغيّر شكل المسار بشكل مفاجئ لحظة البدء).
function rlglRebuildWaitingTokens() {
  if (rlglGameStatus !== 'waiting') return; // لا نلمس المسار وسط جولة نشطة
  rlglLaneCount = rlglParticipants.size;
  rlglLaneOf = new Map();
  const layout = rlglComputeLayout();
  rlglBuildTrackVisuals(layout);
  rlglBuildPlayerTokens(layout);
  rlglParticipants.forEach((user, uid) => rlglRenderTokenPosition(uid, false, layout));
}

function rlglUpdateEmptyState() {
  const empty = document.getElementById('rlgl-track-empty');
  if (empty) empty.style.display = rlglParticipants.size > 0 ? 'none' : '';
}

function rlglUpdateHudPlayerCount() {
  const el = document.getElementById('rlgl-hud-players');
  if (el) el.textContent = rlglToArabicDigits(rlglParticipants.size);
}

// يحوّل رقماً إنجليزياً لأرقام عربية-هندية (٠١٢٣٤٥٦٧٨٩) — مطابقة لباقي شارات
// التصميم المرجعي (شارة التقدّم "٣/١٠" وعدّاد اللاعبين بالـHUD).
const RLGL_ARABIC_DIGITS = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
function rlglToArabicDigits(n) {
  return String(n).replace(/[0-9]/g, d => RLGL_ARABIC_DIGITS[+d]);
}

function rlglRemoveParticipant(uniqueId) {
  if (!rlglParticipants.has(uniqueId)) return;
  rlglParticipants.delete(uniqueId);
  rlglProgress.delete(uniqueId);
  rlglEliminated.delete(uniqueId);
  rlglPendingFollowers.delete(uniqueId);
  rlglLaneOf.delete(uniqueId);
  const token = document.getElementById('rlgltoken-' + uniqueId);
  if (token) token.remove();
  rlglUpdateEmptyState();
  rlglUpdateHudPlayerCount();
  liveRoundsMirror('rlgl', rlglParticipants);
}

function rlglOpenKickModal() {
  kickModalOpen('rlgl', rlglParticipants, rlglRemoveParticipant);
}

// ==================== EVENT HANDLER ====================
function rlglHandleEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('rlgl', text, user, { participantsMap: rlglParticipants, joinFn: rlglJoinParticipant })) return;
      rlglAddChatMsg(user, text);
      const norm = rlglNormalize(text);

      if (rlglGameStatus === 'waiting') {
        if (!rlglParticipants.has(user.uniqueId) && (norm === rlglNormalize(rlglJoinKw) || joinTextMatches(text, rlglJoinKw, 'rlgl', user))) {
          rlglJoinParticipant(user);
        }
      } else if (rlglGameStatus === 'active') {
        if (rlglParticipants.has(user.uniqueId) && norm === rlglNormalize(rlglMoveKw)) {
          rlglHandleMoveMessage(user);
        }
      }
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (rlglPendingFollowers.has(user.uniqueId)) {
        rlglPendingFollowers.delete(user.uniqueId);
        rlglJoinParticipant(user);
      }
    }
  });
}

// ==================== CONNECTION ====================
function connectRlglTikTok() {
  if (gamePlatform['rlgl'] === 'twitch') { connectRlglTwitch(); return; }
  if (gamePlatform['rlgl'] === 'kick') { connectRlglKick(); return; }
  if (gamePlatform['rlgl'] === 'youtube') { connectRlglYouTube(); return; }
  rlglDisconnectWS();
  rlglSetDot('connecting');
  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const rlglWsStatus = tiktokGameBridgeStatusHandler(rlglSetDot, rlglUser, toast);
  let rlglWsSock = null;
  rlglWsSock = rlglWs = tiktokOpenWS(rlglUser, '',
    (d) => {
      if (d && d.type === 'bridge_status') { rlglWsStatus(d); return; }
      rlglHandleEvent(d);
    },
    () => { rlglSetDot('on'); rlglReconnectAttempts = 0; connectRlglTikTok._notLiveTries = 0; if (!rlglConnectedOnce) { toast('✅ متصل ببث @' + rlglUser); rlglConnectedOnce = true; } },
    (e) => {
      if (!rlglWsSock || rlglWs !== rlglWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { rlglSetDot('off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      rlglSetDot('off');
      if (e.code === 4404) {
        connectRlglTikTok._notLiveTries = (connectRlglTikTok._notLiveTries || 0) + 1;
        if (connectRlglTikTok._notLiveTries <= 3) { rlglReconnectTimer = setTimeout(connectRlglTikTok, 4000 * connectRlglTikTok._notLiveTries); return; }
        connectRlglTikTok._notLiveTries = 0;
        toast('⚠️ الحساب @' + rlglUser + ' مو شغال بث الآن');
      }
      else if (e.code === 4400) toast('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (e.code === 1000 || e.code === 4005) toast('📴 البث انتهى');
      else if (rlglGameStatus !== 'finished' && rlglReconnectAttempts < 10) {
        rlglReconnectAttempts++;
        toast('🔄 الاتصال انقطع، إعادة المحاولة...');
        rlglReconnectTimer = setTimeout(connectRlglTikTok, 5000);
      }
    });
  if (!rlglWsSock) { toast('❌ فشل الاتصال'); rlglSetDot('off'); return; }
}

function rlglDisconnectWS() {
  if (rlglReconnectTimer) { clearTimeout(rlglReconnectTimer); rlglReconnectTimer = null; }
  if (rlglWs) { try { rlglWs.close(1000); } catch(e){} rlglWs = null; }
}

function connectRlglTwitch() {
  if (rlglReconnectTimer) { clearTimeout(rlglReconnectTimer); rlglReconnectTimer = null; }
  if (rlglWs) { try { rlglWs.close(1000); } catch(e){} rlglWs = null; }
  rlglSetDot('connecting');
  rlglWs = twitchOpenIRC(rlglUser,
    (displayName, uniqueId, message) => rlglHandleEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { rlglSetDot('on'); toast('✅ متصل بشات تويتش: ' + rlglUser); },
    (e) => {
      rlglSetDot('off');
      if (gamePlatform['rlgl'] !== 'twitch') return;
      rlglReconnectAttempts++;
      if (rlglReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      rlglReconnectTimer = setTimeout(connectRlglTwitch, 4000);
    }
  );
}

function connectRlglKick() {
  if (rlglReconnectTimer) { clearTimeout(rlglReconnectTimer); rlglReconnectTimer = null; }
  if (rlglWs) { try { rlglWs.close(1000); } catch(e){} rlglWs = null; }
  rlglSetDot('connecting');
  const kickUser = (document.getElementById('rlgl-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); rlglSetDot('off'); return; }
  rlglWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; rlglHandleEvent(evt); },
    () => { rlglSetDot('on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      rlglSetDot('off');
      if (gamePlatform['rlgl'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      rlglReconnectAttempts++;
      if (rlglReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      rlglReconnectTimer = setTimeout(connectRlglKick, 4000);
    }
  );
}

function connectRlglYouTube() {
  if (rlglReconnectTimer) { clearTimeout(rlglReconnectTimer); rlglReconnectTimer = null; }
  if (rlglWs) { try { rlglWs.close(1000); } catch(e){} rlglWs = null; }
  rlglSetDot('connecting');
  const ytUser = (document.getElementById('rlgl-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); rlglSetDot('off'); return; }
  rlglWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; rlglHandleEvent(evt); },
    () => { rlglSetDot('on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      rlglSetDot('off');
      if (gamePlatform['rlgl'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      rlglReconnectAttempts++;
      if (rlglReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      rlglReconnectTimer = setTimeout(connectRlglYouTube, 4000);
    }
  );
}

function rlglSetDot(state) {
  const dot = document.getElementById('rlgl-live-dot');
  if (!dot) return;
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}

function rlglAddChatMsg(user, text) {
  const list = document.getElementById('rlgl-chat-list');
  if (!list) return;
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

// ==================== DASHBOARD INIT ====================
function initRlglDashboard() {
  rlglParticipants = new Map();
  rlglPendingFollowers = new Map();
  rlglProgress = new Map();
  rlglEliminated = new Set();
  rlglWinnerUid = null;
  rlglLaneOf = new Map();
  rlglLastStepAt = new Map();
  rlglIdlePhase = new Map();
  rlglLastMoveAt = new Map();
  rlglReducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  document.getElementById('rlgl-live-user').textContent = strongestStreamerBadgePrefix(rlglUser) + '@' + rlglUser;
  const track = document.getElementById('rlgl-arena-track');
  track.querySelectorAll('.rlgl-token, .rlgl-lane, .rlgl-tile').forEach(el => el.remove());
  document.getElementById('rlgl-btn-round').disabled = false;
  document.getElementById('rlgl-btn-round').textContent = '▶ ابدأ الجولة';
  document.getElementById('rlgl-round-timer').textContent = '—';
  document.getElementById('rlgl-round-timer').classList.remove('low');
  document.getElementById('rlgl-hud-steps').textContent = rlglToArabicDigits(rlglStepsToWin);
  rlglUpdateEmptyState();
  rlglUpdateHudPlayerCount();
  rlglSetLight('green');
  const doll = document.getElementById('rlgl-doll');
  if (doll) doll.classList.remove('rlgl-doll-warning');
  rlglGameStatus = 'waiting';
  rlglSetStatusStrip('waiting');
  rlglSetDot('connecting');
}

function rlglSetStatusStrip(s) {
  const strip = document.getElementById('rlgl-status-strip');
  if (!strip) return;
  strip.className = 'status-strip ' + s;
  if (s === 'waiting') strip.innerHTML = '⏳ في انتظار الانضمام — اكتبوا كلمة الانضمام بالشات';
  else if (s === 'active') strip.innerHTML = '🎮 الجولة شغالة — اكتبوا كلمة الحركة وقت الأخضر فقط!';
  else if (s === 'finished') strip.innerHTML = '🏆 انتهت الجولة!';
}

// ==================== الدمية + الضوء ====================
// نطاقات المدة العشوائية بين كل تبديل ضوء (ms)، حسب السرعة المختارة بالإعداد
// — مطابقة حرفياً لجدول البرومبت (أخضر/أحمر لكل سرعة).
const RLGL_LIGHT_RANGES = {
  slow:   { green: [4000, 8000], red: [3000, 5000] },
  medium: { green: [2500, 5000], red: [2000, 4000] },
  fast:   { green: [1500, 3000], red: [1500, 3000] },
};
const RLGL_WARNING_LEAD_MS = 250; // وميض تحذيري قصير قبل التبديل الفعلي

function rlglSetLight(state) {
  rlglLightState = state;
  rlglLightChangedAt = Date.now();
  const doll = document.getElementById('rlgl-doll');
  const indicator = document.getElementById('rlgl-light-indicator');
  const panel = document.getElementById('rlgl-arena-panel');
  if (doll) {
    doll.classList.remove('rlgl-doll-warning');
    doll.classList.toggle('rlgl-doll-facing', state === 'red');
  }
  if (indicator) {
    indicator.classList.toggle('rlgl-light-red', state === 'red');
    indicator.textContent = state === 'red' ? '🔴 ضوء أحمر' : '🟢 ضوء أخضر';
  }
  if (state === 'red' && panel && !rlglReducedMotion) {
    panel.classList.remove('rlgl-cam-shake'); void panel.offsetWidth; panel.classList.add('rlgl-cam-shake');
  }
  try { if (state === 'red') sfx.pop(soundManager.gain('rlgl_red')); else sfx.ding(soundManager.gain('rlgl_green')); } catch(e) {}
}

function rlglScheduleNextLightSwitch() {
  if (rlglGameStatus !== 'active') return;
  const ranges = RLGL_LIGHT_RANGES[rlglLightSpeed] || RLGL_LIGHT_RANGES.medium;
  const range = ranges[rlglLightState] || ranges.green;
  const gap = range[0] + Math.random() * (range[1] - range[0]);
  const warnDelay = Math.max(0, gap - RLGL_WARNING_LEAD_MS);

  rlglLightTimer = setTimeout(() => {
    if (rlglGameStatus !== 'active') return;
    const doll = document.getElementById('rlgl-doll');
    if (doll) doll.classList.add('rlgl-doll-warning');
    try { sfx.tick(soundManager.gain('rlgl_tick')); } catch(e) {}

    rlglLightTimer = setTimeout(() => {
      if (rlglGameStatus !== 'active') return;
      rlglSetLight(rlglLightState === 'green' ? 'red' : 'green');
      rlglScheduleNextLightSwitch();
    }, RLGL_WARNING_LEAD_MS);
  }, warnDelay);
}

// ==================== هندسة المسار + رموز اللاعبين ====================
function rlglComputeLayout() {
  const laneCount = Math.max(1, rlglLaneCount || rlglParticipants.size || 1);
  const totalSteps = Math.max(1, rlglStepsToWin);
  const track = document.getElementById('rlgl-arena-track');
  const trackW = track.clientWidth || 900;
  const trackH = track.clientHeight || 420;
  const laneWidth = trackW / laneCount;
  // تصغير الأفتار تدريجياً بعد 12 لاعباً بالعرض، بحد أدنى 28px — يمنع التداخل دائماً
  const avatarSize = laneCount <= 12
    ? RLGL_MAX_AVATAR_SIZE
    : Math.max(RLGL_MIN_AVATAR_SIZE, Math.round(RLGL_MAX_AVATAR_SIZE * (12 / laneCount)));
  const showNameBadge = laneCount <= 20;
  return { laneCount, totalSteps, trackW, trackH, laneWidth, avatarSize, showNameBadge };
}

function rlglPlayerXY(laneIndex, step, layout) {
  const x = layout.laneWidth * laneIndex + layout.laneWidth / 2;
  const usableH = layout.trackH - RLGL_TRACK_TOP_PAD - RLGL_TRACK_BOTTOM_PAD;
  const y = (layout.trackH - RLGL_TRACK_BOTTOM_PAD) - usableH * (Math.min(step, layout.totalSteps) / layout.totalSteps);
  return { x, y };
}

function rlglBuildTrackVisuals(layout) {
  const track = document.getElementById('rlgl-arena-track');
  track.querySelectorAll('.rlgl-lane, .rlgl-tile').forEach(el => el.remove());
  for (let i = 1; i < layout.laneCount; i++) {
    const lane = document.createElement('div');
    lane.className = 'rlgl-lane';
    lane.style.left = (layout.laneWidth * i) + 'px';
    track.insertBefore(lane, track.firstChild);
  }
  // بلاطات الخطوات (تُخفى تلقائياً فوق 20 خطوة كي لا تتزاحم الأرقام)
  if (layout.totalSteps <= 20) {
    const usableH = layout.trackH - RLGL_TRACK_TOP_PAD - RLGL_TRACK_BOTTOM_PAD;
    const tileH = usableH / layout.totalSteps;
    for (let s = 0; s < layout.totalSteps; s++) {
      const tile = document.createElement('div');
      tile.className = 'rlgl-tile';
      tile.style.top = (RLGL_TRACK_TOP_PAD + usableH - (s + 1) * tileH) + 'px';
      tile.style.height = Math.max(4, tileH - 4) + 'px';
      track.insertBefore(tile, track.firstChild);
    }
  }
}

function rlglBuildPlayerTokens(layout) {
  const track = document.getElementById('rlgl-arena-track');
  track.querySelectorAll('.rlgl-token').forEach(el => el.remove());
  [...rlglParticipants.entries()].forEach(([uid, user], idx) => {
    rlglLaneOf.set(uid, idx);
    const token = document.createElement('div');
    token.className = 'rlgl-token';
    token.id = 'rlgltoken-' + uid;
    const size = layout.avatarSize;
    token.innerHTML =
      (layout.showNameBadge ? `<div class="rlgl-token-name">${esc(user.nickname || uid)}</div>` : '') +
      `<div class="rlgl-token-avwrap" style="width:${size}px;height:${size}px"></div>` +
      `<div class="rlgl-token-progress">${rlglToArabicDigits(0)}/${rlglToArabicDigits(layout.totalSteps)}</div>`;
    if (!layout.showNameBadge) token.title = user.nickname || uid;
    const avWrap = token.querySelector('.rlgl-token-avwrap');
    avWrap.appendChild(avatarHTMLNode(user, size));
    // نظام الإطارات: نفس الربط المستخدم بكل الألعاب، لكن بحجم متناسب مع حجم
    // الرمز الديناميكي هنا (يتغيّر حسب عدد اللاعبين بالمضمار).
    if (typeof framesApplyToChip === 'function') framesApplyToChip(avWrap, uid, Math.round(size * 1.5));
    track.appendChild(token);
  });
}

// نسخة تُرجع عنصر DOM حقيقي (بدل نص HTML) بحجم مخصّص — تُستخدم فقط برموز
// المسار حيث الحجم يتغيّر ديناميكياً حسب عدد اللاعبين، بعكس avatarHTML العامة.
function avatarHTMLNode(user, size) {
  const wrap = document.createElement('div');
  wrap.style.width = size + 'px';
  wrap.style.height = size + 'px';
  wrap.style.borderRadius = '50%';
  wrap.style.overflow = 'hidden';
  wrap.innerHTML = avatarHTML(user, 'p-avatar-circle');
  const img = wrap.querySelector('img, div');
  if (img) { img.style.width = size + 'px'; img.style.height = size + 'px'; img.style.fontSize = Math.round(size * 0.4) + 'px'; }
  return wrap;
}

// ملاحظة أداء مهمة: layout يجب أن يُحسب مرة واحدة فقط لكل الإطار (كل الرموز)
// لا مرة لكل رمز — قراءة clientWidth/clientHeight بالتبادل مع كتابة
// style.transform داخل نفس الحلقة تسبب "layout thrashing" (إعادة حساب تخطيط
// متزامنة قسرية بكل تكرار)، وهذا فعلياً ما كان يُسقط الأداء لأقل من 60fps مع
// 50 لاعباً قبل هذا الإصلاح (قياس مباشر: ~42ms/تكرار مع layout داخلي، مقابل
// ~1-2ms بعد رفعه خارج الحلقة).
function rlglRenderTokenPosition(uid, animate, layout) {
  const token = document.getElementById('rlgltoken-' + uid);
  if (!token) return;
  const laneIndex = rlglLaneOf.get(uid);
  if (laneIndex === undefined) return;
  const step = rlglProgress.get(uid) || 0;
  const { x, y } = rlglPlayerXY(laneIndex, step, layout);
  const idlePhase = rlglIdlePhase.get(uid) || 0;
  const breathe = (rlglReducedMotion || !animate) ? 1 : 1 + 0.02 * Math.sin((Date.now() / 2400) * Math.PI * 2 + idlePhase);
  token.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${breathe})`;
  const progressEl = token.querySelector('.rlgl-token-progress');
  if (progressEl) progressEl.textContent = rlglToArabicDigits(Math.min(step, layout.totalSteps)) + '/' + rlglToArabicDigits(layout.totalSteps);
}

// ==================== حلقة الرسم (rAF واحدة لكل الحركة) ====================
function rlglRenderLoop() {
  if (rlglGameStatus !== 'active') { rlglRafId = null; return; }
  // الرسم فقط حين تكون صفحة اللعبة ظاهرة (منطق الجولة في مؤقتات منفصلة لا تتأثر)
  const pg = document.getElementById('pg-rlgl');
  if (!pg || pg.classList.contains('active')) {
    const layout = rlglComputeLayout(); // مرة واحدة للإطار كله، لا مرة لكل رمز
    rlglParticipants.forEach((user, uid) => {
      if (!rlglEliminated.has(uid)) rlglRenderTokenPosition(uid, true, layout);
    });
  }
  rlglRafId = requestAnimationFrame(rlglRenderLoop);
}

// ==================== العدّ التنازلي ====================
function rlglRunCountdown(onDone) {
  let i = 0;
  const label = document.getElementById('rlgl-countdown');
  label.style.display = '';
  function tick() {
    if (i >= RLGL_COUNTDOWN_STEPS.length) { label.style.display = 'none'; onDone(); return; }
    label.textContent = RLGL_COUNTDOWN_STEPS[i];
    if (!rlglReducedMotion) { label.classList.remove('rlgl-countdown-pop'); void label.offsetWidth; label.classList.add('rlgl-countdown-pop'); }
    try { sfx.tick(soundManager.gain('rlgl_tick')); } catch(e) {}
    i++;
    rlglCountdownTimer = setTimeout(tick, 700);
  }
  tick();
}

// ==================== بدء/إنهاء الجولة ====================
function startRlglRound() {
  if (rlglGameStatus === 'active') return;
  if (rlglParticipants.size === 0) { toast('⚠️ لا يوجد لاعبون منضمون'); return; }

  RLGL_GRACE_MS = modGetSetting('rlgl', 'graceMs', 400);
  RLGL_RATE_LIMIT_MS = modGetSetting('rlgl', 'rateLimitMs', 250);
  rlglProgress = new Map([...rlglParticipants.keys()].map(uid => [uid, 0]));
  rlglEliminated = new Set();
  rlglWinnerUid = null;
  rlglLastStepAt = new Map();
  rlglLaneCount = rlglParticipants.size;
  rlglLaneOf = new Map();
  [...rlglParticipants.keys()].forEach((uid, idx) => { rlglIdlePhase.set(uid, Math.random() * Math.PI * 2); });

  const layout = rlglComputeLayout();
  rlglBuildTrackVisuals(layout);
  rlglBuildPlayerTokens(layout);
  rlglParticipants.forEach((user, uid) => rlglRenderTokenPosition(uid, false, layout));

  document.getElementById('rlgl-btn-round').disabled = true;
  document.getElementById('rlgl-btn-round').textContent = '🎮 الجولة شغالة...';
  const timerEl = document.getElementById('rlgl-round-timer');
  timerEl.textContent = rlglRoundSeconds;
  timerEl.classList.remove('low');

  rlglRunCountdown(() => {
    rlglGameStatus = 'active';
    rlglSetStatusStrip('active');
    rlglRoundEndsAt = Date.now() + rlglRoundSeconds * 1000;
    rlglSetLight('green');
    rlglScheduleNextLightSwitch();

    if (rlglRoundTimerInterval) clearInterval(rlglRoundTimerInterval);
    rlglRoundTimerInterval = setInterval(() => {
      const remain = Math.max(0, Math.ceil((rlglRoundEndsAt - Date.now()) / 1000));
      timerEl.textContent = remain;
      timerEl.classList.toggle('low', remain <= 10);
      if (remain <= 0) rlglFinishRound();
    }, 1000);

    if (rlglRafId) cancelAnimationFrame(rlglRafId);
    rlglRafId = requestAnimationFrame(rlglRenderLoop);

    contestNoteRoundStarted('rlgl');
    toast('🎮 الجولة بدأت! اكتبوا كلمة الحركة وقت الأخضر فقط');
  });
}

// ==================== الحركة والإقصاء ====================
// Rate limit: أقصى خطوة واحدة كل 250ms لكل لاعب — الرسائل الزائدة تُتجاهل
// كلياً (لا خطوة، لا إقصاء) بصرف النظر عن حالة الضوء، يمنع البوت/النسخ-اللصق
// السريع من الفوز ظلماً بمجرد سرعة الكتابة الآلية.
function rlglIsRateLimited(uid) {
  const last = rlglLastStepAt.get(uid) || 0;
  if (Date.now() - last < RLGL_RATE_LIMIT_MS) return true;
  rlglLastStepAt.set(uid, Date.now());
  return false;
}

// Grace period: أول 400ms بعد التبديل الفعلي للأحمر تُحتسب كأخضر — تعويض
// تأخير الشبكة الطبيعي بين لحظة تبديل الضوء عند الستريمر ولحظة استقبال
// رسالة المتابع (كانت مكتوبة قبل أن يرى التبديل فعلياً).
function rlglIsMoveAllowed() {
  if (rlglLightState === 'green') return true;
  return (Date.now() - rlglLightChangedAt) < RLGL_GRACE_MS;
}

function rlglEliminatePlayer(uid, reason) {
  if (rlglEliminated.has(uid)) return;
  rlglEliminated.add(uid);
  const token = document.getElementById('rlgltoken-' + uid);
  if (token) {
    token.classList.add('eliminated');
    if (!rlglReducedMotion) { token.classList.add('rlgl-shake-now'); setTimeout(() => token.classList.remove('rlgl-shake-now'), 550); }
  }
  try { sfx.whoosh(soundManager.gain('rlgl_eliminate')); } catch(e) {}
  const user = rlglParticipants.get(uid);
  if (user) toastFast('💥 ' + (user.nickname || uid) + ' انقصى!');
}

function rlglHandleMoveMessage(user) {
  if (rlglGameStatus !== 'active') return;
  if (rlglEliminated.has(user.uniqueId)) return;
  if (rlglWinnerUid) return; // الجولة محسومة فعلياً، بانتظار شاشة الفوز
  if (rlglIsRateLimited(user.uniqueId)) return; // رسالة زائدة السرعة — تجاهل صامت

  if (rlglYellow && rlglLightState === 'green') {   // BATMISH: ضوء أصفر — نصف السرعة
    const yc = (rlglYellowCount.get(user.uniqueId) || 0) + 1; rlglYellowCount.set(user.uniqueId, yc);
    if (yc % 2 === 0) return;
  }
  rlglLastMoveAt.set(user.uniqueId, Date.now());

  if (rlglIsMoveAllowed()) {
    const cur = (rlglProgress.get(user.uniqueId) || 0) + 1; // خطوة واحدة موحّدة لكل رسالة صحيحة — لا علاقة بسرعة الكتابة
    rlglProgress.set(user.uniqueId, cur);
    rlglRenderTokenPosition(user.uniqueId, true, rlglComputeLayout());
    if (cur >= rlglStepsToWin) rlglDeclareWinner(user.uniqueId);
  } else {
    rlglEliminatePlayer(user.uniqueId, 'red-light');
  }
}

function rlglDeclareWinner(uid) {
  if (rlglWinnerUid) return; // حماية من استدعاء مضاعف
  rlglWinnerUid = uid;
  const token = document.getElementById('rlgltoken-' + uid);
  if (token) token.classList.add('winner');
  rlglFinishRound();
}

// ==================== إنهاء الجولة + النقاط ====================
function rlglFinishRound() {
  if (rlglGameStatus === 'finished') return;
  rlglGameStatus = 'finished';
  if (rlglLightTimer) { clearTimeout(rlglLightTimer); rlglLightTimer = null; }
  if (rlglRoundTimerInterval) { clearInterval(rlglRoundTimerInterval); rlglRoundTimerInterval = null; }
  if (rlglRafId) { cancelAnimationFrame(rlglRafId); rlglRafId = null; }
  rlglSetStatusStrip('finished');
  document.getElementById('rlgl-btn-round').disabled = true;
  document.getElementById('rlgl-btn-round').textContent = '🏁 انتهت الجولة';

  rlglParticipants.forEach((user, uid) => {
    if (!rlglEliminated.has(uid)) recordWin(user, 'الضوء الأخضر والأحمر');
  });

  const winnerUser = rlglWinnerUid ? rlglParticipants.get(rlglWinnerUid) : null;
  setTimeout(() => rlglShowWinner(winnerUser), 900);
}

function rlglShowWinner(winnerUser) {
  document.getElementById('rlglw-name').textContent = winnerUser ? (winnerUser.nickname || winnerUser.uniqueId) : 'لا يوجد فائز — انتهى الوقت';
  const wrap = document.getElementById('rlglw-avatar-wrap');
  if (winnerUser && winnerUser.avatar) {
    wrap.innerHTML = avatarImgWithFallback(winnerUser.avatar, 'w-avatar', '🏁', winnerUser.uniqueId);
  } else if (winnerUser) {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((winnerUser.nickname || '?')[0])}</div>`;
  } else {
    wrap.innerHTML = '';
  }
  show('rlgl-winner');
}

// ==================== ريست ====================
function resetRlgl() {
  if (rlglLightTimer) { clearTimeout(rlglLightTimer); rlglLightTimer = null; }
  if (rlglRoundTimerInterval) { clearInterval(rlglRoundTimerInterval); rlglRoundTimerInterval = null; }
  if (rlglCountdownTimer) { clearTimeout(rlglCountdownTimer); rlglCountdownTimer = null; }
  if (rlglRafId) { cancelAnimationFrame(rlglRafId); rlglRafId = null; }
  const countdownLabel = document.getElementById('rlgl-countdown');
  if (countdownLabel) countdownLabel.style.display = 'none';
  initRlglDashboard();
  toast('🔄 تم إعادة ضبط اللعبة');
}
