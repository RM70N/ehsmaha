// ==================== PARTY GAME: أسرع جواب (fastans*) ====================
const FASTANS_MIN_PLAYERS = 2;
const FASTANS_MAX_PLAYERS = 20;
let FASTANS_MIN_SECONDS = 15;
let FASTANS_MAX_SECONDS = 45;
let FASTANS_WIN_SCORE = 5;

const FASTANS_QUESTIONS = [
  'اذكر 3 أشياء لونها أصفر.',
  'اذكر 3 أشياء تجدها في المطبخ.',
  'اذكر 3 أسماء أولاد تبدأ بحرف "أ".',
  'اذكر 3 أسماء بنات تنتهي بحرف "أ".',
  'اذكر 3 أكلات شعبية.',
  'اذكر 3 أشياء نضعها في حقيبة السفر.',
  'اذكر 3 ماركات سيارات.',
  'اذكر 3 تطبيقات في جوالك.',
  'اذكر 3 أشياء تجدها في السوبرماركت.',
  'اذكر 3 حيوانات تعيش في الماء.',
  'اذكر 3 أشياء تطير.',
  'اذكر 3 خضروات خضراء اللون.',
  'اذكر 3 مهن تحتاج لزي رسمي.',
  'اذكر 3 أشياء نشتريها بالوزن.',
  'اذكر 3 أشياء تجدها في جيبك أو حقيبتك الآن.',
  'اذكر 3 ألعاب فيديو مشهورة.',
  'اذكر 3 مدن عربية.',
  'اذكر 3 مشروبات ساخنة.',
  'اذكر 3 أشياء مصنوعة من البلاستيك.',
  'اذكر 3 حيوانات أليفة.'
];

let fastansPlayers = [];        // [{ name, score }]
let fastansQuestionQueue = [];  // شنطة أسئلة مبعثرة، تُسحب بالترتيب حتى تنفد ثم تُعاد خلطها
let fastansPlayerQueue = [];    // نفس الفكرة لاختيار اللاعبين بدون تكرار حتى تنتهي الدورة
let fastansCurrentPlayerIdx = null;
let fastansTimerTotal = 0;
let fastansTimerStart = null;
let fastansRafId = null;
let fastansRoundOver = false;
let fastansBonusPts = 0;          // BATMISH (أحداث خاصة): نقاط إضافية للفائز بالسؤال الحالي (حدث «المضاعف السري»)
let fastansStealNext = false;        // BATMISH: حدث «فرصة السرقة»

function fastansShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function goSetupFastAns() {
  fastansPlayers = [];
  show('setup-fastans');
  fastansRenderPlayerFields();
}

function fastansRenderPlayerFields() {
  const list = document.getElementById('fastans-players-list');
  list.innerHTML = '';
  for (let i = 0; i < FASTANS_MIN_PLAYERS; i++) fastansAddPlayerField();
}

function fastansAddPlayerField() {
  const list = document.getElementById('fastans-players-list');
  if (list.children.length >= FASTANS_MAX_PLAYERS) { toast('⚠️ أقصى عدد لاعبين هو ' + FASTANS_MAX_PLAYERS); return; }
  const row = document.createElement('div');
  row.className = 'dc-player-row';
  row.innerHTML = `
    <input type="text" class="dc-player-input" placeholder="اسم اللاعب" autocomplete="off" />
    <button type="button" class="dc-player-remove" onclick="fastansRemovePlayerField(this)">✕</button>
  `;
  list.appendChild(row);
  fastansUpdateAddButtonState();
}

function fastansRemovePlayerField(btn) {
  const list = document.getElementById('fastans-players-list');
  if (list.children.length <= FASTANS_MIN_PLAYERS) { toast('⚠️ أقل عدد لاعبين هو ' + FASTANS_MIN_PLAYERS); return; }
  btn.closest('.dc-player-row').remove();
  fastansUpdateAddButtonState();
}

function fastansUpdateAddButtonState() {
  const list = document.getElementById('fastans-players-list');
  const btn = document.getElementById('fastans-btn-addplayer');
  btn.disabled = list.children.length >= FASTANS_MAX_PLAYERS;
  btn.style.opacity = btn.disabled ? '.5' : '1';
  btn.style.cursor = btn.disabled ? 'not-allowed' : 'pointer';
}

function fastansStartGame() {
  const inputs = Array.from(document.querySelectorAll('#fastans-players-list .dc-player-input'));
  const names = inputs.map(inp => inp.value.trim()).filter(Boolean);

  if (names.length < FASTANS_MIN_PLAYERS) {
    document.getElementById('fastans-setup-status').className = 'status-msg err';
    document.getElementById('fastans-setup-status').textContent = '⚠️ لازم تدخل أسماء كل اللاعبين (' + FASTANS_MIN_PLAYERS + ' على الأقل)';
    return;
  }
  const lowerNames = names.map(n => n.toLowerCase());
  const hasDup = lowerNames.some((n, i) => lowerNames.indexOf(n) !== i);
  if (hasDup) {
    document.getElementById('fastans-setup-status').className = 'status-msg err';
    document.getElementById('fastans-setup-status').textContent = '⚠️ فيه أسماء مكررة — كل لاعب لازم اسم مختلف';
    return;
  }

  FASTANS_WIN_SCORE = modGetSetting('fastans', 'winScore', 5);
  fastansPlayers = names.map(name => ({ name, score: 0 }));
  fastansQuestionQueue = [];
  fastansPlayerQueue = [];
  ownerLogPlayEvent('solo_play', 'fastans', 'أسرع جواب', (currentUsername || (currentUser && currentUser.email) || null), 'party');
  fastansStartRound();
}

// يسحب لاعب عشوائي بدون تكرار حتى تنتهي كل الأسماء، وبعدها يعيد خلط الدورة من جديد
function fastansPickNextPlayerIdx() {
  if (!fastansPlayerQueue.length) {
    fastansPlayerQueue = fastansShuffle(fastansPlayers.map((_, i) => i));
  }
  return fastansPlayerQueue.pop();
}

// نفس المبدأ لبنك الأسئلة الثابت (20 سؤال) — عشوائي بدون تكرار حتى تنتهي كلها
function fastansPickNextQuestion() {
  if (!fastansQuestionQueue.length) {
    fastansQuestionQueue = fastansShuffle(FASTANS_QUESTIONS.slice());
  }
  return fastansQuestionQueue.pop();
}

function fastansRenderScoreStrip() {
  const strip = document.getElementById('fastans-score-strip');
  strip.innerHTML = fastansPlayers.map(p => `<div class="fastans-score-chip">${ownerEscape(p.name)}: <b>${p.score}</b>/${FASTANS_WIN_SCORE}</div>`).join('');
}

function fastansStartRound() {
  fastansRoundOver = false;
  fastansCurrentPlayerIdx = fastansPickNextPlayerIdx();
  const player = fastansPlayers[fastansCurrentPlayerIdx];
  const question = fastansPickNextQuestion();

  show('fastans');
  fastansRenderScoreStrip();
  document.getElementById('fastans-holder-name').textContent = '💣 ' + player.name;
  document.getElementById('fastans-question-card').textContent = question;
  document.getElementById('fastans-emoji').className = 'bomb-emoji';
  document.getElementById('fastans-btn-whoanswered').disabled = false;

  FASTANS_MIN_SECONDS = modGetSetting('fastans', 'minSeconds', 15);
  FASTANS_MAX_SECONDS = Math.max(FASTANS_MIN_SECONDS, modGetSetting('fastans', 'maxSeconds', 45));
  fastansTimerTotal = FASTANS_MIN_SECONDS + Math.random() * (FASTANS_MAX_SECONDS - FASTANS_MIN_SECONDS);
  fastansTimerStart = performance.now();
  updateBombTimerUI(fastansTimerTotal, fastansTimerTotal, 'fastans-circle', 'fastans-timer-num');

  if (fastansRafId) cancelAnimationFrame(fastansRafId);
  function tick(now) {
    if (fastansRoundOver) return;
    const elapsed = (now - fastansTimerStart) / 1000;
    const remaining = Math.max(0, fastansTimerTotal - elapsed);
    updateBombTimerUI(remaining, fastansTimerTotal, 'fastans-circle', 'fastans-timer-num');
    if (remaining <= 5) document.getElementById('fastans-emoji').className = 'bomb-emoji danger';
    if (remaining <= 0) {
      fastansExplode();
      return;
    }
    fastansRafId = requestAnimationFrame(tick);
  }
  fastansRafId = requestAnimationFrame(tick);
}

function fastansExplode() {
  if (fastansRoundOver) return;
  fastansRoundOver = true;
  if (fastansRafId) { cancelAnimationFrame(fastansRafId); fastansRafId = null; }
  document.getElementById('fastans-holder-name').textContent = '💥 انفجرت!';
  fastansOpenPickList('محد جاوب! مين تبي تدي له النقطة؟', true);
}

// زر "مين جاوب؟" — يفتح نفس قائمة اللاعبين لاختيار الفائز يدوياً، بغض النظر
// عن حالة الجولة (سواء انتهى الوقت أو لسا شغّال والمضيف يبي يسجّل إجابة صحيحة)
function fastansOpenWhoAnswered() {
  if (fastansRoundOver) return; // انتهى الوقت أصلاً وفتحت القائمة تلقائياً
  fastansRoundOver = true;
  if (fastansRafId) { cancelAnimationFrame(fastansRafId); fastansRafId = null; }
  fastansOpenPickList('مين جاوب؟', true);
}

function fastansOpenPickList(title, allowNoWinner) {
  document.getElementById('fastans-pick-title').textContent = title;
  document.getElementById('fastans-pick-noone').style.display = allowNoWinner ? 'inline-flex' : 'none';
  const list = document.getElementById('fastans-pick-list');
  list.innerHTML = fastansPlayers.map((p, i) => `
    <div class="rounds-row fastans-pick-row" onclick="fastansPickWinner(${i})">
      <div class="rounds-row-name">${ownerEscape(p.name)}</div>
    </div>
  `).join('');
  document.getElementById('fastans-pick-overlay').classList.add('show');
}

function fastansClosePickList() {
  document.getElementById('fastans-pick-overlay').classList.remove('show');
}

function fastansPickWinner(idx) {
  fastansClosePickList();
  const player = fastansPlayers[idx];
  if (fastansStealNext) {   // BATMISH: فرصة السرقة — الفائز يأخذ نقطة من حامل القنبلة
    fastansStealNext = false;
    const holder = fastansPlayers[fastansCurrentPlayerIdx];
    if (holder && holder !== player && holder.score > 0) { holder.score--; player.score++; toastFast('🕵️ ' + player.name + ' سرق نقطة من ' + holder.name + '!'); }
  }
  player.score += 1 + (fastansBonusPts > 0 ? fastansBonusPts : 0); fastansBonusPts = 0;

  if (player.score >= FASTANS_WIN_SCORE) {
    document.getElementById('fastansw-name').textContent = player.name;
    show('fastans-winner');
    return;
  }

  document.getElementById('fastansrw-name').textContent = player.name;
  document.getElementById('fastansrw-label').textContent = 'نقاطه الآن: ' + player.score + ' / ' + FASTANS_WIN_SCORE;
  show('fastans-roundwinner');
}

function fastansNoWinner() {
  fastansClosePickList();
  toastFast('😅 محد فاز هالجولة');
  fastansStartRound();
}

function fastansNextRound() {
  fastansStartRound();
}

function fastansQuit() {
  if (!confirm('تبي تنهي اللعبة الحالية؟')) return;
  if (fastansRafId) { cancelAnimationFrame(fastansRafId); fastansRafId = null; }
  fastansRoundOver = true;
  show('party-home');
}