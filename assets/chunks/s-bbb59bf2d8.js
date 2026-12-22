
// ==================== MAZE STATE ====================
let mzApiKey = '';
let mzUser = '';
let mzKeyword = '';
let mzWs = null;
let mzReconnectTimer = null;
let mzConnectedOnce = false;
let mzReconnectAttempts = 0;
let mzGameStatus = 'waiting'; // waiting | active | finished
let mzParticipants = new Map(); // uniqueId -> user
let mzPendingFollowers = new Map();
let mzKickedDuringRound = new Set();
let mzPos = new Map();      // uniqueId -> {r,c}
let mzSize = 'medium';
let mzMaxPlayers = 12;
let mzCols = 11, mzRows = 7;
let mzGrid = [];            // [r][c] = {N,E,S,W}
let mzStart = { r: 0, c: 0 };
let mzGoal = { r: 0, c: 0 };
let mzFakeGoal = null;   // BATMISH حدث «المخرج الوهمي»: خلية تبدو كالمخرج وتعيد من يصلها للبداية
let mzCellSize = 40;
let mzRoundsPlayed = 0;

const MZ_SIZE_MAP = {
  small:  { cols: 9,  rows: 6 },
  medium: { cols: 12, rows: 8 },
  large:  { cols: 16, rows: 10 }
};

const MZ_DIR_WORDS = {
  E: ['يمين', 'يمينه', 'يمين!'],
  W: ['يسار', 'شمال', 'يسار!'],
  N: ['فوق', 'اعلى', 'أعلى', 'طلع'],
  S: ['تحت', 'اسفل', 'أسفل', 'نزل']
};
function mzWordToDir(text) {
  const n = normalize(text);
  for (const dir in MZ_DIR_WORDS) {
    if (MZ_DIR_WORDS[dir].some(w => normalize(w) === n)) return dir;
  }
  return null;
}

// ==================== MAZE NAV ====================
function goSetupMz() { show('setup-maze'); }

// ==================== MAZE SETUP ====================
function launchMz() {
  mzApiKey = getTikTokApiKey();
  mzUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['mz'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['mz'];
  mzKeyword = document.getElementById('mz-kw').value.trim();
  mzSize = document.getElementById('mz-size').value || 'medium';
  mzMaxPlayers = Math.max(2, Math.min(30, parseInt(document.getElementById('mz-maxplayers').value, 10) || 12));

  if (!homeHasActiveConnection() || !mzUser) return setMzStatus('err', '⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!mzKeyword) return setMzStatus('err', '⚠️ أدخل الكلمة المفتاحية');

  scoreCurrentStreamer = mzUser;
  ownerRegisterActiveStreamer('mz', mzUser, gamePlatform['mz'], 'المتاهة');
  contestNoteActivity();
  liveCommandsBoot('mz', mzLiveCommandHandlers);
  setMzStatus('load', '⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-mz-launch').disabled = true;
  initMzDashboard();
  show('maze');
  homeRegisterGameListener('mz', handleMzTikTokEvent);
  document.getElementById('btn-mz-launch').disabled = false;
  document.getElementById('mz-status').className = 'status-msg';
}

function setMzStatus(type, msg) {
  const el = document.getElementById('mz-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== MAZE DASHBOARD INIT ====================
function initMzDashboard() {
  document.getElementById('mz-live-user').textContent = strongestStreamerBadgePrefix(mzUser) + '@' + mzUser;
  document.getElementById('mz-kw-show').textContent = mzKeyword;
  document.getElementById('mz-p-count').textContent = '0';
  document.getElementById('mz-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('mz-chat-list').innerHTML = '';
  document.getElementById('mz-participants-overlay').style.display = '';
  document.getElementById('mz-dirs-row').style.display = 'none';
  document.getElementById('mz-board-wrap').style.display = 'none';
  document.getElementById('mz-grid').innerHTML = '';
  document.getElementById('mz-btn-round').disabled = false;
  document.getElementById('mz-btn-round').textContent = '▶ ابدأ الجولة';

  mzParticipants.clear();
  mzPendingFollowers.clear();
  mzKickedDuringRound.clear();
  mzPos.clear();
  mzRoundsPlayed = 0;
  mzGameStatus = 'waiting';
  setMzGameStatus('waiting');
  setDotById('mz-dot', 'connecting');
}

function setMzGameStatus(s) {
  mzGameStatus = s;
  const strip = document.getElementById('mz-status-strip');
  strip.className = 'status-strip ' + s;
  if (s === 'waiting') strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في الشات';
  else if (s === 'active') strip.innerHTML = '🧩 المتاهة شغالة — اكتبوا يمين / يسار / فوق / تحت عشان تتحركون!';
  else if (s === 'finished') strip.innerHTML = '🏆 انتهت الجولة!';
}

// ==================== MAZE TIKTOK/KICK/YOUTUBE/TWITCH ====================
function connectMzKick() {
  if (mzReconnectTimer) { clearTimeout(mzReconnectTimer); mzReconnectTimer = null; }
  if (mzWs) { try { mzWs.close(1000); } catch(e){} mzWs = null; }
  setDotById('mz-dot', 'connecting');
  const kickUser = (document.getElementById('mz-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); setDotById('mz-dot', 'off'); return; }
  mzWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleMzTikTokEvent(evt); },
    () => { setDotById('mz-dot', 'on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      setDotById('mz-dot', 'off');
      if (gamePlatform['mz'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      mzReconnectAttempts++;
      if (mzReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      mzReconnectTimer = setTimeout(connectMzKick, 4000);
    }
  );
}

function connectMzYouTube() {
  if (mzReconnectTimer) { clearTimeout(mzReconnectTimer); mzReconnectTimer = null; }
  if (mzWs) { try { mzWs.close(1000); } catch(e){} mzWs = null; }
  setDotById('mz-dot', 'connecting');
  const ytUser = (document.getElementById('mz-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); setDotById('mz-dot', 'off'); return; }
  mzWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; handleMzTikTokEvent(evt); },
    () => { setDotById('mz-dot', 'on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      setDotById('mz-dot', 'off');
      if (gamePlatform['mz'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      mzReconnectAttempts++;
      if (mzReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      mzReconnectTimer = setTimeout(connectMzYouTube, 6000);
    }
  );
}

function connectMzTwitch() {
  if (mzReconnectTimer) { clearTimeout(mzReconnectTimer); mzReconnectTimer = null; }
  if (mzWs) { try { mzWs.close(1000); } catch(e){} mzWs = null; }
  setDotById('mz-dot', 'connecting');
  mzWs = twitchOpenIRC(mzUser,
    (displayName, uniqueId, message) => handleMzTikTokEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { setDotById('mz-dot', 'on'); toast('✅ متصل بشات تويتش: ' + mzUser); },
    (e) => {
      setDotById('mz-dot', 'off');
      if (gamePlatform['mz'] !== 'twitch') return;
      mzReconnectAttempts++;
      if (mzReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      mzReconnectTimer = setTimeout(connectMzTwitch, 4000);
    }
  );
}

function connectMzTikTok() {
  if (gamePlatform['mz'] === 'twitch') { connectMzTwitch(); return; }
  if (gamePlatform['mz'] === 'kick') { connectMzKick(); return; }
  if (gamePlatform['mz'] === 'youtube') { connectMzYouTube(); return; }
  if (mzReconnectTimer) { clearTimeout(mzReconnectTimer); mzReconnectTimer = null; }
  if (mzWs) { try { mzWs.close(1000); } catch(e){} mzWs = null; }
  setDotById('mz-dot', 'connecting');

  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  let mzClosedOnce = false;
  const mzWsStatus = tiktokGameBridgeStatusHandler((s) => setDotById('mz-dot', s), mzUser, toast);
  let mzWsSock = null;
  mzWsSock = mzWs = tiktokOpenWS(mzUser, '',
    (data) => {
      if (data && data.type === 'bridge_status') { mzWsStatus(data); return; }
      handleMzTikTokEvent(data);
    },
    () => {
      setDotById('mz-dot', 'on');
      mzReconnectAttempts = 0;
      connectMzTikTok._notLiveTries = 0;
      if (!mzConnectedOnce) { toast('✅ متصل ببث @' + mzUser); mzConnectedOnce = true; }
    },
    (e) => {
      if (!mzWsSock || mzWs !== mzWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { setDotById('mz-dot', 'off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      if (mzClosedOnce) return;
      mzClosedOnce = true;
      setDotById('mz-dot', 'off');
      if (e.code === 4404) {
        connectMzTikTok._notLiveTries = (connectMzTikTok._notLiveTries || 0) + 1;
        if (connectMzTikTok._notLiveTries <= 3) { mzReconnectTimer = setTimeout(connectMzTikTok, 4000 * connectMzTikTok._notLiveTries); return; }
        connectMzTikTok._notLiveTries = 0;
        toast('⚠️ البث مو شغال');
      }
      else if (e.code === 4400) { toast('❌ يوزر البث غير صحيح — تأكد من كتابته'); }
      else if (mzGameStatus !== 'finished') {
        mzReconnectAttempts++;
        if (mzReconnectAttempts <= 5) mzReconnectTimer = setTimeout(connectMzTikTok, 5000);
        else toast('⚠️ تعذّر الاتصال — تأكد إن البث مفتوح');
      }
    });
  if (!mzWsSock) { toast('❌ فشل الاتصال'); setDotById('mz-dot', 'off'); return; }
}

function handleMzTikTokEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('mz', text, user, { participantsMap: mzParticipants, joinFn: mzJoinParticipant })) return;

      // انضمام أثناء الانتظار
      if (mzGameStatus === 'waiting') {
        if (joinTextMatches(text, mzKeyword, 'mz', user)) mzJoinParticipant(user);
      }
      // أثناء الجولة: كلمة اتجاه صحيحة من لاعب مسجل = خطوة بالمتاهة
      else if (mzGameStatus === 'active' && mzParticipants.has(user.uniqueId)) {
        const dir = mzWordToDir(text);
        if (dir) mzMove(user.uniqueId, dir);
      }

      addMzChatMsg(user, text);
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (mzPendingFollowers.has(user.uniqueId)) {
        mzPendingFollowers.delete(user.uniqueId);
        mzJoinParticipant(user);
      }
    }
  });
}

// ==================== MAZE JOIN/LEAVE ====================
function mzJoinParticipant(user) {
  if (mzParticipants.has(user.uniqueId)) return;
  if (mzKickedDuringRound.has(user.uniqueId)) return;
  if (mzGameStatus === 'active') return; // ينضم فقط قبل بدء الجولة أو بين الجولات
  if (mzParticipants.size >= mzMaxPlayers) { toastFast('⚠️ المتاهة مكتملة — أقصى عدد لاعبين ' + mzMaxPlayers); return; }
  if (!followGateAllows('mz', user)) {
    mzPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل المتاهة!');
    return;
  }
  mzParticipants.set(user.uniqueId, user);
  mzPos.set(user.uniqueId, { r: mzStart.r, c: mzStart.c });
  document.getElementById('mz-p-count').textContent = mzParticipants.size;
  announceDeveloperJoinIfApplicable(user);
  const container = document.getElementById('mz-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();
  const tag = buildParticipantChip(user, mzParticipants.size, 'mz-tag-' + user.uniqueId);
  container.appendChild(tag);
  toastFast('🧩 ' + user.nickname + ' انضم للمتاهة!');
  liveRoundsMirror('mz', mzParticipants);
  if (mzGameStatus !== 'waiting') mzRenderTokens(); // انضمام بين الجولات — يظهر فوراً بنقطة البداية
}

function mzRemoveParticipant(uniqueId) {
  if (!mzParticipants.has(uniqueId)) return;
  mzParticipants.delete(uniqueId);
  mzPos.delete(uniqueId);
  document.getElementById('mz-p-count').textContent = mzParticipants.size;
  const tag = document.getElementById('mz-tag-' + uniqueId);
  if (tag) tag.remove();
  const token = document.getElementById('mz-token-' + uniqueId);
  if (token) token.remove();
  liveRoundsMirror('mz', mzParticipants);
}

function mzKickParticipant(uniqueId) {
  if (mzGameStatus === 'active') mzKickedDuringRound.add(uniqueId);
  mzRemoveParticipant(uniqueId);
  toast('🚫 تم طرد اللاعب');
}

function mzOpenKickModal() {
  kickModalOpen('mz', mzParticipants, mzKickParticipant);
}

const mzLiveCommandHandlers = {
  join(payload) {
    mzJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    mzRemoveParticipant(payload.uniqueId);
  }
};

// ==================== MAZE GENERATION (recursive backtracker) ====================
function mzGenerateGrid(cols, rows) {
  const grid = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) row.push({ N: true, E: true, S: true, W: true, v: false });
    grid.push(row);
  }
  const opp = { N: 'S', S: 'N', E: 'W', W: 'E' };
  const stack = [[0, 0]];
  grid[0][0].v = true;
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const options = [];
    if (r > 0 && !grid[r - 1][c].v) options.push(['N', r - 1, c]);
    if (c < cols - 1 && !grid[r][c + 1].v) options.push(['E', r, c + 1]);
    if (r < rows - 1 && !grid[r + 1][c].v) options.push(['S', r + 1, c]);
    if (c > 0 && !grid[r][c - 1].v) options.push(['W', r, c - 1]);
    if (!options.length) { stack.pop(); continue; }
    const [dir, nr, nc] = options[Math.floor(Math.random() * options.length)];
    grid[r][c][dir] = false;
    grid[nr][nc][opp[dir]] = false;
    grid[nr][nc].v = true;
    stack.push([nr, nc]);
  }
  return grid;
}

// أبعد خلية عن نقطة البداية (عبر BFS على الممرات المفتوحة فعلياً) — تصير الهدف،
// فيضمن حل المتاهة دايماً ويبعد التاج قدر الإمكان عن نقطة الانطلاق.
function mzFarthestCell(grid, cols, rows, start) {
  const dist = Array.from({ length: rows }, () => new Array(cols).fill(-1));
  dist[start.r][start.c] = 0;
  const q = [[start.r, start.c]];
  let far = { r: start.r, c: start.c }, best = 0;
  while (q.length) {
    const [r, c] = q.shift();
    const d = dist[r][c];
    if (d > best) { best = d; far = { r, c }; }
    const cell = grid[r][c];
    if (!cell.N && dist[r - 1]?.[c] === -1) { dist[r - 1][c] = d + 1; q.push([r - 1, c]); }
    if (!cell.S && dist[r + 1]?.[c] === -1) { dist[r + 1][c] = d + 1; q.push([r + 1, c]); }
    if (!cell.E && dist[r]?.[c + 1] === -1) { dist[r][c + 1] = d + 1; q.push([r, c + 1]); }
    if (!cell.W && dist[r]?.[c - 1] === -1) { dist[r][c - 1] = d + 1; q.push([r, c - 1]); }
  }
  return far;
}

function mzBuildNewMaze() {
  const dims = MZ_SIZE_MAP[mzSize] || MZ_SIZE_MAP.medium;
  mzCols = dims.cols; mzRows = dims.rows;
  mzGrid = mzGenerateGrid(mzCols, mzRows);
  mzStart = { r: 0, c: 0 };
  mzGoal = mzFarthestCell(mzGrid, mzCols, mzRows, mzStart);
}

// ==================== MAZE RENDER ====================
function mzRenderGrid() {
  const wrap = document.getElementById('mz-board-wrap');
  const grid = document.getElementById('mz-grid');
  const maxW = Math.min(760, (wrap.parentElement?.clientWidth || 760) - 30);
  mzCellSize = Math.max(24, Math.min(46, Math.floor((maxW - 28) / mzCols)));
  grid.style.gridTemplateColumns = `repeat(${mzCols}, ${mzCellSize}px)`;
  grid.style.gridTemplateRows = `repeat(${mzRows}, ${mzCellSize}px)`;
  grid.style.width = (mzCellSize * mzCols) + 'px';
  grid.style.height = (mzCellSize * mzRows) + 'px';
  grid.innerHTML = '';
  for (let r = 0; r < mzRows; r++) {
    for (let c = 0; c < mzCols; c++) {
      const cell = mzGrid[r][c];
      const div = document.createElement('div');
      let cls = 'mz-cell';
      if (cell.N) cls += ' mz-w-n';
      if (cell.E) cls += ' mz-w-e';
      if (cell.S) cls += ' mz-w-s';
      if (c === 0 && cell.W) cls += ' mz-w-w';
      if (r === mzGoal.r && c === mzGoal.c) cls += ' mz-goal-cell';
      if (mzFakeGoal && r === mzFakeGoal.r && c === mzFakeGoal.c) cls += ' mz-goal-cell';
      if (r === mzStart.r && c === mzStart.c) cls += ' mz-start-cell';
      div.className = cls;
      grid.appendChild(div);
    }
  }
  mzRenderTokens();
}

function mzTokenTopLeft(r, c) {
  const pad = Math.max(3, Math.floor(mzCellSize * 0.12));
  const size = mzCellSize - pad * 2;
  return { top: r * mzCellSize + pad, left: c * mzCellSize + pad, size };
}

function mzRenderTokens() {
  const grid = document.getElementById('mz-grid');
  if (!grid) return;
  mzParticipants.forEach((user, uid) => {
    let token = document.getElementById('mz-token-' + uid);
    const pos = mzPos.get(uid) || mzStart;
    const { top, left, size } = mzTokenTopLeft(pos.r, pos.c);
    if (!token) {
      token = document.createElement('div');
      token.className = 'mz-token';
      token.id = 'mz-token-' + uid;
      token.innerHTML = user.avatar
        ? avatarImgWithFallback(user.avatar, '', '🙂', uid)
        : `<div class="mz-token-fb">${esc((user.nickname || '?')[0])}</div>`;
      const nameTag = document.createElement('div');
      nameTag.className = 'mz-token-name';
      nameTag.textContent = user.nickname || uid;
      token.appendChild(nameTag);
      grid.appendChild(token);
    }
    token.style.width = size + 'px';
    token.style.height = size + 'px';
    token.style.top = top + 'px';
    token.style.left = left + 'px';
  });
}

// ==================== MAZE ROUND CONTROL ====================
function startMzRound() {
  if (mzGameStatus === 'active') return;
  if (mzParticipants.size === 0) { toast('⚠️ لا يوجد لاعبون'); return; }
  mzBuildNewMaze();
  mzParticipants.forEach((user, uid) => mzPos.set(uid, { r: mzStart.r, c: mzStart.c }));
  mzRoundsPlayed++;
  mzGameStatus = 'active';
  setMzGameStatus('active');
  document.getElementById('mz-btn-round').disabled = true;
  document.getElementById('mz-btn-round').textContent = '🧩 الجولة شغالة...';
  document.getElementById('mz-participants-overlay').style.display = 'none';
  document.getElementById('mz-dirs-row').style.display = 'flex';
  document.getElementById('mz-board-wrap').style.display = 'block';
  mzRenderGrid();
  contestNoteRoundStarted('mz');
  toast('🧩 جولة جديدة بدأت! اكتبوا يمين / يسار / فوق / تحت');
}

function mzMove(uid, dir) {
  if (mzGameStatus !== 'active') return;
  const pos = mzPos.get(uid);
  if (!pos) return;
  const cell = mzGrid[pos.r]?.[pos.c];
  if (!cell || cell[dir]) return; // جدار يمنع الحركة
  const delta = { N: [-1, 0], S: [1, 0], E: [0, 1], W: [0, -1] }[dir];
  const nr = pos.r + delta[0], nc = pos.c + delta[1];
  if (nr < 0 || nr >= mzRows || nc < 0 || nc >= mzCols) return;
  mzPos.set(uid, { r: nr, c: nc });
  if (mzFakeGoal && nr === mzFakeGoal.r && nc === mzFakeGoal.c) { mzPos.set(uid, { r: mzStart.r, c: mzStart.c }); toastFast('🪤 مخرج وهمي! عاد ' + ((mzParticipants.get(uid) || {}).nickname || uid) + ' للبداية'); }
  mzRenderTokens();
  if (nr === mzGoal.r && nc === mzGoal.c) mzFinishRound(uid);
}

function mzFinishRound(winnerUid) {
  if (mzGameStatus === 'finished') return;
  mzGameStatus = 'finished';
  setMzGameStatus('finished');
  const winnerUser = mzParticipants.get(winnerUid);
  const token = document.getElementById('mz-token-' + winnerUid);
  if (token) token.classList.add('mz-winner-token');
  document.getElementById('mz-btn-round').disabled = false;
  document.getElementById('mz-btn-round').textContent = '▶ جولة جديدة';
  if (winnerUser) {
    recordWin(winnerUser, 'المتاهة');
    setTimeout(() => mzShowWinner(winnerUser), 1200);
  }
}

function mzShowWinner(user) {
  document.getElementById('mz-w-name').textContent = user.nickname || user.uniqueId;
  const wrap = document.getElementById('mz-w-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '👑', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname || '?')[0])}</div>`;
  }
  show('maze-winner');
}

function resetMz() {
  initMzDashboard();
  toast('🔄 تم إعادة ضبط المتاهة');
}

// ==================== MAZE CHAT LOG ====================
function addMzChatMsg(user, text) {
  const list = document.getElementById('mz-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user, 'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}
