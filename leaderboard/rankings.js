/* مركز التصنيفات (يُحمَّل كسولاً عند فتح لوحة الفائزين). يعمل فوق اللوحة الحالية ولا يغيّر نظام النقاط:
   فترات (أسبوعي/شهري/الماضي) بلقطات أساس، تصنيف حسب اللعبة، نسبة الفوز، بحث، ترتيبي، تحميل تدريجي، وآلية الاحتساب.
   يعيد استعمال scoreBuildRanking (دمج الأسماء/المعرّفات) ورسم الشرف lbRenderRanking، فيبقى التصميم والمنطق كما هما. */
(function () {
  'use strict';
  var Core = window.EhsRankCore, page = document.getElementById('pg-leaderboard');
  if (!Core || !page || window.EhsRank) return;
  var ar = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var F = function () { return window.__fb; };
  var S = { period: 'all', game: '', view: 'points', q: '', shown: 50, cfg: { periods: { week: true, month: true }, views: { rate: true, game: true }, minRounds: 20, hidden: [] }, base: {}, baseState: {}, ranked: [], rate: null, rateState: '', cache: {}, ready: false };
  var PAGE = 50;

  var css = document.createElement('style');
  css.textContent = [
    '#pg-leaderboard .rk-tools{display:grid;gap:10px;margin:0 0 14px}',
    '#pg-leaderboard .rk-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}',
    '#pg-leaderboard .rk-chip{min-height:40px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--s1);color:var(--mut);font-weight:700;font-size:14px;transition:background-color .18s,color .18s,transform .12s}',
    '#pg-leaderboard .rk-chip:hover{color:var(--tx);background:var(--s2)}#pg-leaderboard .rk-chip:active{transform:scale(.97)}',
    '#pg-leaderboard .rk-chip[aria-pressed=true]{background:var(--v);border-color:var(--v);color:#fff}',
    '#pg-leaderboard .rk-chip[disabled]{opacity:.4;cursor:default}',
    '#pg-leaderboard .rk-in{min-height:40px;padding:0 12px;border-radius:12px;border:1px solid var(--line);background:var(--s1);color:var(--tx);font:inherit;min-width:0}',
    '#pg-leaderboard .rk-note{font-size:13px;color:var(--mut);line-height:1.8}',
    '#pg-leaderboard .rk-me{padding:12px 16px;border-radius:14px;background:rgba(124,58,237,.14);border:1px solid rgba(167,139,250,.35);font-weight:700}',
    '#pg-leaderboard .rk-info{padding:12px 16px;border-radius:14px;background:var(--s1);border:1px solid var(--line)}',
    '#pg-leaderboard .rk-info summary{cursor:pointer;font-weight:700;min-height:32px;display:flex;align-items:center}',
    '#pg-leaderboard .rk-info ul{margin:8px 0 0;padding-inline-start:20px}',
    '#pg-leaderboard .rk-more{display:block;margin:16px auto 0;min-height:44px;padding:0 24px;border-radius:12px;background:var(--tx);color:#1b0b3a;font-weight:700}',
    '#pg-leaderboard .rk-rate{display:grid;gap:8px;margin-top:8px}',
    '#pg-leaderboard .rk-rrow{display:grid;grid-template-columns:48px 1fr auto auto;gap:12px;align-items:center;padding:12px 16px;border-radius:14px;background:var(--s1);border:1px solid var(--line)}',
    '#pg-leaderboard .rk-rrow b{font-variant-numeric:tabular-nums}',
    '#pg-leaderboard .rk-img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}',
    '@media (prefers-reduced-motion:reduce){#pg-leaderboard .rk-chip{transition:none}}'
  ].join('\n');
  document.head.appendChild(css);

  var tools = document.createElement('div'); tools.className = 'rk-tools'; tools.id = 'rk-tools';
  var anchor = page.querySelector('.ch-tools'); anchor.parentNode.insertBefore(tools, anchor.nextSibling);
  var meBar = document.createElement('div'); meBar.id = 'rk-me'; meBar.hidden = true; meBar.className = 'rk-me';
  var rateBox = document.createElement('div'); rateBox.id = 'rk-rate'; rateBox.className = 'rk-rate'; rateBox.hidden = true;
  var more = document.createElement('button'); more.type = 'button'; more.className = 'rk-more'; more.id = 'rk-more'; more.hidden = true; more.textContent = 'عرض المزيد';
  var list = document.getElementById('lb-list'); list.parentNode.insertBefore(meBar, document.getElementById('lb-podium')); list.parentNode.insertBefore(rateBox, list.nextSibling); list.parentNode.insertBefore(more, rateBox);

  var now = function () { return Date.now(); };
  var pids = function () { var cw = Core.periodId('w', now()), cm = Core.periodId('m', now()); return { w: cw, wp: Core.prevPeriodId(cw), m: cm, mp: Core.prevPeriodId(cm) }; };
  var selfHandles = function () { try { return typeof framesSelfKeys === 'function' ? framesSelfKeys() : []; } catch (e) { return []; } };
  var fmtT = function (ms) { try { return new Date(ms).toLocaleString('ar-SA-u-ca-gregory', { timeZone: 'Asia/Riyadh', dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return new Date(ms).toISOString(); } };

  /* ---------- لقطات الأساس ---------- */
  function readSet(pid) {
    var f = F(); if (!f) return Promise.resolve(null);
    if (S.cache[pid]) return Promise.resolve(S.cache[pid]);
    return f.getDocs(f.query(f.collection(f.db, 'leaderboardBaselines'), f.where('pid', '==', pid))).then(function (sn) {
      var map = {}, meta = null; sn.forEach(function (d) { var v = d.data() || {}; if (v.streamer === '@meta') meta = v; else map[v.streamer] = { wins: v.wins || {} }; });
      var r = meta ? { map: map, takenAt: meta.takenAt && meta.takenAt.toMillis ? meta.takenAt.toMillis() : 0 } : { map: null };
      if (r.map) S.cache[pid] = r; return r;
    });
  }
  /* تؤخذ من بيانات leaderboards الحية (قراءة جديدة) ثم تُكتب لقطات الستريمرات، وآخراً مستند العلامة (يدل على اكتمالها) */
  function createSet(pid) {
    var f = F(); if (!f) return Promise.resolve(false);
    return f.getDocs(f.collection(f.db, 'leaderboards')).then(function (sn) {
      var db = {}; sn.forEach(function (d) { db[d.id] = d.data() || {}; });
      var docs = Core.snapshotDocs(db, pid);
      return Promise.all(docs.map(function (d) { return f.setDoc(f.doc(f.db, 'leaderboardBaselines', d.id), Object.assign({ takenAt: f.serverTimestamp() }, d.data)).catch(function () {}); }));
    }).then(function () {
      return f.setDoc(f.doc(f.db, 'leaderboardBaselines', Core.docId(pid, '@meta')), { pid: pid, kind: pid[0], streamer: '@meta', wins: {}, n: 0, takenAt: f.serverTimestamp() }).then(function () { return true; }, function () { return false; });
    }).catch(function () { return false; });
  }
  function ensureSet(pid, create) {
    S.baseState[pid] = 'loading';
    return readSet(pid).then(function (r) {
      if (r && r.map) { S.base[pid] = r; S.baseState[pid] = 'ok'; return r; }
      if (!create) { S.baseState[pid] = 'none'; return null; }
      return createSet(pid).then(function () { delete S.cache[pid]; return readSet(pid); }).then(function (r2) { if (r2 && r2.map) { S.base[pid] = r2; S.baseState[pid] = 'ok'; return r2; } S.baseState[pid] = 'none'; return null; });
    }).catch(function () { S.baseState[pid] = 'err'; return null; });
  }
  function ensurePeriod(p) {
    var P = pids();
    if (p === 'w') return ensureSet(P.w, true); if (p === 'm') return ensureSet(P.m, true);
    if (p === 'wp') return Promise.all([ensureSet(P.w, true), ensureSet(P.wp, false)]);
    if (p === 'mp') return Promise.all([ensureSet(P.m, true), ensureSet(P.mp, false)]);
    return Promise.resolve();
  }

  /* ---------- القائمة ---------- */
  function build(filter) {
    var db = scoreLoad(), P = pids(), p = S.period, label = '';
    if (S.game) db = Core.gameDb(db, S.game);
    else if (p === 'w' || p === 'm') { var b = S.base[P[p]]; if (!b) return null; db = Core.adjustDb(db, b.map); label = b.takenAt; }
    else if (p === 'wp' || p === 'mp') { var cur = S.base[P[p === 'wp' ? 'w' : 'm']], prev = S.base[P[p]]; if (!cur || !prev) return null; db = Core.pastDb(db, cur.map, prev.map); label = prev.takenAt; }
    S.since = label;
    return scoreBuildRanking(filter, db);
  }
  window.EhsRankHook = function (filter) {
    S.ready = true;
    if (S.view === 'rate') return [];
    var raw = build(filter);
    if (raw === null) { S.ranked = []; renderState(); return []; }
    S.ranked = Core.rank(raw, S.cfg.hidden || []);
    var found = Core.search(S.ranked, S.q); S.total = found.length;
    renderState();
    return found.slice(0, S.shown);
  };
  function renderState() {
    var inP = S.period !== 'all' && !S.game, st = S.baseState, P = pids(), msg = '';
    if (inP) {
      var key = P[S.period === 'wp' ? 'wp' : S.period === 'mp' ? 'mp' : S.period];
      if (st[key] === 'loading' || (S.period === 'wp' && st[P.w] === 'loading') || (S.period === 'mp' && st[P.m] === 'loading')) msg = 'جاري تحميل لقطة الفترة…';
      else if (S.period.length === 2 && (st[P[S.period]] === 'none' || !S.base[P[S.period]])) msg = 'لا توجد لقطة للفترة الماضية: لم يُفتح التصنيف فيها (لا نختلق ترتيباً لم يُسجَّل).';
      else if (S.since) msg = 'تُحتسب النقاط منذ ' + fmtT(S.since) + ' (وقت أول لقطة للفترة).';
    }
    var el = document.getElementById('rk-sub'); if (el) el.textContent = msg;
    var me = Core.ownRank(S.ranked, selfHandles()), bar = document.getElementById('rk-me');
    if (S.view === 'rate') { bar.hidden = true; } else if (!S.ranked.length) { bar.hidden = true; } else {
      bar.hidden = false; bar.textContent = me ? 'ترتيبك: ' + ar(me.rank) + ' من ' + ar(me.of) + ' — ' + ar(me.wins) + ' نقطة' : (window.EhsLib && window.EhsLib.loggedIn() ? 'لم تظهر في هذا التصنيف بعد' : 'سجّل دخولك لترى ترتيبك');
    }
    more.hidden = S.view === 'rate' || !(S.total > S.shown);
    document.getElementById('lb-podium').hidden = S.view === 'rate'; document.getElementById('lb-list').hidden = S.view === 'rate'; rateBox.hidden = S.view !== 'rate';
  }

  /* ---------- نسبة الفوز ---------- */
  function loadRate() {
    var f = F(); S.rateState = 'loading'; paintRate();
    return f.getDocs(f.query(f.collection(f.db, 'playerStats'), f.orderBy('wins', 'desc'), f.limit(200))).then(function (sn) {
      var rows = []; sn.forEach(function (d) { var v = d.data() || {}; rows.push({ key: d.id, wins: v.wins, rounds: v.rounds }); });
      S.rate = Core.rateBoard(rows.filter(function (r) { return !(S.cfg.hidden || []).some(function (h) { return Core.normHandle(h) === Core.normHandle(r.key); }); }), S.cfg.minRounds || 20); S.rateState = 'ok';
    }).catch(function () { S.rateState = 'err'; }).then(paintRate);
  }
  function paintRate() {
    var min = S.cfg.minRounds || 20, h = '<p class="rk-note">نسبة الفوز = الانتصارات ÷ الجولات، وتُحسب من تفعيل العدّاد فقط، وبحد أدنى ' + ar(min) + ' جولة، ومن أصحاب أعلى 200 انتصاراً.</p>';
    if (S.rateState === 'loading') h += '<p class="rk-note">جاري التحميل…</p>';
    else if (S.rateState === 'err') h += '<p class="rk-note">تعذّر تحميل نسبة الفوز. أعد المحاولة لاحقاً.</p>';
    else if (!S.rate || !S.rate.length) h += '<div class="eh-state"><p>لا يوجد لاعبون بلغوا ' + ar(min) + ' جولة بعد.</p><p class="rk-note">يظهر هنا الترتيب حين تتوفر بيانات كافية.</p></div>';
    else { var q = S.q; var rows = S.rate.filter(function (r) { return !q || Core.normHandle(r.key).indexOf(Core.normHandle(q)) >= 0; }); h += rows.slice(0, S.shown).map(function (r) { return '<div class="rk-rrow" data-key="' + esc(r.key) + '"><b>' + ar(r.rank) + '</b><span>@' + esc(Core.normHandle(r.key)) + '</span><span>' + ar(r.wins) + ' انتصار / ' + ar(r.rounds) + ' جولة</span><b>' + ar(Math.round(r.rate * 100)) + '٪</b></div>'; }).join(''); }
    rateBox.innerHTML = h;
  }

  /* ---------- الواجهة ---------- */
  function paintTools() {
    var P = S.cfg.periods || {}, V = S.cfg.views || {}; var chips = [['all', 'الكل'], P.week !== false ? ['w', 'هذا الأسبوع'] : null, P.week !== false ? ['wp', 'الأسبوع الماضي'] : null, P.month !== false ? ['m', 'هذا الشهر'] : null, P.month !== false ? ['mp', 'الشهر الماضي'] : null].filter(Boolean);
    var games = S.period === 'all' && V.game !== false ? Core.gamesIn(scoreLoad()) : [];
    tools.innerHTML = '<div class="rk-row" role="group" aria-label="الفترة">' + chips.map(function (c) { return '<button type="button" class="rk-chip" data-p="' + c[0] + '" aria-pressed="' + (S.period === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      '<div class="rk-row"><button type="button" class="rk-chip" data-v="points" aria-pressed="' + (S.view === 'points') + '">النقاط</button>' + (V.rate !== false ? '<button type="button" class="rk-chip" data-v="rate" aria-pressed="' + (S.view === 'rate') + '">نسبة الفوز</button>' : '') +
      (games.length && S.view === 'points' ? '<select class="rk-in" id="rk-game" aria-label="اللعبة"><option value="">كل الألعاب</option>' + games.map(function (g) { return '<option value="' + esc(g) + '"' + (g === S.game ? ' selected' : '') + '>' + esc(gameName(g)) + '</option>'; }).join('') + '</select>' : '') +
      '<input class="rk-in" id="rk-q" type="search" placeholder="ابحث عن لاعب" value="' + esc(S.q) + '" aria-label="ابحث عن لاعب" style="flex:1;min-width:160px"></div>' +
      '<p class="rk-note" id="rk-sub" aria-live="polite"></p>' +
      '<details class="rk-info"><summary>كيف يُحتسب الترتيب؟</summary><ul class="rk-note"><li>الترتيب بالنقاط: كل فوز يُسجَّل بالنقاط المعتمدة في اللعبة (نظام النقاط لم يتغير).</li><li>التعادل: الأعلى نقاطاً ثم الاسم أبجدياً؛ المتعادلون يشتركون في الرتبة نفسها.</li><li>الأسبوع من الأحد 00:00، والشهر من اليوم الأول 00:00، بتوقيت السعودية.</li><li>الأسبوعي والشهري = نقاطك الآن − نقاطك عند أول لقطة للفترة؛ لذلك لا يتوفر ترتيب لفترات سبقت تفعيل التصنيفات، وتحديد اللعبة متاح للتصنيف العام فقط.</li><li>نسبة الفوز تُحسب من تفعيل العدّاد وبحد أدنى للجولات.</li><li>يقدر المالك إخفاء حساب من التصنيفات عند الاشتباه (لا يغيّر نقاط أحد).</li></ul></details>';
    renderState();
  }
  var gameName = function (tag) { try { return (window.gamesInfoByTag && gamesInfoByTag(tag).name) || tag; } catch (e) { return tag; } };
  function refresh(reset) { if (reset) S.shown = PAGE; paintTools(); if (S.view === 'rate') { if (!S.rate && S.rateState !== 'loading') loadRate(); else paintRate(); renderState(); return; } renderScorePanel(scoreFilterStreamer); }
  tools.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) { S.period = b.dataset.p; S.game = ''; S.view = 'points'; refresh(true); ensurePeriod(S.period).then(function () { refresh(false); }); }
    else if (b.dataset.v) { S.view = b.dataset.v; refresh(true); }
  });
  tools.addEventListener('change', function (e) { if (e.target.id === 'rk-game') { S.game = e.target.value; refresh(true); } });
  var qT; tools.addEventListener('input', function (e) { if (e.target.id !== 'rk-q') return; clearTimeout(qT); var v = e.target.value; qT = setTimeout(function () { S.q = v; S.shown = PAGE; if (S.view === 'rate') paintRate(); else renderScorePanel(scoreFilterStreamer); }, 200); });
  more.addEventListener('click', function () { S.shown += PAGE; if (S.view === 'rate') paintRate(); else renderScorePanel(scoreFilterStreamer); });

  /* ---------- صور اللاعبين والإطارات للأوائل فقط (قراءة levels مرة لكل لاعب) ---------- */
  var av = {};
  function decorate() {
    var f = F(); if (!f || S.view === 'rate') return;
    var nodes = Array.prototype.slice.call(page.querySelectorAll('.lb-pod[data-key] .pd-av, .lb-row[data-key] .lb-av')).slice(0, 12);
    nodes.forEach(function (n) {
      var holder = n.closest('[data-key]'), key = holder && holder.dataset.key, lk = typeof levelsKey === 'function' ? levelsKey(key) : key; if (!lk || n.dataset.rk === lk) return; n.dataset.rk = lk;
      var apply = function (d) { if (!d) return; if (d.avatar && /^https:\/\//.test(d.avatar) && !n.querySelector('.rk-img')) { var img = document.createElement('img'); img.className = 'rk-img'; img.alt = ''; img.referrerPolicy = 'no-referrer'; img.src = d.avatar; img.onerror = function () { img.remove(); }; n.insertBefore(img, n.firstChild); } if (d.activeFrame && typeof framesApplyToChip === 'function') { try { framesApplyToChip(n, key, 56); } catch (e) {} } };
      if (av[lk] !== undefined) return apply(av[lk]);
      f.getDoc(f.doc(f.db, 'levels', lk)).then(function (s) { av[lk] = s && s.exists && s.exists() ? (s.data() || null) : null; apply(av[lk]); }).catch(function () { av[lk] = null; });
    });
  }
  window.EhsRankAfter = decorate;

  function loadCfg() {
    var f = F(); if (!f) return Promise.resolve();
    return f.getDoc(f.doc(f.db, 'config', 'rankings')).then(function (s) { if (s && s.exists && s.exists()) { var c = s.data() || {}; S.cfg = Object.assign({}, S.cfg, c, { periods: Object.assign({}, S.cfg.periods, c.periods), views: Object.assign({}, S.cfg.views, c.views), hidden: Array.isArray(c.hidden) ? c.hidden : [] }); } }).catch(function () {});
  }
  window.EhsRank = { state: S, onOpen: function () { S.q = ''; S.shown = PAGE; paintTools(); }, refresh: refresh };
  loadCfg().then(function () { paintTools(); if (typeof renderScorePanel === 'function') renderScorePanel(scoreFilterStreamer); });
})();
