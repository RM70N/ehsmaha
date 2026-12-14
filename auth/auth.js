/* صفحات الدخول وإنشاء الحساب واختيار اليوزر (التصميم الجديد). كل منطق الحسابات أصلي في authHandleLogin / authHandleSignup / authGoogleSignIn / authHandleChooseUsername؛
   هنا طبقة العرض فقط: حالات الحقول، المشاهد المتحركة، أيقونات الرسائل. بلا أي اتصال أو تخزين من هذا الملف. */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)');
if ((navigator.deviceMemory || 8) <= 2) document.body.classList.add('lite');
const auth = $('#pg-auth'), cu = $('#pg-choose-username');
if (!auth || !cu) return;
let tab = 'login';

/* الصور (كسولة) */
function loadArt() {
  if (window.EHS_AUTH_ART) return paintArt();
  const sc = document.createElement('script'); sc.src = '/auth/auth-art.js'; sc.async = true; sc.onload = paintArt; document.head.appendChild(sc);
}
function paintArt() { $$('#pg-auth [data-img]').forEach(i => { const v = window.EHS_AUTH_ART && window.EHS_AUTH_ART[i.dataset.img]; if (v) i.src = v; }); }

/* ---------- رسائل الحالة (النصوص من نظام الحسابات الأصلي) ---------- */
let wrapping = false;
function decorate(el) {
  if (wrapping) return; wrapping = true;
  const kind = ['ok', 'err', 'load'].find(k => el.classList.contains(k)) || '';
  if (!el.classList.contains('ea-status')) el.classList.add('ea-status');
  if (kind && !el.querySelector('.ea-ic')) {
    const t = el.textContent; el.innerHTML = `<svg class="ea-ic"><use href="#au-i-${kind === 'ok' ? 'ok' : kind === 'err' ? 'x' : 'load'}"/></svg><span></span>`; el.lastChild.textContent = t;
  }
  $$('#pg-auth .ea-btn, #pg-choose-username .ea-btn').forEach(b => b.classList.toggle('busy', kind === 'load' && b.disabled));
  wrapping = false;
}
['auth-status', 'cu-status'].forEach(id => { const el = document.getElementById(id); if (el) { new MutationObserver(() => decorate(el)).observe(el, { attributes: true, attributeFilter: ['class'], childList: true }); decorate(el); } });
/* أزرار تُعطَّل أثناء المعالجة: نُظهر نقاط التحميل */
$$('#pg-auth .ea-btn, #pg-choose-username .ea-btn').forEach(b => new MutationObserver(() => { const st = b.closest('.ea-side').querySelector('.ea-status'); b.classList.toggle('busy', b.disabled && !!st && st.classList.contains('load')); }).observe(b, { attributes: true, attributeFilter: ['disabled'] }));

function field(input, kind, msg) {
  const f = input.closest('.ea-field'), m = f.querySelector('.ea-msg');
  if (m.dataset.base === undefined) m.dataset.base = m.textContent;
  f.classList.toggle('ok', kind === 'ok'); f.classList.toggle('bad', kind === 'bad');
  m.textContent = msg ?? m.dataset.base;
  input.setAttribute('aria-invalid', kind === 'bad');
}

/* ---------- التبويب (نغلّف authSwitchTab الأصلية) ---------- */
function syncTab(next) {
  tab = next; auth.dataset.tab = next;
  $$('#pg-auth .ea-title, #pg-auth .ea-form').forEach(e => e.classList.toggle('on', e.dataset.tab === next));
  $('#auth-tab-login').setAttribute('aria-selected', next === 'login'); $('#auth-tab-signup').setAttribute('aria-selected', next === 'signup');
  $('.s-login').classList.toggle('on', next === 'login'); $('.s-signup').classList.toggle('on', next === 'signup');
  fit(); arena(next === 'login' && auth.classList.contains('active'));
}
function wrapAuthFns() {
  const o = window.authSwitchTab;
  if (typeof o === 'function' && !o.__ea) { const w = function (t) { const r = o.apply(this, arguments); try { syncTab(t); } catch (e) { console.error(e); } return r; }; w.__ea = true; window.authSwitchTab = w; }
}
$('#auth-tabs').addEventListener('keydown', e => { if (!/Arrow(Left|Right)/.test(e.key)) return; const n = tab === 'login' ? 'signup' : 'login'; window.authSwitchTab(n); $('#auth-tab-' + n).focus(); });

/* ---------- إنشاء الحساب: حالة الحقول والمعاينة (محلي فقط؛ التوفر ينفحص عند الإنشاء بنظام الحسابات الأصلي) ---------- */
const RE = /^[a-zA-Z0-9_]{3,20}$/;
function userError(v) {
  if (/\s/.test(v)) return 'بدون مسافات — استخدم _ بدلها';
  if (/[^a-zA-Z0-9_]/.test(v)) return 'أحرف إنجليزية وأرقام و _ فقط';
  if (v.length < 3) return `باقي ${3 - v.length === 1 ? 'حرف' : 'حرفين'} — الحد الأدنى 3`;
  return v.length > 20 ? 'الحد الأعلى 20 حرف' : '';
}
const su = $('#auth-signup-username'), se = $('#auth-signup-email'), sp = $('#auth-signup-pass');
const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
let wasComplete = false;
function signupState() {
  const u = su.value, m = se.value.trim(), p = sp.value, ok = [RE.test(u), emailOk(m), p.length >= 6];
  const soft = e => e !== document.activeElement;
  if (!u) field(su, ''); else if (ok[0]) field(su, 'ok', 'الصيغة صحيحة — التوفر ينفحص عند الإنشاء'); else { const short = /^[a-zA-Z0-9_]{1,2}$/.test(u) && !soft(su); field(su, short ? '' : 'bad', userError(u)); }
  if (!m) field(se, ''); else field(se, ok[1] ? 'ok' : soft(se) ? 'bad' : '', ok[1] || !soft(se) ? undefined : 'اكتب إيميل صحيح مثل you@email.com');
  if (!p) field(sp, ''); else field(sp, ok[2] ? 'ok' : soft(sp) ? 'bad' : '', ok[2] ? 'تمام' : `${p.length} من 6 أحرف`);
  $$('#pg-auth .ea-meter i').forEach((b, i) => b.classList.toggle('f', i < p.length)); $('#pg-auth .ea-meter').classList.toggle('done', ok[2]);
  const name = $('#ea-su-name'); name.textContent = u || 'لاعب جديد'; name.classList.toggle('ph', !u);
  $$('#pg-auth .prog span').forEach((s, i) => s.classList.toggle('f', ok[i]));
  const all = ok.every(Boolean); $('#pg-auth .s-signup').classList.toggle('complete', all);
  if (all && !wasComplete) { const b = $('#auth-signup-btn'); b.classList.remove('ready'); void b.offsetWidth; b.classList.add('ready'); }
  wasComplete = all;
}
[su, se, sp].forEach(i => { i.addEventListener('input', signupState); i.addEventListener('blur', () => i.value && signupState()); });
[$('#auth-login-id'), $('#auth-login-pass')].forEach(i => i.addEventListener('input', () => field(i)));

/* ---------- اختيار اليوزر ---------- */
const inp = $('#cu-username'), card = $('#pg-choose-username .idc'), scene = $('#pg-choose-username .s-id');
$('#pg-choose-username .ribbon').innerHTML = '<i></i>'.repeat(20);
function idState(s, label, msg) { card.dataset.s = s; $('#ea-id-state').textContent = label; field(inp, s === 'ok' ? 'ok' : s === 'bad' ? 'bad' : '', msg); scene.classList.toggle('complete', s === 'ok'); }
function onUser() {
  const v = inp.value, name = $('#ea-id-name'), bad = userError(v);
  name.textContent = v || 'هويتك الجديدة'; name.classList.toggle('ph', !v);
  $('#ea-id-count').textContent = `${v.length} / 20`;
  $$('#pg-choose-username .ribbon i').forEach((c, i) => c.classList.toggle('f', i < v.length));
  scene.style.setProperty('--p', Math.min(v.length / 8, 1));
  const rule = (id, y, n) => { $(id).className = !v ? '' : y ? 'y' : n ? 'n' : ''; };
  rule('#r-len', v.length >= 3 && v.length <= 20, false); rule('#r-chr', /^[a-zA-Z0-9_\s]+$/.test(v), /[^a-zA-Z0-9_\s]/.test(v)); rule('#r-sp', !/\s/.test(v), /\s/.test(v));
  if (!v) return idState('empty', 'بانتظار اليوزر');
  if (/^[a-zA-Z0-9_]{1,2}$/.test(v)) return idState('empty', 'اليوزر قصير', bad);
  if (bad) return idState('bad', 'صيغة غير مقبولة', bad);
  idState('valid', 'الصيغة صحيحة', 'الصيغة صحيحة — التوفر ينفحص عند المتابعة');
}
inp.addEventListener('input', onUser);

/* ---------- ساحة الدخول ---------- */
const NS = 'http://www.w3.org/2000/svg';
const floor = $('.floor');
const poly = (pts, fill, extra = '') => `<path d="M${pts.join('L')}Z" fill="${fill}" ${extra}/>`;
const slab = (cy, w, h, d, top) => poly([[360 - w, cy], [360, cy + h], [360, cy + h + d], [360 - w, cy + d]], '#120a24') +
  poly([[360 + w, cy], [360, cy + h], [360, cy + h + d], [360 + w, cy + d]], '#241550') +
  poly([[360, cy - h], [360 + w, cy], [360, cy + h], [360 - w, cy]], top, 'stroke="rgba(196,176,255,.35)" stroke-width="1.5"');
let cells = '';
for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
  const x = 360 + (c - r) * 48, y = 334 + (c + r) * 24;
  cells += `<path class="cell" d="M${x} ${y + 4}l40 20-40 20-40-20z"/>`;
}
floor.innerHTML = slab(462, 340, 148, 22, '#160d2c') + slab(440, 278, 130, 20, '#1a1030') + slab(428, 218, 109, 16, '#120a24') + cells;
const tiles = $$('.floor .cell'), say = $('.say'), dot = $('.packet'), res = $('.result'), route = $('.route path'), players = $$('.pl');
const rounds = [
  { card: '.c-tug', who: 1, msg: 'أحمر', out: 'انضم لفريق الأحمر', cell: 9 },
  { card: '.c-color', who: 0, msg: 'أصفر', out: 'ثبت على الأصفر', cell: 6 },
  { card: '.c-bomb', who: 4, msg: '3', out: 'مرّرها للاعب 3', cell: 12 }
];
let step = 0, loop = 0, anim = null;
function round() {
  const scene = $('.s-login'), small = scene.classList.contains('compact');
  const r = rounds[step++ % 3], el = scene.querySelector(r.card), pl = players[r.who];
  const x = el.offsetLeft + el.offsetWidth / 2, y = el.offsetTop + el.offsetHeight - 6;
  const sx = small ? (r.who === 4 ? 340 : 50) : pl.offsetLeft + 27, sy = small ? 172 : pl.offsetTop - 14;
  say.textContent = r.msg; say.style.left = sx - 28 + 'px'; say.style.top = sy - (small ? 14 : 30) + 'px';
  say.classList.add('on'); pl.classList.add('say'); res.classList.remove('on');
  const path = `M${sx} ${sy - 20}Q${(sx + x) / 2} ${Math.min(sy, y) - 70} ${x} ${y}`;
  route.setAttribute('d', path);
  dot.style.offsetPath = `path('${path}')`; dot.style.margin = '0';
  anim = dot.animate([{ offsetDistance: '0%', opacity: 1 }, { offsetDistance: '100%', opacity: 1 }], { duration: 750, delay: 350, easing: 'cubic-bezier(.22,.8,.24,1)' });
  anim.onfinish = () => {
    el.classList.add('hit'); tiles[r.cell].classList.add(step % 3 === 0 ? 'win' : 'lit');
    res.textContent = r.out; res.classList.add('on');
    res.style.left = Math.max(4, x - res.offsetWidth / 2) + 'px'; res.style.top = el.offsetTop - (small ? 8 : 40) + 'px';
  };
  loop = setTimeout(() => {
    el.classList.remove('hit'); say.classList.remove('on'); res.classList.remove('on'); pl.classList.remove('say');
    if (step % 3 === 0) tiles.forEach(t => t.classList.remove('lit', 'win'));
    loop = setTimeout(round, 500);
  }, 2600);
}
function arena(on) {
  clearTimeout(loop); loop = 0; anim?.cancel();
  [say, res].forEach(e => e.classList.remove('on')); $$('.ea-card.hit').forEach(e => e.classList.remove('hit'));
  if (on && !document.hidden && !still.matches) loop = setTimeout(round, 900);
  else if (on && still.matches) { tiles[9].classList.add('lit'); tiles[6].classList.add('lit'); }
}
document.addEventListener('visibilitychange', () => {
  document.body.classList.toggle('ea-paused', document.hidden);
  arena(!document.hidden && auth.classList.contains('active') && tab === 'login');
});

/* ---------- ملاءمة المشاهد ---------- */
function fit() {
  $$('.page.active .ea-scene').forEach(s => {
    const W = s.clientWidth, H = s.clientHeight, small = H < 380 || W < 420;
    s.classList.toggle('compact', small);
    const box = s.firstElementChild;
    box.style.setProperty('--k', Math.min(W / box.offsetWidth, H / box.offsetHeight, 1.6) * (small ? 1 : .96));
  });
  const t = $('.compact .trace path') , p = $('.trace path');
  const c = !!t; const w = c ? 340 : 320, h = c ? 176 : 460, n = c ? 24 : 40;
  p.ownerSVGElement.setAttribute('viewBox', `0 0 ${w} ${h}`);
  p.setAttribute('d', `M${n} 0H${w}V${h - n}L${w - n} ${h}H0V${n}Z`);
}
let raf; addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); });


/* تنشيط/إيقاف الساحة مع ظهور الصفحة (لا حركة في الخلفية) */
function onPage() { if (auth.classList.contains('active') || cu.classList.contains('active')) { loadArt(); wrapAuthFns(); fit(); arena(auth.classList.contains('active') && tab === 'login'); if (cu.classList.contains('active')) onUser(); } else arena(false); }
[auth, cu].forEach(p => new MutationObserver(onPage).observe(p, { attributes: true, attributeFilter: ['class'] }));
window.addEventListener('load', () => { wrapAuthFns(); onPage(); });
})();
