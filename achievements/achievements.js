/* صفحة الإنجازات (تُحمَّل عند فتح /achievements فقط). تعتمد على shared/achievements.js وach-claim.js.
   كل ما يُعرض حقيقي: التقدم من مستنداتك المخزّنة، والمكتسب من userAchievements، والتعريفات من achievementDefs (+ الافتراضية). */
(function () {
  'use strict';
  var Ach = window.EhsAchievements, Claim = window.EhsAchClaim, host = document.getElementById('pg-achievements');
  if (!Ach || !Claim || !host || window.EhsAchUI) return;
  var ar = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var S = { cat: 'all', st: null, defs: [], loading: false, err: '' };
  var DATE = function (ms) { try { return new Date(ms).toLocaleDateString('ar-SA-u-ca-gregory', { timeZone: 'Asia/Riyadh', year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return new Date(ms).toISOString().slice(0, 10); } };
  var tsMs = function (t) { try { return t && t.toMillis ? t.toMillis() : (t && t.seconds ? t.seconds * 1000 : Number(t) || 0); } catch (e) { return 0; } };
  var condText = function (d) { var t = d.cond.type; return t === 'admin' ? 'يمنحه فريق احسمها' : ({ level: 'الوصول إلى مستوى ', rounds: 'لعب راوندات: ', games: 'لعب ألعاب مختلفة: ', frames: 'امتلاك إطارات: ', wins: 'تحقيق انتصارات: ', solowins: 'انتصارات في الألعاب الفردية: ' }[t] || '') + ar(d.cond.n); };

  host.className = 'page eh-progression';
  host.innerHTML = '<div class="eh-wrap"><button type="button" class="eh-back" onclick="achievementsBack()"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>رجوع</button>' +
    '<header class="ac-hero"><h1>الإنجازات</h1><p id="ac-sum">—</p></header><div class="ac-cats" id="ac-cats" role="group" aria-label="التصنيف"></div><div id="ac-body" aria-live="polite"></div></div>';

  function ready(defs, st) { // تجهيز بطاقات العرض
    return defs.map(function (d) {
      var e = st.S.earned[d.id], bestK = Claim.bestKey(d, st.S), prog = d.cond.type === 'admin' ? { manual: true, pct: null, cur: null, n: null, done: false } : Ach.progress(d, st.S.byKey[bestK] || {});
      return { d: d, e: e, at: e ? tsMs(e.at) : 0, prog: prog };
    });
  }
  function icon(d) { return '<svg class="ac-ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#pf-' + esc(d.icon) + '"/></svg>'; }
  function card(x, i, equipped) {
    var d = x.d, st = x.e ? 'done' : (x.prog.manual ? 'admin' : (x.prog.pct > 0 ? 'prog' : 'open'));
    var h = '<article class="ac-card ' + st + '" style="--i:' + i + '" data-id="' + esc(d.id) + '"><div class="ac-badge">' + icon(d) + '</div><div class="ac-main"><h3>' + esc(d.name) + (d.active === false ? ' <small class="ac-off">معطّل حالياً</small>' : '') + '</h3><p>' + esc(d.desc) + '</p><p class="ac-cond">' + esc(condText(d)) + '</p>';
    if (x.e) h += '<p class="ac-date">سُجّل في ' + esc(DATE(x.at || Date.now())) + (x.e.src === 'admin' ? ' · منح من فريق احسمها' : '') + '</p>';
    else if (!x.prog.manual) h += '<div class="ac-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + x.prog.n + '" aria-valuenow="' + Math.min(x.prog.cur, x.prog.n) + '"><i data-w="' + x.prog.pct + '"></i></div><p class="ac-num">' + ar(Math.min(x.prog.cur, x.prog.n)) + ' من ' + ar(x.prog.n) + '</p>';
    if (d.reward && d.reward.type === 'title') {
      h += '<p class="ac-rw">المكافأة: لقب «' + esc(d.reward.text) + '»' + (x.e ? (equipped === d.id ? ' <button type="button" class="ac-btn on" data-eq="">ألغِ اللقب</button>' : ' <button type="button" class="ac-btn" data-eq="' + esc(d.id) + '">اجعله لقبي</button>') : '') + '</p>';
    }
    return h + '</div></article>';
  }
  function render() {
    var body = document.getElementById('ac-body'), cats = document.getElementById('ac-cats'), sum = document.getElementById('ac-sum');
    if (S.loading) { body.innerHTML = '<div class="ac-load">جاري تحميل إنجازاتك…</div>'; return; }
    if (S.err) { body.innerHTML = '<div class="eh-state"><p>' + esc(S.err) + '</p><button type="button" class="ac-btn" id="ac-retry">إعادة المحاولة</button></div>'; return; }
    var st = S.st; if (!st || !st.S) { body.innerHTML = '<div class="eh-state"><p>سجّل دخولك لعرض إنجازاتك.</p></div>'; return; }
    var seeded = S.defs.some(function (d) { return d.seeded; });
    /* بعد التفعيل نعرض المُفعَّل فقط (لا نعرض ما لا يمكن تسجيله)؛ قبله نعرض الافتراضيات كتقدّم معلوماتي مع اللافتة */
    var shown = seeded ? S.defs.filter(function (d) { return d.seeded; }) : S.defs;
    var all = ready(shown, st).filter(function (x) { return x.e || x.d.active !== false; });
    var done = all.filter(function (x) { return x.e; }).length;
    sum.textContent = ar(done) + ' من ' + ar(all.length) + ' إنجاز مسجَّل';
    var present = Ach.CATS.filter(function (c) { return all.some(function (x) { return x.d.cat === c.id; }); });
    cats.innerHTML = [{ id: 'all', name: 'الكل' }].concat(present).map(function (c) { return '<button type="button" class="ac-cat" data-cat="' + c.id + '" aria-pressed="' + (S.cat === c.id) + '">' + esc(c.name) + '</button>'; }).join('');
    var list = all.filter(function (x) { return S.cat === 'all' || x.d.cat === S.cat; });
    var equipped = (st.S.user.activeTitle || {}).id || '';
    var grp = [['مكتملة', list.filter(function (x) { return x.e; })], ['قيد التقدم', list.filter(function (x) { return !x.e && !x.prog.manual && x.prog.pct > 0; })], ['متاحة', list.filter(function (x) { return !x.e && (x.prog.manual || x.prog.pct === 0); })]];
    var h = seeded ? '' : '<div class="ac-banner">لم يفعّل فريق احسمها تسجيل الإنجازات بعد. تقدّمك أدناه حقيقي، وسيُسجَّل ما حققته عند التفعيل.</div>';
    var n = 0;
    grp.forEach(function (g) { if (g[1].length) h += '<section class="ac-grp"><h2>' + g[0] + ' <small>' + ar(g[1].length) + '</small></h2><div class="ac-grid">' + g[1].map(function (x) { return card(x, n++, equipped); }).join('') + '</div></section>'; });
    if (!list.length) h += '<div class="eh-state"><p>لا إنجازات في هذا التصنيف.</p></div>';
    body.innerHTML = h;
    requestAnimationFrame(function () { requestAnimationFrame(function () { body.querySelectorAll('.ac-bar i').forEach(function (e) { e.style.width = e.dataset.w + '%'; }); }); });
  }
  function open() {
    S.loading = true; S.err = ''; render();
    Claim.run({ silent: false }).then(function (r) {
      S.loading = false;
      if (!r || !r.S) { S.st = r && r.S ? r : null; S.err = r && r.err ? 'تعذّر تحميل الإنجازات. تحقق من اتصالك وأعد المحاولة.' : ''; S.defs = []; render(); return; }
      S.st = r; S.defs = r.defs || Ach.effective(r.S.defsRaw); render();
    });
  }
  host.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cat) { S.cat = b.dataset.cat; render(); }
    else if (b.id === 'ac-retry') open();
    else if (b.dataset.eq !== undefined) {
      var f = window.__fb, uid = f && f.auth && f.auth.currentUser && f.auth.currentUser.uid; if (!uid) return;
      var id = b.dataset.eq, d = S.defs.filter(function (x) { return x.id === id; })[0];
      var val = id && d && d.reward ? { id: id, text: d.reward.text } : null;
      f.setDoc(f.doc(f.db, 'users', uid), { activeTitle: val }, { merge: true }).then(function () { S.st.S.user.activeTitle = val || {}; render(); try { if (typeof toast === 'function') toast(val ? '✅ لقبك الآن: ' + val.text : 'أُلغي اللقب'); } catch (x) {} }).catch(function () { try { if (typeof toast === 'function') toast('⚠️ تعذّر حفظ اللقب'); } catch (x) {} });
    }
  });
  window.EhsAchUI = { open: open, state: S };
})();
