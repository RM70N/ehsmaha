// ==================== SOLO GAME: حفظ الأزرار ====================
const MB_GRID_SIZE = 9;
let MB_START_LENGTH = 3;
let MB_MAX_LEVEL = 15;   // reaching this level = full win
let MB_FLASH_MS = 600;
let MB_GAP_MS = 250;

let mbSequence = [];       // array of button indices (0-8), grows by 1 each level
let mbPlayerStep = 0;      // how many of mbSequence the player has correctly repeated so far
let mbLevel = 1;
let mbAcceptingInput = false;
let mbPlaying = false;     // true once the game has started (used by mbQuit's confirm gate)

function goSetupMemoryButtons() { show('setup-memorybuttons'); }

function mbBuildGrid() {
  const grid = document.getElementById('mb-grid');
  grid.innerHTML = '';
  for (let i = 0; i < MB_GRID_SIZE; i++) {
    const btn = document.createElement('button');
    btn.className = 'mb-btn';
    btn.dataset.i = i;
    btn.onclick = () => mbHandlePlayerPress(i);
    grid.appendChild(btn);
  }
}

function mbStart() {
  MB_START_LENGTH = modGetSetting('memorybuttons', 'startLength', 3);
  MB_MAX_LEVEL = modGetSetting('memorybuttons', 'maxLevel', 15);
  MB_FLASH_MS = modGetSetting('memorybuttons', 'flashMs', 600);
  MB_GAP_MS = modGetSetting('memorybuttons', 'gapMs', 250);
  mbSequence = [];
  for (let i = 0; i < MB_START_LENGTH; i++) mbSequence.push(Math.floor(Math.random() * MB_GRID_SIZE));
  mbLevel = 1;
  mbPlayerStep = 0;
  mbAcceptingInput = false;
  mbPlaying = true;

  ownerLogPlayEvent('solo_play', 'memorybuttons', 'حفظ الأزرار', (currentUsername || (currentUser && currentUser.email) || null), 'solo');

  show('memorybuttons');
  mbBuildGrid();
  document.getElementById('mb-level-num').textContent = mbLevel;
  mbSetButtonsDisabled(true);
  setTimeout(() => mbPlaySequence(), 500);
}

function mbSetButtonsDisabled(disabled) {
  document.querySelectorAll('#mb-grid .mb-btn').forEach(b => b.classList.toggle('disabled', disabled));
}

function mbPlaySequence() {
  mbAcceptingInput = false;
  mbSetButtonsDisabled(true);
  document.getElementById('mb-status').textContent = 'شاهد الترتيب...';

  let i = 0;
  function step() {
    if (i >= mbSequence.length) {
      mbAcceptingInput = true;
      mbPlayerStep = 0;
      mbSetButtonsDisabled(false);
      document.getElementById('mb-status').textContent = 'دورك! كرر نفس الترتيب';
      return;
    }
    const idx = mbSequence[i];
    const btn = document.querySelector(`#mb-grid .mb-btn[data-i="${idx}"]`);
    btn.classList.add('lit');
    setTimeout(() => {
      btn.classList.remove('lit');
      i++;
      setTimeout(step, MB_GAP_MS);
    }, MB_FLASH_MS);
  }
  step();
}

function mbHandlePlayerPress(idx) {
  if (!mbAcceptingInput) return;

  const btn = document.querySelector(`#mb-grid .mb-btn[data-i="${idx}"]`);
  btn.classList.add('lit');
  setTimeout(() => btn.classList.remove('lit'), 200);

  if (idx !== mbSequence[mbPlayerStep]) {
    mbAcceptingInput = false;
    mbLose();
    return;
  }

  mbPlayerStep++;
  if (mbPlayerStep >= mbSequence.length) {
    mbAcceptingInput = false;
    if (mbLevel >= MB_MAX_LEVEL) {
      mbWin();
      return;
    }
    mbLevel++;
    mbSequence.push(Math.floor(Math.random() * MB_GRID_SIZE));
    document.getElementById('mb-level-num').textContent = mbLevel;
    document.getElementById('mb-status').textContent = 'ممتاز! المستوى التالي...';
    setTimeout(() => mbPlaySequence(), 900);
  }
}

function mbLose() {
  mbPlaying = false;
  soloRecordCompletion();
  document.getElementById('mbw-emoji').textContent = '😔';
  document.getElementById('mbw-title').textContent = 'خسرت!';
  document.getElementById('mbw-message').textContent = 'وصلت للمستوى ' + mbLevel + ' — جرّب مرة ثانية!';
  setTimeout(() => show('memorybuttons-winner'), 500);
}

function mbWin() {
  mbPlaying = false;
  soloRecordCompletion();
  document.getElementById('mbw-emoji').textContent = '🏆';
  document.getElementById('mbw-title').textContent = 'فوز كامل! 🎉';
  document.getElementById('mbw-message').textContent = 'أنهيت كل الـ ' + MB_MAX_LEVEL + ' مستوى! ذاكرة خارقة!';
  setTimeout(() => show('memorybuttons-winner'), 500);
}

function mbQuit() {
  if (mbPlaying && !confirm('تبي تنهي اللعبة الحالية؟')) return;
  mbPlaying = false;
  mbAcceptingInput = false;
  show('solo-home');
}