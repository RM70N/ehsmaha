// ==================== PARTY GAME: حرب الدول (offline) ====================
const PCW_MIN_PLAYERS = 2;
const PCW_MAX_PLAYERS = 20;

let pcwPlayers = [];        // [{ name }]
let pcwActiveCountries = []; // [{ name, flag, playerIdx, num }] still alive this game
let pcwEliminatedNames = new Set(); // country names already eliminated
let pcwCountryNumbers = new Map(); // country name -> رقم ثابت طول اللعبة (يبقى حتى بعد الإقصاء لعرضه بالبطاقة)

function goSetupPCW() {
  pcwPlayers = [];
  show('setup-countrywarparty');
  pcwRenderPlayerFields();
}

function pcwRenderPlayerFields() {
  const list = document.getElementById('pcw-players-list');
  list.innerHTML = '';
  for (let i = 0; i < PCW_MIN_PLAYERS; i++) pcwAddPlayerField();
}

function pcwAddPlayerField() {
  const list = document.getElementById('pcw-players-list');
  if (list.children.length >= PCW_MAX_PLAYERS) { toast('⚠️ أقصى عدد لاعبين هو ' + PCW_MAX_PLAYERS); return; }
  const row = document.createElement('div');
  row.className = 'dc-player-row';
  row.innerHTML = `
    <input type="text" class="dc-player-input" placeholder="اسم اللاعب" autocomplete="off" />
    <button type="button" class="dc-player-remove" onclick="pcwRemovePlayerField(this)">✕</button>
  `;
  list.appendChild(row);
  pcwUpdateAddButtonState();
}

function pcwRemovePlayerField(btn) {
  const list = document.getElementById('pcw-players-list');
  if (list.children.length <= PCW_MIN_PLAYERS) { toast('⚠️ أقل عدد لاعبين هو ' + PCW_MIN_PLAYERS); return; }
  btn.closest('.dc-player-row').remove();
  pcwUpdateAddButtonState();
}

function pcwUpdateAddButtonState() {
  const list = document.getElementById('pcw-players-list');
  const btn = document.getElementById('pcw-btn-addplayer');
  btn.disabled = list.children.length >= PCW_MAX_PLAYERS;
  btn.style.opacity = btn.disabled ? '.5' : '1';
  btn.style.cursor = btn.disabled ? 'not-allowed' : 'pointer';
}

function pcwShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pcwStartGame() {
  const inputs = Array.from(document.querySelectorAll('#pcw-players-list .dc-player-input'));
  const names = inputs.map(inp => inp.value.trim()).filter(Boolean);

  if (names.length < PCW_MIN_PLAYERS) {
    document.getElementById('pcw-setup-status').className = 'status-msg err';
    document.getElementById('pcw-setup-status').textContent = '⚠️ لازم تدخل أسماء كل اللاعبين (' + PCW_MIN_PLAYERS + ' على الأقل)';
    return;
  }
  const lowerNames = names.map(n => n.toLowerCase());
  const hasDup = lowerNames.some((n, i) => lowerNames.indexOf(n) !== i);
  if (hasDup) {
    document.getElementById('pcw-setup-status').className = 'status-msg err';
    document.getElementById('pcw-setup-status').textContent = '⚠️ فيه أسماء مكررة — كل لاعب لازم اسم مختلف';
    return;
  }
  if (names.length > cwCountryBank.length) {
    document.getElementById('pcw-setup-status').className = 'status-msg err';
    document.getElementById('pcw-setup-status').textContent = '⚠️ عدد اللاعبين أكبر من عدد الدول المتاحة (' + cwCountryBank.length + ')';
    return;
  }

  pcwPlayers = names.map(name => ({ name }));
  pcwEliminatedNames = new Set();

  const shuffledCountries = pcwShuffle(cwCountryBank).slice(0, pcwPlayers.length);
  pcwActiveCountries = shuffledCountries.map((country, i) => ({ name: country.name, flag: country.flag, playerIdx: i, num: i + 1 }));
  pcwCountryNumbers = new Map(pcwActiveCountries.map(c => [c.name, c.num]));

  document.getElementById('pcw-setup-status').className = 'status-msg';
  document.getElementById('pcw-setup-status').textContent = '';

  ownerLogPlayEvent('party_play', 'countrywarparty', 'الدول', null, 'party');

  pcwStartRound();
}

function pcwRenderCountriesGrid() {
  const grid = document.getElementById('pcw-countries-grid');
  grid.innerHTML = '';
  const allInGame = [...pcwActiveCountries.map(c => c.name), ...pcwEliminatedNames];
  cwCountryBank.filter(c => allInGame.includes(c.name)).forEach(c => {
    const eliminated = pcwEliminatedNames.has(c.name);
    const card = document.createElement('div');
    card.className = 'cw-country-card' + (eliminated ? ' eliminated' : '');
    card.id = 'pcwcountry-' + normalize(c.name).replace(/\s/g, '_');
    const num = pcwCountryNumbers.get(c.name);
    card.innerHTML = `${num ? `<div class="cw-country-num">${num}</div>` : ''}<div class="cw-country-flag">${c.flag}</div><div class="cw-country-name">${esc(c.name)}</div>`;
    if (!eliminated) {
      card.onclick = () => pcwEliminateCountry(c.name);
    }
    grid.appendChild(card);
  });
}

let PCW_TURN_SECONDS = 15;
let pcwTimerInterval = null;
let pcwTimerDeadline = 0;

function pcwStartTimer() {
  PCW_TURN_SECONDS = modGetSetting('countrywarparty', 'turnSeconds', 15);
  pcwStopTimer();
  pcwTimerDeadline = Date.now() + PCW_TURN_SECONDS * 1000;
  const numEl = document.getElementById('pcw-timer-num');
  const boxEl = document.getElementById('pcw-timer-box');
  const tick = () => {
    const remainingMs = pcwTimerDeadline - Date.now();
    const remaining = Math.max(0, Math.ceil(remainingMs / 1000));
    if (numEl) numEl.textContent = remaining;
    if (boxEl) {
      const pct = Math.max(0, Math.min(100, (remainingMs / (PCW_TURN_SECONDS * 1000)) * 100));
      boxEl.style.setProperty('--pcw-timer-pct', pct);
      boxEl.classList.toggle('pcw-timer-warn', remaining <= 7 && remaining > 3);
      boxEl.classList.toggle('pcw-timer-danger', remaining <= 3);
    }
    if (remainingMs <= 0) {
      pcwStopTimer();
      pcwSkipTurnTimeout();
    }
  };
  tick();
  pcwTimerInterval = setInterval(tick, 100);
}

function pcwStopTimer() {
  if (pcwTimerInterval) { clearInterval(pcwTimerInterval); pcwTimerInterval = null; }
  const boxEl = document.getElementById('pcw-timer-box');
  if (boxEl) { boxEl.classList.remove('pcw-timer-warn', 'pcw-timer-danger'); boxEl.style.setProperty('--pcw-timer-pct', 100); }
}

function pcwSkipTurnTimeout() {
  const turnName = document.getElementById('pcw-turn-name').textContent;
  document.getElementById('pcw-elim-text').textContent = '⏰ انتهى الوقت! تم تخطي دور ' + turnName;
  document.getElementById('pcw-elim-overlay').classList.add('show');
  setTimeout(() => {
    document.getElementById('pcw-elim-overlay').classList.remove('show');
    pcwStartRound();
  }, 2600);
}

function pcwStartRound() {
  if (pcwActiveCountries.length <= 1) { pcwStopTimer(); pcwFinishGame(); return; }

  // الدور لازم يكون لأحد اللاعبين الأحياء فقط (اللي دولته لسا موجودة بـ
  // pcwActiveCountries) — الاختيار من pcwPlayers مباشرة كان يسمح برجوع
  // دور للاعب مقصى بالفعل.
  const turnEntry = pcwActiveCountries[Math.floor(Math.random() * pcwActiveCountries.length)];
  const turnPlayer = pcwPlayers[turnEntry.playerIdx];
  document.getElementById('pcw-turn-name').textContent = turnPlayer.name;
  const elimInput = document.getElementById('pcw-elim-input');
  if (elimInput) elimInput.value = '';
  pcwRenderCountriesGrid();
  show('countrywarparty');
  pcwStartTimer();
}

function pcwEliminateCountry(countryName) {
  const idx = pcwActiveCountries.findIndex(c => c.name === countryName);
  if (idx === -1) return;
  pcwStopTimer();

  const eliminatedEntry = pcwActiveCountries[idx];
  const eliminatedPlayer = pcwPlayers[eliminatedEntry.playerIdx];

  pcwActiveCountries.splice(idx, 1);
  pcwEliminatedNames.add(countryName);
  pcwRenderCountriesGrid();

  // مؤثر إقصاء: بطاقة أفتار+اسم + صوت كف + اهتزاز الشبكة (نفس مؤثر الروليت/حرب الدول الستريمر)
  try { fxSlapEliminatePlayer({ nickname: eliminatedPlayer.name, avatar: '' }, 'cwparty_slap'); } catch (e) {}
  const __pcwGrid = document.getElementById('pcw-countries-grid');
  if (__pcwGrid) { __pcwGrid.classList.remove('fx-shake'); void __pcwGrid.offsetWidth; __pcwGrid.classList.add('fx-shake'); }

  document.getElementById('pcw-elim-text').textContent = '💀 تم إقصاء ' + eliminatedPlayer.name;
  document.getElementById('pcw-elim-overlay').classList.add('show');
  setTimeout(() => {
    document.getElementById('pcw-elim-overlay').classList.remove('show');
    pcwStartRound();
  }, 2600);
}

// يقصي دولة عبر رقمها الثابت أو اسمها (مطابقة مرنة) — يُستخدم من حقل الإدخال
// بلوحة "حرب الدول" الجمعات، بديل الضغط المباشر على بطاقة الدولة.
function pcwEliminateByInput() {
  const input = document.getElementById('pcw-elim-input');
  const raw = (input.value || '').trim();
  if (!raw) return;

  let targetName = null;
  const asNum = parseInt(raw, 10);
  if (!isNaN(asNum) && String(asNum) === raw.trim()) {
    const found = pcwActiveCountries.find(c => c.num === asNum);
    if (found) targetName = found.name;
  }
  if (!targetName) {
    const normRaw = normalize(raw);
    const found = pcwActiveCountries.find(c => normalize(c.name) === normRaw);
    if (found) targetName = found.name;
  }
  if (!targetName) { toast('⚠️ ما لقيت دولة بهذا الرقم/الاسم'); return; }

  input.value = '';
  pcwEliminateCountry(targetName);
}

function pcwFinishGame() {
  const winnerEntry = pcwActiveCountries[0];
  const winner = winnerEntry ? pcwPlayers[winnerEntry.playerIdx] : null;
  document.getElementById('pcww-name').textContent = winner ? winner.name : '—';
  document.getElementById('pcww-label').textContent = winner
    ? (winnerEntry.flag + ' ' + winnerEntry.name + ' — آخر دولة باقية في لعبة الدول!')
    : 'انتهت اللعبة';
  show('countrywarparty-winner');
}

function pcwQuit() {
  if (!confirm('تبي تنهي اللعبة الحالية؟')) return;
  pcwStopTimer();
  show('party-home');
}