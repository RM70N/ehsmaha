
// ==================== COUNTRY WAR STATE ====================
let cwApiKey = '';
let cwUser = '';
let cwKeyword = '';
let cwWs = null;
let cwReconnectTimer = null;
let cwReconnectAttempts = 0;
let cwConnectedOnce = false;
let cwGameStatus = 'waiting';     // waiting -> active -> finished
let cwParticipants = new Map();   // uniqueId -> user (joined before round start)
let cwPendingFollowers = new Map();
let cwKickedDuringRound = new Set(); // uniqueIds مطرودين أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد
let cwRevivalEnabled = false;
let cwRevivalMaxUses = 2;
let cwEliminatedHistory = new Set();
let cwRevivalCounts = new Map(); // uniqueId -> عدد مرات الانعاش بالهدايا هالراوند
let cwRevivalBootedForStreamer = null;
let cwRevivalMap = new Map();
let cwRevivalUnsub = null;
let cwAssignments = new Map();    // uniqueId -> countryName (secret)
let cwActiveCountries = [];       // [{name, flag, uid}] still alive
let cwEliminatedNames = new Set(); // names of eliminated countries (for grid rendering)
let cwSpinning = false;
let cwTurnUid = null;             // uid of person whose turn it is to eliminate
let cwTurnCountryName = null;     // their own secret country (can't be picked twice in same game otherwise)
let CW_SPIN_MIN_MS = 4000;             // overridden per-round from moderator settings
let CW_SPIN_RANDOM_MS = 1500;          // overridden per-round from moderator settings
let cwAllianceEnabled = false;         // مود إضافي: تحالف مؤقت يحمي دولتين من إقصاء بعضهما
let cwAlliancePair = null;             // [countryNameA, countryNameB] أو null
const CW_ALLIANCE_CHANCE = 0.3;
let cwGridRoundSeq = 0;              // يزيد مع كل راوند: التحريك (FLIP/الأشباح) فقط داخل نفس الراوند
let cwTurnSeconds = 15;                // مدة دور اللاعب لاختيار دولة (0 = بدون وقت) — من الإعدادات المتقدمة
let cwRoundToken = 0;   // يزيد مع كل ريست/راوند جديد: يُبطل مؤقتات الراوند القديم المعلّقة (لف/فوز/إعادة محاولة)
let cwCountryNums = new Map(); // رقم ثابت لكل دولة بالراوند (يُكتب بالشات لاختيارها)
function cwNumOf(name) { if (!cwCountryNums.has(name)) { let m = 0; cwCountryNums.forEach(v => { if (v > m) m = v; }); cwCountryNums.set(name, m + 1); } return cwCountryNums.get(name); }
let cwTimeoutKick = true;   // طرد من خلص مؤقته دون اختيار
let cwTurnTimerUid = null, cwTurnDeadline = 0, cwTurnTimerLast = 0;
let cwGoldenCountryEnabled = false;    // مود إضافي: دولة عشوائية تنجو من أول محاولة إقصاء
let cwGoldenCountryName = null;
let cwGoldenCountrySaved = false;      // هل استُهلكت حمايتها بالفعل
let cwDoubleElimChance = 50, cwDoubleElimFrom = 3; // BATMISH: فرصة (٪) وعتبة عدد الدول المتبقية للإقصاء المزدوج
let cwDoubleElimEnabled = false;       // مود إضافي: في آخر 3 دول، صاحب الدور يقدر يقصي دولتين بنفس الدور
let cwDoubleElimArmed = false;         // متاح هالدور (يُحدَّد عشوائياً كل ما دخلنا آخر 3 دول)
let cwDoubleElimActivated = false;     // صاحب الدور كتب "قصي الثنائي" وفعّلها فعلياً
let cwDoubleElimEliminationsThisTurn = 0; // كم دولة قصاها هالدور — يستخدم لمعرفة متى ينتهي الدور
let cwAutoSpinArmed = false; // بعد أول ضغطة على "ابدأ الاختيار" بالراوند، يختفي الزر ويصير اللف تلقائي بالكامل

const cwPalette = [
  '#16a34a','#22c55e','#15803d','#4ade80',
  '#065f46','#86efac','#047857','#10b981',
  '#064e3b','#34d399','#059669','#6ee7b7',
];

// بنك دول عربية وأوروبية مع أعلامها (إيموجي)
// كل دولة: name (الاسم)، code (رمز ISO للعلم — يُستخدم لجلب صورة العلم من
// flagcdn.com فتظهر أعلام حقيقية على كل الأجهزة بما فيها ويندوز)، flag (إيموجي
// احتياطي فقط لو تعذّر تحميل الصورة). — قائمة موسّعة: 22 دولة عربية + عشرات الدول الأجنبية.
const cwCountryBank = [
  // ===== الدول العربية (جامعة الدول العربية كاملة) =====
  { name: 'السعودية', code: 'sa', flag: '🇸🇦' }, { name: 'مصر', code: 'eg', flag: '🇪🇬' },
  { name: 'الامارات', code: 'ae', flag: '🇦🇪' }, { name: 'الكويت', code: 'kw', flag: '🇰🇼' },
  { name: 'قطر', code: 'qa', flag: '🇶🇦' }, { name: 'البحرين', code: 'bh', flag: '🇧🇭' },
  { name: 'عمان', code: 'om', flag: '🇴🇲' }, { name: 'الاردن', code: 'jo', flag: '🇯🇴' },
  { name: 'العراق', code: 'iq', flag: '🇮🇶' }, { name: 'سوريا', code: 'sy', flag: '🇸🇾' },
  { name: 'لبنان', code: 'lb', flag: '🇱🇧' }, { name: 'فلسطين', code: 'ps', flag: '🇵🇸' },
  { name: 'اليمن', code: 'ye', flag: '🇾🇪' }, { name: 'المغرب', code: 'ma', flag: '🇲🇦' },
  { name: 'الجزاير', code: 'dz', flag: '🇩🇿' }, { name: 'تونس', code: 'tn', flag: '🇹🇳' },
  { name: 'ليبيا', code: 'ly', flag: '🇱🇾' }, { name: 'السودان', code: 'sd', flag: '🇸🇩' },
  { name: 'موريتانيا', code: 'mr', flag: '🇲🇷' }, { name: 'الصومال', code: 'so', flag: '🇸🇴' },
  { name: 'جيبوتي', code: 'dj', flag: '🇩🇯' }, { name: 'جزر القمر', code: 'km', flag: '🇰🇲' },
  // ===== أوروبا =====
  { name: 'فرنسا', code: 'fr', flag: '🇫🇷' }, { name: 'المانيا', code: 'de', flag: '🇩🇪' },
  { name: 'ايطاليا', code: 'it', flag: '🇮🇹' }, { name: 'اسبانيا', code: 'es', flag: '🇪🇸' },
  { name: 'انجلترا', code: 'gb-eng', flag: '🏴' }, { name: 'البرتغال', code: 'pt', flag: '🇵🇹' },
  { name: 'هولندا', code: 'nl', flag: '🇳🇱' }, { name: 'بلجيكا', code: 'be', flag: '🇧🇪' },
  { name: 'سويسرا', code: 'ch', flag: '🇨🇭' }, { name: 'النمسا', code: 'at', flag: '🇦🇹' },
  { name: 'السويد', code: 'se', flag: '🇸🇪' }, { name: 'النرويج', code: 'no', flag: '🇳🇴' },
  { name: 'الدنمارك', code: 'dk', flag: '🇩🇰' }, { name: 'بولندا', code: 'pl', flag: '🇵🇱' },
  { name: 'اليونان', code: 'gr', flag: '🇬🇷' }, { name: 'روسيا', code: 'ru', flag: '🇷🇺' },
  { name: 'اوكرانيا', code: 'ua', flag: '🇺🇦' }, { name: 'تركيا', code: 'tr', flag: '🇹🇷' },
  { name: 'فنلندا', code: 'fi', flag: '🇫🇮' }, { name: 'ايرلندا', code: 'ie', flag: '🇮🇪' },
  { name: 'كرواتيا', code: 'hr', flag: '🇭🇷' }, { name: 'صربيا', code: 'rs', flag: '🇷🇸' },
  { name: 'اسكتلندا', code: 'gb-sct', flag: '🏴' }, { name: 'ويلز', code: 'gb-wls', flag: '🏴' },
  { name: 'المجر', code: 'hu', flag: '🇭🇺' }, { name: 'التشيك', code: 'cz', flag: '🇨🇿' },
  { name: 'رومانيا', code: 'ro', flag: '🇷🇴' }, { name: 'بلغاريا', code: 'bg', flag: '🇧🇬' },
  { name: 'ايسلندا', code: 'is', flag: '🇮🇸' }, { name: 'سلوفاكيا', code: 'sk', flag: '🇸🇰' },
  // ===== الأمريكتان =====
  { name: 'امريكا', code: 'us', flag: '🇺🇸' }, { name: 'البرازيل', code: 'br', flag: '🇧🇷' },
  { name: 'الارجنتين', code: 'ar', flag: '🇦🇷' }, { name: 'كندا', code: 'ca', flag: '🇨🇦' },
  { name: 'المكسيك', code: 'mx', flag: '🇲🇽' }, { name: 'كولومبيا', code: 'co', flag: '🇨🇴' },
  { name: 'تشيلي', code: 'cl', flag: '🇨🇱' }, { name: 'اوروغواي', code: 'uy', flag: '🇺🇾' },
  { name: 'بيرو', code: 'pe', flag: '🇵🇪' },
  // ===== آسيا =====
  { name: 'اليابان', code: 'jp', flag: '🇯🇵' }, { name: 'كوريا الجنوبية', code: 'kr', flag: '🇰🇷' },
  { name: 'الصين', code: 'cn', flag: '🇨🇳' }, { name: 'الهند', code: 'in', flag: '🇮🇳' },
  { name: 'ايران', code: 'ir', flag: '🇮🇷' }, { name: 'باكستان', code: 'pk', flag: '🇵🇰' },
  { name: 'افغانستان', code: 'af', flag: '🇦🇫' }, { name: 'اندونيسيا', code: 'id', flag: '🇮🇩' },
  { name: 'ماليزيا', code: 'my', flag: '🇲🇾' }, { name: 'تايلاند', code: 'th', flag: '🇹🇭' },
  { name: 'الفلبين', code: 'ph', flag: '🇵🇭' }, { name: 'فيتنام', code: 'vn', flag: '🇻🇳' },
  { name: 'بنغلاديش', code: 'bd', flag: '🇧🇩' }, { name: 'اذربيجان', code: 'az', flag: '🇦🇿' },
  // ===== أفريقيا =====
  { name: 'نيجيريا', code: 'ng', flag: '🇳🇬' }, { name: 'غانا', code: 'gh', flag: '🇬🇭' },
  { name: 'السنغال', code: 'sn', flag: '🇸🇳' }, { name: 'الكاميرون', code: 'cm', flag: '🇨🇲' },
  { name: 'جنوب افريقيا', code: 'za', flag: '🇿🇦' }, { name: 'ساحل العاج', code: 'ci', flag: '🇨🇮' },
  { name: 'كينيا', code: 'ke', flag: '🇰🇪' }, { name: 'اثيوبيا', code: 'et', flag: '🇪🇹' },
  // ===== أوقيانوسيا =====
  { name: 'استراليا', code: 'au', flag: '🇦🇺' }, { name: 'نيوزيلندا', code: 'nz', flag: '🇳🇿' },
];

function goSetupCountryWar() { show('setup-countrywar'); modInitAdvancedSection('countrywar'); }

// ==================== LAUNCH ====================
function launchCountryWar() {
    cwApiKey = getTikTokApiKey();
  cwUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['cw'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['cw'];
  cwKeyword = document.getElementById('cw-kw').value.trim();

  if (!homeHasActiveConnection() || !cwUser) return cwSetStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!cwKeyword) return cwSetStatus('err','⚠️ أدخل الكلمة المفتاحية');

  scoreCurrentStreamer = cwUser;
  ownerRegisterActiveStreamer('cw', cwUser, gamePlatform['cw'], 'الدول');
  contestNoteActivity();
  liveCommandsBoot('cw', cwLiveCommandHandlers);
  cwRevivalBoot(cwUser);

  cwSetStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-cw-launch').disabled = true;
  initCWDashboard();
  show('countrywar');
  homeRegisterGameListener('cw', cwHandleEvent);
  document.getElementById('btn-cw-launch').disabled = false;
  document.getElementById('cw-status').className = 'status-msg';
  cwOwnerSessionBoot(); // مرآة لوحة المالك فقط (إضافي، best-effort) — لا يغيّر أي سلوك باللعبة
}

function cwSetStatus(type, msg) {
  const el = document.getElementById('cw-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== DASHBOARD INIT ====================
function initCWDashboard() {
  document.getElementById('cw-live-user').textContent = strongestStreamerBadgePrefix(cwUser) + '@' + cwUser;
  document.getElementById('cw-kw-show').textContent = cwKeyword;
  document.getElementById('cw-p-count').textContent = '0';
  document.getElementById('cw-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('cw-chat-list').innerHTML = '';
  document.getElementById('cw-elim-log').innerHTML = '';
  document.getElementById('cw-countries-grid').innerHTML = '';
  document.getElementById('cw-spin-result').className = 'cw-spin-result';
  document.getElementById('cw-spin-result').textContent = '';
  document.getElementById('cw-turn-banner').className = 'cw-turn-banner';
  document.getElementById('cw-wheel-section').style.display = 'none';
  document.getElementById('cw-participants-box').style.display = 'flex';
  document.getElementById('pg-countrywar').classList.remove('rd-live');
  const __cwSpinBtnInit = document.getElementById('btn-cw-spin');
  if (__cwSpinBtnInit) { __cwSpinBtnInit.style.display = ''; __cwSpinBtnInit.disabled = false; }
  cwAutoSpinArmed = false;
  cwParticipants.clear();
  cwPendingFollowers.clear();
  cwKickedDuringRound.clear();
  cwAssignments.clear();
  cwActiveCountries = [];
  cwRoundToken++;
  cwSpinning = false;
  cwTurnUid = null;
  cwTurnCountryName = null;
  cwEliminatedHistory.clear();
  cwRevivalCounts.clear();
  cwGameStatus = 'waiting';
  cwConnectedOnce = false;
  cwSetGameStatus('waiting');
  cwSetDot('connecting');
}

// ==================== WEBSOCKET ====================
function connectCwKick() {
  if (cwReconnectTimer) { clearTimeout(cwReconnectTimer); cwReconnectTimer = null; }
  if (cwWs) { try { cwWs.close(1000); } catch(e){} cwWs = null; }
  cwSetDot('connecting');
  const kickUser = (document.getElementById('cw-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); cwSetDot('off'); return; }
  cwWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; cwHandleEvent(evt); },
    () => { cwSetDot('on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      cwSetDot('off');
      if (gamePlatform['cw'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      cwReconnectAttempts++;
      if (cwReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      cwReconnectTimer = setTimeout(connectCwKick, 4000);
    }
  );
}

function connectCwYouTube() {
  if (cwReconnectTimer) { clearTimeout(cwReconnectTimer); cwReconnectTimer = null; }
  if (cwWs) { try { cwWs.close(1000); } catch(e){} cwWs = null; }
  cwSetDot('connecting');
  const ytUser = (document.getElementById('cw-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); cwSetDot('off'); return; }
  cwWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; cwHandleEvent(evt); },
    () => { cwSetDot('on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      cwSetDot('off');
      if (gamePlatform['cw'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      cwReconnectAttempts++;
      if (cwReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      cwReconnectTimer = setTimeout(connectCwYouTube, 6000);
    }
  );
}

function connectCwTwitch() {
  if (cwReconnectTimer) { clearTimeout(cwReconnectTimer); cwReconnectTimer = null; }
  if (cwWs) { try { cwWs.close(1000); } catch(e){} cwWs = null; }
  cwSetDot('connecting');
  cwWs = twitchOpenIRC(cwUser,
    (displayName, uniqueId, message) => cwHandleEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { cwSetDot('on'); toast('✅ متصل بشات تويتش: ' + cwUser); },
    (e) => {
      cwSetDot('off');
      if (gamePlatform['cw'] !== 'twitch') return;
      cwReconnectAttempts++;
      if (cwReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      cwReconnectTimer = setTimeout(connectCwTwitch, 4000);
    }
  );
}

function connectCWTikTok() {
  if (gamePlatform['cw'] === 'twitch') { connectCwTwitch(); return; }
  if (gamePlatform['cw'] === 'kick') { connectCwKick(); return; }
  if (gamePlatform['cw'] === 'youtube') { connectCwYouTube(); return; }
  cwDisconnectWS();
  cwSetDot('connecting');
  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const cwWsStatus = tiktokGameBridgeStatusHandler(cwSetDot, cwUser, toast);
  let cwWsSock = null;
  cwWsSock = cwWs = tiktokOpenWS(cwUser, '',
    (d) => {
      if (d && d.type === 'bridge_status') { cwWsStatus(d); return; }
      cwHandleEvent(d);
    },
    () => { cwSetDot('on'); cwReconnectAttempts = 0; connectCWTikTok._notLiveTries = 0; if (!cwConnectedOnce) { toast('✅ متصل ببث @' + cwUser); cwConnectedOnce = true; } },
    (e) => {
      if (!cwWsSock || cwWs !== cwWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { cwSetDot('off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      cwSetDot('off');
      if (e.code === 4404) {
        connectCWTikTok._notLiveTries = (connectCWTikTok._notLiveTries || 0) + 1;
        if (connectCWTikTok._notLiveTries <= 3) { cwReconnectTimer = setTimeout(connectCWTikTok, 4000 * connectCWTikTok._notLiveTries); return; }
        connectCWTikTok._notLiveTries = 0;
        toast('⚠️ الحساب @' + cwUser + ' مو شغال بث الآن');
      }
      else if (e.code === 4400) toast('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (e.code === 1000 || e.code === 4005) toast('📴 البث انتهى');
      else if (cwGameStatus !== 'finished' && cwReconnectAttempts < 10) {
        cwReconnectAttempts++;
        toast('🔄 الاتصال انقطع، إعادة المحاولة...');
        cwReconnectTimer = setTimeout(connectCWTikTok, 5000);
      }
    });
  if (!cwWsSock) { toast('❌ فشل الاتصال'); cwSetDot('off'); return; }
}

function cwDisconnectWS() {
  if (cwReconnectTimer) { clearTimeout(cwReconnectTimer); cwReconnectTimer = null; }
  if (cwWs) { try { cwWs.close(1000); } catch(e){} cwWs = null; }
}

// ==================== EVENT HANDLER ====================
function cwHandleEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('cw', text, user, {
        // القياس الصحيح لـ"مشارك نشط فعلاً" بحرب الدول هو وجوده بـcwActiveCountries
        // (وليس cwParticipants، اللي يبقى فيه حتى المُقصين لعرض اسمهم بالسجل).
        participantsMap: { has: (uid) => cwActiveCountries.some(c => c.uid === uid), get: (uid) => cwParticipants.get(uid), keys: () => cwParticipants.keys(), size: cwParticipants.size },
        joinFn: cwJoinParticipant,
        eliminatedSet: cwEliminatedHistory,
        isParticipant: (uid) => cwActiveCountries.some(c => c.uid === uid),
        statusCheckFn: () => cwGameStatus !== 'finished' && cwGameStatus !== 'waiting',
        reviveFn: (u) => setTimeout(() => cwJoinParticipant(Object.assign({}, u, { isFollower: true })), 3000)
      })) return;
      cwAddChatMsg(user, text);

      if (cwGameStatus === 'waiting') {
        if (joinTextMatches(text, cwKeyword, 'cw', user)) cwJoinParticipant(user);
      } else if (cwGameStatus === 'active' && cwTurnUid) {
        // فقط الشخص الذي طلع اسمه بالروليت يقدر يقصي عبر الشات — مقارنة
        // غير حساسة لحالة الأحرف (lowercase) عشان لا تفشل لو uniqueId
        // المسجّل (مثلاً عبر "دخول الراوند" بلوحة المالك) مكتوب بأحرف مختلفة
        // عن اللي ترسله المنصة فعلياً بالشات الحقيقي.
        if (String(user.uniqueId).toLowerCase() === String(cwTurnUid).toLowerCase()) {
          // اختيار الدولة باسمها أو برقمها الظاهر بالزاوية (٥ و5 نفس الشي)
          const typedNum = /^\s*[0-9\u0660-\u0669\u06F0-\u06F9]+\s*$/.test(text) ? parseChatNumber(text) : NaN;
          const targetCountry = cwActiveCountries.find(c => normalize(c.name) === normalize(text) || (!isNaN(typedNum) && cwCountryNums.get(c.name) === typedNum));
          if (targetCountry) {
            cwEliminateCountry(targetCountry.name, 'chat');
          }
        }
      }
      cwMaybeHandleDoubleElimKeyword(user, text);
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (cwPendingFollowers.has(user.uniqueId)) {
        cwPendingFollowers.delete(user.uniqueId);
        cwJoinParticipant(user);
      }
    }
    if (type === 'WebcastGiftMessage' || type === 'gift') {
      const user = extractUser(msg);
      const giftName = msg.giftName || msg.gift?.name || msg.data?.giftName || 'هدية';
      const diamondCount = Number(msg.diamondCount || msg.gift?.diamond_count || msg.data?.diamondCount || 0) || 0;
      const repeatCount = Number(msg.repeatCount || msg.data?.repeatCount || 1) || 1;
      cwHandleGift(user, giftName, diamondCount * repeatCount);
    }
  });
}

// ==================== PARTICIPANTS ====================
function cwJoinParticipant(user) {
  if (cwKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  // ملاحظة مهمة: cwParticipants يبقى فيه حتى اللاعبين المُقصون (نحتاج
  // بياناتهم لعرض اسمهم بسجل الإقصاء) — القياس الصحيح لـ"هل هو فعلاً في
  // الراوند الآن" هو وجوده في cwActiveCountries، مو مجرد وجوده بـ cwParticipants.
  const alreadyActive = cwActiveCountries.some(c => c.uid === user.uniqueId);
  if (alreadyActive) return;
  const isRejoinAfterElimination = cwParticipants.has(user.uniqueId);

  if (!isRejoinAfterElimination && !followGateAllows('cw', user)) {
    cwPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  cwParticipants.set(user.uniqueId, user);
  if (typeof rdPrewarmAvatar === 'function') rdPrewarmAvatar(user);   // تجهيز الصورة قبل أن تمرّ في القرعة
  document.getElementById('cw-p-count').textContent = cwParticipants.size;
  announceDeveloperJoinIfApplicable(user);

  if (!isRejoinAfterElimination) {
    const container = document.getElementById('cw-p-usernames');
    const placeholder = container.querySelector('.p-empty-placeholder');
    if (placeholder) placeholder.remove();

    const tag = buildParticipantChip(user, cwParticipants.size, 'cwtag-' + user.uniqueId);
    container.appendChild(tag);
  }
  toast('👤 ' + user.nickname + ' انضم!');

  // انضمام وسط راوند شغّال (لأول مرة أو رجوع بعد إقصاء): نعطيه دولة سرية
  // من البنك ما زالت غير مستخدمة (لا نشطة ولا مُقصاة)، ونضيفها لقائمة
  // الدول الحية حتى يشارك فعلياً.
  if (cwGameStatus === 'active') {
    const usedNames = new Set([...cwActiveCountries.map(c => c.name), ...cwEliminatedNames]);
    const available = cwCountryBank.filter(c => !usedNames.has(c.name));
    if (available.length > 0) {
      const country = available[Math.floor(Math.random() * available.length)];
      cwAssignments.set(user.uniqueId, country.name);
      cwActiveCountries.push({ name: country.name, flag: country.flag, code: country.code, uid: user.uniqueId });
      renderCWCountriesGrid();
      toastFast('🌍 ' + user.nickname + ' انضم بدولة سرية جديدة وسط الراوند!');
    } else {
      toast('⚠️ ما فيه دول متاحة في البنك — ' + user.nickname + ' انضم بدون دولة هالجولة');
    }
  }

  liveRoundsMirror('cw', cwParticipants);
  cwOwnerSessionMirror(); // مرآة لوحة المالك فقط (إضافي، best-effort)
}

function cwRemoveParticipant(uniqueId, source) {
  if (!cwParticipants.has(uniqueId)) return;

  if (cwGameStatus === 'active') {
    // الدولة مربوطة باللاعب سرّياً — نقصيها بنفس منطق الإقصاء الطبيعي، وهذا
    // يشغّل فحص الفوز تلقائياً لو تبقّت دولة وحدة (نفس تصرف الإقصاء العادي).
    // force=true: طرد يدوي لازم يتجاوز أي حصانة/إعادة محاولة/إنعاش، وإلا
    // يضل زر "لف الروليت" معطّل للأبد لو المطرود كان صاحب الدور الحالي.
    const countryName = cwAssignments.get(uniqueId);
    if (countryName) cwEliminateCountry(countryName, source || 'مغادرة', true);
  }

  cwParticipants.delete(uniqueId);
  document.getElementById('cw-p-count').textContent = cwParticipants.size;
  const tag = document.getElementById('cwtag-' + uniqueId);
  if (tag) tag.remove();
  liveRoundsMirror('cw', cwParticipants);
  cwOwnerSessionMirror(); // مرآة لوحة المالك فقط (إضافي، best-effort)
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function cwKickParticipant(uniqueId) {
  const __u = cwParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (cwGameStatus === 'active') cwKickedDuringRound.add(uniqueId);
  cwRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function cwOpenKickModal() {
  kickModalOpen('cw', cwParticipants, cwKickParticipant);
}

// زر "طرد" بلافتة "الدور على": يطرد صاحب الدور الحالي من الراوند (تُقصى دولته بالقوة، بلا حصانة/إعادة
// محاولة/إنعاش، ولا يرجع للراوند نفسه)، ثم تبدأ قرعة جديدة تلقائياً لاختيار لاعب آخر.
function cwKickTurnPlayer() {
  if (cwGameStatus !== 'active' || !cwTurnUid || cwSpinning) return;
  if (isGamePausedForRevival('cw')) { toast('⏸️ الجولة متوقفة مؤقتاً بسبب إنعاش لاعب...'); return; }
  const uid = cwTurnUid;
  if (!cwParticipants.has(uid)) return;
  const u = cwParticipants.get(uid), nm = u ? (u.nickname || u.uniqueId) : uid;
  // ما نترك أي حالة لـ"القصي الثنائي" تُبقي الدور عند المطرود
  cwDoubleElimActivated = false; cwDoubleElimArmed = false; cwDoubleElimEliminationsThisTurn = 0;
  const btn = document.getElementById('cw-turn-kick'); if (btn) btn.disabled = true;   // علامة ✕ فوق الأفتار
  cwKickedDuringRound.add(uid);              // ممنوع من الرجوع لنفس الراوند
  cwRemoveParticipant(uid, 'طرد');           // يقصي دولته (force) ويكمل: فحص الفائز أو قرعة جديدة تلقائياً بعد لحظة
  if (btn) btn.disabled = false;
  if (cwTurnUid === uid) { // احتياط: لو ما انقصت دولة (لا دولة مسجّلة) لا نترك الدور معلّقاً على المطرود
    cwTurnUid = null; cwTurnTimerUid = null;
    const bn = document.getElementById('cw-turn-banner'); if (bn) bn.className = 'cw-turn-banner';
    drawCWWheel(0);
    const __tokK = cwRoundToken;
    setTimeout(function cwAutoSpinRetry() {
      if (__tokK !== cwRoundToken) return;
      if (cwGameStatus !== 'active' || cwActiveCountries.length <= 1 || cwSpinning || cwTurnUid) return;
      if (isGamePausedForRevival('cw')) { setTimeout(cwAutoSpinRetry, 600); return; }
      spinCountryWarWheel();
    }, 1600);
  }
  toast('🚫 تم طرد ' + nm + ' — قرعة جديدة لاختيار لاعب آخر');
}

function cwForceWin(user) {
  if (cwGameStatus === 'finished') return;
  cwGameStatus = 'finished';
  cwSetGameStatus('finished');
  const countryName = cwAssignments.get(user.uniqueId) || '';
  const entry = cwActiveCountries.find(c => c.uid === user.uniqueId);
  const flag = entry ? entry.flag : '';
  showCWWinner(user, countryName, flag);
}

const cwLiveCommandHandlers = {
  join(payload) {
    cwJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    cwRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = cwParticipants.get(payload.uniqueId);
    if (!user) return;
    cwForceWin(user);
  },
  forceWinSelf(payload) {
    let user = cwParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      cwJoinParticipant(user);
      user = cwParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    cwForceWin(user);
  }
};

// ==================== ROUND START — ASSIGN COUNTRIES ====================
function startCountryWarRound() {
  if (cwGameStatus === 'active') return;
  if (cwParticipants.size < 2) { toast('⚠️ يجب أن يكون هناك مشاركان على الأقل'); return; }
  if (cwParticipants.size > cwCountryBank.length) {
    toast('⚠️ عدد المشاركين أكبر من عدد الدول المتاحة (' + cwCountryBank.length + ')');
    return;
  }

  CW_SPIN_MIN_MS = modGetSetting('countrywar', 'spinMinMs', 4000);
  CW_SPIN_RANDOM_MS = modGetSetting('countrywar', 'spinRandomMs', 1500);
  cwAllianceEnabled = modGetSetting('countrywar', 'allianceEnabled', false);
  cwTurnSeconds = (function () { var v = Number(modGetSetting('countrywar', 'turnSeconds', 15)); return isFinite(v) && v >= 0 ? Math.min(3600, Math.floor(v)) : 15; })();
  if (modGetSetting('countrywar', 'turnTimerEnabled', true) === false) cwTurnSeconds = 0;   // «اللعب مع المؤقت» مطفأ
  cwTimeoutKick = modGetSetting('countrywar', 'timeoutKickEnabled', true) !== false;
  cwTurnTimerUid = null; cwGridRoundSeq++; cwRoundToken++; cwSpinning = false; cwTurnUid = null;
  cwGoldenCountryEnabled = modGetSetting('countrywar', 'goldenCountryEnabled', false);
  cwDoubleElimEnabled = modGetSetting('countrywar', 'endgameMultiplierEnabled', false);
  cwDoubleElimChance = Number(modGetSetting('countrywar', 'endgameMultiplierChance', 50));
  cwDoubleElimFrom = Number(modGetSetting('countrywar', 'endgameMultiplierFrom', 3));
  cwRevivalEnabled = modGetSetting('countrywar', 'revivalEnabled', true);
  cwRevivalMaxUses = modGetSetting('countrywar', 'revivalMaxUses', 2);
  cwAlliancePair = null;
  cwGoldenCountryName = null;
  cwGoldenCountrySaved = false;
  cwDoubleElimArmed = false;
  cwDoubleElimActivated = false;
  cwDoubleElimEliminationsThisTurn = 0;

  // لازم نمسح حالة الراوند السابق قبل ما نبدأ التاني — بدون هذا، الدول
  // المقصاة والتعيينات السرية القديمة والأشخاص المطرودين يفضلون عالقين
  // بالراوند الجديد (السبب الأصلي للمشكلة المبلّغة).
  cwKickedDuringRound.clear();
  cwAssignments.clear();
  cwEliminatedNames = new Set();

  cwGameStatus = 'active';
  cwSetGameStatus('active');
  contestNoteRoundStarted('cw');

  // اختيار عدد دول = عدد المشاركين بالضبط، عشوائياً وبدون تكرار
  const shuffledBank = [...cwCountryBank].sort(() => Math.random() - 0.5);
  const chosenCountries = shuffledBank.slice(0, cwParticipants.size);

  // توزيع عشوائي للدول على المشاركين (بدون ما حد يعرف دولة غيره)
  const players = [...cwParticipants.values()];
  const shuffledPlayers = [...players].sort(() => Math.random() - 0.5);

  cwActiveCountries = [];
  shuffledPlayers.forEach((user, i) => {
    const country = chosenCountries[i];
    cwAssignments.set(user.uniqueId, country.name);
    cwActiveCountries.push({ name: country.name, flag: country.flag, code: country.code, uid: user.uniqueId });
  });
  // أرقام الدول بترتيب ظهورها في الشبكة (1، 2، 3…) — تبقى ثابتة طول الراوند
  cwCountryNums = new Map();
  { const act = new Set(cwActiveCountries.map(c => c.name)); cwCountryBank.filter(c => act.has(c.name)).forEach(c => cwNumOf(c.name)); }

  // مود إضافي: فرصة 30% لتحالف مؤقت بين دولتين عشوائيتين (تحتاج 2+ دولة)
  if (cwAllianceEnabled && cwActiveCountries.length >= 2 && Math.random() < CW_ALLIANCE_CHANCE) {
    const shuffled = shuffleArr(cwActiveCountries.map(c => c.name));
    cwAlliancePair = [shuffled[0], shuffled[1]];
    toast('🤝 تحالف سرّي تكوّن بين دولتين! (يظهر لهم فقط عند محاولة إقصاء بعض)');
  }

  // مود إضافي: دولة ذهبية عشوائية تنجو من أول محاولة إقصاء لها
  if (cwGoldenCountryEnabled && cwActiveCountries.length > 0) {
    const pick = cwActiveCountries[Math.floor(Math.random() * cwActiveCountries.length)];
    cwGoldenCountryName = pick.name;
  }

  document.getElementById('cw-participants-box').style.display = 'none';
  document.getElementById('cw-wheel-section').style.display = 'flex';
  document.getElementById('pg-countrywar').classList.add('rd-live');
  document.getElementById('cw-btn-round').disabled = true;
  document.getElementById('cw-btn-round').textContent = '⏸ الراوند شغال...';
  // زر "ابدأ الاختيار" يرجع يظهر مع كل راوند جديد (لو كان مختفياً من راوند سابق)
  const __cwSpinBtnNewRound = document.getElementById('btn-cw-spin');
  if (__cwSpinBtnNewRound) { __cwSpinBtnNewRound.style.display = ''; __cwSpinBtnNewRound.disabled = false; }
  cwAutoSpinArmed = false;

  if (typeof rdPrewarmAll === 'function') rdPrewarmAll(cwParticipants);
  renderCWCountriesGrid();
  drawCWWheel(0);
  const __cwHint = document.getElementById('cw-spin-result');
  __cwHint.textContent = 'اضغط لتدوير منشور القرعة';
  __cwHint.className = 'cw-spin-result show';
  toast('🌍 تم توزيع الدول سراً على الجميع! اضغط ابدأ الاختيار لتحديد من يقصي');
  cwOwnerSessionMirror(); // مرآة لوحة المالك فقط (إضافي، best-effort) — يلتقط التوزيع الجديد لحظة بدايته
}

// يبني وسم صورة علم حقيقية من flagcdn (يظهر على كل الأجهزة بما فيها ويندوز).
// لو تعذّر تحميل الصورة يرجع للإيموجي الاحتياطي تلقائياً عبر cwFlagFallback.
function cwFlagImg(c) {
  if (!c || !c.code) return `<span class="cw-country-flag">${(c && c.flag) || '🏳️'}</span>`;
  const fb = (c.flag || '🏳️').replace(/"/g, '&quot;');
  // SVG لا PNG بعرض ثابت: صورة w160 كانت تتمدّد على شاشات الكمبيوتر وبكثافة
  // البكسل المضاعفة (2x/3x) فتطلع مموّهة، وأوضح ما يتأثر علم السعودية لأن فيه
  // نص الشهادة والسيف بتفاصيل دقيقة. الـSVG رسم متجهي يبقى حاداً بأي حجم وأي
  // شاشة، وحجم ملفه أصغر من PNG عالي الدقة.
  return `<img class="cw-flag-img" src="https://flagcdn.com/${c.code}.svg" alt="" loading="lazy" data-fb="${fb}" onerror="cwFlagFallback(this)" />`;
}

// احتياطي عند فشل تحميل صورة العلم — نستبدلها بالإيموجي المخزّن في data-fb.
function cwFlagFallback(img) {
  const span = document.createElement('span');
  span.className = 'cw-country-flag';
  span.textContent = img.getAttribute('data-fb') || '🏳️';
  img.replaceWith(span);
}

// ==================== COUNTRIES GRID RENDER ====================
function renderCWCountriesGrid() {
  const grid = document.getElementById('cw-countries-grid');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sameRound = grid.dataset.cwRound === String(cwGridRoundSeq); grid.dataset.cwRound = String(cwGridRoundSeq);
  grid.querySelectorAll('.cw-ghost').forEach(g => g.remove());

  // ---- 1) قراءة واحدة: مواضع البطاقات الحالية (لتحريك الباقي والمُقصاة) ----
  const old = new Map();   // id → { el, r, html, cls }
  if (sameRound) {
    const els = grid.querySelectorAll('.rd-ccard');
    const rects = []; els.forEach(el => rects.push(el.getBoundingClientRect()));
    els.forEach((el, k) => old.set(el.id, { el: el, r: rects[k], html: el.innerHTML, cls: el.className }));
  } else {
    grid.textContent = '';   // راوند جديد: شبكة جديدة بلا تحريك
  }

  // ---- 2) تعديل واحد: نُبقي البطاقات الموجودة (هوية ثابتة بالـid) ونُنشئ الناقص ونحذف المُقصى ----
  const activeNames = new Set(cwActiveCountries.map(c => c.name));
  const want = cwCountryBank.filter(c => activeNames.has(c.name));
  const nowIds = new Set(); const ordered = [];
  want.forEach((c, idx) => {
    const id = 'cwcountry-' + normalize(c.name).replace(/\s/g, '_'); nowIds.add(id);
    let card = old.has(id) ? old.get(id).el : null;
    const grad = rdGrad(idx);
    if (card) {
      const chip = card.querySelector('.rd-chip');   // التدرّج يتبع ترتيب البطاقة، فيتغيّر عند إقصاء ما قبلها (كما كان بإعادة البناء)
      if (chip && chip.style.background !== grad && chip._g !== grad) { chip.style.background = grad; chip._g = grad; }
    } else {
      card = document.createElement('div');
      card.className = 'rd-ccard';
      card.id = id;
      card.innerHTML = `<div class="rd-cnum" aria-hidden="true">${cwNumOf(c.name)}</div><div class="rd-ccard-aim"></div><div class="rd-chip" style="background:${grad}">${cwFlagImg(c)}</div><div class="rd-cname">${esc(c.name)}</div>`;
      card.firstChild.nextSibling.nextSibling._g = grad;
      card.onclick = () => cwStreamerEliminate(c.name);
    }
    ordered.push(card);
  });
  old.forEach((o, id) => { if (!nowIds.has(id)) o.el.remove(); });
  // ترتيب العناصر كما في البنك (حركة واحدة فقط لمن اختلف موضعه)
  for (let k = 0; k < ordered.length; k++) if (grid.children[k] !== ordered[k]) grid.insertBefore(ordered[k], grid.children[k] || null);

  // ---- 3) قراءة واحدة ثم كتابة واحدة (FLIP بلا تداخل قراءة/كتابة) ----
  if (old.size && !reduce) {
    const ng = grid.getBoundingClientRect();
    const moves = [];
    ordered.forEach(el => { const p = old.get(el.id); if (!p) return; const r = el.getBoundingClientRect(); const dx = p.r.left - r.left, dy = p.r.top - r.top; if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return; moves.push([el, dx, dy]); });
    moves.forEach(([el, dx, dy]) => { el.style.transition = 'none'; el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; });
    if (moves.length) requestAnimationFrame(() => requestAnimationFrame(() => { moves.forEach(([el]) => { el.style.transition = 'transform .45s cubic-bezier(.16,1,.3,1)'; el.style.transform = ''; }); }));
    // المُقصاة: نسخة شبحية بمكانها القديم تتلاشى ثم تُزال
    old.forEach((p, id) => { if (nowIds.has(id)) return; const g = document.createElement('div'); g.className = p.cls.replace('eliminated', '') + ' cw-ghost'; g.innerHTML = p.html; g.style.left = (p.r.left - ng.left + grid.scrollLeft) + 'px'; g.style.top = (p.r.top - ng.top + grid.scrollTop) + 'px'; g.style.width = p.r.width + 'px'; g.style.height = p.r.height + 'px'; grid.appendChild(g); setTimeout(() => g.remove(), 520); });
  }
  cwUpdateStageHead();
  // مرآة لوحة المالك فقط (إضافي، best-effort، مخنوقة). هذي دالة رسم بحتة
  // تُستدعى بعد كل تغيّر فعلي على cwActiveCountries (بداية راوند، انضمام وسط
  // راوند، إقصاء، إنعاش) — فهي أضمن نقطة وحدة تخلّي قائمة الدول عند المالك
  // مطابقة للواقع بدل ما تتأخر لحد النبضة التالية. ما تغيّر أي سلوك باللعبة.
  cwOwnerSessionMirror();
}

// ==================== SPIN — PICK WHOSE TURN ====================
function spinCountryWarWheel() {
  if (isGamePausedForRevival('cw')) { toast('⏸️ الجولة متوقفة مؤقتاً بسبب إنعاش لاعب...'); return; } // الجولة مجمّدة أثناء أنيميشن الإنعاش
  if (cwSpinning) return;
  if (cwActiveCountries.length <= 1) return;

  cwSpinning = true;
  try { sfx.click(soundManager.gain('cw_spin_start')); } catch (e) {}
  let __cwLastTickSeg = -1;
  // بعد أول ضغطة على "ابدأ الاختيار" بهذا الراوند، يختفي الزر نهائياً ويكمل
  // اللف تلقائياً بعد كل إقصاء بدون أي تدخل من الستريمر (حتى تبقى دولة واحدة)
  if (!cwAutoSpinArmed) {
    cwAutoSpinArmed = true;
    const __cwSpinBtnHide = document.getElementById('btn-cw-spin');
    if (__cwSpinBtnHide) __cwSpinBtnHide.style.display = 'none';
  }
  document.getElementById('btn-cw-spin').disabled = true;
  document.getElementById('cw-spin-result').className = 'cw-spin-result';
  document.getElementById('cw-turn-banner').className = 'cw-turn-banner';

  if (typeof rdPrewarmAll === 'function') rdPrewarmAll(cwParticipants);   // يضمن جاهزية الصور (المنضمّون وسط الراوند)
  const winnerIdx = Math.floor(Math.random() * cwActiveCountries.length);
  const winnerEntry = cwActiveCountries[winnerIdx];
  const winnerUser = cwParticipants.get(winnerEntry.uid);
  const winnerNickname = winnerUser ? winnerUser.nickname : winnerEntry.uid;

  const n = cwActiveCountries.length;
  const sliceAngle = (2 * Math.PI) / n;
  const targetAngle = -(winnerIdx * sliceAngle + sliceAngle / 2);
  const extraSpins = (5 + Math.floor(Math.random() * 4)) * 2 * Math.PI;
  const finalAngle = targetAngle - extraSpins;

  const duration = CW_SPIN_MIN_MS + Math.random() * CW_SPIN_RANDOM_MS;
  const startTime = performance.now();
  const __tok = cwRoundToken;

  function animate(now) {
    if (__tok !== cwRoundToken) return;   // انتهى/أُعيد ضبط الراوند أثناء اللف
    const elapsed = now - startTime;
    const t = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    const currentAngle = finalAngle * eased;
    drawCWWheel(currentAngle);

    // طقطقة روليت متباعدة كل ما بطّأ الدوران (زاوية بالراديان)
    const __seg = Math.floor(currentAngle / 0.5);
    if (__seg !== __cwLastTickSeg) { __cwLastTickSeg = __seg; try { sfx.tick(soundManager.gain('cw_tick')); } catch (e) {} }

    if (t < 1) {
      requestAnimationFrame(animate);
    } else {
      cwSpinning = false;
      cwTurnUid = winnerEntry.uid;
      cwDoubleElimEliminationsThisTurn = 0;
      cwDoubleElimActivated = false;
      // مود إضافي: في آخر 3 دول، فرصة عشوائية 50% يُمنح صاحب الدور "قصي ثنائي"
      cwDoubleElimArmed = cwDoubleElimEnabled && cwActiveCountries.length <= cwDoubleElimFrom && Math.random() * 100 < cwDoubleElimChance;

      const result = document.getElementById('cw-spin-result');
      result.textContent = `🎯 الدور على ${winnerNickname}!`;
      result.className = 'cw-spin-result show';

      const banner = document.getElementById('cw-turn-banner');
      document.getElementById('cw-turn-name').textContent = winnerNickname;
      banner.className = 'cw-turn-banner show';
      cwSyncTurnKick();

      const doubleMsg = cwDoubleElimArmed ? ' — اكتب "قصي الثنائي" بالشات لتقصي دولتين هالدور!' : '';
      toast('🎯 ' + winnerNickname + ' — اختر دولة تقصيها (بالشات أو بضغطة الستريمر)' + doubleMsg);
    }
  }
  requestAnimationFrame(animate);
}

// ==================== منشور القرعة — رسم شاشة الراوند الجديدة ====================
// نفس مدخل الدالة القديمة (زاوية بالراديان) لكن بدل رسم كانفس نحرّك "منشور
// القرعة" في التصميم الجديد: الصف المتمركز على الخط الذهبي هو صاحب الدور.
function drawCWWheel(rotationAngle) {
  const track = document.getElementById('cw-lens-track');
  if (!track) return;
  const n = cwActiveCountries.length;
  if (n === 0) { if (track.firstChild) track.textContent = ''; track._rows = null; track.dataset.count = '0'; return; }

  const sliceAngle = (2 * Math.PI) / n;
  let pos = rotationAngle === 0 ? 0 : (-rotationAngle / sliceAngle) - 0.5;
  // وضع السكون أثناء دور فعّال: يُظهر المنشور صاحب الدور نفسه على الخط الذهبي (حتى تبقى علامة ✕ فوق أفتاره دائماً)
  if (rotationAngle === 0 && cwTurnUid && !cwSpinning) { const __ti = cwActiveCountries.findIndex(c => c.uid === cwTurnUid); if (__ti >= 0) pos = __ti; }
  pos = Math.round(pos * 1e6) / 1e6; // يمنع خطأ الفاصلة العائمة (30.99999→30 بدل 31) الذي يزيح الصف الظاهر عند الخط الذهبي
  const base = Math.floor(pos);
  const frac = pos - base;
  const line = String(1 + Math.round(frac)); // فهرس الصف الواقع فعلياً على الخط الذهبي
  if (track.dataset.line !== line) track.dataset.line = line;

  if (track.dataset.base !== String(base) || track.dataset.count !== String(n) || !track._rows) {
    track.dataset.base = String(base);
    track.dataset.count = String(n);
    cwSyncLensRows(track, base, n);
  }
  const ty = 'translateY(' + (-(frac + 1) * 30).toFixed(3) + 'cqw)';
  if (track._ty !== ty) { track._ty = ty; track.style.transform = ty; }
  cwUpdateStageHead();
  cwSyncTurnKick();
}

// ===== صفوف منشور القرعة: 4 عناصر ثابتة تُعاد استخدامها (بدل innerHTML لكل انتقال) =====
// كل صف يُربط بلاعب (uid + اسم + أفتار). عند تقدّم الدوران بصف واحد يُعاد ربط صف واحد فقط ويُنقل في الـDOM،
// فلا يُعاد إنشاء الصور/الأسماء كلها. الصور مجهَّزة مسبقاً (rdPrewarmAvatar) فتظهر مكتملة عند وصولها للخط الذهبي.
function cwMakeLensRow() {
  const row = document.createElement('div'); row.className = 'rd-lens-row';
  row.innerHTML = '<div class="rd-chipwrap"><div class="rd-lens-chip"></div></div><div class="rd-lens-name"></div>';
  row._chip = row.firstChild.firstChild; row._name = row.lastChild; row._key = null; row._idx = null;
  return row;
}
function cwBindLensRow(row, idx) {
  const entry = cwActiveCountries[idx];
  const user = cwParticipants.get(entry.uid);
  const nm = user ? (user.nickname || user.uniqueId) : entry.uid;
  const key = entry.uid + '\u0001' + nm + '\u0001' + (user && user.avatar || '') + '\u0001' + idx;
  row._idx = idx;
  if (row._key === key) return;
  row._key = key;
  row.dataset.uid = entry.uid;
  row._chip.style.background = rdGrad(idx);
  row._chip.innerHTML = rdChipInner(user || nm);
  row._name.textContent = nm;
}
function cwSyncLensRows(track, base, n) {
  let rows = track._rows;
  if (!rows || rows.length !== 4 || track.children.length !== 4) {
    track.textContent = '';
    rows = track._rows = [cwMakeLensRow(), cwMakeLensRow(), cwMakeLensRow(), cwMakeLensRow()];
    rows.forEach(r => track.appendChild(r));
  }
  const need = [-1, 0, 1, 2].map(k => (((base + k) % n) + n) % n);
  let order;
  if (n >= 4) {
    // نعيد استخدام الصف الذي يحمل نفس الفهرس إن وُجد، ونُعيد ربط الصفوف الباقية فقط
    const free = rows.slice(), pick = new Array(4);
    need.forEach((idx, k) => { const f = free.findIndex(r => r._idx === idx); if (f >= 0) { pick[k] = free[f]; free.splice(f, 1); } });
    need.forEach((idx, k) => { if (!pick[k]) { pick[k] = free.shift(); cwBindLensRow(pick[k], idx); } else cwBindLensRow(pick[k], idx); });
    order = pick;
    for (let k = 0; k < 4; k++) if (track.children[k] !== order[k]) track.insertBefore(order[k], track.children[k] || null);
    track._rows = order;
  } else {
    need.forEach((idx, k) => cwBindLensRow(rows[k], idx));
  }
}

// علامة X بجانب أفتار صاحب الدور على اليمين (الصف الواقع على الخط الذهبي) — تظهر فقط حين يكون الدور معيَّناً
// واللف متوقفاً، وتختفي تلقائياً مع أي إقصاء/طرد/انتهاء وقت أو نهاية الراوند.
function cwSyncTurnKick() {
  const track = document.getElementById('cw-lens-track'); if (!track) return;
  const cur = (track._kickEl && track.contains(track._kickEl)) ? track._kickEl : null;
  const want = (cwGameStatus === 'active' && cwTurnUid && !cwSpinning) ? cwTurnUid : null;
  const row = track.children[+track.dataset.line || 1];
  if (!want || !row || row.dataset.uid !== want) { if (cur) cur.remove(); return; }
  if (cur && row.contains(cur)) return;
  if (cur) cur.remove();
  const wrap = row.querySelector('.rd-chipwrap'); if (!wrap) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'rd-lens-x'; b.id = 'cw-turn-kick'; b.title = 'طرد'; b.setAttribute('aria-label', 'طرد صاحب الدور من الراوند');
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  b.onclick = cwKickTurnPlayer;
  track._kickEl = b;
  wrap.appendChild(b);
}

// يحدّث عدّاد المتبقّين ورقم الجولة أعلى مسرح الراوند
function cwUpdateStageHead() {
  const r = document.getElementById('cw-remain-num');
  const rv = rdAr(cwActiveCountries.length);
  if (r && r.textContent !== rv) r.textContent = rv;
  const n = document.getElementById('cw-round-num');
  const nv = rdAr(cwEliminatedNames.size + 1);
  if (n && n.textContent !== nv) n.textContent = nv;
}

// ==================== مؤقت دور اللاعب (الإعدادات المتقدمة: turnSeconds) ====================
// يبدأ العدّ لحظة يُعيَّن صاحب الدور (cwTurnUid) ويتوقف عند أي إقصاء/إنهاء. لو انتهى الوقت دون اختيار
// يروح دوره ويلف الدور تلقائياً على غيره. يتجمّد أثناء أنيميشن الإنعاش.
function cwTurnTimerTick() {
  const el = document.getElementById('cw-timer'); if (!el) return;
  if (cwGameStatus !== 'active' && !cwTurnUid && cwTurnTimerUid === null && !el.classList.contains('show')) return;   // لا راوند ولا دور ولا مؤقت ظاهر: لا شيء يُحدَّث
  try { cwSyncTurnKick(); } catch (e) {} // احتياط: علامة ✕ دائماً فوق أفتار صاحب الدور الفعّال
  const now = Date.now(); const dt = now - (cwTurnTimerLast || now); cwTurnTimerLast = now;
  const on = cwGameStatus === 'active' && cwTurnUid && cwTurnSeconds > 0 && !cwSpinning;
  if (!on) { if (cwTurnTimerUid !== null) cwTurnTimerUid = null; el.classList.remove('show', 'low'); const n0 = document.getElementById('cw-timer-num'); if (n0 && cwTurnSeconds > 0) n0.textContent = String(cwTurnSeconds); const r0 = document.getElementById('cw-timer-ring'); if (r0) r0.style.strokeDashoffset = '0'; return; }
  if (cwTurnTimerUid !== cwTurnUid) { cwTurnTimerUid = cwTurnUid; cwTurnDeadline = now + cwTurnSeconds * 1000; el.classList.remove('low'); }
  if (isGamePausedForRevival('cw')) { cwTurnDeadline += dt; }
  const left = Math.max(0, cwTurnDeadline - now); const frac = left / (cwTurnSeconds * 1000);
  el.classList.add('show'); el.classList.toggle('low', left <= 5000 && cwTurnSeconds > 5);
  const num = document.getElementById('cw-timer-num'); const secs = Math.ceil(left / 1000); if (num && num.textContent !== String(secs)) { num.textContent = String(secs); if (left <= 5000 && left > 0 && cwTurnSeconds > 5) { try { sfx.tick(soundManager.gain('cw_tick')); } catch (e) {} } }
  const ring = document.getElementById('cw-timer-ring'); if (ring) ring.style.strokeDashoffset = String(276.46 * (1 - frac));
  if (left <= 0) cwTurnTimeout();
}
function cwTurnTimeout() {
  if (!cwTurnUid || cwGameStatus !== 'active') return;
  const u = cwParticipants.get(cwTurnUid); const nm = u ? (u.nickname || u.uniqueId) : cwTurnUid;
  const timedOutUid = cwTurnUid;
  cwTurnUid = null; cwTurnTimerUid = null; cwDoubleElimActivated = false; cwDoubleElimArmed = false; cwDoubleElimEliminationsThisTurn = 0;
  const result = document.getElementById('cw-spin-result'); if (result) { result.textContent = '⏰ انتهى وقت ' + nm + ' — راح دوره!'; result.className = 'cw-spin-result show'; }
  const banner = document.getElementById('cw-turn-banner'); if (banner) banner.className = 'cw-turn-banner';
  toast('⏰ انتهى وقت ' + nm + ' دون اختيار — ' + (cwTimeoutKick ? 'تم طرده من الراوند' : 'يلف الدور على غيره'));
  try { sfx.click(soundManager.gain('cw_spin_start')); } catch (e) {}
  if (cwTimeoutKick && timedOutUid && cwParticipants.has(timedOutUid)) {
    cwKickedDuringRound.add(timedOutUid);   // لا يرجع للراوند نفسه
    cwRemoveParticipant(timedOutUid, 'مهلة'); // تُقصى دولته بنفس منطق الطرد
    if (result) { result.textContent = '⏰ انتهى وقت ' + nm + ' — تم طرده من الراوند!'; result.className = 'cw-spin-result show'; }
  }
  drawCWWheel(0);
  const __tokT = cwRoundToken;
  setTimeout(function cwAutoSpinRetry() {
    if (__tokT !== cwRoundToken) return;
    if (cwGameStatus !== 'active' || cwActiveCountries.length <= 1 || cwSpinning || cwTurnUid) return;
    if (isGamePausedForRevival('cw')) { setTimeout(cwAutoSpinRetry, 600); return; }
    spinCountryWarWheel();
  }, 1600);
}
setInterval(cwTurnTimerTick, 150);

function cwStreamerEliminate(countryName) {
  if (cwGameStatus !== 'active' || !cwTurnUid) { toast('⚠️ انتظر دور اللف أولاً'); return; }
  const targetCountry = cwActiveCountries.find(c => c.name === countryName);
  if (!targetCountry) return;
  cwEliminateCountry(countryName, 'streamer');
}

// مود إضافي: الكلمة اللي تفعّل القصي الثنائي — تسمح لصاحب الدور بإقصاء دولتين
// بنفس دوره بدل وحدة، فقط إذا كانت الفرصة العشوائية فعّلت cwDoubleElimArmed
// عند وصول الروليت له (آخر 3 دول فقط). لازم يكتبها قبل أول إقصاء بهالدور.
function cwMaybeHandleDoubleElimKeyword(user, text) {
  if (cwGameStatus !== 'active' || !cwTurnUid) return;
  if (user.uniqueId !== cwTurnUid) return;
  if (!cwDoubleElimArmed || cwDoubleElimActivated || cwDoubleElimEliminationsThisTurn > 0) return;
  if (normalize(text) !== normalize('قصي الثنائي')) return;
  cwDoubleElimActivated = true;
  toast('⚔️ ' + (user.nickname || user.uniqueId) + ' فعّل القصي الثنائي — راح يقدر يقصي دولتين هالدور!');
}

function cwEliminateCountry(countryName, source, force) {
  if (!force && isGamePausedForRevival('cw')) return; // الجولة مجمّدة أثناء أنيميشن الإنعاش
  const idx = cwActiveCountries.findIndex(c => c.name === countryName);
  if (idx === -1) return;

  // مود التحالف: لا يقدر أحد الحليفين يقصي الثاني طول ما التحالف قائم
  if (!force && cwAlliancePair && cwAlliancePair.includes(countryName)) {
    const turnCountry = cwAssignments.get(cwTurnUid);
    if (turnCountry && cwAlliancePair.includes(turnCountry) && turnCountry !== countryName) {
      toast('🤝 ما تقدر تقصي حليفك! (تحالف سرّي بين ' + cwAlliancePair[0] + ' و' + cwAlliancePair[1] + ')');
      return;
    }
  }

  const eliminatedEntry = cwActiveCountries[idx];
  const eliminatedUser = cwParticipants.get(eliminatedEntry.uid);
  const byUser = cwParticipants.get(cwTurnUid);
  const byName = byUser ? byUser.nickname : cwTurnUid;
  const isSelfElim = eliminatedEntry.uid === cwTurnUid;
  const isKick = source === 'طرد' || source === 'مهلة'; // طرد صاحب الدور (علامة X أو انتهاء مهلة الدور) — نصوص واضحة بدل «أقصاها null»

  // force=true (طرد يدوي من لوحة الستريمر): تجاوز كل حصانات الإقصاء أدناه —
  // اللاعب طُرد فعلياً، مو مجرد "وقع عليه الدور"، فما ينفع يترد بحصانة/إعادة
  // محاولة/إنعاش وإلا يضل زر اللف معطّل للأبد (كانت هذي المشكلة بالضبط).
  if (!force) {
    // مود الدولة الذهبية: تنجو من أول محاولة إقصاء لها فقط
    if (cwGoldenCountryEnabled && countryName === cwGoldenCountryName && !cwGoldenCountrySaved) {
      cwGoldenCountrySaved = true;
      const result = document.getElementById('cw-spin-result');
      result.textContent = `⭐ دولة ${countryName} محصّنة ذهبياً — نجت من محاولة الإقصاء!`;
      result.className = 'cw-spin-result show';
      toastFast('⭐ ' + countryName + ' نجت بفضل التحصين الذهبي!');
      return;
    }

    // حصانة مشتراة: تنجي صاحبها من هذي المحاولة (تُستهلك استخدام واحد)
    if (checkAndConsumeImmunity(eliminatedEntry.uid, eliminatedUser ? eliminatedUser.nickname : countryName)) {
      return;
    }

    // إعادة محاولة مشتراة: خلاص انقصى فعلياً (يُسجَّل الإقصاء تحت)، لكن نفس
    // cwJoinParticipant أصلاً مبني ليعيد لاعب مُقصى بدولة سرية جديدة أثناء
    // راوند شغّال — نستدعيها مباشرة بدل انتظار كتابة الكلمة المفتاحية بالشات
    // (اللي أصلاً محجوبة أثناء الراوند لصالح منطق الإقصاء بالدور).
    if (eliminatedUser && checkAndConsumeRetry(eliminatedEntry.uid, eliminatedUser.nickname)) {
      cwActiveCountries.splice(idx, 1);
      cwEliminatedNames.add(countryName);
      cwJoinParticipant(eliminatedUser);
      if (!cwDoubleElimActivated || cwDoubleElimEliminationsThisTurn !== 0) cwTurnUid = null;
      renderCWCountriesGrid();
      return;
    }

    // إنعاش بهدية — نفس شكل فرع إعادة المحاولة أعلاه بالضبط: يخرج من
    // cwActiveCountries الحالية (انقصى بهذي الدولة)، ثم يرجع فوراً بدولة سرية
    // جديدة عبر cwJoinParticipant.
    if (eliminatedUser && cwRevivalEnabled && checkAndConsumeRevival(eliminatedEntry.uid, eliminatedUser.nickname, cwRevivalMap, 'cw')) {
      cwActiveCountries.splice(idx, 1);
      cwEliminatedNames.add(countryName);
      cwEliminatedHistory.add(eliminatedEntry.uid);
      cwJoinParticipant(eliminatedUser);
      if (!cwDoubleElimActivated || cwDoubleElimEliminationsThisTurn !== 0) cwTurnUid = null;
      renderCWCountriesGrid();
      // لازم الجولة تكمل بعد الإنعاش بنفس منطق الإقصاء العادي تحت (فحص الفوز
      // أو لف تلقائي للدور التالي) — وإلا cwTurnUid يضل null للأبد ولا حد
      // يقدر يختار دولة بعدها (هذا كان سبب "تعليق" اللعبة بعد كل إنعاش).
      const __tokR = cwRoundToken;
      if (cwActiveCountries.length === 1) {
        setTimeout(() => {
          if (__tokR !== cwRoundToken || cwActiveCountries.length !== 1) return;
          cwGameStatus = 'finished';
          cwSetGameStatus('finished');
          const winnerEntry = cwActiveCountries[0];
          const winnerUser = cwParticipants.get(winnerEntry.uid);
          if (winnerUser) showCWWinner(winnerUser, winnerEntry.name, winnerEntry.flag);
        }, 1500);
      } else {
        drawCWWheel(0);
        setTimeout(function cwAutoSpinRetry() {
          if (__tokR !== cwRoundToken) return;
          if (cwGameStatus !== 'active' || cwActiveCountries.length <= 1 || cwSpinning) return;
          if (isGamePausedForRevival('cw')) { setTimeout(cwAutoSpinRetry, 600); return; }
          spinCountryWarWheel();
        }, 1600);
      }
      return;
    }
  }

  // مؤثر إقصاء: بطاقة أفتار+يوزر تيك توك للاعب صاحب الدولة المقصية + صوت كف + اهتزاز الشبكة
  try {
    rdElimOverlay('cw-stage', eliminatedUser || { nickname: countryName, avatar: '' },
      isKick ? ('طُرد من الراوند · ' + countryName) : (isSelfElim ? (byName + ' أقصى نفسه') : ('أقصاها ' + byName + ' · ' + countryName)), 'cw_slap');
  } catch (e) {}
  const __cwGrid = document.getElementById('cw-countries-grid');
  if (__cwGrid) { __cwGrid.classList.remove('fx-shake'); void __cwGrid.offsetWidth; __cwGrid.classList.add('fx-shake'); }

  cwActiveCountries.splice(idx, 1);
  cwEliminatedNames.add(countryName);
  cwEliminatedHistory.add(eliminatedEntry.uid); // يخليه مؤهّل لإنعاش لاحق بهدية
  cwDoubleElimEliminationsThisTurn++;
  // إذا فعّل القصي الثنائي ولسا ما استخدم إلا إقصاء وحدة، يبقى له إقصاء ثانية بنفس الدور
  const stillMyTurn = cwDoubleElimActivated && cwDoubleElimEliminationsThisTurn === 1 && cwActiveCountries.length > 1;
  if (!stillMyTurn) cwTurnUid = null;

  const result = document.getElementById('cw-spin-result');
  result.textContent = isKick
    ? (source === 'مهلة' ? `⏰ انتهى وقت ${eliminatedUser ? eliminatedUser.nickname : '?'} — طُرد من الراوند (دولة ${countryName})` : `🚫 تم طرد ${eliminatedUser ? eliminatedUser.nickname : '?'} من الراوند (دولة ${countryName})`)
    : isSelfElim
    ? `💀 ${byName} قصى نفسه! (دولة ${countryName})`
    : `💀 ${byName} قصى دولة ${countryName} (${eliminatedUser ? eliminatedUser.nickname : '?'})`;
  result.className = 'cw-spin-result show';

  if (!stillMyTurn) document.getElementById('cw-turn-banner').className = 'cw-turn-banner';

  addCWElimItem(countryName, eliminatedUser ? eliminatedUser.nickname : eliminatedEntry.uid, isKick ? (source === 'مهلة' ? 'انتهاء وقت الدور' : 'الستريمر (طرد)') : byName, source + (cwDoubleElimActivated ? ' — قصي ثنائي' : ''));
  renderCWCountriesGrid();

  // فحص الفائز
  const __tokE = cwRoundToken;
  if (cwActiveCountries.length === 1) {
    setTimeout(() => {
      if (__tokE !== cwRoundToken || cwActiveCountries.length !== 1) return;
      cwGameStatus = 'finished';
      cwSetGameStatus('finished');
      const winnerEntry = cwActiveCountries[0];
      const winnerUser = cwParticipants.get(winnerEntry.uid);
      if (winnerUser) showCWWinner(winnerUser, winnerEntry.name, winnerEntry.flag);
    }, 1500);
  } else if (stillMyTurn) {
    toast('⚔️ اختر الدولة الثانية للقصي الثنائي!');
  } else {
    drawCWWheel(0);
    // لف تلقائي للدور التالي بعد فاصل قصير وطبيعي — بدون انتظار ضغطة الستريمر
    // (الزر نفسه مختفٍ من أول ضغطة بهذا الراوند، نفس أسلوب دائرة الإقصاء)
    setTimeout(function cwAutoSpinRetry() {
      if (__tokE !== cwRoundToken) return;
      if (cwGameStatus !== 'active' || cwActiveCountries.length <= 1 || cwSpinning) return;
      if (isGamePausedForRevival('cw')) { setTimeout(cwAutoSpinRetry, 600); return; }
      spinCountryWarWheel();
    }, 1600);
  }
}

function addCWElimItem(countryName, playerName, byName, source) {
  const log = document.getElementById('cw-elim-log');
  const item = document.createElement('div');
  item.className = 'cw-elim-item';
  const sourceTxt = source === 'chat' ? 'عبر الشات' : 'بضغطة الستريمر';
  item.innerHTML = `<div class="cw-elim-icon">💀</div><div><div class="cw-elim-text">تم إقصاء دولة ${esc(countryName)} (${esc(playerName)})</div><div class="cw-elim-sub">بواسطة ${esc(byName)} — ${sourceTxt}</div></div>`;
  log.insertBefore(item, log.firstChild);
}

function showCWWinner(user, countryName, flag) {
  recordWin(user, 'الدول');
  document.getElementById('cww-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('cww-label').textContent = user.nickname + ' — دولته (' + countryName + ') آخر من بقي في الحرب! 🎉';
  const disp = document.getElementById('cww-country-display');
  // نعرض صورة العلم الحقيقية (بحث بالاسم في البنك لجلب الـ code) + اسم الدولة.
  const cwc = cwCountryBank.find(x => x.name === countryName);
  disp.innerHTML = (cwc ? cwFlagImg(cwc) : ('<span class="cw-country-flag">' + esc(flag) + '</span>')) +
                   '<span class="cww-country-label">' + esc(countryName) + '</span>';
  disp.style.display = 'flex';
  const wrap = document.getElementById('cww-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🌍', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname||'?')[0])}</div>`;
  }
  show('countrywar-winner');
  cwOwnerSessionFinish(); // مرآة لوحة المالك فقط (إضافي، best-effort)
}

function cwSetGameStatus(s) {
  try { cwSyncTurnKick(); } catch (e) {}
  const strip = document.getElementById('cw-status-strip');
  const btn = document.getElementById('cw-btn-round');
  strip.className = 'status-strip ' + (s === 'active' ? 'active' : s === 'finished' ? 'finished' : 'waiting');
  updateScorePanelForRound(s === 'active');
  if (s === 'waiting') {
    strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في الشات';
    btn.textContent = '▶ ابدأ الراوند'; btn.disabled = false;
  } else if (s === 'active') {
    strip.innerHTML = '🌍 الحرب شغالة — ابدأ الاختيار لتحديد من يقصي!';
    btn.textContent = '⏸ الراوند شغال...'; btn.disabled = true;
  } else if (s === 'finished') {
    strip.innerHTML = '🏆 انتهت الحرب!';
    btn.textContent = '▶ ابدأ راوند جديد'; btn.disabled = false;
  }
}

function cwSetDot(state) {
  const dot = document.getElementById('cw-dot');
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}

function resetCountryWar() {
  if (!confirm('إعادة الضبط؟')) return;
  cwDisconnectWS();
  cwReconnectAttempts = 0;
  cwEliminatedNames = new Set();
  initCWDashboard();
  homeRegisterGameListener('cw', cwHandleEvent);
  toast('🔄 تم إعادة الضبط');
}

// ==================== إنعاش (REVIVAL) — حرب الدول ====================
function cwRevivalBoot(streamerUsername) {
  if (!fb || !streamerUsername) return;
  const lower = streamerUsername.trim().toLowerCase();
  if (cwRevivalBootedForStreamer === lower) return;
  cwRevivalBootedForStreamer = lower;
  cwRevivalMap.clear();
  if (cwRevivalUnsub) { cwRevivalUnsub(); cwRevivalUnsub = null; }

  cwRevivalUnsub = fb.onSnapshot(fb.collection(fb.db, 'activeRevivals'), (snap) => {
    cwRevivalMap.clear();
    snap.forEach(doc => {
      const data = doc.data();
      if (data.targetStreamerLower !== lower || !data.active || !(data.usesRemaining > 0)) return;
      cwRevivalMap.set(data.uniqueId, { docId: doc.id, usesRemaining: data.usesRemaining });
    });
  }, (err) => { /* best-effort */ });
}

// ملاحظة: هذي اللعبة ما تحذف اللاعب من cwParticipants عند الإقصاء (يبقى فيها
// لعرض اسمه بسجل الإقصاء) — القياس الصحيح لـ"مُقصى فعلاً" هو غيابه من
// cwActiveCountries. الإنعاش هنا يستدعي cwJoinParticipant اللي أصلاً مبني
// ليتعرّف هذا الوضع (isRejoinAfterElimination) ويعطيه دولة سرية جديدة تلقائياً.
function cwHandleGift(user, giftName, diamondValue) {
  cwLogGiftShare(user, giftName, diamondValue);

  if (!cwRevivalEnabled) return;
  const alreadyActive = cwActiveCountries.some(c => c.uid === user.uniqueId);
  if (alreadyActive) return;
  if (!cwEliminatedHistory.has(user.uniqueId)) return;
  if (cwGameStatus === 'finished' || cwGameStatus === 'waiting') return;
  if (!revivalCountAndCheck(cwRevivalCounts, user.uniqueId, cwRevivalMaxUses)) return;

  cwEliminatedHistory.delete(user.uniqueId);
  triggerGiftRevivalFreeze('cw', user.nickname || user.uniqueId, giftName, null, user);
  // ملاحظة: cwJoinParticipant أصلاً يتجاوز فحص الفولو تلقائياً لأي لاعب موجود
  // بـcwParticipants (isRejoinAfterElimination) — لكن نمرر isFollower:true
  // بأي حال للتناسق مع باقي الألعاب واحتياطاً لأي تعديل مستقبلي بهذا الشرط.
  setTimeout(() => cwJoinParticipant(Object.assign({}, user, { isFollower: true })), 3000);
  grantRevival(cwUser, user.uniqueId, user.nickname).catch(() => {});
}

function cwLogGiftShare(user, giftName, diamondValue) {
  if (!fb || !diamondValue) return;
  const shareValue = Math.round(diamondValue * REVIVAL_GIFT_SHARE_PERCENT) / 100;
  if (!shareValue) return;
  try {
    fb.setDoc(fb.doc(fb.collection(fb.db, 'giftShareLog')), {
      streamer: cwUser || '', fromUid: user.uniqueId, fromNickname: user.nickname || user.uniqueId,
      giftName, diamondValue, sharePercent: REVIVAL_GIFT_SHARE_PERCENT, shareValue,
      account: REVIVAL_GIFT_SHARE_ACCOUNT, createdAt: fb.serverTimestamp()
    }).catch(() => {});
  } catch (e) { /* best-effort */ }
}

function cwAddChatMsg(user, text) {
  const list = document.getElementById('cw-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

// ==================== OWNER MIRROR — جلسة الدول الحية (إضافي بحت) ====================
// قسم مستقل تماماً بأسفل كود cw: ما يعدّل أي متغير أو دالة أو ترتيب عملية
// بمنطق اللعبة. كل اللي يسويه أنه ينسخ (mirror) صورة القراءة فقط لجلسة هذا
// الستريمر إلى Realtime Database، عشان تاب "🌍 الدول" بلوحة المالك يقدر يعرض
// كل الستريمرز اللي يلعبون الدول بنفس اللحظة — كل واحد بمشاركيه وتوزيع دوله.
//
// ليش Realtime Database مو Firestore؟ النسخة الأولى كانت على Firestore وما
// كانت تشتغل أبداً: تشخيص لوحة المالك طلع "قُرئ 0 مستند" — يعني ولا كتابة
// وصلت الخادم إطلاقاً. والسبب موثّق أصلاً بأعلى هذا الملف عند إعداد Firebase:
// بعض شبكات الجوال (خصوصاً بالخليج) تمرّ عبر بروكسي شفّاف يقطع اتصال Firestore
// الصامد بلا أي خطأ ظاهر، فتعلّق الكتابات للأبد بصمت — ولهذا المشروع أصلاً
// يعتبر RTDB "القاعدة الاحتياطية". وتبويب لعبة الستريمر بالذات هو أسوأ حالة:
// جوال + شبكة بيانات + تبويب بالخلفية. RTDB يستخدم WebSocket مختلف تماماً وهو
// المسار الموثوق بهذا المشروع.
//
// ومكسب ثاني أهم: onDisconnect — الخادم نفسه يحذف عقدة الجلسة لحظة ما ينقطع
// اتصال الستريمر (سكّر التبويب، المتصفح، أو انقطعت شبكته). يعني التنظيف مضمون
// من الخادم بدل ما يعتمد على نبضة حياة من متصفح المتصفحات تخنقه بالخلفية —
// وهذا كان سبب اختفاء ستريمرز شغالين فعلاً بالنسخة السابقة.
//
// ⚠️ قواعد RTDB: العقدة cwOwnerSessions تحتاج قاعدة (كتابة من أي مستخدم مسجّل
// دخول على عقدته + قراءة للمالك وحده) — لازم تُنشر بقواعد Realtime Database.
// لو ما انتشرت، الكتابة تفشل (best-effort، ما تأثر على اللعبة إطلاقاً) وتطلع
// رسالة تحذير بكونسول المتصفح توضّح السبب.
const CW_OWNER_SESSION_HEARTBEAT_MS = 20000;    // نبضة حياة كل 20 ثانية طول ما اللعبة نشطة
const CW_OWNER_SESSION_FINISHED_TTL_MS = 40000; // بعد انتهاء اللعبة بهالمدة تُحذف العقدة
const CW_OWNER_SESSION_MIN_WRITE_GAP_MS = 2500; // خنق: أسرع من كذا نأجّل الكتابة بدل ما نكررها
let cwOwnerSessionTimer = null;
let cwOwnerSessionFinishedAt = 0;
let cwOwnerSessionLastWriteAt = 0;
let cwOwnerSessionTrailingTimer = null;
let cwOwnerSessionBootRetries = 0;
let cwOwnerSessionDisconnectArmedFor = null; // أي مفتاح سُلّح له onDisconnect

// مفاتيح RTDB ممنوع فيها . $ # [ ] / — ويوزرات البث فيها نقاط كثير
// (مثل glorious.sg)، فمفتاح غير منظّف يرمي استثناء وتضيع الجلسة بالكامل.
function cwOwnerSessionSafeKey(v) {
  return String(v || '').trim().replace(/[.$#\[\]\/\x00-\x1F\x7F]/g, '_');
}

// مفتاح العقدة: uid الستريمر. نقرأه من fb.auth.currentUser أولاً لأنه المصدر
// الحي والمؤكّد من SDK نفسه — المتغير currentUser نسخة مخزّنة يضبطها
// onAuthStateChanged، وممكن يكون لسا null لو الستريمر ضغط "ابدأ" قبل ما تكتمل
// دورة المصادقة. وإلا يوزرنيم البث (منظّفاً) كبديل أخير.
function cwOwnerSessionDocId() {
  const authUid = (fb && fb.auth && fb.auth.currentUser && fb.auth.currentUser.uid) || '';
  return cwOwnerSessionSafeKey(authUid || (currentUser && currentUser.uid) || cwUser || '');
}

function cwOwnerSessionRef(id) {
  return fb.rtdbRef(fb.rtdb, 'cwOwnerSessions/' + id);
}

function cwOwnerSessionOnCwPage() {
  const cwPage = document.getElementById('pg-countrywar');
  const cwWinPage = document.getElementById('pg-countrywar-winner');
  return (cwPage && cwPage.classList.contains('active')) ||
         (cwWinPage && cwWinPage.classList.contains('active'));
}

// المدخل العام — مخنوق. الاستدعاءات المتلاحقة (إقصاء ورا إقصاء، انضمام جماعي)
// تنكتب مرة وحدة بدل عشر كتابات، مع كتابة أخيرة مضمونة عشان ما تضيع آخر حالة.
function cwOwnerSessionMirror() {
  if (!fb || !fb.rtdb) return;
  const since = Date.now() - cwOwnerSessionLastWriteAt;
  if (since >= CW_OWNER_SESSION_MIN_WRITE_GAP_MS) { cwOwnerSessionWriteNow(); return; }
  if (cwOwnerSessionTrailingTimer) return;
  cwOwnerSessionTrailingTimer = setTimeout(() => {
    cwOwnerSessionTrailingTimer = null;
    cwOwnerSessionWriteNow();
  }, CW_OWNER_SESSION_MIN_WRITE_GAP_MS - since);
}

// الكتابة الفعلية — best-effort بالكامل (نفس أسلوب liveRoundsMirror): try/catch
// وبدون await، فما توقف ولا تبطّئ أي مسار بواجهة الستريمر ولا التفاعل مع الشات.
function cwOwnerSessionWriteNow() {
  if (!fb || !fb.rtdb) return;
  try {
    const id = cwOwnerSessionDocId();
    if (!id) { cwOwnerSessionScheduleBootRetry(); return; }
    cwOwnerSessionArmHeartbeat();
    cwOwnerSessionArmDisconnect(id);
    cwOwnerSessionLastWriteAt = Date.now();
    const participants = [...cwParticipants.values()].map(u => ({
      uniqueId: String(u.uniqueId || ''), nickname: String(u.nickname || u.uniqueId || '')
    }));
    // countries = الدول الحية بالراوند الحالي مدموجة مع cwParticipants لجلب
    // اسم كل لاعب، فيصير كل عنصر يمثّل حرفياً: اسم الدولة = اسم اللاعب.
    const countries = cwActiveCountries.map(c => {
      const u = cwParticipants.get(c.uid);
      return {
        country: String(c.name || ''),
        uniqueId: String(c.uid || ''),
        nickname: String((u && u.nickname) || c.uid || '')
      };
    });
    fb.rtdbSet(cwOwnerSessionRef(id), {
      uid: id,
      username: cwUser || '',
      platform: gamePlatform['cw'] || null,
      gameStatus: cwGameStatus,
      participants,
      countries,
      participantsCount: participants.length,
      countriesCount: countries.length,
      updatedAt: fb.rtdbServerTimestamp(),
      // ختم وقت من العميل بجانب ختم الخادم: ختم الخادم يتثبّت على الخادم فقط،
      // وهذا احتياطي يُقرأ لو ما وصل ختم الخادم لأي سبب.
      updatedAtMs: Date.now()
    }).catch((err) => {
      console.warn('[cwOwnerSession] تعذّرت كتابة مرآة جلسة الدول — اللعبة ما تتأثر. السبب:',
                   (err && err.code) || '', (err && err.message) || err);
    });
  } catch (err) {
    console.warn('[cwOwnerSession] خطأ ببناء مرآة جلسة الدول — اللعبة ما تتأثر:', err);
  }
}

// تنظيف من جهة الخادم: لحظة ما ينقطع اتصال هذا العميل (سكّر التبويب، أغلق
// المتصفح، انقطعت شبكته) يحذف الخادم عقدة الجلسة تلقائياً. هذا اللي يخلّي
// القائمة عند المالك دقيقة بلا أي اعتماد على نبضة حياة من متصفح مخنوق.
function cwOwnerSessionArmDisconnect(id) {
  if (!fb || !fb.rtdb || !fb.rtdbOnDisconnect) return;
  if (cwOwnerSessionDisconnectArmedFor === id) return;
  cwOwnerSessionDisconnectArmedFor = id;
  try {
    fb.rtdbOnDisconnect(cwOwnerSessionRef(id)).remove().catch(() => {});
  } catch (err) { /* best-effort */ }
}

// لو المصادقة ما خلصت بعد لحظة ما ضغط الستريمر "ابدأ"، نعيد المحاولة بهدوء
// بدل ما تضيع الجلسة للأبد.
function cwOwnerSessionScheduleBootRetry() {
  if (cwOwnerSessionBootRetries >= 10) return;
  cwOwnerSessionBootRetries++;
  setTimeout(() => { if (cwOwnerSessionOnCwPage()) cwOwnerSessionWriteNow(); }, 2000);
}

// بداية الجلسة: ننظّف أثر أي جلسة سابقة ونكتب أول صورة فوراً.
function cwOwnerSessionBoot() {
  cwOwnerSessionFinishedAt = 0;
  cwOwnerSessionBootRetries = 0;
  cwOwnerSessionLastWriteAt = 0;
  cwOwnerSessionWriteNow();
}

// نهاية اللعبة (شاشة الفائز): نحدّث الحالة لـ'finished' ونؤشّر وقت الانتهاء —
// النبضة تحذف العقدة بعد CW_OWNER_SESSION_FINISHED_TTL_MS.
function cwOwnerSessionFinish() {
  cwOwnerSessionFinishedAt = Date.now();
  cwOwnerSessionWriteNow();
}

function cwOwnerSessionArmHeartbeat() {
  if (cwOwnerSessionTimer) return;
  cwOwnerSessionTimer = setInterval(cwOwnerSessionTick, CW_OWNER_SESSION_HEARTBEAT_MS);
}

// النبضة تدير نفسها بنفسها بدل ما نعدّل دوال الخروج الموجودة (goHome /
// disconnectAllGames / cwDisconnectWS): لو الستريمر غادر صفحة الدول (رجع
// للرئيسية أو بدّل لعبة) أو انتهت اللعبة من زمان، توقف نفسها وتحذف العقدة.
// ما عادت خط الدفاع الوحيد ضد الجلسات اليتيمة — onDisconnect يغطي الانقطاع
// المفاجئ من جهة الخادم — فبقيت للتنقّل الطبيعي داخل الموقع (ما فيه انقطاع).
function cwOwnerSessionTick() {
  if (!cwOwnerSessionOnCwPage()) { cwOwnerSessionStop(true); return; }
  if (cwGameStatus === 'finished' && cwOwnerSessionFinishedAt &&
      (Date.now() - cwOwnerSessionFinishedAt) >= CW_OWNER_SESSION_FINISHED_TTL_MS) {
    cwOwnerSessionStop(true);
    return;
  }
  cwOwnerSessionWriteNow(); // النبضة تتجاوز الخنق — هي أصلاً كل 20 ثانية
}

function cwOwnerSessionStop(deleteNodeToo) {
  if (cwOwnerSessionTimer) { clearInterval(cwOwnerSessionTimer); cwOwnerSessionTimer = null; }
  if (cwOwnerSessionTrailingTimer) { clearTimeout(cwOwnerSessionTrailingTimer); cwOwnerSessionTrailingTimer = null; }
  if (!deleteNodeToo || !fb || !fb.rtdb) return;
  try {
    const id = cwOwnerSessionDocId();
    if (!id) return;
    // نلغي onDisconnect المسلَّح قبل الحذف اليدوي — وإلا يبقى مسلّحاً على عقدة
    // ممكن يعيد الستريمر إنشاءها بجلسة جديدة بنفس المفتاح.
    cwOwnerSessionDisconnectArmedFor = null;
    try { if (fb.rtdbOnDisconnect) fb.rtdbOnDisconnect(cwOwnerSessionRef(id)).cancel().catch(() => {}); } catch (e) {}
    fb.rtdbRemove(cwOwnerSessionRef(id)).catch(() => {});
  } catch (err) { /* best-effort */ }
}

// Load saved API key for country war setup
