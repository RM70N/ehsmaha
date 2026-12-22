
// ==================== TIMER STATE ====================
let tmrApiKey = '';
let tmrUser = '';
let tmrKeyword = '';
let tmrStopWord = 'وقف';
let tmrSecretTime = 0;       // بالثوانٍ — الوقت السري
let tmrWs = null;
let tmrReconnectTimer = null;
let tmrConnectedOnce = false;
let tmrReconnectAttempts = 0;
let tmrGameStatus = 'waiting'; // waiting | running | stopped | finished
let tmrParticipants = new Map(); // uniqueId -> user
let tmrPendingFollowers = new Map();
let tmrKickedDuringRound = new Set(); // uniqueIds مطرودين أثناء راوند شغّال — يُمنعون من الرجوع لحد راوند جديد
let tmrGuesses = [];             // [ { user, time, diff } ] مرتبة بالأقرب
let tmrStartTime = null;         // performance.now() لما شغّل المؤقت
let tmrElapsed = 0;              // ثوانٍ مضت فعلاً (لما يوقف)
let tmrRafId = null;             // requestAnimationFrame id
let TMR_MAX_SECONDS = 30;             // overridden per-round from moderator settings
let tmrDoubleTries = false;           // BATMISH حدث «التوقيت المزدوج»: محاولة ثانية لكل لاعب (تُحتسب الأقرب)
let tmrBlind = null;                  // BATMISH حدث «آخر جزء من الثانية»: {before, after} تعمية الساعة حول الوقت السري
let tmrReverseClock = false;          // BATMISH حدث «الوقت المعكوس»: عرض الساعة تنازلياً (لا يغيّر منطق الفوز)
let tmrGoldenZoneEnabled = false;     // مود إضافي: منطقة ذهبية من الوقت — الوقوف فيها يفوز فوراً
let tmrGoldenZoneStart = null;
let tmrGoldenZoneEnd = null;
const TMR_GOLDEN_ZONE_WIDTH = 0.3;    // عرض المنطقة الذهبية بالثواني
let tmrSpeedBonusEnabled = false;     // مود إضافي: الفائز يأخذ نقطتين دائماً

// ==================== TIMER NAV ====================
function goSetupTimer() { show('setup-timer'); modInitAdvancedSection('timer'); }

// ==================== TIMER SETUP ====================
function launchTimer() {
    tmrApiKey = getTikTokApiKey();
  tmrUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['tmr'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['tmr'];
  tmrKeyword   = document.getElementById('tmr-kw').value.trim();
  const secVal = parseFloat(document.getElementById('tmr-secret').value);

  if (!homeHasActiveConnection() || !tmrUser) return setTmrStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!tmrKeyword)   return setTmrStatus('err','⚠️ أدخل الكلمة المفتاحية');
  TMR_MAX_SECONDS = modGetSetting('timer', 'maxSeconds', 30);
  if (isNaN(secVal) || secVal <= 0 || secVal > TMR_MAX_SECONDS)
    return setTmrStatus('err','⚠️ الوقت السري بين 0.01 و ' + TMR_MAX_SECONDS + ' ثانية');

  tmrSecretTime = Math.round(secVal * 100) / 100;
  scoreCurrentStreamer = tmrUser; // سجّل الستريمر الحالي
  ownerRegisterActiveStreamer('tmr', tmrUser, gamePlatform['tmr'], 'لعبة التوقيت');
  contestNoteActivity();
  liveCommandsBoot('tmr', tmrLiveCommandHandlers);

  setTmrStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-tmr-launch').disabled = true;
  initTimerDashboard();
  show('timer');
  homeRegisterGameListener('tmr', handleTimerTikTokEvent);
  document.getElementById('btn-tmr-launch').disabled = false;
  document.getElementById('tmr-status').className = 'status-msg';
}

function setTmrStatus(type, msg) {
  const el = document.getElementById('tmr-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== TIMER DASHBOARD INIT ====================
function initTimerDashboard() {
  document.getElementById('tmr-live-user').textContent = strongestStreamerBadgePrefix(tmrUser) + '@' + tmrUser;
  document.getElementById('tmr-kw-show').textContent = tmrKeyword;
  document.getElementById('tmr-stop-kw-show').textContent = tmrStopWord;
  document.getElementById('tmr-p-count').textContent = '0';
  document.getElementById('tmr-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('tmr-chat-list').innerHTML = '';
  document.getElementById('tmr-board').innerHTML = '<div class="empty"><div class="empty-icon">⏱️</div><div class="empty-txt">شغّل المؤقت وسيظهر هنا توقيت كل متابع</div></div>';
  document.getElementById('tmr-clock').textContent = '00.00';
  document.getElementById('tmr-clock').className = 'timer-clock';
  document.getElementById('tmr-clock-sub').textContent = 'اضغط ابدأ العد لتشغيل المؤقت';
  document.getElementById('tmr-secret-bar').className = 'timer-secret-bar';
  document.getElementById('tmr-secret-bar').textContent = '';
  const goBtn = document.getElementById('btn-tmr-go');
  goBtn.textContent = '▶ ابدأ العد';
  goBtn.className = 'btn-timer-go';
  goBtn.disabled = true;

  tmrParticipants.clear();
  tmrPendingFollowers.clear();
  tmrKickedDuringRound.clear();
  tmrGuesses = [];
  tmrGameStatus = 'waiting';
  tmrStartTime = null;
  tmrElapsed = 0;
  if (tmrRafId) { cancelAnimationFrame(tmrRafId); tmrRafId = null; }
  setDotById('tmr-dot', 'connecting');
  setTmrGameStatus('waiting');
}

// ==================== TIMER TIKTOK ====================
function connectTmrKick() {
  if (tmrReconnectTimer) { clearTimeout(tmrReconnectTimer); tmrReconnectTimer = null; }
  if (tmrWs) { try { tmrWs.close(1000); } catch(e){} tmrWs = null; }
  setDotById('tmr-dot','connecting');
  const kickUser = (document.getElementById('tmr-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); setDotById('tmr-dot','off'); return; }
  tmrWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleTimerTikTokEvent(evt); },
    () => { setDotById('tmr-dot','on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      setDotById('tmr-dot','off');
      if (gamePlatform['tmr'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      tmrReconnectAttempts++;
      if (tmrReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      tmrReconnectTimer = setTimeout(connectTmrKick, 4000);
    }
  );
}

function connectTmrYouTube() {
  if (tmrReconnectTimer) { clearTimeout(tmrReconnectTimer); tmrReconnectTimer = null; }
  if (tmrWs) { try { tmrWs.close(1000); } catch(e){} tmrWs = null; }
  setDotById('tmr-dot','connecting');
  const ytUser = (document.getElementById('tmr-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); setDotById('tmr-dot','off'); return; }
  tmrWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleTimerTikTokEvent(evt); },
    () => { setDotById('tmr-dot','on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      setDotById('tmr-dot','off');
      if (gamePlatform['tmr'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      tmrReconnectAttempts++;
      if (tmrReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      tmrReconnectTimer = setTimeout(connectTmrYouTube, 6000);
    }
  );
}

function connectTmrTwitch() {
  if (tmrReconnectTimer) { clearTimeout(tmrReconnectTimer); tmrReconnectTimer = null; }
  if (tmrWs) { try { tmrWs.close(1000); } catch(e){} tmrWs = null; }
  setDotById('tmr-dot','connecting');
  tmrWs = twitchOpenIRC(tmrUser,
    (displayName, uniqueId, message) => handleTimerTikTokEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { setDotById('tmr-dot','on'); toast('✅ متصل بشات تويتش: ' + tmrUser); },
    (e) => {
      setDotById('tmr-dot','off');
      if (gamePlatform['tmr'] !== 'twitch') return;
      tmrReconnectAttempts++;
      if (tmrReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      tmrReconnectTimer = setTimeout(connectTmrTwitch, 4000);
    }
  );
}

function connectTimerTikTok() {
  if (gamePlatform['tmr'] === 'twitch') { connectTmrTwitch(); return; }
  if (gamePlatform['tmr'] === 'kick') { connectTmrKick(); return; }
  if (gamePlatform['tmr'] === 'youtube') { connectTmrYouTube(); return; }
  if (tmrReconnectTimer) { clearTimeout(tmrReconnectTimer); tmrReconnectTimer = null; }
  if (tmrWs) { try { tmrWs.close(1000); } catch(e){} tmrWs = null; }
  setDotById('tmr-dot','connecting');

  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  let tmrClosedOnce = false;
  const tmrWsStatus = tiktokGameBridgeStatusHandler((s) => setDotById('tmr-dot', s), tmrUser, toast);
  let tmrWsSock = null;
  tmrWsSock = tmrWs = tiktokOpenWS(tmrUser, '',
    (data) => {
      if (data && data.type === 'bridge_status') { tmrWsStatus(data); return; }
      handleTimerTikTokEvent(data);
    },
    () => {
      setDotById('tmr-dot','on');
      tmrReconnectAttempts = 0;
      connectTimerTikTok._notLiveTries = 0;
      if (!tmrConnectedOnce) { toast('✅ متصل ببث @' + tmrUser); tmrConnectedOnce = true; }
    },
    (e) => {
      if (!tmrWsSock || tmrWs !== tmrWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { setDotById('tmr-dot', 'off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      if (tmrClosedOnce) return;
      tmrClosedOnce = true;
      setDotById('tmr-dot','off');
      if (e.code === 4404) {
        connectTimerTikTok._notLiveTries = (connectTimerTikTok._notLiveTries || 0) + 1;
        if (connectTimerTikTok._notLiveTries <= 3) { tmrReconnectTimer = setTimeout(connectTimerTikTok, 4000 * connectTimerTikTok._notLiveTries); return; }
        connectTimerTikTok._notLiveTries = 0;
        toast('⚠️ البث مو شغال');
      }
      else if (e.code === 4400) { toast('❌ يوزر البث غير صحيح — تأكد من كتابته'); }
      else if (tmrGameStatus !== 'finished') {
        tmrReconnectAttempts++;
        if (tmrReconnectAttempts <= 5) {
          tmrReconnectTimer = setTimeout(connectTimerTikTok, 5000);
        } else {
          toast('⚠️ تعذّر الاتصال — تأكد إن البث مفتوح');
        }
      }
    });
  if (!tmrWsSock) { toast('❌ فشل الاتصال'); setDotById('tmr-dot','off'); return; }
}

function handleTimerTikTokEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;

    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('tmr', text, user, { participantsMap: tmrParticipants, joinFn: tmrJoinParticipant })) return;
      addTmrChatMsg(user, text);

      // انضمام بالكلمة المفتاحية
      if (tmrGameStatus === 'waiting' || tmrGameStatus === 'running') {
        if (joinTextMatches(text, tmrKeyword, 'tmr', user) && (tmrGameStatus === 'waiting' || typeof lateJoinGate !== 'function' || lateJoinGate('tmr', user))) {
          tmrJoinParticipant(user);
        }
      }

      // "وقف" — المتابع يوقف ساعته
      if (tmrGameStatus === 'running') {
        if (normalize(text) === normalize(tmrStopWord)) {
          if (tmrParticipants.has(user.uniqueId)) {
            tmrRecordGuess(user);
          }
        }
      }
    }

    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (tmrPendingFollowers.has(user.uniqueId)) {
        tmrPendingFollowers.delete(user.uniqueId);
        tmrJoinParticipant(user);
      }
    }
  });
}

function tmrJoinParticipant(user) {
  if (tmrParticipants.has(user.uniqueId)) return;
  if (tmrKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  if (!followGateAllows('tmr', user)) {
    tmrPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  tmrParticipants.set(user.uniqueId, user);
  document.getElementById('tmr-p-count').textContent = tmrParticipants.size;
  announceDeveloperJoinIfApplicable(user);
  const container = document.getElementById('tmr-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();
  const tag = buildParticipantChip(user, tmrParticipants.size, 'tmr-tag-' + user.uniqueId);
  container.appendChild(tag);

  // فعّل زر البدء لما ينضم أول لاعب
  document.getElementById('btn-tmr-go').disabled = false;
  toastFast('👤 ' + user.nickname + ' انضم!');
  liveRoundsMirror('tmr', tmrParticipants);
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك) — لا يوجد "حامل" أو "دور"
// بهذه اللعبة، فقط يشيله من القائمة ومن سجل التخمينات الحالي إن كان قد خمّن.
function tmrRemoveParticipant(uniqueId) {
  if (!tmrParticipants.has(uniqueId)) return;
  tmrParticipants.delete(uniqueId);
  document.getElementById('tmr-p-count').textContent = tmrParticipants.size;
  const tag = document.getElementById('tmr-tag-' + uniqueId);
  if (tag) tag.remove();
  const gIdx = tmrGuesses.findIndex(g => g.user.uniqueId === uniqueId);
  if (gIdx !== -1) tmrGuesses.splice(gIdx, 1);
  liveRoundsMirror('tmr', tmrParticipants);
}

// يطرد لاعباً من زر "🚫 اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق bomb.
function tmrKickParticipant(uniqueId) {
  const __u = tmrParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (tmrGameStatus !== 'waiting') tmrKickedDuringRound.add(uniqueId);
  tmrRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function tmrOpenKickModal() {
  kickModalOpen('tmr', tmrParticipants, tmrKickParticipant);
}

function tmrForceWin(user) {
  if (tmrGameStatus === 'finished') return;
  if (tmrRafId) { cancelAnimationFrame(tmrRafId); tmrRafId = null; }
  const time = tmrStartTime ? (performance.now() - tmrStartTime) / 1000 : 0;
  const diff = Math.abs(time - tmrSecretTime);
  showTimerWinner({ user, time, diff, golden: true });
}

const tmrLiveCommandHandlers = {
  join(payload) {
    tmrJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    tmrRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = tmrParticipants.get(payload.uniqueId);
    if (!user) return;
    tmrForceWin(user);
  },
  forceWinSelf(payload) {
    let user = tmrParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      tmrJoinParticipant(user);
      user = tmrParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    tmrForceWin(user);
  }
};

// ==================== TIMER CLOCK ====================
function toggleTimerRun() {
  if (tmrGameStatus === 'waiting' || tmrGameStatus === 'stopped') {
    startTimerClock();
  } else if (tmrGameStatus === 'running') {
    stopTimerClock(true); // ستريمر أوقفه يدوياً
  }
}

function startTimerClock() {
  tmrGoldenZoneEnabled = modGetSetting('timer', 'goldenZoneEnabled', false);
  tmrSpeedBonusEnabled = modGetSetting('timer', 'speedBonusEnabled', false);
  tmrGoldenZoneStart = null;
  tmrGoldenZoneEnd = null;
  if (tmrGoldenZoneEnabled) {
    const start = Math.random() * Math.max(0.1, TMR_MAX_SECONDS - TMR_GOLDEN_ZONE_WIDTH);
    tmrGoldenZoneStart = start;
    tmrGoldenZoneEnd = start + TMR_GOLDEN_ZONE_WIDTH;
  }

  tmrGameStatus = 'running';
  setTmrGameStatus('running');
  contestNoteRoundStarted('tmr');
  tmrGuesses = [];
  // يمنع بقاء المطرودين بالراوند السابق مطرودين بالراوند الجديد
  tmrKickedDuringRound.clear();
  document.getElementById('tmr-board').innerHTML = '<div class="empty"><div class="empty-icon">⏱️</div><div class="empty-txt">المتابعون يكتبون "وقف" الآن...</div></div>';
  document.getElementById('tmr-secret-bar').className = 'timer-secret-bar';
  tmrStartTime = performance.now();
  tmrElapsed = 0;

  const btn = document.getElementById('btn-tmr-go');
  btn.textContent = '⏹ إيقاف المؤقت';
  btn.className = 'btn-timer-go running';

  const clock = document.getElementById('tmr-clock');
  clock.className = 'timer-clock running';
  document.getElementById('tmr-clock-sub').textContent = 'المؤقت يعدّ — المتابعون يكتبون "وقف"';

  function tick() {
    if (tmrGameStatus !== 'running') return;
    tmrElapsed = (performance.now() - tmrStartTime) / 1000;
    // إيقاف تلقائي عند الحد الأقصى المسموح
    if (tmrElapsed >= TMR_MAX_SECONDS) {
      tmrElapsed = TMR_MAX_SECONDS;
      stopTimerClock(false);
      return;
    }
    clock.textContent = (tmrBlind && tmrElapsed >= tmrSecretTime - tmrBlind.before && tmrElapsed <= tmrSecretTime + tmrBlind.after) ? '؟.؟؟' : (tmrReverseClock ? Math.max(0, TMR_MAX_SECONDS - tmrElapsed) : tmrElapsed).toFixed(2);
    tmrRafId = requestAnimationFrame(tick);
  }
  tmrRafId = requestAnimationFrame(tick);
}

function stopTimerClock(manual) {
  if (tmrGameStatus !== 'running') return;
  if (tmrRafId) { cancelAnimationFrame(tmrRafId); tmrRafId = null; }

  tmrGameStatus = 'stopped';
  setTmrGameStatus('stopped');

  const clock = document.getElementById('tmr-clock');
  clock.className = 'timer-clock stopped';
  clock.textContent = tmrElapsed.toFixed(2);
  document.getElementById('tmr-clock-sub').textContent = 'المؤقت توقف';

  const btn = document.getElementById('btn-tmr-go');
  btn.textContent = '▶ راوند جديد';
  btn.className = 'btn-timer-go';

  // أظهر الوقت السري للستريمر
  const bar = document.getElementById('tmr-secret-bar');
  bar.textContent = `⏱️ الوقت السري: ${tmrSecretTime.toFixed(2)} ثانية`;
  bar.className = 'timer-secret-bar show';

  // رتّب التخمينات وأظهر الفائز
  sortAndRenderGuesses();

  if (!manual) toast('⏰ انتهى الوقت — 30 ثانية!');
}

function tmrRecordGuess(user) {
  // كل متابع يسجل مرة واحدة فقط (إلا أثناء حدث «التوقيت المزدوج»: محاولة ثانية تُحتسب إن كانت أقرب)
  const prevG = tmrGuesses.find(g => g.user.uniqueId === user.uniqueId);
  if (prevG && !(tmrDoubleTries && !prevG.second)) return;
  if (tmrGameStatus !== 'running') return;
  const time = (performance.now() - tmrStartTime) / 1000;
  const diff = Math.abs(time - tmrSecretTime);
  if (prevG) {
    prevG.second = true;
    if (diff < prevG.diff) { prevG.time = time; prevG.diff = diff; }
    sortAndRenderGuesses();
    toastFast('⏱️ ' + user.nickname + ' محاولة ثانية — ' + time.toFixed(2) + 'ث');
    return;
  }

  // مود المنطقة الذهبية: الوقوف داخلها يفوز فوراً بغض النظر عن القرب من الوقت السري
  if (tmrGoldenZoneEnabled && time >= tmrGoldenZoneStart && time <= tmrGoldenZoneEnd) {
    tmrGuesses.push({ user, time, diff, golden: true });
    if (tmrRafId) { cancelAnimationFrame(tmrRafId); tmrRafId = null; }
    tmrGameStatus = 'stopped';
    setTmrGameStatus('stopped');
    const clock = document.getElementById('tmr-clock');
    clock.className = 'timer-clock stopped';
    clock.textContent = time.toFixed(2);
    document.getElementById('tmr-clock-sub').textContent = 'منطقة ذهبية! فوز فوري 🌟';
    const btn = document.getElementById('btn-tmr-go');
    btn.textContent = '▶ راوند جديد';
    btn.className = 'btn-timer-go';
    toastFast('🌟 ' + user.nickname + ' وقف بالمنطقة الذهبية — فوز فوري!');
    setTimeout(() => showTimerWinner({ user, time, diff, golden: true }), 800);
    return;
  }

  tmrGuesses.push({ user, time, diff });
  sortAndRenderGuesses();
  toastFast('⏱️ ' + user.nickname + ' كتب وقف! — ' + time.toFixed(2) + 'ث');
}

function sortAndRenderGuesses() {
  if (tmrGuesses.length === 0) return;
  const sorted = [...tmrGuesses].sort((a, b) => a.diff - b.diff);
  const board = document.getElementById('tmr-board');
  board.innerHTML = '';

  sorted.forEach((g, idx) => {
    const row = document.createElement('div');
    row.className = 'tguess-row' + (idx === 0 ? ' winner-row' : '');

    // تصنيف الفرق
    let diffClass = 'far', diffLabel = '';
    if (g.diff < 0.1) { diffClass = 'exact'; diffLabel = '🎯 مثالي!'; }
    else if (g.diff < 0.5) { diffClass = 'close'; diffLabel = `±${g.diff.toFixed(2)}ث`; }
    else { diffLabel = `±${g.diff.toFixed(2)}ث`; }

    const rank = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx+1}`;

    row.innerHTML = `
      <div class="tguess-rank">${rank}</div>
      ${avatarHTML(g.user,'tguess-av')}
      <div class="tguess-name">@${esc(g.user.uniqueId)}</div>
      <div class="tguess-time">${g.time.toFixed(2)}<span style="font-size:12px;color:var(--muted)">ث</span></div>
      <div class="tguess-diff ${diffClass}">${diffLabel}</div>
    `;
    board.appendChild(row);
  });

  // لو توقف المؤقت واللاعبون سجّلوا — أظهر الفائز
  if (tmrGameStatus === 'stopped' && sorted.length > 0) {
    setTimeout(() => showTimerWinner(sorted[0]), 1200);
  }
}

function showTimerWinner(g) {
  tmrGameStatus = 'finished';
  setTmrGameStatus('finished');
  recordWin(g.user, 'لعبة التوقيت', tmrSpeedBonusEnabled ? 2 : 1);
  document.getElementById('tmr-w-name').textContent = g.user.nickname || g.user.uniqueId;
  document.getElementById('tmr-w-label').textContent = g.golden
    ? `وقف عند ${g.time.toFixed(2)} ث داخل المنطقة الذهبية 🌟 — فوز فوري!` + (tmrSpeedBonusEnabled ? ' (نقطتان 🎉)' : '')
    : `كتب وقف عند ${g.time.toFixed(2)} ث — والوقت السري كان ${tmrSecretTime.toFixed(2)} ث 🎯` + (tmrSpeedBonusEnabled ? ' (نقطتان 🎉)' : '');
  const wrap = document.getElementById('tmr-w-avatar-wrap');
  if (g.user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(g.user.avatar, 'w-avatar', '🏆', g.user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((g.user.nickname || '?')[0])}</div>`;
  }
  show('timer-winner');
}

// ==================== TIMER HELPERS ====================
function setTmrGameStatus(s) {
  const strip = document.getElementById('tmr-status-strip');
  strip.className = 'status-strip ' + (s === 'running' ? 'active' : s === 'stopped' || s === 'finished' ? 'finished' : 'waiting');
  updateScorePanelForRound(s === 'running');
  if (s === 'waiting')   strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في الشات';
  else if (s === 'running')  strip.innerHTML = '⏱️ المؤقت يعدّ — اكتب "وقف" في أقرب لحظة!';
  else if (s === 'stopped')  strip.innerHTML = '🏁 المؤقت توقف — النتائج ظاهرة';
  else if (s === 'finished') strip.innerHTML = '🏆 انتهت اللعبة!';
}

function resetTimer() {
  if (!confirm('إعادة الضبط؟')) return;
  if (tmrRafId) { cancelAnimationFrame(tmrRafId); tmrRafId = null; }
  tmrConnectedOnce = false;
  tmrReconnectAttempts = 0;
  initTimerDashboard();
  homeRegisterGameListener('tmr', handleTimerTikTokEvent);
  toast('🔄 تم إعادة الضبط');
}

function addTmrChatMsg(user, text) {
  const list = document.getElementById('tmr-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

// load saved API key
