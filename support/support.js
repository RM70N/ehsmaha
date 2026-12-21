/* الدعم — صفحة المستخدم (تُحمَّل عند فتح /support فقط). تصميم index_29 المعتمد (Behind The Game) مربوط بالبيانات الحقيقية:
   Firestore supportTickets (+messages) بالقواعد في firestore.rules، والتحقق من EhsSupportCore. لا مرفقات (Storage غير مستخدم). */
(function () {
  'use strict';
  const Core = window.EhsSupportCore, Art = window.EhsSupportArt, host = document.getElementById('pg-support');
  if (!Core || !Art || !host || window.EhsSupport) return;
  const { ISO, heroScene, typeScene, stateScene, focalPoint, LOGO } = Art;
  host.className = 'page';
  host.innerHTML = `<div class="bg" aria-hidden="true"><div class="bg-geo"></div><div class="bg-grain"></div></div>
<div id="app">
  <header class="top">
    <div class="top-s">
      <button type="button" class="btn gh back" id="backBtn" hidden><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>رجوع</button>
      <a class="brand" href="#" data-go="home" aria-label="مركز الدعم — احسمها"><img src="/assets/branding/icon-96.png" alt=""><span>الدعم<small>احسمها</small></span></a>
    </div>
    <div class="top-e">
      <a class="btn gh sm" href="#" data-go="tickets" id="myBtn" style="text-decoration:none">تذاكري<span class="nbadge tn" id="myBtnBadge" hidden>0</span></a>
      <div class="user"><i id="userI">؟</i><span id="user">—</span></div>
    </div>
  </header>

  <main>
    <!-- ============ الرئيسية ============ -->
    <section id="v-home" class="view on">
      <div class="wrap">
        <div class="hero">
          <div class="hero-copy">
            <div class="tagline"><b>EHSMAHA</b> — Behind The Game</div>
            <h1 class="h1"><span class="ln"><span>ساعدنا نصنع</span></span><span class="ln"><span>تجربة <span class="em">أفضل.</span></span></span></h1>
            <p class="lead">واجهت مشكلة؟ عندك فكرة؟ أو تحتاج مساعدة؟ صوتك يصنع الفرق في احسمها.</p>
            <div class="cta">
              <button type="button" class="btn pri" data-go="new/problem">تذكرة جديدة<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
              <button type="button" class="btn gh" data-go="tickets">تذاكري</button>
            </div>
          </div>
          <div class="hero-art" id="heroArt"></div>
        </div>

        <div class="sec-h"><div><h2>اختر نوع مساهمتك</h2><p>تذاكرك خاصة بك، ولا يراها غير فريق احسمها.</p></div></div>
        <div class="flow" id="flow" aria-hidden="true"></div>
        <div class="opts" id="opts"></div>

        <div class="recent" id="recent" hidden>
          <h3>آخر تذاكرك</h3>
          <div class="rc-list" id="rcList"></div>
          <a class="faqlink" href="/faq" data-faq>الأسئلة الشائعة<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></a>
        </div>
      </div>
    </section>

    <!-- ============ تذاكري ============ -->
    <section id="v-tickets" class="view">
      <div class="wrap">
        <div class="tk-head">
          <div><h1>تذاكري</h1><p id="tkSub">تابع ردود فريق احسمها هنا.</p></div>
          <button type="button" class="btn pri" data-go="new/problem">تذكرة جديدة<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
        </div>
        <div id="gateT" class="gate" hidden></div>
        <div id="boardWrap">
          <div class="board" id="board" data-pane="list">
            <section class="pane hud p-list" aria-label="قائمة التذاكر"><div class="pane-in">
              <div class="fl-bar" id="flBar" role="group" aria-label="تصفية التذاكر"></div>
              <div class="tlist" id="tlist"></div>
            </div></section>
            <section class="pane hud p-chat" aria-label="المحادثة"><div class="pane-in" id="thread"></div></section>
          </div>
          <span id="listCount" hidden></span>
        </div>
      </div>
    </section>

    <!-- ============ تذكرة جديدة ============ -->
    <section id="v-new" class="view">
      <div class="wrap">
        <div id="gateN" class="gate" hidden></div>
        <div class="nw">
          <form id="nwForm" novalidate>
            <div class="nw-h"><h1>تذكرة جديدة</h1></div>
            <fieldset class="fieldset"><legend class="lbl">النوع</legend><div class="types" id="fTypes" role="radiogroup" aria-label="نوع التذكرة"></div></fieldset>
            <fieldset class="fieldset"><legend class="lbl">التصنيف</legend><div class="cats" id="fCats" role="radiogroup" aria-label="التصنيف"></div></fieldset>
            <div class="fld s"><label class="lbl" for="sp-subj">العنوان</label><div class="box"><input id="sp-subj" maxlength="80" autocomplete="off" placeholder="ملخص قصير للموضوع"></div><div class="fmeta"><span></span><span class="cnt tn" id="cSubj">0 / 80</span></div></div>
            <div class="fld b"><label class="lbl" for="sp-body">التفاصيل</label><div class="box"><textarea id="sp-body" maxlength="2000" placeholder="اشرح ما حدث: ماذا فعلت؟ وماذا ظهر لك؟"></textarea></div><div class="fmeta"><span></span><span class="cnt tn" id="cBody">0 / 2000</span></div></div>
            <div class="errs" id="errs" role="alert" tabindex="-1" hidden></div>
            <div class="acts"><button type="submit" class="btn pri" id="btnSubmit">إرسال التذكرة</button><button type="button" class="btn gh" id="btnCancel">إلغاء</button></div>
            <p class="note"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8h.01M11 12h1v5h1"/><circle cx="12" cy="12" r="9"/></svg><span>لا ترفق كلمات مرور أو بيانات خاصة. المرفقات غير مدعومة، صِف المشكلة نصاً. قد تجد جوابك سريعاً في <a href="#" onclick="return false">الأسئلة الشائعة</a>.</span></p>
          </form>
          <aside class="nw-art" id="nwArt" aria-hidden="true">
            <div class="stage hud" id="stage"><div class="stage-in"><div class="badge hud" id="stBadge"></div><div id="stageScenes" style="display:grid;width:100%"></div><div class="cap" id="stCap"></div></div></div>
            <ul class="tips" id="tips"></ul>
          </aside>
        </div>
      </div>
    </section>

    <!-- ============ لحظة الإرسال ============ -->
    <section id="v-done" class="view">
      <div class="cine" id="cine">
        <div class="cine-in">
          <div class="cine-art" id="cineArt"><div class="ts-wrap"></div><div class="flashring"></div>
            <svg class="cine-trail" id="trail" viewBox="0 0 560 448" preserveAspectRatio="none" aria-hidden="true"><path d=""/></svg>
            <div class="cine-piece hud" id="cinePiece"></div></div>
          <div class="cine-txt">
            <h1>تذكرة منك، خطوة للأفضل.</h1>
            <p>شكرًا لمساهمتك في تطوير احسمها. وصلت تذكرتك إلى الفريق، ويمكنك متابعة الردود من تذاكرك.</p>
            <div class="tno hud"><span>رقم التذكرة</span><b id="tnoV">------</b></div>
          </div>
          <div class="cine-act"><button type="button" class="btn pri" id="cineGo" data-go="tickets">متابعة التذكرة</button><button type="button" class="btn gh" data-go="tickets">العودة إلى تذاكري</button></div>
        </div>
      </div>
    </section>
  </main>
</div>`;

  const $ = (s, r = host) => r.querySelector(s), $$ = (s, r = host) => [...r.querySelectorAll(s)];
  const ESC = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- القواعد: من support-core.js (المصدر الوحيد) ---------- */
  const TYPES = Core.TYPES, CATS = Core.CATS, STATUS = Core.STATUS;
  const SUBJ_MIN = 3, SUBJ_MAX = Core.SUBJ_MAX, BODY_MIN = 10, BODY_MAX = Core.BODY_MAX, MSG_MAX = Core.MSG_MAX;
  const validateTicket = Core.validateTicket, validateMessage = Core.validateMessage, userCan = Core.userCan, afterUserReply = Core.afterUserReply, sortMine = Core.sortMine, shortId = Core.shortId;

  /* ---------- أيقونات ---------- */
  const IC = {
    back: 'M4 12h16m-6-6 6 6-6 6', plus: 'M12 5v14M5 12h14', ticket: 'M4 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v2h16v-2a2 2 0 0 1 0-4v0a2 2 0 0 0 0-4V6H4zM14 6v12',
    wrench: 'M14.7 6.3a4 4 0 0 0-5.4 5.1L3.5 17.2a1.8 1.8 0 0 0 2.6 2.6l5.8-5.8a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z',
    bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
    chat: 'M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12zM9 11.5h.01M12 11.5h.01M15 11.5h.01',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0', game: 'M6 9h12a3 3 0 0 1 3 3.2l-.7 4.3a2 2 0 0 1-3.4 1.1L15 15.5H9l-1.9 2.1a2 2 0 0 1-3.4-1.1L3 12.2A3 3 0 0 1 6 9zM8 11.5v3M6.5 13h3M15.5 12h.01M17.5 14h.01',
    signal: 'M5 19a10 10 0 0 1 0-14M8.5 15.5a5.5 5.5 0 0 1 0-7M12 12h.01M19 5a10 10 0 0 1 0 14M15.5 8.5a5.5 5.5 0 0 1 0 7', trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4',
    spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18', dots: 'M6 12h.01M12 12h.01M18 12h.01',
    send: 'M21 3 10 14M21 3l-7 18-4-7-7-4z', check: 'm5 12.5 4.5 4.5L19 7.5', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', x: 'M6 6l12 12M18 6 6 18',
    refresh: 'M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5', reply: 'M9 8 4 13l5 5M4 13h10a6 6 0 0 1 6 6', help: 'M9.5 9a2.6 2.6 0 1 1 3.6 2.4c-.7.4-1.1.9-1.1 1.8M12 17h.01',
    inbox: 'M3 13l2.5-7h13L21 13v6H3zM3 13h5l1 2h6l1-2h5', info: 'M12 8h.01M11 12h1v5h1', circ: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 12h.01'
  };
  const ic = (n, c = '') => `<svg class="ico ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
  const TICON = { problem: 'wrench', suggestion: 'bulb', question: 'chat' };
  const CICON = { account: 'user', game: 'game', stream: 'signal', rewards: 'trophy', idea: 'spark', other: 'dots' };
  const SICON = { open: 'circ', pending: 'reply', resolved: 'check', closed: 'lock' };
  const SCN = { problem: 'problem', suggestion: 'idea', question: 'ask' };
  const AC = { problem: 'var(--coral)', suggestion: 'var(--cyan)', question: 'var(--pink)' };

  /* ---------- الحالة (بيانات حقيقية من Firestore) ---------- */
  const NOW = Date.now(), H = 36e5, D = 24 * H;
  const U = { name: '', avatar: null };
  let S = {
    mode: 'loading', view: 'home', nav: { v: 'home', a: '' }, sel: null, filter: 'all', busy: false, sending: false, err: '', errs: null, lastAt: 0, loadedOnce: false,
    draftT: { type: 'problem', category: 'other', subject: '', body: '' }, drafts: {}, done: null, seenMsgs: {}, seenUnread: {}, tickets: [], msgs: {}, uid: null
  };
  const fb = () => window.__fb;
  const uidNow = () => { try { return fb().auth.currentUser.uid; } catch (e) { return null; } };
  const unameNow = () => { try { return (typeof currentUsername !== 'undefined' && currentUsername) || ''; } catch (e) { return ''; } };
  const ms = t => (t && t.toMillis ? t.toMillis() : (typeof t === 'number' ? t : 0));
  const prevPage = () => { try { return typeof navLastMainPage !== 'undefined' ? String(navLastMainPage || '') : ''; } catch (e) { return ''; } };

  /* ---------- تنسيق التواريخ (أرقام لاتينية موحّدة) ---------- */
  const L = 'ar-SA-u-ca-gregory-nu-latn';
  const tf = new Intl.DateTimeFormat(L, { hour: 'numeric', minute: '2-digit' });
  const df = new Intl.DateTimeFormat(L, { day: 'numeric', month: 'long' });
  const dfy = new Intl.DateTimeFormat(L, { day: 'numeric', month: 'long', year: 'numeric' });
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
  const dayLabel = t => sameDay(t, Date.now()) ? 'اليوم' : sameDay(t, Date.now() - D) ? 'أمس' : (new Date(t).getFullYear() === new Date().getFullYear() ? df : dfy).format(t);
  const when = t => sameDay(t, Date.now()) ? 'اليوم ' + tf.format(t) : dayLabel(t);
  const byId = id => S.tickets.find(t => t.id === id);
  const stPill = s => `<span class="st" data-s="${s}">${ic(SICON[s])}${STATUS[s]}</span>`;

  /* ---------- الخلفية ---------- */
  (function bg() {
    const I = ISO.ctx({ u: 110, x: 800, y: 80 }), P = I.P;
    const cube = (x, y, z, w, d, h, o) => {
      const top = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], lf = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], rt = [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)];
      return [top, lf, rt].map(q => `<polygon points="${I.pts(q)}" fill="none" stroke="#A78BFF" stroke-opacity="${o}"/>`).join('');
    };
    const ln = (a, b, o) => { const A = P(...a), B = P(...b); return `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#A78BFF" stroke-opacity="${o}"/>`; };
    $('.bg-geo').innerHTML = `<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%">
      ${cube(7, 0, 0, 2.4, 2.4, 2.4, .13)}${cube(-3, 6, 0, 1.6, 1.6, 1.6, .1)}${cube(11, 6.5, 0, 1.2, 1.2, 1.2, .09)}${cube(2.2, -2.5, 0, .9, .9, .9, .08)}
      ${ln([-4, 2, 0], [14, 2, 0], .06)}${ln([4, -4, 0], [4, 12, 0], .05)}${ln([0, 9, 0], [14, 9, 0], .05)}
      <ellipse cx="1220" cy="420" rx="360" ry="180" fill="none" stroke="#A78BFF" stroke-opacity=".06"/><ellipse cx="1220" cy="420" rx="260" ry="130" fill="none" stroke="#A78BFF" stroke-opacity=".05" stroke-dasharray="2 9"/></svg>`;
  })();

  /* ---------- مشاهد ثابتة ---------- */
  $('#heroArt').innerHTML = heroScene();
  const OPTS = [
    { t: 'problem', h: 'الإبلاغ عن مشكلة', p: 'شيء لا يعمل كما يجب في لعبة أو حسابك أو البث.', go: 'أبلغ عنها' },
    { t: 'suggestion', h: 'تقديم اقتراح', p: 'فكرة لتطوير لعبة أو ميزة جديدة في احسمها.', go: 'شاركنا فكرتك' },
    { t: 'question', h: 'طرح سؤال', p: 'استفسار عن اللعب أو الحساب أو الربط مع البث.', go: 'اسأل الفريق' }
  ];
  $('#opts').innerHTML = OPTS.map(o => `<button type="button" class="opt hud" data-go="new/${o.t}"><div class="opt-art">${typeScene(SCN[o.t], false)}</div><div class="opt-b"><h3>${o.h}</h3><p>${o.p}</p><span class="opt-go">${o.go}${ic('back')}</span></div></button>`).join('');
  (function flow() {
    const w = 1000;
    $('#flow').innerHTML = `<svg viewBox="0 0 ${w} 54" preserveAspectRatio="none"><path d="M${w / 2},0 C${w / 2},30 ${w * .84},18 ${w * .84},54 M${w / 2},0 C${w / 2},30 ${w * .16},18 ${w * .16},54 M${w / 2},0 V54"/></svg>`;
  })();

  /* ---------- أدوات ---------- */
  function playScene(el, ms = 1800) {
    if (RM.matches) { el.classList.add('play'); return; }
    el.classList.add('play'); clearTimeout(el._pt); el._pt = setTimeout(() => el.classList.remove('play'), ms);
  }
  /* بطاقات الأنواع: Hover / Focus / لمس */
  const isTouch = matchMedia('(hover:none)');
  $$('#opts .opt').forEach(b => {
    const enter = () => { clearTimeout(b._pt); b.classList.add('play'); };
    const leave = () => { b._pt = setTimeout(() => b.classList.remove('play'), 150); };
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') enter(); });
    b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') leave(); });
    b.addEventListener('focus', enter); b.addEventListener('blur', leave);
  });
  /* على اللمس: تُشغَّل الحركة مرة عند الظهور في الشاشة */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && isTouch.matches) { e.target.classList.add('play'); setTimeout(() => e.target.classList.remove('play'), 2600); io.unobserve(e.target); } }), { threshold: .7 });
    $$('#opts .opt').forEach(b => io.observe(b));
  }

  /* ---------- التوجيه الداخلي ---------- */
  const views = { home: $('#v-home'), tickets: $('#v-tickets'), new: $('#v-new'), done: $('#v-done') };
  function go(p) { const parts = String(p).split('/'); S.nav = { v: parts[0], a: parts[1] || '' }; route(); }
  function route() {
    const v = S.nav.v, a = S.nav.a;
    const name = views[v] ? v : 'home';
    S.view = name;
    Object.entries(views).forEach(([k, el]) => { el.classList.toggle('on', k === name); });
    host.dataset.view = name; if (name !== 'tickets') host.dataset.pane = '';
    $('#backBtn').hidden = false;
    if (name === 'tickets') { if (a) S.sel = a; openTickets(); }
    if (name === 'new') openNew(a);
    if (name === 'done') openDone();
    if (name === 'home') paintHome();
    window.scrollTo(0, 0);
    stopParallaxIfNeeded();
  }
  host.addEventListener('click', e => {
    const fq = e.target.closest('[data-faq]'); if (fq) { e.preventDefault(); try { window.show('faq'); } catch (er) {} return; }
    const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); if (g.dataset.go.startsWith('new/') && isTouch.matches) { const el = g.closest('.opt'); if (el) { el.classList.add('play'); return void setTimeout(() => go(g.dataset.go), 480); } } go(g.dataset.go); }
  });
  $('#backBtn').addEventListener('click', () => {
    if (S.view === 'tickets' && S.sel && innerWidth < 980 && $('#board').dataset.pane === 'chat') { S.sel = null; S.noAuto = true; paintTickets(); }
    else if (S.view === 'new' || S.view === 'done') go(S.tickets.length ? 'tickets' : 'home');
    else if (S.view === 'tickets') go('home');
    else { try { window.supportBack(); } catch (er) { window.show('home'); } }
  });

  /* ---------- الرئيسية ---------- */
  function paintHome() {
    const ok = S.mode === 'ready' && S.tickets.length;
    const unread = S.tickets.filter(t => t.userUnread).length;
    $('#myBtnBadge').hidden = !(S.mode === 'ready' && unread); $('#myBtnBadge').textContent = unread;
    $('#recent').hidden = !ok;
    if (ok) $('#rcList').innerHTML = sortMine(S.tickets).slice(0, 3).map(t => `<button type="button" class="rc" data-go="tickets/${t.id}"><span class="tt hud" data-t="${t.type}" style="width:28px;height:28px;--c:6px">${ic(TICON[t.type])}</span><span class="t">${ESC(t.subject)}</span>${stPill(t.status)}</button>`).join('');
    $('.user').hidden = S.mode === 'out';
  }

  /* ---------- تذاكري ---------- */
  const board = $('#board');
  function openTickets() { autoSel(); paintTickets(); }
  function autoSel() { if (S.sel && !byId(S.sel)) S.sel = null; if (!S.sel && innerWidth >= 980 && S.mode === 'ready' && !S.noAuto) S.sel = sortMine(S.tickets.filter(matchF))[0]?.id || null; }
  const matchF = t => S.filter === 'all' || t.status === S.filter;
  function counts() { const c = { all: S.tickets.length, open: 0, pending: 0, resolved: 0, closed: 0 }; S.tickets.forEach(t => c[t.status]++); return c; }
  function paintTickets() {
    const el = $('#v-tickets');
    $('#tkSub').textContent = S.mode === 'ready' && !S.loading ? 'تابع ردود فريق احسمها هنا.' : 'تذاكرك خاصة بك، ولا يراها غير فريق احسمها.';
    if (S.mode === 'out') { $('#boardWrap').hidden = true; $('#gateT').hidden = false; $('#gateT').innerHTML = gateHTML(); return; }
    $('#boardWrap').hidden = false; $('#gateT').hidden = true;
    board.dataset.pane = S.sel ? 'chat' : 'list'; host.dataset.pane = board.dataset.pane;
    paintList(); paintThread();
  }
  const gateHTML = () => `<div class="state hud pane" style="--c:22px;padding:44px 28px;max-width:560px;margin:auto">${stateScene('gate')}<h3>سجّل دخولك لعرض تذاكرك</h3><p>تذاكر الدعم مرتبطة بحسابك، ولا يراها غيرك. بعد الدخول تقدر تتابع ردود الفريق وتفتح تذكرة جديدة.</p><button type="button" class="btn pri" data-act="login">تسجيل الدخول</button></div>`;
  function paintList() {
    const box = $('#tlist'), bar = $('#flBar');
    const c = counts();
    const FL = [['all', 'الكل'], ['open', STATUS.open], ['pending', STATUS.pending], ['resolved', STATUS.resolved], ['closed', STATUS.closed]];
    bar.innerHTML = FL.map(([k, n]) => `<button type="button" class="chip" data-f="${k}" aria-pressed="${S.filter === k}">${n}<b class="tn">${c[k]}</b></button>`).join('');
    bar.hidden = S.mode !== 'ready' || S.loading || !S.tickets.length;
    $('#listCount').textContent = S.mode === 'ready' && !S.loading ? S.tickets.length : '';
    if (S.loading || S.mode === 'loading') { box.innerHTML = Array.from({ length: 5 }, () => `<div class="sk-row"><div class="sk"></div><div><div class="sk" style="height:16px;width:78%"></div><div class="sk" style="height:12px;width:52%"></div></div></div>`).join(''); return; }
    if (S.mode === 'error') { box.innerHTML = `<div class="state">${stateScene('error')}<h3>تعذّر تحميل تذاكرك</h3><p>تحقق من اتصالك بالإنترنت ثم حاول مرة ثانية.</p><button type="button" class="btn gh" data-act="retry">${ic('refresh')}إعادة المحاولة</button></div>`; return; }
    if (S.mode === 'empty' || !S.tickets.length) { box.innerHTML = `<div class="state">${stateScene('empty')}<h3>لا توجد تذاكر بعد</h3><p>أي مشكلة أو فكرة أو سؤال ترسله يصل مباشرة لفريق احسمها.</p><button type="button" class="btn pri" data-go="new/problem">تذكرة جديدة</button></div>`; return; }
    const list = sortMine(S.tickets.filter(matchF));
    if (!list.length) { box.innerHTML = `<div class="state" style="padding:40px 10px"><p>لا توجد تذاكر بهذه الحالة.</p></div>`; return; }
    box.className = 'tlist' + (S.stag ? ' stag' : '');
    box.innerHTML = `<div class="sel-ind" id="selInd"></div>` + list.map((t, i) => {
      const isNew = t.userUnread && t.id !== S.sel, once = isNew && !S.seenUnread[t.id];
      if (isNew) S.seenUnread[t.id] = 1;
      return `<button type="button" class="row${t._fresh ? ' fresh' : ''}" data-id="${t.id}" data-s="${t.status}" style="--i:${i}" aria-current="${t.id === S.sel}">
        <span class="tt hud ti" data-t="${t.type}">${ic(TICON[t.type])}</span>
        <span class="row-b"><span class="row-t"><b>${ESC(t.subject)}</b>${isNew ? `<span class="newr${once ? ' once' : ''}">رد جديد</span>` : ''}</span>
          <span class="row-m">${stPill(t.status)}<span>${TYPES[t.type]} · ${CATS[t.category]}</span></span>
          <span class="row-m"><span class="id">#${shortId(t.id)}</span><span>${when(t.updatedAt)}</span></span></span></button>`;
    }).join('');
    S.tickets.forEach(t => delete t._fresh);
    moveInd(false);
  }
  function moveInd(anim = true) {
    const ind = $('#selInd'), r = $('.row[aria-current=true]'); if (!ind) return;
    if (!r) { ind.style.opacity = 0; return; }
    if (!anim) ind.style.transition = 'none';
    ind.style.opacity = 1; ind.style.height = r.offsetHeight + 'px'; ind.style.transform = `translateY(${r.offsetTop}px)`;
    if (!anim) { ind.offsetHeight; ind.style.transition = ''; }
  }
  window.addEventListener('resize', () => { if (host.classList.contains('active')) moveInd(false); });

  /* الخيط */
  function paintThread() {
    const pane = $('#thread'), t = byId(S.sel);
    if (S.loading || S.mode === 'loading') { pane.innerHTML = `<div class="stream"><div class="sk" style="height:22px;width:50%;margin:6px 0 24px"></div>${[1, 2, 3].map(() => `<div class="sk-msg"><div class="sk"></div><div class="sk" style="height:64px"></div></div>`).join('')}</div>`; pane._t = null; return; }
    if (S.mode === 'error') { pane.innerHTML = `<div class="state">${stateScene('error')}<h3>تعذّر تحميل التذاكر</h3><p>ستظهر محادثاتك هنا عند عودة الاتصال.</p></div>`; pane._t = null; return; }
    if (!t) { pane.innerHTML = `<div class="state">${stateScene('wait')}<h3>اختر تذكرة لعرض المحادثة</h3><p>${S.tickets.length ? 'اختر تذكرة من القائمة لتقرأ ردود الفريق وتكمل الحوار.' : 'عند إرسال أول تذكرة ستظهر محادثتها هنا.'}</p></div>`; pane._t = null; return; }
    if (pane._t === t.id) { updateThreadHead(t); appendNew(t); updateComposer(t); return; }
    pane._t = t.id;
    const can = userCan(t.status);
    pane.innerHTML = `
      <div class="thr-h" data-s="${t.status}">
        <button type="button" class="btn gh sm backl" data-act="tolist" aria-label="العودة إلى جميع التذاكر">${ic('back')}التذاكر</button>
        <div style="min-width:0"><h2>${ESC(t.subject)}</h2>
          <div class="thr-meta"><span class="id">#${shortId(t.id)}</span><span class="stp">${stPill(t.status)}</span><span>${TYPES[t.type]} · ${CATS[t.category]}</span></div></div>
        <div class="thr-act" id="thrAct"></div>
      </div>
      <div class="stream" id="stream"></div>
      <div class="comp" id="comp"></div>`;
    pane.className = 'pane-in';
    S.seenMsgs[t.id] = S.seenMsgs[t.id] || new Set();
    $('#stream').innerHTML = streamHTML(t, false);
    (S.msgs[t.id] || []).forEach(m => S.seenMsgs[t.id].add(m.id));
    t._celebrated = t._celebrated || !t.justResolved;
    paintActions(t); paintComposer(t);
    if (t.userUnread) { t.userUnread = false; markRead(t.id); paintList(); }
    requestAnimationFrame(() => { const s = $('#stream'); s.style.scrollBehavior = 'auto'; s.scrollTop = s.scrollHeight; s.style.scrollBehavior = ''; });
  }
  function streamHTML(t, onlyNew) {
    const ms = (S.msgs[t.id] || []).slice().sort((a, b) => a.at - b.at); let out = '', lastDay = '', prev = null;
    ms.forEach(m => {
      const isNew = onlyNew && !S.seenMsgs[t.id].has(m.id); if (onlyNew && !isNew) { prev = m; return; }
      const dl = dayLabel(m.at); if (dl !== lastDay && (!onlyNew || !sameDay(m.at, (prev || { at: 0 }).at))) { out += `<div class="day"><span>${dl}</span></div>`; } lastDay = dl;
      const g1 = !prev || prev.by !== m.by || m.at - prev.at > 5 * 60e3 || !sameDay(m.at, prev.at);
      const me = m.by === 'user';
      const av = me ? (U.avatar ? `<img src="${ESC(U.avatar)}" alt="">` : ESC(U.name[0].toUpperCase())) : `<img src="${LOGO}" alt="">`;
      out += `<div class="msg ${me ? 'me' : 'staff'}${g1 ? ' g1' : ''}${isNew ? ' enter' : ''}" data-mid="${m.id}"><div class="av">${av}</div><div class="mb"><div class="mh"><b>${me ? 'أنت' : 'فريق احسمها'}</b><time>${tf.format(m.at)}</time></div><div class="bub">${ESC(m.text)}</div><span class="tm" ${g1 ? 'hidden' : ''}>${tf.format(m.at)}</span></div></div>`;
      prev = m;
    });
    if (!onlyNew) {
      if (t.status === 'resolved') out += solvedHTML(t);
      if (t.status === 'closed') out += `<div class="closedn" data-closed>${stateScene('closedmini')}<div><b>هذه التذكرة مغلقة</b><span>تقدر تعيد فتحها إذا احتجت متابعة الموضوع.</span></div></div>`;
    }
    return out;
  }
  function solvedHTML(t) {
    const fresh = t.justResolved && !t._celebrated;
    if (fresh) { t._celebrated = true; t.justResolved = false; }
    return `<div class="solved${fresh ? ' fresh' : ''}" data-solved><svg viewBox="0 0 96 70" aria-hidden="true"><g class="rtile"><polygon points="48,6 84,26 48,46 12,26" fill="#34D399" opacity=".25" stroke="#34D399" stroke-width="1.5"/><polygon points="12,26 48,46 48,58 12,38" fill="#0f9f6c"/><polygon points="84,26 48,46 48,58 84,38" fill="#0a6a49"/></g><path class="ck" d="M36 25 L45 32 L60 17" fill="none" stroke="#ecfff7" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><div><b>تم حل التذكرة</b><span>شكرًا لمساهمتك في تحسين احسمها</span></div></div>`;
  }
  function appendNew(t) {
    const s = $('#stream'); if (!s) return;
    const html = streamHTML(t, true);
    if (html) {
      const stick = s.scrollHeight - s.scrollTop - s.clientHeight < 140;
      const keep = $$('[data-solved],[data-closed]', s); keep.forEach(k => k.remove());
      s.insertAdjacentHTML('beforeend', html);
      (S.msgs[t.id] || []).forEach(m => S.seenMsgs[t.id].add(m.id));
      if (stick) s.scrollTop = s.scrollHeight;
    } else { $$('[data-solved],[data-closed]', s).forEach(k => k.remove()); }
    if (t.status === 'resolved') s.insertAdjacentHTML('beforeend', solvedHTML(t));
    if (t.status === 'closed') s.insertAdjacentHTML('beforeend', `<div class="closedn" data-closed>${stateScene('closedmini')}<div><b>هذه التذكرة مغلقة</b><span>تقدر تعيد فتحها إذا احتجت متابعة الموضوع.</span></div></div>`);
    requestAnimationFrame(() => { s.scrollTop = s.scrollHeight; });
  }
  function updateThreadHead(t) {
    const h = $('.thr-h'); if (!h) return; const old = h.dataset.s;
    if (old !== t.status) { h.dataset.s = t.status; const sp = $('.stp', h); sp.innerHTML = stPill(t.status); $('.st', sp).classList.add('swap'); paintActions(t); }
  }
  function paintActions(t) {
    const can = userCan(t.status), a = $('#thrAct'); if (!a) return;
    a.innerHTML = (can.reopen ? `<button type="button" class="btn gh sm" data-act="reopen" data-id="${t.id}">${ic('refresh')}إعادة فتح التذكرة</button>` : '') + (can.close ? `<button type="button" class="btn gh sm" data-act="close" data-id="${t.id}">${ic('lock')}إغلاق التذكرة</button>` : '');
  }
  function paintComposer(t) {
    const c = $('#comp'), can = userCan(t.status).reply;
    c.innerHTML = `<div class="comp-err" id="cErr" hidden role="alert"></div>
      <div class="comp-box"><label class="sr" for="sp-reply">ردّك</label><textarea id="sp-reply" maxlength="${MSG_MAX}" placeholder="اكتب ردك هنا" rows="3"></textarea>
        <div class="comp-f"><span class="cnt tn" id="cCnt">0 / ${MSG_MAX}</span><button type="button" class="btn pri send" id="sendBtn" data-act="send" data-id="${t.id}"><span class="lab">إرسال الرد</span>${ic('send')}</button></div></div>`;
    const ta = $('#sp-reply'); ta.value = S.drafts[t.id] || ''; autoGrow(ta); cnt(ta);
    ta.addEventListener('input', () => { S.drafts[t.id] = ta.value; autoGrow(ta); cnt(ta); });
    ta.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); sendReply(t.id); } });
    ta.addEventListener('focus', () => host.classList.add('typing')); ta.addEventListener('blur', () => host.classList.remove('typing'));
    updateComposer(t);
  }
  function updateComposer(t) {
    const c = $('#comp'); if (!c) return;
    const can = userCan(t.status).reply; c.hidden = !can;
    const b = $('#sendBtn'); if (b) { b.dataset.id = t.id; }
    const e = $('#cErr'); if (e) { e.hidden = !S.err; e.innerHTML = S.err ? ic('info') + ESC(S.err) : ''; }
  }
  const autoGrow = ta => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 190) + 'px'; };
  const cnt = ta => { const n = $('#cCnt'); n.textContent = ta.value.length + ' / ' + MSG_MAX; n.classList.toggle('warn', ta.value.length > MSG_MAX - 100); };

  async function sendReply(id) {
    if (S.sending) return; const ta = $('#sp-reply'), t = byId(id); if (!ta || !t) return;
    const v = validateMessage(ta.value); if (!v.ok) { S.err = v.errors[0]; updateComposer(t); ta.focus(); return; }
    const x = fb(), u = uidNow(); if (!x || !u) return;
    S.sending = true; S.err = ''; const b = $('#sendBtn'); b.classList.add('fly'); b.setAttribute('aria-busy', 'true'); $('.lab', b).textContent = 'جارٍ الإرسال'; b.querySelector('.ico').outerHTML = '<span class="spin"></span>'; updateComposer(t);
    const reset = () => { S.sending = false; const bb = $('#sendBtn'); if (bb) { bb.classList.remove('fly'); bb.removeAttribute('aria-busy'); $('.lab', bb).textContent = 'إرسال الرد'; const sp = $('.spin', bb); if (sp) sp.outerHTML = ic('send'); } };
    try {
      const bt = x.writeBatch(x.db);
      bt.set(x.doc(x.collection(x.db, 'supportTickets', id, 'messages')), { by: 'user', uid: u, name: String(unameNow() || 'مستخدم').slice(0, 60), text: v.value, createdAt: x.serverTimestamp() });
      bt.update(x.doc(x.db, 'supportTickets', id), { status: 'open', staffUnread: true, lastBy: 'user', msgCount: x.increment(1), updatedAt: x.serverTimestamp() });
      await bt.commit();
    } catch (e) { S.err = 'تعذّر إرسال الرد. نصّك محفوظ، جرّب مرة ثانية.'; reset(); updateComposer(t); return; }
    t.msgCount++; t.updatedAt = Date.now(); t.status = afterUserReply(t.status);
    S.drafts[id] = ''; ta.value = ''; autoGrow(ta); cnt(ta); reset();
    await loadMsgs(id);
    paintList(); paintThread(); moveInd();
  }
  async function setStatus(id, st) {
    const t = byId(id), x = fb(); if (!t || !x || S.busy) return; S.busy = true;
    try { await x.updateDoc(x.doc(x.db, 'supportTickets', id), { status: st, updatedAt: x.serverTimestamp() }); t.status = st; t.updatedAt = Date.now(); }
    catch (e) { try { window.toast('تعذّر تنفيذ الطلب'); } catch (er) {} }
    S.busy = false; paintList(); paintThread(); moveInd();
  }
  function markRead(id) { const x = fb(); if (!x) return; x.updateDoc(x.doc(x.db, 'supportTickets', id), { userUnread: false }).catch(() => {}); }

  /* ---------- أحداث عامة ---------- */
  host.addEventListener('click', e => {
    const r = e.target.closest('.row'); if (r) { S.sel = r.dataset.id; board.dataset.pane = 'chat'; host.dataset.pane = 'chat'; const t = byId(S.sel); if (t.userUnread) { t.userUnread = false; markRead(t.id); } paintList(); paintThread(); moveInd(); if (!S.msgs[S.sel] || S.msgs[S.sel].length < 2) { const sid = S.sel; loadMsgs(sid).then(() => { if (S.sel === sid) { paintThread(); } }); } return; }
    const f = e.target.closest('[data-f]'); if (f) { S.filter = f.dataset.f; paintList(); return; }
    const a = e.target.closest('[data-act]'); if (!a) return; const k = a.dataset.act;
    if (k === 'send') sendReply(a.dataset.id);
    else if (k === 'close') setStatus(a.dataset.id, 'closed');
    else if (k === 'reopen') setStatus(a.dataset.id, 'open');
    else if (k === 'tolist') { S.sel = null; S.noAuto = true; paintTickets(); }
    else if (k === 'login') { try { window.show('auth'); } catch (er) {} }
    else if (k === 'retry') { S.mode = 'loading'; paintTickets(); reloadAll(); }
  });

  /* ---------- تذكرة جديدة ---------- */
  const fType = $('#fTypes'), fCats = $('#fCats');
  const TORD = ['problem', 'suggestion', 'question'];
  const TIPS = { problem: ['اذكر اسم اللعبة ورقم الجولة إن وجد', 'اكتب الخطوات التي سبقت المشكلة', 'اذكر نوع جهازك والمتصفح'], suggestion: ['صف الفكرة في جملة واضحة', 'اشرح من يستفيد منها وكيف', 'اذكر لعبة أو صفحة تتعلق بها'], question: ['اذكر الصفحة أو اللعبة المقصودة', 'اكتب ما جرّبته بنفسك', 'قد تجد جوابك في الأسئلة الشائعة'] };
  const PH = { problem: 'اشرح ما حدث: ماذا فعلت؟ وماذا ظهر لك؟', suggestion: 'صف فكرتك وكيف ستفيد اللاعبين.', question: 'اكتب سؤالك بالتفصيل ليسهل على الفريق الرد.' };
  fType.innerHTML = `<span class="ind"></span>` + TORD.map(k => `<button type="button" class="ty" role="radio" data-type="${k}">${ic(TICON[k])}${TYPES[k]}</button>`).join('');
  fCats.innerHTML = Object.keys(CATS).map(k => `<button type="button" class="cat" role="radio" data-cat="${k}">${ic(CICON[k])}${CATS[k]}</button>`).join('');
  $('#stageScenes').innerHTML = TORD.map(k => `<div class="scn" data-t="${k}">${typeScene(SCN[k], true)}</div>`).join('');
  const stage = $('#stage');
  function paintNewState(anim) {
    const d = S.draftT, i = TORD.indexOf(d.type);
    $$('.ty', fType).forEach(b => b.setAttribute('aria-checked', b.dataset.type === d.type));
    $$('.cat', fCats).forEach(b => b.setAttribute('aria-checked', b.dataset.cat === d.category));
    fType.style.setProperty('--n', i); fType.style.setProperty('--ic', AC[d.type]); fType.style.setProperty('--ia', `color-mix(in srgb, ${AC[d.type]} 18%, var(--s2))`);
    stage.style.setProperty('--ac', AC[d.type]);
    $$('.scn', stage).forEach(s => { const on = s.dataset.t === d.type; s.classList.toggle('off', !on); if (on) { s.classList.remove('play'); void s.offsetWidth; setTimeout(() => s.classList.add('play'), anim ? 260 : 120); } });
    $('#stCap').innerHTML = `<span>${TYPES[d.type]}</span><small>${CATS[d.category]}</small>`;
    $('#stBadge').innerHTML = ic(CICON[d.category]);
    $('#sp-body').placeholder = PH[d.type];
    $('#tips').innerHTML = TIPS[d.type].map(t => `<li>${ic('check')}<span>${t}</span></li>`).join('');
  }
  function openNew(type) {
    if (S.mode === 'out') { $('#nwForm').hidden = true; $('#nwArt').hidden = true; $('#gateN').hidden = false; $('#gateN').innerHTML = gateHTML(); return; }
    $('#nwForm').hidden = false; $('#nwArt').hidden = false; $('#gateN').hidden = true;
    if (TYPES[type]) S.draftT.type = type;
    S.errs = null; $('#errs').hidden = true;
    $('#sp-subj').value = S.draftT.subject; $('#sp-body').value = S.draftT.body; counters();
    paintNewState(false);
  }
  function syncDraft() { S.draftT.subject = $('#sp-subj').value; S.draftT.body = $('#sp-body').value; }
  function counters() {
    const s = $('#sp-subj').value.length, b = $('#sp-body').value.length;
    $('#cSubj').textContent = s + ' / ' + SUBJ_MAX; $('#cBody').textContent = b + ' / ' + BODY_MAX;
  }
  fType.addEventListener('click', e => { const b = e.target.closest('.ty'); if (!b || b.dataset.type === S.draftT.type) return; syncDraft(); S.draftT.type = b.dataset.type; paintNewState(true); });
  fCats.addEventListener('click', e => { const b = e.target.closest('.cat'); if (!b) return; syncDraft(); S.draftT.category = b.dataset.cat; paintNewState(true); });
  [fType, fCats].forEach(g => g.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return; const bs = $$('[role=radio]', g), i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const n = bs[(i + (e.key === 'ArrowLeft' ? 1 : -1) + bs.length) % bs.length]; n.focus(); n.click(); }));
  $('#sp-subj').addEventListener('input', () => { syncDraft(); counters(); });
  $('#sp-body').addEventListener('input', () => { syncDraft(); counters(); });
  $$('#nwForm input,#nwForm textarea').forEach(i => { i.addEventListener('focus', () => host.classList.add('typing')); i.addEventListener('blur', () => host.classList.remove('typing')); });
  $('#btnCancel').addEventListener('click', () => go(S.tickets.length ? 'tickets' : 'home'));
  $('#nwForm').addEventListener('submit', async e => {
    e.preventDefault(); if (S.busy) return; syncDraft();
    const open = S.tickets.filter(t => t.status === 'open' || t.status === 'pending').length;
    S.draftT.page = prevPage();
    const v = validateTicket(S.draftT, { openCount: open, lastAt: S.lastAt, now: Date.now() });
    const eb = $('#errs'); $('.fld.s').classList.toggle('bad', v.value.subject.length < SUBJ_MIN); $('.fld.b').classList.toggle('bad', v.value.body.length < BODY_MIN);
    if (!v.ok) { eb.hidden = false; eb.innerHTML = `<b>راجع التفاصيل التالية</b>` + v.errors.map(x => `<span>${ESC(x)}</span>`).join(''); eb.focus?.(); return; }
    const x = fb(), u = uidNow(); if (!x || !u) { eb.hidden = false; eb.innerHTML = `<b>سجّل دخولك أولاً</b>`; return; }
    eb.hidden = true; S.busy = true; const b = $('#btnSubmit'); b.setAttribute('aria-busy', 'true'); b.innerHTML = '<span class="spin"></span>جارٍ الإرسال';
    const ref = x.doc(x.collection(x.db, 'supportTickets')); let okSend = true;
    try {
      const bt = x.writeBatch(x.db);
      bt.set(ref, { uid: u, username: String(unameNow() || 'مستخدم').slice(0, 60), type: v.value.type, category: v.value.category, subject: v.value.subject, body: v.value.body, page: v.value.page, status: 'open', priority: 'normal', assignee: '', userUnread: false, staffUnread: true, lastBy: 'user', msgCount: 0, v: 1, createdAt: x.serverTimestamp(), updatedAt: x.serverTimestamp() });
      bt.set(x.doc(x.db, 'supportLimits', u), { lastAt: x.serverTimestamp() });
      await bt.commit();
    } catch (er) { okSend = false; }
    S.busy = false; b.removeAttribute('aria-busy'); b.innerHTML = 'إرسال التذكرة';
    if (!okSend) { eb.hidden = false; eb.innerHTML = `<b>تعذّر الإرسال</b><span>لم يُحفظ شيء، ونصّك ما زال هنا. قد تكون أرسلت تذكرة قبل قليل (دقيقتان بين كل تذكرة)، جرّب بعد قليل.</span>`; return; }
    const id = ref.id, now = Date.now();
    const t = { id, type: v.value.type, category: v.value.category, subject: v.value.subject, body: v.value.body, status: 'open', userUnread: false, createdAt: now, updatedAt: now, msgCount: 0, _fresh: true };
    S.tickets.unshift(t); S.msgs[id] = [firstMsg(t)]; S.lastAt = now; S.mode = 'ready';
    S.done = { id, type: t.type }; S.draftT = { type: t.type, category: 'other', subject: '', body: '' }; S.sel = id;
    go('done');
  });

  /* ---------- لحظة الإرسال (Cinematic Contribution) ---------- */
  let cineTimers = [];
  function openDone() {
    cineTimers.forEach(clearTimeout); cineTimers = [];
    if (!S.done) { go('home'); return; }
    const d = S.done, cine = $('#cine'), art = $('#cineArt'); const ac = AC[d.type];
    cine.style.setProperty('--ac', ac); art.dataset.t = d.type;
    art.querySelector('.ts-wrap').innerHTML = typeScene(SCN[d.type], true);
    $('#tnoV').textContent = shortId(S.done.id);
    $('#cinePiece').innerHTML = ic(TICON[d.type]);
    $('#cineGo').dataset.go = 'tickets/' + d.id;
    cine.classList.remove('run', 'skip'); void cine.offsetWidth;
    const trail = $('#trail path'), piece = $('#cinePiece');
    const W = art.clientWidth || 560, k = W / 600;
    const tgt = focalPoint(SCN[d.type]), st = [300, 450];
    const T = [tgt[0] * k, tgt[1] * k], A = [st[0] * k, st[1] * k], C = [(A[0] + T[0]) / 2 + (T[0] > 300 * k ? -140 : 140) * k, (A[1] + T[1]) / 2 - 90 * k];
    const q = t => [(1 - t) ** 2 * A[0] + 2 * (1 - t) * t * C[0] + t * t * T[0], (1 - t) ** 2 * A[1] + 2 * (1 - t) * t * C[1] + t * t * T[1]];
    trail.setAttribute('d', `M${A[0]},${A[1]} Q${C[0]},${C[1]} ${T[0]},${T[1]}`); trail.setAttribute('pathLength', '1');
    if (RM.matches) { cine.classList.add('skip'); art.querySelector('.ts-wrap').classList.add('play'); piece.style.opacity = 0; return; }
    cine.classList.add('run');
    const pts = Array.from({ length: 14 }, (_, i) => q(i / 13));
    /* 0–.6: التذكرة تتحول إلى قطعة رقمية | .6–1.3: تنتقل عبر مسار مضيء | 1.3–2.1: تستقر وتكتمل الحركة */
    const kf = [{ left: A[0] + 'px', top: A[1] + 'px', opacity: 0, transform: 'scale(3.2,.9)', offset: 0 },
      { left: A[0] + 'px', top: A[1] + 'px', opacity: 1, transform: 'scale(1.15)', offset: .21, easing: 'cubic-bezier(.65,0,.35,1)' }, { left: A[0] + 'px', top: A[1] + 'px', opacity: 1, transform: 'scale(1)', offset: .27 }]
      .concat(pts.map((p, i) => ({ left: p[0] + 'px', top: p[1] + 'px', opacity: 1, transform: `scale(${1 - .12 * Math.sin(Math.PI * i / 13)})`, offset: .27 + .25 * (i + 1) / 14 })))
      .concat([{ left: T[0] + 'px', top: T[1] + 'px', opacity: 1, transform: 'scale(1.25)', offset: .64 }, { left: T[0] + 'px', top: T[1] + 'px', opacity: 0, transform: 'scale(.3)', offset: .78 }, { left: T[0] + 'px', top: T[1] + 'px', opacity: 0, transform: 'scale(.3)', offset: 1 }]);
    piece.animate(kf, { duration: 2100, fill: 'forwards' });
    art.querySelector('.ts-wrap').classList.remove('play'); cineTimers.push(setTimeout(() => art.querySelector('.ts-wrap').classList.add('play'), 1300));
  }
  $('#cine').addEventListener('click', e => { if (e.target.closest('a,button')) return; const c = $('#cine'); if (!c.classList.contains('skip')) { c.classList.add('skip'); c.classList.remove('run'); $('#cineArt .ts-wrap').classList.add('play'); $('#cinePiece').getAnimations().forEach(a => a.finish()); } });

  /* ---------- حركة المؤشر: طبقات تتحرك بعمق مختلف ---------- */
  let px = 0, py = 0, tx = 0, ty = 0, raf = 0;
  const layers = $$('.hero-svg .L'), geo = $('.bg-geo');
  function frame() {
    raf = 0; px += (tx - px) * .09; py += (ty - py) * .09;
    layers.forEach(l => { const d = +l.dataset.d || .5; l.style.transform = `translate(${(px * d * 14).toFixed(2)}px,${(py * d * 9).toFixed(2)}px)`; });
    geo.style.transform = `translate(${(px * -10).toFixed(2)}px,${(py * -7).toFixed(2)}px)`;
    if (Math.abs(tx - px) > .002 || Math.abs(ty - py) > .002) raf = requestAnimationFrame(frame);
  }
  window.addEventListener('pointermove', e => {
    if (!host.classList.contains('active') || RM.matches || e.pointerType !== 'mouse' || document.hidden || host.classList.contains('typing')) return;
    tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; if (!raf) raf = requestAnimationFrame(frame);
  }, { passive: true });
  function stopParallaxIfNeeded() { if (S.view !== 'home') { tx = ty = 0; } }
  /* إيقاف الرسوم عند إخفاء التبويب */
  document.addEventListener('visibilitychange', () => host.classList.toggle('paused', document.hidden));
  /* لوحة المفاتيح على الجوال: إبقاء الرد ظاهراً */
  if (window.visualViewport) { const upd = () => host.style.setProperty('--vvh', visualViewport.height + 'px'); visualViewport.addEventListener('resize', upd); upd(); }

  /* ---------- البيانات الحقيقية ---------- */
  const firstMsg = t => ({ id: 'first', by: 'user', name: U.name, text: t.body || '', at: t.createdAt });
  async function loadTickets() {
    const x = fb(), u = uidNow(); if (!x || !u) throw new Error('no-auth');
    const sn = await x.getDocs(x.query(x.collection(x.db, 'supportTickets'), x.where('uid', '==', u)));
    const prev = {}; S.tickets.forEach(t => { prev[t.id] = t; });
    const out = []; sn.forEach(d => {
      const v = d.data() || {}, o = prev[d.id];
      const t = { id: d.id, type: v.type, category: v.category, subject: v.subject || '', body: v.body || '', status: v.status || 'open', userUnread: !!v.userUnread, msgCount: v.msgCount || 0, createdAt: ms(v.createdAt), updatedAt: ms(v.updatedAt) };
      if (o && o.status !== 'resolved' && t.status === 'resolved') { t.justResolved = true; t._celebrated = false; }
      if (o && t.userUnread && !o.userUnread && t.id !== S.sel) t._fresh = true;
      if (t.id === S.sel && t.userUnread && S.view === 'tickets') { t.userUnread = false; markRead(t.id); }
      out.push(t);
    });
    S.tickets = out;
    try { const s = await x.getDoc(x.doc(x.db, 'supportLimits', u)); S.lastAt = s && s.exists && s.exists() ? ms((s.data() || {}).lastAt) : 0; } catch (e) {}
  }
  async function loadMsgs(id) {
    const x = fb(), t = byId(id); if (!x || !t) return;
    try {
      const sn = await x.getDocs(x.collection(x.db, 'supportTickets', id, 'messages')), out = [firstMsg(t)];
      sn.forEach(d => { const v = d.data() || {}; out.push({ id: d.id, by: v.by === 'staff' ? 'staff' : 'user', name: v.name || '', text: v.text || '', at: ms(v.createdAt) }); });
      S.msgs[id] = out.sort((a, b) => a.at - b.at);
    } catch (e) { S.msgs[id] = S.msgs[id] || [firstMsg(t)]; }
  }
  const settle = () => { S.mode = S.tickets.length ? 'ready' : 'empty'; };
  function repaint() {
    if (S.view === 'tickets') { autoSel(); paintTickets(); moveInd(false); } else if (S.view === 'home') paintHome();
  }
  async function reloadAll() {
    try { await loadTickets(); settle(); if (S.sel && byId(S.sel)) await loadMsgs(S.sel); else if (innerWidth >= 980 && S.tickets.length && !S.noAuto) { autoSel(); if (S.sel) await loadMsgs(S.sel); } }
    catch (e) { S.mode = 'error'; }
    S.stag = S.view === 'tickets' && !S.loadedOnce; S.loadedOnce = true; repaint(); S.stag = false;
  }
  /* تحديث دوري خفيف أثناء ظهور الصفحة فقط */
  let pollT = 0;
  const poll = async () => {
    if (!host.classList.contains('active') || document.hidden || S.busy || S.sending || S.view === 'new' || S.view === 'done') return;
    const typing = document.activeElement && document.activeElement.id === 'sp-reply' && document.activeElement.value;
    try { await loadTickets(); settle(); if (S.sel && byId(S.sel)) await loadMsgs(S.sel); } catch (e) { return; }
    if (!typing || S.view !== 'tickets') repaint(); else { paintList(); moveInd(false); }
  };
  const startPoll = () => { if (!pollT) pollT = setInterval(poll, 45000); }, stopPoll = () => { clearInterval(pollT); pollT = 0; };
  new MutationObserver(() => { if (host.classList.contains('active')) startPoll(); else { stopPoll(); tx = ty = 0; } }).observe(host, { attributes: true, attributeFilter: ['class'] });

  function boot(o) {
    o = o || {}; const u = uidNow();
    if (S.uid !== u) { S.uid = u; S.tickets = []; S.sel = null; S.msgs = {}; S.seenMsgs = {}; S.seenUnread = {}; S.drafts = {}; S.filter = 'all'; S.loadedOnce = false; S.done = null; S.noAuto = false; }   // تبديل الحساب: لا نُبقي بيانات الحساب السابق
    U.name = unameNow() || 'مستخدم'; $('#user').textContent = U.name; $('#userI').textContent = U.name.charAt(0).toUpperCase();
    S.mode = u ? (S.loadedOnce ? (S.tickets.length ? 'ready' : 'empty') : 'loading') : 'out'; S.err = ''; S.busy = false; S.sending = false;
    if (o.newTicket) { S.draftT = { type: Core.TYPES[o.type] ? o.type : 'problem', category: 'other', subject: '', body: '' }; S.nav = { v: 'new', a: S.draftT.type }; } else S.nav = { v: 'home', a: '' };
    route(); startPoll();
    return u ? reloadAll() : Promise.resolve();
  }
  window.EhsSupport = { open: boot, state: S };

})();
