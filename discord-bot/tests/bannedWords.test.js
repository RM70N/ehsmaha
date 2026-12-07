'use strict';

Object.assign(process.env, { DISCORD_TOKEN: 'test-token', GEMINI_API_KEY: 'test-gemini-key', CLIENT_ID: '1552260327008247879', API_BASE_URL: 'http://127.0.0.1:9', API_KEY: 'k'.repeat(40), LOG_LEVEL: 'error' });
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeGuild, makeChannel, makeMember, makeUserMessage } = require('./helpers/discordMock');
const bannedWords = require('../services/bannedWords');
const gemini = require('../services/gemini');

test('النص: دودو/دادو وسط الكلام ومشفّرة وقريبة بحرف تنمسك', () => {
  const yes = ['دودو', 'يا دودو هلا', 'دووودو', 'دُودو', 'دـودو', 'د و د و', 'د.و.د.و', 'd0d0', 'dodo', 'Dudo', 'هلادودوكيف', 'دودي', 'دودوو', 'الدودو', 'ودودو',
    'دادو', 'داادو', 'د_ا_د_و', 'يا دادو', 'D4D0', 'دو دو', 'د ودو', 'دوودو', 'هلا 🔥 دَ.و.دُو 🔥 وش علومك', 'dado'];
  for (const t of yes) assert.equal(bannedWords.hasBannedWord(t), true, t);
});

test('النص: كلمات عادية قريبة الشكل ما تنحذف (دودة، ودود، حدادون، داود…)', () => {
  const no = ['دودة', 'الدودة', 'ودود', 'حدادون', 'عداد', 'سداد', 'عبد ودود', 'احمد ودود', 'قد ودو', 'هلا وغلا', 'وش علومك', 'داود', 'يا ولد', 'المدرسة', 'دادا', ''];
  for (const t of no) assert.equal(bannedWords.hasBannedWord(t), false, t);
});

function world() {
  const guild = makeGuild();
  const channel = makeChannel(guild, { name: 'العام' });
  const member = makeMember(guild, { username: 'player' });
  const admin = makeMember(guild, { username: 'boss', admin: true });
  return { guild, channel, member, admin, del: () => guild.log.filter(([t]) => t === 'deleteMessage').length };
}

test('أي رسالة فيها دودو/دادو تنحذف (حتى من الإدارة)، والعادية والبوتات لا', async () => {
  const w = world();
  assert.equal(await bannedWords.handleMessage(makeUserMessage(w.channel, w.member, 'هلا فيكم')), false);
  assert.equal(w.del(), 0);
  assert.equal(await bannedWords.handleMessage(makeUserMessage(w.channel, w.member, 'ياخي هذا D.0.D.0 وش يسوي')), true);
  assert.equal(await bannedWords.handleMessage(makeUserMessage(w.channel, w.member, 'قول دادو')), true);
  assert.equal(await bannedWords.handleMessage(makeUserMessage(w.channel, w.admin, 'دودو')), true, 'الإدارة كمان');
  assert.equal(w.del(), 3);
  const bot = makeUserMessage(w.channel, w.member, 'دودو');
  bot.author = { ...bot.author, bot: true };
  assert.equal(await bannedWords.handleMessage(bot), false);
  assert.equal(w.del(), 3);
});

test('الصور: صورة فيها دودو/دادو (حسب Gemini) تنحذف، والعادية لا، وفشل Gemini ما يحذف', async () => {
  const w = world();
  const png = { id: 'a1', url: 'https://cdn.discordapp.com/attachments/1/2/x.png', contentType: 'image/png', size: 1000, name: 'x.png' };
  bannedWords._internal.setFetch(async () => ({ ok: true, arrayBuffer: async () => Buffer.from('fakepng') }));
  const prompts = [];
  let answer = 'YES';
  gemini.setGenerator(async ({ contents }) => {
    prompts.push(JSON.stringify(contents).includes('inlineData'));
    if (answer === 'ERR') throw new Error('boom');
    return answer;
  });
  const send = async (id, text = '') => {
    const m = makeUserMessage(w.channel, w.member, text, { attachments: [{ ...png, id }] });
    await bannedWords.handleMessage(m);
    await bannedWords.handleMessage._lastImageScan;
  };
  try {
    await send('i1', 'شوفوا');
    assert.equal(w.del(), 1, 'الصورة فيها الكلمة ← انحذفت');
    assert.equal(prompts[0], true, 'الصورة انرسلت لـGemini');
    answer = 'NO';
    await send('i2');
    assert.equal(w.del(), 1, 'صورة عادية ما تنحذف');
    answer = 'ERR';
    gemini._internal.reset();
    await send('i3');
    assert.equal(w.del(), 1, 'فشل Gemini ← ما نحذف بالشك');
    // اسم الملف نفسه فيه الكلمة ← يُحذف بدون Gemini
    const named = makeUserMessage(w.channel, w.member, '', { attachments: [{ ...png, id: 'i4', name: 'dodo.png' }] });
    assert.equal(await bannedWords.handleMessage(named), true);
    // نفس الصورة مرتين ← حكم الكاش (ما نسأل Gemini مرة ثانية)
    answer = 'YES';
    const before = prompts.length;
    await send('i1');
    assert.equal(prompts.length, before);
    assert.equal(w.del(), 3);
  } finally {
    gemini.setGenerator(null);
    bannedWords._internal.imageVerdicts.clear();
  }
});

test('تشفيرات وأشكال زخرفية: مسافات/نقاط كثيرة، أسطر، أحرف مربعة/دايرية/أعلام، سيريلي، Morse/Base64/Hex/ROT13', () => {
  const yes = ['د         و.       د.      و', 'د\nو\nد\nو', '🇩 🇴 🇩 🇴', '🅓🅞🅓🅞', 'ⓓⓞⓓⓞ', 'ｄｏｄｏ', '𝗱𝗼𝗱𝗼', 'ﺩﻭﺩﻭ', 'dоdо', 'dаdо', 'qbqb', 'qnqb',
    '-.. --- -.. ---', '-.. .- -.. ---', 'ZG9kbw==', '64 6f 64 6f', '646f646f', '01100100 01101111 01100100 01101111', 'ZGFkbw=='];
  for (const t of yes) assert.equal(bannedWords.hasBannedWord(t), true, t);
  for (const t of ['hello world', 'test 123 abc', 'dad', 'ok', '2024-01-01', 'dodgy', 'نعم', 'وش علومك']) assert.equal(bannedWords.hasBannedWord(t), false, t);
});

test('حروف برسائل منفصلة: د أو و لحالها تنحذف فوراً، وتسلسل الحروف (د ا د و) ينحذف كله، وكلام الشخص العادي يفك التسلسل', async () => {
  const w = world();
  const m = (member, text) => makeUserMessage(w.channel, member, text);
  // د و د و ← كل حرف يتحذف لحاله
  for (const ch of ['د', 'و', 'د.', 'و']) assert.equal(await bannedWords.handleMessage(m(w.member, ch)), true, ch);
  assert.equal(w.del(), 4);
  // د ا د و ← "د" و"و" فوراً، و"ا" لحظة اكتمال الكلمة
  const before = w.del();
  assert.equal(await bannedWords.handleMessage(m(w.member, 'd')), true);
  assert.equal(await bannedWords.handleMessage(m(w.member, 'a')), false, 'ا لحالها مو كلمة بعد');
  assert.equal(await bannedWords.handleMessage(m(w.member, 'd')), true);
  assert.equal(w.del() - before, 2);
  assert.equal(await bannedWords.handleMessage(m(w.member, 'o')), true);
  assert.equal(w.del() - before, 4, "انحذف حرف الـa أيضاً بعد اكتمال دادو");
  // رسالة عادية بالنص تقطع التسلسل، وشخص ثاني ما يتأثر بحروف غيره
  assert.equal(await bannedWords.handleMessage(m(w.member, 'a')), false);
  assert.equal(await bannedWords.handleMessage(m(w.member, 'هلا فيكم')), false);
  assert.equal(await bannedWords.handleMessage(m(w.admin, 'ا')), false);
});

test('«ددو» + طرق كتابة أوسع (حروف متباعدة، w/ۆ، تكرار) تنحذف، وكلمات عادية لا', () => {
  for (const t of ['ددو', 'يا ددو هلا', 'دددوووو', 'د د و', 'د دو', 'dwdw', 'دۆدۆ', 'دوذو', 'D.D.O', 'dd0', 'dod0']) assert.equal(bannedWords.hasBannedWord(t), true, t);
  for (const t of ['دو', 'دول', 'مدود', 'ودود', 'دودة', 'ممدود', 'هلا']) assert.equal(bannedWords.hasBannedWord(t), false, t);
});

test('رسائل قصيرة موزّعة (د ← د ← و) و(دو ← دو) تنحذف كلها', async () => {
  const w = world();
  const m = (text) => makeUserMessage(w.channel, w.member, text);
  assert.equal(await bannedWords.handleMessage(m('د')), true);
  assert.equal(await bannedWords.handleMessage(m('د')), true);
  assert.equal(await bannedWords.handleMessage(m('و')), true);
  const before = w.del();
  assert.equal(await bannedWords.handleMessage(m('دا')), false);
  assert.equal(await bannedWords.handleMessage(m('دو')), true, 'دا + دو = دادو');
  assert.equal(w.del() - before, 2);
});

test('كاشف Gemini: دفعة وحدة لكل الرسائل، يحذف المخالفة فقط، كاش، وتوقف عند فشل الحصة', async () => {
  process.env.BANNED_AI_CHECK = 'on';
  process.env.BANNED_AI_WINDOW_MS = '600000';
  bannedWords._internal.resetAi();
  const w = world();
  const sent = [];
  let reply = '{"delete":[2]}';
  gemini.setGenerator(async ({ contents }) => { sent.push(JSON.stringify(contents)); if (reply === 'ERR') throw Object.assign(new Error('429 quota'), { status: 429 }); return reply; });
  const m = (text) => makeUserMessage(w.channel, w.member, text);
  try {
    const a = m('هلا والله فيكم');
    const b = m('وش رايكم بـ توتو يا شباب');
    const c = m('عادي جدا');
    for (const x of [a, b, c]) assert.equal(await bannedWords.handleMessage(x), false);
    assert.equal(bannedWords._internal.aiQueue.length, 3);
    const removed = await bannedWords._internal.flushAi();
    assert.equal(sent.length, 1, 'طلب واحد للدفعة كلها');
    assert.equal(removed, 1);
    assert.equal(w.del(), 1);
    assert.match(sent[0], /توتو/);
    // نفس النص مرة ثانية ← كاش (بدون طلب)، والمخالف يتحذف مباشرة
    assert.equal(await bannedWords.handleMessage(m('وش رايكم بـ توتو يا شباب')), false);
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(sent.length, 1);
    assert.equal(w.del(), 2);
    // رسائل بلا حروف ما تنفحص
    await bannedWords.handleMessage(m('😂😂'));
    await bannedWords.handleMessage(m('https://example.com'));
    assert.equal(bannedWords._internal.aiQueue.length, 0);
    // فشل الحصة ← إيقاف الفحص الذكي مؤقتاً (بدون حذف أي شي)
    reply = 'ERR';
    await bannedWords.handleMessage(m('رسالة جديدة كلياً هنا'));
    assert.equal(await bannedWords._internal.flushAi(), 0);
    assert.ok(bannedWords._internal.getPausedUntil() > Date.now());
    await bannedWords.handleMessage(m('رسالة أخرى مختلفة'));
    assert.equal(bannedWords._internal.aiQueue.length, 0, 'موقوف ما نجمع');
  } finally {
    gemini.setGenerator(null);
    delete process.env.BANNED_AI_CHECK;
    delete process.env.BANNED_AI_WINDOW_MS;
    bannedWords._internal.resetAi();
  }
});
