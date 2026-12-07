'use strict';

// كلمات ممنوعة («دودو» و«دادو»): أي رسالة فيها الكلمة (من أي شخص، حتى الإدارة) تنحذف تلقائياً وبصمت.
//  • النص: مطابقة ذكية تلقط الكلمة وسط الكلام، ومشفّرة (تشكيل/تطويل/تكرار حروف/رموز بين الحروف/حروف متباعدة
//    "د و د و"/أرقام وحروف لاتينية شبيهة d0d0 dodo dudu)، وكل كلمة قريبة منها بحرف واحد (دودي، دوودو…).
//  • الصور: أي صورة مرفقة تنفحص بـGemini (قراءة النص داخل الصورة) وتنحذف لو فيها دودو/دادو بأي خط أو تشفير.
//    لو Gemini غير متاح وقتها ما نحذف (نفتح الباب بدل ما نحذف صور بريئة).
// الإضافة: أضف الكلمة لـBANNED أو عبر BANNED_WORDS (مفصولة بفاصلة) بمتغيرات البيئة. تعطيل فحص الصور: BANNED_IMAGE_CHECK=off.

const { PermissionFlagsBits } = require('discord.js');
const logger = require('../utils/logger');

const BANNED = ['دودو', 'دادو', 'ددو']; // «ددو» تُفحص بمنطق خاص (تكرار الدال) — انظر DD_RE
const extra = (process.env.BANNED_WORDS || '').split(',').map((s) => s.trim()).filter(Boolean);

const DIACRITICS = /[ً-ٰٟـ]/g; // تشكيل + تطويل
const ZERO_WIDTH = /[​-‏‪-‮⁦-⁩﻿­]/g;
const LATIN = { d: 'د', o: 'و', u: 'و', w: 'و', a: 'ا', e: 'ا', '0': 'و', '@': 'ا', '4': 'ا', '$': 'س' };
const ARABIC_FOLD = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ۏ': 'و', 'ۆ': 'و', 'ۇ': 'و', 'ۋ': 'و', 'ۉ': 'و', 'ۄ': 'و', 'ٶ': 'و', 'ٷ': 'و', 'ذ': 'د', 'ڈ': 'د', 'ڊ': 'د', 'ڏ': 'د', 'ڌ': 'د', 'ڍ': 'د', 'ډ': 'د', 'ڐ': 'د', 'ئ': 'ي', 'ٲ': 'ا', 'ٳ': 'ا', 'ٵ': 'ا' };
const AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };

// حروف تشبه اللاتيني/العربي من أبجديات ثانية (سيريلي/يوناني/…) ← الحرف المقصود
const HOMOGLYPHS = {
  'о': 'o', 'ο': 'o', 'օ': 'o', 'ס': 'o', 'ᴏ': 'o', 'ø': 'o', 'ö': 'o', 'ó': 'o', 'ò': 'o', 'ô': 'o', 'õ': 'o', 'ō': 'o', 'ŏ': 'o', 'ő': 'o',
  'а': 'a', 'α': 'a', 'à': 'a', 'á': 'a', 'â': 'a', 'ã': 'a', 'ä': 'a', 'å': 'a', 'ā': 'a', 'ă': 'a', 'ą': 'a',
  'ԁ': 'd', 'ɗ': 'd', 'ď': 'd', 'đ': 'd', 'ḋ': 'd', 'ḍ': 'd', 'ð': 'd', 'д': 'd', 'ᴅ': 'd',
  'υ': 'u', 'ս': 'u', 'ü': 'u', 'ú': 'u', 'ù': 'u', 'û': 'u', 'ū': 'u', 'ŭ': 'u', 'ů': 'u', 'ű': 'u', 'ų': 'u',
  'е': 'e', 'ε': 'e', 'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'ē': 'e', 'ė': 'e', 'ę': 'e', 'ě': 'e'
};
// أحرف زخرفية: مربعة/دايرية سالبة/مؤشرات الدول (🇩 🇴) ← لاتيني عادي
const LETTER_BLOCKS = [0x1f130, 0x1f150, 0x1f170, 0x1f1e6, 0x1f1a5 /* ما فيها شي مفيد، تتجاهل */];
function decorativeLatin(cp) {
  for (const base of LETTER_BLOCKS.slice(0, 4)) if (cp >= base && cp < base + 26) return String.fromCharCode(97 + cp - base);
  return null;
}

/** حرف واحد ← شكله الموحّد (عربي مبسّط). غير الحروف/الأرقام ← '' (رمز فاصل يُحذف) */
function foldChar(ch) {
  const deco = decorativeLatin(ch.codePointAt(0));
  const c = deco || HOMOGLYPHS[ch] || AR_DIGITS[ch] || ch;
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

/** مثل skeleton بدون دمج الحروف المكررة (لكلمة «ددو» اللي تكرار الدال جزء منها) */
function fold(token) {
  let out = '';
  for (const ch of String(token || '').normalize('NFKC').replace(ZERO_WIDTH, '').replace(DIACRITICS, '')) out += foldChar(ch);
  return out;
}
const DD_RE = /د{2,}و/; // «ددو» (وأي تطويل: دددوووو) وسط الكلام
const DD_EXACT = /^د{2,}و+$/;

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

// ---------- ترميزات: Morse / Base64 / Hex / Binary / ROT13 ----------
const MORSE = { '.-': 'a', '-...': 'b', '-.-.': 'c', '-..': 'd', '.': 'e', '..-.': 'f', '--.': 'g', '....': 'h', '..': 'i', '.---': 'j', '-.-': 'k', '.-..': 'l', '--': 'm', '-.': 'n', '---': 'o', '.--.': 'p', '--.-': 'q', '.-.': 'r', '...': 's', '-': 't', '..-': 'u', '...-': 'v', '.--': 'w', '-..-': 'x', '-.--': 'y', '--..': 'z', '-----': '0' };
const rot13 = (t) => t.replace(/[a-z]/gi, (c) => String.fromCharCode(((c.toLowerCase().charCodeAt(0) - 97 + 13) % 26) + (c === c.toLowerCase() ? 97 : 65)));
const printable = (s) => /^[\x20-\x7e\u0600-\u06ff]+$/.test(s);
function decodedVariants(raw) {
  const out = [];
  const t = raw.trim();
  if (/[a-z]/i.test(t)) out.push(rot13(t));
  // Morse: رموز . - / ومسافات فقط
  if (/^[.\-_/·•–—\s]{5,}$/.test(t) && /[.\-–—·•_]/.test(t)) {
    const word = t.replace(/[–—_]/g, '-').replace(/[·•]/g, '.').split(/\s*\/\s*|\s{3,}/).map((w) => w.trim().split(/\s+/).map((c) => MORSE[c] || '').join('')).join(' ');
    if (word.trim()) out.push(word);
  }
  if (/^(?:[0-9a-f]{2}[\s,]+){3,}[0-9a-f]{2}$/i.test(t)) { // هيكس بمسافات
    const s = Buffer.from(t.replace(/[\s,]/g, ''), 'hex').toString('latin1');
    if (printable(s)) out.push(s);
  }
  for (const tok of t.split(/\s+/)) {
    const bare = tok.replace(/^[^\w+/=]+|[^\w+/=]+$/g, '');
    if (/^(?:[01]{8}[\s,]*){3,}$/.test(t)) { // ثنائي
      out.push(t.match(/[01]{8}/g).map((b) => String.fromCharCode(parseInt(b, 2))).join(''));
      break;
    }
    if (bare.length >= 6 && /^(?:[0-9a-f]{2}){3,}$/i.test(bare)) {
      const s = Buffer.from(bare, 'hex').toString('latin1');
      if (printable(s)) out.push(s);
    }
    if (bare.length >= 8 && /^[A-Za-z0-9+/]+={0,2}$/.test(bare)) {
      try {
        const s = Buffer.from(bare, 'base64').toString('utf8');
        if (printable(s)) out.push(s);
      } catch (_) { /* ما هو base64 */ }
    }
  }
  return out;
}

function hasBannedWord(text, depth = 0) {
  const raw = normalizeText(text);
  if (depth === 0 && raw.trim()) {
    for (const v of decodedVariants(raw)) if (hasBannedWord(v, 1)) return true;
  }
  if (!raw.trim()) return false;
  const tokens = raw.split(/\s+/).filter(Boolean);
  const sks = tokens.map(skeleton);
  const folds = tokens.map(fold);
  if (sks.some(tokenHit)) return true;
  if (folds.some((f) => DD_RE.test(f))) return true;
  // حروف متباعدة بمسافات: كل رمز بين المسافات حرف/حرفين ← "د و د و" / "د ودو" / "دو دو"
  for (let i = 0; i < sks.length; i++) {
    let joined = '';
    for (let j = i; j < sks.length && j < i + 4; j++) {
      if (!sks[j]) continue;
      joined += sks[j];
      if (j > i && TARGETS.includes(skeleton(joined))) return true;
      if (joined.length > 5) break;
    }
    // «ددو» بحروف متباعدة: د د و / د دو
    let jf = '';
    for (let j = i; j < folds.length && j < i + 4; j++) {
      if (!folds[j]) continue;
      jf += folds[j];
      if (j > i && DD_EXACT.test(jf)) return true;
      if (jf.length > 6) break;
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

// ---------- حروف متفرقة برسائل منفصلة (د ← و ← د ← و) ----------
const SEQ_TTL_MS = 90 * 1000;
const SEQ_MAX = 8;
const letterRuns = new Map(); // guild:channel:user ← [{ at, sk, message }]

// رسالة قصيرة (حرف إلى 3 حروف) ← قطعة محتملة من كلمة موزّعة على رسائل
const shortPiece = (message) => {
  const raw = normalizeText(message.content).replace(/\s+/g, '');
  if (!raw || raw.length > 6 || (message.attachments && message.attachments.size)) return null;
  const sk = skeleton(raw);
  return sk.length >= 1 && sk.length <= 3 ? { sk, fk: fold(raw) } : null;
};

async function trackLetters(message) {
  const key = `${message.guild.id}:${message.channelId}:${message.author.id}`;
  const piece = shortPiece(message);
  if (!piece) {
    letterRuns.delete(key);
    return false;
  }
  const { sk, fk } = piece;
  const now = Date.now();
  if (letterRuns.size > 2000) for (const [k, v] of letterRuns) if (!v.length || now - v[v.length - 1].at > SEQ_TTL_MS) letterRuns.delete(k);
  const run = (letterRuns.get(key) || []).filter((e) => now - e.at < SEQ_TTL_MS).slice(-(SEQ_MAX - 1));
  run.push({ at: now, sk, fk, message });
  letterRuns.set(key, run);
  // د أو و لحالها ← تنحذف فوراً (نفس منطق "حرف من الكلمة")
  const lone = fk === 'د' || fk === 'و';
  // تسلسل قطع يكوّن الكلمة ← نحذف كل أجزائها (قطعتين فأكثر)
  const joined = run.map((e) => e.sk).join('');
  const joinedFold = run.map((e) => e.fk).join('');
  const seq = run.length >= 2 && (tokenHit(skeleton(joined)) || DD_RE.test(joinedFold));
  if (!lone && !seq) return false;
  const victims = seq ? run : [run[run.length - 1]];
  if (seq) letterRuns.delete(key);
  let current = false;
  for (const v of victims) {
    if (v.done) continue; // انحذفت قبل (حرف د/و لحالها)
    const ok = await removeMessage(v.message, 'كلمة ممنوعة مكتوبة بحروف متفرقة (حذف تلقائي)');
    if (ok) v.done = true;
    if (ok && v.message === message) current = true;
  }
  return current;
}

// ---------------- كاشف Gemini للتحايلات الجديدة ----------------
// يفحص الرسائل اللي عدّت من الفلتر المحلي (المجاني) عشان يلقط أي طريقة كتابة جديدة (صوتية/مشفرة/بلغات ثانية).
// توفير الحصة: (1) الرسائل تتجمّع بدفعة وحدة كل ~4 ثوانٍ لكل السيرفر (طلب واحد لعشرات الرسائل)،
// (2) كاش بالنص (نفس الكلام ما ينفحص مرتين)، (3) تجاهل الرسائل اللي ما فيها حروف/كلمات، (4) سقف بالساعة واليوم،
// (5) لو الحصة خلصت أو فيه خطأ نوقف الفحص الذكي دقائق ونكمل بالفلتر المحلي بس. تعطيل: BANNED_AI_CHECK=off.
const AI_WINDOW_MS = () => Number(process.env.BANNED_AI_WINDOW_MS) || 4000;
const AI_BATCH_MAX = 25;
const AI_TEXT_MAX = 300;
const AI_HOURLY = () => Number(process.env.BANNED_AI_HOURLY) || 90;
const AI_DAILY = () => Number(process.env.BANNED_AI_DAILY) || 700;
const AI_PAUSE_MS = 10 * 60 * 1000;
const aiQueue = [];
const aiVerdicts = new Map(); // نص موحّد ← true/false
const aiCalls = []; // أوقات الطلبات (آخر 24 ساعة)
let aiTimer = null;
let aiPausedUntil = 0;

const AI_SYSTEM =
  'أنت فاحص رسائل آلي لسيرفر ديسكورد. مهمتك الوحيدة اكتشاف الرسائل اللي فيها الكلمات الممنوعة «دودو» أو «دادو» أو «ددو»، بأي شكل: ' +
  'مكتوبة عادي، أو وسط كلام، أو بحروف متباعدة أو برموز/نقاط/إيموجي بين الحروف، أو بأحرف لاتينية أو أرقام أو أبجديات ثانية تشبهها (dodo, d0d0, дoдo)، ' +
  'أو بنطق قريب جداً (حرف مختلف أو زايد)، أو مشفّرة (مورس، Base64، هيكس، ROT13، معكوسة، رموز)، أو بالحروف مفرّقة على أسطر. ' +
  'لا تعتبر كلمات عادية لها معنى مختلف مخالفة: دودة، ودود، داود، حداد، عداد، سداد وما شابهها. ' +
  'ردّك JSON فقط بهالشكل: {"delete":[أرقام الرسائل المخالفة]} وفاضي {"delete":[]} لو ما فيه مخالفة. عند الشك لا تضف الرقم.';

function aiBudgetLeft() {
  const now = Date.now();
  while (aiCalls.length && now - aiCalls[0] > 24 * 3600 * 1000) aiCalls.shift();
  const hour = aiCalls.filter((t) => now - t < 3600 * 1000).length;
  return hour < AI_HOURLY() && aiCalls.length < AI_DAILY();
}

const aiKey = (text) => skeleton(text) + '|' + text.length;
const looksChecked = (text) => /[\p{L}\p{N}]/u.test(text) && text.replace(/[\s\p{P}\p{S}]/gu, '').length >= 2;

function enqueueAi(message, text) {
  const mode = process.env.BANNED_AI_CHECK;
  if (mode === 'off' || (process.env.NODE_TEST_CONTEXT && mode !== 'on') || Date.now() < aiPausedUntil) return; // تحت الاختبارات الآلية مطفي إلا لو انطلب

  const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, AI_TEXT_MAX);
  if (!looksChecked(clean)) return;
  // رابط/منشن فقط ← ما يحتاج فحص
  if (/^(<[@#:][^>]+>\s*|https?:\/\/\S+\s*)+$/i.test(clean)) return;
  const key = aiKey(clean);
  if (aiVerdicts.has(key)) {
    if (aiVerdicts.get(key)) removeMessage(message, 'كلمة ممنوعة (كشف ذكي)').catch(() => null);
    return;
  }
  aiQueue.push({ message, text: clean, key });
  if (aiQueue.length >= AI_BATCH_MAX) {
    flushAi().catch(() => null);
  } else if (!aiTimer) {
    aiTimer = setTimeout(() => flushAi().catch(() => null), AI_WINDOW_MS());
    if (aiTimer.unref) aiTimer.unref();
  }
}

async function flushAi() {
  if (aiTimer) clearTimeout(aiTimer);
  aiTimer = null;
  const batch = aiQueue.splice(0, AI_BATCH_MAX);
  if (!batch.length) return 0;
  if (aiQueue.length) aiTimer = setTimeout(() => flushAi().catch(() => null), AI_WINDOW_MS());
  if (aiTimer && aiTimer.unref) aiTimer.unref();
  if (Date.now() < aiPausedUntil || !aiBudgetLeft()) return 0;
  aiCalls.push(Date.now());
  let flagged = [];
  try {
    const list = batch.map((b, i) => `[${i + 1}] ${JSON.stringify(b.text)}`).join('\n');
    const r = await require('./gemini').generate({
      systemInstruction: AI_SYSTEM,
      messages: [{ role: 'user', text: `افحص هذي الرسائل:\n${list}` }],
      json: true,
      maxOutputTokens: 120,
      temperature: 0,
      timeoutMs: 15000,
      maxAttempts: 2,
      meta: { context: 'banned_ai', guildId: batch[0].message.guild && batch[0].message.guild.id }
    });
    if (!r || !r.ok) {
      aiPausedUntil = Date.now() + (['RATE_LIMIT', 'BILLING', 'MODEL_NOT_FOUND', 'AUTH'].includes(r && r.code) ? AI_PAUSE_MS : 60 * 1000);
      return 0;
    }
    const parsed = JSON.parse(String(r.text || '{}').replace(/^```(?:json)?|```$/gim, '').trim());
    flagged = (Array.isArray(parsed.delete) ? parsed.delete : []).map((n) => Number(n)).filter((n) => n >= 1 && n <= batch.length);
  } catch (err) {
    logger.warn('كلمة ممنوعة: تعذّر الكشف الذكي', { error: String((err && err.message) || err).slice(0, 160) });
    aiPausedUntil = Date.now() + 60 * 1000;
    return 0;
  }
  if (aiVerdicts.size > 3000) aiVerdicts.delete(aiVerdicts.keys().next().value);
  batch.forEach((b, i) => aiVerdicts.set(b.key, flagged.includes(i + 1)));
  let removed = 0;
  for (const n of flagged) {
    const b = batch[n - 1];
    logger.info('🛡️ كشف ذكي لكلمة ممنوعة (أضفها للفلتر المحلي لو تتكرر)', { text: b.text.slice(0, 120) });
    if (await removeMessage(b.message, 'كلمة ممنوعة (كشف ذكي)')) removed += 1;
  }
  return removed;
}

/**
 * @returns {Promise<boolean>} true لو الرسالة النصية انحذفت ← المسار يوقف. فحص الصور يشتغل بالخلفية
 * (ما يأخر بقية المعالجات) وتنحذف الرسالة لما يطلع الحكم.
 */
async function handleMessage(message) {
  try {
    if (!message || !message.guild || !message.author || message.author.bot || message.webhookId || message.system) return false;
    if (hasBannedWord(textOf(message))) return await removeMessage(message, 'كلمة ممنوعة (حذف تلقائي)');
    if (await trackLetters(message)) return true;
    enqueueAi(message, textOf(message));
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
  _internal: { flushAi, aiQueue, aiVerdicts, aiCalls, resetAi: () => { aiQueue.length = 0; aiVerdicts.clear(); aiCalls.length = 0; aiPausedUntil = 0; if (aiTimer) clearTimeout(aiTimer); aiTimer = null; }, getPausedUntil: () => aiPausedUntil, letterRuns, imageHasBannedWord, imageAttachments, imageVerdicts, setFetch: (f) => { fetchImpl = f; }, tokenHit }
};
