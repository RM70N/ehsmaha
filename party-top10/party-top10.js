// ==================== PTOP10 STATE ====================
const PTOP10_MIN_PLAYERS = 2;
const PTOP10_MAX_PLAYERS = 20;
const PTOP10_TOTAL_ROUNDS = 5;
const PTOP10_LIVES = 2;

let ptop10Players = [];        // [{ name, score, lives }] — lives تُعاد لـPTOP10_LIVES كل جولة جديدة
let ptop10Round = 0;           // 1..PTOP10_TOTAL_ROUNDS
let ptop10UsedTopics = [];     // مواضيع استُخدمت هالمباراة (تُستبعد من AI)
let ptop10CurrentTopic = '';
let ptop10CurrentItems = [];   // [{ rank, value, revealed }] — 10 عناصر بترتيبها الأصلي
let ptop10RoundOver = false;

function goSetupPTop10() {
  ptop10Players = [];
  ptop10Round = 0;
  ptop10UsedTopics = [];
  show('setup-ptop10');
  ptop10RenderPlayerFields();
}

function ptop10RenderPlayerFields() {
  const list = document.getElementById('ptop10-players-list');
  list.innerHTML = '';
  for (let i = 0; i < PTOP10_MIN_PLAYERS; i++) ptop10AddPlayerField();
}

function ptop10AddPlayerField() {
  const list = document.getElementById('ptop10-players-list');
  if (list.children.length >= PTOP10_MAX_PLAYERS) { toast('⚠️ أقصى عدد لاعبين هو ' + PTOP10_MAX_PLAYERS); return; }
  const row = document.createElement('div');
  row.className = 'dc-player-row';
  row.innerHTML = `
    <input type="text" class="dc-player-input" placeholder="اسم اللاعب" autocomplete="off" />
    <button type="button" class="dc-player-remove" onclick="ptop10RemovePlayerField(this)">✕</button>
  `;
  list.appendChild(row);
  ptop10UpdateAddButtonState();
}
function ptop10RemovePlayerField(btn) {
  const list = document.getElementById('ptop10-players-list');
  if (list.children.length <= PTOP10_MIN_PLAYERS) { toast('⚠️ أقل عدد لاعبين هو ' + PTOP10_MIN_PLAYERS); return; }
  btn.closest('.dc-player-row').remove();
  ptop10UpdateAddButtonState();
}
function ptop10UpdateAddButtonState() {
  const list = document.getElementById('ptop10-players-list');
  const btn = document.getElementById('ptop10-btn-addplayer');
  btn.disabled = list.children.length >= PTOP10_MAX_PLAYERS;
  btn.style.opacity = btn.disabled ? '.5' : '1';
  btn.style.cursor = btn.disabled ? 'not-allowed' : 'pointer';
}

function ptop10StartGame() {
  const inputs = Array.from(document.querySelectorAll('#ptop10-players-list .dc-player-input'));
  const names = inputs.map(inp => inp.value.trim()).filter(Boolean);

  if (names.length < PTOP10_MIN_PLAYERS) {
    document.getElementById('ptop10-setup-status').className = 'status-msg err';
    document.getElementById('ptop10-setup-status').textContent = '⚠️ لازم تدخل أسماء كل اللاعبين (' + PTOP10_MIN_PLAYERS + ' على الأقل)';
    return;
  }
  const lowerNames = names.map(n => n.toLowerCase());
  const hasDup = lowerNames.some((n, i) => lowerNames.indexOf(n) !== i);
  if (hasDup) {
    document.getElementById('ptop10-setup-status').className = 'status-msg err';
    document.getElementById('ptop10-setup-status').textContent = '⚠️ فيه أسماء مكررة — كل لاعب لازم اسم مختلف';
    return;
  }

  ptop10Players = names.map(name => ({ name, score: 0, lives: PTOP10_LIVES }));
  ptop10Round = 0;
  ptop10UsedTopics = [];
  ownerLogPlayEvent('solo_play', 'ptop10', 'توب 10', (currentUsername || (currentUser && currentUser.email) || null), 'party');
  ptop10StartRound();
}

// ==================== ROUND START (توليد موضوع عبر AI + تصفير حياة الكل) ====================
async function ptop10StartRound() {
  ptop10Round++;
  ptop10Players.forEach(p => { p.lives = PTOP10_LIVES; });
  show('ptop10-loading');

  let result = await top10AiGenerateRound(ptop10UsedTopics, 6000);
  if (!result) result = top10PickFallback(ptop10UsedTopics);
  ptop10UsedTopics.push(result.topic);
  ptop10CurrentTopic = result.topic;
  ptop10CurrentItems = result.items.map((value, i) => ({ rank: i + 1, value, revealed: false }));

  ptop10RoundOver = false;
  document.getElementById('ptop10-round-num').textContent = ptop10Round;
  document.getElementById('ptop10-topic').textContent = 'الموضوع: ' + ptop10CurrentTopic;
  document.getElementById('ptop10-guess-input').value = '';
  document.getElementById('ptop10-guess-input').disabled = false;
  document.getElementById('ptop10-btn-submit').disabled = false;
  document.getElementById('ptop10-guess-status').textContent = '';
  ptop10RenderGrid();
  ptop10RenderLivesStrip();
  show('ptop10');
}

function ptop10RenderGrid() {
  const grid = document.getElementById('ptop10-grid');
  grid.innerHTML = ptop10CurrentItems.map(item => `
    <div class="top10-cell ${item.revealed ? 'revealed' : 'hidden-cell'}" id="ptop10-cell-${item.rank}">
      <div class="top10-cell-rank">${item.rank}</div>
      <div class="top10-cell-value">${item.revealed ? esc(item.value) : '؟؟؟'}</div>
    </div>
  `).join('');
}

function ptop10RenderLivesStrip() {
  const strip = document.getElementById('ptop10-lives-strip');
  strip.innerHTML = ptop10Players.map(p => `
    <div class="fastans-score-chip top10-lives-chip">
      ${esc(p.name)}: <b>${p.score}</b>
      ${Array.from({length: PTOP10_LIVES}, (_, i) => `<span class="top10-heart ${i < p.lives ? '' : 'lost'}">❤️</span>`).join('')}
    </div>
  `).join('');
}

// ==================== GUESS SUBMISSION ====================
// يفحص التخمين مقابل كل العناصر غير المكشوفة بعد (تطبيع عربي عبر normalize
// الموجودة أصلاً) — أول تطابق يُكشف وتُحسب نقاطه، ولا يمكن إعادة استخدامه.
// أي تخمين ما يطابق أي عنصر متبقٍ يُحسب خطأ وينقص حياة اللاعب الحالي (كل
// اللاعبين يشاركون نفس الشاشة ونفس الحقل — ما فيه "دور" محدد، أي واحد يقدر
// يكتب أي وقت، فنطلب اسم اللاعب الكاتب من قائمة منسدلة صغيرة قبل كل إرسال).
let ptop10PendingGuesser = null;

function ptop10SubmitGuess() {
  if (ptop10RoundOver) return;
  const input = document.getElementById('ptop10-guess-input');
  const text = input.value.trim();
  if (!text) return;

  if (!ptop10PendingGuesser) {
    ptop10OpenGuesserPicker(text);
    return;
  }
  ptop10ProcessGuess(ptop10PendingGuesser, text);
  ptop10PendingGuesser = null;
  input.value = '';
}

// اختيار مين كتب هالتخمين — نافذة اختيار سريعة (لازم لأن الشاشة مشتركة بلا
// حساب فردي لكل لاعب)، نفس نمط "مين جاوب" الموجود بألعاب الجمعات الثانية.
function ptop10OpenGuesserPicker(pendingText) {
  const overlay = document.getElementById('ptop10-pick-overlay');
  if (!overlay) { ptop10BuildGuesserPickerOverlay(); }
  document.getElementById('ptop10-pick-list').innerHTML = ptop10Players
    .filter(p => p.lives > 0)
    .map((p, i) => `
      <div class="rounds-row fastans-pick-row" onclick="ptop10PickGuesser('${ownerEscape(p.name)}')">
        <div class="rounds-row-name">${ownerEscape(p.name)}</div>
      </div>
    `).join('');
  document.getElementById('ptop10-pick-overlay').dataset.pendingText = pendingText;
  document.getElementById('ptop10-pick-overlay').classList.add('show');
}
function ptop10BuildGuesserPickerOverlay() {
  const div = document.createElement('div');
  div.className = 'pcw-elim-overlay';
  div.id = 'ptop10-pick-overlay';
  div.innerHTML = `
    <div class="fastans-pick-box">
      <div class="fastans-pick-title">مين كتب هذا؟</div>
      <div class="owner-list" id="ptop10-pick-list"></div>
      <button type="button" class="back-btn" onclick="document.getElementById('ptop10-pick-overlay').classList.remove('show')">إلغاء</button>
    </div>
  `;
  document.getElementById('pg-ptop10').appendChild(div);
}
function ptop10PickGuesser(name) {
  const overlay = document.getElementById('ptop10-pick-overlay');
  const text = overlay.dataset.pendingText || '';
  overlay.classList.remove('show');
  ptop10ProcessGuess(name, text);
  document.getElementById('ptop10-guess-input').value = '';
}

// المطابقة النصية (top10Normalize) تغطي فروقات الإملاء (مسافات، هاء/تاء) بس
// ما تغطي اختصارات ("فورت" لـ"فورتنايت") ولا مرادفات/أسماء بديلة كاملة
// ("قراند" لـ"جاتا") — لهذا نطلب من Gemini يتأكد لكل عنصر غير مكشوف قبل ما
// نحكم على التخمين بالخطأ. Gemini نفسه يفشل أحياناً (شبكة/حصة API)، فحينها
// نرجع لنفس المطابقة النصية القديمة بدل ما نوقف اللعبة بالكامل.
async function ptop10ProcessGuess(playerName, text) {
  const player = ptop10Players.find(p => p.name === playerName);
  if (!player || player.lives <= 0) return;

  let match = ptop10CurrentItems.find(item => !item.revealed && top10Normalize(item.value) === top10Normalize(text));

  if (!match) {
    const candidates = ptop10CurrentItems.filter(item => !item.revealed);
    document.getElementById('ptop10-guess-input').disabled = true;
    document.getElementById('ptop10-btn-submit').disabled = true;
    document.getElementById('ptop10-guess-status').className = 'status-msg';
    document.getElementById('ptop10-guess-status').textContent = '⏳ جاري التحقق من الإجابة...';
    const results = await Promise.all(candidates.map(item => top10AiCheckGuess(text, item.value)));
    match = candidates.find((item, i) => results[i] === true) || null;
    if (!ptop10RoundOver) {
      document.getElementById('ptop10-guess-input').disabled = false;
      document.getElementById('ptop10-btn-submit').disabled = false;
    }
  }

  if (match) {
    match.revealed = true;
    player.score += match.rank <= 10 ? (11 - match.rank) : 0; // رقم 1 = 10 نقاط ... رقم 10 = نقطة وحدة
    ptop10RenderGrid();
    ptop10RenderLivesStrip();
    const remaining = ptop10CurrentItems.filter(i => !i.revealed).length;
    document.getElementById('ptop10-guess-status').className = 'status-msg ok';
    document.getElementById('ptop10-guess-status').textContent = '✅ ' + playerName + ' صح! رقم ' + match.rank + ' — أخذ ' + (11 - match.rank) + ' نقطة';
    if (remaining === 0) { ptop10EndRound('🎉 خلصت القائمة كلها!'); return; }
  } else {
    player.lives--;
    ptop10RenderLivesStrip();
    document.getElementById('ptop10-guess-status').className = 'status-msg err';
    document.getElementById('ptop10-guess-status').textContent = '❌ ' + playerName + ' غلط! خسر حياة';
    if (ptop10Players.every(p => p.lives <= 0)) { ptop10EndRound('💔 خلصت حياة الكل!'); return; }
  }
}

function ptop10EndRound(reasonText) {
  if (ptop10RoundOver) return;
  ptop10RoundOver = true;
  document.getElementById('ptop10-guess-input').disabled = true;
  document.getElementById('ptop10-btn-submit').disabled = true;

  // نكشف كل شيء ما انكشف حتى الآن (بدون نقاط) عشان يشوفون القائمة كاملة
  ptop10CurrentItems.forEach(item => { item.revealed = true; });
  ptop10RenderGrid();

  document.getElementById('ptop10rw-label').textContent = reasonText + ' — الموضوع كان: ' + ptop10CurrentTopic;
  const sorted = [...ptop10Players].sort((a, b) => b.score - a.score);
  document.getElementById('ptop10rw-scores').innerHTML = sorted.map(p => `<div class="fastans-score-chip">${esc(p.name)}: <b>${p.score}</b></div>`).join('');
  show('ptop10-roundwinner');
}

function ptop10NextRound() {
  if (ptop10Round >= PTOP10_TOTAL_ROUNDS) {
    const sorted = [...ptop10Players].sort((a, b) => b.score - a.score);
    document.getElementById('ptop10w-name').textContent = sorted[0].name;
    document.getElementById('ptop10w-label').textContent = 'أعلى نقاط بعد ' + PTOP10_TOTAL_ROUNDS + ' جولات: ' + sorted[0].score + ' نقطة!';
    show('ptop10-winner');
    return;
  }
  ptop10StartRound();
}

function ptop10Quit() {
  if (!confirm('تبي تنهي اللعبة الحالية؟')) return;
  ptop10RoundOver = true;
  show('party-home');
}