'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { makeGuild, makeChannel, makeMember, makeUserMessage } = require('./helpers/discordMock');
const bannedWords = require('../services/bannedWords');

test('المطابقة: دودو بأشكالها (تشكيل/تطويل/تكرار حروف/فواصل) تنمسك، والكلمات الشبيهة لا', () => {
  for (const t of ['دودو', 'يا دودو هلا', 'دووودو', 'دُودو', 'دـودو', 'د و د و', 'د.و.د.و', 'هلا دودو!', 'DODO دودو']) assert.equal(bannedWords.hasBannedWord(t), true, t);
  for (const t of ['مدودون', 'دودوان', 'عادي جداً', 'ددو', 'وش علومك', '']) assert.equal(bannedWords.hasBannedWord(t), false, t);
});

test('أي رسالة فيها دودو تنحذف تلقائياً (حتى من الإدارة)، والرسائل العادية والبوتات لا', async () => {
  const guild = makeGuild();
  const channel = makeChannel(guild, { name: 'العام' });
  const member = makeMember(guild, { username: 'player' });
  const admin = makeMember(guild, { username: 'boss', admin: true });
  const del = () => guild.log.filter(([t]) => t === 'deleteMessage').length;

  assert.equal(await bannedWords.handleMessage(makeUserMessage(channel, member, 'هلا فيكم')), false);
  assert.equal(del(), 0);
  assert.equal(await bannedWords.handleMessage(makeUserMessage(channel, member, 'دودو')), true);
  assert.equal(del(), 1);
  assert.equal(await bannedWords.handleMessage(makeUserMessage(channel, member, 'ياخي هذا دودو وش يسوي هنا')), true);
  assert.equal(del(), 2);
  assert.equal(await bannedWords.handleMessage(makeUserMessage(channel, admin, 'دودو')), true, 'الإدارة كمان');
  assert.equal(del(), 3);
  const bot = makeUserMessage(channel, member, 'دودو');
  bot.author = { ...bot.author, bot: true };
  assert.equal(await bannedWords.handleMessage(bot), false, 'رسائل البوتات لا');
  assert.equal(del(), 3);
});
