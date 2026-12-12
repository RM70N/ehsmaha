'use strict';

// إعدادات البوت — كلها من متغيرات البيئة (.env محلياً، Environment بـRender).
// عند الإقلاع نتحقق من المتغيرات المطلوبة؛ لو ناقص شي نطبع رسالة واضحة
// ونوقف العملية فوراً بدل ما يشتغل البوت نصف شغّال ويفشل لاحقاً بصمت.

require('dotenv').config({ quiet: true });

// بصمة ملف الشعار: نضيفها لرابط الشعار (?v=…) عشان ديسكورد (يخزّن الصور بالـCDN مدة طويلة) يجيب الشعار الجديد دائماً
// أي ما تغيّر ملف discord-logo.png تتغيّر البصمة تلقائياً. ما يحتاج أحد يعدّل الكود أو يمسح كاش.
function logoVersion() {
  try {
    const fs = require('node:fs');
    const path = require('node:path');
    const crypto = require('node:crypto');
    for (const p of [path.join(__dirname, 'discord-logo.png'), path.join(__dirname, '..', 'discord-logo.png')]) {
      if (fs.existsSync(p)) return crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex').slice(0, 8);
    }
  } catch {
    /* بدون ملف: نستخدم رقم ثابت */
  }
  return '20261126';
}

const REQUIRED = {
  DISCORD_TOKEN: 'توكن البوت من Discord Developer Portal → Bot → Token',
  CLIENT_ID: 'Application ID للبوت (1552260327008247879)',
  API_KEY: 'المفتاح السري المشترك بين البوت والـAPI (نفس قيمة API_KEY بخدمة الـAPI)',
  GEMINI_API_KEY: 'مفتاح Gemini للمساعد الذكي — من aistudio.google.com/apikey (Get API key)'
};

function readInt(name, fallback, { min = -Infinity, max = Infinity } = {}) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n < min || n > max) {
    throw new Error(`قيمة ${name} غير صالحة ("${raw}") — المتوقع رقم صحيح بين ${min} و${max}`);
  }
  return n;
}

function readList(name) {
  return String(process.env[name] || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

// مفاتيح Gemini بالترتيب: GEMINI_API_KEY ثم GEMINI_API_KEY_2..6 ثم GEMINI_API_KEYS (مفصولة بفاصلة)
function readGeminiKeys() {
  const keys = [
    process.env.GEMINI_API_KEY,
    ...[2, 3, 4, 5, 6].map((n) => process.env[`GEMINI_API_KEY_${n}`]),
    ...readList('GEMINI_API_KEYS')
  ]
    .map((k) => String(k || '').trim())
    .filter(Boolean);
  return [...new Set(keys)];
}

// نماذج احتياطية لما تخلص حصة النموذج الأساسي بكل المفاتيح (حصة كل نموذج منفصلة). off = بدون
function readFallbackModels() {
  const raw = String(process.env.GEMINI_FALLBACK_MODELS || '').trim();
  if (/^(off|none|false|0)$/i.test(raw)) return [];
  return raw ? readList('GEMINI_FALLBACK_MODELS') : ['gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-flash-latest', 'gemini-2.5-flash'];
}

function stripTrailingSlash(url) {
  return String(url || '').replace(/\/+$/, '');
}

// رابط خدمة منسوخ من Render بأي شكل ← origin نظيف: يشيل المسافات وعلامات
// التنصيص و"API_BASE_URL=" لو انلصقت معه، ويضيف https:// لو ناقص، ويشيل أي مسار
// (مثل /health). يرجّع null لو ما ينفع رابط.
function normalizeBaseUrl(raw) {
  let v = String(raw || '').trim().replace(/^API_BASE_URL\s*=\s*/i, '').replace(/^["'`<\s]+|["'`>\s]+$/g, '');
  if (!v) return null;
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
  try {
    const u = new URL(v);
    if (!u.hostname || !u.hostname.includes('.') && u.hostname !== 'localhost') return null;
    return u.origin;
  } catch (_) {
    return null;
  }
}

// المنفذ الداخلي للـAPI المدمجة — ما يتعارض مع منفذ خادم البوت (PORT)
function internalApiPort(numeric) {
  const p = numeric.apiInternalPort || 10001;
  return p === numeric.healthPort ? p + 1 : p;
}

function isSnowflake(value) {
  return /^\d{17,20}$/.test(String(value || ''));
}

// يبني كائن الإعدادات أو يرمي خطأ فيه كل المشاكل دفعة وحدة.
function buildConfig() {
  const problems = [];

  for (const [key, hint] of Object.entries(REQUIRED)) {
    if (!process.env[key] || !String(process.env[key]).trim()) problems.push(`- ${key} مفقود: ${hint}`);
  }

  if (process.env.CLIENT_ID && !isSnowflake(process.env.CLIENT_ID)) {
    problems.push('- CLIENT_ID لازم يكون رقم Discord صالح (17-20 خانة)');
  }
  if (process.env.OFFICIAL_GUILD_ID && !isSnowflake(process.env.OFFICIAL_GUILD_ID)) {
    problems.push('- OFFICIAL_GUILD_ID (اختياري) لازم يكون رقم سيرفر صالح إذا تم تعبئته');
  }
  if (process.env.GUILD_ID && !isSnowflake(process.env.GUILD_ID)) {
    problems.push('- GUILD_ID (اختياري) لازم يكون رقم سيرفر صالح إذا تم تعبئته');
  }
  const apiBaseUrl = normalizeBaseUrl(process.env.API_BASE_URL);
  if (process.env.API_BASE_URL && String(process.env.API_BASE_URL).trim() && !apiBaseUrl) {
    problems.push(`- API_BASE_URL مو رابط صالح (القيمة الحالية: "${String(process.env.API_BASE_URL).trim().slice(0, 80)}") — انسخ رابط خدمة ehsmaha-discord-api من Render، مثال: https://ehsmaha-discord-api-xxxx.onrender.com`);
  }
  if (process.env.API_KEY && String(process.env.API_KEY).length < 24) {
    problems.push('- API_KEY قصير جداً — استخدم مفتاح عشوائي 32 حرف على الأقل');
  }

  const adminIds = readList('ADMIN_IDS');
  const badAdmins = adminIds.filter((id) => !isSnowflake(id));
  if (badAdmins.length) problems.push(`- ADMIN_IDS فيه معرّفات غير صالحة: ${badAdmins.join(', ')}`);

  // مالك البوت — الحساب الوحيد المصرّح له بنظام التنفيذ الذكي (services/ownerAI)
  const ownerDiscordId = (process.env.OWNER_DISCORD_ID || '944639301528977420').trim();
  if (!isSnowflake(ownerDiscordId)) problems.push(`- OWNER_DISCORD_ID لازم يكون معرّف حساب ديسكورد صالح (أرقام فقط) — القيمة الحالية: "${ownerDiscordId.slice(0, 30)}"`);

  if (process.env.ADMIN_CONTROL_KEY && String(process.env.ADMIN_CONTROL_KEY).trim().length < 32) {
    problems.push('- ADMIN_CONTROL_KEY قصير — لازم 32 حرف عشوائي على الأقل (أو احذف المتغير لتعطيل قناة التحكم)');
  }
  const streamAnnounceChannelId = (process.env.STREAM_ANNOUNCE_CHANNEL_ID || '1552252935377780777').trim();
  if (!isSnowflake(streamAnnounceChannelId)) problems.push(`- STREAM_ANNOUNCE_CHANNEL_ID لازم يكون معرّف روم صالح — القيمة الحالية: "${streamAnnounceChannelId.slice(0, 30)}"`);

  let numeric = {};
  try {
    numeric = {
      commandCooldownMs: readInt('COMMAND_COOLDOWN_MS', 3000, { min: 0, max: 60000 }),
      buttonCooldownMs: readInt('BUTTON_COOLDOWN_MS', 1000, { min: 0, max: 60000 }),
      apiTimeoutMs: readInt('API_TIMEOUT_MS', 5000, { min: 1000, max: 30000 }),
      leaderboardCacheSeconds: readInt('LEADERBOARD_CACHE_SECONDS', 90, { min: 0, max: 600 }),
      healthPort: readInt('PORT', 0, { min: 0, max: 65535 }),
      apiInternalPort: readInt('API_INTERNAL_PORT', 10001, { min: 1, max: 65535 }),
      streamPollSeconds: readInt('STREAM_POLL_SECONDS', 60, { min: 30, max: 600 }),
      streamMaxHours: readInt('STREAM_MAX_HOURS', 6, { min: 1, max: 48 }),
      ticketDeleteDelaySeconds: readInt('TICKET_DELETE_DELAY_SECONDS', 10, { min: 3, max: 300 }),
      aiMentionCooldownSeconds: readInt('AI_MENTION_COOLDOWN_SECONDS', 10, { min: 1, max: 600 }),
      geminiTimeoutMs: readInt('GEMINI_TIMEOUT_MS', 20000, { min: 3000, max: 120000 }),
      relayMaxPerChannel: readInt('RELAY_MAX_PER_CHANNEL', 10, { min: 1, max: 100 })
    };
  } catch (err) {
    problems.push('- ' + err.message);
  }

  const ticketCloseMode = String(process.env.TICKET_CLOSE_MODE || 'archive').trim().toLowerCase();
  if (!['archive', 'delete'].includes(ticketCloseMode)) problems.push('- TICKET_CLOSE_MODE لازم يكون archive أو delete');
  if (process.env.TICKET_CATEGORY_ID && !isSnowflake(process.env.TICKET_CATEGORY_ID)) problems.push('- TICKET_CATEGORY_ID لازم يكون معرّف تصنيف صالح');
  const membersIntent = String(process.env.MEMBERS_INTENT || 'auto').trim().toLowerCase();
  if (!['auto', 'on', 'off'].includes(membersIntent)) problems.push('- MEMBERS_INTENT لازم يكون auto أو on أو off');
  const messageContentIntent = String(process.env.MESSAGE_CONTENT_INTENT || 'auto').trim().toLowerCase();
  if (!['auto', 'on', 'off'].includes(messageContentIntent)) problems.push('- MESSAGE_CONTENT_INTENT لازم يكون auto أو on أو off');
  if (process.env.DATABASE_URL && !/^postgres(ql)?:\/\//i.test(process.env.DATABASE_URL)) {
    problems.push('- DATABASE_URL لازم يبدأ بـ postgres:// (رابط قاعدة PostgreSQL)');
  }
  const warningRoleNames = readList('WARNING_ROLE_NAMES');
  if (warningRoleNames.length && warningRoleNames.length !== 3) problems.push('- WARNING_ROLE_NAMES لازم تكون 3 أسماء مفصولة بفاصلة (تحذير1,تحذير2,تحذير3)');

  if (problems.length) {
    const error = new Error('إعدادات البيئة ناقصة أو غير صالحة:\n' + problems.join('\n'));
    error.code = 'CONFIG_INVALID';
    throw error;
  }

  const siteUrl = stripTrailingSlash(process.env.SITE_URL || 'https://ehsmaha.com');
  // تسجيل الأوامر تلقائياً عند كل تشغيل (افتراضياً مفعّل) — يغني عن تشغيل
  // deploy-commands يدوياً. اكتب false لتعطيله.
  const autoRegister = !/^(false|0|no|off)$/i.test(String(process.env.AUTO_REGISTER_COMMANDS || 'true').trim());

  return Object.freeze({
    token: process.env.DISCORD_TOKEN.trim(),
    clientId: process.env.CLIENT_ID.trim(),
    guildId: (process.env.GUILD_ID || '').trim() || null,
    // ربط ديسكورد بألعاب الموقع: يحصر الرومات المسموحة بهذا السيرفر (بدونه: أي سيرفر فيه البوت)
    officialGuildId: (process.env.OFFICIAL_GUILD_ID || '').trim() || null,
    // API_BASE_URL فاضي = طبقة الـAPI مدمجة داخل البوت (خدمة Render وحدة — تكفيها
    // ساعات الخطة المجانية) على منفذ داخلي؛ غير فاضي = خدمة API منفصلة بهذا الرابط
    embeddedApi: !apiBaseUrl,
    apiBaseUrl: apiBaseUrl || `http://127.0.0.1:${internalApiPort(numeric)}`,
    apiKey: process.env.API_KEY.trim(),
    adminIds: Object.freeze(adminIds),
    ownerDiscordId,
    // رومات السوالف العامة: المساعد يسولف ويمون بسرعة (بدون منشن) ويوجّه أصحاب المشاكل لروم الدعم
    // روم(ات) السوالف اللي البوت فيها يتصرف "كإنسان" (بدون ما يعرّف نفسه ببوت/ذكاء اصطناعي من عنده) — HUMAN_CHAT_CHANNEL_IDS
    humanChatChannelIds: Object.freeze((readList('HUMAN_CHAT_CHANNEL_IDS').length ? readList('HUMAN_CHAT_CHANNEL_IDS') : ['1552252006368944188']).filter(isSnowflake)),
    aiChatChannelIds: Object.freeze((readList('AI_CHAT_CHANNEL_IDS').length ? readList('AI_CHAT_CHANNEL_IDS') : ['1552252006368944188']).filter(isSnowflake)),
    // سجل الرسائل المحذوفة: تقرير بالخاص (المالك + أي معرّفات إضافية بـDELETE_LOG_USER_IDS). MESSAGE_DELETE_LOG=off للإيقاف
    deleteLogEnabled: !/^(false|0|no|off)$/i.test(String(process.env.MESSAGE_DELETE_LOG || 'on').trim()),
    deleteLogRecipients: Object.freeze([...new Set([ownerDiscordId, ...readList('DELETE_LOG_USER_IDS')])].filter(isSnowflake)),
    // رومات مساعد الأدمن بالذكاء الاصطناعي (أوامر الأدمن + شات الأدمن) — الرد على كل رسالة، بأسلوب رسمي مع الأدمن
    aiAdminChannelIds: Object.freeze((readList('AI_ADMIN_CHANNEL_IDS').length ? readList('AI_ADMIN_CHANNEL_IDS') : ['1552256457578254387', '1552256265877454888']).filter(isSnowflake)),
    // الإعلان التلقائي عن الستريمرز المسجلين (services/streamerAnnouncer): الروم الرسمي ثابت بالـID (ما نبحث بالاسم)
    streamAnnounceChannelId,
    // قناة التحكم الإدارية /admin-control (لوحة EHSEMHA Admin Control Center): بدون ADMIN_CONTROL_KEY (32+ حرف) = مغلقة (503)
    adminControlKey: (process.env.ADMIN_CONTROL_KEY || '').trim() || null,
    adminControlAllowedIps: Object.freeze(readList('ADMIN_CONTROL_ALLOWED_IPS')),
    streamAnnouncerEnabled: !/^(false|0|no|off)$/i.test(String(process.env.STREAM_ANNOUNCER || 'true').trim()),
    // OWNER_AI=off يوقف نظام تنفيذ أوامر المالك باللغة الطبيعية (مفعّل افتراضياً)
    ownerAiEnabled: !/^(false|0|no|off)$/i.test(String(process.env.OWNER_AI || 'true').trim()),
    siteUrl,
    // راوندات الألعاب (services/discordRounds): رابط خادم الويب العام + OAuth2 ديسكورد.
    // بدونهم أوامر /دول /روليت /قناص ترد برسالة إعداد واضحة (ما فيه رجوع للطريقة القديمة).
    rounds: Object.freeze({
      publicUrl: normalizeBaseUrl(process.env.ROUNDS_PUBLIC_URL),
      clientSecret: (process.env.DISCORD_CLIENT_SECRET || '').trim() || null,
      sessionSecret: (process.env.ROUNDS_SESSION_SECRET || '').trim() || null
    }),
    autoRegisterCommands: autoRegister,
    profileUrl: siteUrl + '/profile',
    logoUrl: process.env.LOGO_URL || `${siteUrl}/discord-logo.png?v=${logoVersion()}`,
    ...numeric,
    // قاعدة بيانات البوت: PostgreSQL لو DATABASE_URL موجود، وإلا SQLite محلي
    databaseUrl: (process.env.DATABASE_URL || '').trim() || null,
    sqlitePath: process.env.SQLITE_PATH || './data/bot.sqlite',
    // Webhook جلسات البث (/بث) — بدونه يعتمد /بث على المزامنة الدورية فقط
    streamWebhookSecret: (process.env.STREAM_WEBHOOK_SECRET || '').trim() || null,
    webhookAllowedOrigins: Object.freeze(
      (readList('WEBHOOK_ALLOWED_ORIGINS').length ? readList('WEBHOOK_ALLOWED_ORIGINS') : [siteUrl, 'https://www.ehsmaha.com']).map(stripTrailingSlash)
    ),
    // التكتات
    ticketCloseMode,
    ticketArchiveCategoryName: (process.env.TICKET_ARCHIVE_CATEGORY_NAME || 'تكتات مغلقة').trim(),
    ticketCategoryId: (process.env.TICKET_CATEGORY_ID || '').trim() || null,
    // رتب الدعم الثابتة (تشوف كل التكتات وترد فيها) — تنضاف لرتب /اعداد_رتب_الدعم. الافتراضي: رتبة الدعم الرسمية
    supportRoleIds: Object.freeze((process.env.SUPPORT_ROLE_IDS ? readList('SUPPORT_ROLE_IDS') : ['1552257188213563442']).filter(isSnowflake)),
    // رتب التحذير الثلاث (بالترتيب) — تنشأ تلقائياً لو ناقصة
    // معرّفات رتب الإنذار الثلاث (اختياري — لو فاضي نبحث بالاسم: «انذار اول/ثاني/ثالث»)
    warningRoleIds: Object.freeze(readList('WARNING_ROLE_IDS').filter(isSnowflake).slice(0, 3)),
    // رتب إضافية (بالمعرّف) يسمح لها باستخدام /تحذير فقط — رتبة «إداري» تنلقط تلقائياً بالاسم
    warnStaffRoleIds: Object.freeze(readList('WARN_STAFF_ROLE_IDS').filter(isSnowflake)),
    // روم أخبار الأدمن: سجل أفعال الإدارة (تحذير/كتم/طرد/إغلاق تكت…) + تنبيهات التكتات القديمة + ملخصات التكتات
    adminNewsChannelId: (process.env.ADMIN_NEWS_CHANNEL_ID || '1552255917427531776').trim(),
    ticketStaleHours: readInt('TICKET_STALE_HOURS', 24, { min: 1, max: 720 }),
    warningRoleNames: Object.freeze(warningRoleNames.length ? warningRoleNames : ['تحذير1', 'تحذير2', 'تحذير3']),
    // Intent أعضاء السيرفر (لعدّ أعضاء كل رتبة بـ/عرض_الرتب): auto = يجرّبه ويرجع بدونه لو مو مفعّل
    membersIntent,
    // Intent محتوى الرسائل (لكشف الروابط والرسائل المكررة بالحماية التلقائية)
    messageContentIntent,
    // المساعد الذكي (Gemini) — التذاكر + المنشن. النموذج يتبدّل بـGEMINI_MODEL بدون تعديل كود
    geminiApiKey: process.env.GEMINI_API_KEY.trim(),
    // كل المفاتيح (الأول = GEMINI_API_KEY) — لو خلص حد مفتاح يتحول تلقائياً للي بعده
    geminiApiKeys: Object.freeze(readGeminiKeys()),
    // Reason: gemini-2.5-flash المجاني صار حده 20 طلب باليوم، و2.5-flash-lite/2.0-flash انوقفت (404)
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
    geminiFallbackModels: Object.freeze(readFallbackModels()),
    // الهوية البصرية — مكان واحد لكل الألوان
    colors: Object.freeze({
      primary: 0x1a0d33,  // بنفسجي غامق (الأساسي)
      deep: 0x0d0620,     // بنفسجي أغمق (خلفيات/رسائل هادئة)
      gold: 0xf5b301,     // ذهبي (عناوين/متصدرين/إنجازات)
      pink: 0xf472b6,     // وردي ناعم (ثانوي/تنبيهات لطيفة)
      success: 0x34d399,
      danger: 0xef4444,
      muted: 0x4b4658     // رمادي باهت (حالات فاضية مثل: لا يوجد بث)
    })
  });
}

let cached = null;

// يُستدعى من index.js و deploy-commands.js عند الإقلاع.
function loadConfig() {
  if (!cached) cached = buildConfig();
  return cached;
}

module.exports = { normalizeBaseUrl, loadConfig, buildConfig, isSnowflake };
