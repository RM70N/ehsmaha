// ==================== PDRAW STATE ====================
const PDRAW_MIN_PLAYERS = 3;
const PDRAW_MAX_PLAYERS = 20;
const PDRAW_IDEAS = [
  'أسد','دب','قطوه','نمر','بيت','قصر','سيارة','مفتاح','قلم','ملعقه','شوكه','باب',
  'مكيف','شاشة','كيبورد وماوس','بي سي','سوني 5','ستاند مايك والمايك','سماعه','يد سوني',
  'جوال','ايباد','طاولة','سرير','كنب','دولاب','عطر','فلوس','شاحن','فرن','ثلاجة','شخص يشرب مويه'
];

let pdrawPlayers = [];         // [{ name, score }]
let pdrawPlayerQueue = [];     // شنطة عشوائية (shuffle-bag) — تضمن إن الكل يرسم قبل ما يتكرر أحد
let pdrawCurrentPlayerIdx = null;
let pdrawCurrentIdea = '';

// ---- canvas/drawing tool state ----
let pdrawCtx = null;
let pdrawColor = '#000000';
let pdrawBrushSize = 6;
let pdrawIsErasing = false;
let pdrawIsDrawing = false;
let pdrawLastX = 0;
let pdrawLastY = 0;
let pdrawStrokeHistory = [];
let pdrawLocked = false;        // BATMISH حدث «الرسم السريع»: انتهى وقت الرسم فتُقفل اللوحة
let pdrawStrokeLimit = 0;       // BATMISH حدث «القلم المحدود»: أقصى عدد ضربات (0 = بلا حد)
let pdrawStrokeCount = 0;
const PDRAW_COLORS = ['#000000','#ffffff','#e53935','#fb8c00','#fdd835','#43a047','#1e88e5','#8e24aa','#6d4c41','#00acc1'];

function pdrawShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function goSetupPDraw() {
  pdrawPlayers = [];
  show('setup-pdraw');
  pdrawRenderPlayerFields();
}

function pdrawRenderPlayerFields() {
  const list = document.getElementById('pdraw-players-list');
  list.innerHTML = '';
  for (let i = 0; i < PDRAW_MIN_PLAYERS; i++) pdrawAddPlayerField();
}

function pdrawAddPlayerField() {
  const list = document.getElementById('pdraw-players-list');
  if (list.children.length >= PDRAW_MAX_PLAYERS) { toast('⚠️ أقصى عدد لاعبين هو ' + PDRAW_MAX_PLAYERS); return; }
  const row = document.createElement('div');
  row.className = 'dc-player-row';
  row.innerHTML = `
    <input type="text" class="dc-player-input" placeholder="اسم اللاعب" autocomplete="off" />
    <button type="button" class="dc-player-remove" onclick="pdrawRemovePlayerField(this)">✕</button>
  `;
  list.appendChild(row);
  pdrawUpdateAddButtonState();
}

function pdrawRemovePlayerField(btn) {
  const list = document.getElementById('pdraw-players-list');
  if (list.children.length <= PDRAW_MIN_PLAYERS) { toast('⚠️ أقل عدد لاعبين هو ' + PDRAW_MIN_PLAYERS); return; }
  btn.closest('.dc-player-row').remove();
  pdrawUpdateAddButtonState();
}

function pdrawUpdateAddButtonState() {
  const list = document.getElementById('pdraw-players-list');
  const btn = document.getElementById('pdraw-btn-addplayer');
  btn.disabled = list.children.length >= PDRAW_MAX_PLAYERS;
  btn.style.opacity = btn.disabled ? '.5' : '1';
  btn.style.cursor = btn.disabled ? 'not-allowed' : 'pointer';
}

function pdrawStartGame() {
  const inputs = Array.from(document.querySelectorAll('#pdraw-players-list .dc-player-input'));
  const names = inputs.map(inp => inp.value.trim()).filter(Boolean);

  if (names.length < PDRAW_MIN_PLAYERS) {
    document.getElementById('pdraw-setup-status').className = 'status-msg err';
    document.getElementById('pdraw-setup-status').textContent = '⚠️ لازم تدخل أسماء كل اللاعبين (' + PDRAW_MIN_PLAYERS + ' على الأقل)';
    return;
  }
  const lowerNames = names.map(n => n.toLowerCase());
  const hasDup = lowerNames.some((n, i) => lowerNames.indexOf(n) !== i);
  if (hasDup) {
    document.getElementById('pdraw-setup-status').className = 'status-msg err';
    document.getElementById('pdraw-setup-status').textContent = '⚠️ فيه أسماء مكررة — كل لاعب لازم اسم مختلف';
    return;
  }

  pdrawPlayers = names.map(name => ({ name, score: 0 }));
  pdrawPlayerQueue = [];
  ownerLogPlayEvent('solo_play', 'pdraw', 'خمن الرسمة (جمعات)', (currentUsername || (currentUser && currentUser.email) || null), 'party');
  pdrawStartRound();
}

// يسحب لاعب عشوائي بدون تكرار حتى تنتهي كل الأسماء (شنطة عشوائية)، وبعدها
// يعيد خلط الدورة من جديد — يضمن إن الكل يرسم قبل ما يتكرر أحد.
function pdrawPickNextPlayerIdx() {
  if (!pdrawPlayerQueue.length) {
    pdrawPlayerQueue = pdrawShuffle(pdrawPlayers.map((_, i) => i));
  }
  return pdrawPlayerQueue.pop();
}

// فكرة الرسمة عشوائية محضة كل جولة (يُسمح بالتكرار) — بخلاف اختيار اللاعب.
function pdrawPickIdea() {
  return PDRAW_IDEAS[Math.floor(Math.random() * PDRAW_IDEAS.length)];
}

function pdrawRenderScoreStrip() {
  const strip = document.getElementById('pdraw-score-strip');
  if (!strip) return;
  strip.innerHTML = pdrawPlayers.map(p => `<div class="fastans-score-chip">${ownerEscape(p.name)}: <b>${p.score}</b></div>`).join('');
}

function pdrawStartRound() {
  pdrawCurrentPlayerIdx = pdrawPickNextPlayerIdx();
  pdrawCurrentIdea = pdrawPickIdea();
  const player = pdrawPlayers[pdrawCurrentPlayerIdx];

  document.getElementById('pdraw-turn-name').textContent = player.name;
  document.getElementById('pdraw-reveal-hidden').style.display = 'block';
  document.getElementById('pdraw-reveal-shown').style.display = 'none';
  show('pdraw-reveal');
}

function pdrawRevealIdea() {
  document.getElementById('pdraw-idea-name').textContent = pdrawCurrentIdea;
  document.getElementById('pdraw-reveal-hidden').style.display = 'none';
  document.getElementById('pdraw-reveal-shown').style.display = 'block';
}

function pdrawStartDrawing() {
  const player = pdrawPlayers[pdrawCurrentPlayerIdx];
  document.getElementById('pdraw-holder-name').textContent = '🎨 ' + player.name;
  pdrawRenderScoreStrip();
  show('pdraw');
  pdrawInitCanvasTools();
}

// ==================== CANVAS / DRAWING TOOLS ====================
function pdrawInitCanvasTools() {
  const canvas = document.getElementById('pdraw-canvas');
  pdrawCtx = canvas.getContext('2d');
  pdrawStrokeHistory = [];
  pdrawLocked = false; pdrawStrokeCount = 0;
  pdrawColor = '#000000';
  pdrawBrushSize = 6;
  pdrawIsErasing = false;
  document.getElementById('pdraw-size-range').value = 6;
  pdrawUpdateSizePreview();

  const colorsWrap = document.getElementById('pdraw-colors');
  colorsWrap.innerHTML = PDRAW_COLORS.map((c, i) =>
    `<div class="draw-color-swatch${i === 0 ? ' active' : ''}" style="background:${c};" data-color="${c}" onclick="pdrawSetColor('${c}', this)"></div>`
  ).join('');

  pdrawFillWhite();

  canvas.onpointerdown = pdrawPointerDown;
  canvas.onpointermove = pdrawPointerMove;
  canvas.onpointerup = pdrawPointerUp;
  canvas.onpointerleave = pdrawPointerUp;
}

function pdrawFillWhite() {
  if (!pdrawCtx) return;
  pdrawCtx.fillStyle = '#ffffff';
  pdrawCtx.fillRect(0, 0, pdrawCtx.canvas.width, pdrawCtx.canvas.height);
}

function pdrawGetCanvasPos(e) {
  const canvas = document.getElementById('pdraw-canvas');
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
}

// كل لقطة ImageData غير مضغوطة (720×480 بكسل RGBA) تقارب 1.4 ميجابايت — سقف
// 30 لقطة سابق كان يحجز حتى ~41 ميجابايت بذاكرة المتصفح لمجرد تاريخ تراجع،
// وهذا يتراكم أسوأ كل ما طالت جلسة الرسم (رسمة مستمرة/جولات كثيرة) لحد ما
// يضغط على ذاكرة التبويب ويسبب تلاشي/تعطّل الكانفاس بعد وقت. 8 لقطات كافية
// عملياً لأي تراجع منطقي بدون استهلاك مفرط.
const DRAW_UNDO_HISTORY_LIMIT = 8;

function pdrawSaveHistorySnapshot() {
  if (!pdrawCtx) return;
  pdrawStrokeHistory.push(pdrawCtx.getImageData(0, 0, pdrawCtx.canvas.width, pdrawCtx.canvas.height));
  while (pdrawStrokeHistory.length > DRAW_UNDO_HISTORY_LIMIT) pdrawStrokeHistory.shift();
}

function pdrawPointerDown(e) {
  if (!pdrawCtx) return;
  if (pdrawLocked) return;
  if (pdrawStrokeLimit > 0) { if (pdrawStrokeCount >= pdrawStrokeLimit) return; pdrawStrokeCount++; }
  pdrawSaveHistorySnapshot();
  pdrawIsDrawing = true;
  const pos = pdrawGetCanvasPos(e);
  pdrawLastX = pos.x; pdrawLastY = pos.y;
  pdrawCtx.beginPath();
  pdrawCtx.arc(pos.x, pos.y, pdrawBrushSize / 2, 0, Math.PI * 2);
  pdrawCtx.fillStyle = pdrawIsErasing ? '#ffffff' : pdrawColor;
  pdrawCtx.fill();
}

function pdrawPointerMove(e) {
  if (!pdrawIsDrawing || !pdrawCtx) return;
  const pos = pdrawGetCanvasPos(e);
  pdrawCtx.strokeStyle = pdrawIsErasing ? '#ffffff' : pdrawColor;
  pdrawCtx.lineWidth = pdrawBrushSize;
  pdrawCtx.lineCap = 'round';
  pdrawCtx.lineJoin = 'round';
  pdrawCtx.beginPath();
  pdrawCtx.moveTo(pdrawLastX, pdrawLastY);
  pdrawCtx.lineTo(pos.x, pos.y);
  pdrawCtx.stroke();
  pdrawLastX = pos.x; pdrawLastY = pos.y;
}

function pdrawPointerUp() {
  pdrawIsDrawing = false;
}

function pdrawSetColor(color, el) {
  pdrawColor = color;
  pdrawIsErasing = false;
  document.getElementById('pdraw-eraser-btn').classList.remove('active');
  document.querySelectorAll('#pdraw-colors .draw-color-swatch').forEach(s => s.classList.remove('active'));
  if (el) el.classList.add('active');
  pdrawUpdateSizePreview();
}

function pdrawSetBrushSize(size) {
  pdrawBrushSize = parseInt(size) || 6;
  pdrawUpdateSizePreview();
}

function pdrawUpdateSizePreview() {
  const preview = document.getElementById('pdraw-size-preview');
  if (!preview) return;
  const dim = Math.max(6, Math.min(28, pdrawBrushSize));
  preview.style.width = dim + 'px';
  preview.style.height = dim + 'px';
  preview.style.background = pdrawIsErasing ? '#ffffff' : pdrawColor;
  preview.style.border = pdrawIsErasing ? '1px solid var(--border)' : 'none';
}

function pdrawToggleEraser() {
  pdrawIsErasing = !pdrawIsErasing;
  document.getElementById('pdraw-eraser-btn').classList.toggle('active', pdrawIsErasing);
  pdrawUpdateSizePreview();
}

function pdrawUndo() {
  if (!pdrawCtx || !pdrawStrokeHistory.length) return;
  const snapshot = pdrawStrokeHistory.pop();
  pdrawCtx.putImageData(snapshot, 0, 0);
}

function pdrawClearCanvas() {
  if (!pdrawCtx) return;
  pdrawSaveHistorySnapshot();
  pdrawFillWhite();
}

// ==================== WHO-ANSWERED / SCORING ====================
function pdrawOpenWhoAnswered() {
  document.getElementById('pdraw-pick-title').textContent = 'مين جاوب؟';
  document.getElementById('pdraw-pick-noone').style.display = 'inline-flex';
  const list = document.getElementById('pdraw-pick-list');
  list.innerHTML = pdrawPlayers.map((p, i) => `
    <div class="rounds-row fastans-pick-row" onclick="pdrawPickWinner(${i})">
      <div class="rounds-row-name">${ownerEscape(p.name)}</div>
    </div>
  `).join('');
  document.getElementById('pdraw-pick-overlay').classList.add('show');
}

function pdrawClosePickList() {
  document.getElementById('pdraw-pick-overlay').classList.remove('show');
}

function pdrawPickWinner(idx) {
  pdrawClosePickList();
  const player = pdrawPlayers[idx];
  player.score++;

  document.getElementById('pdrawrw-name').textContent = player.name;
  document.getElementById('pdrawrw-label').textContent = 'الرسمة كانت: ' + pdrawCurrentIdea + ' — نقاطه الآن: ' + player.score;
  show('pdraw-roundwinner');
}

function pdrawNoWinner() {
  pdrawClosePickList();
  toastFast('😅 محد فاز هالجولة — الرسمة كانت: ' + pdrawCurrentIdea);
  pdrawStartRound();
}

function pdrawNextRound() {
  pdrawStartRound();
}

function pdrawQuit() {
  if (!confirm('تبي تنهي اللعبة الحالية؟')) return;
  show('party-home');
}