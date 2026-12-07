// ==================== SOLO GAME: لعبة التوقيت ====================
let TS_MAX_SECONDS = 30;
const TS_SEEN_KEY = 'ts_seen_times';

let tsSecretTime = 0;   // secret target, decimal seconds (0.1 - 29.9)
let tsRafId = null;
let tsStartTime = null;
let tsElapsed = 0;
let tsRunning = false;
let tsFinished = false;

function tsLoadSeen() {
  try { return JSON.parse(localStorage.getItem(TS_SEEN_KEY)) || []; } catch (e) { return []; }
}
function tsSaveSeen(list) {
  try { localStorage.setItem(TS_SEEN_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
}

// يختار وقتاً سرياً عشوائياً بدقة عُشر الثانية (0.1 إلى 29.9 — 299 احتمال،
// أكثر من 30 كما هو مطلوب)، وما يكرر نفس القيمة إلا بعد ما يجرب كل الاحتمالات.
function tsPickNextSecretTime() {
  let seen = tsLoadSeen();
  const allPossible = [];
  for (let i = 1; i <= TS_MAX_SECONDS * 10 - 1; i++) allPossible.push(i / 10);
  let available = allPossible.filter(t => !seen.includes(t));
  if (!available.length) {
    seen = [];
    available = allPossible;
  }
  const pick = available[Math.floor(Math.random() * available.length)];
  seen.push(pick);
  tsSaveSeen(seen);
  return pick;
}

function goSetupTimerSolo() { show('setup-timersolo'); }

function tsStart() {
  TS_MAX_SECONDS = modGetSetting('timersolo', 'maxSeconds', 30);
  tsSecretTime = tsPickNextSecretTime();
  tsElapsed = 0;
  tsRunning = false;
  tsFinished = false;

  show('timersolo');
  document.getElementById('ts-target-num').textContent = tsSecretTime.toFixed(2);
  document.getElementById('ts-clock-num').textContent = '0.00';
  document.getElementById('ts-btn-start').disabled = false;
  document.getElementById('ts-btn-stop').disabled = true;
}

function tsStartClock() {
  if (tsRunning || tsFinished) return;
  tsRunning = true;
  tsStartTime = performance.now();
  document.getElementById('ts-btn-start').disabled = true;
  document.getElementById('ts-btn-stop').disabled = false;

  function tick(now) {
    if (!tsRunning) return;
    tsElapsed = (now - tsStartTime) / 1000;
    if (tsElapsed >= TS_MAX_SECONDS) {
      tsElapsed = TS_MAX_SECONDS;
      document.getElementById('ts-clock-num').textContent = tsElapsed.toFixed(2);
      tsStopClock();
      return;
    }
    document.getElementById('ts-clock-num').textContent = tsElapsed.toFixed(2);
    tsRafId = requestAnimationFrame(tick);
  }
  tsRafId = requestAnimationFrame(tick);
}

function tsStopClock() {
  if (!tsRunning || tsFinished) return;
  tsRunning = false;
  tsFinished = true;
  soloRecordCompletion();
  if (tsRafId) { cancelAnimationFrame(tsRafId); tsRafId = null; }
  document.getElementById('ts-btn-start').disabled = true;
  document.getElementById('ts-btn-stop').disabled = true;

  // الفوز: الوقوف ضمن نفس الثانية الكاملة للوقت المطلوب (مثال: مطلوب 12.7 —
  // أي وقوف بين 12.0 و13.0 يُحتسب فوزاً).
  const won = Math.floor(tsElapsed) === Math.floor(tsSecretTime);

  if (won) {
    document.getElementById('tsw-emoji').textContent = '🎉';
    document.getElementById('tsw-title').textContent = 'أحسنت! 🏆';
    document.getElementById('tsw-message').textContent = 'وقفت عند ' + tsElapsed.toFixed(2) + ' ث — والوقت المطلوب كان ' + tsSecretTime.toFixed(2) + ' ث 🎯';
  } else {
    document.getElementById('tsw-emoji').textContent = '😔';
    document.getElementById('tsw-title').textContent = 'للأسف خسرت';
    document.getElementById('tsw-message').textContent = 'وقفت عند ' + tsElapsed.toFixed(2) + ' ث — والوقت المطلوب كان ' + tsSecretTime.toFixed(2) + ' ث';
  }

  setTimeout(() => show('timersolo-winner'), 400);
}

function tsQuit() {
  if (!tsFinished && tsRunning && !confirm('تبي تنهي الجولة الحالية؟')) return;
  if (tsRafId) { cancelAnimationFrame(tsRafId); tsRafId = null; }
  tsRunning = false;
  show('solo-home');
}