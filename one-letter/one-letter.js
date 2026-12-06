// ==================== SOLO GAME: تحدي الحرف الواحد ====================
// Easy fallback topics, used instantly while Gemini generates a topic in the
// background, and as a safety net if the Gemini call fails entirely.
const OL_FALLBACK_TOPICS = [
  'سيارات', 'حيوانات', 'فواكه', 'ألوان', 'مدن', 'أكل', 'مشروبات', 'رياضات',
  'أفلام كرتون', 'ألعاب فيديو', 'مهن', 'أدوات مطبخ', 'خضروات', 'حشرات',
  'كواكب', 'طيور', 'أسماك', 'ملابس', 'أدوات مدرسية', 'وسائل نقل'
];

let olTopic = '';
let olRound = 0;          // 0-based index of the current answer being collected (0..4)
let olScore = 0;
let olAnswers = [];       // { text, correct, reason }
let olBusy = false;       // true while a Gemini validation call is in-flight
// Topics already used this tab session (replays included) — excluded from both
// the fallback picker and the AI prompt so replaying oneLetterStart never
// repeats the same topic twice in a row, same pattern as ptop10UsedTopics.
let olUsedTopics = [];

function oneLetterRandomFallbackTopic() {
  const pool = OL_FALLBACK_TOPICS.filter(t => !olUsedTopics.includes(t));
  const list = pool.length ? pool : OL_FALLBACK_TOPICS;
  return list[Math.floor(Math.random() * list.length)];
}

async function oneLetterStart() {
  olTopic = '';
  olRound = 0;
  olScore = 0;
  olAnswers = [];
  olBusy = false;

  ownerLogPlayEvent('solo_play', 'oneletter', 'تحدي الحرف الواحد', (currentUsername || (currentUser && currentUser.email) || null), 'solo');

  show('oneletter');
  document.getElementById('ol-topic-word').textContent = '...';
  oneLetterRenderProgress();
  oneLetterRenderAnswers();
  oneLetterSetInputEnabled(false);

  // Show a fallback topic immediately so the player never stares at "..." —
  // if Gemini responds in time we swap it in before they start typing.
  const quickTopic = oneLetterRandomFallbackTopic();
  document.getElementById('ol-topic-word').textContent = quickTopic;
  olTopic = quickTopic;

  const prompt = 'اقترح موضوعاً واحداً سهلاً جداً بالعربية لعبة "اذكر 5 أشياء" (مثل: سيارات، فواكه، ألوان). ' +
                 'اكتب كلمة أو كلمتين فقط بدون أي شرح أو علامات ترقيم أو تنسيق.' +
                 (olUsedTopics.length ? ' لا تقترح أي من هذي المواضيع (استُخدمت قبل): ' + olUsedTopics.join('، ') + '.' : '');
  const aiTopic = await geminiCall(prompt, 12000);
  if (aiTopic) {
    const cleaned = aiTopic.replace(/["'.\n*#-]/g, '').trim();
    if (cleaned && cleaned.length <= 24 && !olUsedTopics.includes(cleaned)) {
      olTopic = cleaned;
      document.getElementById('ol-topic-word').textContent = olTopic;
    }
  }
  olUsedTopics.push(olTopic);

  oneLetterSetInputEnabled(true);
  document.getElementById('ol-answer-input').focus();
}

function oneLetterSetInputEnabled(enabled) {
  document.getElementById('ol-answer-input').disabled = !enabled;
  document.getElementById('ol-btn-submit').disabled = !enabled;
  if (enabled) document.getElementById('ol-answer-input').value = '';
}

function oneLetterRenderProgress() {
  const row = document.getElementById('ol-progress-row');
  row.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const dot = document.createElement('div');
    let cls = 'ol-dot';
    if (i < olAnswers.length) cls += olAnswers[i].correct ? ' correct' : ' wrong';
    else if (i === olRound) cls += ' current';
    dot.className = cls;
    dot.textContent = i < olAnswers.length ? (olAnswers[i].correct ? '✓' : '✕') : (i + 1);
    row.appendChild(dot);
  }
}

function oneLetterRenderAnswers() {
  const list = document.getElementById('ol-answers-list');
  if (!olAnswers.length) { list.innerHTML = ''; return; }
  list.innerHTML = olAnswers.map(a => `
    <div class="ol-answer-item ${a.correct ? 'correct' : 'wrong'}">
      <div class="ol-answer-icon">${a.correct ? '✅' : '❌'}</div>
      <div>
        <div class="ol-answer-text">${esc(a.text)}</div>
        ${a.reason ? `<div class="ol-answer-reason">${esc(a.reason)}</div>` : ''}
      </div>
    </div>
  `).join('');
}

function oneLetterBuildPrompt(text) {
  return `الموضوع هو: "${olTopic}". اللاعب كتب الإجابة: "${text}". ` +
    'هل هذه الإجابة شيء حقيقي ومنطقي يرتبط بهذا الموضوع، حتى لو كانت غير شائعة أو غير محفوظة في قائمة جاهزة؟ ' +
    'كن متساهلاً: اقبل أي إجابة معقولة ومرتبطة بالموضوع بأي شكل. ' +
    'رد فقط بصيغة JSON بدون أي نص إضافي وبدون علامات markdown، بالشكل التالي: ' +
    '{"correct": true or false, "reason": "سبب قصير جداً بالعربية"}';
}

function oneLetterParseAiReply(aiReply) {
  if (!aiReply) return null;
  try {
    const jsonMatch = aiReply.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : aiReply);
    // Gemini sometimes writes "correct" as the string "true"/"false" instead of
    // a real JSON boolean even when told to reply with strict JSON — without this
    // it fails the boolean check below and the player's answer gets treated as
    // "AI verification unavailable" (or silently as wrong) despite the model
    // actually having judged it correct.
    let correct = parsed.correct;
    if (typeof correct === 'string') correct = correct.trim().toLowerCase() === 'true';
    if (typeof correct === 'boolean') {
      return { correct, reason: (parsed.reason || '').toString().slice(0, 80) };
    }
  } catch (err) { /* fall through to null */ }
  return null;
}

// Asks Gemini to validate the answer, retrying once quickly on failure.
// Returns null (not a wrong answer) if AI verification is unavailable after
// both attempts — the caller must not silently count this as correct.
// timeoutMs of 25s (not the old 6s) matters here specifically: Gemini's
// "high demand" periods have been observed taking 17-30s to respond even
// though the request eventually succeeds, so a short timeout was aborting
// perfectly good in-flight requests and surfacing "AI verification
// unavailable" on every single answer.
async function oneLetterVerifyAnswer(text) {
  const prompt = oneLetterBuildPrompt(text);
  let result = oneLetterParseAiReply(await geminiCall(prompt, 25000));
  if (!result) result = oneLetterParseAiReply(await geminiCall(prompt, 15000));
  return result;
}

async function oneLetterSubmit() {
  if (olBusy) return;
  const input = document.getElementById('ol-answer-input');
  const text = input.value.trim();
  if (!text) return;

  const dupExisting = olAnswers.some(a => a.text.trim().toLowerCase() === text.toLowerCase());
  if (dupExisting) {
    toast('⚠️ كررت إجابة سابقة، جرّب شيء ثاني');
    return;
  }

  olBusy = true;
  oneLetterSetInputEnabled(false);
  document.getElementById('ol-checking').classList.add('show');

  const result = await oneLetterVerifyAnswer(text);

  document.getElementById('ol-checking').classList.remove('show');
  olBusy = false;

  if (!result) {
    toast('⚠️ التحقق الذكي مو متاح حالياً — جرّب إرسال إجابتك مرة أخرى بعد قليل');
    oneLetterSetInputEnabled(true);
    input.value = text;
    document.getElementById('ol-answer-input').focus();
    return;
  }

  olAnswers.push({ text, correct: result.correct, reason: result.reason });
  if (result.correct) { olScore++; toastFast('✅ إجابة صحيحة!'); }
  else { toastFast('❌ ' + (result.reason || 'إجابة غير مرتبطة')); }

  oneLetterRenderProgress();
  oneLetterRenderAnswers();
  olRound++;

  if (olRound >= 5) {
    setTimeout(oneLetterFinish, 500);
  } else {
    oneLetterSetInputEnabled(true);
    document.getElementById('ol-answer-input').focus();
  }
}

function oneLetterFinish() {
  soloRecordCompletion();
  document.getElementById('olw-score').textContent = olScore + ' / 5';
  let title, message;
  if (olScore === 5) { title = 'إنجاز مثالي! 🏆'; message = 'خمس من خمس! ما شاء الله عليك، عبقري!'; }
  else if (olScore >= 3) { title = 'أحسنت! 👏'; message = 'نتيجة قوية، استمر على هذا المستوى!'; }
  else if (olScore >= 1) { title = 'محاولة جيدة 💪'; message = 'ما بأس، جرّب مرة ثانية بموضوع جديد!'; }
  else { title = 'لا بأس! 🙂'; message = 'المرة الجاية بتكون أفضل، جرّب موضوع جديد!'; }
  document.getElementById('olw-title').textContent = title;
  document.getElementById('olw-message').textContent = message;
  show('oneletter-winner');
}

function oneLetterQuit() {
  if (olAnswers.length > 0 && olRound < 5) {
    if (!confirm('تبي تنهي التحدي الحالي؟')) return;
  }
  show('solo-home');
}

function goSetupOneLetter() { show('setup-oneletter'); }