
/* القائمة الجانبية وصفحاتها ونوافذها (التصميم الجديد) مربوطة بدوال الموقع الحقيقية: scoreBuildRanking / levelsRows / frames* / feedback* / scode* */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
/* ---------- الأيقونات ---------- */
const I = {
  cup: '<g class="mv"><path d="M7 3.5h10v6L14 14h-4L7 9.500Z"/><path d="M7 5.500H3.500v2.500L7 11.500M17 5.500h3.500V8L17 11.500"/><path d="M12 14v3.500"/></g><path d="M7.500 21h9L15 17.500H9Z"/>',
  frame: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8Z"/><rect class="mv" x="8" y="8" width="8" height="8" rx="1"/>',
  level: '<path d="m12 2.500 8.500 4.800v9.400L12 21.500l-8.500-4.800V7.300Z"/><path class="mv" pathLength="1" d="m8.500 15.500 3.500-3 3.500 3M8.500 11l3.500-3 3.500 3"/>',
  feedback: '<path d="M6 3h9l4 4v14H6Z"/><path class="mv" pathLength="1" d="M9 9h5M9 13h7M9 17h5"/>',
  guide: '<path d="M12 6.500 4 4v14l8 2.500 8-2.500V4Z"/><path d="M12 6.500v14"/><path class="mv" d="M15 9l2.500-.800M15 12.500l2.500-.800"/>',
  key: '<path d="M8 8.500 11.500 12v4L8 19.500H5L2 16v-4l3-3.500Z"/><path d="M10.500 10.500 19 2m-3 3 3.500 3.500M13.500 7.500 16 10"/>',
  chart: '<path d="M4 20V10m6 10V4m6 16v-7M2.500 20.500h19"/>',
  back: '<path d="M4 12h16m-6-6 6 6-6 6"/>', chev: '<path d="m15 5-7 7 7 7"/>', x: '<path d="M5 5l14 14M19 5 5 19"/>',
  check: '<path d="m4 12.500 5 5L20 6.500"/>', warn: '<path d="M9.500 3h5L22 18l-2 3H4l-2-3ZM12 9v5m0 3.200v.100"/>',
  lock: '<path d="M5 11h14v8l-2 2H7l-2-2ZM8 11V7l2.500-3h3L16 7v4M12 15v2"/>', unlock: '<path d="M5 11h14v8l-2 2H7l-2-2ZM8 11V6.500l2.500-3h3L16 6M12 15v2"/>',
  link: '<path d="M10 14 14 10M8.500 11 5 14.500a3.200 3.200 0 0 0 4.500 4.500L13 15.500M11 8.500 14.500 5A3.200 3.200 0 0 1 19 9.500L15.500 13"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', eye: '<path d="M2 12 7 6.500h10L22 12l-5 5.500H7Z"/><circle cx="12" cy="12" r="2.500"/>',
  user: '<circle cx="12" cy="7.500" r="4"/><path d="M4 21v-2l4-4h8l4 4v2"/>', grid: '<path d="M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  live: '<circle cx="12" cy="12" r="2.500"/><path d="M7.500 7.500a6.400 6.400 0 0 0 0 9m9 0a6.400 6.400 0 0 0 0-9M4.500 4.500a10.600 10.600 0 0 0 0 15m15 0a10.600 10.600 0 0 0 0-15"/>',
  merge: '<path d="M5 3v4l7 6 7-6V3M12 13v8"/>', dedupe: '<path d="M8 8h12v12H8Z"/><path d="M16 4H4v12"/><path d="m11 14 2 2 4-4"/>',
  logout: '<path d="M13 4H5v16h8M10 12h11m-4-4 4 4-4 4"/>', send: '<path d="M21 3 3 10.500l7 3.500 3.500 7ZM10 14l5-5"/>',
  talk: '<path d="M3 4h13v10H9l-4 3.500V14H3ZM19 9h2v9h-2v3l-3.500-3H11v-1"/>', spark: '<path d="M12 3v18M3 12h18M7 7l10 10M17 7 7 17" opacity=".35"/><path d="m12 5 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>',
  share: '', zoom: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500M8.500 11h5M11 8.500v5"/>'
};
const ic = n => `<svg class="ic ic-${n}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

/* نجمة المستوى: طبقات مثمنة، وتزيد طبقة معدنية مع اللفل (شكل فقط) */
function star(level, off) {
  const tier = off ? 0 : level >= 10 ? 2 : level >= 5 ? 1 : 0;
  const edge = off ? '#4a3a82' : ['#A78BFF', '#cdd5ea', '#FFC53D'][tier];
  return `<svg class="star" viewBox="0 0 100 100" role="img" aria-label="${off ? 'لا يوجد لفل بعد' : 'لفل ' + level}">
    <g fill="${off ? 'none' : '#2a1c4c'}" stroke="${edge}" stroke-width="2.500"${off ? ' stroke-dasharray="5 5"' : ''}><rect x="17" y="17" width="66" height="66" rx="5"/><rect x="17" y="17" width="66" height="66" rx="5" transform="rotate(45 50 50)"/></g>
    <path d="M36 21h28l15 15v28L64 79H36L21 64V36Z" fill="${off ? '#160d2c' : '#5b27bd'}"/>
    <path d="M36 21h28l15 15L21 64V36Z" fill="#fff" opacity="${off ? 0 : .13}"/>
    ${off ? '' : `<text x="50" y="52" font-size="${level > 99 ? 24 : 30}">${level}</text>`}</svg>`;
}

const ART = {
  check: `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="ck" pathLength="1" d="M50 6 81 19l13 31-13 31-31 13-31-13L6 50l13-31Z"/><path class="ck ck2" pathLength="1" d="m31 52 13 13 27-29"/></svg>`
};
ART.vault = (() => {
  const O = 'M109 51h82l58 58v82l-58 58h-82l-58-58v-82Z';
  const pins = Array.from({ length: 12 }, (_, i) => `<rect class="pin" x="146" y="8" width="8" height="16" rx="3" transform="rotate(${i * 30} 150 150)"/>`).join('');
  const petal = (n, x, y) => `<g class="petal p${n}"><g clip-path="url(#q${n})"><path d="${O}" fill="url(#vm)" stroke="#A78BFF" stroke-width="2"/><path d="${O}" fill="none" stroke="#120a24" stroke-width="3" transform="translate(150 150) scale(.82) translate(-150 -150)"/></g><clipPath id="q${n}"><rect x="${x}" y="${y}" width="120" height="120"/></clipPath></g>`;
  return `<svg viewBox="0 0 300 300"><defs><linearGradient id="vm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b3685"/><stop offset=".5" stop-color="#2a1c4c"/><stop offset="1" stop-color="#160d2c"/></linearGradient>
    <radialGradient id="vg"><stop offset="0" stop-color="#C4B0FF" stop-opacity=".9"/><stop offset=".55" stop-color="#7C3AED" stop-opacity=".35"/><stop offset="1" stop-color="#7C3AED" stop-opacity="0"/></radialGradient></defs>
    <circle class="core" cx="150" cy="150" r="140" fill="url(#vg)"/>
    ${pins}
    <path d="M100 30h100l70 70v100l-70 70H100l-70-70V100Z" fill="none" stroke="#5b47a0" stroke-width="7"/>
    ${petal(1, 30, 30)}${petal(2, 150, 30)}${petal(3, 150, 150)}${petal(4, 30, 150)}
    <g class="hub"><g class="ring2"><circle cx="150" cy="150" r="66" fill="none" stroke="#A78BFF" stroke-width="2" stroke-dasharray="3 9"/></g>
      <g class="dial"><circle cx="150" cy="150" r="55" fill="#120a24" stroke="#7C3AED" stroke-width="5"/><path d="M150 99v13M150 188v13M99 150h13M188 150h13" stroke="#C4B0FF" stroke-width="4" stroke-linecap="round"/></g>
      <path class="shackle" d="M136 148v-13l7-8h14l7 8v13" fill="none" stroke="#ffd97a" stroke-width="6"/><path d="M127 146h46v27l-7 7h-32l-7-7Z" fill="#ffc53d"/><circle cx="150" cy="159" r="5" fill="#2a1800"/><path d="M148 161h4v10h-4Z" fill="#2a1800"/></g></svg>`;
})();


function segMove(seg) {
  const on = seg.querySelector('button.active'), ink = seg.querySelector(':scope>i');
  if (!on || !on.offsetWidth) return;
  ink.style.width = on.offsetWidth + 'px'; ink.style.translate = on.offsetLeft + 'px 0';
}
addEventListener('resize', () => $$('.eh-seg').forEach(segMove));
function countUp(el, to, delay = 0, dur = 500) {
  const from = +el.textContent || 0;
  if (calm.matches || from === to) { el.textContent = to; return; }
  const t0 = performance.now() + delay;
  (function step(now) { const k = Math.min(1, Math.max(0, (now - t0) / dur)); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1 && el.isConnected) requestAnimationFrame(step); })(performance.now());
}


function stateBox(el, kind, title, text) {
  el.hidden = false;
  el.innerHTML = kind === 'loading' ? '<span class="eh-spin"></span><p>' + title + '</p>'
    : `${kind === 'error' ? '<span data-ic="warn" style="font-size:44px;color:var(--bad)">' + ic('warn') + '</span>' : star(0, true).replace('class="star"', 'class="art"')}<b>${title}</b>${text ? '<p>' + text + '</p>' : ''}${kind === 'error' ? '<button type="button" class="eh-btn eh-btn-line" data-retry>إعادة المحاولة</button>' : ''}`;
}


/* ===== ربط التصميم الجديد بدوال الموقع الحقيقية =====
   لا بيانات تجريبية هنا: كل ما يُعرض يأتي من دوال الموقع الأصلية (scoreBuildRanking / levelsRows / framesSelf* ...).
   دوال الموقع تبقى كما هي ونغلّفها فقط بالتركيز والحركة. */
const warn = n => console.warn('[nav] دالة الموقع غير موجودة:', n);
/* دوال الموقع الأصلية قد تُعرَّف في سكربتات لاحقة؛ لذلك يُؤجَّل التغليف إلى load (بعد تعريف كل الدوال) */
const wraps = [];
function before(name, fn) { wraps.push(() => { const o = window[name]; if (typeof o !== 'function') return warn(name); window[name] = function () { try { fn.apply(this, arguments); } catch (e) { console.error(e); } return o.apply(this, arguments); }; }); }
function after(name, fn) { wraps.push(() => { const o = window[name]; if (typeof o !== 'function') return warn(name); window[name] = function () { const r = o.apply(this, arguments); try { fn.apply(this, arguments); } catch (e) { console.error(e); } return r; }; }); }
function wireAll() { wraps.splice(0).forEach(f => f()); }
if (document.readyState === 'complete') setTimeout(wireAll, 0); else window.addEventListener('load', wireAll);

/* ---------- تهيئة العناصر الثابتة ---------- */
$$('[data-ic]').forEach(el => el.insertAdjacentHTML('afterbegin', ic(el.dataset.ic)));
$$('[data-art]').forEach(el => { if (ART[el.dataset.art]) el.innerHTML = ART[el.dataset.art]; });
$$('[data-logo]').forEach(i => { i.src = '/assets/branding/icon-96.png'; });
const setSeg = () => $$('.eh-seg').forEach(segMove);

/* ---------- حصر التركيز (القائمة والنوافذ) ---------- */
let trap = null, opener = null;
const setInert = on => $$('.page,#top-right-cluster').forEach(e => { e.inert = on; });
function trapOn(el) { if (!trap) opener = document.activeElement; trap = el; document.body.classList.add('dialog-open'); setInert(true); setTimeout(() => { try { el.focus({ preventScroll: true }); } catch (e) {} }, 60); }
function trapOff(el) { if (trap !== el) return; trap = null; document.body.classList.remove('dialog-open'); setInert(false); if (opener && opener.focus && opener.isConnected && opener.offsetParent !== null) { try { opener.focus({ preventScroll: true, focusVisible: false }); } catch (e) {} } }
document.addEventListener('keydown', e => {
  if (!trap) return;
  if (e.key === 'Escape') {
    if (trap.id === 'side-drawer') window.sideDrawerClose();
    else { const m = trap.closest('.eh-modal'); if (m && m.id === 'feedback-modal-overlay') window.feedbackClose(); else if (m && m.id === 'help-modal-overlay') window.helpClose(); else if (m && m.id === 'scode-modal-overlay') window.scodeClosePanel(); else if (m && m.id === 'lb-tool-ov') window.lbToolClose(); }
    return;
  }
  if (e.key !== 'Tab') return;
  const f = $$('button:not(:disabled),a[href],input,textarea,[tabindex="0"]', trap).filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
});
const dlg = id => { const m = $(id); return m && m.querySelector('.eh-dialog'); };

/* ---------- القائمة الجانبية ---------- */
after('sideDrawerOpen', () => { const ov = $('side-drawer-overlay'); if (ov && ov.classList.contains('open')) { $('side-drawer').scrollTop = 0; trapOn($('side-drawer')); } });
after('sideDrawerClose', () => trapOff($('side-drawer')));
after('sideDrawerSyncUser', () => { /* الأفاتار والاسم يعبّئهما الموقع نفسه في drawer-avatar و drawer-username */ });
/* تمييز الصفحة الحالية في القائمة */
after('show', page => { $$('#side-drawer [data-page]').forEach(b => { if (b.dataset.page === page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); requestAnimationFrame(setSeg); });

/* ---------- لوحة الفائزين: نفس بيانات scoreBuildRanking، رسم جديد فقط ---------- */
let lbCeremony = false;
const AR = n => ['', 'الأول', 'الثاني', 'الثالث'][n] || String(n);
/* التصميم المعتمد (leaderboard.html): مخرجات العرض فقط — الحساب والترتيب من scoreBuildRanking/مركز التصنيفات.
   sorted = [[key, {nickname, wins, rank, val?, suffix?, sub?}]]. القيمة الافتراضية = نقاط (wins) بوحدة «نقطة»؛ نسبة الفوز تمرّر val/suffix/sub. */
const LB_DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="mg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#ffc53d"/><stop offset="1" stop-color="#b8790a"/></linearGradient><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#ffc53d"/></linearGradient></defs></svg>';
const lbAr = n => Number(n).toLocaleString('ar-EG');
const lbHue = nm => { let h = 0; for (let i = 0; i < nm.length; i++) h = (h * 31 + nm.charCodeAt(i)) % 360; return 255 + (h % 70) - 20; };
const lbAv = nm => `<span class="av" style="--ah:${lbHue(nm)}"><b>${esc(nm.trim().charAt(0).toUpperCase() || '؟')}</b></span>`;
const lbVal = v => v.val != null ? Number(v.val) || 0 : Number(v.wins) || 0;
const lbSelf = () => { try { const f = typeof framesSelfKeys === 'function' ? framesSelfKeys() : []; return new Set((f || []).map(x => String(x).replace(/^@/, '').toLowerCase())); } catch (e) { return new Set(); } };
const lbGate = (n, e) => {
  const v = e && e[1], nm = v ? String(v.nickname || '') : '';
  const crown = n === 1 ? '<svg class="crown" viewBox="0 0 60 40" aria-hidden="true"><path d="M4 32 8 8l13 12L30 4l9 16L52 8l4 24z"/><rect x="4" y="33" width="52" height="5" rx="2" fill="#ffc53d"/></svg>' : '';
  return `<article class="gate g${n}${v ? '' : ' vacant'}${n === 1 ? ' shine' : ''}" data-n="${n}"${v ? ` data-key="${esc(e[0])}"` : ''} aria-label="المركز ${lbAr(n)}">${crown}<div class="gav"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="tk" cx="50" cy="50" r="49"/><circle class="rg" cx="50" cy="50" r="46"/></svg>${v ? lbAv(nm) : '<span class="av"><b>؟</b></span>'}</div>` +
    `<div class="body"><i class="sheen"></i><h3 class="gn">${v ? esc(nm) : 'شاغر'}</h3><div class="gv tn">${v ? lbAr(lbVal(v)) + (v.suffix || '') : '—'}</div><div class="gu">${v ? (v.sub ? '<small>' + esc(v.sub) + '</small>' : 'نقطة') : ''}</div><div class="gk" aria-hidden="true">${lbAr(n)}</div></div></article>`;
};
const lbRow = (key, v, i, mine) => { const nm = String(v.nickname || ''); return `<article class="row${mine ? ' mine' : ''}" data-key="${esc(key)}" style="--i:${Math.min(i, 14)}"><span class="rk" aria-label="المركز ${lbAr(v.rank || i + 1)}">${lbAr(v.rank || i + 1)}</span><span class="rav">${lbAv(nm)}<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="rgba(196,176,255,.22)" stroke-width="1.5"/></svg></span><div class="rn"><b>${esc(nm)}${mine ? '<span class="you">أنت</span>' : ''}</b></div><div class="rv"><b class="tn">${lbAr(lbVal(v))}${v.suffix || ''}</b><span>${esc(v.sub || 'نقطة')}</span></div></article>`; };
/* عدّاد رقمي لقيمة المنصة (rAF، يُلغى عند إعادة الاستدعاء ويتوقف إذا فُصل العنصر) */
function lbCount(el, to, sfx, dur) {
  cancelAnimationFrame(el._cr); const from = el._cv != null ? el._cv : 0, fmt = v => lbAr(Math.round(v)) + sfx;
  if (!dur || from === to) { el._cv = to; el.textContent = fmt(to); return; }
  const t0 = performance.now();
  (function tick(now) { const p = Math.min(1, (now - t0) / dur), v = from + (to - from) * (1 - Math.pow(1 - p, 4)); el._cv = v; el.textContent = fmt(v); if (p < 1 && el.isConnected) el._cr = requestAnimationFrame(tick); else { el._cv = to; el.textContent = fmt(to); } })(t0);
}
window.lbRenderRanking = function (sorted) {
  const stage = $('lb-podium'), list = $('lb-list');
  if (!stage || !list) return;
  const ceremony = lbCeremony && !calm.matches; lbCeremony = false;
  if (!sorted || !sorted.length) {
    if (window.EhsRank && window.EhsRank.state.view === 'rate') { stage.innerHTML = ''; list.innerHTML = ''; return; }   // نسبة الفوز: رسالتها في #rk-rate
    stage.innerHTML = ''; stage.classList.toggle('intro', false);
    list.innerHTML = '<div class="empty"><b>ما فيه فائزين للحين</b><span>أول ما تنلعب جولة وينحسب فوز، يطلع صاحبه هنا.</span></div>';
    return;
  }
  const entry = n => sorted[n - 1], gates = $$('.gate', stage);
  if (gates.length === 3 && !ceremony) {
    /* تحديث في المكان: بدّل الأسماء وعُدّ القيم بدل إعادة تشغيل العرض السينمائي */
    gates.forEach(g => {
      const n = +g.dataset.n, e = entry(n), v = e && e[1], tmp = document.createElement('div'); tmp.innerHTML = lbGate(n, e); const ng = tmp.firstChild;
      const gv = g.querySelector('.gv'), old = gv._cv != null ? gv._cv : 0;
      g.className = ng.className + ' swapin';
      if (e) g.dataset.key = e[0]; else delete g.dataset.key;
      g.querySelector('.gav .av').outerHTML = ng.querySelector('.gav .av').outerHTML; g.querySelector('.gn').textContent = ng.querySelector('.gn').textContent; g.querySelector('.gu').innerHTML = ng.querySelector('.gu').innerHTML;
      if (v) { gv._cv = old; lbCount(gv, lbVal(v), v.suffix || '', calm.matches ? 0 : 700); } else { gv.textContent = '—'; gv._cv = 0; }
      setTimeout(() => g.classList.toggle('swapin', false), 600);
    });
  } else {
    stage.innerHTML = LB_DEFS + '<i class="floor"></i>' + lbGate(2, entry(2)) + lbGate(1, entry(1)) + lbGate(3, entry(3));
    stage.classList.toggle('intro', ceremony);
    $$('.gate', stage).forEach(g => {
      const n = +g.dataset.n, e = entry(n); if (!e) return; const gv = g.querySelector('.gv'), to = lbVal(e[1]), sfx = e[1].suffix || '';
      if (!ceremony) { gv._cv = to; return; }
      gv._cv = 0; gv.textContent = '٠' + sfx; setTimeout(() => lbCount(gv, to, sfx, n === 1 ? 1300 : 1000), n === 3 ? 900 : n === 2 ? 1150 : 1700);
    });
  }
  const me = lbSelf(), rows = new Map($$('.row', list).map(r => [r.dataset.key, r]));
  const top = new Map([...rows].map(([k, r]) => [k, r.getBoundingClientRect().top]));
  const frag = document.createDocumentFragment();
  sorted.slice(3).forEach(([key, v], i) => {
    const t = document.createElement('div'); t.innerHTML = lbRow(key, v, i + 4, me.has(String(key).replace(/^@/, '').toLowerCase())); frag.append(t.firstChild);   // الرتبة المشتركة للمتعادلين من مركز التصنيفات إن وُجدت
  });
  list.classList.toggle('noenter', !ceremony && rows.size > 0);
  list.replaceChildren(frag);
  try { window.EhsRankAfter && window.EhsRankAfter(); } catch (e) {}
  if (!calm.matches) $$('.row', list).forEach(r => { const a = top.get(r.dataset.key); if (a != null) { const d = a - r.getBoundingClientRect().top; if (d) r.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,.8,.24,1)' }); } });
};
window.lbSyncMergeBtn = function () {
  const owner = typeof window.isOwnerAccount === 'function' && !!window.isOwnerAccount(); // أدوات الدمج للمالك فقط (التحقق الفعلي داخل lbMergeOpen/lbDedupeOpen أيضاً)
  $$('#pg-leaderboard [data-owner]').forEach(x => { x.hidden = !owner; });
};
before('leaderboardOpen', () => { lbCeremony = true; });
before('showAllScores', () => { lbCeremony = true; });
before('filterScoreByCurrentStreamer', () => { lbCeremony = true; });
after('renderScorePanel', () => requestAnimationFrame(setSeg));
function lbToolClose() { const m = $('lb-tool-ov'); if (!m.classList.contains('visible')) return; m.classList.remove('visible'); trapOff(m.querySelector('.eh-dialog')); }
function lbToolOpenHtml(html, cls) { $('lbt-body').innerHTML = html; const m = $('lb-tool-ov'); m.className = 'eh-modal ' + (cls || 'eh-champions') + ' visible'; trapOn(m.querySelector('.eh-dialog')); }
window.lbToolClose = lbToolClose;

/* ---------- المستوى: نفس levelsRows والتقدم الحقيقي ---------- */
const ROLES = { streamers: ['ستريمر', 'live'], players: ['لاعب', 'user'], viewers: ['متابع', 'eye'] };
const tint = s => ['#7C3AED', '#0f766e', '#b45309', '#be185d', '#1d4ed8'][([...String(s)].reduce((h, c) => h * 31 + c.charCodeAt(0) | 0, 0) >>> 0) % 5];
const lvBar = p => `<span class="lv-bar"><i style="--p:${Math.max(0, Math.min(1, (Number(p.percent) || 0) / 100)).toFixed(3)}"></i></span>`;
const lvRemain = p => p.isMax ? 'أعلى لفل' : `باقي <b>${p.xpForNextLevel - p.xpIntoLevel}</b> XP للفل ${p.level + 1}`;
const seenLevels = new Map();
window.levelsRender = function (enter) {
  const list = $('lvl-list'), empty = $('lvl-empty'), me = $('lv-me');
  if (!list || !empty) return;
  ['all', 'players', 'streamers', 'viewers'].forEach(f => { const b = $('lvl-filter-' + f); if (b) b.classList.toggle('active', levelsFilter === f); });
  segMove($('lvl-filter-all').parentNode);
  empty.hidden = true; list.classList.toggle('in', !!enter);
  const all = [...levelsRows.values()].filter(r => (r.roundsPlayed || 0) >= 1).sort((a, b) => (b.xp || 0) - (a.xp || 0) || (b.roundsPlayed || 0) - (a.roundsPlayed || 0));
  const rows = all.filter(r => levelsFilter === 'all' || levelsRowRole(r) === levelsFilter);
  // بطاقة «مستواك» من بياناتك الحقيقية فقط؛ لا تُصفَّر ولا تُختلق عند غياب البيانات
  let mine = null; try { const keys = (typeof framesSelfKeys === 'function') ? framesSelfKeys() : []; mine = keys.map(k => levelsRows.get(k)).find(Boolean) || null; } catch (e) {}
  if (mine && (mine.roundsPlayed || 0) >= 1) { const p = levelsProgressFromXp(mine.xp); me.innerHTML = `${star(p.level)}<div><b>${esc(mine.username || mine.key)}</b><small>مستواك الحالي، لعبت ${mine.roundsPlayed || 0} راوند</small></div>${lvBar(p)}<div class="lv-meta"><span><bdi dir="ltr"><b>${p.xpIntoLevel}</b> / ${p.xpForNextLevel} XP</bdi></span><span>${lvRemain(p)}</span></div>`; } else me.innerHTML = '';
  if (!rows.length) {
    list.innerHTML = '';
    if (levelsPageLoading && !levelsRows.size) return stateBox(empty, 'loading', 'جاري تحميل المستويات');
    return stateBox(empty, 'empty', levelsRows.size ? 'ما فيه أحد بهذي الفئة بعد' : 'ما فيه بيانات مستوى بعد', levelsRows.size ? 'جرّب فلتر ثاني.' : 'أول ما أي أحد يلعب راوند، ببث أو لعبة فردية أو جمعات، تنحفظ بطاقته هنا مع لفله وشريط تقدمه.');
  }
  list.innerHTML = rows.map((r, i) => {
    const p = levelsProgressFromXp(r.xp), [role, icon] = ROLES[levelsRowRole(r)] || ROLES.viewers, name = String(r.username || r.key || '');
    const up = seenLevels.has(r.key) && p.level > seenLevels.get(r.key), isMe = mine && mine.key === r.key;
    return `<div class="lvl-row${isMe ? ' me' : ''}${up ? ' up' : ''}" style="--i:${Math.min(i, 8)}">${star(p.level)}<div class="lvl-main">
      <div class="lvl-top"><span class="lvl-av" style="background:${tint(r.key)}">${esc(name.charAt(0).toUpperCase() || '؟')}</span><span class="lvl-name" title="${esc(name)}">${esc(name)}</span><span class="lvl-role">${ic(icon)}${role}</span></div>
      ${lvBar(p)}<div class="lv-meta"><span><bdi dir="ltr"><b>${p.xpIntoLevel}</b> / ${p.xpForNextLevel} XP</bdi> <i class="lv-rounds">${r.roundsPlayed || 0} راوند</i></span><span>${lvRemain(p)}</span></div></div></div>`;
  }).join('');
  all.forEach(r => seenLevels.set(r.key, levelsProgressFromXp(r.xp).level));
};
before('levelsOpen', () => { setTimeout(() => window.levelsRender(true), 30); });

/* ---------- الإطارات: نفس الكتالوج والملكية والاختيار الحقيقيين ---------- */
let frFilter = 'all';
const frById = id => { try { return framesEffectiveCatalog().concat([...framesPrivateResolved.values()]).find(f => f && f.id === id) || FRAMES_CATALOG.find(f => f.id === id) || null; } catch (e) { return null; } };
const frImg = f => f.gallery || f.imageUrl || '';
const isExclusive = f => !!(f.ownerOnly || f.private);
function frWear(f, label) {
  const h = Array.isArray(f.hole) ? f.hole : [4, 18, 24, 79], [l, t, w, hh] = h, anime = l === 4 && t === 18, k = anime ? .64 : .9;
  const z = anime ? [40, 38, 50, 44] : l === 12.8 ? [46, 45, 46, 26] : [l + w + 6, 30, 90 - l - w, 40];
  return `<div class="fr-wear" style="--r:${Number(f.ratio) || 3.6}"><img src="${escAttr(frImg(f))}" alt="إطار ${esc(f.name || '')}"><span class="wa" style="left:${l + w / 2}%;top:${t + hh / 2}%;height:${hh * k}%">${esc((window.currentUsername || 'ح').trim().charAt(0).toUpperCase() || 'ح')}</span><span class="wn" style="left:${z[0]}%;top:${z[1]}%;width:${z[2]}%;height:${z[3]}%">${esc(label)}</span></div>`;
}
function frState(f) {
  const owned = framesSelfOwned.includes(f.id);
  if (framesSelfActive === f.id) return ['active', 'مستخدم الآن', 'check'];
  if (isExclusive(f) && !owned) return ['excl', f.ownerOnly ? 'إطار المالك' : 'حصري', 'spark'];
  if (owned) return ['owned', 'مملوك', 'check'];
  if (framesRemainingPicks() > 0) return ['pick', 'متاح للاختيار', 'unlock'];
  return ['locked', 'مقفل', 'lock'];
}
function frCond(f, s) {
  if (s === 'active') return 'هذا إطارك الحالي في بطاقات البث.';
  if (framesSelfOwned.includes(f.id)) return 'من إطاراتك، فعّله متى ما تبي.';
  if (f.ownerOnly) return 'خاص بحساب المالك.';
  if (s === 'pick') return `لفلك ${framesSelfLevel} يسمح لك تختار هذا الإطار.`;
  return `يفتح لك اختيار جديد عند لفل ${framesNextUnlockLevel(framesSelfLevel)}، ولفلك الحالي ${framesSelfLevel}.`;
}
const q1 = id => String(id).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
function frMainBtn(f) {
  if (framesSelfActive === f.id) return `<button type="button" class="eh-btn eh-on" onclick="framesSetActive('')" title="اضغط لإلغاء التفعيل">${ic('check')}مستخدم</button>`;
  if (framesSelfOwned.includes(f.id)) return `<button type="button" class="eh-btn eh-btn-v" onclick="framesSetActive('${q1(f.id)}')">استعمال</button>`;
  if (f.ownerOnly) return `<button type="button" class="eh-btn eh-lockbtn" disabled>${ic('lock')}إطار المالك</button>`;
  if (framesRemainingPicks() > 0) return `<button type="button" class="eh-btn eh-pick" onclick="framesPick('${q1(f.id)}')">اختيار</button>`;
  return `<button type="button" class="eh-btn eh-lockbtn" disabled>${ic('lock')}لفل ${framesNextUnlockLevel(framesSelfLevel)}</button>`;
}
window.framesCardHtml = function (f) {
  const [s, label, icon] = frState(f);
  return `<article class="frm-card${s === 'active' ? ' frm-card-active' : ''}${s === 'locked' ? ' frm-card-locked' : ''}" data-frame-id="${escAttr(f.id)}" style="--c:${escAttr(f.color || '#7C3AED')}">
    <button type="button" class="frm-thumb" onclick="framesPreview('${q1(f.id)}')" aria-label="معاينة إطار ${escAttr(f.name || '')}"><img src="${escAttr(frImg(f))}" alt="" loading="lazy"></button>
    <div class="frm-body"><div class="frm-row"><h3 class="frm-name">${esc(f.name || '')}</h3><span class="frm-state s-${s}">${ic(icon)}${label}</span></div>
    <p class="frm-cond">${frCond(f, s)}</p>
    <div class="frm-acts">${frMainBtn(f)}<button type="button" class="eh-btn eh-btn-line" onclick="framesPreview('${q1(f.id)}')">معاينة</button><button type="button" class="eh-btn eh-btn-line frm-share" onclick="framesShareLink('${q1(f.id)}')" aria-label="نسخ رابط إطار ${escAttr(f.name || '')}" title="نسخ رابط هذا الإطار">${ic('link')}</button></div></div></article>`;
};
window.framesOwnedCardHtml = window.framesCardHtml; // نفس البطاقة؛ حالتها تُحسب من الملكية الفعلية
window.framesPreview = function (id) {
  const f = frById(id); if (!f) return;
  lbToolOpenHtml(`<div class="fr-preview"><h2 id="lbt-title">${esc(f.name || '')}</h2><div class="fr-preview-stage" style="--c:${escAttr(f.color || '#7C3AED')}">${frWear(f, 'اسمك هنا')}</div><p>${frCond(f, frState(f)[0])}</p><div class="frm-acts" style="grid-template-columns:1fr">${frMainBtn(f)}</div></div>`, 'eh-cosmetic-gallery');
};
$('lb-tool-ov').addEventListener('click', e => { if (e.target.closest('#lbt-body .frm-acts button')) lbToolClose(); });
function frGridRender(list, owned) {
  const grid = $('frm-grid'), empty = $('frm-owned-empty');
  const chips = owned ? [] : [['all', 'الكل', () => true], ['mine', 'المملوكة', f => framesSelfOwned.includes(f.id)], ['locked', 'المقفلة', f => !framesSelfOwned.includes(f.id) && !framesRemainingPicks()]];
  if (chips.length && !list.some(chips[2][2])) chips.pop();
  if (!owned && list.some(isExclusive)) chips.push(['excl', 'حصرية', isExclusive]);
  if (!chips.some(c => c[0] === frFilter)) frFilter = 'all';
  $('fr-chips').innerHTML = chips.map(([k, t, fn]) => `<button type="button" aria-pressed="${k === frFilter}" data-chip="${k}">${t}<span>${list.filter(fn).length}</span></button>`).join('');
  const cur = chips.find(c => c[0] === frFilter), q = $('fr-q').value.trim();
  const shown = list.filter(f => (!cur || cur[2](f)) && (!q || String(f.name || '').includes(q)));
  grid.innerHTML = shown.map(window.framesCardHtml).join('');
  if (!shown.length) {
    stateBox(empty, 'empty', q ? 'ما فيه إطار بهذا الاسم' : (owned ? 'ما عندك إطارات للحين' : 'ما فيه إطارات'), q ? 'جرّب اسم ثاني.' : 'أول إطار تختاره لما توصل لفل 5.');
    if (owned && !q) empty.insertAdjacentHTML('beforeend', '<button type="button" class="eh-btn eh-btn-v" onclick="framesOpen(\'catalog\')">شوف كل الإطارات</button>');
  } else empty.hidden = true;
}
function frHero() {
  const hero = frById(framesSelfActive) || framesEffectiveCatalog()[0], el = $('fr-show');
  if (!hero) { el.innerHTML = ''; return; }
  const sig = hero.id + '|' + framesSelfActive;
  if (el.dataset.id === sig) return;
  el.dataset.id = sig; el.style.setProperty('--c', hero.color || '#7C3AED');
  el.innerHTML = frWear(hero, 'اسمك هنا') + `<figcaption>${framesSelfActive ? 'إطارك الحالي' : 'مثال'}: ${esc(hero.name || '')}</figcaption>`;
}
window.framesRenderCatalogMode = async function () {
  const grid = $('frm-grid'); if (!grid) return;
  const seq = ++framesRenderSeq;
  const effective = framesEffectiveCatalog();
  const ownedPrivateOnly = framesSelfOwned.filter(id => !effective.some(f => f.id === id));
  let extraOwned = [];
  if (ownedPrivateOnly.length) { const resolved = await Promise.all(ownedPrivateOnly.map(id => framesResolveFrame(id))); if (seq !== framesRenderSeq) return; extraOwned = resolved.filter(Boolean); }
  frGridRender(framesVisibleList(effective.concat(extraOwned)), false);
  frHero(); window.framesRenderPicksBar();
};
window.framesRenderOwnedMode = async function () {
  const grid = $('frm-grid'); if (!grid) return;
  const seq = ++framesRenderSeq;
  if (!framesSelfOwned.length) { grid.innerHTML = ''; frGridRender([], true); frHero(); window.framesRenderPicksBar(); return; }
  const resolved = await Promise.all(framesSelfOwned.map(id => framesResolveFrame(id)));
  if (seq !== framesRenderSeq) return;
  frGridRender(framesVisibleList(resolved.filter(Boolean)), true);
  frHero(); window.framesRenderPicksBar();
};
window.framesRenderPicksBar = function () {
  const bar = $('frm-picks'); if (!bar) return;
  const owned = framesViewMode === 'owned'; bar.hidden = owned; if (owned) return;
  const rem = framesRemainingPicks(), next = framesNextUnlockLevel(framesSelfLevel), prev = framesSelfLevel < 5 ? 1 : next - 3, steps = Math.max(1, next - prev);
  bar.classList.toggle('open', rem > 0);
  bar.innerHTML = `${star(framesSelfLevel)}<div><b>${rem > 0 ? 'تقدر تختار ' + (rem === 1 ? 'إطار واحد' : rem === 2 ? 'إطارين' : rem + ' إطارات') + ' الآن' : (framesAllowanceForLevel(framesSelfLevel) ? 'إطارك القادم عند لفل ' : 'أول إطار لك عند لفل ') + next}</b><p>${rem > 0 ? 'اضغط «اختيار» على الإطار اللي يعجبك.' : `لفلك ${framesSelfLevel}، باقي ${next - framesSelfLevel === 1 ? 'لفل واحد' : next - framesSelfLevel === 2 ? 'لفلين' : (next - framesSelfLevel) + ' لفلات'}.`}</p></div>
    <div class="fr-steps" role="img" aria-label="${Math.max(0, framesSelfLevel - prev)} من ${steps} نحو لفل ${next}">${Array.from({ length: steps }, (_, i) => `<i class="${i < framesSelfLevel - prev ? 'on' : ''}"></i>`).join('')}<span class="lock">${ic('lock')}</span></div>`;
};
window.framesRenderShell = function () {
  const owned = framesViewMode === 'owned';
  $('frm-hint').hidden = owned; $('frm-owned-hint').hidden = !owned; $('frm-browse-all-link').hidden = !owned;
  $('frm-page-title').textContent = owned ? 'إطاراتي' : 'الإطارات';
  $('frm-page-sub').textContent = owned ? 'الإطارات اللي تملكها فعليًا' : 'زيّن أفتارك بألعاب الستريمر';
  $('fr-show').dataset.id = '';
};
document.addEventListener('click', e => { const c = e.target.closest('#pg-frames [data-chip]'); if (c) { frFilter = c.dataset.chip; window.framesRender(); } });
$('fr-q').addEventListener('input', () => window.framesRender());

/* ---------- النوافذ: اقتراح / كيف ألعب / كود سري (المنطق الأصلي بلا تغيير) ---------- */
function fbCount() { const t = $('feedback-textarea'); $('fb-count').textContent = t.value.length + ' / ' + (t.maxLength > 0 ? t.maxLength : 1000); }
$('feedback-textarea').addEventListener('input', () => { fbCount(); const s = $('feedback-status'); if (!s.classList.contains('ok')) { s.className = 'status-msg'; s.textContent = ''; } });
after('feedbackSetType', t => { ['problem', 'suggestion'].forEach(k => { const b = $('feedback-type-' + k); b.setAttribute('aria-checked', k === t); }); $('fb-help').textContent = t === 'problem' ? 'اكتب وش صار، وفي أي لعبة.' : 'اكتب فكرتك، وليش تشوفها تضيف.'; });
after('feedbackOpen', () => { const m = $('feedback-modal-overlay'); fbCount(); m.querySelector('.fb-form').hidden = false; m.querySelector('.fb-done').hidden = true; trapOn(dlg('feedback-modal-overlay')); });
after('feedbackClose', () => trapOff(dlg('feedback-modal-overlay')));
/* نجاح الإرسال الحقيقي فقط (status-msg.ok يضعه feedbackSubmit بعد نجاح Firestore) يُظهر شاشة التأكيد */
new MutationObserver(() => { const s = $('feedback-status'); if (s.classList.contains('ok')) { const m = $('feedback-modal-overlay'); m.querySelector('.fb-form').hidden = true; const d = m.querySelector('.fb-done'); d.hidden = false; d.querySelector('[data-art]').innerHTML = ART.check; } }).observe($('feedback-status'), { attributes: true, attributeFilter: ['class'] });

(() => { const g = $$('.hp-solo .pad')[0]; for (let i = 0; i < 9; i++) g.insertAdjacentHTML('beforeend', `<rect x="${(i % 3) * 40}" y="${(i / 3 | 0) * 40}" width="34" height="34" rx="8" style="--i:${i}"${[1, 4, 6].includes(i) ? ' class="k"' : ''}/>`); })();
function hpPlay(sec) { sec.classList.remove('play'); void sec.offsetWidth; sec.classList.add('play'); }
$$('.hp-sec').forEach(s => ['pointerenter', 'click', 'focus'].forEach(ev => s.addEventListener(ev, e => { if (ev !== 'pointerenter' || e.pointerType === 'mouse') hpPlay(s); })));
const hpSeen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.target.closest('.visible')) { hpPlay(e.target); hpSeen.unobserve(e.target); } }), { threshold: .6 });

after('helpOpen', () => { trapOn(dlg('help-modal-overlay')); $$('.hp-sec').forEach(s => { s.classList.remove('play'); hpSeen.unobserve(s); }); setTimeout(() => $$('.hp-sec').forEach(s => hpSeen.observe(s)), 260); });
after('helpClose', () => { $$('.hp-sec').forEach(s => hpSeen.unobserve(s)); trapOff(dlg('help-modal-overlay')); });

const vaultEl = () => $('scode-modal-overlay').querySelector('.eh-dialog');
function scType() {
  const n = $('scode-input').value.length, v = vaultEl();
  v.querySelector('.dial').style.rotate = n * 24 + 'deg';
  $$('.pin', v).forEach((p, i) => p.classList.toggle('on', i < Math.min(n, 12)));
}
$('scode-input').addEventListener('input', () => { vaultEl().classList.remove('shake'); scType(); });
after('scodeOpenPanel', () => { const m = $('scode-modal-overlay'); if (!m.classList.contains('visible')) return; vaultEl().classList.remove('open-vault', 'busy', 'shake'); $('sc-reward').innerHTML = ''; scType(); trapOn(vaultEl()); });
after('scodeClosePanel', () => trapOff(vaultEl()));
/* نتيجة التحقق الحقيقية تحرّك الخزنة: ok = تنفتح، err = تهتز؛ الرسالة نفسها من نظام الأكواد الأصلي */
new MutationObserver(() => { const s = $('scode-status'), v = vaultEl(); if (s.classList.contains('ok')) v.classList.add('open-vault'); else if (s.classList.contains('err')) { v.classList.remove('shake'); void v.offsetWidth; v.classList.add('shake'); } else if (s.classList.contains('load')) v.classList.add('busy'); if (!s.classList.contains('load')) v.classList.remove('busy'); }).observe($('scode-status'), { attributes: true, attributeFilter: ['class'] });

})();

