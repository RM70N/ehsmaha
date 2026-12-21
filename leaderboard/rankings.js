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

  var tools = document.getElementById('rk-tools'), meBar = document.getElementById('rk-me'), rateBox = document.getElementById('rk-rate'), more = document.getElementById('rk-more');
  if (!tools || !meBar || !rateBox || !more) return;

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
    if (S.view === 'rate') { if (!S.rate && S.rateState !== 'loading') loadRate(); var re = S.rate ? rateEntries() : []; renderState(); rateNote(); return re; }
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
    var list = S.view === 'rate' ? (S.rateList || []) : S.ranked, me = Core.ownRank(list, selfHandles()), bar = document.getElementById('rk-me');
    var logged = !!(window.EhsLib && window.EhsLib.loggedIn && window.EhsLib.loggedIn());
    if (!list.length && S.view !== 'rate') { bar.hidden = true; }
    else if (S.view === 'rate' && S.rateState !== 'ok') { bar.hidden = true; }
    else if (!list.length) { bar.hidden = true; }
    else if (!me) { bar.hidden = false; bar.className = 'me guest'; bar.textContent = logged ? 'لم تظهر في هذا التصنيف بعد' : 'سجّل دخولك لترى ترتيبك'; }
    else {
      var ent = list.filter(function (e) { return e[0] === me.key; })[0], v = ent && ent[1], nm = String((v && v.nickname) || me.key), val = v && v.val != null ? v.val : me.wins;
      bar.hidden = false; bar.className = 'me';
      bar.innerHTML = '<div class="me-k"><small>ترتيبك</small><b>' + ar(me.rank) + '</b></div><div class="rav" style="width:56px" data-key="' + esc(me.key) + '"><span class="av" style="--ah:' + hue(nm) + '"><b>' + esc(nm.trim().charAt(0).toUpperCase() || '؟') + '</b></span></div><div class="me-t"><b>' + esc(nm) + '</b><span>من ' + ar(me.of) + ' في هذا التصنيف</span></div><div class="me-v"><b>' + ar(val) + ((v && v.suffix) || '') + '</b><span>' + esc((v && v.sub) || 'نقطة') + '</span></div>';
    }
    more.hidden = !(S.total > S.shown);
    rateBox.hidden = S.view !== 'rate' || (S.rateState === 'ok' && S.rateList && S.rateList.length > 0);
    var g = document.getElementById('rk-game'), can = S.period === 'all' && S.view === 'points' && (S.cfg.views || {}).game !== false, hint = document.getElementById('gameHint');
    if (g) g.disabled = !can; if (hint) hint.textContent = can ? '' : 'تحديد اللعبة متاح للتصنيف العام (الكل · النقاط) فقط.';
  }
  var hue = function (nm) { var h = 0; for (var i = 0; i < nm.length; i++) h = (h * 31 + nm.charCodeAt(i)) % 360; return 255 + (h % 70) - 20; };

  /* ---------- نسبة الفوز ---------- */
  function loadRate() {
    var f = F(); S.rateState = 'loading'; renderState();
    return f.getDocs(f.query(f.collection(f.db, 'playerStats'), f.orderBy('wins', 'desc'), f.limit(200))).then(function (sn) {
      var rows = []; sn.forEach(function (d) { var v = d.data() || {}; rows.push({ key: d.id, wins: v.wins, rounds: v.rounds }); });
      S.rate = Core.rateBoard(rows.filter(function (r) { return !(S.cfg.hidden || []).some(function (h) { return Core.normHandle(h) === Core.normHandle(r.key); }); }), S.cfg.minRounds || 20); S.rateState = 'ok';
    }).catch(function () { S.rateState = 'err'; }).then(function () { renderScorePanel(scoreFilterStreamer); });
  }
  /* مدخلات الرسم: نفس بنية scoreBuildRanking مع val/suffix/sub لنسبة الفوز */
  function rateEntries() {
    var q = S.q, all = (S.rate || []).map(function (r) { return [r.key, { nickname: '@' + Core.normHandle(r.key), wins: r.wins, rank: r.rank, val: Math.round(r.rate * 100), suffix: '٪', sub: ar(r.wins) + ' انتصار / ' + ar(r.rounds) + ' جولة' }]; });
    S.rateList = all;
    var found = q ? all.filter(function (e) { return Core.normHandle(e[0]).indexOf(Core.normHandle(q)) >= 0; }) : all; S.total = found.length;
    return found.slice(0, S.shown);
  }
  function rateNote() {
    var min = S.cfg.minRounds || 20, h = '';
    if (S.rateState === 'loading') h = '<div class="empty"><b>جاري التحميل…</b></div>';
    else if (S.rateState === 'err') h = '<div class="empty"><b>تعذّر تحميل نسبة الفوز.</b><span>أعد المحاولة لاحقاً.</span></div>';
    else if (!S.rate || !S.rate.length) h = '<div class="empty"><b>لا يوجد لاعبون بلغوا ' + ar(min) + ' جولة بعد.</b><span>يظهر هنا الترتيب حين تتوفر بيانات كافية.</span></div>';
    rateBox.innerHTML = h;
  }

  /* ---------- الواجهة ---------- */
  function paintTools() {
    var P = S.cfg.periods || {}, V = S.cfg.views || {}; var chips = [['all', 'الكل'], P.week !== false ? ['w', 'هذا الأسبوع'] : null, P.week !== false ? ['wp', 'الأسبوع الماضي'] : null, P.month !== false ? ['m', 'هذا الشهر'] : null, P.month !== false ? ['mp', 'الشهر الماضي'] : null].filter(Boolean);
    var games = V.game !== false ? Core.gamesIn(scoreLoad()) : [];
    tools.innerHTML = '<div class="rb rb-period"><span class="rl">الفترة</span><div class="chips" data-g="period" role="group" aria-label="الفترة">' + chips.map(function (c) { return '<button type="button" data-p="' + c[0] + '" aria-pressed="' + (S.period === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="rb rb-view"><span class="rl">التصنيف حسب</span><div class="seg2" data-g="view" role="group" aria-label="نوع التصنيف"><button type="button" data-v="points" aria-pressed="' + (S.view === 'points') + '">النقاط</button>' + (V.rate !== false ? '<button type="button" data-v="rate" aria-pressed="' + (S.view === 'rate') + '">نسبة الفوز</button>' : '') + '</div></div>' +
      '<div class="rb rb-game"><span class="rl">اللعبة</span><div class="sel"><select id="rk-game" aria-label="اللعبة"><option value="">كل الألعاب</option>' + games.map(function (g) { return '<option value="' + esc(g) + '"' + (g === S.game ? ' selected' : '') + '>' + esc(gameName(g)) + '</option>'; }).join('') + '</select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></div><small id="gameHint"></small></div>' +
      '<div class="rb rb-q"><span class="rl">بحث</span><label class="srch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500"/><path d="m20 20-4-4"/></svg><input id="rk-q" type="search" placeholder="ابحث عن لاعب" value="' + esc(S.q) + '" aria-label="ابحث عن لاعب" autocomplete="off"></label></div>' +
      '<details class="how"><summary>كيف يُحتسب الترتيب؟</summary><ul><li>الترتيب بالنقاط: كل فوز يُسجَّل بالنقاط المعتمدة في اللعبة (نظام النقاط لم يتغير).</li><li>التعادل: الأعلى نقاطاً ثم الاسم أبجدياً؛ المتعادلون يشتركون في الرتبة نفسها.</li><li>الأسبوع من الأحد 00:00، والشهر من اليوم الأول 00:00، بتوقيت السعودية.</li><li>الأسبوعي والشهري = نقاطك الآن − نقاطك عند أول لقطة للفترة؛ لذلك لا يتوفر ترتيب لفترات سبقت تفعيل التصنيفات، وتحديد اللعبة متاح للتصنيف العام فقط.</li><li>نسبة الفوز تُحسب من تفعيل العدّاد وبحد أدنى للجولات.</li><li>يقدر المالك إخفاء حساب من التصنيفات عند الاشتباه (لا يغيّر نقاط أحد).</li></ul></details>';
    renderState();
  }
  var gameName = function (tag) { try { return (window.gamesInfoByTag && gamesInfoByTag(tag).name) || tag; } catch (e) { return tag; } };
  function refresh(reset) { if (reset) S.shown = PAGE; paintTools(); renderScorePanel(scoreFilterStreamer); }
  tools.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) { S.period = b.dataset.p; S.game = ''; S.view = 'points'; refresh(true); ensurePeriod(S.period).then(function () { refresh(false); }); }
    else if (b.dataset.v) { S.view = b.dataset.v; refresh(true); }
  });
  tools.addEventListener('change', function (e) { if (e.target.id === 'rk-game') { S.game = e.target.value; refresh(true); } });
  var qT; tools.addEventListener('input', function (e) { if (e.target.id !== 'rk-q') return; clearTimeout(qT); var v = e.target.value; qT = setTimeout(function () { S.q = v; S.shown = PAGE; renderScorePanel(scoreFilterStreamer); }, 200); });
  more.addEventListener('click', function () { S.shown += PAGE; renderScorePanel(scoreFilterStreamer); });

  /* ---------- صور اللاعبين والإطارات للأوائل فقط (قراءة levels مرة لكل لاعب) ---------- */
  var av = {};
  function decorate() {
    var f = F(); if (!f) return;
    var nodes = Array.prototype.slice.call(page.querySelectorAll('.gate[data-key] .gav .av, .row[data-key] .rav .av')).slice(0, 12);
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
