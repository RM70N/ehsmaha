
// ==================== GIFTS TOOLS (gifts*) ====================
// كل الأدوات هنا تتعامل مباشرة مع نفس مخزن SCORE_KEY (scoreLoad/scoreSave) —
// الفرق عن نظام "فعاليات" إن هذي أدوات دقيقة تستهدف ستريمر ولاعب محدّدين
// بالاسم، بدل تأثيرات عامة على الجولة الحالية فقط.

// يبحث عن uid داخل قائمة ستريمر معيّن بمطابقة nickname (case-insensitive) —
// nickname هو الهوية الوحيدة المتاحة هنا (مو حساب الموقع)، لأن بيانات الفوز
// أصلاً تُبنى من مشاهدي البث المباشر (TikTok/إلخ)، مو مستخدمي الموقع.
function giftsFindUidByNickname(streamerBoard, nickname) {
  const target = nickname.trim().toLowerCase();
  for (const [uid, v] of Object.entries(streamerBoard || {})) {
    if ((v.nickname || '').trim().toLowerCase() === target) return uid;
  }
  return null;
}

function giftsShowList() {
  document.getElementById('gifts-body-list').style.display = 'block';
  document.getElementById('gifts-body-form').style.display = 'none';
}

function giftsRenderPanel() {
  giftsShowList();
  const grid = document.getElementById('gifts-grid');
  grid.innerHTML = GIFTS_CATALOG.map(g => `
    <div class="events-card${g.danger ? ' danger' : ''}" onclick="giftsOpen('${g.key}')">
      <div class="events-card-name">${esc(g.name)}</div>
      <div class="events-card-desc">${esc(g.desc)}</div>
    </div>
  `).join('');
}

function giftsOpen(key) {
  const g = GIFTS_CATALOG.find(x => x.key === key);
  if (!g) return;
  document.getElementById('gifts-body-list').style.display = 'none';
  document.getElementById('gifts-body-form').style.display = 'block';
  document.getElementById('gifts-form-title').textContent = g.name;
  document.getElementById('gifts-form-fields').innerHTML = g.render();
  if (g.afterRender) g.afterRender();
}

// ---- أدوات مشتركة لبناء نماذج الإدخال (streamer + nickname + عدد، إلخ) ----
function giftsFieldStreamer(id, label) {
  return `<div class="field"><label>${esc(label || 'يوزر الستريمر')}</label><input type="text" id="${id}" placeholder="مثال: streamer_king" autocomplete="off" /></div>`;
}
function giftsFieldNickname(id, label) {
  return `<div class="field"><label>${esc(label || 'اسم اللاعب بقائمة المتصدرين')}</label><input type="text" id="${id}" placeholder="الاسم كما يظهر بالقائمة..." autocomplete="off" /></div>`;
}
function giftsFieldNumber(id, label, def) {
  return `<div class="field"><label>${esc(label)}</label><input type="number" id="${id}" value="${def != null ? def : ''}" /></div>`;
}
function giftsFieldBtn(label, onclick) {
  return `<button type="button" class="btn-primary" style="margin-top:10px;" onclick="${onclick}">${esc(label)}</button><div class="status-msg" id="gifts-status"></div>`;
}
function giftsStatus(msg, isErr) {
  const el = document.getElementById('gifts-status');
  if (el) { el.className = 'status-msg' + (isErr ? ' err' : ' ok'); el.textContent = msg; }
  toast(msg);
}

// ---- 1) زيادة نقاط ----
function giftsAddPoints() {
  const streamer = document.getElementById('gifts-add-streamer').value.trim();
  const nickname = document.getElementById('gifts-add-nickname').value.trim();
  const amount = parseInt(document.getElementById('gifts-add-amount').value);
  if (!streamer || !nickname || isNaN(amount)) { giftsStatus('⚠️ لازم تعبّي كل الحقول', true); return; }
  const db = scoreLoad();
  const board = db[streamer] || {};
  const uid = giftsFindUidByNickname(board, nickname);
  if (!uid) { giftsStatus('⚠️ ما لقيت هذا الاسم بقائمة هذا الستريمر', true); return; }
  board[uid].wins = (board[uid].wins || 0) + amount;
  db[streamer] = board;
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تمت إضافة ' + amount + ' نقطة لـ ' + nickname);
}

// ---- 2) خصم نقاط ----
function giftsDeductPoints() {
  const streamer = document.getElementById('gifts-deduct-streamer').value.trim();
  const nickname = document.getElementById('gifts-deduct-nickname').value.trim();
  const amount = parseInt(document.getElementById('gifts-deduct-amount').value);
  if (!streamer || !nickname || isNaN(amount)) { giftsStatus('⚠️ لازم تعبّي كل الحقول', true); return; }
  const db = scoreLoad();
  const board = db[streamer] || {};
  const uid = giftsFindUidByNickname(board, nickname);
  if (!uid) { giftsStatus('⚠️ ما لقيت هذا الاسم بقائمة هذا الستريمر', true); return; }
  board[uid].wins = Math.max(0, (board[uid].wins || 0) - amount);
  db[streamer] = board;
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تم خصم ' + amount + ' نقطة من ' + nickname);
}

// ---- 3) الفائزون — كل قوائم كل الستريمرز مجمّعة تحت اسم كل ستريمر ----
// يبني نفس HTML قائمة الفائزين، لكن من db جاهز بالذاكرة (بعد الدمج مع
// فايرستور) بدل قراءة scoreLoad() المحلية وحدها — يُستخدم من
// giftsRenderWinnersViewLive بعد ما يجيب أحدث نسخة من فايرستور.
function giftsBuildWinnersHtml(db) {
  const streamers = Object.keys(db).sort();
  if (!streamers.length) return '<div class="owner-empty">ما فيه أي بيانات فوز مسجّلة بعد</div>';
  return streamers.map(streamer => {
    const board = db[streamer];
    const rows = Object.values(board).sort((a, b) => (b.wins || 0) - (a.wins || 0));
    const rowsHtml = rows.map((v, i) => {
      const rank = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i+1}`;
      return `<div class="owner-row"><div class="owner-row-main"><div class="owner-row-name">${rank} ${esc(v.nickname)}</div></div><div class="events-card-desc">${v.wins || 0} 🏆</div></div>`;
    }).join('');
    return `<div class="events-section-label">📡 ${esc(streamer === '__global__' ? 'بدون ستريمر محدّد' : streamer)}</div><div class="owner-list">${rowsHtml || '<div class="owner-empty">قائمة فاضية</div>'}</div>`;
  }).join('');
}

// نسخة متزامنة (sync) من نفس البيانات المحلية فقط — تُستخدم كحالة أولية سريعة
// (loading placeholder) لحد ما يوصل الجلب الحي من فايرستور، حتى لا تظهر الشاشة
// فاضية لحظياً. لا تعتمد عليها وحدها لعرض نهائي — استخدم giftsRenderWinnersViewLive.
function giftsRenderWinnersView() {
  return giftsBuildWinnersHtml(scoreLoad());
}

// الجلب الحي الفعلي: يقرأ مباشرة من مجموعة leaderboards بفايرستور (المصدر
// الموحّد لكل الستريمرز، بغض النظر عن جهاز/متصفح مين يفتح هذي الشاشة) ويدمجه
// مع البيانات المحلية بنفس منطق scoreMergeBoards — هذا يحل مشكلة "ستريمر ما
// يطلع" اللي تصير لو بيانات ذلك الستريمر موجودة بمتصفحه بس ما انرفعت لفايرستور
// بعد، أو موجودة بفايرستور لكن جهاز المالك نفسه ما مرّ عليها بعد.
async function giftsRenderWinnersViewLive(targetElementId) {
  const el = document.getElementById(targetElementId);
  if (!el) return;
  el.innerHTML = '<div class="owner-empty">جارِ التحميل...</div>';
  if (!fb || !currentUser) { el.innerHTML = giftsBuildWinnersHtml(scoreLoad()); return; }
  try {
    const snap = await fb.getDocs(fb.collection(fb.db, 'leaderboards'));
    const remoteDb = {};
    snap.forEach(d => { remoteDb[d.id] = d.data(); });
    const merged = scoreMergeBoards(scoreLoad(), remoteDb);
    el.innerHTML = giftsBuildWinnersHtml(merged);
  } catch (err) {
    // فشل الجلب الحي — نعرض على الأقل البيانات المحلية بدل شاشة فاضية
    el.innerHTML = giftsBuildWinnersHtml(scoreLoad());
  }
}

// ---- 4) نقل نقاط بين لاعبين بنفس الستريمر ----
function giftsTransferPoints() {
  const streamer = document.getElementById('gifts-transfer-streamer').value.trim();
  const fromName = document.getElementById('gifts-transfer-from').value.trim();
  const toName = document.getElementById('gifts-transfer-to').value.trim();
  const amount = parseInt(document.getElementById('gifts-transfer-amount').value);
  if (!streamer || !fromName || !toName || isNaN(amount)) { giftsStatus('⚠️ لازم تعبّي كل الحقول', true); return; }
  const db = scoreLoad();
  const board = db[streamer] || {};
  const fromUid = giftsFindUidByNickname(board, fromName);
  const toUid = giftsFindUidByNickname(board, toName);
  if (!fromUid || !toUid) { giftsStatus('⚠️ ما لقيت أحد الاسمين بقائمة هذا الستريمر', true); return; }
  if ((board[fromUid].wins || 0) < amount) { giftsStatus('⚠️ ما عنده نقاط كافية للنقل', true); return; }
  board[fromUid].wins -= amount;
  board[toUid].wins = (board[toUid].wins || 0) + amount;
  db[streamer] = board;
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تم نقل ' + amount + ' نقطة من ' + fromName + ' إلى ' + toName);
}

// ---- 5) إعادة تسمية لاعب ----
function giftsRenamePlayer() {
  const streamer = document.getElementById('gifts-rename-streamer').value.trim();
  const oldName = document.getElementById('gifts-rename-old').value.trim();
  const newName = document.getElementById('gifts-rename-new').value.trim();
  if (!streamer || !oldName || !newName) { giftsStatus('⚠️ لازم تعبّي كل الحقول', true); return; }
  const db = scoreLoad();
  const board = db[streamer] || {};
  const uid = giftsFindUidByNickname(board, oldName);
  if (!uid) { giftsStatus('⚠️ ما لقيت هذا الاسم بقائمة هذا الستريمر', true); return; }
  board[uid].nickname = newName;
  db[streamer] = board;
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تم تغيير الاسم إلى ' + newName);
}

// ---- 6) حذف لاعب من القائمة ----
function giftsRemovePlayer() {
  const streamer = document.getElementById('gifts-remove-streamer').value.trim();
  const nickname = document.getElementById('gifts-remove-nickname').value.trim();
  if (!streamer || !nickname) { giftsStatus('⚠️ لازم تعبّي كل الحقول', true); return; }
  const db = scoreLoad();
  const board = db[streamer] || {};
  const uid = giftsFindUidByNickname(board, nickname);
  if (!uid) { giftsStatus('⚠️ ما لقيت هذا الاسم بقائمة هذا الستريمر', true); return; }
  delete board[uid];
  db[streamer] = board;
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تم حذف ' + nickname + ' من القائمة');
}

// ---- 7) مضاعفة نقاط شخص (مرة وحدة) ----
function giftsDoublePlayer() {
  const streamer = document.getElementById('gifts-double-streamer').value.trim();
  const nickname = document.getElementById('gifts-double-nickname').value.trim();
  if (!streamer || !nickname) { giftsStatus('⚠️ لازم تعبّي كل الحقول', true); return; }
  const db = scoreLoad();
  const board = db[streamer] || {};
  const uid = giftsFindUidByNickname(board, nickname);
  if (!uid) { giftsStatus('⚠️ ما لقيت هذا الاسم بقائمة هذا الستريمر', true); return; }
  board[uid].wins = (board[uid].wins || 0) * 2;
  db[streamer] = board;
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تمت مضاعفة نقاط ' + nickname);
}

// ---- 8) تصفير نقاط شخص واحد فقط ----
function giftsZeroPlayer() {
  const streamer = document.getElementById('gifts-zero-streamer').value.trim();
  const nickname = document.getElementById('gifts-zero-nickname').value.trim();
  if (!streamer || !nickname) { giftsStatus('⚠️ لازم تعبّي كل الحقول', true); return; }
  const db = scoreLoad();
  const board = db[streamer] || {};
  const uid = giftsFindUidByNickname(board, nickname);
  if (!uid) { giftsStatus('⚠️ ما لقيت هذا الاسم بقائمة هذا الستريمر', true); return; }
  board[uid].wins = 0;
  db[streamer] = board;
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تم تصفير نقاط ' + nickname);
}

// ---- 9) دمج قائمتين ستريمر بقائمة وحدة ----
function giftsMergeBoards() {
  const from = document.getElementById('gifts-merge-from').value.trim();
  const into = document.getElementById('gifts-merge-into').value.trim();
  if (!from || !into || from === into) { giftsStatus('⚠️ لازم اسمين مختلفين', true); return; }
  if (!confirm('راح يُدمج "' + from + '" داخل "' + into + '" ويُحذف "' + from + '" نهائياً. متأكد؟')) return;
  const db = scoreLoad();
  const fromBoard = db[from] || {};
  const intoBoard = db[into] || {};
  Object.entries(fromBoard).forEach(([uid, v]) => {
    if (!intoBoard[uid]) intoBoard[uid] = { nickname: v.nickname, wins: 0, games: {} };
    intoBoard[uid].wins = (intoBoard[uid].wins || 0) + (v.wins || 0);
  });
  db[into] = intoBoard;
  delete db[from];
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تم دمج القائمتين داخل ' + into);
}

// ---- 10) نسخ قائمة لاسم ستريمر جديد (بدون حذف الأصل) ----
function giftsCopyBoard() {
  const from = document.getElementById('gifts-copy-from').value.trim();
  const to = document.getElementById('gifts-copy-to').value.trim();
  if (!from || !to || from === to) { giftsStatus('⚠️ لازم اسمين مختلفين', true); return; }
  const db = scoreLoad();
  if (!db[from]) { giftsStatus('⚠️ ما فيه قائمة بهذا الاسم', true); return; }
  db[to] = JSON.parse(JSON.stringify(db[from]));
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تم نسخ القائمة إلى ' + to);
}

// ---- 11) تصدير قائمة ستريمر كنص قابل للنسخ ----
function giftsExportBoard() {
  const streamer = document.getElementById('gifts-export-streamer').value.trim();
  if (!streamer) { giftsStatus('⚠️ اكتب اسم الستريمر', true); return; }
  const db = scoreLoad();
  const board = db[streamer];
  if (!board) { giftsStatus('⚠️ ما فيه قائمة بهذا الاسم', true); return; }
  const rows = Object.values(board).sort((a, b) => (b.wins || 0) - (a.wins || 0));
  const text = rows.map((v, i) => (i + 1) + '. ' + v.nickname + ' — ' + (v.wins || 0)).join('\n');
  const out = document.getElementById('gifts-export-output');
  out.style.display = 'block';
  out.value = text;
  giftsStatus('✅ تم إنشاء النص — انسخه من الصندوق تحت');
}

// ---- 12) البحث عن لاعب بكل الستريمرز ----
function giftsSearchAcrossAll() {
  const nickname = document.getElementById('gifts-search-nickname').value.trim().toLowerCase();
  if (!nickname) { giftsStatus('⚠️ اكتب اسم اللاعب', true); return; }
  const db = scoreLoad();
  const found = [];
  Object.entries(db).forEach(([streamer, board]) => {
    Object.values(board).forEach(v => {
      if ((v.nickname || '').trim().toLowerCase() === nickname) found.push({ streamer, wins: v.wins || 0 });
    });
  });
  const out = document.getElementById('gifts-search-output');
  if (!found.length) { out.innerHTML = '<div class="owner-empty">ما لقيناه بأي قائمة</div>'; return; }
  out.innerHTML = found.map(f => `<div class="owner-row"><div class="owner-row-main"><div class="owner-row-name">📡 ${esc(f.streamer)}</div></div><div class="events-card-desc">${f.wins} 🏆</div></div>`).join('');
}

// ---- 13) أعلى 3 لاعبين بكل ستريمر (ملخص سريع) ----
function giftsRenderTop3View() {
  const db = scoreLoad();
  const streamers = Object.keys(db).sort();
  if (!streamers.length) return '<div class="owner-empty">ما فيه أي بيانات فوز مسجّلة بعد</div>';
  return streamers.map(streamer => {
    const top3 = Object.values(db[streamer]).sort((a, b) => (b.wins || 0) - (a.wins || 0)).slice(0, 3);
    const names = top3.map((v, i) => (i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉') + ' ' + v.nickname + ' (' + (v.wins || 0) + ')').join(' — ');
    return `<div class="owner-row"><div class="owner-row-main"><div class="owner-row-name">📡 ${esc(streamer)}</div><div class="owner-row-sub">${esc(names || 'قائمة فاضية')}</div></div></div>`;
  }).join('');
}

// ---- 14) حذف ستريمر بالكامل (نسخة مستهدفة من "تصفير الكل" القديمة، لستريمر واحد فقط) ----
function giftsDeleteStreamerBoard() {
  const streamer = document.getElementById('gifts-delstreamer-name').value.trim();
  if (!streamer) { giftsStatus('⚠️ اكتب اسم الستريمر', true); return; }
  if (!confirm('راح تُحذف قائمة "' + streamer + '" بالكامل نهائياً. متأكد؟')) return;
  const db = scoreLoad();
  delete db[streamer];
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تم حذف قائمة ' + streamer + ' بالكامل');
}

// ---- 15) قفل قائمة ستريمر معيّن (بدون تجميد كل الستريمرز) ----
let giftsFrozenStreamers = new Set();
function giftsToggleFreezeStreamer() {
  const streamer = document.getElementById('gifts-freeze-streamer').value.trim();
  if (!streamer) { giftsStatus('⚠️ اكتب اسم الستريمر', true); return; }
  if (giftsFrozenStreamers.has(streamer)) {
    giftsFrozenStreamers.delete(streamer);
    giftsStatus('✅ تم إلغاء قفل قائمة ' + streamer);
  } else {
    giftsFrozenStreamers.add(streamer);
    giftsStatus('🔒 تم قفل قائمة ' + streamer + ' — أي فوز جديد له ما يُسجَّل لحد ما تفك القفل');
  }
}

// ---- 16) تحديد حد أقصى للنقاط بستريمر معيّن (يقصّ أي شخص فوقه) ----
function giftsCapMaxPoints() {
  const streamer = document.getElementById('gifts-cap-streamer').value.trim();
  const max = parseInt(document.getElementById('gifts-cap-max').value);
  if (!streamer || isNaN(max)) { giftsStatus('⚠️ لازم تعبّي كل الحقول', true); return; }
  const db = scoreLoad();
  const board = db[streamer] || {};
  let affected = 0;
  Object.values(board).forEach(v => { if ((v.wins || 0) > max) { v.wins = max; affected++; } });
  db[streamer] = board;
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تم تحديد الحد الأقصى — تأثر ' + affected + ' لاعب');
}

// ---- 17) إضافة لاعب يدوياً بقائمة ستريمر (لشخص لسا ما لعب لكن تبي تسجّله) ----
function giftsAddManualPlayer() {
  const streamer = document.getElementById('gifts-manual-streamer').value.trim();
  const nickname = document.getElementById('gifts-manual-nickname').value.trim();
  const startWins = parseInt(document.getElementById('gifts-manual-wins').value) || 0;
  if (!streamer || !nickname) { giftsStatus('⚠️ لازم تعبّي كل الحقول', true); return; }
  const db = scoreLoad();
  const board = db[streamer] || {};
  const existingUid = giftsFindUidByNickname(board, nickname);
  if (existingUid) { giftsStatus('⚠️ هذا الاسم موجود بالفعل بالقائمة', true); return; }
  const manualUid = 'manual_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  board[manualUid] = { nickname, wins: startWins, games: {} };
  db[streamer] = board;
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تمت إضافة ' + nickname + ' بـ ' + startWins + ' نقطة');
}

// ---- 18) تصفير كل من نقاطه أقل من حد معيّن (تنظيف اللاعبين الضعفاء) ----
function giftsResetBelowThreshold() {
  const streamer = document.getElementById('gifts-threshold-streamer').value.trim();
  const threshold = parseInt(document.getElementById('gifts-threshold-value').value);
  if (!streamer || isNaN(threshold)) { giftsStatus('⚠️ لازم تعبّي كل الحقول', true); return; }
  const db = scoreLoad();
  const board = db[streamer] || {};
  let removed = 0;
  Object.keys(board).forEach(uid => { if ((board[uid].wins || 0) < threshold) { delete board[uid]; removed++; } });
  db[streamer] = board;
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تم حذف ' + removed + ' لاعب تحت الحد المحدد');
}

// ---- 19) نسخة احتياطية كاملة (تصدير كل البيانات كـ JSON) ----
function giftsFullBackup() {
  const out = document.getElementById('gifts-backup-output');
  out.style.display = 'block';
  out.value = JSON.stringify(scoreLoad(), null, 2);
  giftsStatus('✅ تم إنشاء نسخة احتياطية كاملة — انسخها واحفظها');
}

// ---- 20) استعادة نسخة احتياطية (استيراد JSON يستبدل كل البيانات الحالية) ----
function giftsRestoreBackup() {
  const text = document.getElementById('gifts-restore-input').value.trim();
  if (!text) { giftsStatus('⚠️ الصق نص النسخة الاحتياطية أولاً', true); return; }
  if (!confirm('راح يستبدل هذا كل بيانات النقاط الحالية بالكامل. متأكد؟')) return;
  try {
    const parsed = JSON.parse(text);
    scoreSave(parsed);
    renderScorePanel(scoreFilterStreamer);
    giftsStatus('✅ تمت استعادة النسخة الاحتياطية بنجاح');
  } catch (err) {
    giftsStatus('⚠️ النص المكتوب مو JSON صحيح', true);
  }
}

// ---- 21) مضاعفة قائمة ستريمر كاملة (كل اللاعبين مرة وحدة) ----
function giftsDoubleWholeBoard() {
  const streamer = document.getElementById('gifts-doubleboard-streamer').value.trim();
  if (!streamer) { giftsStatus('⚠️ اكتب اسم الستريمر', true); return; }
  const db = scoreLoad();
  const board = db[streamer] || {};
  const count = Object.keys(board).length;
  if (!count) { giftsStatus('⚠️ ما فيه قائمة بهذا الاسم', true); return; }
  Object.values(board).forEach(v => { v.wins = (v.wins || 0) * 2; });
  db[streamer] = board;
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus('✅ تمت مضاعفة نقاط ' + count + ' لاعب بقائمة ' + streamer);
}

// ---- 22) دمج الأسماء المكررة بنفس القائمة (نفس nickname بـ uids مختلفة تتوحد) ----
function giftsMergeDuplicateNicknames() {
  const streamer = document.getElementById('gifts-dedupe-streamer').value.trim();
  if (!streamer) { giftsStatus('⚠️ اكتب اسم الستريمر', true); return; }
  const db = scoreLoad();
  const board = db[streamer] || {};
  const byName = {};
  let mergedCount = 0;
  Object.entries(board).forEach(([uid, v]) => {
    const key = (v.nickname || '').trim().toLowerCase();
    if (!key) return;
    if (!byName[key]) { byName[key] = uid; }
    else {
      board[byName[key]].wins = (board[byName[key]].wins || 0) + (v.wins || 0);
      delete board[uid];
      mergedCount++;
    }
  });
  db[streamer] = board;
  scoreSave(db);
  renderScorePanel(scoreFilterStreamer);
  giftsStatus(mergedCount ? ('✅ تم دمج ' + mergedCount + ' اسم مكرر') : 'ما فيه أسماء مكررة بهذي القائمة');
}

// ---- 23) قفل/فك قفل كل القوائم دفعة وحدة (بدلاً من ستريمر واحد فقط) ----
let giftsAllStreamersFrozen = false;
function giftsToggleFreezeAll() {
  giftsAllStreamersFrozen = !giftsAllStreamersFrozen;
  giftsStatus(giftsAllStreamersFrozen ? '🔒 تم قفل كل القوائم — ولا فوز جديد يُسجَّل لأي ستريمر' : '✅ تم فك القفل عن كل القوائم');
}

// ---- تعريف كل الهدايا الـ23 (زيادة/خصم/الفائزون + 20 فكرة إضافية) ----
const GIFTS_CATALOG = [
  { key: 'addpoints', name: '➕ زيادة نقاط', desc: 'أدخل يوزر الستريمر واسم اللاعب والعدد — يزيد نقاطه بقائمة ذلك الستريمر', render: () =>
      giftsFieldStreamer('gifts-add-streamer') + giftsFieldNickname('gifts-add-nickname') + giftsFieldNumber('gifts-add-amount', 'عدد النقاط المضافة', 1) + giftsFieldBtn('إضافة النقاط', 'giftsAddPoints()') },
  { key: 'deductpoints', name: '➖ خصم نقاط', desc: 'أدخل يوزر الستريمر واسم اللاعب والعدد — يخصم من نقاطه بقائمة ذلك الستريمر', render: () =>
      giftsFieldStreamer('gifts-deduct-streamer') + giftsFieldNickname('gifts-deduct-nickname') + giftsFieldNumber('gifts-deduct-amount', 'عدد النقاط المخصومة', 1) + giftsFieldBtn('خصم النقاط', 'giftsDeductPoints()') },
  { key: 'winners', name: '🏆 الفائزون', desc: 'يعرض كل قوائم المتصدرين لكل الستريمرز، كل قائمة تحت اسم صاحبها', render: () => '<div class="owner-list" id="gifts-winners-live-list">جارِ التحميل...</div>', afterRender: () => giftsRenderWinnersViewLive('gifts-winners-live-list') },

  { key: 'transfer', name: '🔁 نقل نقاط بين لاعبين', desc: 'ينقل عدد معيّن من نقاط لاعب للاعب ثاني بنفس قائمة الستريمر', render: () =>
      giftsFieldStreamer('gifts-transfer-streamer') + giftsFieldNickname('gifts-transfer-from', 'من (اللاعب المرسل)') + giftsFieldNickname('gifts-transfer-to', 'إلى (اللاعب المستلم)') + giftsFieldNumber('gifts-transfer-amount', 'عدد النقاط المنقولة', 1) + giftsFieldBtn('نقل النقاط', 'giftsTransferPoints()') },
  { key: 'rename', name: '✏️ إعادة تسمية لاعب', desc: 'يغيّر اسم لاعب موجود بقائمة ستريمر (لو تغيّر يوزره أو انكتب غلط)', render: () =>
      giftsFieldStreamer('gifts-rename-streamer') + giftsFieldNickname('gifts-rename-old', 'الاسم الحالي') + giftsFieldNickname('gifts-rename-new', 'الاسم الجديد') + giftsFieldBtn('تغيير الاسم', 'giftsRenamePlayer()') },
  { key: 'remove', name: '🗑️ حذف لاعب من القائمة', desc: 'يحذف لاعب واحد نهائياً من قائمة ستريمر معيّن', render: () =>
      giftsFieldStreamer('gifts-remove-streamer') + giftsFieldNickname('gifts-remove-nickname') + giftsFieldBtn('حذف اللاعب', 'giftsRemovePlayer()') },
  { key: 'double', name: '⚡ مضاعفة نقاط شخص', desc: 'يضاعف نقاط لاعب واحد فوراً (مرة وحدة، مو مستمر)', render: () =>
      giftsFieldStreamer('gifts-double-streamer') + giftsFieldNickname('gifts-double-nickname') + giftsFieldBtn('مضاعفة النقاط', 'giftsDoublePlayer()') },
  { key: 'zeroplayer', name: '0️⃣ تصفير نقاط شخص واحد', desc: 'يرجّع نقاط لاعب واحد بالذات للصفر، بدون التأثير على باقي القائمة', render: () =>
      giftsFieldStreamer('gifts-zero-streamer') + giftsFieldNickname('gifts-zero-nickname') + giftsFieldBtn('تصفير النقاط', 'giftsZeroPlayer()') },
  { key: 'merge', name: '🔗 دمج قائمتي ستريمر', desc: 'يدمج قائمة ستريمر داخل قائمة ستريمر ثاني ويحذف الأولى (مفيد لو تغيّر يوزر الستريمر)', render: () =>
      giftsFieldStreamer('gifts-merge-from', 'من (تُحذف بعد الدمج)') + giftsFieldStreamer('gifts-merge-into', 'إلى (تبقى وتستقبل الأرقام)') + giftsFieldBtn('دمج القائمتين', 'giftsMergeBoards()') },
  { key: 'copy', name: '📋 نسخ قائمة لستريمر جديد', desc: 'ينسخ قائمة كاملة تحت اسم جديد، بدون حذف أو تعديل الأصل', render: () =>
      giftsFieldStreamer('gifts-copy-from', 'من (الأصل)') + giftsFieldStreamer('gifts-copy-to', 'إلى (النسخة الجديدة)') + giftsFieldBtn('نسخ القائمة', 'giftsCopyBoard()') },
  { key: 'export', name: '📤 تصدير قائمة كنص', desc: 'يحوّل قائمة ستريمر معيّن لنص جاهز للنسخ (ترتيب + أسماء + نقاط)', render: () =>
      giftsFieldStreamer('gifts-export-streamer') + giftsFieldBtn('إنشاء النص', 'giftsExportBoard()') + '<textarea id="gifts-export-output" class="updates-textarea" style="display:none;margin-top:10px;" readonly></textarea>' },
  { key: 'search', name: '🔍 البحث عن لاعب بكل الستريمرز', desc: 'يبحث عن اسم لاعب بكل قوائم كل الستريمرز ويوريك وين ظهر', render: () =>
      giftsFieldNickname('gifts-search-nickname', 'اسم اللاعب') + giftsFieldBtn('بحث', 'giftsSearchAcrossAll()') + '<div class="owner-list" id="gifts-search-output" style="margin-top:10px;"></div>' },
  { key: 'top3', name: '🥇 أعلى 3 بكل ستريمر', desc: 'ملخص سريع لأفضل 3 لاعبين بكل ستريمر بنفس الوقت', render: () => '<div class="owner-list">' + giftsRenderTop3View() + '</div>' },
  { key: 'delstreamer', name: '❌ حذف قائمة ستريمر بالكامل', danger: true, desc: 'يحذف كل بيانات ستريمر واحد بالتحديد نهائياً (بدون التأثير على غيره)', render: () =>
      giftsFieldStreamer('gifts-delstreamer-name') + giftsFieldBtn('حذف القائمة', 'giftsDeleteStreamerBoard()') },
  { key: 'freezestreamer', name: '🔒 قفل/فك قفل قائمة ستريمر', desc: 'يمنع تسجيل فوز جديد لستريمر معيّن بس، بدون التأثير على باقي الستريمرز', render: () =>
      giftsFieldStreamer('gifts-freeze-streamer') + giftsFieldBtn('تبديل القفل', 'giftsToggleFreezeStreamer()') },
  { key: 'cap', name: '📏 تحديد حد أقصى للنقاط', desc: 'يقصّ نقاط أي لاعب فوق حد معيّن بقائمة ستريمر إلى ذلك الحد', render: () =>
      giftsFieldStreamer('gifts-cap-streamer') + giftsFieldNumber('gifts-cap-max', 'الحد الأقصى المسموح', 100) + giftsFieldBtn('تطبيق الحد', 'giftsCapMaxPoints()') },
  { key: 'manualadd', name: '👤 إضافة لاعب يدوياً', desc: 'يسجّل لاعب جديد بقائمة ستريمر برصيد ابتدائي، حتى لو ما لعب بعد', render: () =>
      giftsFieldStreamer('gifts-manual-streamer') + giftsFieldNickname('gifts-manual-nickname') + giftsFieldNumber('gifts-manual-wins', 'رصيد ابتدائي', 0) + giftsFieldBtn('إضافة اللاعب', 'giftsAddManualPlayer()') },
  { key: 'cleanup', name: '🧹 تصفير اللاعبين الضعفاء', desc: 'يحذف أي لاعب نقاطه أقل من حد معيّن بقائمة ستريمر (تنظيف)', render: () =>
      giftsFieldStreamer('gifts-threshold-streamer') + giftsFieldNumber('gifts-threshold-value', 'احذف من كان أقل من', 1) + giftsFieldBtn('تنظيف القائمة', 'giftsResetBelowThreshold()') },
  { key: 'backup', name: '💾 نسخة احتياطية كاملة', desc: 'يصدّر كل بيانات النقاط (كل الستريمرز) كنص JSON للحفظ', render: () =>
      giftsFieldBtn('إنشاء نسخة احتياطية', 'giftsFullBackup()') + '<textarea id="gifts-backup-output" class="updates-textarea" style="display:none;margin-top:10px;" readonly></textarea>' },
  { key: 'restore', name: '📥 استعادة نسخة احتياطية', danger: true, desc: 'يستبدل كل بيانات النقاط الحالية بنسخة JSON محفوظة سابقاً', render: () =>
      '<div class="field"><label>الصق نص النسخة الاحتياطية (JSON)</label><textarea id="gifts-restore-input" class="updates-textarea"></textarea></div>' + giftsFieldBtn('استعادة الآن', 'giftsRestoreBackup()') },
  { key: 'doubleboard', name: '⚡📋 مضاعفة قائمة كاملة', desc: 'يضاعف نقاط كل لاعب بقائمة ستريمر معيّن دفعة وحدة', render: () =>
      giftsFieldStreamer('gifts-doubleboard-streamer') + giftsFieldBtn('مضاعفة القائمة كاملة', 'giftsDoubleWholeBoard()') },
  { key: 'dedupe', name: '🧬 دمج الأسماء المكررة', desc: 'لو نفس اللاعب انسجّل بأكثر من صف (بسبب انقطاع/دخول جديد)، يدمجهم بصف وحد', render: () =>
      giftsFieldStreamer('gifts-dedupe-streamer') + giftsFieldBtn('دمج المكرر', 'giftsMergeDuplicateNicknames()') },
  { key: 'freezeall', name: '🔒 قفل/فك قفل كل القوائم', desc: 'يوقف تسجيل أي فوز جديد لكل الستريمرز دفعة وحدة (بدل ستريمر واحد)', render: () =>
      giftsFieldBtn('تبديل القفل الشامل', 'giftsToggleFreezeAll()') }
];

// ==================== المتجر (owner admin tab) ====================
// shopProducts/{autoId} = { name, price, durationHours, maxTotalPurchases,
//   purchasedCount, createdAt, expiresAt } — منتج واحد حالياً هو "حصانة"
// (نوعه ثابت type:'immunity')، يختفي من واجهة اللاعبين تلقائياً بعد
// durationHours أو لما purchasedCount تبلغ maxTotalPurchases.
let storeAdminCache = []; // [{id, ...data}]
let storeAdminEditingId = null; // null = إضافة جديد، وإلا تعديل منتج موجود

function storeAdminShowList() {
  document.getElementById('store-body-list').style.display = 'block';
  document.getElementById('store-body-form').style.display = 'none';
  document.getElementById('store-body-sales').style.display = 'none';
}

// اسم مجموعة activeXxx المطابقة لكل نوع منتج — تُستخدم لمعرفة كم استخدام
// متبقٍ حالياً لكل عملية بيع (لحساب "استُخدمت X من Y" بلوحة المبيعات).
const STORE_TYPE_ACTIVE_COLLECTION = { immunity: 'activeImmunities', retry: 'activeRetries', doublepoints: 'activeDoublePoints' };
let storeSalesCache = []; // نتيجة storeSalesOpen المحسوبة (مع used/total)، تُفلتر محلياً بحقل البحث

async function storeSalesOpen() {
  document.getElementById('store-body-list').style.display = 'none';
  document.getElementById('store-body-form').style.display = 'none';
  document.getElementById('store-body-sales').style.display = 'block';
  const list = document.getElementById('store-sales-list');
  list.innerHTML = '<div class="owner-empty">جارِ التحميل...</div>';

  try {
    const salesSnap = await fb.getDocs(fb.collection(fb.db, 'storeSales'));
    const sales = [];
    salesSnap.forEach(d => sales.push({ id: d.id, ...d.data() }));
    if (!sales.length) { storeSalesCache = []; list.innerHTML = '<div class="owner-empty">ما فيه مبيعات بعد</div>'; return; }

    // اجلب كل مجموعات activeXxx مرة وحدة (بدل استعلام لكل عملية بيع على حدة)،
    // وابنِ خريطة (نوع المنتج + يوزر الستريمر + uniqueId) -> usesRemaining الحالي.
    const remainingMap = new Map(); // key: `${type}|${targetStreamerLower}|${uniqueId}` -> usesRemaining
    const collections = [...new Set(Object.values(STORE_TYPE_ACTIVE_COLLECTION))];
    for (const colName of collections) {
      const snap = await fb.getDocs(fb.collection(fb.db, colName));
      const type = Object.keys(STORE_TYPE_ACTIVE_COLLECTION).find(t => STORE_TYPE_ACTIVE_COLLECTION[t] === colName);
      snap.forEach(d => {
        const data = d.data();
        remainingMap.set(type + '|' + data.targetStreamerLower + '|' + data.uniqueId, data.usesRemaining || 0);
      });
    }

    // اجمع عدد مرات الشراء الكلي لكل (نوع + ستريمر + uniqueId) حتى نحسب
    // "استُخدمت X من Y" (Y = كلي، X = كلي - المتبقي حالياً).
    const totalsByKey = new Map();
    sales.forEach(s => {
      const key = s.productType + '|' + s.targetStreamerRaw.trim().toLowerCase().replace(/^@/, '') + '|' + s.uniqueIdRaw.trim().toLowerCase().replace(/^@/, '');
      totalsByKey.set(key, (totalsByKey.get(key) || 0) + 1);
    });

    sales.sort((a, b) => {
      const at = a.purchasedAt && a.purchasedAt.toMillis ? a.purchasedAt.toMillis() : 0;
      const bt = b.purchasedAt && b.purchasedAt.toMillis ? b.purchasedAt.toMillis() : 0;
      return bt - at; // الأحدث أولاً
    });

    storeSalesCache = sales.map(s => {
      const key = s.productType + '|' + s.targetStreamerRaw.trim().toLowerCase().replace(/^@/, '') + '|' + s.uniqueIdRaw.trim().toLowerCase().replace(/^@/, '');
      const total = totalsByKey.get(key) || 1;
      const remaining = remainingMap.has(key) ? remainingMap.get(key) : 0;
      const used = Math.max(0, total - remaining);
      return { ...s, total, used };
    });
    storeSalesRenderList();
  } catch (err) {
    storeSalesCache = [];
    list.innerHTML = '<div class="owner-empty">⚠️ تعذّر التحميل: ' + ownerEscape(err.message) + '</div>';
  }
}

// يرندر storeSalesCache مفلترة بحقل "البحث عن لاعب" (يطابق يوزر الموقع أو
// يوزر المشتري بالتيكتوك، case-insensitive). يُستدعى من storeSalesOpen وأيضاً
// مباشرة من oninput بالحقل نفسه (بدون أي إعادة تحميل من Firestore).
function storeSalesRenderList() {
  const searchEl = document.getElementById('store-sales-search');
  const q = searchEl ? searchEl.value.trim().toLowerCase() : '';
  const rows = q ? storeSalesCache.filter(s =>
    (s.siteUsername || '').toLowerCase().includes(q) || (s.uniqueIdRaw || '').toLowerCase().includes(q)
  ) : storeSalesCache;
  const list = document.getElementById('store-sales-list');
  if (!rows.length) {
    list.innerHTML = '<div class="owner-empty">' + (q ? 'ما فيه نتائج مطابقة' : 'ما فيه مبيعات بعد') + '</div>';
    return;
  }
  list.innerHTML = rows.map(s => {
    const statusLabel = s.used >= s.total ? 'استُخدمت بالكامل' : (s.used > 0 ? `استُخدمت ${s.used} من ${s.total}` : `لم تُستخدم بعد (${s.total})`);
    const giftLabel = s.isGift ? ' 🎁 إهداء' : '';
    return `
      <div class="rounds-row">
        <div class="rounds-row-top">
          <div class="rounds-row-name">${ownerEscape(s.siteUsername || '—')} — ${ownerEscape(s.productName || '—')}${giftLabel}</div>
        </div>
        <div class="rounds-row-sub">يوزر الستريمر بالتيكتوك: ${ownerEscape(s.targetStreamerRaw)} — يوزر المشتري بالتيكتوك: ${ownerEscape(s.uniqueIdRaw)}</div>
        <div class="rounds-row-sub">${statusLabel}</div>
      </div>
    `;
  }).join('');
}

async function storeAdminRenderPanel() {
  storeAdminShowList();
  const grid = document.getElementById('store-admin-grid');
  grid.innerHTML = '<div class="owner-empty">جارِ التحميل...</div>';
  try {
    const snap = await fb.getDocs(fb.collection(fb.db, 'shopProducts'));
    storeAdminCache = [];
    snap.forEach(d => storeAdminCache.push({ id: d.id, ...d.data() }));
    if (!storeAdminCache.length) { grid.innerHTML = '<div class="owner-empty">ما فيه منتجات بعد</div>'; return; }
    grid.innerHTML = storeAdminCache.map(p => {
      const expired = p.expiresAt && p.expiresAt.toMillis && p.expiresAt.toMillis() < Date.now();
      const soldOut = p.maxTotalPurchases && p.purchasedCount >= p.maxTotalPurchases;
      const statusLabel = expired ? ' (منتهي)' : soldOut ? ' (نفدت الكمية)' : '';
      return `
        <div class="events-card" onclick="storeAdminOpenEdit('${p.id}')">
          <div class="events-card-name">${esc(p.name)}${statusLabel}</div>
          <div class="events-card-desc">💎 ${p.price} نقطة — ${p.purchasedCount || 0}/${p.maxTotalPurchases} مبيعات — يظهر ${p.durationHours} ساعة</div>
        </div>
      `;
    }).join('');
  } catch (err) {
    grid.innerHTML = '<div class="owner-empty">⚠️ تعذّر التحميل: ' + esc(err.message) + '</div>';
  }
}

function storeAdminFieldsHtml(p) {
  p = p || {};
  return `
    <div class="field"><label>اسم المنتج</label><input type="text" id="store-f-name" value="${p.name ? esc(p.name) : ''}" placeholder="مثال: حصانة من الإقصاء" autocomplete="off" /></div>
    <div class="field">
      <label>نوع المنتج</label>
      <select id="store-f-type">
        <option value="immunity"${(!p.type || p.type === 'immunity') ? ' selected' : ''}>🛡️ حصانة من الإقصاء</option>
        <option value="retry"${p.type === 'retry' ? ' selected' : ''}>🔁 إعادة المحاولة</option>
        <option value="doublepoints"${p.type === 'doublepoints' ? ' selected' : ''}>⚡ مضاعفة النقاط</option>
      </select>
    </div>
    <div class="field"><label>السعر (نقاط)</label><input type="number" id="store-f-price" value="${p.price != null ? p.price : 50}" min="1" /></div>
    <div class="field"><label>مدة العرض بالمتجر (ساعات)</label><input type="number" id="store-f-duration" value="${p.durationHours != null ? p.durationHours : 24}" min="1" /></div>
    <div class="field"><label>أقصى عدد مرات شراء (لكل المنتج)</label><input type="number" id="store-f-maxpurchases" value="${p.maxTotalPurchases != null ? p.maxTotalPurchases : 50}" min="1" /></div>
    <button type="button" class="btn-primary" style="margin-top:10px;" onclick="storeAdminSave()">${p.id ? 'حفظ التعديل' : 'إضافة المنتج'}</button>
    ${p.id ? `<button type="button" class="btn-danger" style="margin-top:8px;" onclick="storeAdminDelete('${p.id}')">🗑️ حذف المنتج</button>` : ''}
    ${p.id ? `<button type="button" class="btn-primary" style="margin-top:8px;" onclick="storeAdminOpenGift('${p.id}')">🎁 إهداء لشخص</button>` : ''}
    <div class="status-msg" id="store-admin-status"></div>
  `;
}

function storeAdminOpenNew() {
  storeAdminEditingId = null;
  document.getElementById('store-body-list').style.display = 'none';
  document.getElementById('store-body-form').style.display = 'block';
  document.getElementById('store-form-title').textContent = '➕ إضافة منتج جديد';
  document.getElementById('store-form-fields').innerHTML = storeAdminFieldsHtml(null);
}

function storeAdminOpenEdit(productId) {
  const p = storeAdminCache.find(x => x.id === productId);
  if (!p) return;
  storeAdminEditingId = productId;
  document.getElementById('store-body-list').style.display = 'none';
  document.getElementById('store-body-form').style.display = 'block';
  document.getElementById('store-form-title').textContent = '✏️ تعديل: ' + p.name;
  document.getElementById('store-form-fields').innerHTML = storeAdminFieldsHtml(p);
}

function storeAdminStatus(msg, isErr) {
  const el = document.getElementById('store-admin-status');
  if (el) { el.className = 'status-msg' + (isErr ? ' err' : ' ok'); el.textContent = msg; }
  toast(msg);
}

async function storeAdminSave() {
  const name = document.getElementById('store-f-name').value.trim();
  const type = document.getElementById('store-f-type').value;
  const price = parseInt(document.getElementById('store-f-price').value);
  const durationHours = parseInt(document.getElementById('store-f-duration').value);
  const maxTotalPurchases = parseInt(document.getElementById('store-f-maxpurchases').value);
  if (!name || isNaN(price) || price <= 0 || isNaN(durationHours) || durationHours <= 0 || isNaN(maxTotalPurchases) || maxTotalPurchases <= 0) {
    storeAdminStatus('⚠️ لازم تعبّي كل الحقول بقيم صحيحة', true);
    return;
  }
  try {
    if (storeAdminEditingId) {
      // تعديل منتج موجود: ما نغيّر durationHours الأصلي المحسوب بـ expiresAt
      // إلا لو المالك غيّره فعلاً — نعيد حساب expiresAt من وقت الإنشاء الأصلي.
      const existing = storeAdminCache.find(x => x.id === storeAdminEditingId);
      const createdMs = existing && existing.createdAt && existing.createdAt.toMillis ? existing.createdAt.toMillis() : Date.now();
      await fb.updateDoc(fb.doc(fb.db, 'shopProducts', storeAdminEditingId), {
        name, type, price, durationHours, maxTotalPurchases,
        expiresAt: new Date(createdMs + durationHours * 3600000)
      });
      storeAdminStatus('✅ تم حفظ التعديل');
    } else {
      const ref = fb.doc(fb.collection(fb.db, 'shopProducts'));
      await fb.setDoc(ref, {
        name, type, price, durationHours, maxTotalPurchases,
        purchasedCount: 0,
        createdAt: fb.serverTimestamp(),
        expiresAt: new Date(Date.now() + durationHours * 3600000)
      });
      storeAdminStatus('✅ تمت إضافة المنتج');
      storeNewAnnouncementTrigger(); // يعلن لكل المستخدمين إن فيه شيء جديد بالمتجر
    }
    storeAdminRenderPanel();
  } catch (err) {
    storeAdminStatus('⚠️ تعذّر الحفظ: ' + err.message, true);
  }
}

async function storeAdminDelete(productId) {
  if (!confirm('تبي تحذف هذا المنتج؟')) return;
  try {
    await fb.deleteDoc(fb.doc(fb.db, 'shopProducts', productId));
    toast('✅ تم حذف المنتج');
    storeAdminRenderPanel();
  } catch (err) {
    toast('تعذّر الحذف: ' + err.message);
  }
}

function storeAdminOpenGift(productId) {
  const p = storeAdminCache.find(x => x.id === productId);
  if (!p) return;
  document.getElementById('store-form-fields').innerHTML = `
    <div class="mod-settings-title">🎁 إهداء "${esc(p.name)}"</div>
    <div class="field"><label>اسم المستخدم بالموقع (المستفيد)</label><input type="text" id="store-gift-user" placeholder="مثال: streamer_king" autocomplete="off" /></div>
    <div class="field"><label>يوزر الستريمر بالتيكتوك (اللي تُطبّق عنده الحصانة)</label><input type="text" id="store-gift-streamer" placeholder="مثال: streamer_username" autocomplete="off" /></div>
    <div class="field"><label>يوزر المستفيد بالتيكتوك (صاحب الحصانة)</label><input type="text" id="store-gift-uniqueid" placeholder="مثال: viewer_tiktok" autocomplete="off" /></div>
    <button type="button" class="btn-primary" style="margin-top:10px;" onclick="storeAdminGiftConfirm('${productId}')">تأكيد الإهداء</button>
    <button type="button" class="back-btn" style="margin-top:8px;" onclick="storeAdminOpenEdit('${productId}')">← رجوع</button>
    <div class="status-msg" id="store-admin-status"></div>
  `;
  usernameAutocompleteAttach('store-gift-user', ownerAllUsernames);
}

async function storeAdminGiftConfirm(productId) {
  const usernameRaw = document.getElementById('store-gift-user').value.trim();
  const streamerRaw = document.getElementById('store-gift-streamer').value.trim();
  const uniqueIdRaw = document.getElementById('store-gift-uniqueid').value.trim();
  if (!usernameRaw || !streamerRaw || !uniqueIdRaw) { storeAdminStatus('⚠️ لازم تعبّي كل الحقول', true); return; }
  try {
    const unameSnap = await fb.getDoc(fb.doc(fb.db, 'usernames', usernameRaw.toLowerCase()));
    if (!unameSnap.exists()) { storeAdminStatus('⚠️ ما فيه حساب مسجّل بهذا اليوزر', true); return; }
    const product = storeAdminCache.find(x => x.id === productId);
    await grantShopProductEffect((product && product.type) || 'immunity', streamerRaw, uniqueIdRaw, unameSnap.data().uid, {
      siteUsername: usernameRaw, productId, productName: product ? product.name : null, isGift: true
    });
    await fb.updateDoc(fb.doc(fb.db, 'shopProducts', productId), { purchasedCount: fb.increment(1) });
    storeAdminStatus('✅ تم إهداء المنتج لـ ' + usernameRaw);
    storeAdminRenderPanel();
  } catch (err) {
    storeAdminStatus('⚠️ تعذّر الإهداء: ' + err.message, true);
  }
}

// ==================== المتجر (واجهة اللاعبين — شراء) ====================
// activeImmunities/{autoId} = { targetStreamerLower, uniqueId, nickname,
//   usesRemaining, active, createdAt } — usesRemaining يتراكم لو نفس الشخص
//   اشترى أكثر من حصانة لنفس الستريمر.
let storePlayerCache = [];
let storeBuyingProductId = null;

async function storeOpenPanel() {
  document.getElementById('store-panel-overlay').classList.add('visible');
  const grid = document.getElementById('store-panel-grid');
  grid.innerHTML = '<div class="owner-empty">جارِ التحميل...</div>';
  try {
    const snap = await fb.getDocs(fb.collection(fb.db, 'shopProducts'));
    const now = Date.now();
    storePlayerCache = [];
    snap.forEach(d => {
      const data = d.data();
      const expiresMs = data.expiresAt && data.expiresAt.toMillis ? data.expiresAt.toMillis() : (data.expiresAt ? new Date(data.expiresAt).getTime() : 0);
      const soldOut = data.maxTotalPurchases && (data.purchasedCount || 0) >= data.maxTotalPurchases;
      if (expiresMs && expiresMs < now) return;
      if (soldOut) return;
      storePlayerCache.push({ id: d.id, ...data });
    });
    if (!storePlayerCache.length) { grid.innerHTML = '<div class="owner-empty">ما فيه منتجات متاحة حالياً</div>'; return; }
    grid.innerHTML = storePlayerCache.map(p => `
      <div class="events-card" onclick="storeBuyOpen('${p.id}')">
        <div class="events-card-name">${storeProductIcon(p.type)} ${esc(p.name)}</div>
        <div class="events-card-desc">💎 ${p.price} نقطة</div>
      </div>
    `).join('');
  } catch (err) {
    grid.innerHTML = '<div class="owner-empty">⚠️ تعذّر التحميل: ' + esc(err.message) + '</div>';
  }
}
function storeClosePanel() { document.getElementById('store-panel-overlay').classList.remove('visible'); }

function storeProductIcon(type) {
  if (type === 'retry') return '🔁';
  if (type === 'doublepoints') return '⚡';
  return '🛡️';
}

function storeBuyOpen(productId) {
  const p = storePlayerCache.find(x => x.id === productId);
  if (!p) return;
  storeBuyingProductId = productId;
  document.getElementById('store-buy-title').textContent = storeProductIcon(p.type) + ' شراء: ' + p.name + ' (💎 ' + p.price + ')';
  document.getElementById('store-buy-streamer').value = '';
  document.getElementById('store-buy-uniqueid').value = '';
  document.getElementById('store-buy-status').textContent = '';
  document.getElementById('store-buy-overlay').classList.add('visible');
}
function storeBuyClose() { document.getElementById('store-buy-overlay').classList.remove('visible'); }

async function storeBuyConfirm() {
  const p = storePlayerCache.find(x => x.id === storeBuyingProductId);
  const statusEl = document.getElementById('store-buy-status');
  if (!p) { statusEl.textContent = '⚠️ المنتج ما عاد متاح'; return; }
  const streamerRaw = document.getElementById('store-buy-streamer').value.trim();
  const uniqueIdRaw = document.getElementById('store-buy-uniqueid').value.trim();
  if (!streamerRaw || !uniqueIdRaw) { statusEl.textContent = '⚠️ لازم تعبّي الحقلين'; return; }
  if (!currentUser) { statusEl.textContent = '⚠️ لازم تسجّل دخول أولاً'; return; }

  try {
    // خصم النقاط عبر transaction لتفادي الشراء المزدوج/السباق على نفس الرصيد.
    const userRef = fb.doc(fb.db, 'users', currentUser.uid);
    const productRef = fb.doc(fb.db, 'shopProducts', p.id);
    const bought = await fb.runTransaction(fb.db, async (tx) => {
      const userSnap = await tx.get(userRef);
      const current = (userSnap.exists() && userSnap.data().onlinePoints) || 0;
      if (current < p.price) return false;
      tx.update(userRef, { onlinePoints: fb.increment(-p.price) });
      return true;
    });
    if (!bought) { statusEl.textContent = '⚠️ رصيد نقاطك غير كافٍ'; return; }

    await grantShopProductEffect(p.type || 'immunity', streamerRaw, uniqueIdRaw, currentUser.uid, {
      siteUsername: currentUsername, productId: p.id, productName: p.name, isGift: false
    });
    await fb.updateDoc(productRef, { purchasedCount: fb.increment(1) }).catch(() => {});

    statusEl.className = 'status-msg ok';
    statusEl.textContent = '✅ تم الشراء! ' + p.name + ' فعّالة الآن';
    toast('✅ تم شراء ' + p.name + ' بنجاح');
    setTimeout(storeBuyClose, 1200);
  } catch (err) {
    statusEl.textContent = '⚠️ تعذّر الشراء: ' + err.message;
  }
}

// يوجّه لدالة المنح الصحيحة حسب نوع المنتج — نقطة الاستدعاء الوحيدة من
// الشراء (storeBuyConfirm) والإهداء (storeAdminGiftConfirm)، حتى ما يحتاج
// أي منهم يعرف تفاصيل كل نوع منتج بنفسه. `saleInfo` اختياري: لو انمرر، تُسجَّل
// عملية البيع بمجموعة storeSales الدائمة (لوحة "المبيعات" بلوحة المالك).
async function grantShopProductEffect(productType, streamerRaw, uniqueIdRaw, grantedByUid, saleInfo) {
  if (productType === 'retry') await grantRetry(streamerRaw, uniqueIdRaw, grantedByUid);
  else if (productType === 'doublepoints') await grantDoublePoints(streamerRaw, uniqueIdRaw, grantedByUid);
  else await grantImmunity(streamerRaw, uniqueIdRaw, grantedByUid);

  if (saleInfo) {
    try {
      const ref = fb.doc(fb.collection(fb.db, 'storeSales'));
      await fb.setDoc(ref, {
        siteUsername: saleInfo.siteUsername || null,
        buyerUid: grantedByUid || null,
        productId: saleInfo.productId || null,
        productName: saleInfo.productName || null,
        productType,
        targetStreamerRaw: streamerRaw,
        uniqueIdRaw: uniqueIdRaw,
        isGift: !!saleInfo.isGift,
        purchasedAt: fb.serverTimestamp()
      });
    } catch (err) { /* best-effort — لا نوقف عملية الشراء/الإهداء بسبب فشل تسجيل المبيعة */ }
  }
}

// يبحث عن حصانة موجودة بالفعل لنفس (الستريمر + uniqueId) ويزيد usesRemaining
// بدل ما ينشئ مستند مكرر — هذا يخلي شراء عدة حصانات لنفس الشخص يتراكم.
async function grantImmunity(streamerRaw, uniqueIdRaw, grantedByUid) {
  // يوزرات التيكتوك تُخزَّن بالشات دايماً بأحرف صغيرة وبدون @ — ننظّف نفس
  // الشيء هنا حتى لو المشتري كتب @ أو حروف كبيرة أو مسافات زايدة، وإلا
  // ما تطابق immunityMap.get(uniqueId) وقت اللعب الفعلي وتفشل الحصانة بصمت.
  const targetStreamerLower = streamerRaw.trim().toLowerCase().replace(/^@/, '');
  const uniqueId = uniqueIdRaw.trim().toLowerCase().replace(/^@/, '');
  const snap = await fb.getDocs(fb.collection(fb.db, 'activeImmunities'));
  let existingDocId = null;
  snap.forEach(d => {
    const data = d.data();
    if (data.targetStreamerLower === targetStreamerLower && data.uniqueId === uniqueId && data.active) existingDocId = d.id;
  });
  if (existingDocId) {
    await fb.updateDoc(fb.doc(fb.db, 'activeImmunities', existingDocId), { usesRemaining: fb.increment(1) });
  } else {
    const ref = fb.doc(fb.collection(fb.db, 'activeImmunities'));
    await fb.setDoc(ref, {
      targetStreamerLower, uniqueId, nickname: uniqueId,
      usesRemaining: 1, active: true, grantedByUid: grantedByUid || null,
      createdAt: fb.serverTimestamp()
    });
  }
}

// ==================== استهلاك الحصانة أثناء اللعب (كل الألعاب الستريمر) ====================
// كل داشبورد ستريمر يشغّل مستمع واحد مشترك (بدل واحد لكل لعبة) على كل مستندات
// activeImmunities المستهدفة لنفس يوزره الحالي (scoreCurrentStreamer)، ويبني
// Map بالذاكرة uniqueId -> usesRemaining. يُستدعى من ownerRegisterActiveStreamer
// (يشتغل تلقائياً مع كل لعبة ستريمر بما إنها كلها تستدعيه عند بداية الجلسة).
let immunityBootedForStreamer = null; // آخر يوزر ستريمر شُغّل له المستمع، يمنع تكرار الاشتراك
let immunityMap = new Map(); // uniqueId -> { docId, usesRemaining }

let immunityUnsub = null; // يمنع بقاء مستمع الستريمر السابق شغّالاً بالتوازي مع الجديد

function immunityBoot(streamerUsername) {
  if (!fb || !streamerUsername) return;
  const lower = streamerUsername.trim().toLowerCase();
  if (immunityBootedForStreamer === lower) return;
  immunityBootedForStreamer = lower;
  immunityMap.clear();
  if (immunityUnsub) { immunityUnsub(); immunityUnsub = null; }

  immunityUnsub = fb.onSnapshot(fb.collection(fb.db, 'activeImmunities'), (snap) => {
    immunityMap.clear();
    snap.forEach(doc => {
      const data = doc.data();
      if (data.targetStreamerLower !== lower || !data.active || !(data.usesRemaining > 0)) return;
      immunityMap.set(data.uniqueId, { docId: doc.id, usesRemaining: data.usesRemaining });
    });
  }, (err) => { /* best-effort — لو صار خطأ، الحصانة ببساطة ما تشتغل */ });
}

// يتحقق هل عند uniqueId حصانة فعّالة، ولو فيه: يستهلك استخدام واحد فوراً
// (تحديث Firestore + toast للستريمر) ويرجع true (يعني: امنع الإقصاء).
// يُستدعى بأول سطر بكل دالة إقصاء طبيعي وبكل دالة طرد يدوي بجميع الألعاب.
function checkAndConsumeImmunity(uniqueId, nickname) {
  const entry = immunityMap.get(uniqueId);
  if (!entry || !(entry.usesRemaining > 0)) return false;

  const newRemaining = entry.usesRemaining - 1;
  if (newRemaining <= 0) {
    immunityMap.delete(uniqueId);
    fb.updateDoc(fb.doc(fb.db, 'activeImmunities', entry.docId), { usesRemaining: 0, active: false }).catch(() => {});
  } else {
    entry.usesRemaining = newRemaining;
    fb.updateDoc(fb.doc(fb.db, 'activeImmunities', entry.docId), { usesRemaining: newRemaining }).catch(() => {});
  }
  toast('🛡️ ' + (nickname || uniqueId) + ' محمي بالحصانة — نجا من الإقصاء!');
  return true;
}

// يرجع بادئة "🛡️ " لو عند uniqueId حصانة فعّالة حالياً، وإلا نص فاضي —
// يُستخدم بكل مواقع رندر اسم المشارك بقائمة اللاعبين.
function immunityTagPrefix(uniqueId) {
  const entry = immunityMap.get(uniqueId);
  const retryEntry = retryMap.get(uniqueId);
  let prefix = '';
  prefix += developerTagPrefix(uniqueId); // شارة مطوّر معلنة — ظاهرة قبل أي شارة أخرى
  if (entry && entry.usesRemaining > 0) prefix += '🛡️ ';
  if (retryEntry && retryEntry.usesRemaining > 0) prefix += '🔁 ';
  return prefix;
}

// ==================== إعادة المحاولة (retry) — منتج متجر منفصل عن الحصانة ====================
// activeRetries/{autoId} = { targetStreamerLower, uniqueId, nickname, usesRemaining,
//   active, grantedByUid, createdAt } — نفس شكل activeImmunities بالضبط، لكن
// مجموعة منفصلة لأن الاستهلاك مختلف دلالياً: الحصانة تمنع الإقصاء بصمت، بينما
// إعادة المحاولة تسمح بالإقصاء يصير ثم تعيد اللاعب فوراً لنفس الراوند الشغّال.
async function grantRetry(streamerRaw, uniqueIdRaw, grantedByUid) {
  const targetStreamerLower = streamerRaw.trim().toLowerCase().replace(/^@/, '');
  const uniqueId = uniqueIdRaw.trim().toLowerCase().replace(/^@/, '');
  const snap = await fb.getDocs(fb.collection(fb.db, 'activeRetries'));
  let existingDocId = null;
  snap.forEach(d => {
    const data = d.data();
    if (data.targetStreamerLower === targetStreamerLower && data.uniqueId === uniqueId && data.active) existingDocId = d.id;
  });
  if (existingDocId) {
    await fb.updateDoc(fb.doc(fb.db, 'activeRetries', existingDocId), { usesRemaining: fb.increment(1) });
  } else {
    const ref = fb.doc(fb.collection(fb.db, 'activeRetries'));
    await fb.setDoc(ref, {
      targetStreamerLower, uniqueId, nickname: uniqueId,
      usesRemaining: 1, active: true, grantedByUid: grantedByUid || null,
      createdAt: fb.serverTimestamp()
    });
  }
}

let retryBootedForStreamer = null;
let retryMap = new Map(); // uniqueId -> { docId, usesRemaining }

let retryUnsub = null; // يمنع بقاء مستمع الستريمر السابق شغّالاً بالتوازي مع الجديد

function retryBoot(streamerUsername) {
  if (!fb || !streamerUsername) return;
  const lower = streamerUsername.trim().toLowerCase();
  if (retryBootedForStreamer === lower) return;
  retryBootedForStreamer = lower;
  retryMap.clear();
  if (retryUnsub) { retryUnsub(); retryUnsub = null; }

  retryUnsub = fb.onSnapshot(fb.collection(fb.db, 'activeRetries'), (snap) => {
    retryMap.clear();
    snap.forEach(doc => {
      const data = doc.data();
      if (data.targetStreamerLower !== lower || !data.active || !(data.usesRemaining > 0)) return;
      retryMap.set(data.uniqueId, { docId: doc.id, usesRemaining: data.usesRemaining });
    });
  }, (err) => { /* best-effort */ });
}

// يتحقق هل عند uniqueId "إعادة محاولة" فعّالة، ولو فيه: يستهلك استخدام واحد
// فوراً ويرجع true (يعني: خلاص انقصى فعلياً، لكن رجّعه فوراً لنفس الراوند —
// المستدعي مسؤول عن إعادة إضافته للعبة عبر دالة الانضمام الخاصة بها).
function checkAndConsumeRetry(uniqueId, nickname) {
  const entry = retryMap.get(uniqueId);
  if (!entry || !(entry.usesRemaining > 0)) return false;

  const newRemaining = entry.usesRemaining - 1;
  if (newRemaining <= 0) {
    retryMap.delete(uniqueId);
    fb.updateDoc(fb.doc(fb.db, 'activeRetries', entry.docId), { usesRemaining: 0, active: false }).catch(() => {});
  } else {
    entry.usesRemaining = newRemaining;
    fb.updateDoc(fb.doc(fb.db, 'activeRetries', entry.docId), { usesRemaining: newRemaining }).catch(() => {});
  }
  toast('🔁 ' + (nickname || uniqueId) + ' استخدم إعادة المحاولة — رجع للراوند فوراً!');
  return true;
}

// ==================== مضاعفة نقاط الفوز (نقاط لوحة المتصدرين المحلية للستريمر) ====================
// activeDoublePoints/{autoId} = نفس شكل activeImmunities/activeRetries بالضبط.
// الاستهلاك يصير داخل recordWin نفسها (نقطة التطبيق الوحيدة لنظام النقاط
// المحلي)، ويُضرب بعد evtScoreMultiplier — فلو فيه فعالية x2/x3 نشطة، يصير
// الناتج مضاعفاً مرتين (x2*x2=4، x3*x2=6) بدل استبدال المضاعفة الحالية.
async function grantDoublePoints(streamerRaw, uniqueIdRaw, grantedByUid) {
  const targetStreamerLower = streamerRaw.trim().toLowerCase().replace(/^@/, '');
  const uniqueId = uniqueIdRaw.trim().toLowerCase().replace(/^@/, '');
  const snap = await fb.getDocs(fb.collection(fb.db, 'activeDoublePoints'));
  let existingDocId = null;
  snap.forEach(d => {
    const data = d.data();
    if (data.targetStreamerLower === targetStreamerLower && data.uniqueId === uniqueId && data.active) existingDocId = d.id;
  });
  if (existingDocId) {
    await fb.updateDoc(fb.doc(fb.db, 'activeDoublePoints', existingDocId), { usesRemaining: fb.increment(1) });
  } else {
    const ref = fb.doc(fb.collection(fb.db, 'activeDoublePoints'));
    await fb.setDoc(ref, {
      targetStreamerLower, uniqueId, nickname: uniqueId,
      usesRemaining: 1, active: true, grantedByUid: grantedByUid || null,
      createdAt: fb.serverTimestamp()
    });
  }
}

let doublePointsBootedForStreamer = null;
let doublePointsMap = new Map(); // uniqueId -> { docId, usesRemaining }

let doublePointsUnsub = null; // يمنع بقاء مستمع الستريمر السابق شغّالاً بالتوازي مع الجديد

function doublePointsBoot(streamerUsername) {
  if (!fb || !streamerUsername) return;
  const lower = streamerUsername.trim().toLowerCase();
  if (doublePointsBootedForStreamer === lower) return;
  doublePointsBootedForStreamer = lower;
  doublePointsMap.clear();
  if (doublePointsUnsub) { doublePointsUnsub(); doublePointsUnsub = null; }

  doublePointsUnsub = fb.onSnapshot(fb.collection(fb.db, 'activeDoublePoints'), (snap) => {
    doublePointsMap.clear();
    snap.forEach(doc => {
      const data = doc.data();
      if (data.targetStreamerLower !== lower || !data.active || !(data.usesRemaining > 0)) return;
      doublePointsMap.set(data.uniqueId, { docId: doc.id, usesRemaining: data.usesRemaining });
    });
  }, (err) => { /* best-effort */ });
}

// يتحقق هل عند uniqueId مضاعفة نقاط فعّالة، ولو فيه: يستهلك استخدام واحد
// ويرجع true (يعني: ضاعف نقاط هذا الفوز بالذات مرتين فوق أي مضاعفة أخرى).
// يُستدعى من recordWin فقط، للفائز الفعلي، مرة وحدة لكل فوز.
function checkAndConsumeDoublePoints(uniqueId, nickname) {
  const entry = doublePointsMap.get(uniqueId);
  if (!entry || !(entry.usesRemaining > 0)) return false;

  const newRemaining = entry.usesRemaining - 1;
  if (newRemaining <= 0) {
    doublePointsMap.delete(uniqueId);
    fb.updateDoc(fb.doc(fb.db, 'activeDoublePoints', entry.docId), { usesRemaining: 0, active: false }).catch(() => {});
  } else {
    entry.usesRemaining = newRemaining;
    fb.updateDoc(fb.doc(fb.db, 'activeDoublePoints', entry.docId), { usesRemaining: newRemaining }).catch(() => {});
  }
  toast('⚡ ' + (nickname || uniqueId) + ' ضاعف نقاط هذا الفوز بفضل مضاعفة النقاط المشتراة!');
  return true;
}
