/* مكتبة احسمها المطوّرة (المرحلة الثانية، المشروع 1) — تُحمَّل كسولاً من home/home.js عند اقتراب قسم المكتبة.
   تعتمد على: window.EhsLibCtx (من home.js) وwindow.EhsLib (من الموقع: المفضلة وآخر الألعاب) وshared/game-meta.js.
   لا تكتب لقاعدة البيانات عند كل ضغطة حرف؛ كل المرشحات والبحث محلية على السجل الموجود. */
(function () {
  'use strict';
  var C = window.EhsLibCtx, M = window.EhsGameMeta;
  if (!C || !M || window.EhsLibPlus) return;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = C.esc, num = C.num, norm = C.norm;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var F = { fav: false };
  var DAY = 86400000;

  /* ---------- أنماط (محقونة هنا لتبقى خارج الحمولة الأولى) ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '#pg-home .eh .lx-bar{display:flex;gap:8px;flex-wrap:wrap}',
    '#pg-home .eh .lx-btn{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:10px;font-weight:700;font-size:14px;background:var(--s2);border:1px solid var(--line);color:var(--tx2);transition:background-color .16s,color .16s,transform .12s}',
    '#pg-home .eh .lx-btn[hidden]{display:none}',
    '#pg-home .eh .lx-btn:hover{background:var(--s3);color:var(--tx)}#pg-home .eh .lx-btn:active{transform:scale(.97)}',
    '#pg-home .eh .lx-btn[aria-pressed=true],#pg-home .eh .lx-btn[aria-expanded=true]{background:var(--tx);color:#1b0b3a}',
    '#pg-home .eh .lx-note{font-size:12px;color:var(--mut)}',
    '#pg-home .eh .lx-rows{display:grid;gap:22px;margin-block:6px 22px}',
    '#pg-home .eh .lx-row h3{font-size:18px;margin-bottom:10px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
    '#pg-home .eh .lx-row h3 small{font-weight:500;color:var(--mut);font-size:13px}',
    '#pg-home .eh .lx-strip{display:flex;gap:12px;overflow-x:auto;padding-bottom:6px;scrollbar-width:thin}',
    '#pg-home .eh .lx-card{flex:none;width:200px;border-radius:14px;background:var(--s1);border:1px solid var(--line);overflow:hidden;display:flex;flex-direction:column;transition:transform .18s var(--ease),border-color .18s}',
    '#pg-home .eh .lx-card:hover{transform:translateY(-3px);border-color:var(--ac2)}',
    '#pg-home .eh .lx-card .art{aspect-ratio:16/10;background:var(--s2);cursor:pointer;overflow:hidden}',
    '#pg-home .eh .lx-card .art svg,#pg-home .eh .lx-card .art img{width:100%;height:100%;object-fit:cover}',
    '#pg-home .eh .lx-card .lb{padding:10px 12px;display:grid;gap:4px;flex:1}',
    '#pg-home .eh .lx-card .lb b{font-size:14px}#pg-home .eh .lx-card .lb span{font-size:12px;color:var(--mut)}',
    '#pg-home .eh .lx-card .acts{display:flex;gap:6px;padding:0 12px 12px}',
    '#pg-home .eh .lx-card .acts button{flex:1;min-height:34px;border-radius:9px;font-size:13px;font-weight:700}',
    '#pg-home .eh .lx-go{background:var(--tx);color:#1b0b3a}#pg-home .eh .lx-more{background:rgba(237,233,255,.08)}',
    '#pg-home .eh .lx-link{background:none;color:var(--ac2);text-decoration:underline;font-size:13px;min-height:28px}',
    '#pg-home .eh .lx-mv{position:absolute;inset-block-end:8px;inset-inline-start:8px;z-index:3;display:flex;gap:4px}',
    '#pg-home .eh .lx-mv button{width:32px;height:32px;border-radius:8px;background:rgba(11,5,24,.8);color:var(--tx);font-size:16px;line-height:1}',
    '#pg-home .eh .lx-mv button:disabled{opacity:.3;cursor:default}',
    '#pg-home .eh .lx-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-block:12px}',
    '#pg-home .eh .lx-facts div{padding:10px 12px;border-radius:12px;background:var(--s2);font-size:13px}',
    '#pg-home .eh .lx-facts div b{display:block;color:var(--mut);font-size:12px;font-weight:600;margin-bottom:2px}',
    '#pg-home .eh .lx-sugg{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:12px}',
    '@media (prefers-reduced-motion:reduce){#pg-home .eh .lx-card,#pg-home .eh .lx-btn{transition:none}}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- مساعدات ---------- */
  var meta = function (tag) { return M.get(tag); };
  var ago = function (t) {
    var d = Date.now() - t; if (d < 60000) return 'قبل لحظات';
    if (d < 3600000) return 'قبل ' + num(Math.round(d / 60000)) + ' دقيقة';
    if (d < DAY) return 'قبل ' + num(Math.round(d / 3600000)) + ' ساعة';
    return 'قبل ' + num(Math.round(d / DAY)) + ' يوم';
  };
  var L = function () { return window.EhsLib || { pinnedOrder: function () { return []; }, recent: function () { return []; }, counts: function () { return {}; }, recsOff: function () { return false; }, loggedIn: function () { return false; } }; };
  var games = function () { return C.games(); };

  /* ---------- البحث: كلمات إضافية (تصنيفات + بُعد) تدخل نص بحث كل لعبة ---------- */
  window.EhsLibExtraFind = function (tag) {
    var m = meta(tag); if (!m) return '';
    return (m.tags || []).map(function (t) { return M.TAGS[t]; }).join(' ') + (m.dim === '3d' ? ' ثلاثي الابعاد 3d' : '');
  };

  /* ---------- المرشحات ---------- */
  window.EhsLibPred = function (g) { return !(F.fav && !g.pinned); };

  /* ---------- الهيكل ---------- */
  var bar = $('.lib-bar'), row = $('.lib-row', bar), box = $('#eh-wall-box');
  var holder = document.createElement('div'); holder.className = 'lx-rows'; holder.id = 'eh-libx';
  box.parentNode.insertBefore(holder, box);
  var btns = document.createElement('div'); btns.className = 'lx-bar';
  btns.innerHTML = '<button type="button" class="lx-btn" id="lx-fav" aria-pressed="false"></button>';
  row.parentNode.insertBefore(btns, row.nextSibling);   // صف مستقل تحت البحث (لا يضغط حقل البحث على الجوال)
  function renderFavBtn() {
    var n = L().pinnedOrder().length, b = $('#lx-fav');
    b.setAttribute('aria-pressed', F.fav); b.textContent = '♥ المفضلة' + (n ? ' (' + num(n) + ')' : '');
  }
  function rerender() { renderFavBtn(); C.rerender(); }

  btns.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'lx-fav') { F.fav = !F.fav; rerender(); }
  });
  var origReset = $('#eh-reset'); if (origReset) origReset.addEventListener('click', function () { F.fav = false; renderFavBtn(); });

  /* ---------- ترتيب المفضلة + اقتراحات عند عدم وجود نتيجة ---------- */
  function bigrams(s) { var a = []; for (var i = 0; i < s.length - 1; i++) a.push(s.substr(i, 2)); return a; }
  function dice(a, b) { var x = bigrams(a), y = bigrams(b); if (!x.length || !y.length) return 0; var n = 0, used = {}; x.forEach(function (g) { var k = y.findIndex(function (h, i) { return h === g && !used[i]; }); if (k >= 0) { used[k] = 1; n++; } }); return 2 * n / (x.length + y.length); }
  function suggest(q) {
    var qn = norm(q); if (!qn) return [];
    return games().map(function (g) { var nm = norm(g.name), s = Math.max(dice(qn, nm), nm.indexOf(qn) >= 0 ? .9 : 0, qn.split(' ').some(function (w) { return w.length > 2 && nm.indexOf(w) >= 0; }) ? .5 : 0); return { g: g, s: s }; })
      .filter(function (x) { return x.s >= .3; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 4).map(function (x) { return x.g; });
  }
  function afterRender(list, nq) {
    renderFavBtn();
    var wall = $('#eh-wall');
    // المفضلة بترتيب المستخدم (بالقائمة أو الجدار؛ لا في عرض الأرفف)
    $$('.lx-mv', wall).forEach(function (n) { n.remove(); });
    if (F.fav && !wall.classList.contains('shelves')) {
      var order = L().pinnedOrder(), tiles = $$('.tile', wall);
      tiles.sort(function (a, b) { return order.indexOf(a.dataset.tag) - order.indexOf(b.dataset.tag); });
      tiles.forEach(function (t, i) {
        t.classList.remove('big'); wall.appendChild(t);
        var mv = document.createElement('div'); mv.className = 'lx-mv';
        mv.innerHTML = '<button type="button" data-mv="-1" aria-label="تقديم ' + esc(t.querySelector('b') ? t.querySelector('b').textContent : '') + '"' + (i === 0 ? ' disabled' : '') + '>▲</button><button type="button" data-mv="1" aria-label="تأخير"' + (i === tiles.length - 1 ? ' disabled' : '') + '>▼</button>';
        t.appendChild(mv);
      });
    }
    var empty = $('#eh-empty'), sg = $('#lx-sugg');
    if (sg) sg.remove();
    if (!list.length) {
      var p = empty.querySelector('p');
      if (F.fav && !L().pinnedOrder().length) { if (p) p.textContent = 'ما أضفت أي لعبة للمفضلة بعد. اضغط ♥ على أي لعبة وتظهر هنا' + (L().loggedIn() ? '.' : ' (على هذا الجهاز، وتنتقل لحسابك عند تسجيل الدخول).'); }
      var s = nq ? suggest($('#eh-q').value) : [];
      if (s.length) {
        var d = document.createElement('div'); d.id = 'lx-sugg'; d.className = 'lx-sugg';
        d.innerHTML = '<span class="lx-note" style="flex-basis:100%;text-align:center">هل تقصد؟</span>' + s.map(function (g) { return '<button type="button" class="lx-btn" data-sug="' + esc(g.name) + '">' + esc(g.name) + '</button>'; }).join('');
        empty.appendChild(d);
      }
    }
  }
  $('#eh-wall').addEventListener('click', function (e) {
    var b = e.target.closest('[data-mv]'); if (!b || b.disabled) return;
    e.stopPropagation(); var tag = b.closest('.tile').dataset.tag;
    L().pinMove(tag, +b.dataset.mv).then(function () { C.rerender(); });
  }, true);
  $('#eh-empty').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sug]'); if (!b) return;
    var q = $('#eh-q'); q.value = b.dataset.sug; q.dispatchEvent(new Event('input', { bubbles: true }));
  });

  /* ---------- المعاينة: حقائق من بيانات اللعبة فقط ---------- */
  function decoratePanel(tag, host) {
    var m = meta(tag), g = C.byTag(tag); if (!host || !m || !g) return;
    var f = [];
    f.push(['طريقة الانضمام', g.cmd ? 'عبر الشات: ' + g.cmd[0] + ' ' + g.cmd[1] : 'عبر الشات']);
    if (m.players) f.push(['أقصى عدد لاعبين', num(m.players.max) + (m.players.def ? ' (الافتراضي ' + num(m.players.def) + ')' : '')]);
    if (m.turnSec != null) f.push([(m.note && m.note.turnSec) || 'الزمن الافتراضي', num(m.turnSec) + ' ثانية']);
    if (m.platforms) f.push(['المنصات المدعومة', m.platforms.map(function (p) { return { tiktok: 'تيك توك', kick: 'كيك', youtube: 'يوتيوب' }[p]; }).join('، ')]);
    f.push(['نوع العرض', m.dim === '3d' ? 'ثلاثي الأبعاد' : 'بحسب اللعبة']);
    if (m.tags && m.tags.length) f.push(['التصنيف', m.tags.map(function (t) { return M.TAGS[t]; }).join('، ')]);
    var el = document.createElement('div'); el.className = 'lx-facts'; el.innerHTML = f.map(function (x) { return '<div><b>' + esc(x[0]) + '</b>' + esc(x[1]) + '</div>'; }).join('');
    var h3 = host.querySelector('h3'); if (h3 && h3.nextElementSibling) h3.nextElementSibling.after(el); else host.appendChild(el);
  }

  /* ---------- آخر الألعاب + المقترحة ---------- */
  function card(g, sub, extraCls) {
    var art = window.EhsHomeArt ? window.EhsHomeArt(g.tag) : '';
    return '<article class="lx-card ' + (extraCls || '') + '" data-tag="' + esc(g.tag) + '"><div class="art" data-lxopen="' + esc(g.tag) + '">' + art + '</div><div class="lb"><b>' + esc(g.name) + '</b><span>' + esc(sub) + '</span></div>' +
      '<div class="acts"><button type="button" class="lx-go" data-lxgo="' + esc(g.tag) + '"' + (g.off ? ' disabled' : '') + '>' + (g.off ? 'صيانة' : 'شغّلها') + '</button><button type="button" class="lx-more" data-lxopen="' + esc(g.tag) + '">التفاصيل</button></div></article>';
  }
  function recs(recent) {
    var all = games(), pins = L().pinnedOrder(), counts = L().counts(), recentTags = recent.map(function (r) { return r.game; });
    var seed = {}; // وزن كل تصنيف من المفضلة وما لُعب فعلاً
    var w = function (tag, k) { var m = meta(tag); if (!m) return; (m.tags || []).forEach(function (t) { seed[t] = (seed[t] || 0) + k; }); };
    pins.forEach(function (t) { w(t, 2); }); recentTags.forEach(function (t) { w(t, 1); }); Object.keys(counts).forEach(function (t) { w(t, Math.min(3, counts[t]) * .3); });
    if (!Object.keys(seed).length) return [];
    var like3d = pins.concat(recentTags).filter(function (t) { return meta(t) && meta(t).dim === '3d'; }).length, likeN = pins.concat(recentTags).length;
    var weak = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (window.EhsAdaptive && EhsAdaptive.tier && EhsAdaptive.tier() === 'low');
    var secs = pins.concat(recentTags).map(function (t) { return meta(t) && meta(t).turnSec; }).filter(function (x) { return x != null; });
    var avgSec = secs.length ? secs.reduce(function (a, b) { return a + b; }, 0) / secs.length : null;
    var out = all.filter(function (g) { var m = meta(g.tag); return m && !m.recOff && !g.off && !g.pinned && recentTags.indexOf(g.tag) < 0 && g.tag.indexOf('gf-') !== 0; }).map(function (g) {
      var m = meta(g.tag), s = 0, why = '';
      (m.tags || []).forEach(function (t) { if (seed[t]) { s += seed[t]; if (!why || seed[t] > (seed[why] || 0)) why = t; } });
      if (m.dim === '3d' && likeN && like3d / likeN >= .5) s += 1;
      if (m.dim === '3d' && weak) s -= 3;
      if (avgSec != null && m.turnSec != null && Math.abs(m.turnSec - avgSec) <= 10) s += .5;
      return { g: g, s: s, why: why };
    }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 6);
    return out.map(function (x) { return { g: x.g, why: 'لأنك تفضّل «' + (M.TAGS[x.why] || 'ألعاب مشابهة') + '»' }; });
  }
  function renderRows() {
    var showRows = !F.fav && !C.st.q && C.st.cat === 'all', html = '';
    if (!showRows) { holder.innerHTML = ''; return; }
    var recent = L().recent(8).map(function (r) { var g = C.byTag(r.game); return g ? { g: g, at: r.at } : null; }).filter(Boolean);
    if (recent.length) html += '<section class="lx-row" aria-label="ألعابك الأخيرة"><h3>ألعابك الأخيرة <small>الألعاب التي أُكمل فيها راوند فعلاً، لا مجرد فتح الصفحة</small></h3><div class="lx-strip">' + recent.map(function (r) { return card(r.g, ago(r.at)); }).join('') + '</div></section>';
    var off = L().recsOff();
    if (!off) {
      var rc = recs(L().recent(8));
      if (rc.length) html += '<section class="lx-row" aria-label="مقترحة لك"><h3>مقترحة لك <small>من مفضلتك وما لعبته فقط</small> <button type="button" class="lx-link" id="lx-recoff">إيقاف التوصيات المخصصة</button></h3><div class="lx-strip">' + rc.map(function (r) { return card(r.g, r.why); }).join('') + '</div></section>';
    } else html += '<section class="lx-row"><span class="lx-note">التوصيات المخصصة متوقفة. </span><button type="button" class="lx-link" id="lx-recon">تشغيلها</button></section>';
    holder.innerHTML = html;
  }
  holder.addEventListener('click', function (e) {
    var go = e.target.closest('[data-lxgo]'), op = e.target.closest('[data-lxopen]');
    if (go) C.launch(go.dataset.lxgo); else if (op) C.open(op.dataset.lxopen, op);
    else if (e.target.id === 'lx-recoff' || e.target.id === 'lx-recon') {
      var pr = L().setRecsOff && L().setRecsOff(e.target.id === 'lx-recoff'); (pr && pr.then ? pr : Promise.resolve()).then(renderRows);
    }
  });

  window.EhsLibPlus = { afterRender: function (list, nq) { afterRender(list, nq); renderRows(); }, decoratePanel: decoratePanel, state: function () { return JSON.parse(JSON.stringify(F)); }, suggest: suggest };
  window.addEventListener('ehs-lib-mine', renderRows);
  var mine = function () { try { var r = L().ensureMine && L().ensureMine(); if (r && r.catch) r.catch(function () {}); } catch (e) {} };
  mine(); window.addEventListener('fb-ready', mine); document.addEventListener('visibilitychange', function () { if (!document.hidden) mine(); });
  C.sync(); // يعيد بناء نص البحث بالكلمات الإضافية ثم يرسم
  renderFavBtn(); renderRows();
})();
