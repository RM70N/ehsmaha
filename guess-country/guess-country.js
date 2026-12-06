// ==================== SOLO GAME: توقع الدولة ====================
// Fixed data set, no AI — currency -> country, with accepted alternate
// spellings so the free-text answer isn't unfairly strict.
const GC_DATA = [
  { currency: 'الريال', country: 'السعودية', aliases: ['السعوديه', 'المملكة العربية السعودية', 'ksa', 'saudi', 'saudi arabia'] },
  { currency: 'الدرهم', country: 'الإمارات', aliases: ['الامارات', 'الامارات العربية المتحدة', 'الإمارات العربية المتحدة', 'uae'] },
  { currency: 'الجنيه', country: 'مصر', aliases: ['مصر العربية', 'egypt'] },
  { currency: 'الدينار', country: 'الكويت', aliases: ['kuwait'] },
  { currency: 'الليرة', country: 'سوريا', aliases: ['سورية', 'syria'] },
  { currency: 'الأوقية', country: 'موريتانيا', aliases: ['الاوقية', 'mauritania'] },
  { currency: 'الفرنك', country: 'جزر القمر', aliases: ['القمر', 'comoros'] },
  { currency: 'الشلن', country: 'الصومال', aliases: ['صومال', 'somalia'] },
  { currency: 'الدولار', country: 'أمريكا', aliases: ['امريكا', 'الولايات المتحدة', 'الولايات المتحدة الامريكية', 'usa', 'america', 'us'] },
  { currency: 'اليورو', country: 'فرنسا', aliases: ['france'] },
  { currency: 'الجنيه الإسترليني', country: 'بريطانيا', aliases: ['بريطانيا العظمى', 'انجلترا', 'إنجلترا', 'المملكة المتحدة', 'uk', 'england', 'britain'] },
  { currency: 'الين', country: 'اليابان', aliases: ['japan'] },
  { currency: 'اليوان', country: 'الصين', aliases: ['china'] },
  { currency: 'الروبل', country: 'روسيا', aliases: ['russia'] },
  { currency: 'الروبية', country: 'الهند', aliases: ['india'] },
  { currency: 'البيزو', country: 'المكسيك', aliases: ['مكسيك', 'mexico'] },
  { currency: 'الوون', country: 'كوريا الجنوبية', aliases: ['كوريا', 'south korea', 'korea'] },
  { currency: 'الكرونة', country: 'السويد', aliases: ['sweden'] }
];

const GC_SEEN_KEY = 'gc_seen_currencies';
let GC_TOTAL_SECONDS = 30;
let GC_MAX_ATTEMPTS = 3;

let gcCurrent = null;
let gcAttemptsUsed = 0;
let gcTimeLeft = GC_TOTAL_SECONDS;
let gcTimerInterval = null;
let gcWrongGuesses = [];
let gcFinished = false;

function gcLoadSeen() {
  try { return JSON.parse(localStorage.getItem(GC_SEEN_KEY)) || []; } catch (e) { return []; }
}
function gcSaveSeen(list) {
  try { localStorage.setItem(GC_SEEN_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
}

function gcPickNextCurrency() {
  let seen = gcLoadSeen();
  let available = GC_DATA.filter(d => !seen.includes(d.currency));
  if (!available.length) {
    // Player has seen every currency — reshuffle and start a fresh cycle.
    seen = [];
    available = GC_DATA;
  }
  const pick = available[Math.floor(Math.random() * available.length)];
  seen.push(pick.currency);
  gcSaveSeen(seen);
  return pick;
}

// Normalizes Arabic input for lenient-but-fair exact matching: strips
// leading "ال", diacritics, tatweel, spaces/punctuation, and unifies
// common letter variants (أ/إ/آ -> ا, ة -> ه, ى -> ي) plus lowercases
// Latin input for the English aliases.
function gcNormalize(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/^ال/, '')
    .replace(/\s+/g, '')
    .replace(/[^؀-ۿa-z0-9]/g, '');
}

function gcCheckAnswer(input, data) {
  const norm = gcNormalize(input);
  if (!norm) return false;
  const candidates = [data.country, ...data.aliases];
  return candidates.some(c => gcNormalize(c) === norm);
}

function gcStart() {
  GC_TOTAL_SECONDS = modGetSetting('guesscountry', 'totalSeconds', 30);
  GC_MAX_ATTEMPTS = modGetSetting('guesscountry', 'maxAttempts', 3);
  gcCurrent = gcPickNextCurrency();
  gcAttemptsUsed = 0;
  gcTimeLeft = GC_TOTAL_SECONDS;
  gcWrongGuesses = [];
  gcFinished = false;

  show('guesscountry');
  document.getElementById('gc-currency-word').textContent = gcCurrent.currency;
  document.getElementById('gc-timer-num').textContent = gcTimeLeft;
  document.getElementById('gc-timer-ring').className = 'gc-timer-ring';
  gcRenderAttempts();
  document.getElementById('gc-wrong-list').innerHTML = '';
  document.getElementById('gc-answer-input').value = '';
  document.getElementById('gc-answer-input').disabled = false;
  document.getElementById('gc-btn-submit').disabled = false;
  document.getElementById('gc-answer-input').focus();

  if (gcTimerInterval) clearInterval(gcTimerInterval);
  gcTimerInterval = setInterval(gcTick, 1000);
}

function gcTick() {
  gcTimeLeft--;
  const numEl = document.getElementById('gc-timer-num');
  const ringEl = document.getElementById('gc-timer-ring');
  numEl.textContent = gcTimeLeft;
  ringEl.className = 'gc-timer-ring' + (gcTimeLeft <= 5 ? ' danger' : gcTimeLeft <= 15 ? ' warn' : '');
  if (gcTimeLeft <= 0) {
    clearInterval(gcTimerInterval);
    gcTimerInterval = null;
    gcEnd(false, 'timeout');
  }
}

function gcRenderAttempts() {
  const row = document.getElementById('gc-attempts-row');
  row.innerHTML = '';
  for (let i = 0; i < GC_MAX_ATTEMPTS; i++) {
    const dot = document.createElement('div');
    dot.className = 'gc-attempt-dot' + (i < gcAttemptsUsed ? ' used' : '');
    row.appendChild(dot);
  }
}

function gcSubmit() {
  if (gcFinished) return;
  const input = document.getElementById('gc-answer-input');
  const text = input.value.trim();
  if (!text) return;

  if (gcCheckAnswer(text, gcCurrent)) {
    gcEnd(true);
    return;
  }

  gcAttemptsUsed++;
  gcWrongGuesses.push(text);
  gcRenderAttempts();
  const list = document.getElementById('gc-wrong-list');
  const item = document.createElement('div');
  item.className = 'gc-wrong-item';
  item.innerHTML = '❌ ' + esc(text);
  list.appendChild(item);
  input.value = '';
  toastFast('❌ إجابة غير صحيحة');

  if (gcAttemptsUsed >= GC_MAX_ATTEMPTS) {
    gcEnd(false, 'attempts');
  } else {
    input.focus();
  }
}

function gcEnd(won, reason) {
  if (gcFinished) return;
  gcFinished = true;
  soloRecordCompletion();
  if (gcTimerInterval) { clearInterval(gcTimerInterval); gcTimerInterval = null; }
  document.getElementById('gc-answer-input').disabled = true;
  document.getElementById('gc-btn-submit').disabled = true;

  if (won) {
    document.getElementById('gcw-emoji').textContent = '🎉';
    document.getElementById('gcw-title').textContent = 'أحسنت! 🏆';
    document.getElementById('gcw-message').textContent = 'صح! عملة "' + gcCurrent.currency + '" تُستخدم في ' + gcCurrent.country + '!';
  } else if (reason === 'timeout') {
    document.getElementById('gcw-emoji').textContent = '⏰';
    document.getElementById('gcw-title').textContent = 'للأسف خلصت الـ30 ثانية';
    document.getElementById('gcw-message').textContent = 'خسرت — الإجابة الصحيحة كانت ' + gcCurrent.country;
  } else {
    document.getElementById('gcw-emoji').textContent = '😔';
    document.getElementById('gcw-title').textContent = 'للأسف خسرت';
    document.getElementById('gcw-message').textContent = 'ما خمنت الدولة — الإجابة الصحيحة كانت ' + gcCurrent.country;
  }

  setTimeout(() => show('guesscountry-winner'), 400);
}

function gcQuit() {
  if (!gcFinished && !confirm('تبي تنهي الجولة الحالية؟')) return;
  if (gcTimerInterval) { clearInterval(gcTimerInterval); gcTimerInterval = null; }
  show('solo-home');
}

function goSetupGuessCountry() { show('setup-guesscountry'); }