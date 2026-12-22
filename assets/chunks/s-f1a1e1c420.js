
// ==================== FIND THE BALL STATE ====================
let findballApiKey = '';
let findballUser = '';
let findballKeyword = '';
let findballWs = null;
let findballReconnectTimer = null;
let findballReconnectAttempts = 0;
let findballConnectedOnce = false;
let findballGameStatus = 'waiting';      // waiting -> hiding -> shuffling -> guessing -> revealing -> finished-round -> finished
let findballParticipants = new Map();    // uniqueId -> user (joined via keyword, currently surviving)
let findballPendingFollowers = new Map();
let findballKickedDuringRound = new Set();
let findballRoundNum = 0;
let findballBallCup = null;              // 1|2|3 — which cup currently hides the ball this round
let findballLastWinningSlot = null;      // 1|2|3 — the slot the ball actually ended up in (post-shuffle) last round, excluded from this round's final outcome so the revealed number can never repeat back-to-back
let findballGuesses = new Map();         // uniqueId -> cup number guessed this round
let findballGuessedUids = new Set();     // uniqueIds who already guessed this round
let FINDBALL_SHUFFLE_MIN_MS = 6000;
let FINDBALL_SHUFFLE_SPEEDUP_PERCENT = 15;
let FINDBALL_SHUFFLE_FLOOR_MS = 1800;
let FINDBALL_SWAP_COUNT = 6;
let findballRevivalEnabled = false;
let findballRevivalMaxUses = 2;
let findballShuffling = false;
let findballGolden = false;          // BATMISH حدث «الكرة الذهبية»: من يخمّن صح هذه الجولة ينال حصانة لخطأ قادم
let findballShield = new Set();
// رقم تشغيل الجولة: الريست يغيّره فتتوقف مؤقّتات الإخفاء/الخلط/الكشف المعلّقة من الجولة السابقة
// (قبل: ريست أثناء خلط الأكواب يترك doSwap شغّالاً على أكواب ممسوحة فيرمي خطأ ويقلب الحالة لاحقاً)
let findballRunId = 0;
let findballGuessTimerEnabled = true;
let FINDBALL_GUESS_TIMER_SECONDS = 10;
let findballGuessTimerInterval = null;
let findballGuessTimeLeft = 0;
const FINDBALL_CUP_LEFT_PCT = { 1: 8, 2: 37, 3: 66 }; // left offsets (%) for cup slots 1..3 within .findball-cups

// Any coins/gifts received while this game is running route a tracked share
// to the ehsmaha7 TikTok account. This is an in-app bookkeeping percentage
// only — TikTok gifts cannot be transferred between accounts via any public
// API, so this records/tracks value, it does not move real TikTok coins.
const REVIVAL_GIFT_SHARE_PERCENT = 10;
const REVIVAL_GIFT_SHARE_ACCOUNT = 'ehsmaha7';

// كل شخص له عدد محدود من محاولات الانعاش بالهدايا بالراوند الواحد، بعدها ما
// يقدر يسوي انعاش لين يبدأ راوند جديد (اللي يصفّر الخريطة). الحد الافتراضي 2،
// لكن كل لعبة تقدر تخصّص عددها الخاص من "الإعدادات المتقدمة" (revivalMaxUses)
// — لذلك maxUses تُمرَّر من الطرف المستدعي بدل ثابت واحد يشمل كل الألعاب.
const REVIVAL_MAX_PER_ROUND_DEFAULT = 2;
function revivalCountAndCheck(countsMap, uniqueId, maxUses) {
  const cap = (typeof maxUses === 'number' && maxUses > 0) ? maxUses : REVIVAL_MAX_PER_ROUND_DEFAULT;
  const used = countsMap.get(uniqueId) || 0;
  if (used >= cap) return false;
  countsMap.set(uniqueId, used + 1);
  return true;
}

// ==================== ADMIN LIVE-CHAT COMMANDS (حصري لحسابين فقط) ====================
// نظام أوامر سرية تُكتب مباشرة بالشات المباشر (بدون أي هدية فعلية) — حصري
// لحسابي ADMIN_REVIVE_USERNAMES. هذا القسم لا يغيّر أي منطق إنعاش بالهدايا
// الموجود أعلاه، ولا أي واجهة لوحة تحكم — إضافة مستقلة فقط.
// أمني: كلمات هذي الأوامر غير موثّقة بأي مكان ظاهر بالموقع (لا زر، لا تلميح،
// لا Help modal) — أي شرط يفشل (حساب غير مصرّح، هدف غير صالح، سبام...) =
// تجاهل صامت تام بدون أي أثر ظاهر، حتى لا ينكشف وجود النظام لأي متابع عادي
// قد يحاول تقليد الأمر بمجرد رؤيته يعمل مرة.
const ADMIN_REVIVE_USERNAMES = ['ehsmaha7', 'ic.zx8'];

// نفس منطق تنظيف isDeveloperUser بالضبط: إزالة بادئة المنصة (وضع "أكثر من
// منصة")، إزالة @، وlowercase — دالة واحدة يستخدمها كل من isAdminReviver
// وتسجيل adminReviveLog، عشان القيمة المكتوبة بحقل byAdmin تطابق حرفياً
// نفس القيمة اللي تحققت منها قاعدة Firestore (adminReviveLog rule تشترط
// byAdmin بالضبط 'ehsmaha7'/'ic.zx8' — لو كتبنا uniqueId الخام بدون تنظيف
// [مثلاً "tiktok:Ehsmaha7" بوضع أكثر من منصة] كانت الكتابة ترفض رغم إن
// الأمر نفسه نُفّذ بنجاح).
function adminCleanUsername(uniqueId) {
  if (!uniqueId) return '';
  const withoutPlatformPrefix = String(uniqueId).replace(/^(tiktok|twitch|kick|youtube):/, '');
  return withoutPlatformPrefix.trim().toLowerCase().replace(/^@/, '');
}
function isAdminReviver(uniqueId) {
  return ADMIN_REVIVE_USERNAMES.includes(adminCleanUsername(uniqueId));
}

// مرادفات كل أمر — مصفوفة قابلة للتوسعة بدل تكرار الكلمة hardcoded بكل مكان.
const ADMIN_REVIVE_KEYWORDS = ['انعاش', 'احياء'];
const ADMIN_JOIN_KEYWORDS = ['دخول'];
// أي محرف غير @ وغير مسافة بعد @ — يغطي يوزرنيم تيك توك اللاتيني الحقيقي
// (من منتقي المنشن) وأيضاً اسم حساب عربي/يوني كود مكتوب يدوياً بلا مسافات
// (يُحلّ لاحقاً عبر adminResolveMentionUid إلى uniqueId حقيقي لو كان
// نيكنيماً معروفاً حياً، أو يُعامَل كيوزرنيم حرفي غير ذلك).
const ADMIN_MENTION_RE = /@([^\s@]+)/;

// سبام-غارد للأوامر الإدارية — نفس فكرة revivalCountAndCheck لكن بفترة زمنية
// قصيرة بدل عدّاد بالراوند: يمنع تكرار نفس الأمر لنفس (لعبة+نوع+هدف) خلال
// أقل من ADMIN_COMMAND_COOLDOWN_MS، عشان سبام "انعاش @نفس_الشخص" المتكرر ما
// يشغّل الأنيميشن/يكرر التسجيل كل رسالة.
const ADMIN_COMMAND_COOLDOWN_MS = 4000;
let adminCommandLastRun = new Map(); // key: gameTag+':'+kind+':'+targetUid -> timestamp

function adminCommandCooldownCheck(gameTag, kind, targetUid) {
  const key = gameTag + ':' + kind + ':' + targetUid;
  const now = Date.now();
  const last = adminCommandLastRun.get(key) || 0;
  if (now - last < ADMIN_COMMAND_COOLDOWN_MS) return false;
  adminCommandLastRun.set(key, now);
  return true;
}

function adminNormalizedEquals(normalizedText, keywords) {
  return keywords.some(k => normalizedText === normalize(k));
}

function adminLogRevive(gameTag, targetUid, targetNickname, byAdmin) {
  if (!fb) return;
  try {
    fb.setDoc(fb.doc(fb.collection(fb.db, 'adminReviveLog')), {
      streamer: (typeof scoreCurrentStreamer !== 'undefined' ? scoreCurrentStreamer : '') || '',
      targetUid, targetNickname: targetNickname || targetUid,
      byAdmin, gameTag, createdAt: fb.serverTimestamp()
    }).catch(() => {});
  } catch (e) { /* best-effort — ما نوقف الجلسة الحية لو صار خطأ تسجيل */ }
}

// أنيميشن التجميد الإداري — يعيد استخدام نفس تجربة triggerGiftRevivalFreeze
// (توقف اللعبة 3 ثوانٍ + أنيميشن فاخر) لكن بشارة 🛠️ بدل 🎁 عشان يميّزه
// الستريمر بصرياً عن إنعاش الهدايا العادي. هذا كله يظهر فقط بلوحة تحكم
// الستريمر (نفس بقية الموقع) — لا يصل لشاشات مشاهدي تيك توك إطلاقاً.
function triggerAdminReviveFreeze(gameTag, displayName, who) {
  revivalFreezeFor(gameTag, 3000);
  if (!revivalShouldShow(gameTag, who, displayName)) return;
  showGiftRevivalAnimation({
    senderName: displayName,
    who: who || null,
    source: 'admin',
    durationMs: 3000
  });
}

// يتحقق إن raw يبدأ فعلاً بالكلمة kw متبوعة بأي نوع مسافة — مو بس مسافة
// ASCII عادية (' '). منتقي المنشن بتيك توك (خصوصاً على الجوال) أحياناً
// يحقن مسافة غير قاطعة (NBSP،  ) أو مسافة يونيكود أخرى بدل المسافة
// العادية بعد الكلمة مباشرة قبل "@username" — لو اعتمدنا فقط على raw.
// startsWith(kw + ' ') الحرفية، كل أوامر المنشن (انعاش/دخول/تجميد/شعلة/
// درع/تاج/سبوتلايت/إعلان) تفشل بصمت رغم كتابتها صح، بينما الأمر بدون
// منشن (مطابقة normalize كاملة) يستمر يشتغل — بالضبط العرض اللي لاحظه
// المالك (كل الأوامر بمنشن ما تشتغل). \s بتعبيرات جافاسكربت النمطية تغطي
// NBSP وأغلب مسافات اليونيكود الشائعة.
function adminStartsWithKeywordSpace(raw, kw) {
  return raw.length > kw.length && raw.slice(0, kw.length) === kw && /\s/.test(raw[kw.length]);
}

// تنظيف إضافي (أهم من إصلاح NBSP أعلاه): تطبيقات الجوال — وتيك توك تحديداً —
// تحقن محارف تحكّم اتجاه غير مرئية إطلاقاً بالواجهة (RLM/LRM، محارف عزل
// اتجاه Unicode Bidi Isolate، مسافات بعرض صفر...) حول أي "@منشن" لاتيني
// وسط نص عربي RTL، عشان يضبط اتجاه العرض البصري فقط دون أي أثر ظاهر —
// لكنها تصل ضمن نص التعليق الخام وتكسر أي مطابقة حرفية بالموضع (startsWith،
// فحص حرف المسافة مباشرة بعد الكلمة المفتاحية...) لو ما أُزيلت أولاً. هذا
// يفسّر بدقة أكبر من إصلاح NBSP وحده لماذا "كل" أمر فيه منشن يفشل بينما
// الأوامر الذاتية بدون منشن تشتغل عادي — نطبّقها هنا على أي نص خام قبل أي
// معالجة له بكل أوامر الأدمن (انعاش/دخول/تجميد وأخواتها/اضافة-إزالة).
const ADMIN_INVISIBLE_CHARS_RE = /[\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF\u061C]/g;
function adminSanitizeText(raw) {
  return String(raw || '').replace(ADMIN_INVISIBLE_CHARS_RE, '').replace(/\u00A0/g, ' ');
}

// النقطة المركزية الوحيدة لأمر "انعاش"/"احياء" — حصراً لـADMIN_REVIVE_USERNAMES.
// bindings: { eliminatedSet, isParticipant(uid), statusCheckFn(), reviveFn(user) }
// ترجع true إذا "استهلكت" الرسالة (نُفّذ الأمر، أو رُفض بصمت بعد التحقق من
// الشروط) — الطرف المستدعي يوقف باقي معالجة هذي الرسالة بأي الحالتين.
function tryAdminReviveCommand(gameTag, text, senderUser, { eliminatedSet, isParticipant, statusCheckFn, reviveFn }) {
  if (!isAdminAuthorizedFor(senderUser.uniqueId, 'revive')) return false;
  const raw = adminSanitizeText(text).trim();
  if (!raw) return false;
  const normalized = normalize(raw);

  let targetUid, targetUser;
  if (adminNormalizedEquals(normalized, ADMIN_REVIVE_KEYWORDS)) {
    // "انعاش" بدون منشن = المرسل يُنعش نفسه
    targetUid = senderUser.uniqueId;
    targetUser = senderUser;
  } else {
    // "انعاش @username" أو "انعاش نيكنيم" أو "انعاش يوزرنيم" (بدون @ حتى) —
    // لازم تبدأ الرسالة فعلاً بالكلمة المفتاحية متبوعة بمسافة، لتفادي أي
    // تصادم مع رسالة عادية تحتوي الكلمة ضمن جملة أطول.
    const matchedKw = ADMIN_REVIVE_KEYWORDS.find(kw => adminStartsWithKeywordSpace(raw, kw));
    if (!matchedKw) return false;
    const rest = raw.slice(matchedKw.length + 1).trim();
    if (!rest) { console.debug('🛠️ [انعاش] ما فيه هدف بعد الكلمة المفتاحية:', JSON.stringify(raw)); return false; }
    const withoutAt = rest.replace(/^@/, '');
    // "@" صريح دايماً يُقبل (منشن تيك توك حقيقي حتى لو ما تكلم صاحبه بالشات
    // بعد) — وإلا لازم يكون نيكنيم معروف حياً أو يشبه يوزرنيم حرفي صالح،
    // وإلا نتجاهل (نص عشوائي مو هدف حقيقي).
    if (!rest.startsWith('@') && !adminIsKnownNickname(withoutAt) && !adminLooksLikeLiteralHandle(withoutAt)) {
      console.debug('🛠️ [انعاش] "' + rest + '" مو نيكنيم معروف حياً ولا يشبه يوزرنيم صالح — تجاهل.');
      return false;
    }
    targetUid = adminResolveMentionUid(withoutAt);
    // اسمه الحقيقي المعروض (نيكنيمه الفعلي لو رصدناه حياً من رسائله بالشات،
    // وإلا أي اسم مخصص محفوظ له، وإلا uniqueId كحل أخير) — يظهر بهذا الاسم
    // فعلياً لو انعش، مو بيوزره الخام.
    targetUser = { uniqueId: targetUid, nickname: adminDisplayNameFor(targetUid), avatar: '' };
  }

  // تشخيص: كل الشروط تحت هذي تُسجَّل بـconsole (تظهر فقط بمتصفح الحسابين
  // المصرّح لهما، أبداً بالشات) عشان نعرف بالضبط أي شرط منع التنفيذ لو صار
  // ذلك رغم إن الأمر وصل ومطابقة المنشن نجحت.
  if (!statusCheckFn()) { console.debug('🛠️ [انعاش] اللعبة "' + gameTag + '" مو بحالة راوند نشط حالياً.'); return true; }
  if (isParticipant(targetUid)) { console.debug('🛠️ [انعاش] "' + targetUid + '" مشارك نشط أصلاً بـ' + gameTag + ' — ما يحتاج إنعاش.'); return true; }
  if (!eliminatedSet.has(targetUid)) { console.debug('🛠️ [انعاش] "' + targetUid + '" مو موجود بمجموعة إقصاء لعبة ' + gameTag + ' حالياً (ما انقصى قط بهذا الراوند، أو المعرّف اللي استخرجناه من المنشن ما يطابق uniqueId الحقيقي له).'); return true; }
  if (!adminCommandCooldownCheck(gameTag, 'revive', targetUid)) { console.debug('🛠️ [انعاش] سبام — تكرار سريع جداً لنفس الهدف.'); return true; }

  eliminatedSet.delete(targetUid);
  triggerAdminReviveFreeze(gameTag, targetUser.nickname || targetUid, { uid: targetUid });
  adminLogRevive(gameTag, targetUid, targetUser.nickname, adminCleanUsername(senderUser.uniqueId));
  reviveFn(targetUser);
  return true;
}

// ==================== ADMIN JOIN COMMAND ("دخول") ====================
// يحلل نص "دخول" الخام (بدون تطبيع الاسم المخصص) لثلاث صيغ ممكنة. يتحقق أول
// شيء إن النص يبدأ فعلاً بـ"دخول" متبوعة بمسافة أو نهاية السطر، حتى لا
// يتصادم مع رسالة عادية تحتوي الكلمة ضمن جملة (مثل "وين الدخول؟").
function parseAdminJoinCommand(rawText) {
  const raw = adminSanitizeText(rawText).trim();
  if (!raw) return null;

  let matchedKw = null;
  for (const kw of ADMIN_JOIN_KEYWORDS) {
    if (normalize(raw) === normalize(kw) || adminStartsWithKeywordSpace(raw, kw)) { matchedKw = kw; break; }
  }
  if (!matchedKw) return null;
  // تأكيد الفاصل فعلاً نوع مسافة (وليس حرفاً ملتصقاً زي "دخولي") — أي \s
  // مو بس المسافة العادية (راجع تعليق adminStartsWithKeywordSpace) — على
  // النص الخام نفسه؛ normalize() لا تغيّر طول كلمة "دخول" (ما فيها أ/إ/آ/
  // ة/ى) فمقارنة الطول هنا مضمونة ومطابقة لموضعها بالنص الخام.
  if (raw.length > matchedKw.length && !/\s/.test(raw[matchedKw.length])) return null;

  const rest = raw.length <= matchedKw.length ? '' : raw.slice(matchedKw.length + 1);
  if (!rest.trim()) return { mode: 'self' };

  // trimStart فقط لفحص المحتوى (احتياطاً لو صار فاصل مكوّن من أكثر من حرف
  // مسافة) — القيمة المُرجعة بحالة customName تبقى rest الأصلية بدون أي
  // قص، تماماً كما يتطلب التصميم.
  const trimmedRest = rest.replace(/^\s+/, '');
  const mention = trimmedRest.match(/^@([^\s@]+)/);
  if (mention) return { mode: 'mention', handle: adminResolveMentionUid(mention[1]) };

  // بدون @ صريح: لو النص المكتوب فعلاً نيكنيم معروف حياً (شخص سبق وتكلم
  // بالشات بهذا الاسم) أو يشبه يوزرنيم حرفي صالح، اعتبره استهدافاً لذلك
  // الشخص — يحل مشكلة "دخول احسمها" (بدون @) اللي ما كانت تشتغل قبل. غير
  // هذا (نص عشوائي ما يطابق أي هوية معروفة) يبقى اسماً مخصصاً يدخل به
  // المرسل نفسه، بنفس السلوك القديم بالضبط.
  if (adminIsKnownNickname(trimmedRest) || adminLooksLikeLiteralHandle(trimmedRest)) {
    return { mode: 'mention', handle: adminResolveMentionUid(trimmedRest) };
  }

  return { mode: 'customName', name: rest }; // raw بدون قص — يحافظ على الاسم كما كُتب بالضبط
}

// bindings: { participantsMap, joinFn(user), chooseSlotFn?(user)=>boolean, statusGetter? }
// chooseSlotFn اختياري للألعاب محدودة السعة/الفرق (القناص، شد الحبل) — تتكفل
// هي بعملية الانضمام كاملة وترجع true/false حسب نجاح إيجاد خانة فعلية.
// statusGetter اختياري — الأمر مصمم يشتغل حتى أثناء راوند شغّال، فما نستخدمه
// لمنع التنفيذ؛ متاح فقط لو لعبة معينة احتاجته مستقبلاً لقرار عرض/رسالة.
function tryAdminJoinCommand(gameTag, rawText, senderUser, { participantsMap, joinFn, chooseSlotFn, statusGetter }) {
  if (!isAdminAuthorizedFor(senderUser.uniqueId, 'join')) return false;
  const parsed = parseAdminJoinCommand(rawText);
  if (!parsed) { if (isAdminReviver(senderUser.uniqueId)) console.debug('🛠️ [دخول] الصيغة ما طابقت أمر دخول صالح:', JSON.stringify(rawText)); return false; }

  let targetUser;
  if (parsed.mode === 'mention') {
    if (!adminCommandCooldownCheck(gameTag, 'join', parsed.handle)) { console.debug('🛠️ [دخول] سبام — تكرار سريع جداً لنفس الهدف.'); return true; }
    targetUser = { uniqueId: parsed.handle, nickname: adminDisplayNameFor(parsed.handle), avatar: '', isFollower: true };
  } else {
    if (!adminCommandCooldownCheck(gameTag, 'join', senderUser.uniqueId)) { console.debug('🛠️ [دخول] سبام — تكرار سريع جداً لنفس الهدف.'); return true; }
    targetUser = Object.assign({}, senderUser, { isFollower: true });
    if (parsed.mode === 'customName') {
      // نسجّله بنفس خريطة liveCommandNicknameOverrides الموجودة أصلاً، عشان
      // يبقى متسق مع extractUser() وباقي الكود اللي يقرأ منها — بدل آلية موازية.
      liveCommandNicknameOverrides[senderUser.uniqueId] = parsed.name;
      targetUser.nickname = parsed.name;
    }
  }

  if (participantsMap.has(targetUser.uniqueId)) { console.debug('🛠️ [دخول] "' + targetUser.uniqueId + '" منضم أصلاً بـ' + gameTag + ' — تجاهل (لا تكرار انضمام).'); return true; }

  if (chooseSlotFn) {
    const gotSlot = chooseSlotFn(targetUser);
    if (!gotSlot && participantsMap.has(targetUser.uniqueId)) {
      // انضم كمشارك لكن ما فيه خانة/سعة فاضية فعلياً — إشعار للستريمر فقط
      // (toast هنا يظهر فقط بلوحة تحكم الستريمر، أبداً لمشاهدي تيك توك).
      toast('🛠️ دخول إداري: لا يوجد مكان فاضٍ حالياً بـ' + gameTag);
    } else if (!gotSlot) {
      console.debug('🛠️ [دخول] chooseSlotFn رفض انضمام "' + targetUser.uniqueId + '" بـ' + gameTag + ' (مثلاً مطرود بهذا الراوند).');
    }
  } else {
    joinFn(targetUser);
    if (!participantsMap.has(targetUser.uniqueId)) {
      // joinFn ما ترجع قيمة — الطريقة الوحيدة للتحقق هل صار الانضمام فعلاً
      // هي الفحص بعده. لو ما انضم، الأرجح أن دالة الانضمام الخاصة باللعبة
      // رفضته داخلياً (مثلاً: مطرود بهذا الراوند تحديداً).
      console.debug('🛠️ [دخول] "' + targetUser.uniqueId + '" ما انضم فعلياً بعد استدعاء joinFn بـ' + gameTag + ' (مثلاً مطرود بهذا الراوند، أو شرط داخلي آخر بدالة انضمام اللعبة).');
    }
  }
  return true;
}

// ==================== ADMIN FX COMMANDS (تجميد/شعلة/درع/تاج/سبوتلايت/عشوائي/وقت+) ====================
// امتداد لنفس نظام الأوامر الإدارية أعلاه — نفس التقييد الحصري بـ
// ADMIN_REVIVE_USERNAMES، ونفس مبدأ التجاهل الصامت الكامل لأي متابع عادي.
//
// نطاق التسليم الفعلي (مهم — اقرأ قبل الاعتماد على تأثير كل أمر):
//   • "تجميد" له تأثير فعلي حقيقي: أثناء التجميد، أي رسالة شات من الهدف
//     تُتجاهل بالكامل بكل الألعاب (عبر isAdminFrozen بأعلى handleAdminChatCommand)
//     — يمنعه فعلياً من الانضمام/التخمين/التصويت/سحب القنبلة... إلخ، وبالتالي
//     من تسجيل أي نقاط، طول مدة التجميد.
//   • "شعلة"/"درع"/"تاج" تُسجَّل كحالة حقيقية (adminFlameSet/adminShieldSet/
//     adminCrownSet) مع تأثير بصري فوري بلوحة الستريمر، ومتاحة كنقاط ربط
//     جاهزة (hasAdminFlame/hasAdminShield/consumeAdminShield) لأي منطق نقاط/
//     إقصاء يريد الستريمر ربطها به لاحقاً — لكنها غير مربوطة تلقائياً بمنطق
//     النقاط أو الإقصاء الداخلي لكل لعبة من الـ23 (يختلف تماماً من لعبة
//     لأخرى)، فمضاعفة ×2 الفعلية وحماية الإقصاء الفعلية تحتاجان ربطاً يدوياً
//     إضافياً بكود كل لعبة عند الطلب.
//   • "عشوائي" و"سبوتلايت" و"تاج" بصرية بالكامل (نفس بطاقة flashRevival
//     العائمة، بشارة/لون مختلف لكل نوع) — وليست تكبيراً فعلياً لبطاقة اللاعب
//     داخل كل لعبة (كل لعبة من الـ23 لها DOM مختلف تماماً لبطاقات المشاركين).
//   • "وقت+" مبني ويتحقق من الصلاحية لكن غير مربوط فعلياً بأي عداد — كل لعبة
//     تدير عدادها بـsetInterval ومتغيرات مختلفة تماماً، وتعديلها من الخارج
//     بأمان يحتاج فحص كل لعبة على حدة. يُظهر تحذيراً بالـconsole فقط حالياً.
//   • "إعلان [نص]" فعلي بالكامل — بانر ملء شاشة مستقل (لا يمس broadcastMessages
//     الحالي ولا أي عنصر HTML موجود).
const ADMIN_FX_KEYWORDS = {
  freeze: ['تجميد'], flame: ['شعلة'], shield: ['درع'], crown: ['تاج'],
  spotlight: ['سبوتلايت'], random: ['عشوائي'], timeAdd: ['وقت+'], announce: ['إعلان']
};
const ADMIN_FREEZE_MS = 5000;

let adminFrozenUntil = new Map(); // key gameTag+':'+uid -> timestamp انتهاء التجميد
let adminFlameSet = new Set();    // key gameTag+':'+uid
let adminShieldSet = new Set();   // key gameTag+':'+uid — استهلاك لمرة وحدة
let adminCrownSet = new Set();    // key gameTag+':'+uid — بصري فقط

function adminFxKey(gameTag, uid) { return gameTag + ':' + uid; }
function isAdminFrozen(gameTag, uid) {
  const until = adminFrozenUntil.get(adminFxKey(gameTag, uid));
  return !!until && Date.now() < until;
}
function hasAdminFlame(gameTag, uid) { return adminFlameSet.has(adminFxKey(gameTag, uid)); }
function hasAdminShield(gameTag, uid) { return adminShieldSet.has(adminFxKey(gameTag, uid)); }
// نقطة ربط جاهزة: تُستدعى من منطق إقصاء أي لعبة (لو رُبطت لاحقاً يدوياً)
// لاستهلاك الدرع مرة وحدة بدل تنفيذ الإقصاء فعلياً.
function consumeAdminShield(gameTag, uid) {
  const key = adminFxKey(gameTag, uid);
  if (!adminShieldSet.has(key)) return false;
  adminShieldSet.delete(key);
  return true;
}

// يرجّع كائن مستخدم معروف من participantsMap الحالية للعبة (يفكّ غلاف نمط
// سنايبر {user, cell} تلقائياً)، أو كائن مبسّط لو ما لقاه (نفس قيد "منشن
// بدون بيانات كاملة" بأمر انعاش).
function adminResolveKnownUser(uid, participantsMap) {
  const entry = participantsMap && participantsMap.get ? participantsMap.get(uid) : null;
  const user = entry && entry.user ? entry.user : entry;
  if (user && user.uniqueId) return user;
  return { uniqueId: uid, nickname: adminDisplayNameFor(uid), avatar: '' };
}

// بطاقة عائمة عامة لكل أوامر الـfx — نفس كلاس .revival-flash/.revival-badge
// الموجود أصلاً (يستخدمه flashRevival)، فلا نحتاج أي CSS جديد. تظهر فقط
// بلوحة تحكم الستريمر مثل بقية أنيميشنات الموقع.
function showAdminFxOverlay(kind, nickname, extraText) {
  const themes = {
    freeze:    { icon: '❄️', color: '#7dd3fc', text: (nickname) + ' مجمّد إدارياً ' + (extraText || '') },
    flame:     { icon: '🔥', color: '#fb923c', text: (nickname) + ' — مضاعفة نقاط ×2 هالراوند!' },
    shield:    { icon: '🛡️', color: '#a3e635', text: (nickname) + ' محمي من الإقصاء القادم!' },
    crown:     { icon: '👑', color: '#f5d67f', text: (nickname) + ' لبس التاج!' },
    spotlight: { icon: '🎥', color: '#e879f9', text: (nickname) + ' بالسبوتلايت!' }
  };
  const t = themes[kind];
  if (!t) return;
  const el = document.createElement('div');
  el.className = 'revival-flash show';
  el.innerHTML = '<div class="revival-badge" style="border-color:' + t.color + ';box-shadow:0 0 24px 4px ' + t.color + '55;">' +
    '<span style="font-size:20px;margin-left:6px;">' + t.icon + '</span>' + esc(t.text) + '</div>';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}

// بانر "إعلان" ملء الشاشة — مستقل تماماً عن broadcastMessages الحالي (نظام
// مختلف موجّه لمشاهدي الموقع نفسه)، عنصر DOM جديد يُبنى بالكامل بالجافاسكربت
// بدون أي تعديل على HTML الحالي. بدون إيموجيز بواجهته الثابتة (حسب الطلب) —
// نص الأدمن نفسه يُعرض كما كُتب بالضبط.
function showAdminAnnounceBanner(text) {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(10,6,24,0.86);backdrop-filter:blur(6px);opacity:0;transition:opacity .35s ease;';
  el.innerHTML =
    '<div style="max-width:80%;padding:36px 48px;border-radius:18px;background:linear-gradient(160deg,#241245,#150a2e);border:1px solid rgba(245,214,127,0.5);box-shadow:0 0 60px rgba(139,92,246,0.35);text-align:center;">' +
      '<div style="font-size:13px;letter-spacing:2px;color:#f5d67f;margin-bottom:14px;">EHSMAHA</div>' +
      '<div style="font-size:26px;line-height:1.5;color:#fff;font-weight:700;">' + esc(text) + '</div>' +
    '</div>';
  document.body.appendChild(el);
  requestAnimationFrame(() => { el.style.opacity = '1'; });
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 400);
  }, 6000);
}

// النقطة المركزية لأوامر تجميد/شعلة/درع/تاج/سبوتلايت/عشوائي/وقت+/إعلان.
// bindings: { participantsMap?, addTimeFn?(seconds) }
function tryAdminFxCommand(gameTag, text, senderUser, bindings) {
  // فحص رخيص مبكر: لو مو أدمن كامل ولا عنده أي تفويض أمر فردي إطلاقاً،
  // تجاهل فوراً بدون أي مطابقة نصوص — نفس أداء الفحص القديم لغالبية
  // الرسائل (متابعين عاديين).
  if (!isAdminReviver(senderUser.uniqueId) && !adminHasAnyGrant(senderUser.uniqueId)) return false;
  const raw = adminSanitizeText(text).trim();
  if (!raw) return false;
  const normalized = normalize(raw);
  const participantsMap = bindings && bindings.participantsMap;

  // إعلان [نص] — لا يستهدف مشاركاً، متاح حتى بدون participantsMap.
  // ملاحظة: كل فرع هنا يتحقق من التفويض لهذا الأمر بالذات (isAdminAuthorizedFor)
  // بعد تأكيد تطابق الصيغة، مو قبلها — حساب مفوَّض لأمر واحد فقط لازم تمر
  // رسالته بأمر آخر كأنها رسالة شات عادية تماماً (return false، بدون أي أثر)،
  // تماماً متل أي متابع عادي، حتى لا تنكشف له أوامر ثانية غير مصرّح له فيها.
  for (const kw of ADMIN_FX_KEYWORDS.announce) {
    const isSelf = raw === kw;
    if (!isSelf && !adminStartsWithKeywordSpace(raw, kw)) continue;
    if (!isAdminAuthorizedFor(senderUser.uniqueId, 'announce')) return false;
    if (isSelf) return true; // بدون نص — تجاهل
    const msg = raw.slice(kw.length + 1);
    if (msg.trim()) showAdminAnnounceBanner(msg);
    return true;
  }

  // وقت+ — يستهدف عداد الراوند لا شخصاً.
  if (adminNormalizedEquals(normalized, ADMIN_FX_KEYWORDS.timeAdd)) {
    if (!isAdminAuthorizedFor(senderUser.uniqueId, 'timeAdd')) return false;
    if (bindings && typeof bindings.addTimeFn === 'function') bindings.addTimeFn(10);
    else console.warn('وقت+: غير مربوط بعداد لعبة "' + gameTag + '" حالياً.');
    return true;
  }

  // عشوائي — يختار مشاركاً حياً حالياً عشوائياً ويمنحه أحد تأثيرات: شعلة/درع/سبوتلايت.
  if (adminNormalizedEquals(normalized, ADMIN_FX_KEYWORDS.random)) {
    if (!isAdminAuthorizedFor(senderUser.uniqueId, 'random')) return false;
    if (!participantsMap || !participantsMap.size) { console.debug('🛠️ [عشوائي] ما فيه مشاركين حالياً بـ' + gameTag + '.'); return true; }
    const keys = Array.from(participantsMap.keys());
    const targetUid = keys[Math.floor(Math.random() * keys.length)];
    const targetUser = adminResolveKnownUser(targetUid, participantsMap);
    const pick = ['flame', 'shield', 'spotlight'][Math.floor(Math.random() * 3)];
    const key = adminFxKey(gameTag, targetUid);
    if (pick === 'flame') adminFlameSet.add(key);
    else if (pick === 'shield') adminShieldSet.add(key);
    showAdminFxOverlay(pick, targetUser.nickname || targetUid);
    return true;
  }

  // تجميد/شعلة/درع/تاج/سبوتلايت — تتطلب هدف (منشن @، أو نيكنيم/يوزرنيم
  // مباشر بدون @) + الهدف مشارك نشط حالياً.
  for (const kind of ['freeze', 'flame', 'shield', 'crown', 'spotlight']) {
    const matchedKw = ADMIN_FX_KEYWORDS[kind].find(kw => raw === kw || adminStartsWithKeywordSpace(raw, kw));
    if (!matchedKw) continue;
    if (!isAdminAuthorizedFor(senderUser.uniqueId, kind)) return false;
    const rest = raw === matchedKw ? '' : raw.slice(matchedKw.length + 1).trim();
    if (!rest) { console.debug('🛠️ [' + kind + '] ما فيه هدف بعد الكلمة المفتاحية:', JSON.stringify(raw)); return true; }
    const targetUid = adminResolveMentionUid(rest.replace(/^@/, ''));
    if (!participantsMap || !participantsMap.has(targetUid)) { console.debug('🛠️ [' + kind + '] "' + targetUid + '" مو مشارك نشط حالياً بـ' + gameTag + ' (participantsMap ما فيه هذا الـuniqueId).'); return true; }
    if (!adminCommandCooldownCheck(gameTag, kind, targetUid)) { console.debug('🛠️ [' + kind + '] سبام — تكرار سريع جداً لنفس الهدف.'); return true; }

    const targetUser = adminResolveKnownUser(targetUid, participantsMap);
    const key = adminFxKey(gameTag, targetUid);
    if (kind === 'freeze') {
      adminFrozenUntil.set(key, Date.now() + ADMIN_FREEZE_MS);
      showAdminFxOverlay('freeze', targetUser.nickname || targetUid, (ADMIN_FREEZE_MS / 1000) + ' ثوانٍ');
    } else if (kind === 'flame') {
      adminFlameSet.add(key);
      showAdminFxOverlay('flame', targetUser.nickname || targetUid);
    } else if (kind === 'shield') {
      adminShieldSet.add(key);
      showAdminFxOverlay('shield', targetUser.nickname || targetUid);
    } else if (kind === 'crown') {
      adminCrownSet.add(key);
      showAdminFxOverlay('crown', targetUser.nickname || targetUid);
    } else if (kind === 'spotlight') {
      showAdminFxOverlay('spotlight', targetUser.nickname || targetUid);
    }
    return true;
  }

  return false;
}

// ==================== تفويض أوامر فردية لحسابات أخرى ("اضافة"/"إزالة") ====================
// حصراً لـADMIN_REVIVE_USERNAMES (نفس تقييد كل شيء بهذا القسم) — يسمحان
// لهذين الحسابين فقط بمنح/سحب صلاحية استخدام أمر واحد محدد (وليس كل
// الأوامر) لأي حساب تيك توك ثالث، عبر الشات مباشرة:
//   "اضافة @username اسم_الأمر"  → username يصير يقدر يستخدم "اسم_الأمر"
//                                  فقط (بأي لعبة فيها هذا الأمر أصلاً).
//   "إزالة @username اسم_الأمر"  → يسحب نفس الصلاحية، يرجع ما يقدر يستخدمه.
// "اسم_الأمر" أي مرادف من مرادفات أي أمر موجود أصلاً (انعاش/احياء/دخول/
// تجميد/شعلة/درع/تاج/سبوتلايت/عشوائي/وقت+/إعلان) — بدون سلسلة تفويض: حساب
// مُفوَّض لأمر واحد ما يقدر يفوّض غيره أبداً، فقط الحسابان المبرمجان أصلاً.
const ADMIN_GRANT_KEYWORDS = ['اضافة'];
const ADMIN_REVOKE_KEYWORDS = ['إزالة', 'ازالة']; // الصيغتان (بهمزة وبدونها) لأن الكتابة الحرفية هنا لا تمر بـnormalize()

// كل مجموعة تربط اسم الأمر (كل مرادفاته) بمفتاحه الداخلي — نفس مصفوفات
// المرادفات المستخدمة أصلاً بكل أمر، بدل تكرارها بمكان ثانٍ.
const ADMIN_COMMAND_NAME_GROUPS = {
  revive: ADMIN_REVIVE_KEYWORDS,
  join: ADMIN_JOIN_KEYWORDS,
  freeze: ADMIN_FX_KEYWORDS.freeze,
  flame: ADMIN_FX_KEYWORDS.flame,
  shield: ADMIN_FX_KEYWORDS.shield,
  crown: ADMIN_FX_KEYWORDS.crown,
  spotlight: ADMIN_FX_KEYWORDS.spotlight,
  random: ADMIN_FX_KEYWORDS.random,
  timeAdd: ADMIN_FX_KEYWORDS.timeAdd,
  announce: ADMIN_FX_KEYWORDS.announce,
};

function adminResolveCommandKey(text) {
  const n = normalize((text || '').trim());
  if (!n) return null;
  for (const key of Object.keys(ADMIN_COMMAND_NAME_GROUPS)) {
    if (ADMIN_COMMAND_NAME_GROUPS[key].some(kw => normalize(kw) === n)) return key;
  }
  return null;
}

// خريطة التفويضات الحية — 'commandKey:uid' — مصدرها الأساسي والدائم
// localStorage بهذا الجهاز/المتصفح (يضمن بقاءها للأبد حتى مع الريفرش أو
// انتهاء الراوند أو حتى لو فشلت الكتابة بفَيرستور لأي سبب — تسجيل دخول
// غير مكتمل، صلاحيات، انقطاع شبكة وقت الأمر...)، مع مزامنة أفضل-جهد مع
// Firestore (مستمع حي، نفس نمط devSpecialSet/devSpecialFabBoot الموجود
// أصلاً) لمّا تكون متاحة، عشان تظهر التفويضات على أجهزة/جلسات أخرى كذلك.
const ADMIN_GRANTS_LOCAL_KEY = 'ehsmaha_adminCommandGrants_v1';
function adminGrantsLoadLocal() {
  try {
    const raw = JSON.parse(localStorage.getItem(ADMIN_GRANTS_LOCAL_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch (e) { return []; }
}
function adminGrantsSaveLocal(set) {
  try { localStorage.setItem(ADMIN_GRANTS_LOCAL_KEY, JSON.stringify(Array.from(set))); } catch (e) {}
}
let adminCommandGrantsSet = new Set(adminGrantsLoadLocal());
let adminCommandGrantsListenerStarted = false;
function adminCommandGrantsBoot() {
  if (!fb || adminCommandGrantsListenerStarted) return;
  adminCommandGrantsListenerStarted = true;
  fb.onSnapshot(fb.collection(fb.db, 'adminCommandGrants'), (snap) => {
    const next = new Set();
    snap.forEach(d => {
      const data = d.data() || {};
      if (data.commandKey && data.uniqueId) next.add(data.commandKey + ':' + data.uniqueId);
    });
    // دمج مع المحفوظ محلياً — أي تفويض موجود بهذا الجهاز يبقى فعّالاً حتى
    // لو غاب من فَيرستور (لم تُقرأ بعد، أو فشلت كتابته أصلاً).
    adminGrantsLoadLocal().forEach(e => next.add(e));
    adminCommandGrantsSet = next;
    adminGrantsSaveLocal(adminCommandGrantsSet);
  }, (err) => { console.warn('🛠️ تعذّرت مزامنة تفويضات الأوامر مع فَيرستور — تبقى التفويضات المحفوظة محلياً بهذا المتصفح فعّالة:', err && err.message); });
}

function isAdminGrantedCommand(uniqueId, commandKey) {
  return adminCommandGrantsSet.has(commandKey + ':' + adminCleanUsername(uniqueId));
}

// هل عند هذا الحساب أي تفويض أمر فردي إطلاقاً (بغض النظر عن أيّه)؟ فحص
// رخيص مستخدَم فقط كفلترة مبكرة بـtryAdminFxCommand (المجموعة متوقّع حجمها
// صغيراً جداً — عدد قليل من التفويضات الحية على الأكثر).
function adminHasAnyGrant(uniqueId) {
  const clean = adminCleanUsername(uniqueId);
  const suffix = ':' + clean;
  for (const entry of adminCommandGrantsSet) { if (entry.endsWith(suffix)) return true; }
  return false;
}

// نقطة الفحص الموحّدة لأي أمر فردي: أدمن كامل (ADMIN_REVIVE_USERNAMES) أو
// مفوَّض تحديداً لهذا الأمر بالذات.
function isAdminAuthorizedFor(uniqueId, commandKey) {
  return isAdminReviver(uniqueId) || isAdminGrantedCommand(uniqueId, commandKey);
}

function adminGrantCommandPermission(uniqueIdLower, commandKey, grantedByClean) {
  adminCommandGrantsSet.add(commandKey + ':' + uniqueIdLower); // فوري محلياً
  adminGrantsSaveLocal(adminCommandGrantsSet); // دائم بهذا المتصفح — لا يعتمد على فَيرستور
  if (!fb) return;
  try {
    fb.setDoc(fb.doc(fb.db, 'adminCommandGrants', commandKey + '_' + uniqueIdLower), {
      commandKey, uniqueId: uniqueIdLower, grantedBy: grantedByClean, grantedAt: fb.serverTimestamp()
    }).catch((err) => { console.warn('🛠️ فشلت مزامنة "اضافة أمر" مع فَيرستور (يبقى محفوظاً بهذا المتصفح فقط):', err && err.message); });
  } catch (e) { /* best-effort — التحديث المحلي أعلاه يبقى فعّالاً للأبد بهذا المتصفح حتى لو فشلت الكتابة */ }
}

function adminRevokeCommandPermission(uniqueIdLower, commandKey) {
  adminCommandGrantsSet.delete(commandKey + ':' + uniqueIdLower); // فوري محلياً
  adminGrantsSaveLocal(adminCommandGrantsSet); // دائم بهذا المتصفح — لا يعتمد على فَيرستور
  if (!fb) return;
  try {
    fb.deleteDoc(fb.doc(fb.db, 'adminCommandGrants', commandKey + '_' + uniqueIdLower)).catch((err) => { console.warn('🛠️ فشلت مزامنة "إزالة أمر" مع فَيرستور (أُزيل محلياً بهذا المتصفح على الأقل):', err && err.message); });
  } catch (e) { /* best-effort */ }
}

// يحلل "اضافة @user اسم_الأمر" أو "إزالة/ازالة @user اسم_الأمر" — يرجّع
// {mode, handle, commandKey} أو null. لازم منشن صريح واسم أمر معروف، وإلا
// null (تجاهل بصمت — نفس مبدأ كل الأوامر الأخرى).
// المنشن واسم الأمر ممكن يجيان بأي ترتيب ("اضافة @user انعاش" أو "اضافة
// انعاش @user") — منتقي المنشن بتيك توك أحياناً يضيف المنشن آخر الجملة
// بدل أولها مباشرة بعد الكلمة المفتاحية، فنبحث عن المنشن بأي موضع بالنص
// المتبقي بدل افتراض أنه أول شيء بعد الكلمة المفتاحية مباشرة.
function parseAdminGrantCommand(rawText) {
  const raw = adminSanitizeText(rawText).trim();
  if (!raw) return null;

  let mode = null, matchedKw = null;
  for (const kw of ADMIN_GRANT_KEYWORDS) {
    if (adminStartsWithKeywordSpace(raw, kw)) { mode = 'grant'; matchedKw = kw; break; }
  }
  if (!mode) {
    for (const kw of ADMIN_REVOKE_KEYWORDS) {
      if (adminStartsWithKeywordSpace(raw, kw)) { mode = 'revoke'; matchedKw = kw; break; }
    }
  }
  if (!mode) return null;

  const rest = raw.slice(matchedKw.length + 1).trim();
  if (!rest) { console.debug('🛠️ [اضافة/إزالة] ما فيه شي بعد الكلمة المفتاحية:', JSON.stringify(raw)); return null; }
  // نبحث عن أي كلمة بالنص تطابق اسم أمر معروف (بأي ترتيب — "اضافة @user
  // انعاش" أو "اضافة انعاش @user")؛ باقي الكلمات (بأي ترتيب، مع أو بدون
  // @) هي الهدف (يوزرنيم أو نيكنيم، حتى لو كان بعدة كلمات).
  const tokens = rest.split(/\s+/);
  let commandKey = null, targetTokens = null;
  for (let i = 0; i < tokens.length; i++) {
    const key = adminResolveCommandKey(tokens[i]);
    if (key) { commandKey = key; targetTokens = tokens.slice(0, i).concat(tokens.slice(i + 1)); break; }
  }
  if (!commandKey) { console.debug('🛠️ [اضافة/إزالة] ما لقيت اسم أمر معروف بالنص:', JSON.stringify(raw)); return null; }
  const targetText = targetTokens.join(' ').trim();
  if (!targetText) { console.debug('🛠️ [اضافة/إزالة] ما فيه هدف (يوزر/نيكنيم) بالنص:', JSON.stringify(raw)); return null; }
  const handle = adminResolveMentionUid(targetText.replace(/^@/, ''));

  return { mode, handle, commandKey };
}

// اسم عرض عربي مختصر لكل مفتاح أمر داخلي — يُستخدم فقط بنص توست التأكيد.
function adminCommandDisplayName(commandKey) {
  const group = ADMIN_COMMAND_NAME_GROUPS[commandKey];
  return (group && group[0]) || commandKey;
}

// حصراً لـADMIN_REVIVE_USERNAMES الكاملين — حساب مفوَّض لأمر واحد لا يقدر
// يستخدم "اضافة"/"إزالة" إطلاقاً، حتى لو كان مفوَّضاً لأمر اسمه نفسه بالصدفة.
// يظهر توست تأكيد بلوحة تحكم الستريمر (نفس جهاز الأدمن لو كان هو المشغّل)
// عند نجاح التنفيذ فعلياً — حسب طلب المالك، عشان يتأكد إن الأمر نُفّذ.
function tryAdminGrantCommand(senderUser, text) {
  if (!isAdminReviver(senderUser.uniqueId)) return false;
  const parsed = parseAdminGrantCommand(text);
  if (!parsed) return false;
  const byClean = adminCleanUsername(senderUser.uniqueId);
  const label = adminCommandDisplayName(parsed.commandKey);
  if (parsed.mode === 'grant') {
    adminGrantCommandPermission(parsed.handle, parsed.commandKey, byClean);
    toast('✅ تم اضافة أمر "' + label + '" لـ @' + parsed.handle);
  } else {
    adminRevokeCommandPermission(parsed.handle, parsed.commandKey);
    toast('🗑️ تم إزالة أمر "' + label + '" من @' + parsed.handle);
  }
  return true;
}

// ==================== نقطة الربط الموحّدة (تُستدعى من كل لعبة) ====================
// دالة واحدة تُستدعى بكل معالج WebcastChatMessage بالـ23 لعبة، بدل تكرار
// استدعاء 3-4 دوال منفصلة بكل مكان. ترجع true لو لازم نوقف باقي معالجة
// الرسالة (أمر إداري نُفّذ، أو المرسل مجمّد إدارياً حالياً).
// bindings المتوقعة (حسب اللعبة): { participantsMap, joinFn, chooseSlotFn?,
//   eliminatedSet?, isParticipant?, statusCheckFn?, reviveFn?, addTimeFn? }
function handleAdminChatCommand(gameTag, text, senderUser, bindings) {
  if (isAdminFrozen(gameTag, senderUser.uniqueId)) return true; // مجمّد إدارياً — تجاهل كامل الرسالة
  if (tryAdminGrantCommand(senderUser, text)) return true;
  if (tryAdminFxCommand(gameTag, text, senderUser, bindings)) return true;
  if (bindings.eliminatedSet && tryAdminReviveCommand(gameTag, text, senderUser, bindings)) return true;
  if (tryAdminJoinCommand(gameTag, text, senderUser, bindings)) return true;
  // تشخيص فقط — ما يظهر أبداً لأي متابع عادي (لا يصل بحال إلا لو المرسل
  // من الحسابين المصرّح لهما أصلاً، ويطبع بـconsole المتصفح فقط، مو بالشات).
  // يساعد بتشخيص أي حالة نص غير متوقعة (مسافة نادرة، رمز @ مختلف...) ما زالت
  // تفشل رغم إصلاح مشكلة المسافة غير القاطعة (NBSP) بعد الكلمة المفتاحية.
  if (isAdminReviver(senderUser.uniqueId)) {
    console.debug('🛠️ أمر إداري لم يُنفَّذ (' + gameTag + '): ' + JSON.stringify(text));
  }
  return false;
}

// chooseSlotFn الخاصة بالقناص لأمر "دخول" الإداري — نفس منطق اختيار أول خانة
// فاضية المستخدم أصلاً بالإنعاش عبر الهدايا (sniperHandleGift).
function sniperAdminChooseSlot(user) {
  sniperJoinParticipant(user, null);
  if (!sniperParticipants.has(user.uniqueId)) return false; // رُفض الانضمام (مثلاً مطرود بالراوند)
  for (let i = 1; i <= SNIPER_GRID_SIZE; i++) {
    if (sniperCells[i].length < sniperCellCapacity) { sniperChooseCell(user, i); return true; }
  }
  return false; // انضم كمشارك لكن ما فيه خانة فاضية بالشبكة حالياً
}

// goSetupFindball / launchFindball: الآن في findball3d-integration.js (واجهة 3D جديدة)

function findballSetStatus(type, msg) {
  const el = document.getElementById('findball-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== DASHBOARD INIT ====================
function initFindballDashboard() {
  document.getElementById('findball-live-user').textContent = strongestStreamerBadgePrefix(findballUser) + '@' + findballUser;
  document.getElementById('findball-kw-show').textContent = findballKeyword;
  document.getElementById('findball-p-count').textContent = '0';
  document.getElementById('findball-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('findball-chat-list').innerHTML = '';
  document.getElementById('findball-participants-box').style.display = 'flex';
  document.getElementById('findball-round-bar').style.display = 'none';
  document.getElementById('findball-timer-box').style.display = 'none';
  document.getElementById('findball-cups').innerHTML = '';
  document.getElementById('findball-results-overlay').classList.remove('show');
  findballClearGuessTimer();
  findballParticipants.clear();
  findballPendingFollowers.clear();
  findballKickedDuringRound.clear();
  findballGuesses.clear();
  findballGuessedUids.clear();
  findballEliminatedHistory.clear();
  findballRevivalCounts.clear();
  findballBallCup = null;
  findballLastWinningSlot = null;
  findballRoundNum = 0;
  findballShuffling = false;
  findballRunId++;
  findballGameStatus = 'waiting';
  findballConnectedOnce = false;
  findballSetGameStatus('waiting');
  findballSetDot('connecting');
}

// ==================== WEBSOCKET ====================
function connectFindballKick() {
  if (findballReconnectTimer) { clearTimeout(findballReconnectTimer); findballReconnectTimer = null; }
  if (findballWs) { try { findballWs.close(1000); } catch(e){} findballWs = null; }
  findballSetDot('connecting');
  const kickUser = (document.getElementById('findball-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); findballSetDot('off'); return; }
  findballWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; findballHandleEvent(evt); },
    () => { findballSetDot('on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      findballSetDot('off');
      if (gamePlatform['findball'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      findballReconnectAttempts++;
      if (findballReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      findballReconnectTimer = setTimeout(connectFindballKick, 4000);
    }
  );
}

function connectFindballYouTube() {
  if (findballReconnectTimer) { clearTimeout(findballReconnectTimer); findballReconnectTimer = null; }
  if (findballWs) { try { findballWs.close(1000); } catch(e){} findballWs = null; }
  findballSetDot('connecting');
  const ytUser = (document.getElementById('findball-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); findballSetDot('off'); return; }
  findballWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; findballHandleEvent(evt); },
    () => { findballSetDot('on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      findballSetDot('off');
      if (gamePlatform['findball'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      findballReconnectAttempts++;
      if (findballReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      findballReconnectTimer = setTimeout(connectFindballYouTube, 6000);
    }
  );
}

function connectFindballTwitch() {
  if (findballReconnectTimer) { clearTimeout(findballReconnectTimer); findballReconnectTimer = null; }
  if (findballWs) { try { findballWs.close(1000); } catch(e){} findballWs = null; }
  findballSetDot('connecting');
  findballWs = twitchOpenIRC(findballUser,
    (displayName, uniqueId, message) => findballHandleEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { findballSetDot('on'); toast('✅ متصل بشات تويتش: ' + findballUser); },
    (e) => {
      findballSetDot('off');
      if (gamePlatform['findball'] !== 'twitch') return;
      findballReconnectAttempts++;
      if (findballReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      findballReconnectTimer = setTimeout(connectFindballTwitch, 4000);
    }
  );
}

function connectFindballTikTok() {
  if (gamePlatform['findball'] === 'twitch') { connectFindballTwitch(); return; }
  if (gamePlatform['findball'] === 'kick') { connectFindballKick(); return; }
  if (gamePlatform['findball'] === 'youtube') { connectFindballYouTube(); return; }
  findballDisconnectWS();
  findballSetDot('connecting');
  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const findballWsStatus = tiktokGameBridgeStatusHandler(findballSetDot, findballUser, toast);
  let findballWsSock = null;
  findballWsSock = findballWs = tiktokOpenWS(findballUser, '',
    (d) => {
      if (d && d.type === 'bridge_status') { findballWsStatus(d); return; }
      findballHandleEvent(d);
    },
    () => { findballSetDot('on'); findballReconnectAttempts = 0; connectFindballTikTok._notLiveTries = 0; if (!findballConnectedOnce) { toast('✅ متصل ببث @' + findballUser); findballConnectedOnce = true; } },
    (e) => {
      if (!findballWsSock || findballWs !== findballWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { findballSetDot('off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      findballSetDot('off');
      if (e.code === 4404) {
        connectFindballTikTok._notLiveTries = (connectFindballTikTok._notLiveTries || 0) + 1;
        if (connectFindballTikTok._notLiveTries <= 3) { findballReconnectTimer = setTimeout(connectFindballTikTok, 4000 * connectFindballTikTok._notLiveTries); return; }
        connectFindballTikTok._notLiveTries = 0;
        toast('⚠️ الحساب @' + findballUser + ' مو شغال بث الآن');
      }
      else if (e.code === 4400) toast('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (e.code === 1000 || e.code === 4005) toast('📴 البث انتهى');
      else if (findballGameStatus !== 'finished' && findballReconnectAttempts < 10) {
        findballReconnectAttempts++;
        toast('🔄 الاتصال انقطع، إعادة المحاولة...');
        findballReconnectTimer = setTimeout(connectFindballTikTok, 5000);
      }
    });
  if (!findballWsSock) { toast('❌ فشل الاتصال'); findballSetDot('off'); return; }
}

function findballDisconnectWS() {
  if (findballReconnectTimer) { clearTimeout(findballReconnectTimer); findballReconnectTimer = null; }
  if (findballWs) { try { findballWs.close(1000); } catch(e){} findballWs = null; }
}

// ==================== EVENT HANDLER ====================
function findballHandleEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('findball', text, user, {
        participantsMap: findballParticipants,
        joinFn: findballJoinParticipant,
        eliminatedSet: findballEliminatedHistory,
        isParticipant: (uid) => findballParticipants.has(uid),
        statusCheckFn: () => findballGameStatus !== 'finished' && findballGameStatus !== 'waiting',
        reviveFn: (u) => setTimeout(() => findballJoinParticipant(Object.assign({}, u, { isFollower: true })), 3000)
      })) return;
      findballAddChatMsg(user, text);

      if (findballGameStatus === 'waiting') {
        if (joinTextMatches(text, findballKeyword, 'findball', user)) findballJoinParticipant(user);
        return;
      }

      if (findballGameStatus === 'guessing') findballProcessGuess(user, text);
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (findballPendingFollowers.has(user.uniqueId)) {
        findballPendingFollowers.delete(user.uniqueId);
        findballJoinParticipant(user);
      }
    }
    // Gift events — WebcastGiftMessage as normalized by the bridge server (buildTikTokGift). Field names
    // (giftId/repeatCount/diamondCount) follow TikTok-Live-Connector's
    // documented payload; verify against a live gift once connected, since
    // no other game in this codebase ingests gift events yet.
    if (type === 'WebcastGiftMessage' || type === 'gift') {
      const user = extractUser(msg);
      const giftName = msg.giftName || msg.gift?.name || msg.data?.giftName || 'هدية';
      const diamondCount = Number(msg.diamondCount || msg.gift?.diamond_count || msg.data?.diamondCount || 0) || 0;
      const repeatCount = Number(msg.repeatCount || msg.data?.repeatCount || 1) || 1;
      findballHandleGift(user, giftName, diamondCount * repeatCount);
    }
  });
}

// ==================== PARTICIPANTS ====================
function findballJoinParticipant(user) {
  if (findballParticipants.has(user.uniqueId)) return;
  if (findballKickedDuringRound.has(user.uniqueId)) return;
  if (!followGateAllows('findball', user)) {
    findballPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل اللعبة!');
    return;
  }
  findballParticipants.set(user.uniqueId, user);
  document.getElementById('findball-p-count').textContent = findballParticipants.size;
  announceDeveloperJoinIfApplicable(user);

  const container = document.getElementById('findball-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();

  const tag = buildParticipantChip(user, findballParticipants.size, 'findballtag-' + user.uniqueId);
  container.appendChild(tag);

  if (findballGameStatus === 'hiding' || findballGameStatus === 'shuffling' || findballGameStatus === 'guessing') {
    toastFast('👤 ' + user.nickname + ' انضم — بينتظر الجولة الجاية');
  } else {
    toast('👤 ' + user.nickname + ' انضم!');
  }
  liveRoundsMirror('findball', findballParticipants);
}

function findballRemoveParticipant(uniqueId) {
  if (!findballParticipants.has(uniqueId)) return;
  findballParticipants.delete(uniqueId);
  findballGuessedUids.delete(uniqueId);
  findballGuesses.delete(uniqueId);
  document.getElementById('findball-p-count').textContent = findballParticipants.size;
  const tag = document.getElementById('findballtag-' + uniqueId);
  if (tag) tag.remove();
  liveRoundsMirror('findball', findballParticipants);
}

function findballKickParticipant(uniqueId) {
  const __u = findballParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (findballGameStatus !== 'waiting') findballKickedDuringRound.add(uniqueId);
  findballRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function findballOpenKickModal() {
  kickModalOpen('findball', findballParticipants, findballKickParticipant);
}

function findballForceWin(user) {
  if (findballGameStatus === 'finished') return;
  findballGameStatus = 'finished';
  findballSetGameStatus('finished');
  findballShowWinner(user);
}

const findballLiveCommandHandlers = {
  join(payload) {
    findballJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    findballRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = findballParticipants.get(payload.uniqueId);
    if (!user) return;
    findballForceWin(user);
  },
  forceWinSelf(payload) {
    let user = findballParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      findballJoinParticipant(user);
      user = findballParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    if (findballGameStatus === 'hiding' || findballGameStatus === 'shuffling' || findballGameStatus === 'guessing') {
      toast('⚠️ انضممت للتو وسط جولة شغّالة — بتشارك بالجولة الجاية، جرّب "فوزني" بعدها');
      return;
    }
    findballForceWin(user);
  }
};

// ==================== ROUND START (manual, moderator-clicked) ====================
function findballStartRoundClick() {
  if (isGamePausedForRevival('findball')) { toast('⏸️ الجولة متوقفة مؤقتاً بسبب إنعاش لاعب...'); return; } // الجولة مجمّدة أثناء أنيميشن الإنعاش
  if (findballGameStatus !== 'waiting' && findballGameStatus !== 'finished-round') return;
  if (findballRoundNum === 0 && findballParticipants.size < 2) { toast('⚠️ لازم شخصان على الأقل قبل بدء الجولة'); return; }

  FINDBALL_SHUFFLE_MIN_MS = modGetSetting('findball', 'shuffleMinMs', 6000);
  FINDBALL_SHUFFLE_SPEEDUP_PERCENT = modGetSetting('findball', 'shuffleSpeedupPercent', 15);
  FINDBALL_SHUFFLE_FLOOR_MS = modGetSetting('findball', 'shuffleMinFloorMs', 1800);
  FINDBALL_SWAP_COUNT = modGetSetting('findball', 'swapCount', 6);
  findballRevivalEnabled = modGetSetting('findball', 'revivalEnabled', true);
  findballRevivalMaxUses = modGetSetting('findball', 'revivalMaxUses', 2);
  findballGuessTimerEnabled = modGetSetting('findball', 'guessTimerEnabled', true);
  FINDBALL_GUESS_TIMER_SECONDS = modGetSetting('findball', 'guessTimerSeconds', 10);

  if (findballRoundNum === 0) findballShield.clear();
  findballRoundNum++;
  document.getElementById('findball-participants-box').style.display = 'none';
  document.getElementById('findball-round-bar').style.display = 'flex';
  document.getElementById('findball-round-num').textContent = findballRoundNum;
  document.getElementById('findball-round-survivors').textContent = findballParticipants.size;
  document.getElementById('findball-results-overlay').classList.remove('show');
  document.getElementById('findball-btn-round').disabled = true;

  findballGameStatus = 'hiding';
  findballSetGameStatus('hiding');
  contestNoteRoundStarted('findball');
  findballBuildCups();
  findballHideBall();
}

// ==================== BUILD CUPS DOM ====================
// Cups are identified by a stable internal id (data-cup) that never changes,
// but the NUMBER shown on each cup reflects its current left-to-right SLOT
// (1/2/3) — recomputed every time cups move. This is what makes the shuffle
// meaningful: a viewer can't just "follow cup 2" by identity, because the
// digit itself moves to whichever cup is currently in that slot. Guessing
// and resolution are done entirely in terms of slot number, not cup id.
let findballSlotOfCup = {};   // cupId -> current slot (1/2/3)
let findballCupInSlot = {};   // slot (1/2/3) -> current cupId

function findballBuildCups() {
  findballSlotOfCup = { a: 1, b: 2, c: 3 };
  findballCupInSlot = { 1: 'a', 2: 'b', 3: 'c' };
  const wrap = document.getElementById('findball-cups');
  wrap.innerHTML = ['a', 'b', 'c'].map(cupId => `
    <div class="findball-cup" id="findball-cup-${cupId}" data-cup="${cupId}" style="left:${FINDBALL_CUP_LEFT_PCT[findballSlotOfCup[cupId]]}%">
      <div class="findball-ball" id="findball-ball-${cupId}"></div>
      <div class="findball-cup-body"><div class="findball-cup-num" id="findball-cup-num-${cupId}">${findballSlotOfCup[cupId]}</div></div>
    </div>
  `).join('');
}

function findballRedrawNumbers() {
  ['a', 'b', 'c'].forEach(cupId => {
    document.getElementById('findball-cup-num-' + cupId).textContent = findballSlotOfCup[cupId];
  });
}

// ==================== HIDE BALL (lift chosen cup, place ball, lower cup) ====================
// Picking the hide-slot at random here does NOT guarantee the final revealed
// slot avoids a repeat — the shuffle afterward can land the same cup right
// back on the same slot by pure chance. The actual no-repeat guarantee is
// enforced in findballShuffle() below, against the previous round's REVEALED
// slot (findballLastWinningSlot), which is what the player actually sees.
function findballHideBall() {
  const run = ++findballRunId;
  const hiddenSlot = 1 + Math.floor(Math.random() * 3);
  const cupId = findballCupInSlot[hiddenSlot];
  const cupEl = document.getElementById('findball-cup-' + cupId);
  const ballEl = document.getElementById('findball-ball-' + cupId);

  cupEl.classList.add('lifted');
  setTimeout(() => {
    if (run !== findballRunId) return;
    ballEl.classList.add('show');
    setTimeout(() => {
      if (run !== findballRunId) return;
      cupEl.classList.remove('lifted');
      setTimeout(() => {
        if (run !== findballRunId) return;
        ballEl.classList.remove('show');
        findballGameStatus = 'shuffling';
        findballSetGameStatus('shuffling');
        // The ball travels WITH its cup during the shuffle — track by cup id,
        // not slot, and only translate back to a slot number once cups stop.
        findballShuffle(cupId);
      }, 500);
    }, 700);
  }, 500);
}

// ==================== SHUFFLE (accelerates every round; numbers hidden while moving) ====================
function findballShuffle(ballCupId) {
  if (findballShuffling) return;
  findballShuffling = true;

  // Speed ramps up every round and swap count grows too, so later rounds are
  // both faster per-swap AND have more swaps — meaningfully harder each time,
  // floored so it never becomes literally unwinnable.
  const speedupFactor = Math.pow(1 - (FINDBALL_SHUFFLE_SPEEDUP_PERCENT / 100), Math.max(0, findballRoundNum - 1));
  const totalDuration = Math.max(FINDBALL_SHUFFLE_FLOOR_MS, FINDBALL_SHUFFLE_MIN_MS * speedupFactor);
  const swaps = FINDBALL_SWAP_COUNT + Math.min(6, findballRoundNum - 1);
  const stepMs = Math.max(180, totalDuration / swaps);

  ['a', 'b', 'c'].forEach(cupId => document.getElementById('findball-cup-' + cupId).classList.add('shuffling'));

  let step = 0;
  const run = findballRunId;
  function doSwap() {
    if (run !== findballRunId) return; // جولة قديمة أُلغيت بريست/خروج
    step++;
    const cupIds = ['a', 'b', 'c'];
    const cupA = cupIds[Math.floor(Math.random() * 3)];
    let cupB = cupIds[Math.floor(Math.random() * 3)];
    while (cupB === cupA) cupB = cupIds[Math.floor(Math.random() * 3)];

    const slotA = findballSlotOfCup[cupA], slotB = findballSlotOfCup[cupB];
    findballSlotOfCup[cupA] = slotB; findballSlotOfCup[cupB] = slotA;
    findballCupInSlot[slotA] = cupB; findballCupInSlot[slotB] = cupA;
    document.getElementById('findball-cup-' + cupA).style.left = FINDBALL_CUP_LEFT_PCT[slotB] + '%';
    document.getElementById('findball-cup-' + cupB).style.left = FINDBALL_CUP_LEFT_PCT[slotA] + '%';

    if (step < swaps) {
      setTimeout(doSwap, stepMs);
    } else {
      // If the ball's final slot happens to match last round's revealed slot,
      // do one more silent swap (no extra animation delay) so the number the
      // player actually sees on screen never repeats back-to-back — this is
      // the guarantee that matters, checked against the real outcome instead
      // of a pre-shuffle guess that the shuffle could still undo by chance.
      let finalSlot = findballSlotOfCup[ballCupId];
      if (finalSlot === findballLastWinningSlot) {
        const otherCupIds = ['a', 'b', 'c'].filter(id => id !== ballCupId);
        const swapPartner = otherCupIds[Math.floor(Math.random() * otherCupIds.length)];
        const slotBall = findballSlotOfCup[ballCupId], slotPartner = findballSlotOfCup[swapPartner];
        findballSlotOfCup[ballCupId] = slotPartner; findballSlotOfCup[swapPartner] = slotBall;
        findballCupInSlot[slotBall] = swapPartner; findballCupInSlot[slotPartner] = ballCupId;
        document.getElementById('findball-cup-' + ballCupId).style.left = FINDBALL_CUP_LEFT_PCT[slotPartner] + '%';
        document.getElementById('findball-cup-' + swapPartner).style.left = FINDBALL_CUP_LEFT_PCT[slotBall] + '%';
        finalSlot = findballSlotOfCup[ballCupId];
      }

      ['a', 'b', 'c'].forEach(cupId => document.getElementById('findball-cup-' + cupId).classList.remove('shuffling'));
      // Cups have stopped: reveal numbers again, now sorted 1/2/3 by final
      // left-to-right position (findballSlotOfCup IS that sorted mapping).
      findballRedrawNumbers();
      // The winning SLOT is wherever the ball's cup ended up — this is the
      // number the player must guess, matching what they see on screen.
      findballBallCup = finalSlot;
      findballLastWinningSlot = finalSlot;
      findballShuffling = false;
      findballOpenGuessing();
    }
  }
  setTimeout(doSwap, stepMs);
}

// ==================== OPEN GUESSING WINDOW ====================
function findballOpenGuessing() {
  findballGuesses.clear();
  findballGuessedUids.clear();
  findballKickedDuringRound.clear();
  ['a', 'b', 'c'].forEach(cupId => document.getElementById('findball-cup-' + cupId).classList.add('guessable'));
  findballGameStatus = 'guessing';
  findballSetGameStatus('guessing');
  if (findballGuessTimerEnabled) {
    findballStartGuessTimer();
    toast('🥤 خمّنوا رقم الكوب اللي فيه الكورة! عندكم ' + FINDBALL_GUESS_TIMER_SECONDS + ' ثانية');
  } else {
    document.getElementById('findball-timer-box').style.display = 'none';
    toast('🥤 خمّنوا رقم الكوب اللي فيه الكورة بالشات بسرعة!');
  }
}

// وقت محدد للتخمين (مود إضافي يتحكم فيه الستريمر من لوحة المشرفين) — إذا خلص
// الوقت وفيه مشاركون ما خمّنوا بعد، findballRevealBall() تُستدعى فوراً؛
// findballResolveRound() أصلاً تعامل "ما فيه تخمين" كخطأ فتُقصي هذولاء تلقائياً
// بدون أي تعديل إضافي بمنطق الإقصاء نفسه.
function findballClearGuessTimer() {
  if (findballGuessTimerInterval) { clearInterval(findballGuessTimerInterval); findballGuessTimerInterval = null; }
}

function findballStartGuessTimer() {
  findballClearGuessTimer();
  findballGuessTimeLeft = FINDBALL_GUESS_TIMER_SECONDS;
  const box = document.getElementById('findball-timer-box');
  const num = document.getElementById('findball-timer-num');
  box.style.display = 'block';
  box.classList.remove('danger');
  num.textContent = findballGuessTimeLeft;
  findballGuessTimerInterval = setInterval(() => {
    if (isGamePausedForRevival('findball')) return; // الجولة مجمّدة أثناء أنيميشن الإنعاش
    findballGuessTimeLeft--;
    num.textContent = findballGuessTimeLeft;
    if (findballGuessTimeLeft <= 3) box.classList.add('danger');
    if (findballGuessTimeLeft <= 0) {
      findballClearGuessTimer();
      if (findballGameStatus === 'guessing') findballRevealBall();
    }
  }, 1000);
}

// ==================== PROCESS GUESS (chat command) ====================
// Modeled on chairsProcessClaim()'s parse/validate/dispatch shape. Guess is a
// slot number (1/2/3, left-to-right as currently displayed), matched against
// findballBallCup which is also a slot number set at shuffle-stop time.
function findballProcessGuess(user, text) {
  if (isGamePausedForRevival('findball')) return; // الجولة مجمّدة أثناء أنيميشن الإنعاش
  if (findballGameStatus !== 'guessing') return;
  if (!findballParticipants.has(user.uniqueId)) return;
  if (findballGuessedUids.has(user.uniqueId)) return;

  const numRaw = normalize(foldChatDigits(text)).trim();
  if (!/^[123]$/.test(numRaw)) return;
  const num = parseInt(numRaw, 10);

  findballGuesses.set(user.uniqueId, num);
  findballGuessedUids.add(user.uniqueId);
  toastFast('🥤 ' + (user.nickname || user.uniqueId) + ' اختار الكوب رقم ' + num + '!');

  if (findballGuessedUids.size >= findballParticipants.size) {
    findballRevealBall();
  }
}

// ==================== REVEAL + RESOLVE ====================
function findballRevealBall() {
  if (findballGameStatus !== 'guessing') return;
  findballClearGuessTimer(); // يوقف العداد سواء انكشفت الكورة بانتهاء الوقت أو لأن الجميع خمّن قبله
  findballGameStatus = 'revealing';
  findballSetGameStatus('revealing');
  document.getElementById('findball-timer-box').style.display = 'none';
  ['a', 'b', 'c'].forEach(cupId => document.getElementById('findball-cup-' + cupId).classList.remove('guessable'));

  const winningSlot = findballBallCup;
  const winningCupId = findballCupInSlot[winningSlot];
  const cupEl = document.getElementById('findball-cup-' + winningCupId);
  const ballEl = document.getElementById('findball-ball-' + winningCupId);
  cupEl.classList.add('lifted');
  ballEl.classList.add('show');

  ['a', 'b', 'c'].forEach(cupId => {
    const el = document.getElementById('findball-cup-' + cupId);
    el.classList.add(cupId === winningCupId ? 'correct' : 'wrong');
  });

  const run = findballRunId;
  setTimeout(() => { if (run === findballRunId) findballResolveRound(winningSlot); }, 900);
}

function findballResolveRound(winningCup) {
  const correctUsers = [];
  const eliminated = [];

  findballParticipants.forEach((user, uid) => {
    const guess = findballGuesses.get(uid);
    if (guess === winningCup) {
      correctUsers.push(user);
      if (findballGolden) findballShield.add(uid);
      return;
    }
    if (findballShield.delete(uid)) { correctUsers.push(user); toastFast('🌟 ' + (user.nickname || uid) + ' نجا بالحصانة الذهبية!'); return; }
    // No guess submitted counts as wrong (didn't answer in time).
    if (checkAndConsumeImmunity(uid, user.nickname)) { correctUsers.push(user); return; }
    if (checkAndConsumeRevival(uid, user.nickname, findballRevivalMap, 'findball')) { correctUsers.push(user); return; }
    eliminated.push(user);
  });

  eliminated.forEach(user => {
    findballParticipants.delete(user.uniqueId);
    findballEliminatedHistory.add(user.uniqueId); // makes them eligible for a gift-triggered إنعاش revival
  });
  liveRoundsMirror('findball', findballParticipants);

  findballShowResultsOverlay(correctUsers, eliminated);

  document.getElementById('findball-participants-box').style.display = 'flex';
  document.getElementById('findball-p-count').textContent = findballParticipants.size;
  document.getElementById('findball-p-usernames').innerHTML = '';
  let findballChipNum = 0;
  findballParticipants.forEach(user => {
    findballChipNum++;
    const tag = buildParticipantChip(user, findballChipNum, 'findballtag-' + user.uniqueId);
    document.getElementById('findball-p-usernames').appendChild(tag);
  });

  findballGameStatus = 'finished-round';
  findballSetGameStatus('finished-round');

  if (findballParticipants.size <= 1) {
    const winner = findballParticipants.size === 1 ? [...findballParticipants.values()][0] : null;
    findballGameStatus = 'finished';
    findballSetGameStatus('finished');
    if (winner) setTimeout(() => findballShowWinner(winner), 900);
    return;
  }

  document.getElementById('findball-btn-round').disabled = false;
  document.getElementById('findball-btn-round').textContent = '▶️ الجولة التالية';
}

// If every registered participant guesses before time runs out, the round
// ends immediately via findballProcessGuess()'s size check above — no timer
// wait needed in that case, matching the "انتهِ الجولة فوراً" requirement.

function findballShowResultsOverlay(correctUsers, eliminatedUsers) {
  const correctList = document.getElementById('findball-correct-list');
  correctList.innerHTML = correctUsers.length ? correctUsers.map(user => `
    <div class="chairs-elim-item">
      <div class="chairs-elim-icon"></div>
      <div class="chairs-elim-name">${esc(user.nickname || user.uniqueId)}</div>
    </div>
  `).join('') : '<div style="font-size:12px;color:var(--muted)">لا أحد خمّن صح هذي الجولة</div>';

  const elimList = document.getElementById('findball-elim-list');
  elimList.innerHTML = eliminatedUsers.map(user => `
    <div class="chairs-elim-item">
      <div class="chairs-elim-icon">💀</div>
      <div class="chairs-elim-name">${esc(user.nickname || user.uniqueId)}</div>
    </div>
  `).join('');
  document.getElementById('findball-elim-sub').textContent = 'اختاروا الكوب الخطأ ويُقصون (' + eliminatedUsers.length + '):';
  document.getElementById('findball-results-title').textContent = '🥤 الكورة كانت تحت كوب ' + findballBallCup + '!';
  document.getElementById('findball-results-overlay').classList.add('show');
}

function findballCloseResultsOverlay() {
  document.getElementById('findball-results-overlay').classList.remove('show');
}

// ==================== UI HELPERS ====================
function findballShowWinner(user) {
  recordWin(user, 'اعثر على الكورة', 1);
  document.getElementById('findballw-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('findballw-label').textContent = user.nickname + ' — آخر من عثر على الكورة! 🥤';
  const wrap = document.getElementById('findballw-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🥤', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname||'?')[0])}</div>`;
  }
  show('findball-winner');
}

function findballSetGameStatus(s) {
  const strip = document.getElementById('findball-status-strip');
  const btn = document.getElementById('findball-btn-round');
  strip.className = 'status-strip ' + ((s === 'hiding' || s === 'shuffling' || s === 'guessing' || s === 'revealing') ? 'active' : (s === 'finished' ? 'finished' : 'waiting'));
  updateScorePanelForRound(s === 'hiding' || s === 'shuffling' || s === 'guessing' || s === 'revealing');
  if (s === 'waiting') {
    strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في شات البث';
    btn.textContent = 'ابدأ الجولة'; btn.disabled = false;
  } else if (s === 'hiding') {
    strip.innerHTML = '🥤 إخفاء الكورة تحت كوب عشوائي...';
    btn.textContent = '⏸ الجولة شغالة...'; btn.disabled = true;
  } else if (s === 'shuffling') {
    strip.innerHTML = '🔀 الأكواب تتبادل الأماكن...';
    btn.textContent = '⏸ الجولة شغالة...'; btn.disabled = true;
  } else if (s === 'guessing') {
    strip.innerHTML = '🥤 اكتبوا رقم الكوب بالشات بسرعة!';
    btn.textContent = '⏸ الجولة شغالة...'; btn.disabled = true;
  } else if (s === 'revealing') {
    strip.innerHTML = '👀 كشف الكورة...';
    btn.textContent = '⏸ الجولة شغالة...'; btn.disabled = true;
  } else if (s === 'finished-round') {
    strip.innerHTML = '✅ انتهت الجولة — اضغط للمتابعة للجولة التالية';
    btn.textContent = '▶️ الجولة التالية'; btn.disabled = false;
  } else if (s === 'finished') {
    strip.innerHTML = '🏆 انتهت اللعبة!';
    btn.textContent = 'ابدأ الجولة'; btn.disabled = true;
  }
}

function findballSetDot(state) {
  const dot = document.getElementById('findball-dot');
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}

function resetFindball() {
  if (!confirm('إعادة الضبط؟')) return;
  findballDisconnectWS();
  findballReconnectAttempts = 0;
  initFindballDashboard();
  homeRegisterGameListener('findball', findballHandleEvent);
  toast('🔄 تم إعادة الضبط');
}

function findballAddChatMsg(user, text) {
  const list = document.getElementById('findball-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

// ==================== إنعاش (REVIVAL) — gift-triggered comeback ====================
// activeRevivals/{autoId} = { targetStreamerLower, uniqueId, nickname, usesRemaining,
//   active, createdAt } — same shape as activeImmunities/activeRetries, but its
// own collection because consumption semantics differ: revival only applies
// to a player already eliminated from findball, and is granted by a live gift
// event instead of a store purchase.
let findballRevivalBootedForStreamer = null;
let findballRevivalMap = new Map(); // uniqueId -> { docId, usesRemaining }
let findballRevivalUnsub = null;

function findballRevivalBoot(streamerUsername) {
  if (!fb || !streamerUsername) return;
  const lower = streamerUsername.trim().toLowerCase();
  if (findballRevivalBootedForStreamer === lower) return;
  findballRevivalBootedForStreamer = lower;
  findballRevivalMap.clear();
  if (findballRevivalUnsub) { findballRevivalUnsub(); findballRevivalUnsub = null; }

  findballRevivalUnsub = fb.onSnapshot(fb.collection(fb.db, 'activeRevivals'), (snap) => {
    findballRevivalMap.clear();
    snap.forEach(doc => {
      const data = doc.data();
      if (data.targetStreamerLower !== lower || !data.active || !(data.usesRemaining > 0)) return;
      findballRevivalMap.set(data.uniqueId, { docId: doc.id, usesRemaining: data.usesRemaining });
    });
  }, (err) => { /* best-effort — لو صار خطأ، الإنعاش ببساطة ما يشتغل */ });
}

async function grantRevival(streamerRaw, uniqueIdRaw, nickname) {
  if (!fb) return;
  const targetStreamerLower = streamerRaw.trim().toLowerCase().replace(/^@/, '');
  const uniqueId = uniqueIdRaw.trim().toLowerCase().replace(/^@/, '');
  const snap = await fb.getDocs(fb.collection(fb.db, 'activeRevivals'));
  let existingDocId = null;
  snap.forEach(d => {
    const data = d.data();
    if (data.targetStreamerLower === targetStreamerLower && data.uniqueId === uniqueId && data.active) existingDocId = d.id;
  });
  if (existingDocId) {
    await fb.updateDoc(fb.doc(fb.db, 'activeRevivals', existingDocId), { usesRemaining: fb.increment(1) });
  } else {
    const ref = fb.doc(fb.collection(fb.db, 'activeRevivals'));
    await fb.setDoc(ref, {
      targetStreamerLower, uniqueId, nickname: nickname || uniqueId,
      usesRemaining: 1, active: true, createdAt: fb.serverTimestamp()
    });
  }
}

// Consumes one pending revival for uniqueId if present — called from
// findballResolveRound() exactly where checkAndConsumeImmunity()/
// checkAndConsumeRetry() are called in the chairs game, so a revival grant
// saves the player from elimination in the round currently resolving.
// revivalMapForGame اختياري — كل لعبة عندها خريطة إنعاش خاصة فيها (findballRevivalMap،
// chairsRevivalMap، إلخ) لأن كل لعبة تربط بمستمع Firestore منفصل بالحساب المستهدف.
// افتراضياً يستخدم findballRevivalMap للحفاظ على التوافق مع الاستدعاءات القديمة.
function checkAndConsumeRevival(uniqueId, nickname, revivalMapForGame, gameTag) {
  const map = revivalMapForGame || findballRevivalMap;
  const entry = map.get(uniqueId);
  if (!entry || !(entry.usesRemaining > 0)) return false;

  const newRemaining = entry.usesRemaining - 1;
  if (newRemaining <= 0) {
    map.delete(uniqueId);
    fb.updateDoc(fb.doc(fb.db, 'activeRevivals', entry.docId), { usesRemaining: 0, active: false }).catch(() => {});
  } else {
    entry.usesRemaining = newRemaining;
    fb.updateDoc(fb.doc(fb.db, 'activeRevivals', entry.docId), { usesRemaining: newRemaining }).catch(() => {});
  }
  toast('🎁 ' + (nickname || uniqueId) + ' رجع للعبة بإنعاش من هدية!');
  if (gameTag) {
    triggerGiftRevivalFreeze(gameTag, nickname || uniqueId, null, null, { uid: uniqueId });
  } else {
    flashRevival(nickname || uniqueId); // توافق قديم — لو ما مُرر gameTag
  }
  return true;
}

// مشتركة بين كل الألعاب اللي فيها إنعاش (مو خاصة باعثر على الكورة فقط) —
// تستخدم كلاس .revival-flash/.revival-badge العام بدل نسخة لكل لعبة.
function flashRevival(nickname) {
  const flash = document.createElement('div');
  flash.className = 'revival-flash show';
  flash.innerHTML = '<div class="revival-badge">🎁 ' + esc(nickname) + ' رجع باللعبة!</div>';
  document.body.appendChild(flash);
  setTimeout(() => flash.remove(), 1500);
}

// ==================== GIFT REVIVAL OVERLAY — التوقف الكامل 3 ثوانٍ ====================
// gamePausedForRevival: خريطة gameTag -> true أثناء التوقف. كل مؤقت/معالج
// أحداث بكل لعبة يفحصها قبل ما يكمل شغله، فيتجمّد العرض والمنطق سوا لمدة
// التوقف بالضبط، بدل ما يكون تجميد بصري فقط.
let gamePausedForRevival = {};
function isGamePausedForRevival(gameTag) { return !!gamePausedForRevival[gameTag]; }

// ==================== REVIVAL PRESENTATION (إنعاش بهدية — المشهد السينمائي) ====================
// العرض فقط، عبر revival-system/ (RevivalPresentationManager): ما يقرر نجاح الإنعاش ولا يلمس حالة اللاعبين.
// التجميد (3000ms) وشروط الإنعاش وفرصه واستقبال الهدايا كلها بدوالها القديمة بدون تغيير.
function revivalAvatarOf(u) {
  if (!u) return '';
  const x = u.user || u;
  const a = x.avatar || x.profilePictureUrl || x.avatarUrl || '';
  return typeof a === 'string' ? a : '';
}
function revivalNameOf(u) { const x = (u && u.user) || u || {}; return x.nickname || x.name || x.uniqueId || ''; }
// صورة اللاعب المُنعَش فقط: من الكائن الممرَّر، ثم من خرائط المشاركين بمعرّفه، ثم بتطابق الاسم تماماً.
// ما نعرض صورة شخص آخر أبداً — لو ما لقينا يطلع الأفاتار الاحتياطي.
function revivalResolveAvatar(who, displayName) {
  const direct = revivalAvatarOf(who); if (direct) return direct;
  const maps = [];
  const add = (f) => { try { const m = f(); if (m && typeof m.forEach === 'function') maps.push(m); } catch (e) { /* اللعبة غير معرّفة */ } };
  add(() => findballParticipants); add(() => chairsParticipants); add(() => sniperParticipants); add(() => hzParticipants);
  add(() => rouParticipants); add(() => boxParticipants); add(() => llParticipants); add(() => cwParticipants);
  add(() => tmrParticipants); add(() => crParticipants); add(() => mzParticipants); add(() => evParticipants);
  add(() => waiParticipants); add(() => igParticipants); add(() => rwParticipants); add(() => pgsParticipants);
  add(() => lscParticipants); add(() => wrParticipants); add(() => drawParticipants); add(() => csParticipants);
  add(() => rlglParticipants); add(() => gwParticipants); add(() => glzParticipants); add(() => bombParticipants);
  add(() => participants);
  const uid = who && (who.uid || who.uniqueId);
  if (uid) for (const m of maps) { const f = m.get && m.get(uid); const a = revivalAvatarOf(f); if (a) return a; }
  if (displayName) for (const m of maps) { let hit = ''; m.forEach((v) => { if (!hit && revivalNameOf(v) === displayName) hit = revivalAvatarOf(v); }); if (hit) return hit; }
  return '';
}
function showGiftRevivalAnimation(o) {
  o = o || {};
  try {
    const M = window.RevivalPresentationManager;
    if (!M || typeof M.show !== 'function') return; // ملفات المشهد ما تحمّلت: الإنعاش نفسه (التجميد/الرجوع) يكمل بدون عرض
    const admin = o.source === 'admin';
    M.show({
      playerName: o.senderName,
      avatarUrl: revivalResolveAvatar(o.who, o.senderName),
      giftName: admin ? '' : (o.giftName && o.giftName !== 'هدية' ? String(o.giftName) : ''), // «هدية» قيمة افتراضية مو اسم حقيقي
      giftImage: /^https?:\/\//i.test(String(o.giftIcon || '')) ? o.giftIcon : '',
      source: admin ? 'admin' : 'gift',
      eventId: o.eventId || '',
      durationMs: o.durationMs
    });
  } catch (e) { try { console.error('[Revival] show failed', e); } catch (_) { /* */ } }
}
// تجميد الجولة لمدة المشهد: مؤقت واحد لكل لعبة (إنعاش ثاني خلال 3 ثوانٍ يمدّد التجميد بدل ما يفكّه المؤقت الأول بدري).
const revivalFreezeTimers = {};
function revivalFreezeFor(gameTag, ms) {
  gamePausedForRevival[gameTag] = true;
  clearTimeout(revivalFreezeTimers[gameTag]);
  revivalFreezeTimers[gameTag] = setTimeout(() => { gamePausedForRevival[gameTag] = false; }, ms);
}
// نفس اللاعب بنفس اللعبة خلال مدة المشهد = نفس الإنعاش: ما يُعرض المشهد مرتين (التجميد يبقى).
const revivalRecentShown = {};
function revivalShouldShow(gameTag, who, displayName) {
  const id = String((who && (who.uid || who.uniqueId)) || displayName || '').toLowerCase();
  const key = gameTag + '|' + id, now = Date.now();
  const dup = revivalRecentShown[key] && now - revivalRecentShown[key] < 3200;
  revivalRecentShown[key] = now;
  return !dup;
}

// النقطة المركزية المشتركة: تُستدعى من كل لعبة عوض flashRevival مباشرة، عند
// نجاح checkAndConsumeRevival. تجمّد الجولة (gamePausedForRevival[gameTag])
// لمدة 3 ثوانٍ بالضبط، تعرض الأنيميشن الفاخر، ثم تفك التجميد.
function triggerGiftRevivalFreeze(gameTag, displayName, giftName, giftIcon, who) {
  revivalFreezeFor(gameTag, 3000);
  if (!revivalShouldShow(gameTag, who, displayName)) return;
  showGiftRevivalAnimation({
    senderName: displayName,
    giftName: giftName || '',
    giftIcon: giftIcon || '',
    who: who || null,
    source: 'gift',
    durationMs: 3000
  });
}

// Any gift received while findball is running: if the sender is currently
// eliminated (registered as a former participant no longer in the map) and
// revival is enabled, grant a revival + re-add them to participants. Every
// gift — revival or not — also logs its tracked ehsmaha7 share.
let findballEliminatedHistory = new Set(); // uniqueIds eliminated at least once this session, for revival eligibility
let findballRevivalCounts = new Map(); // uniqueId -> عدد مرات الانعاش بالهدايا هالراوند

function findballHandleGift(user, giftName, diamondValue) {
  findballLogGiftShare(user, giftName, diamondValue);

  if (!findballRevivalEnabled) return;
  if (findballParticipants.has(user.uniqueId)) return; // already active, nothing to revive
  if (!findballEliminatedHistory.has(user.uniqueId)) return; // never played/never eliminated — not eligible
  if (findballGameStatus === 'finished' || findballGameStatus === 'waiting') return;
  if (!revivalCountAndCheck(findballRevivalCounts, user.uniqueId, findballRevivalMaxUses)) return;

  // إنعاش فوري محلي — التوقف والأنيميشن والرجوع للعبة يصير هنا مباشرة بدون
  // انتظار Firestore (اللي مجرد نسخة احتياطية/مزامنة بين الجلسات، لا تتحكم
  // بتجربة المستخدم الفعلية). grantRevival تُستدعى فقط للتسجيل، بدون انتظارها.
  findballEliminatedHistory.delete(user.uniqueId);
  triggerGiftRevivalFreeze('findball', user.nickname || user.uniqueId, giftName, null, user);
  // isFollower=true إجباري: اللاعب أصلاً اجتاز فحص الفولو أول ما انضم قبل
  // ما يُقصى — إرسال هدية لا يضمن أنه متابع حسب حمولة WebcastGiftMessage،
  // فلو تركناها كما هي findballJoinParticipant بترفضه بصمت وتحطه بقائمة
  // انتظار الفولو بدل ما ترجّعه فعلياً، فيفشل الإنعاش كلياً رغم ظهور الأنيميشن.
  setTimeout(() => findballJoinParticipant(Object.assign({}, user, { isFollower: true })), 3000);
  grantRevival(findballUser, user.uniqueId, user.nickname).catch(() => {});
}

// Logs the tracked ehsmaha7 percentage share of an incoming gift's value —
// pure bookkeeping (see REVIVAL_GIFT_SHARE_PERCENT comment above), written to
// Firestore so it can be reviewed later the same way other gift data is.
function findballLogGiftShare(user, giftName, diamondValue) {
  if (!fb || !diamondValue) return;
  const shareValue = Math.round(diamondValue * REVIVAL_GIFT_SHARE_PERCENT) / 100;
  if (!shareValue) return;
  try {
    fb.setDoc(fb.doc(fb.collection(fb.db, 'giftShareLog')), {
      streamer: findballUser || '', fromUid: user.uniqueId, fromNickname: user.nickname || user.uniqueId,
      giftName, diamondValue, sharePercent: REVIVAL_GIFT_SHARE_PERCENT, shareValue,
      account: REVIVAL_GIFT_SHARE_ACCOUNT, createdAt: fb.serverTimestamp()
    }).catch(() => {});
  } catch (e) { /* best-effort */ }
}

// Load saved API key for find-the-ball setup
