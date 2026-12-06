// ==================== PROFILE MODAL (بروفايلي) ====================
const PROFILE_RENAME_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

// ---- أدوات عرض البروفايل (تصميم الواجهة الجديد) ----
const PF_EMOJI = /[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/gu;
function pfClean(s) { return String(s == null ? '' : s).replace(PF_EMOJI, '').replace(/\s{2,}/g, ' ').trim(); }
function pfEsc(s) { return esc(pfClean(s)); }
function pfIco(id, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#pf-' + id + '"/></svg>'; }
const pfReduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function pfFlash(el) { if (!el || pfReduceMotion) return; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }

// عدّاد الأرقام: القيمة النهائية لقارئات الشاشة فوراً، وعدّ بصري قصير
const pfStatCur = {};
function pfStatSet(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  const n = Number(val) || 0, from = pfStatCur[id] || 0, sr = document.getElementById(id + '-sr');
  if (sr) sr.textContent = n;
  pfStatCur[id] = n;
  if (pfReduceMotion || document.hidden || n === from || n === 0) { el.textContent = n; return; }
  const t0 = performance.now(), dur = 650;
  (function tick(now) {
    const p = Math.min(1, (now - t0) / dur);
    el.textContent = Math.round(from + (n - from) * (1 - Math.pow(1 - p, 3)));
    if (p < 1 && !document.hidden) requestAnimationFrame(tick); else el.textContent = n;
  })(t0);
}

// نوافذ البروفايل: إدارة التركيز (نفس الأسماء والسلوك: فتح/إغلاق بكلاس الظهور)
let pfOpenSheet = null, pfLastTrigger = null;
function pfInertPage(on) {
  const e = document.querySelector('#pg-profile .pf');
  if (e) { if (on) e.setAttribute('inert', ''); else e.removeAttribute('inert'); }
}
function pfSheetOpen(id) {
  const el = document.getElementById(id);
  if (!el) return;
  pfLastTrigger = document.activeElement;
  el.classList.add('is-on'); pfOpenSheet = el;
  document.body.classList.add('pf-lock'); pfInertPage(true);
  const close = el.querySelector('.sheet-close'); if (close) close.focus();
}
function pfSheetClose(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('is-on'); pfOpenSheet = null;
  document.body.classList.remove('pf-lock'); pfInertPage(false);
  if (pfLastTrigger && pfLastTrigger.focus) { try { pfLastTrigger.focus(); } catch (e) {} }
}
document.addEventListener('keydown', function (e) {
  if (!pfOpenSheet) return;
  if (e.key === 'Escape') { e.preventDefault(); pfSheetClose(pfOpenSheet.id); return; }
  if (e.key === 'Tab') {
    const f = pfOpenSheet.querySelectorAll('button,[href],input,[tabindex]:not([tabindex="-1"])'); if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
});

function profileSetStatus(type, msg) {
  const el = document.getElementById('profile-rename-status');
  el.className = 'pf-status' + (type ? ' is-' + type : '');
  const icon = type === 'ok' ? 'i-check' : type === 'err' ? 'i-alert' : type === 'load' ? 'i-spinner' : '';
  el.innerHTML = msg ? ((icon ? pfIco(icon) : '') + '<span>' + pfEsc(msg) + '</span>') : '';
}