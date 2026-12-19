
// ==================== DRAW STATE ====================
let drawApiKey = '';
let drawUser = '';
let drawThing = '';
let drawGameStatus = 'waiting';        // 'waiting' | 'active' | 'finished'
let drawParticipants = new Map();      // uniqueId -> user object
let drawKickedDuringRound = new Set();
let drawWs = null;
let drawReconnectTimer = null;
let drawReconnectAttempts = 0;
let drawConnectedOnce = false;
let drawWinTimer = null;               // مؤقّت الانتقال لشاشة الفوز (يُلغى عند الريست/الخروج)
let drawConnTimer = null;

// ==================== لا توست في هذي اللعبة ====================
// شاشة الستريمر تُبَث للمتابعين، فأي toast عائم فوقها يلتقطه البث. نظام التوست العام
// (#toast + toast()/toastFast()) يبقى شغّالاً لباقي الألعاب كما هو — بس نلفّ الدالتين مرة
// وحدة بحيث يتجاهلان الاستدعاء إذا كانت الصفحة النشطة هي إعداد/لوحة/فوز «خمن الرسمة».
// هذا يغطي كل الدوال المشتركة (حصانة، إعلان انضمام المطوّر، لاعب متأخر…) بدون المساس بها.
function drawPageIsActive() {
  const a = document.querySelector('.page.active');
  return !!a && (a.id === 'pg-draw' || a.id === 'pg-setup-draw' || a.id === 'pg-draw-winner');
}
(function drawInstallToastGate() {
  if (window.__drawToastGate) return;
  window.__drawToastGate = true;
  ['toast', 'toastFast'].forEach(function (name) {
    const orig = window[name];
    if (typeof orig !== 'function') return;
    window[name] = function () { if (drawPageIsActive()) return; return orig.apply(this, arguments); };
    window[name].__orig = orig;
  });
})();
// الحالة الوحيدة الجائزة: رسالة اتصال أساسية ثابتة في الشريط العلوي (لا تعويم، لا تحت اللوحة، لا تحوي الإجابة).
function drawNotify(msg) {
  if (typeof msg !== 'string' || !/^(⚠️|⛔|❌|📴|🔄)/.test(msg)) return;
  const el = document.getElementById('gd-conn');
  if (!el) return;
  el.textContent = msg.replace(/^(⚠️|⛔|❌|📴|🔄)\s*/, '');
  el.hidden = false;
  if (drawConnTimer) clearTimeout(drawConnTimer);
  drawConnTimer = setTimeout(() => { drawConnTimer = null; el.hidden = true; el.textContent = ''; }, 6000);
}
function drawWithoutToast(fn) { return fn(); }   // البوابة أعلاه تكفي — الاسم باقٍ للتوافق

function goSetupDraw() { show('setup-draw'); }
function gdToggleSecret() {
  const i = document.getElementById('draw-thing'), b = document.getElementById('gd-eye');
  if (!i || !b) return;
  const show_ = i.type === 'password';
  i.type = show_ ? 'text' : 'password';
  b.setAttribute('aria-pressed', show_ ? 'true' : 'false');
  b.setAttribute('aria-label', show_ ? 'إخفاء الكلمة' : 'إظهار الكلمة');
  b.querySelector('use').setAttribute('href', show_ ? '#gdi-eyeoff' : '#gdi-eye');
}

// ==================== LAUNCH ====================
function launchDraw() {
  drawApiKey = getTikTokApiKey();
  drawUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['draw'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['draw'];
  drawThing = document.getElementById('draw-thing').value.trim();

  if (!homeHasActiveConnection() || !drawUser) return drawSetStatus('err', 'اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!drawThing) return drawSetStatus('err', 'اكتب الشيء اللي راح ترسمه');

  scoreCurrentStreamer = drawUser;
  ownerRegisterActiveStreamer('draw', drawUser, gamePlatform['draw'], 'خمن الرسمة');
  contestNoteActivity();
  liveCommandsBoot('draw', drawLiveCommandHandlers);

  document.getElementById('btn-draw-launch').disabled = true;
  initDrawDashboard();
  show('draw');
  homeRegisterGameListener('draw', drawHandleEvent);
  document.getElementById('btn-draw-launch').disabled = false;
  drawSetStatus('', '');
}

function drawSetStatus(type, msg) {
  const el = document.getElementById('draw-status');
  if (!el) return;
  el.className = 'gd-status gd-setup-status ' + (type || '');
  el.textContent = msg || '';
}

// ==================== DASHBOARD INIT ====================
function initDrawDashboard() {
  if (drawWinTimer) { clearTimeout(drawWinTimer); drawWinTimer = null; }
  document.getElementById('draw-live-user').textContent = strongestStreamerBadgePrefix(drawUser) + '@' + drawUser;
  document.getElementById('draw-p-usernames').innerHTML = '<span class="p-empty-placeholder gd-empty">في انتظار المشاركين… أي رسالة بالشات تُدخل صاحبها</span>';
  gdGuessReset();
  document.getElementById('draw-chat-list').innerHTML = '';
  drawParticipants.clear();
  drawUpdateCount();
  drawKickedDuringRound.clear();
  drawGameStatus = 'waiting';
  drawConnectedOnce = false;
  gdResetScene(true);
  drawSetDrawGameStatus('waiting');
  drawSetDot('connecting');
}

// ==================== WEBSOCKET ====================
function connectDrawKick() {
  if (drawReconnectTimer) { clearTimeout(drawReconnectTimer); drawReconnectTimer = null; }
  if (drawWs) { try { drawWs.close(1000); } catch(e){} drawWs = null; }
  drawSetDot('connecting');
  const kickUser = (document.getElementById('draw-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { drawNotify('⚠️ أدخل يوزر أو رابط قناتك على كيك'); drawSetDot('off'); return; }
  drawWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; drawHandleEvent(evt); },
    () => { drawSetDot('on'); },
    (e) => {
      drawSetDot('off');
      if (gamePlatform['draw'] !== 'kick') return;
      if (e && e.code === 4403) { drawNotify('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      drawReconnectAttempts++;
      if (drawReconnectAttempts > 6) { drawNotify('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      drawReconnectTimer = setTimeout(connectDrawKick, 4000);
    }
  );
}

function connectDrawYouTube() {
  if (drawReconnectTimer) { clearTimeout(drawReconnectTimer); drawReconnectTimer = null; }
  if (drawWs) { try { drawWs.close(1000); } catch(e){} drawWs = null; }
  drawSetDot('connecting');
  const ytUser = (document.getElementById('draw-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { drawNotify('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); drawSetDot('off'); return; }
  drawWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; drawHandleEvent(evt); },
    () => { drawSetDot('on'); },
    (e) => {
      drawSetDot('off');
      if (gamePlatform['draw'] !== 'youtube') return;
      if (e && e.code === 4403) { drawNotify('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      drawReconnectAttempts++;
      if (drawReconnectAttempts > 6) { drawNotify('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      drawReconnectTimer = setTimeout(connectDrawYouTube, 6000);
    }
  );
}

function connectDrawTwitch() {
  if (drawReconnectTimer) { clearTimeout(drawReconnectTimer); drawReconnectTimer = null; }
  if (drawWs) { try { drawWs.close(1000); } catch(e){} drawWs = null; }
  drawSetDot('connecting');
  drawWs = twitchOpenIRC(drawUser,
    (displayName, uniqueId, message) => drawHandleEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { drawSetDot('on'); },
    (e) => {
      drawSetDot('off');
      if (gamePlatform['draw'] !== 'twitch') return;
      drawReconnectAttempts++;
      if (drawReconnectAttempts > 6) { drawNotify('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      drawReconnectTimer = setTimeout(connectDrawTwitch, 4000);
    }
  );
}

function connectDrawTikTok() {
  if (gamePlatform['draw'] === 'twitch') { connectDrawTwitch(); return; }
  if (gamePlatform['draw'] === 'kick') { connectDrawKick(); return; }
  if (gamePlatform['draw'] === 'youtube') { connectDrawYouTube(); return; }
  drawDisconnectWS();
  drawSetDot('connecting');
  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const drawWsStatus = tiktokGameBridgeStatusHandler(drawSetDot, drawUser, drawNotify);
  let drawWsSock = null;
  drawWsSock = drawWs = tiktokOpenWS(drawUser, '',
    (d) => {
      if (d && d.type === 'bridge_status') { drawWsStatus(d); return; }
      drawHandleEvent(d);
    },
    () => { drawSetDot('on'); drawReconnectAttempts = 0; connectDrawTikTok._notLiveTries = 0; if (!drawConnectedOnce) { drawConnectedOnce = true; } },
    (e) => {
      if (!drawWsSock || drawWs !== drawWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { drawSetDot('off'); drawNotify('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      drawSetDot('off');
      if (e.code === 4404) {
        connectDrawTikTok._notLiveTries = (connectDrawTikTok._notLiveTries || 0) + 1;
        if (connectDrawTikTok._notLiveTries <= 3) { drawReconnectTimer = setTimeout(connectDrawTikTok, 4000 * connectDrawTikTok._notLiveTries); return; }
        connectDrawTikTok._notLiveTries = 0;
        drawNotify('⚠️ الحساب @' + drawUser + ' مو شغال بث الآن');
      }
      else if (e.code === 4400) drawNotify('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (e.code === 1000 || e.code === 4005) drawNotify('📴 البث انتهى');
      else if (drawGameStatus !== 'finished' && drawReconnectAttempts < 10) {
        drawReconnectAttempts++;
        drawNotify('🔄 الاتصال انقطع، إعادة المحاولة...');
        drawReconnectTimer = setTimeout(connectDrawTikTok, 5000);
      }
    });
  if (!drawWsSock) { drawNotify('❌ فشل الاتصال'); drawSetDot('off'); return; }
}

function drawDisconnectWS() {
  if (drawReconnectTimer) { clearTimeout(drawReconnectTimer); drawReconnectTimer = null; }
  if (drawWs) { try { drawWs.close(1000); } catch(e){} drawWs = null; }
}

// ==================== EVENT HANDLER ====================
// ملاحظة: خمن الرسمة ما فيها مرحلة "انضمام بكلمة مفتاحية" منفصلة — أي متابع
// يكتب بالشات وقت الراوند النشط يُحسب مشارك تلقائياً ومحاولته تُفحص كتخمين
// مباشرة (نفس فكرة سباق الكلمات لكن بدون بوابة "لازم يكتب كلمة الانضمام أول").
function drawHandleEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = msg.comment || msg.content || msg.data?.comment || '';
      if (!text) return;
      if (handleAdminChatCommand('draw', text, user, { participantsMap: drawParticipants, joinFn: drawJoinParticipant })) return;
      drawAddChatMsg(user, text);

      if (drawGameStatus === 'active') {
        if (!drawParticipants.has(user.uniqueId) && !drawKickedDuringRound.has(user.uniqueId) && (typeof lateJoinGate !== 'function' || lateJoinGate('draw', user))) {
          drawJoinParticipant(user);
        }
        if (drawParticipants.has(user.uniqueId)) drawProcessGuess(user, text);
      }
    }
  });
}

// ==================== PARTICIPANTS ====================
function drawUpdateCount() {
  const n = String(drawParticipants.size);
  const a = document.getElementById('draw-p-count'), b = document.getElementById('gd-pc-n');
  if (a) a.textContent = n;
  if (b) b.textContent = n;
}
function drawJoinParticipant(user) {
  if (drawParticipants.has(user.uniqueId)) return;
  if (drawKickedDuringRound.has(user.uniqueId)) return; // مطرود أثناء هذا الراوند — ممنوع من الرجوع لحد راوند جديد
  drawParticipants.set(user.uniqueId, user);
  drawUpdateCount();
  announceDeveloperJoinIfApplicable(user);

  const container = document.getElementById('draw-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();

  const tag = buildParticipantChip(user, drawParticipants.size, 'drawtag-' + user.uniqueId);
  container.appendChild(tag);
  liveRoundsMirror('draw', drawParticipants);
}

// يزيل مشاركاً فوراً (أمر "مغادرة" من لوحة المالك) — لا يوجد حامل/دور بهذه
// اللعبة، فقط يشيله من القائمة.
function drawRemoveParticipant(uniqueId) {
  if (!drawParticipants.has(uniqueId)) return;
  drawParticipants.delete(uniqueId);
  drawUpdateCount();
  const tag = document.getElementById('drawtag-' + uniqueId);
  if (tag) tag.remove();
  liveRoundsMirror('draw', drawParticipants);
}

// يطرد لاعباً من زر "اطرد لاعب" بداشبورد الستريمر نفسه — نفس منطق wordrace.
function drawKickParticipant(uniqueId) {
  const __u = drawParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (drawGameStatus === 'active') drawKickedDuringRound.add(uniqueId);
  drawRemoveParticipant(uniqueId);
}

function drawOpenKickModal() {
  kickModalOpen('draw', drawParticipants, drawKickParticipant);
}

function drawForceWin(user) {
  if (drawGameStatus === 'finished') return;
  drawGameStatus = 'finished';
  drawSetDrawGameStatus('finished');
  drawShowWinner(user);
}

const drawLiveCommandHandlers = {
  join(payload) {
    drawJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    drawRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = drawParticipants.get(payload.uniqueId);
    if (!user) return;
    drawForceWin(user);
  },
  forceWinSelf(payload) {
    let user = drawParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      drawJoinParticipant(user);
      user = drawParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    drawForceWin(user);
  }
};

// ==================== GAME LOGIC ====================
function drawProcessGuess(user, text) {
  if (drawGameStatus !== 'active') return;
  const isCorrect = normalize(text) === normalize(drawThing);
  drawAddGuessRow(user, text, isCorrect);

  if (isCorrect) {
    drawGameStatus = 'finished';
    drawSetDrawGameStatus('finished');
    if (drawWinTimer) clearTimeout(drawWinTimer);
    drawWinTimer = setTimeout(() => { drawWinTimer = null; drawShowWinner(user); }, 600);
  }
}

function startDrawRound() {
  if (drawGameStatus === 'active') return;

  drawGameStatus = 'active';
  contestNoteRoundStarted('draw');
  // يمنع بقاء المطرودين بالراوند السابق مطرودين بالراوند الجديد
  drawKickedDuringRound.clear();
  gdGuessReset();
  // راوند جديد = لوحة نظيفة وسجل تراجع فاضي (عشان "تراجع" ما يرجّع رسمة
  // الراوند اللي قبله ويكشف إجابته على الشاشة).
  gdResetScene(false);
  drawSetDrawGameStatus('active');
  requestAnimationFrame(() => { gdApplySize(); gdFullRender(); });
  // ملاحظة مهمة: ممنوع أي إشعار يكتب الشيء المطلوب رسمه — الشاشة مبثوثة للمتابعين (غش).
}

function resetDraw(force) {
  const doIt = () => {
    drawDisconnectWS();
    drawReconnectAttempts = 0;
    initDrawDashboard();
    homeRegisterGameListener('draw', drawHandleEvent);
  };
  const nothingToLose = drawGameStatus === 'waiting' && !drawParticipants.size && !gd.els.length;
  if (force === true || nothingToLose) return doIt();
  gdConfirm('إعادة الضبط', 'سيتم إنهاء الراوند الحالي ومسح الرسم والمشاركين.', 'إعادة الضبط', doIt);
}

// ==================== واجهة المشاركين/التخمينات ====================
function gdGuessReset() {
  const b = document.getElementById('draw-guesses-board');
  if (b) b.innerHTML = '<div class="gd-empty" id="gd-guess-empty">لا توجد تخمينات بعد</div>';
  const n = document.getElementById('gd-guess-n');
  if (n) n.textContent = '0';
  gdGuessCount = 0;
}
let gdGuessCount = 0;
function drawAddGuessRow(user, text, isCorrect) {
  const board = document.getElementById('draw-guesses-board');
  const empty = board.querySelector('.gd-empty');
  if (empty) empty.remove();

  const row = document.createElement('div');
  row.className = 'gd-g ' + (isCorrect ? 'correct' : 'wrong');
  // التخمين الصحيح لا يُعرض نصّه (هو نفس الإجابة السرية) — يظهر فقط أنه صح.
  const body = isCorrect
    ? '<div class="gd-g-t">خمّن الكلمة</div><span class="gd-g-b"><svg class="gd-i"><use href="#gdi-check"/></svg>صح</span>'
    : `<div class="gd-g-t">${esc(text)}</div>`;
  row.innerHTML = avatarHTML(user, 'guess-av') + `<div class="gd-g-u">${esc(user.nickname)}</div>` + body;
  board.appendChild(row);
  while (board.children.length > 200) board.removeChild(board.firstChild);
  board.scrollTop = board.scrollHeight;
  gdGuessCount++;
  const n = document.getElementById('gd-guess-n');
  if (n) n.textContent = String(gdGuessCount);
}

function drawShowWinner(user) {
  recordWin(user, 'خمن الرسمة');
  document.getElementById('draww-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('draww-label').textContent = 'أول من خمّن الرسمة صح';
  const wrap = document.getElementById('draww-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🎨', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname||'?')[0])}</div>`;
  }
  show('draw-winner');
}

function drawSetDrawGameStatus(s) {
  const strip = document.getElementById('draw-status-strip');
  const btn = document.getElementById('draw-btn-round');
  const app = document.getElementById('gd-app');
  if (!strip || !btn) return;
  const cls = s === 'active' ? 'active' : s === 'finished' ? 'finished' : 'waiting';
  strip.className = 'gd-status gd-phase ' + cls;
  if (app) app.setAttribute('data-phase', cls);
  updateScorePanelForRound(s === 'active');
  const lab = btn.querySelector('span');
  if (s === 'waiting') { strip.textContent = 'في انتظار المشاركين'; if (lab) lab.textContent = 'ابدأ الراوند'; btn.disabled = false; }
  else if (s === 'active') { strip.textContent = 'الراوند شغال'; if (lab) lab.textContent = 'الراوند شغال'; btn.disabled = true; }
  else { strip.textContent = 'انتهى الراوند'; if (lab) lab.textContent = 'ابدأ راوند جديد'; btn.disabled = false; }
  const lobby = document.getElementById('gd-lobby'), work = document.getElementById('gd-work');
  if (lobby) lobby.hidden = (s === 'active');
  if (work) work.hidden = (s !== 'active');
}

function drawSetDot(state) {
  const dot = document.getElementById('draw-dot');
  if (!dot) return;
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}

function drawAddChatMsg(user, text) {
  // لا نكتب نص الشات بأي عنصر DOM: التخمين الصحيح = الإجابة السرية. الدالة باقية للتوافق مع الاختبارات فقط.
}

// ==================== نافذة تأكيد داخل الصفحة (بديل confirm/alert) ====================
let gdModalCb = null, gdModalOpener = null;
function gdConfirm(title, text, yesLabel, cb) {
  const m = document.getElementById('gd-modal');
  if (!m) { cb(); return; }
  document.getElementById('gd-modal-t').textContent = title;
  document.getElementById('gd-modal-p').textContent = text;
  document.getElementById('gd-modal-yes').textContent = yesLabel || 'تأكيد';
  gdModalCb = cb;
  gdModalOpener = document.activeElement;
  m.hidden = false;
  document.getElementById('gd-modal-no').focus();
}
function gdModalClose(ok) {
  const m = document.getElementById('gd-modal');
  if (!m || m.hidden) return;
  m.hidden = true;
  const cb = gdModalCb; gdModalCb = null;
  try { if (gdModalOpener && gdModalOpener.focus && document.contains(gdModalOpener)) gdModalOpener.focus(); } catch (e) {}
  gdModalOpener = null;
  if (ok && cb) cb();
}
(function gdBindModalOnce() {
  const m = document.getElementById('gd-modal');
  if (!m || m.__bound) return;
  m.__bound = true;
  document.getElementById('gd-modal-yes').addEventListener('click', () => gdModalClose(true));
  document.getElementById('gd-modal-no').addEventListener('click', () => gdModalClose(false));
  m.addEventListener('click', (e) => { if (e.target === m) gdModalClose(false); });
  m.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); gdModalClose(false); }
    else if (e.key === 'Tab') {
      const f = [document.getElementById('gd-modal-no'), document.getElementById('gd-modal-yes')];
      const i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    }
  });
})();

// ==================== محرك الرسم ====================
// نموذج «عناصر»: كل ما على اللوحة قائمة عناصر (مسار حر / شكل / نص / تعبئة) تُرسم بالترتيب فوق خلفية بيضاء.
// العناصر لا تتغيّر بعد إنشائها (تُنسخ عند التعديل) فيكفي لقطة المصفوفة لسجل التراجع/الإعادة.
// اللوحة منطقية 800×600؛ مقياس الدقة الفعلي gd.sc يتبع حجم العرض وكثافة الشاشة، وكل شيء يُعاد
// رسمه من العناصر عند تغيّر الحجم/التدوير — فلا يضيع الرسم أبداً.
const GD = { W: 800, H: 600, HIST: 100 };
const gd = {
  els: [], hist: [], redo: [], sel: null, hide: null, cur: null, ptr: null,
  tool: 'pen', prevTool: 'pen',
  stroke: '#000000', fill: '#7c3aed', target: 'stroke',
  mode: 'stroke', sw: 4, alpha: 1, tol: 32, sides: 5, tsize: 40, ratio: false,
  sizes: { pen: 3, brush: 14, marker: 16, spray: 28, eraser: 22 },
  recent: [], zoom: 1, wide: false, sc: 1, cssW: 0, fontGen: 0,
  pointers: new Map(), pinch: null, te: null,
  dirtyB: false, dirtyL: false, raf: 0, nextId: 1,
  ac: null, ro: null, bound: false, cv: {}, ctx: {}, dom: {}
};
const GD_TOOLS = {
  select: 'تحديد وتحريك', pan: 'يد', pen: 'قلم', brush: 'فرشاة ناعمة', marker: 'قلم تحديد', spray: 'رش', eraser: 'ممحاة',
  fill: 'تعبئة', eyedrop: 'قطّارة', text: 'نص', line: 'خط مستقيم', arrow: 'سهم', rect: 'مستطيل', square: 'مربع',
  circle: 'دائرة', ellipse: 'شكل بيضاوي', triangle: 'مثلث', polygon: 'متعدد أضلاع', star: 'نجمة'
};
const GD_FREE = { pen: 1, brush: 1, marker: 1, spray: 1, eraser: 1 };
const GD_SHAPES = { line: 1, arrow: 1, rect: 1, square: 1, circle: 1, ellipse: 1, triangle: 1, polygon: 1, star: 1 };
const GD_KEYS = { KeyV: 'select', KeyH: 'pan', KeyP: 'pen', KeyB: 'brush', KeyM: 'marker', KeyA: 'spray', KeyE: 'eraser', KeyG: 'fill', KeyI: 'eyedrop', KeyT: 'text', KeyL: 'line', KeyW: 'arrow', KeyR: 'rect', KeyQ: 'square', KeyC: 'circle', KeyO: 'ellipse', KeyY: 'triangle', KeyU: 'polygon', KeyN: 'star' };
const GD_HUES = [
  ['أسود', ['#000000', '#141414', '#262626', '#3d3d3d', '#555555']],
  ['أبيض', ['#ffffff', '#fafafa', '#f2f2f2', '#e8e8e8', '#dcdcdc']],
  ['رمادي', ['#d4d4d4', '#b3b3b3', '#8c8c8c', '#666666', '#404040']],
  ['أحمر', ['#ffcdd2', '#ef9a9a', '#e53935', '#b71c1c', '#7f1010']],
  ['برتقالي', ['#ffe0b2', '#ffb74d', '#fb8c00', '#e65100', '#9c3d00']],
  ['أصفر', ['#fff9c4', '#fff176', '#fdd835', '#f9a825', '#b8860b']],
  ['أخضر', ['#c8e6c9', '#81c784', '#43a047', '#2e7d32', '#1b5e20']],
  ['سماوي', ['#b2ebf2', '#4dd0e1', '#00acc1', '#00838f', '#005662']],
  ['أزرق', ['#bbdefb', '#64b5f6', '#1e88e5', '#1565c0', '#0d3a7a']],
  ['بنفسجي', ['#e1bee7', '#ba68c8', '#8e24aa', '#6a1b9a', '#3f0f5c']],
  ['وردي', ['#f8bbd0', '#f06292', '#ec407a', '#c2185b', '#7e0f3d']],
  ['بني', ['#d7ccc8', '#a1887f', '#795548', '#5d4037', '#3b2620']]
];
const GD_SHADES = ['فاتح جداً', 'فاتح', 'أساسي', 'داكن', 'داكن جداً'];
const gdClamp = (v, a, b) => Math.min(b, Math.max(a, v));
function gdHex(s) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(s == null ? '' : s).trim());
  if (!m) return null;
  let h = m[1].toLowerCase();
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return '#' + h;
}
function gdRgb(hex) { const v = parseInt(gdHex(hex).slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
function gdToHex(r, g, b) { return '#' + [r, g, b].map(n => n.toString(16).padStart(2, '0')).join(''); }
function gdIsLight(hex) { const c = gdRgb(hex); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) > 168; }
function gdClone(e, patch) { const n = Object.assign({}, e, patch); n._p = null; n._m = null; return n; }
const gdHasRtl = (s) => /[֐-ࣿיִ-﷿ﹰ-﻿]/.test(s);
function gdRng(seed) {
  let a = seed >>> 0;
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function gdPPL() { return (gd.cssW || GD.W) / GD.W; }   // بكسل شاشة لكل وحدة منطقية

// ---------- رسم العناصر ----------
function gdTrace(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 1) { ctx.lineTo(pts[0][0] + 0.01, pts[0][1]); return; }
  if (pts.length === 2) { ctx.lineTo(pts[1][0], pts[1][1]); return; }
  for (let i = 1; i < pts.length - 1; i++) {
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  }
  const l = pts[pts.length - 1];
  ctx.lineTo(l[0], l[1]);
}
function gdDrawSpray(ctx, e) {
  const r = gdRng(e.seed), rad = e.size, dens = Math.max(6, Math.round(rad * 0.9)), step = Math.max(2, rad / 4);
  ctx.fillStyle = e.color;
  ctx.beginPath();
  const emit = (x, y) => {
    for (let i = 0; i < dens; i++) {
      const a = r() * 6.2832, d = Math.sqrt(r()) * rad;
      ctx.rect(x + Math.cos(a) * d - 0.6, y + Math.sin(a) * d - 0.6, 1.2, 1.2);
    }
  };
  let prev = null;
  for (const p of e.pts) {
    if (!prev) emit(p[0], p[1]);
    else {
      const dx = p[0] - prev[0], dy = p[1] - prev[1], dist = Math.hypot(dx, dy), n = Math.max(1, Math.floor(dist / step));
      for (let k = 1; k <= n; k++) emit(prev[0] + dx * k / n, prev[1] + dy * k / n);
    }
    prev = p;
  }
  ctx.fill();
}
function gdDrawPath(ctx, e, k) {
  ctx.save();
  ctx.globalAlpha = e.alpha;
  if (e.tool === 'spray') { gdDrawSpray(ctx, e); ctx.restore(); return; }
  ctx.strokeStyle = e.color;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.lineWidth = e.size;
  if (e.tool === 'marker') { ctx.lineCap = 'square'; ctx.lineJoin = 'bevel'; ctx.lineWidth = e.size * 1.4; }
  else if (e.tool === 'brush') { ctx.shadowColor = e.color; ctx.shadowBlur = e.size * 0.9 * k; ctx.lineWidth = e.size * 0.6; }
  gdTrace(ctx, e.pts);
  ctx.stroke();
  ctx.restore();
}
function gdShapePath(e) {
  if (e._p) return e._p;
  const p = new Path2D();
  const x = e.x, y = e.y, w = e.w, h = e.h;
  switch (e.kind) {
    case 'line': p.moveTo(e.x1, e.y1); p.lineTo(e.x2, e.y2); break;
    case 'arrow': {
      p.moveTo(e.x1, e.y1); p.lineTo(e.x2, e.y2);
      const a = Math.atan2(e.y2 - e.y1, e.x2 - e.x1), hl = Math.max(14, e.sw * 3.5), th = Math.PI / 6;
      p.moveTo(e.x2 - hl * Math.cos(a - th), e.y2 - hl * Math.sin(a - th)); p.lineTo(e.x2, e.y2);
      p.lineTo(e.x2 - hl * Math.cos(a + th), e.y2 - hl * Math.sin(a + th));
      break;
    }
    case 'rect': case 'square': p.rect(x, y, w, h); break;
    case 'circle': case 'ellipse': p.ellipse(x + w / 2, y + h / 2, Math.max(w / 2, 0.01), Math.max(h / 2, 0.01), 0, 0, Math.PI * 2); break;
    case 'triangle': p.moveTo(x + w / 2, y); p.lineTo(x + w, y + h); p.lineTo(x, y + h); p.closePath(); break;
    case 'polygon': case 'star': {
      const cx = x + w / 2, cy = y + h / 2, rx = w / 2, ry = h / 2;
      const n = e.kind === 'star' ? 10 : Math.max(3, e.sides || 5);
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI / 2 + i * 2 * Math.PI / n, f = e.kind === 'star' ? (i % 2 ? 0.42 : 1) : 1;
        const px = cx + Math.cos(ang) * rx * f, py = cy + Math.sin(ang) * ry * f;
        if (i) p.lineTo(px, py); else p.moveTo(px, py);
      }
      p.closePath();
      break;
    }
  }
  return (e._p = p);
}
const gdIsOpenShape = (e) => e.kind === 'line' || e.kind === 'arrow';
function gdDrawShape(ctx, e) {
  const p = gdShapePath(e);
  ctx.save();
  ctx.globalAlpha = e.alpha; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const open = gdIsOpenShape(e);
  if (!open && (e.mode === 'fill' || e.mode === 'both')) { ctx.fillStyle = e.fill; ctx.fill(p); }
  if (open || e.mode === 'stroke' || e.mode === 'both') { ctx.strokeStyle = e.stroke; ctx.lineWidth = e.sw; ctx.stroke(p); }
  ctx.restore();
}
function gdFont(size) { return '700 ' + size + 'px Tajawal, Cairo, "Noto Sans Arabic", "Segoe UI", system-ui, sans-serif'; }
function gdMeasure(e) {
  if (e._m && e._mg === gd.fontGen) return e._m;
  const c = gd.mctx || (gd.mctx = document.createElement('canvas').getContext('2d'));
  c.font = gdFont(e.size);
  const lines = e.text.split('\n'), lh = e.size * 1.25;
  let w = 0;
  lines.forEach(l => { w = Math.max(w, c.measureText(l).width); });
  e._mg = gd.fontGen;
  return (e._m = { lines, lh, w: Math.max(w, 1), h: lines.length * lh });
}
function gdDrawText(ctx, e) {
  const m = gdMeasure(e);
  ctx.save();
  ctx.globalAlpha = e.alpha; ctx.fillStyle = e.color; ctx.font = gdFont(e.size);
  ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  m.lines.forEach((l, i) => { try { ctx.direction = gdHasRtl(l) ? 'rtl' : 'ltr'; } catch (_) {} ctx.fillText(l, e.x, e.y + i * m.lh); });
  ctx.restore();
}
function gdDrawEl(ctx, e, k) {
  switch (e.type) {
    case 'path': gdDrawPath(ctx, e, k); break;
    case 'shape': gdDrawShape(ctx, e); break;
    case 'text': gdDrawText(ctx, e); break;
    case 'fill':
      ctx.save(); ctx.globalAlpha = e.alpha;
      if (e.solid) { ctx.fillStyle = e.color; ctx.fillRect(0, 0, GD.W, GD.H); } else ctx.drawImage(e.cv, e.x, e.y, e.w, e.h);
      ctx.restore(); break;
  }
}
function gdPaintScene(ctx, list, k, skipId) { for (const e of list) { if (e.id !== skipId) gdDrawEl(ctx, e, k); } }

// ---------- حدود العناصر والتحويلات ----------
function gdBox(e) {
  if (e.type === 'path') {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const p of e.pts) { if (p[0] < x1) x1 = p[0]; if (p[0] > x2) x2 = p[0]; if (p[1] < y1) y1 = p[1]; if (p[1] > y2) y2 = p[1]; }
    const pad = e.tool === 'spray' ? e.size : e.size / 2;
    return { x: x1 - pad, y: y1 - pad, w: x2 - x1 + pad * 2, h: y2 - y1 + pad * 2 };
  }
  if (e.type === 'shape') {
    if (gdIsOpenShape(e)) { const x = Math.min(e.x1, e.x2), y = Math.min(e.y1, e.y2); return { x, y, w: Math.abs(e.x2 - e.x1), h: Math.abs(e.y2 - e.y1) }; }
    return { x: e.x, y: e.y, w: e.w, h: e.h };
  }
  if (e.type === 'text') { const m = gdMeasure(e); return { x: e.x, y: e.y, w: m.w, h: m.h }; }
  return { x: e.x || 0, y: e.y || 0, w: e.w || 0, h: e.h || 0 };
}
function gdTranslate(e, dx, dy) {
  if (e.type === 'path') return gdClone(e, { pts: e.pts.map(p => [p[0] + dx, p[1] + dy]) });
  if (e.type === 'shape') return gdIsOpenShape(e) ? gdClone(e, { x1: e.x1 + dx, y1: e.y1 + dy, x2: e.x2 + dx, y2: e.y2 + dy }) : gdClone(e, { x: e.x + dx, y: e.y + dy });
  if (e.type === 'text') return gdClone(e, { x: e.x + dx, y: e.y + dy });
  return e;
}
function gdResizeTo(e, ob, nb) {
  const sx = ob.w < 1 ? 1 : nb.w / ob.w, sy = ob.h < 1 ? 1 : nb.h / ob.h;
  const mx = (v) => nb.x + (v - ob.x) * sx, my = (v) => nb.y + (v - ob.y) * sy;
  if (e.type === 'path') return gdClone(e, { pts: e.pts.map(p => [mx(p[0]), my(p[1])]) });
  if (e.type === 'shape') return gdIsOpenShape(e) ? gdClone(e, { x1: mx(e.x1), y1: my(e.y1), x2: mx(e.x2), y2: my(e.y2) }) : gdClone(e, { x: nb.x, y: nb.y, w: nb.w, h: nb.h });
  if (e.type === 'text') return gdClone(e, { x: nb.x, y: nb.y, size: gdClamp(e.size * (nb.h / Math.max(ob.h, 1)), 8, 400) });
  return e;
}
function gdHandles(e) {
  if (e.type === 'shape' && gdIsOpenShape(e)) return [{ k: 'p1', x: e.x1, y: e.y1 }, { k: 'p2', x: e.x2, y: e.y2 }];
  const b = gdBox(e), x2 = b.x + b.w, y2 = b.y + b.h, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const all = [{ k: 'nw', x: b.x, y: b.y }, { k: 'n', x: cx, y: b.y }, { k: 'ne', x: x2, y: b.y }, { k: 'e', x: x2, y: cy }, { k: 'se', x: x2, y: y2 }, { k: 's', x: cx, y: y2 }, { k: 'sw', x: b.x, y: y2 }, { k: 'w', x: b.x, y: cy }];
  return e.type === 'text' ? all.filter(h => h.k.length === 2) : all;
}
function gdHandleAt(e, x, y) {
  const r = 11 / gdPPL();
  for (const h of gdHandles(e)) { if (Math.abs(h.x - x) <= r && Math.abs(h.y - y) <= r) return h.k; }
  return null;
}
function gdBoxFromHandle(ob, k, px, py, lock) {
  let x1 = ob.x, y1 = ob.y, x2 = ob.x + ob.w, y2 = ob.y + ob.h;
  if (k.includes('w')) x1 = px; if (k.includes('e')) x2 = px;
  if (k.includes('n')) y1 = py; if (k.includes('s')) y2 = py;
  if (lock && k.length === 2 && ob.w > 0 && ob.h > 0) {
    const ax = k.includes('w') ? ob.x + ob.w : ob.x, ay = k.includes('n') ? ob.y + ob.h : ob.y;
    const s = Math.max(Math.abs(px - ax) / ob.w, Math.abs(py - ay) / ob.h);
    const sgx = (k.includes('w') ? -1 : 1), sgy = (k.includes('n') ? -1 : 1);
    x1 = ax; y1 = ay; x2 = ax + sgx * ob.w * s; y2 = ay + sgy * ob.h * s;
  }
  const nx = Math.min(x1, x2), ny = Math.min(y1, y2);
  return { x: nx, y: ny, w: Math.max(Math.abs(x2 - x1), 3), h: Math.max(Math.abs(y2 - y1), 3) };
}

// ---------- اختيار العنصر (hit-testing) ----------
function gdSegDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = gdClamp(t, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function gdHitEl(e, x, y, tol) {
  if (e.type === 'path') {
    const r = (e.tool === 'spray' ? e.size : e.tool === 'marker' ? e.size * 0.7 : e.size / 2) + tol;
    if (e.pts.length === 1) return Math.hypot(x - e.pts[0][0], y - e.pts[0][1]) <= r;
    for (let i = 1; i < e.pts.length; i++) { if (gdSegDist(x, y, e.pts[i - 1][0], e.pts[i - 1][1], e.pts[i][0], e.pts[i][1]) <= r) return true; }
    return false;
  }
  if (e.type === 'shape') {
    const hc = gd.hctx || (gd.hctx = document.createElement('canvas').getContext('2d'));
    const p = gdShapePath(e);
    if (!gdIsOpenShape(e) && (e.mode === 'fill' || e.mode === 'both') && hc.isPointInPath(p, x, y)) return true;
    hc.lineWidth = e.sw + tol * 2;
    return hc.isPointInStroke(p, x, y);
  }
  if (e.type === 'text') { const b = gdBox(e); return x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol; }
  return false;
}
function gdHit(x, y) {
  const tol = 6 / gdPPL();
  for (let i = gd.els.length - 1; i >= 0; i--) {
    const e = gd.els[i];
    if (e.type === 'fill') continue;
    if (gdHitEl(e, x, y, tol)) return (e.type === 'path' && e.tool === 'eraser') ? null : e.id;
  }
  return null;
}
const gdSelEl = () => (gd.sel == null ? null : gd.els.find(e => e.id === gd.sel) || null);

// ---------- العرض ----------
function gdSched() { if (gd.raf) return; gd.raf = requestAnimationFrame(() => { gd.raf = 0; gdFlush(); }); }
function gdFlush() {
  if (!gd.cv.base) return;
  if (gd.dirtyB) { gd.dirtyB = false; gdRenderBase(); }
  if (gd.dirtyL) { gd.dirtyL = false; gdRenderLive(); }
}
function gdFullRender() { gd.dirtyB = gd.dirtyL = true; gdFlush(); }
function gdRenderBase() {
  const c = gd.ctx.base; if (!c) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, gd.cv.base.width, gd.cv.base.height);
  c.setTransform(gd.sc, 0, 0, gd.sc, 0, 0);
  gdPaintScene(c, gd.els, gd.sc, gd.hide);
}
function gdRenderLive() {
  const c = gd.ctx.live; if (!c) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, gd.cv.live.width, gd.cv.live.height);
  c.setTransform(gd.sc, 0, 0, gd.sc, 0, 0);
  if (gd.cur) gdDrawEl(c, gd.cur, gd.sc);
  if (gd.tool === 'select' || (gd.cur && gd.cur._moving)) {
    const e = (gd.cur && gd.cur._moving) ? gd.cur : gdSelEl();
    if (e && !gd.te) gdOverlay(c, e);
  }
}
function gdOverlay(c, e) {
  const ppl = gdPPL(), b = gdBox(e), pad = 4 / ppl;
  c.save();
  c.strokeStyle = '#7C3AED'; c.lineWidth = 1.5 / ppl; c.setLineDash([5 / ppl, 4 / ppl]);
  if (!(e.type === 'shape' && gdIsOpenShape(e))) c.strokeRect(b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2);
  c.setLineDash([]);
  const r = 5 / ppl;
  for (const h of gdHandles(e)) {
    c.beginPath(); c.fillStyle = '#ffffff'; c.strokeStyle = '#7C3AED'; c.lineWidth = 2 / ppl;
    if (h.k === 'p1' || h.k === 'p2') c.arc(h.x, h.y, r + 1 / ppl, 0, Math.PI * 2); else c.rect(h.x - r, h.y - r, r * 2, r * 2);
    c.fill(); c.stroke();
  }
  c.restore();
}

// ---------- الحجم/التكبير ----------
function gdApplySize() {
  const d = gd.dom; if (!d.scroll) return;
  const avail = d.scroll.clientWidth - 12;
  if (avail < 60) return;                                   // الصفحة/القسم مخفي — لا نغيّر شيئاً
  const fit = Math.min(avail, gd.wide ? 1180 : 800);
  const cssW = Math.max(120, Math.round(fit * gd.zoom));
  gd.cssW = cssW;
  d.frame.style.width = cssW + 'px';
  d.frame.style.height = Math.round(cssW * GD.H / GD.W) + 'px';
  d.app.classList.toggle('gd-zoomed', cssW > avail + 1);
  d.app.classList.toggle('gd-wide', gd.wide);
  d.zpct.textContent = Math.round(gd.zoom * 100) + '%';
  gdSyncBacking();
}
function gdSyncBacking() {
  const dpr = window.devicePixelRatio || 1;
  const want = gdClamp(Math.ceil(gd.cssW * dpr / GD.W * 2) / 2, 1, 3);
  const w = Math.round(GD.W * want), h = Math.round(GD.H * want);
  if (want === gd.sc && gd.cv.base.width === w && gd.cv.base.height === h) return;
  gd.sc = want;
  gd.cv.base.width = gd.cv.live.width = w;
  gd.cv.base.height = gd.cv.live.height = h;
  gd.dirtyB = gd.dirtyL = true; gdSched();
}
function gdSetZoom(z, cx, cy) {
  const d = gd.dom; if (!d.frame) return;
  z = gdClamp(z, 0.5, 4);
  const r = d.frame.getBoundingClientRect();
  if (cx == null) { const sr = d.scroll.getBoundingClientRect(); cx = sr.left + sr.width / 2; cy = sr.top + sr.height / 2; }
  const fx = r.width ? (cx - r.left) / r.width : 0.5, fy = r.height ? (cy - r.top) / r.height : 0.5;
  gd.zoom = z;
  gdApplySize();
  const r2 = d.frame.getBoundingClientRect();
  d.scroll.scrollLeft += (r2.left + fx * r2.width) - cx;
  d.scroll.scrollTop += (r2.top + fy * r2.height) - cy;
  gd.dirtyL = true; gdSched();
}
function gdZoomBy(f) { gdSetZoom(gd.zoom * f); }
function gdZoomReset() { gd.zoom = 1; gdApplySize(); gd.dom.scroll.scrollLeft = 0; gd.dom.scroll.scrollTop = 0; gd.dirtyL = true; gdSched(); }
function gdToggleWide() {
  gd.wide = !gd.wide;
  const b = document.getElementById('gd-expand');
  b.setAttribute('aria-pressed', gd.wide ? 'true' : 'false');
  b.setAttribute('aria-label', gd.wide ? 'تصغير اللوحة' : 'تكبير اللوحة');
  b.setAttribute('data-tip', gd.wide ? 'إرجاع الحجم' : 'توسيع اللوحة');
  b.querySelector('use').setAttribute('href', gd.wide ? '#gdi-shrink' : '#gdi-expand');
  gdApplySize();
}

// ---------- السجل ----------
function gdCommit(list) {
  gd.hist.push(gd.els);
  if (gd.hist.length > GD.HIST) gd.hist.shift();
  gd.els = list; gd.redo = [];
  gdAfterChange();
}
function gdAfterChange() {
  if (gd.sel != null && !gd.els.some(e => e.id === gd.sel)) gd.sel = null;
  gdHistBtns(); gdSelUi(); gdTargetsUi();
  gd.dirtyB = gd.dirtyL = true; gdSched();
}
function gdUndo() {
  gdTextCommit();
  if (gd.ptr || !gd.hist.length) return;
  gd.redo.push(gd.els); if (gd.redo.length > GD.HIST) gd.redo.shift();
  gd.els = gd.hist.pop(); gdAfterChange();
}
function gdRedo() {
  gdTextCommit();
  if (gd.ptr || !gd.redo.length) return;
  gd.hist.push(gd.els); if (gd.hist.length > GD.HIST) gd.hist.shift();
  gd.els = gd.redo.pop(); gdAfterChange();
}
function gdHistBtns() {
  [['draw-btn-undo', 'gd-undo-s'], ['draw-btn-redo', 'gd-redo-s']].forEach((ids, i) => {
    const dis = i === 0 ? !gd.hist.length : !gd.redo.length;
    ids.forEach(id => { const b = document.getElementById(id); if (b) b.disabled = dis; });
  });
}
function gdResetScene(resetSettings) {
  gdTextCancel();
  gd.ptr = null; gd.cur = null; gd.hide = null; gd.sel = null; gd.pointers.clear(); gd.pinch = null;
  gd.els = []; gd.hist = []; gd.redo = [];
  gd.zoom = 1;
  if (resetSettings) {
    gd.tool = 'pen'; gd.stroke = '#000000'; gd.fill = '#7c3aed'; gd.target = 'stroke'; gd.mode = 'stroke';
    gd.sw = 4; gd.alpha = 1; gd.tol = 32; gd.sides = 5; gd.tsize = 40; gd.ratio = false;
    gd.sizes = { pen: 3, brush: 14, marker: 16, spray: 28, eraser: 22 };
  }
  if (gd.bound) { gdApplySize(); gdSetTool(gd.tool); gdSyncControls(); }
  gd.dirtyB = gd.dirtyL = true; gdHistBtns(); gdSched();
}

// ---------- أدوات الإنشاء ----------
function gdNewPath(p) {
  const t = gd.tool, er = t === 'eraser';
  return { id: gd.nextId++, type: 'path', tool: t, color: er ? '#ffffff' : gd.stroke, size: gd.sizes[t], alpha: er ? 1 : gd.alpha, seed: (Math.random() * 4294967295) >>> 0, pts: [[p.x, p.y]] };
}
function gdShapeGeom(kind, a, b, lock) {
  if (kind === 'line' || kind === 'arrow') {
    let x2 = b.x, y2 = b.y;
    if (lock) { const dx = x2 - a.x, dy = y2 - a.y, ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4, len = Math.hypot(dx, dy); x2 = a.x + Math.cos(ang) * len; y2 = a.y + Math.sin(ang) * len; }
    return { x1: a.x, y1: a.y, x2, y2 };
  }
  let dx = b.x - a.x, dy = b.y - a.y;
  if (lock || kind === 'square' || kind === 'circle') { const m = Math.max(Math.abs(dx), Math.abs(dy)); dx = (dx < 0 ? -1 : 1) * m; dy = (dy < 0 ? -1 : 1) * m; }
  return { x: Math.min(a.x, a.x + dx), y: Math.min(a.y, a.y + dy), w: Math.abs(dx), h: Math.abs(dy) };
}
function gdNewShape(a, b, lock, id) {
  const kind = gd.tool;
  return Object.assign({ id: id || gd.nextId++, type: 'shape', kind, mode: gd.mode, stroke: gd.stroke, fill: gd.fill, sw: gd.sw, alpha: gd.alpha, sides: gd.sides }, gdShapeGeom(kind, a, b, lock));
}
function gdPos(e) {
  const r = gd.cv.live.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * GD.W, y: (e.clientY - r.top) / r.height * GD.H };
}

// ---------- التعبئة (Flood Fill) ----------
function gdFloodFill(lx, ly) {
  const cv = gd.cv.base, w = cv.width, h = cv.height, sc = gd.sc;
  const sx = Math.floor(lx * sc), sy = Math.floor(ly * sc);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return false;
  gdFlush();
  const d = gd.ctx.base.getImageData(0, 0, w, h).data;
  const si = (sy * w + sx) * 4, tr = d[si], tg = d[si + 1], tb = d[si + 2];
  const fc = gdRgb(gd.fill), tol = gd.tol;
  if (gd.alpha >= 1 && Math.abs(tr - fc[0]) < 2 && Math.abs(tg - fc[1]) < 2 && Math.abs(tb - fc[2]) < 2) return false;
  const match = (i) => { const p = i * 4; return Math.abs(d[p] - tr) <= tol && Math.abs(d[p + 1] - tg) <= tol && Math.abs(d[p + 2] - tb) <= tol; };
  const mask = new Uint8Array(w * h);
  const stack = [sx, sy];
  let minx = sx, maxx = sx, miny = sy, maxy = sy, count = 0;
  while (stack.length) {
    const y = stack.pop(), x0 = stack.pop();
    let x = x0;
    while (x >= 0 && !mask[y * w + x] && match(y * w + x)) x--;
    x++;
    let up = false, dn = false;
    while (x < w && !mask[y * w + x] && match(y * w + x)) {
      mask[y * w + x] = 1; count++;
      if (y > 0) { const m = !mask[(y - 1) * w + x] && match((y - 1) * w + x); if (m && !up) { stack.push(x, y - 1); up = true; } else if (!m) up = false; }
      if (y < h - 1) { const m = !mask[(y + 1) * w + x] && match((y + 1) * w + x); if (m && !dn) { stack.push(x, y + 1); dn = true; } else if (!m) dn = false; }
      if (x < minx) minx = x; if (x > maxx) maxx = x;
      x++;
    }
    if (y < miny) miny = y; if (y > maxy) maxy = y;
  }
  if (!count) return false;
  // توسيع بكسل واحد داخل أطراف الحدود الناعمة (anti-alias) حتى لا يبقى هالة بيضاء حول الخطوط
  const x0 = Math.max(0, minx - 1), y0 = Math.max(0, miny - 1), x1 = Math.min(w - 1, maxx + 1), y1 = Math.min(h - 1, maxy + 1);
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const out = new Uint8Array(bw * bh);
  let on = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * w + x;
      let v = mask[i];
      if (!v) {
        const nb = (x > 0 && mask[i - 1]) || (x < w - 1 && mask[i + 1]) || (y > 0 && mask[i - w]) || (y < h - 1 && mask[i + w]);
        if (nb) { const p = i * 4; v = (Math.abs(d[p] - tr) <= 190 && Math.abs(d[p + 1] - tg) <= 190 && Math.abs(d[p + 2] - tb) <= 190) ? 1 : 0; }
      }
      if (v) { out[(y - y0) * bw + (x - x0)] = 1; on++; }
    }
  }
  let el;
  if (on === w * h) {
    el = { id: gd.nextId++, type: 'fill', solid: true, color: gd.fill, alpha: gd.alpha };
  } else {
    const pc = document.createElement('canvas'); pc.width = bw; pc.height = bh;
    const pctx = pc.getContext('2d'), img = pctx.createImageData(bw, bh);
    for (let i = 0; i < out.length; i++) { if (out[i]) { const p = i * 4; img.data[p] = fc[0]; img.data[p + 1] = fc[1]; img.data[p + 2] = fc[2]; img.data[p + 3] = 255; } }
    pctx.putImageData(img, 0, 0);
    el = { id: gd.nextId++, type: 'fill', cv: pc, x: x0 / sc, y: y0 / sc, w: bw / sc, h: bh / sc, color: gd.fill, alpha: gd.alpha };
  }
  gdRemember(gd.fill);
  gdCommit(gd.els.concat(el));
  return true;
}
function gdEyedrop(lx, ly) {
  gdFlush();
  const x = Math.floor(lx * gd.sc), y = Math.floor(ly * gd.sc);
  if (x < 0 || y < 0 || x >= gd.cv.base.width || y >= gd.cv.base.height) return;
  const p = gd.ctx.base.getImageData(x, y, 1, 1).data;
  gdSetColor(gdToHex(p[0], p[1], p[2]), true);
}

// ---------- المؤشر ----------
function gdOnDown(e) {
  if (drawGameStatus !== 'active') return;
  if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
  gd.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (gd.pointers.size === 2 && e.pointerType === 'touch') { gdAbortPtr(); gdPinchStart(); e.preventDefault(); return; }
  if (gd.pointers.size > 1 || gd.ptr) return;
  e.preventDefault();
  const cv = gd.cv.live;
  const p = gdPos(e), t = gd.tool;
  const cap = () => { try { cv.setPointerCapture(e.pointerId); } catch (_) {} };
  if (e.button === 1 || t === 'pan') {
    cap(); gd.ptr = { id: e.pointerId, mode: 'pan', sx: e.clientX, sy: e.clientY, l: gd.dom.scroll.scrollLeft, t: gd.dom.scroll.scrollTop };
    gd.dom.frame.classList.add('panning'); return;
  }
  if (gd.te) gdTextCommit();
  if (t === 'eyedrop') { gdEyedrop(p.x, p.y); gdSetTool(gd.prevTool && gd.prevTool !== 'eyedrop' ? gd.prevTool : 'pen'); return; }
  if (t === 'fill') { gdFloodFill(p.x, p.y); return; }
  if (t === 'text') { cap(); gd.ptr = { id: e.pointerId, mode: 'text', p, moved: false, sx: e.clientX, sy: e.clientY }; return; }
  if (t === 'select') {
    const cur = gdSelEl();
    if (cur) {
      const hk = gdHandleAt(cur, p.x, p.y);
      if (hk) { cap(); gd.hide = cur.id; gd.ptr = { id: e.pointerId, mode: 'resize', h: hk, orig: cur, box: gdBox(cur) }; gd.cur = gdClone(cur, { _moving: true }); gd.dirtyB = gd.dirtyL = true; gdSched(); return; }
    }
    const id = gdHit(p.x, p.y);
    gd.sel = id; gdSelUi(); gdTargetsUi();
    if (id != null) {
      const el = gdSelEl();
      cap(); gd.hide = id; gd.ptr = { id: e.pointerId, mode: 'move', orig: el, sx: p.x, sy: p.y, moved: false };
      gd.cur = gdClone(el, { _moving: true });
    }
    gd.dirtyB = gd.dirtyL = true; gdSched(); return;
  }
  cap();
  if (GD_FREE[t]) {
    gd.cur = gdNewPath(p);
    gd.ptr = { id: e.pointerId, mode: 'stroke' };
  } else if (GD_SHAPES[t]) {
    gd.ptr = { id: e.pointerId, mode: 'shape', a: p, sid: gd.nextId++ };
  }
  gd.dirtyL = true; gdSched();
}
function gdOnMove(e) {
  if (gd.pointers.has(e.pointerId)) gd.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (gd.pinch) { gdPinchMove(); return; }
  const q = gd.ptr;
  if (!q || q.id !== e.pointerId) return;
  if (q.mode === 'pan') {
    gd.dom.scroll.scrollLeft = q.l - (e.clientX - q.sx); gd.dom.scroll.scrollTop = q.t - (e.clientY - q.sy); return;
  }
  const lock = gd.ratio || e.shiftKey;
  if (q.mode === 'stroke') {
    const evs = (e.getCoalescedEvents && e.getCoalescedEvents().length) ? e.getCoalescedEvents() : [e];
    const pts = gd.cur.pts;
    for (const ev of evs) {
      const p = gdPos(ev), l = pts[pts.length - 1];
      if (Math.hypot(p.x - l[0], p.y - l[1]) >= 0.7 && pts.length < 20000) pts.push([p.x, p.y]);
    }
    gd.dirtyL = true; gdSched(); return;
  }
  const p = gdPos(e);
  if (q.mode === 'shape') { gd.cur = gdNewShape(q.a, p, lock, q.sid); gd.dirtyL = true; gdSched(); return; }
  if (q.mode === 'move') {
    const dx = p.x - q.sx, dy = p.y - q.sy;
    if (!q.moved && Math.hypot(dx, dy) * gdPPL() < 3) return;
    q.moved = true;
    gd.cur = gdClone(gdTranslate(q.orig, dx, dy), { _moving: true });
    gd.dirtyL = gd.dirtyB = true; gdSched(); return;
  }
  if (q.mode === 'resize') {
    let n;
    if (q.h === 'p1' || q.h === 'p2') {
      n = q.h === 'p1' ? gdClone(q.orig, { x1: p.x, y1: p.y }) : gdClone(q.orig, { x2: p.x, y2: p.y });
    } else {
      const nb = gdBoxFromHandle(q.box, q.h, p.x, p.y, lock || q.orig.type === 'text');
      n = gdResizeTo(q.orig, q.box, nb);
    }
    q.moved = true;
    gd.cur = gdClone(n, { _moving: true });
    gd.dirtyL = gd.dirtyB = true; gdSched(); return;
  }
  if (q.mode === 'text' && Math.hypot(e.clientX - q.sx, e.clientY - q.sy) > 6) q.moved = true;
}
function gdEnd(e, commit) {
  const q = gd.ptr; if (!q) return;
  gd.ptr = null;
  gd.dom.frame.classList.remove('panning');
  try { if (gd.cv.live.hasPointerCapture(q.id)) gd.cv.live.releasePointerCapture(q.id); } catch (_) {}
  const cur = gd.cur; gd.cur = null; gd.hide = null;
  const keep = () => { gd.dirtyB = gd.dirtyL = true; gdSched(); };
  if (!commit) { keep(); return; }
  if (q.mode === 'stroke' && cur) {
    gdRemember(cur.color);
    gdCommit(gd.els.concat(cur));
  } else if (q.mode === 'shape' && cur) {
    const b = gdBox(cur);
    if (Math.max(b.w, b.h) * gdPPL() >= 4) { gdRemember(cur.stroke); gdCommit(gd.els.concat(cur)); } else keep();
  } else if ((q.mode === 'move' || q.mode === 'resize') && cur && q.moved) {
    const n = gdClone(cur, { _moving: false });
    gdCommit(gd.els.map(x => x.id === n.id ? n : x));
  } else if (q.mode === 'text' && !q.moved) {
    keep(); setTimeout(() => { if (gd.bound && drawGameStatus === 'active') gdTextOpen(q.p.x, q.p.y, null); }, 0);
  } else keep();
}
function gdAbortPtr() { gdEnd(null, false); gd.cur = null; gd.hide = null; gd.dirtyB = gd.dirtyL = true; gdSched(); }
function gdOnUp(e) {
  gd.pointers.delete(e.pointerId);
  if (gd.pinch) { if (gd.pointers.size < 2) gd.pinch = null; return; }
  if (gd.ptr && gd.ptr.id === e.pointerId) gdEnd(e, true);
}
function gdOnCancel(e) {
  gd.pointers.delete(e.pointerId);
  if (gd.pinch) { if (gd.pointers.size < 2) gd.pinch = null; return; }
  if (gd.ptr && gd.ptr.id === e.pointerId) gdEnd(e, false);
}
function gdOnLeave(e) {
  if (gd.ptr && gd.ptr.id === e.pointerId && !(gd.cv.live.hasPointerCapture && gd.cv.live.hasPointerCapture(e.pointerId))) gdEnd(e, true);
}
function gdOnLostCapture(e) {
  if (gd.ptr && gd.ptr.id === e.pointerId) { gd.pointers.delete(e.pointerId); gdEnd(e, true); }
}
function gdPinchStart() {
  const pts = [...gd.pointers.values()];
  if (pts.length < 2) return;
  gd.pinch = { d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1, z: gd.zoom };
}
function gdPinchMove() {
  const pts = [...gd.pointers.values()];
  if (pts.length < 2 || !gd.pinch) return;
  const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
  gdSetZoom(gd.pinch.z * d / gd.pinch.d, (pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2);
}
function gdOnDbl(e) {
  if (gd.tool !== 'select' || drawGameStatus !== 'active') return;
  const p = gdPos(e), id = gdHit(p.x, p.y), el = id == null ? null : gd.els.find(x => x.id === id);
  if (el && el.type === 'text') { gd.sel = id; gdTextOpen(el.x, el.y, el); }
}
function gdOnWheel(e) {
  if (!(e.ctrlKey || e.metaKey) || drawGameStatus !== 'active') return;
  e.preventDefault();
  gdSetZoom(gd.zoom * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
}

// ---------- النص ----------
function gdTextOpen(x, y, existing) {
  gdTextCommit();
  const d = gd.dom, ta = document.createElement('textarea');
  ta.className = 'gd-te';
  ta.setAttribute('dir', 'auto'); ta.setAttribute('aria-label', 'اكتب النص'); ta.spellcheck = false; ta.rows = 1;
  const size = existing ? existing.size : gd.tsize, color = existing ? existing.color : gd.stroke, ppl = gdPPL();
  ta.style.left = (x / GD.W * 100) + '%'; ta.style.top = (y / GD.H * 100) + '%';
  ta.style.fontSize = (size * ppl) + 'px'; ta.style.color = color;
  if (existing) { ta.value = existing.text; gd.hide = existing.id; gd.dirtyB = true; gdSched(); }
  d.frame.appendChild(ta);
  const fit = () => { ta.style.width = '0px'; ta.style.height = '0px'; ta.style.width = (ta.scrollWidth + 6) + 'px'; ta.style.height = (ta.scrollHeight + 2) + 'px'; };
  ta.addEventListener('input', fit);
  ta.addEventListener('keydown', (ev) => {
    ev.stopPropagation();
    if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); gdTextCommit(); }
    else if (ev.key === 'Escape') { ev.preventDefault(); gdTextCancel(); }
  });
  ta.addEventListener('blur', () => { setTimeout(() => { if (gd.te && gd.te.ta === ta) gdTextCommit(); }, 0); });
  gd.te = { ta, x, y, ex: existing || null, size, color };
  fit(); ta.focus();
}
function gdTextClose() {
  const t = gd.te; if (!t) return null;
  gd.te = null;
  if (t.ta.parentNode) t.ta.parentNode.removeChild(t.ta);
  gd.hide = null; gd.dirtyB = gd.dirtyL = true; gdSched();
  return t;
}
function gdTextCancel() { gdTextClose(); }
function gdTextCommit() {
  const t = gd.te; if (!t) return;
  const txt = t.ta.value.replace(/\s+$/, '');
  gdTextClose();
  if (!txt) { if (t.ex) gdCommit(gd.els.filter(e => e.id !== t.ex.id)); return; }
  if (t.ex) { if (txt !== t.ex.text) gdCommit(gd.els.map(e => e.id === t.ex.id ? gdClone(e, { text: txt }) : e)); return; }
  gdRemember(t.color);
  gdCommit(gd.els.concat({ id: gd.nextId++, type: 'text', text: txt, x: t.x, y: t.y, size: t.size, color: t.color, alpha: gd.alpha }));
}

// ---------- الألوان ----------
function gdRemember(hex) {
  hex = gdHex(hex); if (!hex) return;
  gd.recent = [hex].concat(gd.recent.filter(c => c !== hex)).slice(0, 8);
  try { localStorage.setItem('gd_recent_v1', JSON.stringify(gd.recent)); } catch (_) {}
  gdRecentUi();
}
function gdSetColor(hex, remember) {
  hex = gdHex(hex); if (!hex) return false;
  gd[gd.target] = hex;
  if (remember) gdRemember(hex);
  if (gd.tool === 'select' && gd.sel != null) gdApplySel(gd.target === 'fill' ? { fill: hex } : { stroke: hex });
  gdColorsUi(); gdPreview();
  return true;
}
function gdApplySel(patch) {
  const e = gdSelEl(); if (!e) return;
  let p = null;
  if (e.type === 'path' && e.tool !== 'eraser' && patch.stroke) p = { color: patch.stroke };
  else if (e.type === 'shape') { p = {}; if (patch.stroke) p.stroke = patch.stroke; if (patch.fill) p.fill = patch.fill; if (patch.alpha != null) p.alpha = patch.alpha; if (patch.sw) p.sw = patch.sw; }
  else if (e.type === 'text' && patch.stroke) p = { color: patch.stroke };
  if (patch.alpha != null && e.type !== 'shape' && !(e.type === 'path' && e.tool === 'eraser')) p = Object.assign(p || {}, { alpha: patch.alpha });
  if (!p || !Object.keys(p).length) return;
  const n = gdClone(e, p);
  if (Object.keys(p).some(k => e[k] !== n[k])) gdCommit(gd.els.map(x => x.id === e.id ? n : x));
}
function gdBuildPalette() {
  const pal = document.getElementById('gd-palette');
  if (pal.__built) return;
  pal.__built = true;
  let h = '';
  for (let s = 0; s < 5; s++) {
    GD_HUES.forEach(([name, shades]) => {
      const c = shades[s];
      h += `<button type="button" class="gd-sw${gdIsLight(c) ? ' lt' : ''}" role="option" aria-selected="false" data-c="${c}" style="--c:${c}" aria-label="${name} ${GD_SHADES[s]} ${c}" title="${name} · ${GD_SHADES[s]}"><svg class="gd-i"><use href="#gdi-check"/></svg></button>`;
    });
  }
  pal.innerHTML = h;
}
function gdColorsUi() {
  const cur = gd[gd.target];
  const set = (id, c) => { const el = document.getElementById(id); if (el) el.style.background = c; };
  set('gd-sc-sw', gd.stroke); set('gd-fc-sw', gd.fill);
  const hex = document.getElementById('gd-hex');
  if (hex && document.activeElement !== hex) { hex.value = cur.toUpperCase(); hex.classList.remove('bad'); hex.removeAttribute('aria-invalid'); }
  const pk = document.getElementById('gd-picker'); if (pk) pk.value = cur;
  document.querySelectorAll('#gd-palette .gd-sw, #gd-recent .gd-sw').forEach(b => {
    const on = b.dataset.c === cur; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  document.querySelectorAll('.gd-target').forEach(b => b.setAttribute('aria-checked', b.dataset.target === gd.target ? 'true' : 'false'));
}
function gdRecentUi() {
  const r = document.getElementById('gd-recent'); if (!r) return;
  r.innerHTML = gd.recent.map(c => `<button type="button" class="gd-sw${gdIsLight(c) ? ' lt' : ''}" data-c="${c}" style="--c:${c}" aria-label="لون حديث ${c}" title="${c}"><svg class="gd-i"><use href="#gdi-check"/></svg></button>`).join('');
  gdColorsUi();
}
function gdTargetsUi() {
  const t = gd.tool, e = gdSelEl();
  let allow = ['stroke'];
  if (t === 'fill') allow = ['fill'];
  else if (GD_SHAPES[t] && !(t === 'line' || t === 'arrow')) allow = gd.mode === 'stroke' ? ['stroke'] : gd.mode === 'fill' ? ['fill'] : ['stroke', 'fill'];
  else if (t === 'eyedrop') allow = ['stroke', 'fill'];
  else if (t === 'select' && e) allow = e.type === 'shape' && !gdIsOpenShape(e) ? (e.mode === 'stroke' ? ['stroke'] : e.mode === 'fill' ? ['fill'] : ['stroke', 'fill']) : e.type === 'fill' ? [] : ['stroke'];
  const wrap = document.querySelector('.gd-targets');
  if (allow.length && !allow.includes(gd.target)) gd.target = allow[0];
  document.getElementById('gd-t-stroke').hidden = !allow.includes('stroke');
  document.getElementById('gd-t-fill').hidden = !allow.includes('fill');
  wrap.classList.toggle('one', allow.length < 2);
  wrap.hidden = !allow.length;
  const closed = GD_SHAPES[t] && !(t === 'line' || t === 'arrow') || (t === 'select' && e && e.type === 'shape' && !gdIsOpenShape(e));
  document.getElementById('gd-t-stroke-l').textContent = closed ? 'الحدود' : 'اللون';
  gdColorsUi();
}

// ---------- الأدوات والإعدادات ----------
function gdSetTool(t) {
  if (!GD_TOOLS[t]) return;
  gdTextCommit();
  if (gd.ptr) gdAbortPtr();
  if (gd.tool !== t) gd.prevTool = gd.tool;
  gd.tool = t;
  if (t !== 'select') gd.sel = null;
  if (t === 'fill') gd.target = 'fill';
  else if (!(GD_SHAPES[t] && t !== 'line' && t !== 'arrow') && t !== 'eyedrop' && t !== 'select') gd.target = 'stroke';
  document.querySelectorAll('.gd-tool').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t ? 'true' : 'false'));
  const fr = gd.dom.frame;
  if (fr) { fr.className = fr.className.replace(/\bt-\w+/g, '').trim() + ' t-' + t; }
  gdSettingsVis(); gdSyncControls(); gdSelUi(); gdTargetsUi(); gdPreview();
  gd.dirtyL = true; gdSched();
}
function gdSettingsVis() {
  const t = gd.tool, root = document.getElementById('gd-settings');
  root.querySelectorAll('[data-for]').forEach(el => { el.hidden = !el.dataset.for.split(/\s+/).includes(t); });
  root.querySelectorAll('[data-hide-for]').forEach(el => { el.hidden = el.dataset.hideFor.split(/\s+/).includes(t); });
  root.querySelectorAll('[data-only-for]').forEach(el => { el.hidden = !el.dataset.onlyFor.split(/\s+/).includes(t); });
}
function gdSyncControls() {
  const set = (id, v, o, fmt) => { const el = document.getElementById(id); if (el) el.value = v; const out = document.getElementById(o); if (out) out.textContent = fmt ? fmt(v) : v; };
  const t = gd.tool, sz = gd.sizes[t] != null ? gd.sizes[t] : 3;
  set('gd-size', sz, 'gd-size-o'); set('draw-size-range', sz);
  set('gd-sw', gd.sw, 'gd-sw-o'); set('gd-alpha', Math.round(gd.alpha * 100), 'gd-alpha-o', v => v + '%');
  set('gd-tol', gd.tol, 'gd-tol-o'); set('gd-sides', gd.sides, 'gd-sides-o'); set('gd-tsize', gd.tsize, 'gd-tsize-o');
  document.getElementById('gd-ratio').checked = gd.ratio;
  document.querySelectorAll('#gd-mode button').forEach(b => b.setAttribute('aria-checked', b.dataset.mode === gd.mode ? 'true' : 'false'));
  document.querySelectorAll('.gd-presets .gd-chip').forEach(b => b.classList.toggle('on', +b.dataset.esize === sz));
  gdColorsUi();
}
function gdSelUi() {
  const has = gd.sel != null && !!gdSelEl();
  const d = document.getElementById('gd-sel-del'), n = document.getElementById('gd-sel-none');
  if (d) d.disabled = !has; if (n) n.disabled = !has;
}
function gdDeleteSel() {
  const e = gdSelEl(); if (!e) return;
  gdCommit(gd.els.filter(x => x.id !== e.id));
}
function gdNudge(dx, dy) {
  const e = gdSelEl(); if (!e || e.type === 'fill') return;
  gdCommit(gd.els.map(x => x.id === e.id ? gdTranslate(x, dx, dy) : x));
}
function gdPreview() {
  const cv = document.getElementById('gd-prev'); if (!cv) return;
  const c = cv.getContext('2d'), t = gd.tool, K = 2;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(K, 0, 0, K, 0, 0);
  const W = cv.width / K, H = cv.height / K;
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
  const info = [];
  if (GD_FREE[t]) {
    const sz = gd.sizes[t];
    if (t === 'eraser') {
      c.fillStyle = '#e9e4f7'; c.fillRect(0, 0, W, H);
      c.beginPath(); c.arc(W / 2, H / 2, Math.min(sz / 2, H), 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#7C3AED'; c.lineWidth = 1.2; c.setLineDash([3, 3]); c.stroke();
    } else {
      const pts = []; for (let i = 0; i <= 24; i++) { const x = 12 + i * (W - 24) / 24; pts.push([x, H / 2 + Math.sin(i / 24 * Math.PI * 2) * Math.min(H / 3, 9)]); }
      gdDrawEl(c, { type: 'path', tool: t, color: gd.stroke, size: sz, alpha: gd.alpha, seed: 7, pts }, K);
    }
    info.push(sz + 'px');
  } else if (GD_SHAPES[t]) {
    const a = { x: W / 2 - 24, y: H / 2 - 12 }, b = { x: W / 2 + 24, y: H / 2 + 12 };
    const e = Object.assign({ id: 0, type: 'shape', kind: t, mode: gd.mode, stroke: gd.stroke, fill: gd.fill, sw: Math.min(gd.sw, 10), alpha: gd.alpha, sides: gd.sides }, gdShapeGeom(t, a, b, t === 'triangle' || t === 'star' || t === 'polygon' || gd.ratio));
    gdDrawShape(c, e); info.push(gd.sw + 'px');
  } else if (t === 'text') {
    gdDrawText(c, { type: 'text', text: 'أب Aa', x: W / 2 - 34, y: H / 2 - Math.min(gd.tsize, 28) * 0.62, size: Math.min(gd.tsize, 28), color: gd.stroke, alpha: gd.alpha }); info.push(gd.tsize + 'px');
  } else if (t === 'fill') {
    c.fillStyle = gd.fill; c.globalAlpha = gd.alpha; c.fillRect(W / 2 - 40, H / 2 - 12, 80, 24); info.push('تسامح ' + gd.tol);
  } else {
    c.fillStyle = gd[gd.target]; c.beginPath(); c.arc(W / 2, H / 2, 12, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  info.push(Math.round(gd.alpha * 100) + '%');
  document.getElementById('gd-prev-name').textContent = GD_TOOLS[t];
  document.getElementById('gd-prev-info').textContent = info.join(' · ');
}
function gdSavePng() {
  gdTextCommit();
  const K = 2, c = document.createElement('canvas');
  c.width = GD.W * K; c.height = GD.H * K;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
  x.setTransform(K, 0, 0, K, 0, 0);
  gdPaintScene(x, gd.els, K, null);
  const name = 'draw-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + '.png';
  const dl = (href, revoke) => { const a = document.createElement('a'); a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove(); if (revoke) setTimeout(() => URL.revokeObjectURL(href), 4000); };
  if (c.toBlob) c.toBlob(b => { if (b) dl(URL.createObjectURL(b), true); }, 'image/png'); else dl(c.toDataURL('image/png'), false);
}

// ---------- الربط/التفكيك ----------
function gdBindControls(sig) {
  const $ = (id) => document.getElementById(id);
  const on = (el, ev, fn, opt) => el && el.addEventListener(ev, fn, Object.assign({ signal: sig }, opt || {}));
  on($('draw-toolbar'), 'click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool) gdSetTool(b.dataset.tool);
    else if (b.id === 'draw-btn-undo') gdUndo(); else if (b.id === 'draw-btn-redo') gdRedo();
    else if (b.id === 'gd-clear') drawClearCanvas(); else if (b.id === 'gd-save') gdSavePng();
  });
  on($('gd-undo-s'), 'click', gdUndo); on($('gd-redo-s'), 'click', gdRedo);
  on($('gd-zout'), 'click', () => gdZoomBy(1 / 1.25)); on($('gd-zin'), 'click', () => gdZoomBy(1.25));
  on($('gd-zpct'), 'click', gdZoomReset); on($('gd-expand'), 'click', gdToggleWide);
  on($('gd-guess-head'), 'click', () => { const g = $('gd-guess'), c = g.classList.toggle('collapsed'); $('gd-guess-head').setAttribute('aria-expanded', c ? 'false' : 'true'); });
  const rng = (id, fn) => on($(id), 'input', (e) => { fn(+e.target.value); gdSyncControls(); gdPreview(); });
  rng('gd-size', v => { gd.sizes[gd.tool] = v; });
  rng('gd-sw', v => { gd.sw = v; if (gd.tool === 'select') gdApplySel({ sw: v }); });
  rng('gd-alpha', v => { gd.alpha = v / 100; if (gd.tool === 'select') gdApplySel({ alpha: gd.alpha }); });
  rng('gd-tol', v => { gd.tol = v; }); rng('gd-sides', v => { gd.sides = v; }); rng('gd-tsize', v => { gd.tsize = v; });
  on($('gd-ratio'), 'change', (e) => { gd.ratio = e.target.checked; gdPreview(); });
  on($('gd-mode'), 'click', (e) => { const b = e.target.closest('button'); if (!b) return; gd.mode = b.dataset.mode; gdSyncControls(); gdTargetsUi(); gdPreview(); });
  on(document.querySelector('.gd-presets'), 'click', (e) => { const b = e.target.closest('[data-esize]'); if (!b) return; gd.sizes.eraser = +b.dataset.esize; gdSyncControls(); gdPreview(); });
  on($('gd-sel-del'), 'click', gdDeleteSel); on($('gd-sel-none'), 'click', () => { gd.sel = null; gdSelUi(); gdTargetsUi(); gd.dirtyL = true; gdSched(); });
  document.querySelectorAll('.gd-target').forEach(b => on(b, 'click', () => { gd.target = b.dataset.target; gdColorsUi(); gdPreview(); }));
  const colorClick = (e) => { const b = e.target.closest('.gd-sw'); if (b) gdSetColor(b.dataset.c, true); };
  on($('gd-palette'), 'click', colorClick); on($('gd-recent'), 'click', colorClick);
  on($('gd-picker'), 'input', (e) => gdSetColor(e.target.value, false));
  on($('gd-picker'), 'change', (e) => gdRemember(e.target.value));
  const hex = $('gd-hex');
  on(hex, 'input', () => {
    const v = gdHex(hex.value);
    hex.classList.toggle('bad', !v && hex.value.trim() !== ''); if (!v) hex.setAttribute('aria-invalid', 'true'); else hex.removeAttribute('aria-invalid');
    if (v) gdSetColor(v, false);
  });
  on(hex, 'keydown', (e) => { if (e.key === 'Enter') { const v = gdHex(hex.value); if (v) { gdSetColor(v, true); hex.blur(); } } });
  on(hex, 'blur', () => { const v = gdHex(hex.value); if (v) gdRemember(v); gdColorsUi(); });
  const cv = gd.cv.live;
  on(cv, 'pointerdown', gdOnDown); on(cv, 'pointermove', gdOnMove); on(cv, 'pointerup', gdOnUp);
  on(cv, 'pointercancel', gdOnCancel); on(cv, 'pointerleave', gdOnLeave); on(cv, 'lostpointercapture', gdOnLostCapture);
  on(cv, 'dblclick', gdOnDbl); on(cv, 'contextmenu', (e) => e.preventDefault());
  on(gd.dom.scroll, 'wheel', gdOnWheel, { passive: false });
  on(window, 'blur', () => { if (gd.ptr) gdEnd(null, true); });
  on(document, 'keydown', gdOnKey);
}
function gdOnKey(e) {
  if (drawGameStatus !== 'active' || !gd.bound) return;
  const m = document.getElementById('gd-modal'); if (m && !m.hidden) return;
  const t = e.target, tag = t && t.tagName;
  if (tag === 'TEXTAREA' || (tag === 'INPUT' && !/^(range|checkbox|color|button)$/.test(t.type)) || (t && t.isContentEditable)) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod) {
    if (e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? gdRedo() : gdUndo(); }
    else if (e.code === 'KeyY') { e.preventDefault(); gdRedo(); }
    return;
  }
  if (e.altKey) return;
  const k = e.key;
  if (k === 'Delete' || k === 'Backspace') { if (gd.sel != null) { e.preventDefault(); gdDeleteSel(); } return; }
  if (k === 'Escape') { if (gd.ptr) gdAbortPtr(); else if (gd.sel != null) { gd.sel = null; gdSelUi(); gdTargetsUi(); gd.dirtyL = true; gdSched(); } return; }
  if (/^Arrow/.test(k) && gd.sel != null && tag !== 'INPUT') {
    e.preventDefault(); const s = e.shiftKey ? 10 : 1;
    gdNudge(k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0, k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0); return;
  }
  if (k === '[' || k === ']') { const tl = gd.tool; if (gd.sizes[tl] != null) { gd.sizes[tl] = gdClamp(gd.sizes[tl] + (k === ']' ? 2 : -2), 1, 80); gdSyncControls(); gdPreview(); } return; }
  if (k === '+' || k === '=') { gdZoomBy(1.25); return; }
  if (k === '-' || k === '_') { gdZoomBy(1 / 1.25); return; }
  if (k === '0') { gdZoomReset(); return; }
  if (!e.shiftKey && GD_KEYS[e.code]) { e.preventDefault(); gdSetTool(GD_KEYS[e.code]); }
}
// تغيّر كثافة الشاشة (نقل النافذة بين شاشتين/تكبير المتصفح) لا يغيّر حجم العنصر فلا يطلق ResizeObserver — نراقبه صراحةً
function gdWatchDpr(sig) {
  if (!window.matchMedia || sig.aborted) return;
  const mq = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
  mq.addEventListener('change', () => { if (!gd.bound) return; gdApplySize(); gdWatchDpr(sig); }, { once: true, signal: sig });
}
function gdMount() {
  if (gd.bound) { gdApplySize(); gdFullRender(); return; }
  const $ = (id) => document.getElementById(id);
  gd.dom = { app: $('gd-app'), scroll: $('gd-scroll'), frame: $('gd-frame'), zpct: $('gd-zpct') };
  gd.cv = { base: $('gd-base'), live: $('gd-live') };
  gd.ctx = { base: gd.cv.base.getContext('2d'), live: gd.cv.live.getContext('2d') };
  try { gd.recent = (JSON.parse(localStorage.getItem('gd_recent_v1') || '[]') || []).map(gdHex).filter(Boolean).slice(0, 8); } catch (_) { gd.recent = []; }
  gd.ac = new AbortController();
  gd.bound = true;
  gdBuildPalette();
  gdBindControls(gd.ac.signal);
  gdWatchDpr(gd.ac.signal);
  if (window.ResizeObserver) {
    let pend = 0;
    gd.ro = new ResizeObserver(() => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; gdApplySize(); }); });
    gd.ro.observe(gd.dom.scroll);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { gd.fontGen++; gd.dirtyB = gd.dirtyL = true; gdSched(); }).catch(() => {});
  gdRecentUi();
  gdApplySize();
  gdSetTool(gd.tool);
  gdHistBtns();
  gdFullRender();
}
function gdUnmount() {
  if (!gd.bound) return;
  gdTextCancel();
  if (gd.ptr) gdEnd(null, false);
  gd.pointers.clear(); gd.pinch = null;
  if (gd.ac) gd.ac.abort();
  if (gd.ro) { gd.ro.disconnect(); gd.ro = null; }
  if (gd.raf) { cancelAnimationFrame(gd.raf); gd.raf = 0; }
  const m = document.getElementById('gd-modal'); if (m && !m.hidden) { m.hidden = true; gdModalCb = null; }
  gd.bound = false;
}
// يُستدعى من show(page): تركيب المحرك عند دخول لوحة الرسم وتفكيكه (مؤقّتات/مستمعات) عند الخروج
function drawOnShow(page) {
  if (page === 'draw') { gdMount(); }
  else {
    gdUnmount();
    if (drawConnTimer) { clearTimeout(drawConnTimer); drawConnTimer = null; }
    if (page !== 'draw-winner' && drawWinTimer) { clearTimeout(drawWinTimer); drawWinTimer = null; }
  }
}

// ---- واجهات قديمة باقية للتوافق ----
function drawSetTool(t) { if (gd.bound) gdSetTool(t); else gd.tool = t; }
function drawUndo() { gdUndo(); }
function drawRedo() { gdRedo(); }
function drawClearCanvas() {
  if (!gd.els.length) return;
  gdConfirm('مسح اللوحة', 'سيتم مسح كل الرسم. يمكنك التراجع عن المسح بعدها.', 'مسح الكل', () => gdCommit([]));
}
