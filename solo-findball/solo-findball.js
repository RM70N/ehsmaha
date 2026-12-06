// نفس آلية الأكواب/الخلط/منع التكرار المستخدمة بنسخة الستريمر، لكن حالة
// مستقلة تماماً (بدون أي مشاركة مع findball* الخاصة بالستريمر) ولاعب واحد
// يضغط على الكوب مباشرة بدل تخمين بالشات — نفس اتفاقية الملف (قارن
// timersolo مقابل otimer): كل نسخة حلقة لعب مستقلة كاملة.
let findballSoloSlotOfCup = {};
let findballSoloCupInSlot = {};
let findballSoloBallCup = null;
let findballSoloLastWinningSlot = null;
let findballSoloRoundNum = 0;
let findballSoloShuffling = false;
let findballSoloActive = false;
let findballSoloGuessable = false;
let findballSoloTimerInterval = null;
let findballSoloTimeLeft = 0;
let FINDBALLSOLO_GUESS_TIMER_SECONDS = 10;
let FINDBALLSOLO_SHUFFLE_MIN_MS = 6000;
let FINDBALLSOLO_SHUFFLE_SPEEDUP_PERCENT = 15;
let FINDBALLSOLO_SHUFFLE_FLOOR_MS = 1800;
let FINDBALLSOLO_SWAP_COUNT = 6;

function goSetupFindballSolo() { show('setup-findballsolo'); }

function findballSoloStart() {
  FINDBALLSOLO_GUESS_TIMER_SECONDS = modGetSetting('findballsolo', 'guessTimerSeconds', 10);
  FINDBALLSOLO_SHUFFLE_MIN_MS = modGetSetting('findballsolo', 'shuffleMinMs', 6000);
  FINDBALLSOLO_SHUFFLE_SPEEDUP_PERCENT = modGetSetting('findballsolo', 'shuffleSpeedupPercent', 15);
  FINDBALLSOLO_SHUFFLE_FLOOR_MS = modGetSetting('findballsolo', 'shuffleMinFloorMs', 1800);
  FINDBALLSOLO_SWAP_COUNT = modGetSetting('findballsolo', 'swapCount', 6);
  findballSoloClearTimer();
  findballSoloRoundNum = 0;
  findballSoloLastWinningSlot = null;
  findballSoloActive = true;
  document.getElementById('findballsolo-timer-box').style.display = 'none';
  show('findballsolo');
  findballSoloNextRound();
}

function findballSoloQuit() {
  findballSoloClearTimer();
  findballSoloActive = false;
  show('solo-home');
}

function findballSoloNextRound() {
  findballSoloRoundNum++;
  document.getElementById('findballsolo-round-num').textContent = findballSoloRoundNum;
  document.getElementById('findballsolo-status-msg').textContent = 'إخفاء الكورة...';
  findballSoloBuildCups();
  findballSoloHideBall();
}

function findballSoloBuildCups() {
  findballSoloSlotOfCup = { a: 1, b: 2, c: 3 };
  findballSoloCupInSlot = { 1: 'a', 2: 'b', 3: 'c' };
  const wrap = document.getElementById('findballsolo-cups');
  wrap.innerHTML = ['a', 'b', 'c'].map(cupId => `
    <div class="findball-cup" id="findballsolo-cup-${cupId}" data-cup="${cupId}" style="left:${FINDBALL_CUP_LEFT_PCT[findballSoloSlotOfCup[cupId]]}%" onclick="findballSoloGuess(${findballSoloSlotOfCup[cupId]})">
      <div class="findball-ball" id="findballsolo-ball-${cupId}"></div>
      <div class="findball-cup-body"><div class="findball-cup-num" id="findballsolo-cup-num-${cupId}">${findballSoloSlotOfCup[cupId]}</div></div>
    </div>
  `).join('');
}

function findballSoloRedrawNumbers() {
  ['a', 'b', 'c'].forEach(cupId => {
    document.getElementById('findballsolo-cup-num-' + cupId).textContent = findballSoloSlotOfCup[cupId];
    // Click handler must target the CURRENT slot of this cup, not the slot it had when built.
    document.getElementById('findballsolo-cup-' + cupId).setAttribute('onclick', 'findballSoloGuess(' + findballSoloSlotOfCup[cupId] + ')');
  });
}

function findballSoloHideBall() {
  const hiddenSlot = 1 + Math.floor(Math.random() * 3);
  const cupId = findballSoloCupInSlot[hiddenSlot];
  const cupEl = document.getElementById('findballsolo-cup-' + cupId);
  const ballEl = document.getElementById('findballsolo-ball-' + cupId);

  cupEl.classList.add('lifted');
  setTimeout(() => {
    ballEl.classList.add('show');
    setTimeout(() => {
      cupEl.classList.remove('lifted');
      setTimeout(() => {
        ballEl.classList.remove('show');
        document.getElementById('findballsolo-status-msg').textContent = 'الأكواب تتبادل الأماكن...';
        findballSoloShuffle(cupId);
      }, 500);
    }, 700);
  }, 500);
}

function findballSoloShuffle(ballCupId) {
  if (findballSoloShuffling) return;
  findballSoloShuffling = true;

  const speedupFactor = Math.pow(1 - (FINDBALLSOLO_SHUFFLE_SPEEDUP_PERCENT / 100), Math.max(0, findballSoloRoundNum - 1));
  const totalDuration = Math.max(FINDBALLSOLO_SHUFFLE_FLOOR_MS, FINDBALLSOLO_SHUFFLE_MIN_MS * speedupFactor);
  const swaps = FINDBALLSOLO_SWAP_COUNT + Math.min(6, findballSoloRoundNum - 1);
  const stepMs = Math.max(180, totalDuration / swaps);

  ['a', 'b', 'c'].forEach(cupId => document.getElementById('findballsolo-cup-' + cupId).classList.add('shuffling'));

  let step = 0;
  function doSwap() {
    step++;
    const cupIds = ['a', 'b', 'c'];
    const cupA = cupIds[Math.floor(Math.random() * 3)];
    let cupB = cupIds[Math.floor(Math.random() * 3)];
    while (cupB === cupA) cupB = cupIds[Math.floor(Math.random() * 3)];

    const slotA = findballSoloSlotOfCup[cupA], slotB = findballSoloSlotOfCup[cupB];
    findballSoloSlotOfCup[cupA] = slotB; findballSoloSlotOfCup[cupB] = slotA;
    findballSoloCupInSlot[slotA] = cupB; findballSoloCupInSlot[slotB] = cupA;
    document.getElementById('findballsolo-cup-' + cupA).style.left = FINDBALL_CUP_LEFT_PCT[slotB] + '%';
    document.getElementById('findballsolo-cup-' + cupB).style.left = FINDBALL_CUP_LEFT_PCT[slotA] + '%';

    if (step < swaps) {
      setTimeout(doSwap, stepMs);
    } else {
      let finalSlot = findballSoloSlotOfCup[ballCupId];
      if (finalSlot === findballSoloLastWinningSlot) {
        const otherCupIds = ['a', 'b', 'c'].filter(id => id !== ballCupId);
        const swapPartner = otherCupIds[Math.floor(Math.random() * otherCupIds.length)];
        const slotBall = findballSoloSlotOfCup[ballCupId], slotPartner = findballSoloSlotOfCup[swapPartner];
        findballSoloSlotOfCup[ballCupId] = slotPartner; findballSoloSlotOfCup[swapPartner] = slotBall;
        findballSoloCupInSlot[slotBall] = swapPartner; findballSoloCupInSlot[slotPartner] = ballCupId;
        document.getElementById('findballsolo-cup-' + ballCupId).style.left = FINDBALL_CUP_LEFT_PCT[slotPartner] + '%';
        document.getElementById('findballsolo-cup-' + swapPartner).style.left = FINDBALL_CUP_LEFT_PCT[slotBall] + '%';
        finalSlot = findballSoloSlotOfCup[ballCupId];
      }

      ['a', 'b', 'c'].forEach(cupId => document.getElementById('findballsolo-cup-' + cupId).classList.remove('shuffling'));
      findballSoloRedrawNumbers();
      findballSoloBallCup = finalSlot;
      findballSoloLastWinningSlot = finalSlot;
      findballSoloShuffling = false;
      findballSoloOpenGuessing();
    }
  }
  setTimeout(doSwap, stepMs);
}

function findballSoloOpenGuessing() {
  findballSoloGuessable = true;
  ['a', 'b', 'c'].forEach(cupId => document.getElementById('findballsolo-cup-' + cupId).classList.add('guessable'));
  document.getElementById('findballsolo-status-msg').textContent = 'اضغط على الكوب اللي فيه الكورة!';
  findballSoloStartTimer();
}

function findballSoloClearTimer() {
  if (findballSoloTimerInterval) { clearInterval(findballSoloTimerInterval); findballSoloTimerInterval = null; }
}

function findballSoloStartTimer() {
  findballSoloClearTimer();
  findballSoloTimeLeft = FINDBALLSOLO_GUESS_TIMER_SECONDS;
  const box = document.getElementById('findballsolo-timer-box');
  const num = document.getElementById('findballsolo-timer-num');
  box.style.display = 'block';
  box.classList.remove('danger');
  num.textContent = findballSoloTimeLeft;
  findballSoloTimerInterval = setInterval(() => {
    findballSoloTimeLeft--;
    num.textContent = findballSoloTimeLeft;
    if (findballSoloTimeLeft <= 3) box.classList.add('danger');
    if (findballSoloTimeLeft <= 0) {
      findballSoloClearTimer();
      if (findballSoloGuessable) findballSoloReveal(null); // خلص الوقت بدون تخمين = خسارة
    }
  }, 1000);
}

function findballSoloGuess(slotGuessed) {
  if (!findballSoloGuessable || !findballSoloActive) return;
  findballSoloReveal(slotGuessed);
}

function findballSoloReveal(slotGuessed) {
  findballSoloGuessable = false;
  findballSoloClearTimer();
  document.getElementById('findballsolo-timer-box').style.display = 'none';
  ['a', 'b', 'c'].forEach(cupId => document.getElementById('findballsolo-cup-' + cupId).classList.remove('guessable'));

  const winningSlot = findballSoloBallCup;
  const winningCupId = findballSoloCupInSlot[winningSlot];
  const cupEl = document.getElementById('findballsolo-cup-' + winningCupId);
  const ballEl = document.getElementById('findballsolo-ball-' + winningCupId);
  cupEl.classList.add('lifted');
  ballEl.classList.add('show');

  ['a', 'b', 'c'].forEach(cupId => {
    const el = document.getElementById('findballsolo-cup-' + cupId);
    el.classList.add(cupId === winningCupId ? 'correct' : 'wrong');
  });

  const isWin = slotGuessed === winningSlot;
  setTimeout(() => {
    if (isWin) {
      document.getElementById('findballsolo-status-msg').textContent = '✅ صح! الجولة القادمة أسرع...';
      setTimeout(findballSoloNextRound, 1200);
    } else {
      findballSoloActive = false;
      findballSoloShowResult(false);
    }
  }, 900);
}

function findballSoloShowResult(isWin) {
  document.getElementById('findballsolow-emoji').textContent = isWin ? '🎉' : '😅';
  document.getElementById('findballsolow-title').textContent = isWin ? '🏆 ما تخطئ!' : '❌ خسرت الجولة';
  document.getElementById('findballsolow-round').textContent = findballSoloRoundNum;
  show('findballsolo-winner');
}