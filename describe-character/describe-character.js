// ==================== PARTY GAME: وصف الشخصية ====================
const DC_MIN_PLAYERS = 2;
const DC_MAX_PLAYERS = 15;
const DC_CHARACTER_POOL = [
  'براد بيت', 'ناصر القصبي', 'عبدالله السدحان', 'ثنيان خالد', 'فايز المالكي',
  'سحس', 'حبيب الحبيب', 'دحومي999', 'راشد الشمراني', 'توبز',
  'طارق الحربي', 'بندريتا', 'إبراهيم الحجاج', 'شونق اكس بونق', 'يعقوب الفرحان',
  'أوبلز', 'باري تيوب', 'ملزلز'
];

let dcPlayers = [];          // [{ name, score }]
let dcTurnIdx = 0;           // index into dcPlayers — whose turn to describe
let dcRemainingChars = [];   // shuffled pool of not-yet-used characters
let dcCurrentChar = null;
let dcRoundsPlayed = 0;

function goSetupDescribeChar() {
  dcPlayers = [];
  show('setup-describechar');
  dcRenderPlayerFields();
}

function dcRenderPlayerFields() {
  const list = document.getElementById('dc-players-list');
  if (list.children.length === 0) {
    for (let i = 0; i < DC_MIN_PLAYERS; i++) dcAddPlayerField();
  }
}

function dcAddPlayerField() {
  const list = document.getElementById('dc-players-list');
  if (list.children.length >= DC_MAX_PLAYERS) { toast('⚠️ أقصى عدد لاعبين هو ' + DC_MAX_PLAYERS); return; }
  const row = document.createElement('div');
  row.className = 'dc-player-row';
  row.innerHTML = `
    <input type="text" class="dc-player-input" placeholder="اسم اللاعب" autocomplete="off" />
    <button type="button" class="dc-player-remove" onclick="dcRemovePlayerField(this)">✕</button>
  `;
  list.appendChild(row);
  dcUpdateAddButtonState();
}

function dcRemovePlayerField(btn) {
  const list = document.getElementById('dc-players-list');
  if (list.children.length <= DC_MIN_PLAYERS) { toast('⚠️ أقل عدد لاعبين هو ' + DC_MIN_PLAYERS); return; }
  btn.closest('.dc-player-row').remove();
  dcUpdateAddButtonState();
}

function dcUpdateAddButtonState() {
  const list = document.getElementById('dc-players-list');
  const btn = document.getElementById('dc-btn-addplayer');
  btn.disabled = list.children.length >= DC_MAX_PLAYERS;
  btn.style.opacity = btn.disabled ? '.5' : '1';
  btn.style.cursor = btn.disabled ? 'not-allowed' : 'pointer';
}

function dcShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function dcStartGame() {
  const inputs = Array.from(document.querySelectorAll('#dc-players-list .dc-player-input'));
  const names = inputs.map(inp => inp.value.trim()).filter(Boolean);

  if (names.length < DC_MIN_PLAYERS) {
    document.getElementById('dc-setup-status').className = 'status-msg err';
    document.getElementById('dc-setup-status').textContent = '⚠️ لازم تدخل أسماء كل اللاعبين (' + DC_MIN_PLAYERS + ' على الأقل)';
    return;
  }
  const lowerNames = names.map(n => n.toLowerCase());
  const hasDup = lowerNames.some((n, i) => lowerNames.indexOf(n) !== i);
  if (hasDup) {
    document.getElementById('dc-setup-status').className = 'status-msg err';
    document.getElementById('dc-setup-status').textContent = '⚠️ فيه أسماء مكررة — كل لاعب لازم اسم مختلف';
    return;
  }

  dcPlayers = names.map(name => ({ name, score: 0 }));
  dcTurnIdx = 0;
  dcRemainingChars = dcShuffle(DC_CHARACTER_POOL);
  dcRoundsPlayed = 0;
  document.getElementById('dc-setup-status').className = 'status-msg';
  document.getElementById('dc-setup-status').textContent = '';

  ownerLogPlayEvent('party_play', 'describechar', 'وصف الشخصية', null, 'party');

  dcStartRound();
}

function dcStartRound() {
  if (dcRemainingChars.length === 0) { dcFinishGame(); return; }

  dcCurrentChar = dcRemainingChars.pop();
  document.getElementById('dc-turn-name').textContent = dcPlayers[dcTurnIdx].name;
  document.getElementById('dc-reveal-hidden').style.display = 'flex';
  document.getElementById('dc-reveal-shown').style.display = 'none';
  document.getElementById('dc-char-name').textContent = dcCurrentChar;
  document.getElementById('dc-progress-row').textContent =
    'الجولة ' + (dcRoundsPlayed + 1) + ' — شخصيات متبقية: ' + dcRemainingChars.length;

  show('describechar');
}

function dcRevealCharacter() {
  document.getElementById('dc-reveal-hidden').style.display = 'none';
  document.getElementById('dc-reveal-shown').style.display = 'flex';
}

function dcGoToWinnerPick() {
  document.getElementById('dc-pick-char-name').textContent = dcCurrentChar;
  const list = document.getElementById('dc-pick-list');
  list.innerHTML = dcPlayers.map((p, i) =>
    `<button type="button" class="dc-pick-btn" onclick="dcAwardPoint(${i})">${esc(p.name)}</button>`
  ).join('');
  show('describechar-pick');
}

function dcAwardPoint(playerIdx) {
  dcPlayers[playerIdx].score++;
  dcRoundsPlayed++;
  dcTurnIdx = (dcTurnIdx + 1) % dcPlayers.length;
  dcStartRound();
}

function dcFinishGame() {
  const sorted = dcPlayers.slice().sort((a, b) => b.score - a.score);
  const list = document.getElementById('dc-results-list');
  list.innerHTML = sorted.map((p, i) =>
    `<div class="dc-results-row${i === 0 ? ' first' : ''}">
       <div class="dc-results-rank">#${i + 1}</div>
       <div class="dc-results-name">${esc(p.name)}</div>
       <div class="dc-results-score">${p.score}</div>
     </div>`
  ).join('');
  show('describechar-winner');
}

function dcQuit() {
  if (dcRoundsPlayed > 0 && dcRemainingChars.length > 0) {
    if (!confirm('تبي تنهي اللعبة الحالية؟ بتظهر لك النتائج الحالية.')) return;
  }
  dcFinishGame();
}