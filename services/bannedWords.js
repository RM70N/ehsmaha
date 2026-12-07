'use strict';

// كلمات ممنوعة («دودو» و«دادو»): أي رسالة فيها الكلمة (من أي شخص، حتى الإدارة) تنحذف تلقائياً وبصمت.
//  • النص: مطابقة ذكية تلقط الكلمة وسط الكلام، ومشفّرة (تشكيل/تطويل/تكرار حروف/رموز بين الحروف/حروف متباعدة
//    "د و د و"/أرقام وحروف لاتينية شبيهة d0d0 dodo dudu)، وكل كلمة قريبة منها بحرف واحد (دودي، دوودو…).
//  • الصور: أي صورة مرفقة تنفحص بـGemini (قراءة النص داخل الصورة) وتنحذف لو فيها دودو/دادو بأي خط أو تشفير.
//    لو Gemini غير متاح وقتها ما نحذف (نفتح الباب بدل ما نحذف صور بريئة).
// الإضافة: أضف الكلمة لـBANNED أو عبر BANNED_WORDS (مفصولة بفاصلة) بمتغيرات البيئة. تعطيل فحص الصور: BANNED_IMAGE_CHECK=off.

const { PermissionFlagsBits } = require('discord.js');
const logger = require('../utils/logger');

const BANNED = ['دودو', 'دادو'];
const extra = (process.env.BANNED_WORDS || '').split(',').map((s) => s.trim()).filter(Boolean);

const DIACRITICS = /[ً-ٰٟـ]/g; // تشكيل + تطويل
const ZERO_WIDTH = /[​-‏‪-‮⁦-⁩﻿­]/g;
const LATIN = { d: 'د', o: 'و', u: 'و', a: 'ا', e: 'ا', '0': 'و', '@': 'ا', '4': 'ا', '$': 'س' };
const ARABIC_FOLD = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ۏ': 'و', 'ذ': 'د', 'ڈ': 'د', 'ڊ': 'د', 'ئ': 'ي' };
const AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };

/** حرف واحد ← شكله الموحّد (عربي مبسّط). غير الحروف/الأرقام ← '' (رمز فاصل يُحذف) */
function foldChar(ch) {
  const c = AR_DIGITS[ch] || ch;
  if (ARABIC_FOLD[c]) return ARABIC_FOLD[c];
  const lower = c.toLowerCase();
  if (LATIN[lower]) return LATIN[lower];
  if (/[\p{L}\p{N}]/u.test(lower)) return lower;
  return '';
}

/** كلمة ← هيكلها: حروف موحّدة وبدون رموز وبدون تكرار متتالي ("دووودو" ← "دودو") */
function skeleton(token) {
  let out = '';
  for (const ch of String(token || '').normalize('NFKC').replace(ZERO_WIDTH, '').replace(DIACRITICS, '')) {
    const f = foldChar(ch);
    if (f && f !== out[out.length - 1]) out += f;
  }
  return out;
}

const targetsOf = () => [...new Set([...BANNED, ...extra].map(skeleton).filter((s) => s.length >= 3))];
const TARGETS = targetsOf();

const EDGE_PREFIX = /^(?:ال|لل|و|ف|ب|ل|ك|يا|ي)+/; // أدوات تلصق بأول الكلمة
const EDGE_SUFFIX = /(?:ها|هم|هن|كم|ون|ين|ات|ه|ك|ي|ا|و|ن)+$/;
// كلمات حقيقية قريبة بحرف واحد، ما نبي نحذفها بالغلط
const SAFE_CORES = new Set(['دوده', 'دادا', 'ودود']);
// "حداد/عداد/سداد…" كلمات حقيقية تحتوي "داد" ← "حدادون" ما تنحذف بسبب دادو
const SAFE_BEFORE = /[حعسشصجبفكتمق]$/;

function lev1(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1); // استبدال
  const [long, short] = a.length > b.length ? [a, b] : [b, a];
  return long.slice(i + 1) === short.slice(i); // حذف/إضافة
}

function tokenHit(sk) {
  if (!sk || sk.length < 3) return false;
  for (const t of TARGETS) {
    // 1) الكلمة موجودة وسط الكلمة/الكلام (مشفرة أو ملتصقة)
    let at = sk.indexOf(t);
    while (at !== -1) {
      if (!(t === skeleton('دادو') && SAFE_BEFORE.test(sk.slice(0, at)))) return true;
      at = sk.indexOf(t, at + 1);
    }
  }
  // 2) كلمة كاملة (مع سوابق/لواحق) قريبة بحرف واحد
  const core = sk.replace(EDGE_PREFIX, '').replace(EDGE_SUFFIX, '');
  for (const c of new Set([sk, core])) {
    if (c.length < 4 || c.length > 5 || SAFE_CORES.has(c)) continue;
    if (TARGETS.some((t) => t.length === 4 && lev1(c, t))) return true;
  }
  return false;
}

const normalizeText = (t) => String(t || '').normalize('NFKC').replace(ZERO_WIDTH, '');

function hasBannedWord(text) {
  const raw = normalizeText(text);
  if (!raw.trim()) return false;
  const tokens = raw.split(/\s+/).filter(Boolean);
  const sks = tokens.map(skeleton);
  if (sks.some(tokenHit)) return true;
  // حروف متباعدة بمسافات: كل رمز بين المسافات حرف/حرفين ← "د و د و" / "د ودو" / "دو دو"
  for (let i = 0; i < sks.length; i++) {
    let joined = '';
    for (let j = i; j < sks.length && j < i + 4; j++) {
      if (!sks[j]) continue;
      joined += sks[j];
      if (j > i && TARGETS.includes(skeleton(joined))) return true;
      if (joined.length > 5) break;
    }
  }
  return false;
}

// نص الرسالة + نصوص الإمبد + أسماء المرفقات
function textOf(message) {
  const parts = [message.content];
  for (const e of message.embeds || []) parts.push(e && e.title, e && e.description);
  for (const a of message.attachments ? [...message.attachments.values()] : []) parts.push(a && (a.name || a.description));
  return parts.filter(Boolean).join('\n');
}

// ---------------- الصور ----------------
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']);
const IMAGE_HOSTS = /^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\//i;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 3;
const IMAGE_PROMPT =
  'افحص الصورة وقرّر: هل فيها أي نص مكتوب (بأي لغة أو خط أو زخرفة أو تشفير بحروف/أرقام/رموز مشابهة، حتى لو صغير أو مائل أو داخل ملصق/ميم) ' +
  'يقرأ «دودو» أو «دادو» (بالعربي أو "dodo"/"dado"/"d0d0" أو ما يشبهها بحرف أو حرفين)؟ ' +
  'جاوب بكلمة واحدة فقط: YES لو موجود، NO لو غير موجود أو غير متأكد.';
const imageVerdicts = new Map(); // attachment id ← true/false (كاش)

const imageAttachments = (message) =>
  (message.attachments ? [...message.attachments.values()] : []).filter((a) => {
    const type = String(a.contentType || '').split(';')[0].trim().toLowerCase();
    return IMAGE_TYPES.has(type) && (!a.size || a.size <= MAX_IMAGE_BYTES) && IMAGE_HOSTS.test(String(a.url || ''));
  }).slice(0, MAX_IMAGES);

let fetchImpl = (...a) => fetch(...a);
async function downloadImage(a) {
  const res = await fetchImpl(a.url, { signal: AbortSignal.timeout(15000) });
  if (!res || !res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (!buf.length || buf.length > MAX_IMAGE_BYTES) return null;
  return { mimeType: String(a.contentType).split(';')[0].trim().toLowerCase(), data: buf.toString('base64') };
}

/** @returns {Promise<boolean>} true لو الصورة فيها الكلمة الممنوعة؛ أي فشل ← false (ما نحذف بالشك) */
async function imageHasBannedWord(attachment, message) {
  const key = attachment.id || attachment.url;
  if (imageVerdicts.has(key)) return imageVerdicts.get(key);
  try {
    const img = await downloadImage(attachment);
    if (!img) return false;
    const r = await require('./gemini').generate({
      systemInstruction: 'أنت فاحص صور آلي. تجاوب بكلمة واحدة فقط: YES أو NO.',
      messages: [{ role: 'user', text: IMAGE_PROMPT, images: [img] }],
      maxOutputTokens: 8,
      temperature: 0,
      timeoutMs: 20000,
      maxAttempts: 3,
      meta: { context: 'banned_image', guildId: message.guild && message.guild.id, channelId: message.channelId }
    });
    if (!r || !r.ok) return false;
    const hit = /^\s*yes\b/i.test(String(r.text || ''));
    if (imageVerdicts.size > 500) imageVerdicts.delete(imageVerdicts.keys().next().value);
    imageVerdicts.set(key, hit);
    return hit;
  } catch (err) {
    logger.warn('كلمة ممنوعة: تعذّر فحص صورة', { error: String((err && err.message) || err).slice(0, 160) });
    return false;
  }
}

async function removeMessage(message, label) {
  const channel = message.channel;
  const me = message.guild.members && message.guild.members.me;
  const perms = channel && channel.permissionsFor && me ? channel.permissionsFor(me) : null;
  if (!perms || !perms.has(PermissionFlagsBits.ManageMessages)) {
    logger.warn('كلمة ممنوعة: البوت ناقصه صلاحية «إدارة الرسائل» بالروم', { channelId: channel && channel.id });
    return false;
  }
  try {
    require('./deleteLog').markBotAction(channel.id, label);
    await message.delete();
    return true;
  } catch (err) {
    if (!err || err.code !== 10008) logger.warn('كلمة ممنوعة: تعذّر الحذف', { code: err && err.code });
    return false;
  }
}

async function scanImages(message) {
  for (const a of imageAttachments(message)) {
    if (await imageHasBannedWord(a, message)) return removeMessage(message, 'كلمة ممنوعة داخل صورة (حذف تلقائي)');
  }
  return false;
}

/**
 * @returns {Promise<boolean>} true لو الرسالة النصية انحذفت ← المسار يوقف. فحص الصور يشتغل بالخلفية
 * (ما يأخر بقية المعالجات) وتنحذف الرسالة لما يطلع الحكم.
 */
async function handleMessage(message) {
  try {
    if (!message || !message.guild || !message.author || message.author.bot || message.webhookId || message.system) return false;
    if (hasBannedWord(textOf(message))) return await removeMessage(message, 'كلمة ممنوعة (حذف تلقائي)');
    if (process.env.BANNED_IMAGE_CHECK !== 'off' && imageAttachments(message).length) {
      const p = scanImages(message).catch(() => false);
      handleMessage._lastImageScan = p; // للاختبارات
    }
    return false;
  } catch (err) {
    logger.warn('كلمة ممنوعة: خطأ بالفحص', { error: String((err && err.message) || err).slice(0, 160) });
    return false;
  }
}

module.exports = {
  handleMessage,
  hasBannedWord,
  skeleton,
  BANNED,
  _internal: { imageHasBannedWord, imageAttachments, imageVerdicts, setFetch: (f) => { fetchImpl = f; }, tokenHit }
};
