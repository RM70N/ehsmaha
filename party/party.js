/* EHSMAHA PARTY — واجهة القسم فقط. لا تشغّل أي لعبة بنفسها: كل تشغيل = ضغط الكرت الأصلي. */
(function () {
  'use strict';
  /* الأغلفة تُحمَّل كسولاً من /party/party-art.js عند أول دخول للقسم فقط */
  var page = document.getElementById('pg-party-home');
  if (!page) return;
  var loading = false;
  /* الألعاب الثلاث الجديدة صفحات مستقلة معزولة (لا تشارك حاويات الموقع ولا الموجّه) وزر العودة فيها يرجع إلى /party */
  window.goPartyPlus = function (slug) { location.href = '/' + slug + '/'; };
  function boot() {
    if (page.dataset.ehParty || loading) return;
    if (window.EH_PARTY_ART) { init(); return; }
    loading = true;
    var sc = document.createElement('script');
    sc.src = '/party/party-art.js'; sc.async = true;
    sc.onload = function () { loading = false; init(); };
    sc.onerror = function () { loading = false; console.error('[party] تعذّر تحميل /party/party-art.js'); };
    document.head.appendChild(sc);
  }
  if (page.classList.contains('active')) boot();
  new MutationObserver(function () { if (page.classList.contains('active')) boot(); }).observe(page, { attributes: true, attributeFilter: ['class'] });
  function init() {

  const root = document.getElementById('pg-party-home');
  if (!root || root.dataset.ehParty) return; // مرة واحدة مهما دخل المستخدم الصفحة وخرج
  root.dataset.ehParty = '1';
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const ART = window.EH_PARTY_ART;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const card = tag => $(`.gcard[data-tag="${tag}"]`);
  const tags = $$('.gcard[data-tag]').map(c => c.dataset.tag);
  const text = (tag, sel) => { const el = card(tag).querySelector(sel); return el ? el.textContent.trim() : ''; };
  const playIc = '<svg class="eh-ic eh-fill" viewBox="0 0 24 24"><path d="M16 5.500v13L5 12Z"/></svg>'; // سهم التشغيل يتبع اتجاه العربي

  /* ---------- الأغلفة ---------- */
  const f2 = v => +v.toFixed(2);
  function overlay(tag, a) {
    const S = 'viewBox="0 0 160 100"', box = n => a.sp.find(p => p.n === n);
    if (tag === 'pdraw') {
      const [tl, br] = [a.pts.tl, a.pts.br];
      const x = tl[0] * 1.6, y = tl[1], w = (br[0] - tl[0]) * 1.6, h = br[1] - tl[1];
      const cx = x + w * .45, cy = y + h * .56, k = h * .26 / 50;
      return `<svg ${S} fill="none" stroke="#2a1c4c" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(${f2(cx)} ${f2(cy)}) scale(${f2(k)})" stroke-width="4.6">
        <path d="M24 -44A50 50 0 1 1 -24 -44Q0 -53 24 -44"/><path d="M-24 -44L-44 -76L-47 -17"/>
        <path class="eh-ink" style="--d:.15s;--t:.4s" pathLength="1" d="M24 -44L44 -76L47 -17"/>
        <path class="eh-ink" style="--d:.6s;--t:.25s" pathLength="1" d="M-18 -13a5 6 0 1 0 .1 0"/>
        <path class="eh-ink" style="--d:.85s;--t:.25s" pathLength="1" d="M18 -13a5 6 0 1 0 .1 0"/>
        <path class="eh-ink" style="--d:1.15s;--t:.35s" pathLength="1" d="M-15 15Q-7 27 0 16Q7 27 15 15"/>
        <path class="eh-ink" stroke="#f2616b" style="--d:1.55s;--t:.45s" pathLength="1" d="M28 8L74 0M28 20L74 24"/>
        <path class="eh-ink" stroke="#f2616b" style="--d:1.95s;--t:.45s" pathLength="1" d="M-28 8L-74 0M-28 20L-74 24"/></g></svg>`;
    }
    if (tag === 'fastans') return `<svg class="eh-fx eh-speed" viewBox="0 0 160 100" fill="none" stroke="#f2616b" stroke-width=".8" stroke-linecap="round"><path d="M4 12h22M2 46h14M6 92h30M138 8h18M146 52h12"/></svg>`;
    if (tag === 'ptop10') { const p = box('r1'); return `<span class="eh-plus" style="left:${p.x}%;top:${p.y}%">+١٠</span>`; }
    return '';
  }
  // متغيّرات الحركة لكل قطعة داخل الغلاف
  function vars(tag, n, a) {
    const c = p => [p.x + p.w / 2, p.y + p.h / 2];
    const get = k => a.sp.find(p => p.n === k);
    if (tag === 'describechar') {
      const i = +n.slice(2);
      if (n.startsWith('cb') || n.startsWith('cf')) { const to = [['3cqw', '1.6cqw'], ['-3cqw', '2.4cqw'], ['-3.4cqw', '-2cqw']][i]; return `--mx:${to[0]};--my:${to[1]};--d:${f2(.25 + i * .32)}s`; }
    }
    if (tag === 'countrywarparty' && n === 'cur') {
      const at = i => { const p = a.pts['f' + i], o = a.pts.f0; return [f2(p[0] - o[0]), f2((p[1] - o[1]) * .625)]; };
      return [1, 3, 2].map(i => `--x${i}:${at(i)[0]}cqw;--y${i}:${at(i)[1]}cqw`).join(';');
    }
    if (tag === 'pdraw' && n === 'pen') {
      // رأس القلم يزور نهايات الخطوط بالترتيب
      const [tl, br, tip] = [a.pts.tl, a.pts.br, a.pts.tip];
      const x = tl[0] * 1.6, y = tl[1], w = (br[0] - tl[0]) * 1.6, h = br[1] - tl[1];
      const cx = x + w * .45, cy = y + h * .56, k = h * .26 / 50;
      return [[24, -44], [47, -17], [-18, -8], [18, -8], [15, 15], [74, 24], [-74, 24]].map(([px, py], i) => `--x${i}:${f2((cx + px * k - tip[0] * 1.6) * .625)}cqw;--y${i}:${f2((cy + py * k - tip[1]) * .625)}cqw`).join(';');
    }
    if (tag === 'ptop10') {
      const r = +n.slice(1);
      if ((n[0] === 'h' || n[0] === 'r') && r) return `--d:${f2(r > 3 ? (10 - r) * .14 : 1.1 + (3 - r) * .34)}s`;
    }
    return '';
  }
  const PLUS = window.EH_PARTY_PLUS_COVERS || {};
  function cover(tag) {
    if (!ART[tag] && PLUS[tag]) return `<span class="eh-party-art eh-party-svg" data-art="${tag}" aria-hidden="true">${PLUS[tag]}</span>`;
    const a = ART[tag];
    const sp = a.sp.map(p => `<div class="eh-sp s-${p.n}${p.off ? ' off' : ''}" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%;${p.f ? '--f:' + p.f + ';' : ''}${vars(tag, p.n, a)}"><img src="${p.src}" alt="" draggable="false" decoding="async"></div>`).join('');
    const over = overlay(tag, a); // خطوط الرسم تحت القلم
    return `<span class="eh-party-art" data-art="${tag}" aria-hidden="true"><span class="eh-scene"><img src="${a.bg}" alt="" draggable="false" decoding="async">${tag === 'pdraw' ? over + sp : sp + over}</span></span>`;
  }
  $$('.gcard[data-tag]').forEach(c => { c.querySelector('[data-art]').outerHTML = cover(c.dataset.tag); c.classList.add('eh-party-live'); });

  /* ---------- مشهد الافتتاحية ---------- */
  const enter = { table: 0, score: .08, easel: .14, map: .2, who: .26, cards: .3, timer: .34, tokens: .4, p0: .44, p3: .48, p1: .52, p2: .56 };
  const depth = { table: 0, score: 3, easel: 6, map: 6, who: 10, timer: 9, cards: 12, tokens: 8, p0: 14, p1: 16, p2: 16, p3: 14 };
  const stage = $('.eh-party-stage');
  stage.innerHTML = ART.hero.sp.map(p => {
    const bar = /^b\d$/.test(p.n);
    return `<div class="h-${p.n}${bar ? ' h-bar' : ''}" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%;--d:${bar ? f2(.5 + p.n[1] * .05) : enter[p.n]}s;--z:${bar ? 3 : depth[p.n]}"><img src="${p.src}" alt="" draggable="false"></div>`;
  }).join('');
  if (matchMedia('(hover:hover)').matches && !calm.matches) {
    const hero = $('.eh-party-hero');
    hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); stage.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); stage.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });
    hero.addEventListener('pointerleave', () => { stage.style.setProperty('--px', 0); stage.style.setProperty('--py', 0); });
  }

  /* ---------- الحركة: على الكرت المؤشَّر فقط ---------- */
  const moving = '.eh-sp,.eh-ink';
  function wake(el) { if (!calm.matches) el.classList.add('live'); }
  function rest(el) {
    if (!el.classList.contains('live')) return;
    // نثبّت الوضع الحالي ثم نتركه يرجع بنعومة بدل القفز
    const parts = [...el.querySelectorAll(moving)];
    const now = parts.map(p => { const s = getComputedStyle(p); return [s.transform, s.opacity]; });
    el.classList.remove('live');
    parts.forEach((p, i) => { p.style.transform = now[i][0] === 'none' ? '' : now[i][0]; p.style.opacity = now[i][1]; });
    void el.offsetWidth;
    parts.forEach(p => { p.style.transform = p.style.opacity = ''; });
  }
  const host = e => e.target.closest && e.target.closest('.eh-party-card,.eh-party-feat');
  root.addEventListener('pointerover', e => { const h = host(e); if (h && e.pointerType === 'mouse' && !h.contains(e.relatedTarget) && !h.classList.contains('disabled')) wake(h); });
  root.addEventListener('pointerout', e => { const h = host(e); if (h && e.pointerType === 'mouse' && !h.contains(e.relatedTarget)) rest(h); });
  root.addEventListener('focusin', e => { const h = host(e); if (h && e.target.matches(':focus-visible') && !h.classList.contains('disabled')) wake(h); });
  root.addEventListener('focusout', e => { const h = host(e); if (h && !h.contains(e.relatedTarget) && !h.matches(':hover')) rest(h); });

  /* ---------- الشارات والمختارة ---------- */
  const state = tag => { const b = card(tag).querySelector('[data-badge-slot]'); return ['new', 'update', 'maintenance', 'soon'].find(k => b.classList.contains(k)) || ''; };
  const badge = tag => { const b = card(tag).querySelector('[data-badge-slot]'); return `<span class="${b.className}">${b.textContent}</span>`; };
  const open_ = tag => !['maintenance', 'soon'].includes(state(tag));
  const STEPS = { // من قواعد اللعبة نفسها
    pdraw: ['لاعب عشوائي يشوف الفكرة لحاله', 'يرسمها على السبورة قدام الكل', 'أول تخمين صحيح ياخذ النقطة'],
    fastans: ['يطلع سؤال للاعب عشوائي', 'القنبلة تعد تنازليًا', 'أول من يوصل ٥ نقاط يفوز'],
    ptop10: ['يطلع موضوع جديد كل جولة', 'خمّنوا ترتيب العشرة', 'المركز الأول يعطي ١٠ نقاط'],
    describechar: ['تشوف اسم الشخصية لحالك', 'توصفها بدون ما تقول اسمها', 'اللي يعرفها ياخذ النقطة'],
    countrywarparty: ['كل لاعب له دولة سرية', 'كل جولة تنحذف دولة', 'آخر دولة تبقى تفوز'],
  };
  let shown = '';
  function featured() {
    const list = [...new Set(['pdraw', 'fastans', 'ptop10', ...tags])].filter(t => card(t) && open_(t)).slice(0, 3);
    const key = list.map(t => t + state(t)).join();
    if (key === shown) return; shown = key;
    const go = `<span class="eh-party-go">${playIc}<span>ابدأ اللعب</span></span>`;
    $('.eh-party-feat-grid').innerHTML = list.map((t, i) => `<button type="button" class="eh-party-feat eh-party-live${i ? '' : ' lead'}" data-play="${t}">${badge(t)}${cover(t)}<span class="eh-party-over"><span class="eh-party-txt"><strong>${text(t, '.gcard-name')}</strong><small>${text(t, '.gcard-desc')}</small></span>${i ? '' : `<span class="eh-party-steps">${(STEPS[t] || []).map((s, j) => `<span><b>${(j + 1).toLocaleString('ar-EG')}</b>${s}</span>`).join('')}</span>`}${go}</span></button>`).join('');
    $('.eh-party-featured').hidden = !list.length;
  }

  /* ---------- البحث والتصفية وتوزيع المكتبة ---------- */
  const norm = s => s.replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
  const input = $('.eh-party-search input');
  let cat = 'all';
  const count = n => n === 0 ? 'لا توجد ألعاب' : n === 1 ? 'لعبة واحدة' : n === 2 ? 'لعبتان' : n <= 10 ? `${n.toLocaleString('ar-EG')} ألعاب` : `${n.toLocaleString('ar-EG')} لعبة`;
  // ثلاث في الصف، والباقي يتمدد عرضيًا حتى لا يبقى فراغ (يتكيف مع أي لعبة يضيفها النظام)
  function layout() {
    const list = $$('.gcard[data-tag]').filter(c => !c.hidden), n = list.length;
    const wide = n === 1 ? 1 : n % 3 === 2 ? 2 : n % 3 === 1 ? 4 : 0;
    list.forEach((c, i) => {
      c.classList.toggle('w3', n > 1 && i >= n - wide);
      c.classList.toggle('w6', n === 1);
      c.classList.toggle('w2', n % 2 === 1 && i === n - 1); // للآيباد: عمودين
    });
  }
  function filter() {
    const q = norm(input.value); let n = 0;
    $$('.gcard[data-tag]').forEach(c => {
      const ok = (cat === 'all' || c.dataset.cat === cat) && (!q || norm(c.querySelector('.gcard-name').textContent).includes(q));
      if (!ok) rest(c);
      c.hidden = !ok; if (ok) { n++; c.classList.add('in'); }
    });
    layout();
    $('.eh-party-count').textContent = count(n);
    $('.eh-party-empty').hidden = n > 0;
    $('.eh-party-reset').hidden = cat === 'all' && !q;
    $$('[data-cat][aria-pressed]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === cat));
  }
  input.addEventListener('input', filter);
  $('.eh-party-filters').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.cat; filter(); } });

  function syncBadges() {
    $$('.gcard[data-tag]').forEach(c => { const off = c.classList.contains('disabled'); if (off) rest(c); c.querySelector('.eh-party-play').setAttribute('aria-disabled', off); });
    featured();
  }
  featured(); filter();
  new MutationObserver(syncBadges).observe($('.eh-party-grid'), { subtree: true, attributes: true, attributeFilter: ['class'] });

  /* ---------- «اختر لنا لعبة»: تعرض ولا تشغّل ---------- */
  const dlg = $('.eh-party-pick');
  let chosen = '', timer = 0;
  function show1(tag) {
    $('.eh-party-pick-art').innerHTML = badge(tag) + cover(tag);
    $('#eh-party-pick-name').textContent = text(tag, '.gcard-name');
    $('.eh-party-pick-desc').textContent = text(tag, '.gcard-desc');
    $('.eh-party-pick-body .eh-party-kind').innerHTML = card(tag).querySelector('.eh-party-kind').innerHTML;
  }
  function pick() {
    const pool = tags.filter(t => open_(t) && t !== chosen);
    if (!pool.length) return;
    chosen = pool[Math.random() * pool.length | 0];
    clearTimeout(timer);
    const art = $('.eh-party-pick-art'); art.classList.remove('live');
    if (!dlg.open) dlg.showModal();
    let left = calm.matches ? 0 : 7;
    (function roll() {
      dlg.classList.toggle('rolling', left > 0);
      if (left-- > 0) { show1(pool[left % pool.length]); timer = setTimeout(roll, 70 + (7 - left) * 14); }
      else { show1(chosen); timer = setTimeout(() => wake(art), 150); }
    })();
  }
  const stopPick = () => { clearTimeout(timer); $('.eh-party-pick-art').innerHTML = ''; };
  dlg.addEventListener('close', stopPick);
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  /* التشغيل دائمًا عبر الكرت الأصلي، فيبقى منع الصيانة والإحصائيات كما هي */
  const launch = tag => card(tag).click();
  root.addEventListener('click', e => {
    const f = e.target.closest('[data-play]');
    if (f) return launch(f.dataset.play);
    const a = e.target.closest('[data-eh]');
    if (!a) return;
    const k = a.dataset.eh;
    if (k === 'explore') $('.eh-party-gallery').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    else if (k === 'random') pick();
    else if (k === 'reset') { cat = 'all'; input.value = ''; filter(); }
    else if (k === 'close') dlg.close();
    else if (k === 'play') { dlg.close(); launch(chosen); }
  });

  /* ---------- لا شيء يعمل خارج الشاشة أو بعد مغادرة الصفحة ---------- */
  const restAll = () => $$('.live').forEach(rest);
  new MutationObserver(() => { if (!root.classList.contains('active')) { restAll(); if (dlg.open) dlg.close(); stopPick(); } }).observe(root, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', () => { if (document.hidden) restAll(); });

  if ('IntersectionObserver' in window) {
    const off = new IntersectionObserver(es => es.forEach(x => { if (!x.isIntersecting) rest(x.target); }));
    $$('.gcard[data-tag]').forEach(c => off.observe(c));
    if (!calm.matches) { // ظهور عند التمرير
      const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); setTimeout(() => x.target.classList.remove('eh-reveal', 'in'), 1100); } }), { rootMargin: '0px 0px -40px' });
      $$('.eh-party-featured h2,.eh-party-featured>p,.eh-party-feat-grid,.eh-party-head,.gcard[data-tag]').forEach((el, i) => { el.classList.add('eh-reveal'); el.style.transitionDelay = el.matches('.gcard') ? (i % 3) * 70 + 'ms' : ''; io.observe(el); });
    }
  }
  }
})();
