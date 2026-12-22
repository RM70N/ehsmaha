// ==================== BATTERY GAME (الزر المشحون) ====================
const BATTERY_CHARGE_OPTIONS = [2, 5, 10];
const BATTERY_KEYWORD = 'اشحن';

let batteryApiKey = '';
let batteryUser = '';
let batteryWs = null;
let batteryReconnectAttempts = 0;
let batteryReconnectTimer = null;
let batteryConnectedOnce = false;

let batteryCharge = 0;       // 0-100، مشترك بين كل المشاهدين — أول متغيّر بالملف يشتغل بهالشكل
let batteryLastCharger = null; // { uniqueId, nickname } آخر شخص شحن، يفوز لو وصّلها لـ100
let batteryFinished = false;
let batteryChargeMul = 1, batteryOneShotMul = 0; // BATMISH (أحداث خاصة): مضاعِف الشحن (دائم مؤقتاً) ومضاعِف لشحنة واحدة فقط

function goSetupBattery() {
  gamePlatform['battery'] = 'tiktok'; // التبويب الافتراضي المُفعَّل بالـ HTML — بدون هذا، أول تشغيل قبل الضغط على أي تبويب يتخطى فحص مفتاح الـ API
  show('setup-battery');
}

function launchBattery() {
    batteryApiKey = getTikTokApiKey();
  batteryUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['battery'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['battery'];

  if (!homeHasActiveConnection() || !batteryUser) return setBatteryStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');

  scoreCurrentStreamer = batteryUser;
  ownerRegisterActiveStreamer('battery', batteryUser, gamePlatform['battery'], 'الزر المشحون');
  contestNoteActivity();
  liveCommandsBoot('battery', batteryLiveCommandHandlers);

  setBatteryStatus('load','⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-battery-launch').disabled = true;
  initBatteryDashboard();
  show('battery');
  homeRegisterGameListener('battery', handleBatteryTikTokEvent);
  document.getElementById('btn-battery-launch').disabled = false;
  document.getElementById('battery-status').className = 'status-msg';
}

function setBatteryStatus(type, msg) {
  const el = document.getElementById('battery-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

function initBatteryDashboard() {
  document.getElementById('battery-live-user').textContent = strongestStreamerBadgePrefix(batteryUser) + '@' + batteryUser;
  document.getElementById('battery-chat-list').innerHTML = '<div class="empty"><div class="empty-icon">💬</div><div class="empty-txt">الشات سيظهر هنا</div></div>';
  batteryCharge = 0;
  batteryLastCharger = null;
  batteryFinished = false;
  batteryRenderMeter();
  document.getElementById('battery-last-charger').textContent = '—';
  document.getElementById('battery-last-line').textContent = 'لسا محد شحن';
  contestNoteRoundStarted('battery');
}

// راوند جديد: يرجّع البطارية لـ0% بدون قطع/إعادة الاتصال بالبث (نفس الاتصال يبقى شغّال)
function batteryNewRound() {
  batteryCharge = 0;
  batteryLastCharger = null;
  batteryFinished = false;
  batteryRenderMeter();
  document.getElementById('battery-last-charger').textContent = '—';
  document.getElementById('battery-last-line').textContent = 'لسا محد شحن';
  contestNoteRoundStarted('battery');
  show('battery');
}

function batteryRenderMeter() {
  const fill = document.getElementById('battery-fill-bar');
  const pctEl = document.getElementById('battery-pct-num');
  fill.style.height = batteryCharge + '%';
  pctEl.textContent = batteryCharge + '%';
  fill.className = 'battery-fill' + (batteryCharge >= 100 ? ' full' : batteryCharge >= 60 ? ' high' : batteryCharge >= 30 ? ' mid' : '');
}

function addBatteryChatMsg(user, text) {
  const list = document.getElementById('battery-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}

function handleBatteryTikTokEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      addBatteryChatMsg(user, text);
      if (!batteryFinished && joinTextMatches(text, BATTERY_KEYWORD, 'battery', user) && (typeof lateJoinGate !== 'function' || lateJoinGate('battery', user))) {
        batteryApplyCharge(user);
      }
    }
  });
}

function batteryApplyCharge(user) {
  if (batteryFinished) return;
  const basePick = BATTERY_CHARGE_OPTIONS[Math.floor(Math.random() * BATTERY_CHARGE_OPTIONS.length)];
  let pick = Math.round(basePick * batteryChargeMul);
  if (batteryOneShotMul > 0) { pick = Math.round(basePick * batteryOneShotMul); batteryOneShotMul = 0; }
  batteryCharge = Math.min(100, batteryCharge + pick);
  batteryLastCharger = user;
  batteryRenderMeter();
  document.getElementById('battery-last-charger').textContent = user.nickname;
  document.getElementById('battery-last-line').textContent = 'شحن البطارية ' + pick + '%';

  if (batteryCharge >= 100) {
    batteryFinished = true;
    recordWin(user, 'الزر المشحون');
    document.getElementById('battery-w-name').textContent = user.nickname;
    document.getElementById('battery-w-avatar-wrap').innerHTML = avatarHTML(user, 'w-avatar');
    setTimeout(() => show('battery-winner'), 600);
  }
}

const batteryLiveCommandHandlers = {
  join(payload) { /* ما فيه خطوة انضمام بهالعبة — كل رسالة "اشحن" تُعالج مباشرة */ },
  leave(payload) { /* لا حاجة */ }
};

function connectBatteryKick() {
  if (batteryReconnectTimer) { clearTimeout(batteryReconnectTimer); batteryReconnectTimer = null; }
  if (batteryWs) { try { batteryWs.close(1000); } catch(e){} batteryWs = null; }
  setDotById('battery-dot','connecting');
  const kickUser = (document.getElementById('battery-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); setDotById('battery-dot','off'); return; }
  batteryWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleBatteryTikTokEvent(evt); },
    () => { setDotById('battery-dot','on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      setDotById('battery-dot','off');
      if (gamePlatform['battery'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      batteryReconnectAttempts++;
      if (batteryReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      batteryReconnectTimer = setTimeout(connectBatteryKick, 4000);
    }
  );
}

function connectBatteryYouTube() {
  if (batteryReconnectTimer) { clearTimeout(batteryReconnectTimer); batteryReconnectTimer = null; }
  if (batteryWs) { try { batteryWs.close(1000); } catch(e){} batteryWs = null; }
  setDotById('battery-dot','connecting');
  const ytUser = (document.getElementById('battery-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); setDotById('battery-dot','off'); return; }
  batteryWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleBatteryTikTokEvent(evt); },
    () => { setDotById('battery-dot','on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      setDotById('battery-dot','off');
      if (gamePlatform['battery'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      batteryReconnectAttempts++;
      if (batteryReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      batteryReconnectTimer = setTimeout(connectBatteryYouTube, 6000);
    }
  );
}

function connectBatteryTwitch() {
  if (batteryReconnectTimer) { clearTimeout(batteryReconnectTimer); batteryReconnectTimer = null; }
  if (batteryWs) { try { batteryWs.close(1000); } catch(e){} batteryWs = null; }
  setDotById('battery-dot','connecting');
  batteryWs = twitchOpenIRC(batteryUser,
    (displayName, uniqueId, message) => handleBatteryTikTokEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { setDotById('battery-dot','on'); toast('✅ متصل بشات تويتش: ' + batteryUser); },
    (e) => {
      setDotById('battery-dot','off');
      if (gamePlatform['battery'] !== 'twitch') return;
      batteryReconnectAttempts++;
      if (batteryReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      batteryReconnectTimer = setTimeout(connectBatteryTwitch, 4000);
    }
  );
}

function connectBatteryTikTok() {
  if (gamePlatform['battery'] === 'twitch') { connectBatteryTwitch(); return; }
  if (gamePlatform['battery'] === 'kick') { connectBatteryKick(); return; }
  if (gamePlatform['battery'] === 'youtube') { connectBatteryYouTube(); return; }
  if (batteryReconnectTimer) { clearTimeout(batteryReconnectTimer); batteryReconnectTimer = null; }
  if (batteryWs) { try { batteryWs.close(1000); } catch(e){} batteryWs = null; }
  setDotById('battery-dot', 'connecting');

  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  let batteryClosedOnce = false;
  const batteryWsStatus = tiktokGameBridgeStatusHandler((s) => setDotById('battery-dot', s), batteryUser, toast);
  let batteryWsSock = null;
  batteryWsSock = batteryWs = tiktokOpenWS(batteryUser, '',
    (data) => {
      if (data && data.type === 'bridge_status') { batteryWsStatus(data); return; }
      try { handleBatteryTikTokEvent(data); } catch(e) {}
    },
    () => {
      setDotById('battery-dot','on');
      batteryReconnectAttempts = 0;
      connectBatteryTikTok._notLiveTries = 0;
      if (!batteryConnectedOnce) { toast('✅ متصل ببث @' + batteryUser); batteryConnectedOnce = true; }
    },
    (e) => {
      if (!batteryWsSock || batteryWs !== batteryWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { setDotById('battery-dot', 'off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      if (batteryClosedOnce) return;
      batteryClosedOnce = true;
      setDotById('battery-dot','off');
      if (e.code === 4404) {
        connectBatteryTikTok._notLiveTries = (connectBatteryTikTok._notLiveTries || 0) + 1;
        if (connectBatteryTikTok._notLiveTries <= 3) { batteryReconnectTimer = setTimeout(connectBatteryTikTok, 4000 * connectBatteryTikTok._notLiveTries); return; }
        connectBatteryTikTok._notLiveTries = 0;
        toast('⚠️ البث مو شغال');
      }
      else if (e.code === 4400) { toast('❌ يوزر البث غير صحيح — تأكد من كتابته'); }
      else {
        batteryReconnectAttempts++;
        if (batteryReconnectAttempts <= 6) batteryReconnectTimer = setTimeout(connectBatteryTikTok, 4000);
      }
    });
  if (!batteryWsSock) { toast('❌ فشل الاتصال'); setDotById('battery-dot','off'); return; }
}