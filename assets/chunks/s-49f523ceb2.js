
// ==================== PRICE GUESS STATE ====================
let pgsApiKey = '';
let pgsUser = '';
let pgsKeyword = '';
let pgsProductName = '';
let pgsPrice = 0;           // السعر الحقيقي
let pgsGameStatus = 'waiting';
let pgsParticipants = new Map();
let pgsPendingFollowers = new Map();
let pgsAttempts = new Map();   // uniqueId -> عدد المحاولات
let pgsBlind = false;          // BATMISH حدث «السعر السري»: لا يُعرض اتجاه الفرق (أعلى/أقل)
let pgsGroupBonus = false;     // BATMISH حدث «تخمين جماعي»: إن قاربت متوسطات التخمين السعر ينال كل مخمّن نقطة
let pgsDouble2x = false;       // BATMISH حدث «السعر المضاعف»: فائز الجولة بنقطتين
let pgsAllGuesses = [];
let pgsBestGuess = null;       // { user, value, diff }
let PGS_MAX_ATTEMPTS = 2;      // overridden per-round from moderator settings
let pgsKicked = new Set();
let pgsKickedDuringRound = new Set(); // uniqueIds مطرودين من الستريمر أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد (منفصل عن pgsKicked الخاص باستنفاد المحاولات)
let pgsWs = null;
let pgsReconnectTimer = null;
let pgsConnectedOnce = false;
let pgsReconnectAttempts = 0;

function goSetupPriceGuess() { show('setup-priceguess'); modInitAdvancedSection('priceguess'); }

// ==================== LAUNCH ====================
function launchPriceGuess() {
    pgsApiKey = getTikTokApiKey();
  pgsUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['pgs'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['pgs'];
  pgsKeyword    = document.getElementById('pgs-kw').value.trim();
  pgsProductName = document.getElementById('pgs-product').value.trim();
  const priceRaw = document.getElementById('pgs-price').value.trim();

  if (!homeHasActiveConnection() || !pgsUser) return pgsSetStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!pgsKeyword)     return pgsSetStatus('err','⚠️ أدخل الكلمة المفتاحية');
  if (!pgsProductName) return pgsSetStatus('err','⚠️ أدخل اسم المنتج');
  if (!priceRaw || isNaN(Number(priceRaw)) || Number(priceRaw) <= 0)
    return pgsSetStatus('err','⚠️ أدخل سعراً صحيحاً بالأرقام فقط');

  pgsPrice = Number(priceRaw);
  scoreCurrentStreamer = pgsUser;
  ownerRegisterActiveStreamer('pgs', pgsUser, gamePlatform['pgs'], 'تخمين السعر');
  contestNoteActivity();
  liveCommandsBoot('pgs', pgsLiveCommandHandlers);

  pgsSetStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-pgs-launch').disabled = true;
  initPGSDashboard();
  show('priceguess');
  homeRegisterGameListener('pgs', pgsHandleEvent);
  document.getElementById('btn-pgs-launch').disabled = false;
  document.getElementById('pgs-status').className = 'status-msg';
}

function pgsSetStatus(type, msg) {
  const el = document.getElementById('pgs-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== DASHBOARD INIT ====================
function initPGSDashboard() {
  document.getElementById('pgs-live-user').textContent = strongestStreamerBadgePrefix(pgsUser) + '@' + pgsUser;
  document.getElementById('pgs-kw-show').textContent = pgsKeyword;
  document.getElementById('pgs-p-count').textContent = '0';
  document.getElementById('pgs-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('pgs-guesses-board').innerHTML = '<div class="empty"><div class="empty-icon">💰</div><div class="empty-txt">اضغط "ابدأ الراوند" للبدء</div></div>';
  document.getElementById('pgs-chat-list').innerHTML = '';
  document.getElementById('pgs-product-box').style.display = 'none';
  document.getElementById('pgs-attempts-wrap').style.display = 'none';
  document.getElementById('pgs-no-winner-box').style.display = 'none';
  document.getElementById('pgs-attempts-bar').innerHTML = '';
  pgsParticipants.clear();
  pgsPendingFollowers.clear();
  pgsAttempts.clear();
  pgsBestGuess = null;
  pgsKicked.clear();
  pgsKickedDuringRound.clear();
  pgsGameStatus = 'waiting';
  pgsConnectedOnce = false;
  pgsSetGameStatus('waiting');
  pgsSetDot('connecting');
}

// ==================== WEBSOCKET ====================
function connectPgsKick() {
  if (pgsReconnectTimer) { clearTimeout(pgsReconnectTimer); pgsReconnectTimer = null; }
  if (pgsWs) { try { pgsWs.close(1000); } catch(e){} pgsWs = null; }
  pgsSetDot('connecting');
  const kickUser = (document.getElementById('pgs-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); pgsSetDot('off'); return; }
  pgsWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; pgsHandleEvent(evt); },
    () => { pgsSetDot('on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      pgsSetDot('off');
      if (gamePlatform['pgs'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      pgsReconnectAttempts++;
      if (pgsReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      pgsReconnectTimer = setTimeout(connectPgsKick, 4000);
    }
  );
}

function connectPgsYouTube() {
  if (pgsReconnectTimer) { clearTimeout(pgsReconnectTimer); pgsReconnectTimer = null; }
  if (pgsWs) { try { pgsWs.close(1000); } catch(e){} pgsWs = null; }
  pgsSetDot('connecting');
  const ytUser = (document.getElementById('pgs-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); pgsSetDot('off'); return; }
  pgsWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; pgsHandleEvent(evt); },
    () => { pgsSetDot('on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      pgsSetDot('off');
      if (gamePlatform['pgs'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      pgsReconnectAttempts++;
      if (pgsReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      pgsReconnectTimer = setTimeout(connectPgsYouTube, 6000);
    }
  );
}

function connectPgsTwitch() {
  if (pgsReconnectTimer) { clearTimeout(pgsReconnectTimer); pgsReconnectTimer = null; }
  if (pgsWs) { try { pgsWs.close(1000); } catch(e){} pgsWs = null; }
  pgsSetDot('connecting');
  pgsWs = twitchOpenIRC(pgsUser,
    (displayName, uniqueId, message) => pgsHandleEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { pgsSetDot('on'); toast('✅ متصل بشات تويتش: ' + pgsUser); },
    (e) => {
      pgsSetDot('off');
      if (gamePlatform['pgs'] !== 'twitch') return;
      pgsReconnectAttempts++;
      if (pgsReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      pgsReconnectTimer = setTimeout(connectPgsTwitch, 4000);
    }
  );
}

function connectPGSTikTok() {
  if (gamePlatform['pgs'] === 'twitch') { connectPgsTwitch(); return; }
  if (gamePlatform['pgs'] === 'kick') { connectPgsKick(); return; }
  if (gamePlatform['pgs'] === 'youtube') { connectPgsYouTube(); return; }
  pgsDisconnectWS();
  pgsSetDot('connecting');
  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const pgsWsStatus = tiktokGameBridgeStatusHandler(pgsSetDot, pgsUser, toast);
  let pgsWsSock = null;
  pgsWsSock = pgsWs = tiktokOpenWS(pgsUser, '',
    (d) => {
      if (d && d.type === 'bridge_status') { pgsWsStatus(d); return; }
      pgsHandleEvent(d);
    },
    () => { pgsSetDot('on'); pgsReconnectAttempts = 0; connectPGSTikTok._notLiveTries = 0; if (!pgsConnectedOnce) { toast('✅ متصل ببث @' + pgsUser); pgsConnectedOnce = true; } },
    (e) => {
      if (!pgsWsSock || pgsWs !== pgsWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { pgsSetDot('off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      pgsSetDot('off');
      if (e.code === 4404) {
        connectPGSTikTok._notLiveTries = (connectPGSTikTok._notLiveTries || 0) + 1;
        if (connectPGSTikTok._notLiveTries <= 3) { pgsReconnectTimer = setTimeout(connectPGSTikTok, 4000 * connectPGSTikTok._notLiveTries); return; }
        connectPGSTikTok._notLiveTries = 0;
        toast('⚠️ الحساب @' + pgsUser + ' مو شغال بث الآن');
      }
      else if (e.code === 4400) toast('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (e.code === 1000 || e.code === 4005) toast('📴 البث انتهى');
      else if (pgsGameStatus !== 'finished' && pgsReconnectAttempts < 10) {
        pgsReconnectAttempts++;
        toast('🔄 الاتصال انقطع، إعادة المحاولة...');
        pgsReconnectTimer = setTimeout(connectPGSTikTok, 5000);
      }
    });
  if (!pgsWsSock) { toast('❌ فشل الاتصال'); pgsSetDot('off'); return; }
}

function pgsDisconnectWS() {
  if (pgsReconnectTimer) { clearTimeout(pgsReconnectTimer); pgsReconnectTimer = null; }
  if (pgsWs) { try { pgsWs.close(1000); } catch(e){} pgsWs = null; }
}

// ==================== EVENT HANDLER ====================
function pgsHandleEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = msg.comment || msg.content || msg.data?.comment || '';
      if (!text) return;
      if (handleAdminChatCommand('pgs', text, user, { participantsMap: pgsParticipants, joinFn: pgsJoinParticipant })) return;
      pgsAddChatMsg(user, text);

      if (pgsGameStatus === 'waiting') {
        if (joinTextMatches(text, pgsKeyword, 'pgs', user)) pgsJoinParticipant(user);
      } else if (pgsGameStatus === 'active') {
        if (pgsParticipants.has(user.uniqueId)) pgsProcessGuess(user, text);
      }
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (pgsPendingFollowers.has(user.uniqueId)) {
        pgsPendingFollowers.delete(user.uniqueId);
        pgsJoinParticipant(user);
      }
    }
  });
}

// ==================== PARTICIPANTS ====================
function pgsJoinParticipant(user) {
  if (pgsParticipants.has(user.uniqueId)) return;
  if (pgsKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  if (!followGateAllows('pgs', user)) {
    pgsPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  if (pgsKicked.has(user.uniqueId)) {
    pgsKicked.delete(user.uniqueId); // رجع بالكلمة المفتاحية — إلغاء الطرد
  }
  pgsParticipants.set(user.uniqueId, user);
  document.getElementById('pgs-p-count').textContent = pgsParticipants.size;
  announceDeveloperJoinIfApplicable(user);

  const container = document.getElementById('pgs-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();

  const tag = buildParticipantChip(user, pgsParticipants.size, 'pgstag-' + user.uniqueId);
  container.appendChild(tag);
  toast('👤 ' + user.nickname + ' انضم!');
  liveRoundsMirror('pgs', pgsParticipants);
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك) — لا يوجد حامل/دور بهذه
// اللعبة، فقط يشيله من القائمة ومن سجلات المحاولات pgsAttempts وpgsKicked.
function pgsRemoveParticipant(uniqueId) {
  if (!pgsParticipants.has(uniqueId)) return;
  pgsParticipants.delete(uniqueId);
  pgsAttempts.delete(uniqueId);
  pgsKicked.delete(uniqueId);
  document.getElementById('pgs-p-count').textContent = pgsParticipants.size;
  const tag = document.getElementById('pgstag-' + uniqueId);
  if (tag) tag.remove();
  if (pgsBestGuess && pgsBestGuess.user.uniqueId === uniqueId) pgsBestGuess = null;
  liveRoundsMirror('pgs', pgsParticipants);
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function pgsKickParticipant(uniqueId) {
  const __u = pgsParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (pgsGameStatus === 'active') pgsKickedDuringRound.add(uniqueId);
  pgsRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function pgsOpenKickModal() {
  kickModalOpen('pgs', pgsParticipants, pgsKickParticipant);
}

function pgsForceWin(user) {
  if (pgsGameStatus === 'finished') return;
  pgsGameStatus = 'finished';
  pgsSetGameStatus('finished');
  pgsShowWinner(user, pgsPrice, true, false);
}

const pgsLiveCommandHandlers = {
  join(payload) {
    pgsJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    pgsRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = pgsParticipants.get(payload.uniqueId);
    if (!user) return;
    pgsForceWin(user);
  },
  forceWinSelf(payload) {
    let user = pgsParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      pgsJoinParticipant(user);
      user = pgsParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    pgsForceWin(user);
  }
};

// ==================== GAME LOGIC ====================
function pgsIsNumericGuess(text) {
  // تقبل فقط النص الذي يحتوي على أرقام فقط (مع مسافات مسموح)
  return /^\d[\d\s]*$/.test(text.trim());
}

function pgsProcessGuess(user, text) {
  // تجاهل أي رسالة مو أرقام
  if (!pgsIsNumericGuess(text)) return;

  const uid = user.uniqueId;
  const used = pgsAttempts.get(uid) || 0;
  if (used >= PGS_MAX_ATTEMPTS) return;

  const guessVal = parseInt(foldChatDigits(text).replace(/\s/g, ''), 10);
  if (isNaN(guessVal)) return;

  const newUsed = used + 1;
  pgsAttempts.set(uid, newUsed);
  pgsAllGuesses.push({ user, value: guessVal });

  const diff = Math.abs(guessVal - pgsPrice);
  const isExact = diff === 0;

  // تحديث أفضل تخمين
  if (!pgsBestGuess || diff < pgsBestGuess.diff) {
    pgsBestGuess = { user, value: guessVal, diff };
  }

  // نوع الصف
  let rowType = 'wrong';
  let badge = '';
  let diffText = '';
  const pct = (diff / pgsPrice) * 100; // نسبة القرب من السعر الحقيقي (0% = بالضبط)
  const closenessPct = Math.max(0, 100 - pct); // نسبة "قرب" مباشرة للعرض — 100% = بالضبط
  if (isExact) {
    rowType = 'exact';
    badge = '<span class="pg-guess-badge exact">✅ بالضبط! (100% قرب)</span>';
    diffText = '🎯 السعر الحقيقي!';
  } else {
    const pctText = pct.toFixed(1) + '%';
    const dirText = pgsBlind ? '❓ اتجاه سري' : (guessVal < pgsPrice ? '📈 أقل' : '📉 أكثر');
    if (pct <= 10) {
      rowType = 'close';
      badge = '<span class="pg-guess-badge close">🔥 قريب (' + pctText + ' فرق)</span>';
    } else {
      badge = '<span class="pg-guess-badge wrong">' + dirText + ' — ' + pctText + ' فرق</span>';
    }
  }

  pgsAddGuessRow(user, guessVal, badge, diffText, rowType);
  pgsUpdateAttemptsBar(user, uid, newUsed, closenessPct);

  if (isExact) {
    pgsGameStatus = 'finished';
    pgsSetGameStatus('finished');
    setTimeout(() => pgsShowWinner(user, guessVal, true, newUsed === 1), 600);
    return;
  }

  if (newUsed >= PGS_MAX_ATTEMPTS) {
    toast('❌ @' + user.nickname + ' استنفد محاولاته');
  } else {
    toast('⚠️ @' + user.nickname + ' — محاولة ' + newUsed + '/' + PGS_MAX_ATTEMPTS + (pgsBlind ? '' : ' — ' + (guessVal < pgsPrice ? 'ارفع أكثر 📈' : 'انزّل أقل 📉')));
  }

  // فحص لو الكل خلّص
  const allDone = [...pgsParticipants.keys()].every(id => (pgsAttempts.get(id) || 0) >= PGS_MAX_ATTEMPTS);
  if (allDone && pgsGameStatus === 'active') {
    pgsGameStatus = 'finished';
    pgsSetGameStatus('finished');
    // أقرب شخص يفوز
    if (pgsBestGuess) {
      setTimeout(() => pgsShowWinner(pgsBestGuess.user, pgsBestGuess.value, false, false), 600);
    } else {
      document.getElementById('pgs-reveal-price').textContent = pgsPrice.toLocaleString() + ' ريال';
      document.getElementById('pgs-no-winner-box').style.display = 'block';
    }
  }
}

function startPGRound() {
  if (pgsGameStatus === 'active') return;

  PGS_MAX_ATTEMPTS = modGetSetting('priceguess', 'maxAttempts', 2);

  pgsGameStatus = 'active';
  pgsAttempts.clear();
  // يمنع بقاء المطرودين بالراوند السابق مطرودين بالراوند الجديد
  pgsKickedDuringRound.clear();
  pgsBestGuess = null; pgsAllGuesses = [];
  document.getElementById('pgs-guesses-board').innerHTML = '';
  document.getElementById('pgs-no-winner-box').style.display = 'none';
  document.getElementById('pgs-attempts-bar').innerHTML = '';

  // إظهار اسم المنتج
  document.getElementById('pgs-product-box').style.display = 'block';
  document.getElementById('pgs-product-display').textContent = pgsProductName;
  document.getElementById('pgs-attempts-wrap').style.display = 'block';

  pgsSetGameStatus('active');
  contestNoteRoundStarted('pgs');
  toast('💰 الراوند بدأ! خمّنوا سعر: ' + pgsProductName);
}

function resetPriceGuess() {
  if (!confirm('إعادة الضبط؟')) return;
  pgsDisconnectWS();
  pgsReconnectAttempts = 0;
  initPGSDashboard();
  homeRegisterGameListener('pgs', pgsHandleEvent);
  toast('🔄 تم إعادة الضبط');
}

// ==================== UI ====================
function pgsAddGuessRow(user, val, badge, diffText, rowType) {
  const board = document.getElementById('pgs-guesses-board');
  const empty = board.querySelector('.empty');
  if (empty) empty.remove();

  const row = document.createElement('div');
  row.className = 'pg-guess-row ' + rowType;
  row.innerHTML = avatarHTML(user,'guess-av') +
    `<div class="pg-guess-user">@${esc(user.nickname)}</div>
     <div class="pg-guess-amount">${val.toLocaleString()}</div>
     <div class="pg-guess-diff">${diffText}</div>
     ${badge}`;
  board.appendChild(row);
  board.scrollTop = board.scrollHeight;
}

function pgsUpdateAttemptsBar(user, uid, used, closenessPct) {
  let tag = document.getElementById('pgsatt-' + uid);
  if (!tag) {
    tag = document.createElement('span');
    tag.id = 'pgsatt-' + uid;
    document.getElementById('pgs-attempts-bar').appendChild(tag);
  }
  tag.className = 'pg-att-tag ' + (used >= 2 ? 'out' : used === 1 ? 'one' : 'ok');
  const pctSuffix = (closenessPct !== undefined) ? ' — قرب ' + closenessPct.toFixed(1) + '%' : '';
  tag.textContent = immunityTagPrefix(uid) + (user.nickname || uid) + ' (' + used + '/2)' + pctSuffix;
}

function pgsShowWinner(user, val, isExact, isFirstAttempt) {
  // مود إضافي: أول متابع يجاوب السعر بالضبط من أول محاولة يأخذ نقطتين بدل نقطة
  const doubleWin = (isExact && isFirstAttempt && modGetSetting('priceguess', 'doubleWinEnabled', false)) || pgsDouble2x;
  recordWin(user, 'تخمين السعر', doubleWin ? 2 : 1);
  if (pgsGroupBonus && pgsAllGuesses.length) {   // BATMISH: تخمين جماعي — متوسط التخمينات قريب من السعر الحقيقي ⇒ نقطة لكل مخمّن
    const avg = pgsAllGuesses.reduce((a, g) => a + g.value, 0) / pgsAllGuesses.length;
    if (pgsPrice > 0 && Math.abs(avg - pgsPrice) / pgsPrice <= 0.10) {
      const seen = new Set(); pgsAllGuesses.forEach(g => { if (!seen.has(g.user.uniqueId)) { seen.add(g.user.uniqueId); recordWin(g.user, 'تخمين السعر (جماعي)', 1); } });
      toast('🤝 التخمين الجماعي أصاب! نقطة لكل مخمّن');
    }
  }
  document.getElementById('pgsw-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('pgsw-label').textContent = isExact
    ? user.nickname + ' خمّن السعر بالضبط! 🎯' + (doubleWin ? ' (من أول محاولة — نقطتان 🎉)' : '')
    : user.nickname + ' — أقرب تخمين للسعر الحقيقي (' + pgsPrice.toLocaleString() + ')';
  const disp = document.getElementById('pgsw-price-display');
  disp.textContent = val.toLocaleString() + (isExact ? ' ✅' : ' 🔥');
  disp.style.display = 'block';
  const wrap = document.getElementById('pgsw-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '💰', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname||'?')[0])}</div>`;
  }
  show('priceguess-winner');
}

function pgsSetGameStatus(s) {
  const strip = document.getElementById('pgs-status-strip');
  const btn = document.getElementById('pgs-btn-round');
  strip.className = 'status-strip ' + (s === 'active' ? 'active' : s === 'finished' ? 'finished' : 'waiting');
  updateScorePanelForRound(s === 'active');
  if (s === 'waiting') {
    strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في شات البث';
    btn.textContent = '▶ ابدأ الراوند'; btn.disabled = false;
  } else if (s === 'active') {
    strip.innerHTML = '💰 الراوند شغال — خمّنوا سعر المنتج بالأرقام!';
    btn.textContent = '⏸ الراوند شغال...'; btn.disabled = true;
  } else {
    strip.innerHTML = '🏆 انتهى الراوند!';
    btn.textContent = '▶ ابدأ راوند جديد'; btn.disabled = false;
  }
}

function pgsSetDot(state) {
  const dot = document.getElementById('pgs-dot');
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}

function pgsAddChatMsg(user, text) {
  const list = document.getElementById('pgs-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

