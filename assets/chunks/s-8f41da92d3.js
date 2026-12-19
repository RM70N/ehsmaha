
// event100/current = { status: null|'announcing'|'registration'|'active'|'finished',
//   msg1, duration1, announceStartedAt, msg2, duration2, regStartedAt, roundMinutes,
//   roundStartedAt, authorityUid, launchedByUid, winnerStreamerUid (اللي فاز، uniqueIdLower) }
// event100/current/streamers/{uniqueIdLower} = { uniqueId, nickname, keyword, color, colorName }
// event100/current/grid/state = { cells: { "0": "uniqueIdLower", ... } } — خريطة (مو مصفوفة)
//   حتى يقدر أي عميل يحدّث خلية وحدة عبر dot-path بدون قراءة/كتابة كامل الشبكة.
// event100/current/participants/{uniqueIdLower} = { uniqueId, nickname, streamerUniqueId }
//   أي متابع كتب لون واحد على الأقل — أساس توزيع المكافآت بعد النهاية.
const EVENT100_GRID_SIZE = 128;
const EVENT100_TOTAL_CELLS = EVENT100_GRID_SIZE * EVENT100_GRID_SIZE;
const EVENT100_MAX_STREAMERS = 16;
const EVENT100_COLOR_WORDS = [
  { name: 'أحمر', hex: '#ef4444' }, { name: 'أزرق', hex: '#3b82f6' }, { name: 'أصفر', hex: '#eab308' },
  { name: 'أخضر', hex: '#22c55e' }, { name: 'برتقالي', hex: '#f97316' }, { name: 'بنفسجي', hex: '#a855f7' },
  { name: 'أبيض', hex: '#e5e7eb' }, { name: 'أسود', hex: '#111827' }, { name: 'ذهبي', hex: '#f59e0b' },
  { name: 'فضي', hex: '#9ca3af' }, { name: 'رمادي', hex: '#6b7280' }, { name: 'وردي', hex: '#ec4899' },
  { name: 'سماوي', hex: '#06b6d4' }, { name: 'تركوازي', hex: '#14b8a6' }, { name: 'كحلي', hex: '#1e3a8a' },
  { name: 'بني', hex: '#78350f' }
];
const EVENT100_PAINT_COOLDOWN_MS = 1500; // حد أدنى بين محاولتين تلوين لنفس المتابع

let event100Doc = null;           // آخر لقطة من event100/current
let event100GridCells = {};       // آخر لقطة من event100/current/grid/state.cells
let event100StreamersCache = {};  // uniqueIdLower -> {uniqueId, nickname, keyword, color, colorName}
let event100Unsub = null;
let event100GridUnsub = null;
let event100AnnounceInterval = null;
let event100RegInterval = null;
let event100RoundInterval = null;
let event100MyStreamerLower = null; // لو أنا مسجّل كستريمر بهذي الفعالية، يوزري بالتيكتوك (lowercase)
let event100Ws = null;
let event100PaintCooldowns = {}; // uniqueIdLower -> آخر وقت حاول يلوّن (Date.now())
let event100BootedOnce = false;

function event100Boot() {
  if (!fb || event100BootedOnce) return;
  event100BootedOnce = true;
  event100Unsub = fb.onSnapshot(fb.doc(fb.db, 'event100', 'current'), (snap) => {
    event100Doc = snap.exists() ? snap.data() : null;
    event100Render();
  }, (err) => { /* best-effort */ });
}

// ==================== OWNER ADMIN PANEL ====================
function event100AdminRenderPanel() {
  if (!event100Doc || !event100Doc.status || event100Doc.status === 'finished') {
    event100ShowIdle();
  } else {
    event100ShowRunning();
  }
}

function event100ShowIdle() {
  document.getElementById('event100-body-idle').style.display = 'block';
  document.getElementById('event100-body-form').style.display = 'none';
  document.getElementById('event100-body-running').style.display = 'none';
}

function event100OpenLaunchForm() {
  document.getElementById('event100-body-idle').style.display = 'none';
  document.getElementById('event100-body-form').style.display = 'block';
  document.getElementById('event100-body-running').style.display = 'none';
}

function event100ShowRunning() {
  if (!event100Doc) { event100ShowIdle(); return; } // حماية إضافية — لا تفترض وجود event100Doc أبداً
  document.getElementById('event100-body-idle').style.display = 'none';
  document.getElementById('event100-body-form').style.display = 'none';
  document.getElementById('event100-body-running').style.display = 'block';
  const badge = document.getElementById('event100-status-badge');
  const statusLabels = { announcing: '📢 مرحلة الإعلان', registration: '📝 مرحلة التسجيل', active: '🎨 الراوند شغّال' };
  badge.textContent = statusLabels[event100Doc.status] || event100Doc.status;
  const list = document.getElementById('event100-streamers-list');
  const rows = Object.values(event100StreamersCache);
  if (!rows.length) { list.innerHTML = '<div class="owner-empty">ولا ستريمر سجّل بعد</div>'; return; }
  list.innerHTML = rows.map(s => {
    const count = event100CountCellsFor(s.uniqueId.toLowerCase());
    return `<div class="rounds-row"><div class="rounds-row-top"><div class="rounds-row-name">${ownerEscape(s.nickname)} (${ownerEscape(s.colorName)})</div></div><div class="rounds-row-sub">مربعات: ${count}</div></div>`;
  }).join('');
}

async function event100Launch() {
  const msg1 = document.getElementById('event100-msg1').value.trim();
  const duration1 = parseInt(document.getElementById('event100-duration1').value);
  const msg2 = document.getElementById('event100-msg2').value.trim();
  const duration2 = parseInt(document.getElementById('event100-duration2').value);
  const roundMinutes = parseInt(document.getElementById('event100-roundminutes').value);
  const statusEl = document.getElementById('event100-form-status');
  if (!msg1 || !msg2 || isNaN(duration1) || duration1 < 5 || isNaN(duration2) || duration2 < 10 || isNaN(roundMinutes) || roundMinutes < 1) {
    statusEl.className = 'status-msg err'; statusEl.textContent = '⚠️ لازم تعبّي كل الحقول بقيم صحيحة'; return;
  }
  try {
    // نظّف أي بقايا من فعالية سابقة (ستريمرز/شبكة/مشاركين) قبل البدء من جديد
    await event100ClearSubcollections();
    const nowMs = Date.now();
    await fb.setDoc(fb.doc(fb.db, 'event100', 'current'), {
      status: 'announcing', msg1, duration1, announceStartedAt: fb.serverTimestamp(),
      msg2, duration2, regStartedAt: null, roundMinutes, roundStartedAt: null,
      authorityUid: currentUser.uid, launchedByUid: currentUser.uid, winnerStreamerLower: null
    });
    toast('🚀 تم إطلاق الفعالية');

    // لا ننتظر رجوع onSnapshot (قد يتأخر أو يتعلّق بـ serverTimestamp لسا ما
    // استقر) — نعبّي event100Doc محلياً بنفس القيم اللي كتبناها *قبل* أي رندر،
    // بدل الاعتماد حصراً على صدى الكتابة. الـonSnapshot يبقى شغّال ويحدّث
    // event100Doc بشكل طبيعي لبقية الجلسة (بما فيها العدّاد الحقيقي).
    event100Doc = {
      status: 'announcing', msg1, duration1, announceStartedAt: { toMillis: () => nowMs },
      msg2, duration2, regStartedAt: null, roundMinutes, roundStartedAt: null,
      authorityUid: currentUser.uid, launchedByUid: currentUser.uid, winnerStreamerLower: null
    };
    event100Render(); // يشغّل هذا كل من شاشة التوسيط وevent100ShowRunning (عبر event100AdminRenderPanel)
  } catch (err) {
    statusEl.className = 'status-msg err'; statusEl.textContent = '⚠️ تعذّر الإطلاق: ' + err.message;
  }
}

async function event100ClearSubcollections() {
  const streamersSnap = await fb.getDocs(fb.collection(fb.db, 'event100', 'current', 'streamers'));
  for (const d of streamersSnap.docs) await fb.deleteDoc(d.ref).catch(() => {});
  const participantsSnap = await fb.getDocs(fb.collection(fb.db, 'event100', 'current', 'participants'));
  for (const d of participantsSnap.docs) await fb.deleteDoc(d.ref).catch(() => {});
  await fb.setDoc(fb.doc(fb.db, 'event100', 'current', 'grid', 'state'), { cells: {} }).catch(() => {});
}

async function event100Cancel() {
  if (!confirm('تبي تلغي الفعالية الحالية؟')) return;
  try {
    await fb.updateDoc(fb.doc(fb.db, 'event100', 'current'), { status: 'finished' });
    toast('✅ تم إلغاء الفعالية');
  } catch (err) { toast('⚠️ تعذّر الإلغاء: ' + err.message); }
}

function event100CountCellsFor(uniqueIdLower) {
  let n = 0;
  Object.values(event100GridCells).forEach(owner => { if (owner === uniqueIdLower) n++; });
  return n;
}

// ==================== GLOBAL TAKEOVER RENDER DISPATCHER ====================
// يُستدعى من مستمع event100/current — يقرر أي فيز يظهر لكل مستخدمي الموقع.
// استثناء واحد: المالك نفسه طول ما لوحته مفتوحة ما يشوف شاشة التوسيط إطلاقاً
// (يبقى شايف لوحة المالك كاملة ويقدر يتحكم بالفعالية وهي شغّالة) — لكن
// العدّادات/المستمعات تفضل شغّالة بالخلفية بنفس الوقت (المالك يبقى "المسؤول"
// عن نقل المراحل تلقائياً حتى وهو بلوحته).
function event100Render() {
  const ownerPanelOpen = isOwnerAccount() && document.getElementById('owner-modal-overlay').classList.contains('visible');
  if (ownerPanelOpen) event100AdminRenderPanel();

  const overlay = document.getElementById('event100-overlay');
  if (!event100Doc || !event100Doc.status || event100Doc.status === 'finished') {
    overlay.classList.remove('visible');
    event100StopAllIntervals();
    if (event100GridUnsub) { event100GridUnsub(); event100GridUnsub = null; }
    event100DisconnectWs();
    return;
  }

  ['announcing', 'registration', 'active', 'winner'].forEach(p => {
    document.getElementById('event100-phase-' + p).style.display = (p === event100Doc.status || (p === 'winner' && event100Doc.status === 'finished')) ? 'flex' : 'none';
  });
  // يظهر لكل الزوار، إلا المالك طول ما لوحته مفتوحة قدّامه
  overlay.classList.toggle('visible', !ownerPanelOpen);

  if (event100Doc.status === 'announcing') event100RenderAnnouncing();
  else if (event100Doc.status === 'registration') event100RenderRegistration();
  else if (event100Doc.status === 'active') event100RenderActive();
}

function event100StopAllIntervals() {
  if (event100AnnounceInterval) { clearInterval(event100AnnounceInterval); event100AnnounceInterval = null; }
  if (event100RegInterval) { clearInterval(event100RegInterval); event100RegInterval = null; }
  if (event100RoundInterval) { clearInterval(event100RoundInterval); event100RoundInterval = null; }
}

// ==================== PHASE 1: ANNOUNCING ====================
function event100RenderAnnouncing() {
  document.getElementById('event100-announce-msg').textContent = event100Doc.msg1 || '—';
  if (event100AnnounceInterval) return; // مسجّل أصلاً، ما نكرر
  event100AnnounceInterval = setInterval(() => {
    const startedMs = event100Doc.announceStartedAt && event100Doc.announceStartedAt.toMillis ? event100Doc.announceStartedAt.toMillis() : Date.now();
    const remaining = Math.max(0, event100Doc.duration1 - (Date.now() - startedMs) / 1000);
    document.getElementById('event100-announce-countdown').textContent = Math.ceil(remaining);
    if (remaining <= 0) {
      clearInterval(event100AnnounceInterval); event100AnnounceInterval = null;
      // فقط صاحب الصلاحية (المالك) يكتب الانتقال — بقية العملاء يكتفون بالعرض،
      // ولو أكثر من عميل مالك مفتوح بنفس اللحظة فالكتابة المكررة غير ضارة
      // (idempotent: نفس القيم تقريباً).
      if (isOwnerAccount()) event100AdvanceToRegistration();
    }
  }, 200);
}

async function event100AdvanceToRegistration() {
  try {
    await fb.updateDoc(fb.doc(fb.db, 'event100', 'current'), { status: 'registration', regStartedAt: fb.serverTimestamp() });
  } catch (err) { /* best-effort */ }
}

// ==================== PHASE 2: REGISTRATION ====================
let event100StreamersUnsub = null;

function event100RenderRegistration() {
  document.getElementById('event100-reg-msg').textContent = event100Doc.msg2 || '—';

  if (!event100StreamersUnsub) {
    event100StreamersUnsub = fb.onSnapshot(fb.collection(fb.db, 'event100', 'current', 'streamers'), (snap) => {
      event100StreamersCache = {};
      snap.forEach(d => { event100StreamersCache[d.id] = d.data(); });
      const count = Object.keys(event100StreamersCache).length;
      const slotsEl = document.getElementById('event100-reg-slots');
      if (slotsEl) slotsEl.textContent = count + ' / ' + EVENT100_MAX_STREAMERS + ' مسجّلين';
      if (isOwnerAccount() && document.getElementById('event100-body-running').style.display !== 'none') event100ShowRunning();
    }, (err) => { /* best-effort */ });
  }

  if (event100RegInterval) return;
  event100RegInterval = setInterval(() => {
    const startedMs = event100Doc.regStartedAt && event100Doc.regStartedAt.toMillis ? event100Doc.regStartedAt.toMillis() : Date.now();
    const remaining = Math.max(0, event100Doc.duration2 - (Date.now() - startedMs) / 1000);
    document.getElementById('event100-reg-countdown').textContent = Math.ceil(remaining);
    if (remaining <= 0) {
      clearInterval(event100RegInterval); event100RegInterval = null;
      if (isOwnerAccount()) event100AdvanceToActive();
    }
  }, 200);
}

async function event100RegisterStreamer() {
  const userRaw = document.getElementById('event100-reg-user').value.trim().replace(/^@/, '');
  const keyword = document.getElementById('event100-reg-kw').value.trim();
  const statusEl = document.getElementById('event100-reg-status');
  if (!userRaw || !keyword) { statusEl.textContent = '⚠️ لازم تعبّي كل الحقول'; return; }

  const count = Object.keys(event100StreamersCache).length;
  if (count >= EVENT100_MAX_STREAMERS) { statusEl.textContent = '⚠️ اكتمل عدد الستريمرز (' + EVENT100_MAX_STREAMERS + ')'; return; }

  const uniqueIdLower = userRaw.toLowerCase();
  if (event100StreamersCache[uniqueIdLower]) { statusEl.textContent = '⚠️ هذا اليوزر مسجّل بالفعل'; return; }

  // لون ثابت لكل ستريمر — أول لون غير مستخدم من القائمة
  const usedColors = new Set(Object.values(event100StreamersCache).map(s => s.colorName));
  const available = EVENT100_COLOR_WORDS.find(c => !usedColors.has(c.name));
  if (!available) { statusEl.textContent = '⚠️ ما فيه ألوان متاحة'; return; }

  try {
    await fb.setDoc(fb.doc(fb.db, 'event100', 'current', 'streamers', uniqueIdLower), {
      uniqueId: userRaw, nickname: userRaw, keyword, colorName: available.name, colorHex: available.hex,
      registeredAt: fb.serverTimestamp()
    });
    event100MyStreamerLower = uniqueIdLower;
    statusEl.className = 'status-msg ok';
    statusEl.textContent = '✅ تسجّلت بنجاح! دولتك اللونية: ' + available.name;
    toast('✅ تم التسجيل بلون ' + available.name);
  } catch (err) {
    statusEl.textContent = '⚠️ تعذّر التسجيل: ' + err.message;
  }
}

async function event100AdvanceToActive() {
  try {
    // وزّع الخلايا عشوائياً على الستريمرز المسجّلين (يكتبها فقط أول من يصل هنا،
    // idempotent تقريباً — لو صار سباق نادر، آخر كتابة تفوز، بدون ضرر فعلي).
    const streamersSnap = await fb.getDocs(fb.collection(fb.db, 'event100', 'current', 'streamers'));
    const streamers = [];
    streamersSnap.forEach(d => streamers.push(d.id));
    if (!streamers.length) {
      await fb.updateDoc(fb.doc(fb.db, 'event100', 'current'), { status: 'finished' });
      return;
    }
    const cells = {};
    for (let i = 0; i < EVENT100_TOTAL_CELLS; i++) {
      cells[i] = streamers[Math.floor(Math.random() * streamers.length)];
    }
    await fb.setDoc(fb.doc(fb.db, 'event100', 'current', 'grid', 'state'), { cells });
    await fb.updateDoc(fb.doc(fb.db, 'event100', 'current'), { status: 'active', roundStartedAt: fb.serverTimestamp() });
  } catch (err) { /* best-effort */ }
}

// ==================== PHASE 3: ACTIVE (شبكة التلوين + الاتصال بالتيكتوك) ====================
let event100ActiveBooted = false;

function event100RenderActive() {
  // لازم يكون event100StreamersCache معبّى حتى لو هذا العميل ما مرّ بمرحلة
  // التسجيل مباشرة (مثلاً المالك يفتح اللوحة أول مرة والفعالية أصلاً بمرحلة
  // "active") — نفس مستمع event100RenderRegistration، مسموح يشتغل من هنا كمان.
  if (!event100StreamersUnsub) {
    event100StreamersUnsub = fb.onSnapshot(fb.collection(fb.db, 'event100', 'current', 'streamers'), (snap) => {
      event100StreamersCache = {};
      snap.forEach(d => { event100StreamersCache[d.id] = d.data(); });
      if (isOwnerAccount() && document.getElementById('event100-body-running').style.display !== 'none') event100ShowRunning();
    }, (err) => { /* best-effort */ });
  }

  // كل ستريمر مسجّل يتصل بشات نفسه تلقائياً أول ما تبدأ المرحلة الفعلية —
  // فقط لو هذا المتصفح هو نفسه اللي سجّل ذاك الستريمر (event100MyStreamerLower).
  if (!event100ActiveBooted) {
    event100ActiveBooted = true;
    if (event100MyStreamerLower && event100StreamersCache[event100MyStreamerLower]) {
      event100ConnectMyStreamerTikTok();
    }
  }

  if (!event100GridUnsub) {
    event100GridUnsub = fb.onSnapshot(fb.doc(fb.db, 'event100', 'current', 'grid', 'state'), (snap) => {
      event100GridCells = snap.exists() ? (snap.data().cells || {}) : {};
      event100DrawGrid();
      event100RenderStreamersBar();
      if (isOwnerAccount() && document.getElementById('event100-body-running').style.display !== 'none') event100ShowRunning();
    }, (err) => { /* best-effort */ });
  }

  if (event100RoundInterval) return;
  event100RoundInterval = setInterval(() => {
    const startedMs = event100Doc.roundStartedAt && event100Doc.roundStartedAt.toMillis ? event100Doc.roundStartedAt.toMillis() : Date.now();
    const totalSecs = event100Doc.roundMinutes * 60;
    const remaining = Math.max(0, totalSecs - (Date.now() - startedMs) / 1000);
    const mm = Math.floor(remaining / 60).toString().padStart(2, '0');
    const ss = Math.floor(remaining % 60).toString().padStart(2, '0');
    const timerEl = document.getElementById('event100-round-timer');
    if (timerEl) timerEl.textContent = mm + ':' + ss;
    if (remaining <= 0) {
      clearInterval(event100RoundInterval); event100RoundInterval = null;
      if (isOwnerAccount()) event100FinishRound();
    }
  }, 200);
}

function event100RenderStreamersBar() {
  const bar = document.getElementById('event100-streamers-bar');
  if (!bar) return;
  const rows = Object.entries(event100StreamersCache).map(([lower, s]) => ({ ...s, lower, count: event100CountCellsFor(lower) }));
  rows.sort((a, b) => b.count - a.count);
  bar.innerHTML = rows.map(s => `
    <div class="event100-streamer-chip">
      <span class="event100-streamer-dot" style="background:${s.colorHex}"></span>
      ${ownerEscape(s.nickname)} — ${s.count}
    </div>
  `).join('');
}

function event100DrawGrid() {
  const canvas = document.getElementById('event100-grid-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const cellPx = canvas.width / EVENT100_GRID_SIZE;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < EVENT100_TOTAL_CELLS; i++) {
    const owner = event100GridCells[i];
    const x = (i % EVENT100_GRID_SIZE) * cellPx;
    const y = Math.floor(i / EVENT100_GRID_SIZE) * cellPx;
    const streamer = owner ? event100StreamersCache[owner] : null;
    ctx.fillStyle = streamer ? streamer.colorHex : '#1c1c2e';
    ctx.fillRect(x, y, cellPx, cellPx);
  }
}

// ==================== TIKTOK CONNECTION (لكل ستريمر مسجّل، يربط شاته هو فقط) ====================
function event100ConnectMyStreamerTikTok() {
  const me = event100StreamersCache[event100MyStreamerLower];
  if (!me) return;
  const apiKey = localStorage.getItem('event100_my_apikey') || me.apiKey;
  if (event100Ws) { try { event100Ws.close(1000); } catch (e) {} event100Ws = null; }

  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const event100WsStatus = tiktokGameBridgeStatusHandler(null, me.uniqueId, toast);
  let event100WsSock = null;
  event100WsSock = event100Ws = tiktokOpenWS(me.uniqueId, '',
    (data) => {
      if (data && data.type === 'bridge_status') { event100WsStatus(data); return; }
      event100HandleChatEvent(data, me);
    },
    () => { toast('✅ متصل بشات @' + me.uniqueId + ' — جاهز للتلوين!'); },
    (e) => {
      if (!event100WsSock || event100Ws !== event100WsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      if (event100Doc && event100Doc.status === 'active') {
        setTimeout(() => { if (event100Doc && event100Doc.status === 'active') event100ConnectMyStreamerTikTok(); }, 5000);
      }
    });
  if (!event100WsSock) { toast('❌ فشل الاتصال بشات ' + me.uniqueId); return; }
}

function event100DisconnectWs() {
  if (event100Ws) { try { event100Ws.close(1000); } catch (e) {} event100Ws = null; }
  event100ActiveBooted = false;
}

function event100HandleChatEvent(data, me) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type !== 'WebcastChatMessage' && type !== 'chat' && type !== 'comment') return;
    const user = extractUser(msg);
    const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
    if (!text) return;
    if (normalize(text) !== normalize(me.colorName)) return; // لازم يكتب اسم لون ستريمره بالضبط
    event100TryPaint(user, me);
  });
}

async function event100TryPaint(user, me) {
  const uniqueIdLower = (user.uniqueId || '').toLowerCase();
  if (!uniqueIdLower) return;
  const now = Date.now();
  const last = event100PaintCooldowns[uniqueIdLower] || 0;
  if (now - last < EVENT100_PAINT_COOLDOWN_MS) return; // حد أدنى بين محاولتين لنفس المتابع
  event100PaintCooldowns[uniqueIdLower] = now;

  // سجّل هذا الشخص كمشارك مستحق للمكافأة (أول مرة بس، best-effort — ما نبلك التلوين لو فشل)
  fb.setDoc(fb.doc(fb.db, 'event100', 'current', 'participants', uniqueIdLower), {
    uniqueId: user.uniqueId, nickname: user.nickname || user.uniqueId, streamerUniqueId: me.uniqueId
  }, { merge: true }).catch(() => {});

  const myLower = event100MyStreamerLower;
  const emptyOrEnemy = [];
  for (let i = 0; i < EVENT100_TOTAL_CELLS; i++) {
    if (event100GridCells[i] !== myLower) emptyOrEnemy.push(i);
  }
  if (!emptyOrEnemy.length) return; // كل الشبكة أصلاً بلونه
  const pick = emptyOrEnemy[Math.floor(Math.random() * emptyOrEnemy.length)];
  try {
    await fb.updateDoc(fb.doc(fb.db, 'event100', 'current', 'grid', 'state'), { ['cells.' + pick]: myLower });
  } catch (err) { /* best-effort */ }
}

// ==================== نهاية الراوند + المكافآت + لقب أقوى ستريمر ====================
async function event100FinishRound() {
  try {
    const gridSnap = await fb.getDoc(fb.doc(fb.db, 'event100', 'current', 'grid', 'state'));
    const cells = gridSnap.exists() ? (gridSnap.data().cells || {}) : {};
    const counts = {};
    Object.values(cells).forEach(owner => { if (owner) counts[owner] = (counts[owner] || 0) + 1; });

    let winnerLower = null, winnerCount = -1;
    Object.entries(counts).forEach(([lower, c]) => { if (c > winnerCount) { winnerCount = c; winnerLower = lower; } });

    await fb.updateDoc(fb.doc(fb.db, 'event100', 'current'), { status: 'finished', winnerStreamerLower: winnerLower });

    if (winnerLower) {
      await event100GrantRewards(winnerLower);
      await event100GrantStrongestStreamerBadge(winnerLower);
    }
  } catch (err) { /* best-effort */ }
}

// يمنح المكافأة لكل مشارك كتب لون واحد على الأقل بالراوند (بما فيهم الستريمر
// الفائز نفسه لو مسجّل بالموقع بنفس يوزره كتيك توك) — دايماً يُسجَّل السجل
// باسم التيكتوك (بدون شرط ربط حساب)، وبمحاولة إضافية best-effort لو وُجد
// حساب موقع بنفس اليوزر (نفس فكرة usernames/{usernameLower}).
async function event100GrantRewards(winnerStreamerLower) {
  const winner = event100StreamersCache[winnerStreamerLower];
  const participantsSnap = await fb.getDocs(fb.collection(fb.db, 'event100', 'current', 'participants'));
  const participants = [];
  participantsSnap.forEach(d => { const data = d.data(); if (data.streamerUniqueId && data.streamerUniqueId.toLowerCase() === winnerStreamerLower) participants.push(data); });

  // الستريمر الفائز نفسه يُعامل كمشارك إضافي مستحق لنفس المكافأة
  const allWinners = [...participants];
  if (winner) allWinners.push({ uniqueId: winner.uniqueId, nickname: winner.nickname });

  for (const p of allWinners) {
    const uniqueIdLower = (p.uniqueId || '').toLowerCase();
    if (!uniqueIdLower) continue;
    try {
      // سجل دائم (يظهر بلوحة المالك حتى لو ما فيه حساب موقع مطابق)
      await fb.setDoc(fb.doc(fb.db, 'event100Rewards', uniqueIdLower + '_' + Date.now()), {
        uniqueId: p.uniqueId, nickname: p.nickname, winnerStreamerUniqueId: winner ? winner.uniqueId : null,
        wins: 5, points: 500, immunities: 5, retries: 3, grantedAt: fb.serverTimestamp()
      });
    } catch (err) { /* best-effort */ }

    // محاولة ربط حساب موقع فعلي بنفس اليوزر (best-effort، بدون ما يوقف بقية المكافآت)
    try {
      const unameSnap = await fb.getDoc(fb.doc(fb.db, 'usernames', uniqueIdLower));
      if (unameSnap.exists()) {
        const uid = unameSnap.data().uid;
        await fb.updateDoc(fb.doc(fb.db, 'users', uid), { onlineWinCount: fb.increment(5), onlinePoints: fb.increment(500) }).catch(() => {});
        const targetStreamerRaw = winner ? winner.uniqueId : uniqueIdLower;
        for (let i = 0; i < 5; i++) await grantImmunity(targetStreamerRaw, p.uniqueId, uid).catch(() => {});
        for (let i = 0; i < 3; i++) await grantRetry(targetStreamerRaw, p.uniqueId, uid).catch(() => {});
      }
    } catch (err) { /* best-effort */ }
  }
}

// لقب "🏆 أقوى ستريمر" — مستند واحد بتاريخ انتهاء صريح (72 ساعة)، نفس أسلوب
// activeImmunities/activeRetries (مستمع حي + خريطة بالذاكرة)، لكن هنا التحقق
// من الصلاحية يصير وقت القراءة (expiresAt > الآن) بدل استهلاك عدد استخدامات.
async function event100GrantStrongestStreamerBadge(winnerStreamerLower) {
  const winner = event100StreamersCache[winnerStreamerLower];
  if (!winner) return;
  try {
    await fb.setDoc(fb.doc(fb.db, 'strongestStreamer', 'current'), {
      uniqueId: winner.uniqueId, uniqueIdLower: winnerStreamerLower,
      nickname: winner.nickname, grantedAt: fb.serverTimestamp(),
      expiresAt: new Date(Date.now() + 72 * 3600000)
    });
  } catch (err) { /* best-effort */ }
}

let strongestStreamerCache = null; // { uniqueIdLower, expiresMs } أو null
let strongestStreamerListenerStarted = false;

function strongestStreamerBoot() {
  if (!fb || strongestStreamerListenerStarted) return;
  strongestStreamerListenerStarted = true;
  fb.onSnapshot(fb.doc(fb.db, 'strongestStreamer', 'current'), (snap) => {
    if (!snap.exists()) { strongestStreamerCache = null; return; }
    const data = snap.data();
    const expiresMs = data.expiresAt && data.expiresAt.toMillis ? data.expiresAt.toMillis() : (data.expiresAt ? new Date(data.expiresAt).getTime() : 0);
    strongestStreamerCache = { uniqueIdLower: data.uniqueIdLower, expiresMs };
  }, (err) => { /* best-effort */ });
}

// يرجع بادئة "🏆 أقوى ستريمر — " لو uniqueId (يوزر الستريمر الحالي بالتيكتوك)
// يطابق الفائز الحالي ولسا ضمن نافذة الـ72 ساعة، وإلا نص فاضي. يُستدعى من كل
// دالة init*Dashboard وقت تعيين اسم الستريمر ('@'+xxxUser) بواجهة كل لعبة.
function strongestStreamerBadgePrefix(uniqueId) {
  if (!strongestStreamerCache || !uniqueId) return '';
  if (strongestStreamerCache.expiresMs < Date.now()) return '';
  if (strongestStreamerCache.uniqueIdLower !== uniqueId.toLowerCase()) return '';
  return '🏆 أقوى ستريمر — ';
}

// ==================== AUTO-UPDATE (تحديث تلقائي بدون ريفرش يدوي) ====================
// يفحص دوري إذا رُفعت نسخة جديدة من index.html على السيرفر (عبر مقارنة
// ETag/Last-Modified برأس HEAD خفيف — بدون تنزيل الملف كامل)، ولو فيه تحديث
// يعيد تحميل الصفحة تلقائياً. الاستثناء الوحيد: لو فيه راوند لعبة شغال حالياً
// (ستريمر متصل ببثه والمتابعون يخمّنون) ما نسوي ريفرش فوري لأنه بيقطع اتصال
// شات التيك توك ويطيّح كل المتابعين المتصلين وسط الجولة — بدل كذا نأجّل
// الريفرش ونعيد فحص كل دورة لين الراوند الحالي يخلص (يرجع لحالة "انتظار"
// أو "انتهى")، وقتها يصير الريفرش تلقائياً بدون أي تدخل من المستخدم.
const AUTO_UPDATE_CHECK_MS = 60000; // فحص كل دقيقة — كافي وما يحمّل السيرفر
const AUTO_UPDATE_ACTIVE_ROUND_STATUSES = ['active', 'running', 'spinning', 'claiming'];
// كل متغيرات حالة الألعاب — نفس القائمة تُفحص تلقائياً بدون أي تعديل لكود
// أي لعبة، حتى لو انضافت لعبة جديدة بالمستقبل (يكفي تضيف اسم المتغير هنا).
const AUTO_UPDATE_GAME_STATUS_VARS = [
  'bombGameStatus', 'boxGameStatus', 'chairsGameStatus', 'csGameStatus',
  'cwGameStatus', 'drawGameStatus', 'gwGameStatus', 'llGameStatus',
  'lscGameStatus', 'pgsGameStatus', 'rouGameStatus', 'rwGameStatus',
  'sniperGameStatus', 'tmrGameStatus', 'waiGameStatus', 'wrGameStatus',
  'tugGameStatus', 'rlglGameStatus',
  'gameStatus' // "اوجد الكلمة" (pg-dash) يستخدم اسم عام بدون بادئة
];

let autoUpdateAvailable = false;
let autoUpdateLastCheckValue = null; // أول ETag/Last-Modified نشوفه = خط الأساس الحالي

// متغيرات حالة الألعاب معرّفة بـlet بأعلى الملف — let/const بسكربت عادي
// (مو module) ما تنعلّق كخصائص على window زي var، فـwindow[name] ما يشتغل
// أبداً ويرجع undefined دايماً (تأكدنا منه مباشرة بالمتصفح). الحل: نبني دالة
// وحدة مرة وحدة بـnew Function تقرأ كل متغير بالاسم مباشرة من نفس نطاق
// السكربت — آمن هنا لأن الأسماء ثابتة بالكود (AUTO_UPDATE_GAME_STATUS_VARS)
// ومالها أي علاقة بمدخلات مستخدم.
const autoUpdateReadStatusVar = new Function('name',
  'try { return eval(name); } catch (e) { return undefined; }'
);

function autoUpdateIsRoundActive() {
  return AUTO_UPDATE_GAME_STATUS_VARS.some(name => {
    const value = autoUpdateReadStatusVar(name);
    return AUTO_UPDATE_ACTIVE_ROUND_STATUSES.includes(value);
  });
}

// صحيح إن الراوند نفسه ما يبدأ إلا بعد الضغط على "ابدأ اللعبة"، لكن الستريمر
// يقضي وقت فعلي (نسخ/لصق مفتاح API، تعبئة الحقول) وهو بس بشاشة إعداد أي لعبة
// — لو صار ريفرش تلقائي بهالأثناء (فحص كل دقيقة)، يروح كل اللي كتبه بالحقول
// وما هو محفوظ بـlocalStorage بعد (مثل مفتاح API لو أول مرة يدخله)، فيضغط
// "ابدأ اللعبة" ويطلعله خطأ "أدخل مفتاح API" رغم إنه فعلاً كتبه قبل الريفرش
// الصامت. نفس منطق تأجيل الريفرش وقت الراوند الفعلي، فقط نوسّعه ليشمل أي
// شاشة "setup-*" (كل شاشات إعداد الألعاب تشترك بالبادئة pg-setup-).
function autoUpdateIsOnSetupScreen() {
  const activePage = document.querySelector('.page.active');
  return !!(activePage && /^pg-setup-/.test(activePage.id));
}

// الصفحات اللي ما فيها لعبة ولا راوند ولا شاشة إعداد: بس عليها نسمح بالريفرش التلقائي.
// أي صفحة ثانية (أي لعبة، أي مرحلة منها: إعداد/عدّ تنازلي/راوند/نتيجة/فائز/غرفة/لوبي...)
// = ممنوع الريفرش. قائمة الحالات (AUTO_UPDATE_GAME_STATUS_VARS) وحدها ما تكفي: ألعاب جديدة
// وحالات ما هي بالقائمة (عدّ تنازلي/نتيجة/تصويت/...) كانت تنطرد لصفحة «من نحن» بعد الريفرش.
const AUTO_UPDATE_SAFE_PAGES = ['landing', 'auth', 'choose-username', 'home', 'profile', 'leaderboard', 'levels', 'frames', 'faq', 'contest-top20', 'solo-home', 'party-home', 'ahsemha-home'];
function autoUpdateIsOnGameScreen() {
  const activePage = document.querySelector('.page.active');
  if (!activePage) return false; // ما فيه صفحة فعّالة (مثلاً صفحة الخصوصية): ما فيه شي نخسره
  const id = String(activePage.id || '').replace(/^pg-/, '');
  return AUTO_UPDATE_SAFE_PAGES.indexOf(id) < 0;
}
// القرار الوحيد للريفرش التلقائي واليدوي-من-المالك: يرجع true بس لو مضمون ما نقطع أحد.
function autoUpdateCanReloadNow() {
  if (autoUpdateIsRoundActive()) return false; // راوند شغال
  if (autoUpdateIsOnSetupScreen()) return false; // شاشة إعداد لعبة
  if (autoUpdateIsOnGameScreen()) return false; // أي شاشة لعبة أخرى (حتى لو الحالة مو بالقائمة)
  return true;
}

/* لا ريفرش تلقائي أبداً (قرار المالك): الصفحة لا تُعاد بسبب نزول تحديث ولا بسبب أي فحص دوري.
   الريفرش الوحيد المسموح هو أمر «تحديث الصفحة» الصريح من لوحة المالك (FORCE RELOAD أدناه) بشروطه.
   أُبقيت الدوال التالية خاملة لأن بقية الكود قد يستدعي autoUpdateCanReloadNow(). */
async function autoUpdateCheck() { /* معطّل عمداً: لا فحص نسخة ولا إعادة تحميل */ }
function autoUpdateTryReloadNow() { /* معطّل عمداً */ }

// ==================== FORCE RELOAD (زر "تحديث الصفحة" اليدوي من لوحة المالك) ====================
// المالك يكتب forceReloadAt جديد بـsiteUpdates/current (ownerForceReloadAll) —
// كل زائر (مسجّل دخول أو لا، بأي صفحة) يسمعه هنا فوراً عبر onSnapshot ويعيد
// استخدام نفس فحوصات autoUpdateIsRoundActive/autoUpdateIsOnSetupScreen عشان
// ستريمر وسط راوند أو شاشة إعداد ما يتقطع بثه — يتأجل الريفرش عنده تلقائياً
// ويعاد فحصه بنفس دورة AUTO_UPDATE_CHECK_MS لين الراوند يخلص.
// sessionStorage يمنع نفس التاب من تكرار الريفرش لنفس الأمر بعد ما ينفّذه.
let forceReloadListenerStarted = false;
let forceReloadPendingMs = 0;
let forceReloadPendingSince = 0;
const FORCE_RELOAD_TTL_MS = 90 * 60 * 1000; // الأمر صالح 90 دقيقة فقط (ينتظر نهاية الراوند) من وصوله لهذه الصفحة؛ بعدها يسقط ولا يُنفَّذ لاحقاً
const FORCE_RELOAD_BASE_KEY = 'forceReloadBaseMs';

/* الأمر لا يُنفَّذ إلا إذا ضغطه المالك أثناء بقاء هذه الصفحة مفتوحة:
   أول لقطة من الخادم (ليست من الكاش) تُثبَّت كخط أساس فقط، وما سبقها من أوامر قديمة لا يُعاد تنفيذه أبداً
   (كان فتح تاب/جلسة جديدة بعد أي ضغطة سابقة يسبب ريفرش مفاجئاً). */
function forceReloadBoot() {
  if (!window.__fb || forceReloadListenerStarted) return;
  forceReloadListenerStarted = true;
  const fbRef = window.__fb;
  fbRef.onSnapshot(fbRef.doc(fbRef.db, 'siteUpdates', 'current'), (snap) => {
    if (snap.metadata && snap.metadata.fromCache) return;
    const data = snap.exists() ? snap.data() : {};
    const ms = data.forceReloadAt && data.forceReloadAt.toMillis ? data.forceReloadAt.toMillis() : 0;
    let base = null;
    try { base = sessionStorage.getItem(FORCE_RELOAD_BASE_KEY); } catch (e) {}
    if (base === null) { try { sessionStorage.setItem(FORCE_RELOAD_BASE_KEY, String(ms)); } catch (e) {} return; }
    if (!ms || ms <= parseInt(base, 10)) return;
    if (ms < Date.now() - FORCE_RELOAD_TTL_MS) { try { sessionStorage.setItem(FORCE_RELOAD_BASE_KEY, String(ms)); } catch (e) {} return; } // أمر قديم الطابع: لا يُنفَّذ أبداً
    forceReloadPendingMs = ms; forceReloadPendingSince = Date.now();
    forceReloadTry();
  }, (err) => { /* best-effort */ });
}

function forceReloadTry() {
  if (!forceReloadPendingMs) return;
  if (Date.now() - forceReloadPendingSince > FORCE_RELOAD_TTL_MS) { forceReloadPendingMs = 0; return; } // أمر منتهي الصلاحية: يُلغى
  if (!autoUpdateCanReloadNow()) return; // راوند/إعداد/أي شاشة لعبة — نأجّل ونعيد المحاولة
  try { sessionStorage.setItem(FORCE_RELOAD_BASE_KEY, String(forceReloadPendingMs)); } catch (e) {}
  forceReloadPendingMs = 0;
  location.reload();
}

setInterval(forceReloadTry, AUTO_UPDATE_CHECK_MS);
if (window.__fb) forceReloadBoot();
else window.addEventListener('fb-ready', forceReloadBoot, { once: true });
