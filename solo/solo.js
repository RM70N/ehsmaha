/* EHSMAHA SOLO — واجهة القسم فقط. لا تشغّل أي لعبة بنفسها: كل تشغيل = ضغط الكرت الأصلي. */
(function () {
  'use strict';
  /* الأغلفة (≈1MB) تُحمَّل كسولاً من /solo/solo-art.js عند أول دخول للقسم فقط، فلا تُضمَّن بـ index.html */
  var page = document.getElementById('pg-solo-home');
  if (!page) return;
  var loading = false;
  function boot() {
    if (page.dataset.ehSolo || loading) return;
    if (window.EH_SOLO_ART) { init(); return; }
    loading = true;
    var sc = document.createElement('script');
    sc.src = '/solo/solo-art.js'; sc.async = true;
    sc.onload = function () { loading = false; init(); };
    sc.onerror = function () { loading = false; console.error('[solo] تعذّر تحميل /solo/solo-art.js'); };
    document.head.appendChild(sc);
  }
  if (page.classList.contains('active')) boot();
  new MutationObserver(function () { if (page.classList.contains('active')) boot(); }).observe(page, { attributes: true, attributeFilter: ['class'] });
  function init() {

  const root = document.getElementById('pg-solo-home');
  if (!root || root.dataset.ehSolo) return; // مرة واحدة مهما دخل المستخدم الصفحة وخرج
  root.dataset.ehSolo = '1';
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const ART = window.EH_SOLO_ART;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const card = tag => $(`.gcard[data-tag="${tag}"]`);
  const tags = $$('.gcard[data-tag]').map(c => c.dataset.tag);
  const text = (tag, sel) => card(tag).querySelector(sel).textContent.trim();
  const playIc = '<svg class="eh-ic eh-fill" viewBox="0 0 24 24"><path d="M8 5.500v13l11-6.500Z"/></svg>';

  /* ---------- الأغلفة ---------- */
  function overlay(tag, a) {
    const vb = '0 0 160 100', P = n => [a.pts[n][0] * 1.6, a.pts[n][1]];
    if (tag === 'callcenter') {
      const [x, y] = P('ear'), [sx, sy] = P('scr');
      const arcs = [6, 10, 14].map((r, i) => `<path class="eh-wave" style="--d:${i * .22}s;--o:${x}px ${y}px" d="M${x + r * .8} ${y - r * .6}a${r} ${r} 0 0 1 0 ${r * 1.2}"/>`).join('');
      return `<svg viewBox="${vb}" fill="none" stroke="#C4B0FF" stroke-width=".9" stroke-linecap="round">${arcs}</svg><span class="eh-note"><i></i>مكالمة واردة</span>`;
    }
    if (tag === 'timersolo') {
      const [x, y] = P('c'), r = (P('r')[0] - x) * .76;
      return `<svg class="eh-fx" viewBox="${vb}" fill="none" stroke-linecap="round"><circle class="eh-prog" cx="${x}" cy="${y}" r="${r}" pathLength="100" stroke="#FFC53D" stroke-width="1.6" transform="rotate(-90 ${x} ${y})"/><path class="eh-hand" style="--o:${x}px ${y}px" d="M${x} ${y - r * .72}V${y - r * 1.2}" stroke="#F87171" stroke-width="1.3"/></svg>`;
    }
    if (tag === 'memorybuttons') {
      const d = [0, 1, 2, 3, 4].map(i => P('p' + i).join(' ')).join('L');
      return `<svg class="eh-fx" viewBox="${vb}" fill="none" stroke="#EDE9FF" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path class="eh-path" pathLength="100" d="M${d}"/></svg>`;
    }
    return '';
  }
  function vars(tag, n, a) {
    let s = '';
    if (tag === 'oneletter') {
      const to = { c0: 's4', c1: 's3', c4: 's2', c2: 's1', c3: 's0' }, seq = { s4: 0, s3: 1, s2: 2, s1: 3, s0: 4 };
      if (to[n]) { const f = a.pts[n], t = a.pts[to[n]]; s = `--mx:${(t[0] - f[0]).toFixed(2)}cqw;--my:${((t[1] - f[1]) * .625).toFixed(2)}cqw;--d:${seq[to[n]] * .09}s`; }
      if (n[0] === 'k') s = `--d:${.6 + (4 - +n[1]) * .16}s`;
    }
    if (tag === 'memorybuttons' && n[0] === 'l') s = `--d:${+n[1] * .36}s`;
    if (tag === 'gwsolo' && (n === 't1' || n === 't2')) s = `--d:${n === 't1' ? .45 : .7}s`;
    if (tag === 'findballsolo') s = `--gap:${(a.pts.u1[0] - a.pts.u0[0]).toFixed(2)}cqw`;
    return s;
  }
  function cover(tag) {
    const a = ART[tag];
    const sp = a.sp.map(p => `<div class="eh-sp s-${p.n}${p.off ? ' off' : ''}" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%;${p.f ? '--f:' + p.f + ';' : ''}${vars(tag, p.n, a)}"><img src="${p.src}" alt="" draggable="false" decoding="async"></div>`).join('');
    return `<span class="eh-solo-art" data-art="${tag}" aria-hidden="true"><span class="eh-scene"><img src="${a.bg}" alt="" draggable="false" decoding="async">${sp}${overlay(tag, a)}</span></span>`;
  }
  $$('.gcard[data-tag]').forEach(c => { c.querySelector('[data-art]').outerHTML = cover(c.dataset.tag); c.classList.add('eh-solo-live'); });

  /* ---------- مشهد الافتتاحية ---------- */
  const depth = { stage: 0, arrows: 4, timer: 6, globe: 8, grid: 10, cubes: 12, cups: 16 };
  const stage = $('.eh-solo-stage');
  stage.innerHTML = ART.hero.sp.map((p, i) => `<div style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%;--d:${.1 + i * .09}s;--z:${depth[p.n] || 0}"><img src="${p.src}" alt="" draggable="false"></div>`).join('');
  if (matchMedia('(hover:hover)').matches && !calm.matches) {
    const hero = $('.eh-solo-hero');
    hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); stage.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); stage.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });
    hero.addEventListener('pointerleave', () => { stage.style.setProperty('--px', 0); stage.style.setProperty('--py', 0); });
  }

  /* ---------- الحركة: على الكرت المؤشَّر فقط ---------- */
  function wake(el) { if (!calm.matches) el.classList.add('live'); }
  function rest(el) {
    if (!el.classList.contains('live')) return;
    // نثبّت الوضع الحالي ثم نتركه يرجع بنعومة بدل القفز
    const parts = [...el.querySelectorAll('.eh-sp')];
    const now = parts.map(p => { const s = getComputedStyle(p); return [s.transform, s.opacity]; });
    el.classList.remove('live');
    parts.forEach((p, i) => { p.style.transform = now[i][0] === 'none' ? '' : now[i][0]; p.style.opacity = now[i][1]; });
    void el.offsetWidth;
    parts.forEach(p => { p.style.transform = p.style.opacity = ''; });
  }
  const host = e => e.target.closest && e.target.closest('.eh-solo-card,.eh-solo-feat');
  root.addEventListener('pointerover', e => { const h = host(e); if (h && e.pointerType === 'mouse' && !h.contains(e.relatedTarget)) wake(h); });
  root.addEventListener('pointerout', e => { const h = host(e); if (h && e.pointerType === 'mouse' && !h.contains(e.relatedTarget)) rest(h); });
  root.addEventListener('focusin', e => { const h = host(e); if (h && e.target.matches(':focus-visible')) wake(h); });
  root.addEventListener('focusout', e => { const h = host(e); if (h && !h.contains(e.relatedTarget) && !h.matches(':hover')) rest(h); });

  /* ---------- الشارات والمختارة ---------- */
  const state = tag => { const b = card(tag).querySelector('[data-badge-slot]'); return ['new', 'update', 'maintenance', 'soon'].find(k => b.classList.contains(k)) || ''; };
  const badge = tag => { const b = card(tag).querySelector('[data-badge-slot]'); return `<span class="${b.className}">${b.textContent}</span>`; };
  let shown = '';
  function featured() {
    // الأساس: الثلاثة المقترحة؛ لعبة عليها «جديد/تحديث» تأخذ الخانة الثالثة، والمصانة تُستبدل
    const base = ['callcenter', 'dontlisten', 'memorybuttons'];
    const hot = tags.find(t => !base.includes(t) && ['new', 'update'].includes(state(t)));
    const list = [...new Set([base[0], base[1], hot || base[2], base[2], ...tags])].filter(t => card(t) && state(t) !== 'maintenance' && state(t) !== 'soon').slice(0, 3);
    const key = list.map(t => t + state(t)).join();
    if (key === shown) return; shown = key;
    $('.eh-solo-feat-grid').innerHTML = list.map(t => `<button type="button" class="eh-solo-feat eh-solo-live" data-play="${t}">${badge(t)}${cover(t)}<span class="eh-solo-over"><span><strong>${text(t, '.gcard-name')}</strong><small>${text(t, '.gcard-desc')}</small></span><span class="eh-solo-go">${playIc}<span>العب الآن</span></span></span></button>`).join('');
  }
  function syncBadges() {
    $$('.gcard[data-tag]').forEach(c => { const off = c.classList.contains('disabled'); const b = c.querySelector('.eh-solo-play'); b.setAttribute('aria-disabled', off); });
    featured();
  }
  featured();
  new MutationObserver(syncBadges).observe($('.eh-solo-grid'), { subtree: true, attributes: true, attributeFilter: ['class'] , childList: false });

  /* ---------- البحث والتصفية ---------- */
  const norm = s => s.replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim().toLowerCase();
  const input = $('.eh-solo-search input');
  let cat = 'all';
  const count = n => n === 0 ? 'لا توجد ألعاب' : n === 1 ? 'لعبة واحدة' : n === 2 ? 'لعبتان' : n <= 10 ? `${n.toLocaleString('ar-EG')} ألعاب` : `${n.toLocaleString('ar-EG')} لعبة`;
  function filter() {
    const q = norm(input.value); let n = 0;
    $$('.gcard[data-tag]').forEach(c => {
      const ok = (cat === 'all' || c.dataset.cat === cat) && (!q || norm(c.querySelector('.gcard-name').textContent).includes(q));
      c.hidden = !ok; if (ok) { n++; c.classList.add('in'); }
    });
    $('.eh-solo-count').textContent = count(n);
    $('.eh-solo-empty').hidden = n > 0;
    $('.eh-solo-reset').hidden = cat === 'all' && !q;
    $$('[data-cat][aria-pressed]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === cat));
  }
  input.addEventListener('input', filter);
  $('.eh-solo-filters').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.cat; filter(); } });
  filter();

  /* ---------- «اختر لي لعبة»: تعرض ولا تشغّل ---------- */
  const dlg = $('.eh-solo-pick');
  let chosen = '', timer = 0;
  function show1(tag) {
    $('.eh-solo-pick-art').innerHTML = badge(tag) + cover(tag);
    $('#eh-solo-pick-name').textContent = text(tag, '.gcard-name');
    $('.eh-solo-pick-desc').textContent = text(tag, '.gcard-desc');
    $('.eh-solo-pick-body .eh-solo-kind').textContent = text(tag, '.eh-solo-kind');
  }
  function pick() {
    const pool = tags.filter(t => !['maintenance', 'soon'].includes(state(t)) && t !== chosen);
    if (!pool.length) return;
    chosen = pool[Math.random() * pool.length | 0];
    clearTimeout(timer);
    const art = $('.eh-solo-pick-art'); art.classList.remove('live');
    if (!dlg.open) dlg.showModal();
    let left = calm.matches ? 0 : 7;
    (function roll() {
      dlg.classList.toggle('rolling', left > 0);
      if (left-- > 0) { show1(pool[left % pool.length]); timer = setTimeout(roll, 70 + (7 - left) * 14); }
      else { show1(chosen); timer = setTimeout(() => wake(art), 150); }
    })();
  }
  dlg.addEventListener('close', () => { clearTimeout(timer); $('.eh-solo-pick-art').innerHTML = ''; });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  /* التشغيل دائمًا عبر الكرت الأصلي، فيبقى منع الصيانة والإحصائيات كما هي */
  const launch = tag => card(tag).click();
  root.addEventListener('click', e => {
    const f = e.target.closest('[data-play]');
    if (f) return launch(f.dataset.play);
    const a = e.target.closest('[data-eh]');
    if (!a) return;
    const k = a.dataset.eh;
    if (k === 'explore') $('.eh-solo-gallery').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    else if (k === 'random') pick();
    else if (k === 'reset') { cat = 'all'; input.value = ''; filter(); }
    else if (k === 'close') dlg.close();
    else if (k === 'play') { dlg.close(); launch(chosen); }
  });

  /* ---------- ظهور عند التمرير ---------- */
  if ('IntersectionObserver' in window && !calm.matches) {
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); setTimeout(() => x.target.classList.remove('eh-reveal', 'in'), 1100); } }), { rootMargin: '0px 0px -40px' });
    $$('.eh-solo-featured h2,.eh-solo-feat-grid,.eh-solo-head,.gcard[data-tag]').forEach((el, i) => { el.classList.add('eh-reveal'); el.style.transitionDelay = el.matches('.gcard') ? (i % 4) * 60 + 'ms' : ''; io.observe(el); });
  }
  }
})();
