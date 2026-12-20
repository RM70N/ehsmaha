// ==================== PROFILE: بيانات مستند levels/{key} المُشترَكة ====================
// نفس المستند اللي يغذّي framesSelfLevel/framesSelfOwned (framesLoadSelf) —
// صفحة البروفايل تستهلك القيم الإضافية (roundsPlayed/lastGamePlayed/
// gamesPlayCount/activityLog) من نفس الاشتراك الحي بدل فتح استماع ثانٍ.
let profileLevelsDocCache = {};
let profileUserDocCache = {};

const PROFILE_ACHIEVEMENTS = [
  { id: 'lvl5', name: 'الخطوة الأولى', icon: 'b-lvl5', desc: 'وصلت لفل 5', check: (d) => d.level >= 5 },
  { id: 'lvl10', name: 'لاعب نشيط', icon: 'b-lvl10', desc: 'وصلت لفل 10', check: (d) => d.level >= 10 },
  { id: 'lvl20', name: 'محترف', icon: 'b-lvl20', desc: 'وصلت لفل 20', check: (d) => d.level >= 20 },
  { id: 'lvl30', name: 'أسطورة', icon: 'b-lvl30', desc: 'وصلت لفل 30', check: (d) => d.level >= 30 },
  { id: 'rounds10', name: 'بداية الطريق', icon: 'b-rounds10', desc: 'لعبت 10 راوندات', check: (d) => d.roundsPlayed >= 10 },
  { id: 'rounds50', name: 'مدمن ألعاب', icon: 'b-rounds50', desc: 'لعبت 50 راوند', check: (d) => d.roundsPlayed >= 50 },
  { id: 'rounds200', name: 'محترف الراوندات', icon: 'b-rounds200', desc: 'لعبت 200 راوند', check: (d) => d.roundsPlayed >= 200 },
  { id: 'solo5', name: 'بطل الفردي', icon: 'b-solo5', desc: '5 فوزات بالألعاب الفردية', check: (d) => d.soloWinCount >= 5 },
  { id: 'solo20', name: 'أسطورة الفردي', icon: 'b-solo20', desc: '20 فوز بالألعاب الفردية', check: (d) => d.soloWinCount >= 20 },
  { id: 'frames1', name: 'مزيّن', icon: 'b-frames1', desc: 'امتلكت أول إطار', check: (d) => d.ownedFramesCount >= 1 },
  { id: 'games3', name: 'متنوع', icon: 'b-games3', desc: 'لعبت 3 ألعاب مختلفة', check: (d) => d.gamesVariety >= 3 },
  { id: 'games8', name: 'مستكشف الألعاب', icon: 'b-games8', desc: 'لعبت 8 ألعاب مختلفة', check: (d) => d.gamesVariety >= 8 }
];

function profileAchievementDataSnapshot() {
  return {
    level: framesSelfLevel,
    roundsPlayed: Number(profileLevelsDocCache.roundsPlayed) || 0,
    soloWinCount: Number(profileUserDocCache.soloWinCount) || 0,
    ownedFramesCount: framesSelfOwned.length,
    gamesVariety: Object.keys(profileLevelsDocCache.gamesPlayCount || {}).length
  };
}

function profileAchievementsEarned() {
  const d = profileAchievementDataSnapshot();
  return PROFILE_ACHIEVEMENTS.filter(a => a.check(d));
}

function profileAchievementsBadgeRefresh() {
  const earned = profileAchievementsEarned();
  const sub = document.getElementById('profile-achv-sub');
  if (!sub) return;
  const next = earned.length + ' من ' + PROFILE_ACHIEVEMENTS.length + ' وسام';
  if (sub.getAttribute('data-v') === next) return;
  sub.setAttribute('data-v', next);
  sub.innerHTML = '<b>' + earned.length + '</b>من ' + PROFILE_ACHIEVEMENTS.length + ' وسام';
  sub.setAttribute('aria-label', next);
  pfFlash(sub);
}

function profileMostPlayedGame() {
  const map = profileLevelsDocCache.gamesPlayCount || {};
  let bestTag = '', bestCount = 0;
  Object.keys(map).forEach(tag => {
    const c = Number(map[tag]) || 0;
    if (c > bestCount) { bestCount = c; bestTag = tag; }
  });
  if (!bestTag) return null;
  return { name: gamesInfoByTag(bestTag).name, count: bestCount };
}

// يُستدعى من framesLoadSelf عند كل تحديث حي لمستند levels/{key} — يحدّث كل
// عناصر البروفايل المبنية على هذا المستند (لفل، أكثر لعباً، وسام الإنجازات،
// إطار الأفتار الكبير المُفعَّل).
function profileLevelsDocRefresh(v) {
  profileLevelsDocCache = v || {};
  const lvlEl = document.getElementById('profile-level-num');
  if (lvlEl) lvlEl.textContent = framesSelfLevel;
  const mostPlayed = profileMostPlayedGame();
  const nameEl = document.getElementById('profile-stat-mostplayed-name');
  const countEl = document.getElementById('profile-stat-mostplayed-count');
  if (nameEl) nameEl.textContent = mostPlayed ? pfClean(mostPlayed.name) : '-';
  if (countEl) countEl.textContent = mostPlayed ? (mostPlayed.count + ' مرة') : '';
  profileAchievementsBadgeRefresh();
  profileAvatarFrameSync();
}

// يعدّ شارة "X مملوكة" بزر الإطارات بالبروفايل — framesSelfOwned تشمل أصلاً
// الإطارات العادية + العامة + الخاصة المُهداة (كلها مصفوفة ownedFrames الحقيقية).
function profileFramesCountRefresh() {
  const badge = document.getElementById('profile-frames-count-badge');
  if (badge) badge.textContent = framesEffectiveOwnedCount() + ' مملوكة';
}

// يلبس صورة الإطار المُفعَّل حول الأفتار الكبير بمنتصف البطاقة — نفس بيانات
// hole/ratio المستخدمة بـframesInjectRingWithFrame لبطاقات المشاركين، بس
// بحاوية مخصّصة لحجم البروفايل (بانر عريض بدل دائرة صغيرة). الحلقة المتوهجة
// الافتراضية تظهر فقط لمن ما عنده إطار مفعّل.
let profileAvatarFrameSyncSeq = 0;
async function profileAvatarFrameSync() {
  const wrap = document.getElementById('profile-avatar-ring-wrap');
  if (!wrap) return;
  const activeId = framesSelfActive;
  const requestId = ++profileAvatarFrameSyncSeq;
  if (!activeId) { profileAvatarFrameApply(wrap, null); return; }
  const f = await framesResolveFrame(activeId);
  if (requestId !== profileAvatarFrameSyncSeq || framesSelfActive !== activeId) return; // طلب أحدث تجاوز هذا
  profileAvatarFrameApply(wrap, f);
}

let profileFrameState = null;
function profileAvatarFrameApply(wrap, f) {
  const img = f && (f.gallery || f.imageUrl);
  profileFrameState = (f && img && f.hole) ? { gallery: img, hole: f.hole, ratio: f.ratio } : null;
  profileAvatarLayout();
}

// تموضع الأفتار داخل فتحة الإطار + شارة اللفل (أحجام متجاوبة)
function profileAvatarLayout() {
  const wrap = document.getElementById('profile-avatar-ring-wrap'), av = document.getElementById('profile-avatar-big'), stage = document.querySelector('#pg-profile .pf-stage');
  if (!wrap || !av) return;
  const badge = wrap.querySelector('.profile-level-badge'), vw = window.innerWidth;
  const base = vw >= 1280 ? 168 : vw >= 768 ? 148 : 124, f = profileFrameState;
  if (!f) {
    wrap.classList.remove('has-frame'); wrap.style.backgroundImage = '';
    wrap.style.width = base + 'px'; wrap.style.height = base + 'px';
    av.style.cssText = '';
    if (badge) { badge.style.top = ''; badge.style.left = ''; badge.style.bottom = ''; badge.style.transform = ''; }
    return;
  }
  const hole = f.hole, l = hole[0], t = hole[1], w = hole[2], h = hole[3];
  const ratio = Number(f.ratio) > 0 ? Number(f.ratio) : 2.5;
  const padding = vw >= 768 ? 64 : 36, stageW = (stage && stage.clientWidth) || vw;
  let avail = Math.max(160, stageW - padding);
  if (vw >= 768) avail = Math.min(avail, Math.round((stageW - padding) * (vw >= 1280 ? 0.46 : 0.5)));
  let H = base; if (H * ratio > avail) H = Math.max(60, Math.floor(avail / ratio));
  const W = Math.round(H * ratio);
  wrap.classList.add('has-frame');
  wrap.style.backgroundImage = "url('" + f.gallery + "')";
  wrap.style.width = W + 'px'; wrap.style.height = H + 'px';
  const d = Math.max(1, Math.round(Math.min(W * (w / 100), H * (h / 100)))), half = Math.round(d / 2);
  av.style.position = 'absolute';
  av.style.left = 'calc(' + (l + w / 2) + '% - ' + half + 'px)';
  av.style.top = 'calc(' + (t + h / 2) + '% - ' + half + 'px)';
  av.style.width = d + 'px'; av.style.height = d + 'px';
  av.style.fontSize = Math.max(12, Math.round(d * 0.42)) + 'px';
  if (badge) {
    badge.style.left = (l + w / 2) + '%'; badge.style.bottom = 'auto'; badge.style.transform = 'translateX(-50%)';
    badge.style.top = 'calc(' + (t + h / 2) + '% + ' + (half - 14) + 'px)';
  }
}
window.addEventListener('resize', function () { profileAvatarLayout(); });
document.addEventListener('DOMContentLoaded', function () {
  const stage = document.querySelector('#pg-profile .pf-stage');
  if (stage && 'ResizeObserver' in window) new ResizeObserver(function () { profileAvatarLayout(); }).observe(stage);
  profileAvatarLayout();
});

// ==================== PROFILE: حالة اتصال البث (تُعاد استخدامها من نفس
// homeUpdateConnectionBadge — لا حالة موازية) ====================
function profileConnStatusSync() {
  const homeBadge = document.getElementById('home-conn-badge');
  const online = homeBadge ? homeBadge.classList.contains('online') : false;
  const homeText = document.getElementById('home-conn-badge-text');
  const label = (online && homeText) ? homeText.textContent.replace(/^متصل\s*·\s*/, '') : '';
  profileUpdateConnBadge(online, label);
}

function profileUpdateConnBadge(connected, platformLabel) {
  const status = document.getElementById('profile-conn-status');
  const text = document.getElementById('profile-conn-text');
  if (!status || !text) return;
  const was = status.classList.contains('is-online');
  status.classList.toggle('is-online', !!connected);
  const label = pfClean(platformLabel);
  text.innerHTML = connected ? ('متصل' + (label ? '<i>' + esc(label) + '</i>' : '')) : 'غير متصل';
  if (was !== !!connected) pfFlash(status);
}

// ==================== PROFILE: الألعاب المفضلة (pinnedGames) ====================
function profileFavoriteGamesRefresh() {
  const sub = document.getElementById('profile-pinned-sub');
  if (sub) sub.textContent = gamesPinnedList.length + ' ألعاب مثبّتة';
  profileRenderPinnedList();
}

function pfSafeIcon(html) {
  const h = String(html || '');
  if (/<svg|<img/i.test(h)) return h.replace(PF_EMOJI, '');
  return pfIco('i-gamepad');
}

function profileRenderPinnedList() {
  const list = document.getElementById('profile-pinned-list');
  if (!list) return;
  if (!gamesPinnedList.length) {
    list.innerHTML = '<div class="pf-empty">' + pfIco('i-heart') + '<div>ما ثبّت أي لعبة بعد، افتح صفحة الألعاب واضغط أيقونة القلب ' + pfIco('i-heart', 'ic-inline') + ' على أي بطاقة لعبة</div></div>';
    return;
  }
  list.innerHTML = gamesPinnedList.map((tag, i) => {
    const info = gamesInfoByTag(tag);
    return '<div class="profile-list-row row-in" style="--i:' + i + '">' +
      '<div class="profile-list-row-icon">' + pfSafeIcon(info.iconHtml) + '</div>' +
      '<div class="profile-list-row-main"><div class="profile-list-row-name">' + pfEsc(info.name) + '</div></div>' +
      '<button type="button" class="pf-remove-btn profile-list-row-action" data-tag="' + esc(tag) + '" aria-label="إزالة ' + pfEsc(info.name) + '">إزالة</button>' +
    '</div>';
  }).join('');
}
// إزالة لعبة مفضلة: نفس الاستدعاء الأصلي gamesTogglePin ثم إعادة رسم القائمة
document.addEventListener('click', function (e) {
  const b = e.target.closest && e.target.closest('#profile-pinned-list .pf-remove-btn');
  if (!b) return;
  gamesTogglePin(b.getAttribute('data-tag')).then(profileFavoriteGamesRefresh);
});

function profilePinnedGamesOpen() {
  profileRenderPinnedList();
  pfSheetOpen('profile-pinned-overlay');
}
function profilePinnedGamesClose() {
  pfSheetClose('profile-pinned-overlay');
}

// ==================== PROFILE: الإنجازات والشارات ====================
function profileRenderAchievementsList() {
  const list = document.getElementById('profile-achievements-list');
  if (!list) return;
  const d = profileAchievementDataSnapshot();
  list.innerHTML = PROFILE_ACHIEVEMENTS.map((a, i) => {
    const earned = a.check(d);
    return '<div class="profile-list-row row-in ' + (earned ? 'earned' : 'locked') + '" style="--i:' + i + '">' +
      '<div class="profile-list-row-icon">' + pfIco(earned ? a.icon : 'i-lock') + '</div>' +
      '<div class="profile-list-row-main"><div class="profile-list-row-name">' + esc(a.name) + '</div><div class="profile-list-row-sub">' + esc(a.desc) + '</div></div>' +
      (earned ? '<span class="earned-mark">' + pfIco('i-check') + '<span class="sr">مكتسب</span></span>' : '<span class="sr">مقفل</span>') +
    '</div>';
  }).join('');
}

function profileAchievementsOpen() {
  profileRenderAchievementsList();
  pfSheetOpen('profile-achievements-overlay');
}
function profileAchievementsClose() {
  pfSheetClose('profile-achievements-overlay');
}

// ==================== PROFILE: سجل النشاط ====================
function profileRelativeTime(ms) {
  if (!ms) return '';
  const diff = Date.now() - ms;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'الآن';
  if (min < 60) return 'قبل ' + min + ' دقيقة';
  const hr = Math.floor(min / 60);
  if (hr < 24) return 'قبل ' + hr + ' ساعة';
  const day = Math.floor(hr / 24);
  return 'قبل ' + day + ' يوم';
}

function profileRenderActivityList() {
  const list = document.getElementById('profile-activity-list');
  if (!list) return;
  const log = Array.isArray(profileLevelsDocCache.activityLog) ? profileLevelsDocCache.activityLog : [];
  if (!log.length) {
    list.innerHTML = '<div class="pf-empty">' + pfIco('i-clock') + '<div>ما فيه نشاط مسجّل بعد، أول ما تلعب راوند بأي بث يظهر هنا</div></div>';
    return;
  }
  list.innerHTML = log.map((entry, i) => {
    const info = gamesInfoByTag(entry.game);
    return '<div class="profile-list-row row-in" style="--i:' + i + '">' +
      '<div class="profile-list-row-icon">' + pfSafeIcon(info.iconHtml) + '</div>' +
      '<div class="profile-list-row-main"><div class="profile-list-row-name">' + pfEsc(info.name) + '</div><div class="profile-list-row-sub">' + esc(profileRelativeTime(entry.at)) + '</div></div>' +
    '</div>';
  }).join('');
}

function profileActivityOpen() {
  profileRenderActivityList();
  pfSheetOpen('profile-activity-overlay');
}
function profileActivityClose() {
  pfSheetClose('profile-activity-overlay');
}

// ==================== PROFILE: تغيير اليوزر (كشف/إخفاء الحقل) ====================
function profileRenameToggle() {
  const panel = document.getElementById('profile-rename-panel');
  const reveal = document.getElementById('profile-rename-reveal');
  const btn = document.getElementById('profile-rename-toggle-btn');
  if (!panel || !reveal) return;
  const willShow = !reveal.classList.contains('is-open');
  reveal.classList.toggle('is-open', willShow);
  if (willShow) panel.removeAttribute('inert'); else panel.setAttribute('inert', '');
  if (btn) btn.setAttribute('aria-expanded', willShow ? 'true' : 'false');
  if (willShow) {
    const input = document.getElementById('profile-new-username');
    setTimeout(() => { input.focus({ preventScroll: true }); input.scrollIntoView({ block: 'center', behavior: pfReduceMotion ? 'auto' : 'smooth' }); }, pfReduceMotion ? 0 : 280);
  }
}
function profileRenameReset() {
  const panel = document.getElementById('profile-rename-panel');
  const reveal = document.getElementById('profile-rename-reveal');
  const btn = document.getElementById('profile-rename-toggle-btn');
  if (reveal) reveal.classList.remove('is-open');
  if (panel) panel.setAttribute('inert', '');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

async function profileOpen() {
  if (!currentUser || !currentUsername) return;
  show('profile'); // صارت صفحة مستقلة بدل مودال — نفس نمط التنقّل بباقي الموقع
  window.scrollTo(0, 0);
  document.getElementById('profile-username-big').textContent = currentUsername;
  document.getElementById('profile-handle').textContent = '@' + currentUsername;
  playerAvatarRender(document.getElementById('profile-avatar-big'), currentUsername);
  playerAvatarRender(document.getElementById('profile-tiktok-link-icon'), currentUsername);
  document.getElementById('profile-new-username').value = '';
  profileRenameReset();
  profilePlayerLinkRefresh();
  profileSetStatus('', '');
  pfStatSet('profile-stat-solo', 0);
  document.getElementById('profile-stat-mostplayed-name').textContent = '-';
  document.getElementById('profile-stat-mostplayed-count').textContent = '';
  profileConnStatusSync();

  const renameBtn = document.getElementById('profile-rename-btn');
  renameBtn.disabled = false;
  renameBtn.textContent = 'حفظ اليوزر الجديد';

  // نفس الاشتراك الحي يغذّي: لفل، إطارات مملوكة/مفعّل، روندات، آخر/أكثر
  // لعبة، سجل النشاط، الإنجازات — بدل فتح عدة استماعات منفصلة على نفس المستند.
  framesLoadSelf();
  gamesPinnedEnsureLoaded();
  profileFavoriteGamesRefresh();

  // حالات واضحة: loading → ready (قد تكون فارغة فعلاً) أو failed (لا نعرض أصفاراً كأنها بيانات حقيقية)
  const pgEl = document.getElementById('pg-profile'); if (pgEl) pgEl.setAttribute('data-pf-state', 'loading');
  try {
    const data = await authGetUserDoc(currentUser.uid);
    profileUserDocCache = data || {};
    if (pgEl) pgEl.setAttribute('data-pf-state', data ? 'ready' : 'empty');
    try { const t = document.getElementById('profile-title'), at = data && data.activeTitle && data.activeTitle.text; if (t) { t.textContent = at ? String(at).slice(0, 24) : ''; t.hidden = !at; } } catch (e) {}   // اللقب المختار من صفحة الإنجازات (يظهر لك فقط)
    const changedMs = data && data.usernameChangedAt && data.usernameChangedAt.toMillis ? data.usernameChangedAt.toMillis() : 0;
    const remainingMs = changedMs ? (changedMs + PROFILE_RENAME_COOLDOWN_MS - Date.now()) : 0;
    if (remainingMs > 0) {
      const remainingDays = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
      renameBtn.disabled = true;
      renameBtn.textContent = 'تقدر تغيّر اليوزر بعد ' + remainingDays + ' يوم';
    }
    pfStatSet('profile-stat-solo', (data && data.soloWinCount) || 0);
    profileAchievementsBadgeRefresh();
  } catch (err) {
    // فشل التحميل ≠ لا توجد بيانات: نعرض شرطة بدل 0 ونوضّح الحالة، ولا نكتب شيئاً (الصفحة للقراءة فقط)
    if (pgEl) pgEl.setAttribute('data-pf-state', 'failed');
    const soloEl = document.getElementById('profile-stat-solo'); if (soloEl) soloEl.textContent = '—';
    profileSetStatus('err', 'تعذّر تحميل بيانات البروفايل الآن، جرّب لاحقاً');
  }
}

// "إغلاق" البروفايل = رجوع للصفحة اللي جاء منها المستخدم (أو الرئيسية) —
// نفس التوقيع القديم عشان أي مُنادٍ قديم يستمر يشتغل بدون تعديل.
function profileClose() {
  if (framesSelfUnsub) { framesSelfUnsub(); framesSelfUnsub = null; }
  navGoBackFromSubPage();
}

async function profileRenameUsername() {
  const newUsername = document.getElementById('profile-new-username').value.trim();
  if (!authValidateUsernameFormat(newUsername)) {
    profileSetStatus('err', 'اليوزر لازم يكون بين 3 و20 حرف (إنجليزي/أرقام/_) بدون مسافات');
    return;
  }
  if (newUsername.toLowerCase() === currentUsername.toLowerCase()) {
    profileSetStatus('err', 'هذا نفس يوزرك الحالي');
    return;
  }

  const btn = document.getElementById('profile-rename-btn');
  btn.disabled = true;
  profileSetStatus('load', 'جارِ الحفظ...');
  try {
    await authRenameUsername(currentUser.uid, currentUsername, newUsername);
    try { await fb.updateProfile(currentUser, { displayName: newUsername }); } catch (e2) {}
    currentUsername = newUsername;
    authUpdateChip();
    document.getElementById('profile-username-big').textContent = currentUsername;
    document.getElementById('profile-handle').textContent = '@' + currentUsername;
    playerAvatarRender(document.getElementById('profile-avatar-big'), currentUsername);
    document.getElementById('profile-new-username').value = '';
    profileSetStatus('ok', 'تم تغيير اليوزر بنجاح');
    btn.textContent = 'تقدر تغيّر اليوزر بعد 7 يوم';
  } catch (err) {
    btn.disabled = false;
    if (err && err.message === 'USERNAME_TAKEN') {
      profileSetStatus('err', 'هذا اليوزر مستخدم من شخص ثاني، جرّب يوزر غير');
    } else {
      profileSetStatus('err', authErrorMessage(err));
    }
  }
}