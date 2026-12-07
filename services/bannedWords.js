'use strict';

// كلمات ممنوعة: أي رسالة فيها الكلمة (من أي شخص، حتى الإدارة) تنحذف تلقائياً وبصمت.
// المطابقة بالكلمة كاملة بعد توحيد الكتابة: بدون تشكيل/تطويل، وتكرار الحروف ("دووودو") ونقاط بين الحروف يُحسب نفس الكلمة.
// الإضافة: أضف الكلمة لـBANNED أو عبر BANNED_WORDS (مفصولة بفاصلة) بمتغيرات البيئة.

const { PermissionFlagsBits } = require('discord.js');
const logger = require('../utils/logger');

const BANNED = ['دودو'];
const DIACRITICS = /[ً-ٰٟـ]/g; // تشكيل + تطويل
const ZERO_WIDTH = /[​-‏‪-‮⁦-⁩﻿]/g;

const normalize = (t) =>
  String(t || '')
    .normalize('NFKC')
    .replace(ZERO_WIDTH, '')
    .replace(DIACRITICS, '')
    .toLowerCase();

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// "دودو" ← د+ [فاصل؟] و+ [فاصل؟] د+ [فاصل؟] و+ ، وبحدود كلمة (ما يلقط "مدودون")
function buildMatcher(words) {
  const patterns = words
    .map((w) => normalize(w).replace(/\s+/g, ''))
    .filter(Boolean)
    .map((w) => [...w].map((c) => `${escape(c)}+`).join('[\\s._\\-*]{0,2}'));
  if (!patterns.length) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${patterns.join('|')})(?![\\p{L}\\p{N}])`, 'iu');
}

const extra = (process.env.BANNED_WORDS || '').split(',').map((s) => s.trim()).filter(Boolean);
const matcher = buildMatcher([...BANNED, ...extra]);

const hasBannedWord = (text) => !!matcher && matcher.test(normalize(text));

// نص الرسالة + نصوص الإمبد (لو أحد حطها بإمبد/ردّ)
function textOf(message) {
  const parts = [message.content];
  for (const e of message.embeds || []) parts.push(e && e.title, e && e.description);
  return parts.filter(Boolean).join('\n');
}

/** @returns {Promise<boolean>} true لو الرسالة انحذفت (أو لازم تنحذف ما قدرنا) ← المسار يوقف */
async function handleMessage(message) {
  try {
    if (!message || !message.guild || !message.author || message.author.bot || message.webhookId || message.system) return false;
    if (!hasBannedWord(textOf(message))) return false;
    const channel = message.channel;
    const me = message.guild.members && message.guild.members.me;
    const perms = channel && channel.permissionsFor && me ? channel.permissionsFor(me) : null;
    if (!perms || !perms.has(PermissionFlagsBits.ManageMessages)) {
      logger.warn('كلمة ممنوعة: البوت ناقصه صلاحية «إدارة الرسائل» بالروم', { channelId: channel && channel.id });
      return false;
    }
    require('./deleteLog').markBotAction(channel.id, 'كلمة ممنوعة (حذف تلقائي)');
    await message.delete();
    return true;
  } catch (err) {
    if (!err || err.code !== 10008) logger.warn('كلمة ممنوعة: تعذّر الحذف', { code: err && err.code });
    return false;
  }
}

module.exports = { handleMessage, hasBannedWord, normalize, BANNED };
