/* الدعم — صفحة المستخدم (تُحمَّل عند فتح /support فقط): تذكرة جديدة، تذاكري، المحادثة، الإغلاق وإعادة الفتح.
   البيانات: Firestore supportTickets (+ messages) ببقية القواعد في firestore.rules؛ الملاحظات الداخلية لا تُقرأ هنا أبداً. لا مرفقات (Storage غير مستخدم). */
(function () {
  'use strict';
  var Core = window.EhsSupportCore, host = document.getElementById('pg-support');
  if (!Core || !host || window.EhsSupport) return;
  var AR = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var ESC = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (s) { return host.querySelector(s); };
  var toast = function (m) { try { window.toast(m); } catch (e) {} };
  var S = { tickets: null, sel: null, msgs: {}, view: 'list', busy: false, err: '', lastAt: 0, tab: 'l', poll: 0 };
  var ms = function (t) { return t && t.toMillis ? t.toMillis() : (typeof t === 'number' ? t : 0); };
  var when = function (t) { var v = ms(t); return v ? new Date(v).toLocaleString('ar-SA-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; };
  var f = function () { return window.__fb; };
  var uid = function () { try { return f().auth.currentUser.uid; } catch (e) { return null; } };
  var uname = function () { try { return (typeof currentUsername !== 'undefined' && currentUsername) || ''; } catch (e) { return ''; } };
  var curPage = function () { try { return typeof navLastMainPage !== 'undefined' ? String(navLastMainPage || '') : ''; } catch (e) { return ''; } };

  host.className = 'page';
  host.innerHTML = '<div class="bgx" aria-hidden="true"></div><div class="topbar"><div class="tb-start" aria-hidden="true"></div><button type="button" class="back" data-a="back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>رجوع</button></div><main class="sp" id="sp-body"></main>';

  /* ---------- البيانات ---------- */
  function load() {
    var x = f(), u = uid(); if (!x || !u) { S.tickets = []; S.err = 'سجّل دخولك لعرض تذاكرك.'; return Promise.resolve(); }
    S.err = '';
    return x.getDocs(x.query(x.collection(x.db, 'supportTickets'), x.where('uid', '==', u))).then(function (sn) {
      var out = []; sn.forEach(function (d) { var v = d.data() || {}; out.push({ id: d.id, type: v.type, category: v.category, subject: v.subject || '', body: v.body || '', status: v.status || 'open', userUnread: !!v.userUnread, msgCount: v.msgCount || 0, createdAt: ms(v.createdAt), updatedAt: ms(v.updatedAt), lastBy: v.lastBy }); });
      S.tickets = Core.sortMine(out);
      return x.getDoc(x.doc(x.db, 'supportLimits', u)).then(function (s) { S.lastAt = s && s.exists && s.exists() ? ms((s.data() || {}).lastAt) : 0; }, function () {});
    }).catch(function () { S.tickets = S.tickets || []; S.err = 'تعذّر تحميل تذاكرك، جرّب مرة ثانية.'; });
  }
  function loadMsgs(id) {
    var x = f(); return x.getDocs(x.collection(x.db, 'supportTickets', id, 'messages')).then(function (sn) {
      var out = []; sn.forEach(function (d) { var v = d.data() || {}; out.push({ id: d.id, by: v.by === 'staff' ? 'staff' : 'user', name: v.name || '', text: v.text || '', at: ms(v.createdAt) }); });
      S.msgs[id] = out.sort(function (a, b) { return a.at - b.at; });
    }).catch(function () { S.msgs[id] = S.msgs[id] || []; });
  }
  function select(id) {
    S.sel = id; S.view = 'list'; S.tab = 't'; paint();
    return loadMsgs(id).then(function () {
      var t = byId(id);
      if (t && t.userUnread) { t.userUnread = false; var x = f(); x.updateDoc(x.doc(x.db, 'supportTickets', id), { userUnread: false }).catch(function () {}); }
      if (S.sel === id) paint();
    });
  }
  var byId = function (id) { return (S.tickets || []).filter(function (t) { return t.id === id; })[0]; };

  /* ---------- الإجراءات ---------- */
  function createTicket(vals) {
    var x = f(), u = uid(); if (!x || !u || S.busy) return;
    var open = (S.tickets || []).filter(function (t) { return t.status === 'open' || t.status === 'pending'; }).length;
    var v = Core.validateTicket(vals, { openCount: open, lastAt: S.lastAt, now: Date.now() });
    if (!v.ok) { S.errs = v.errors; paint(); return; }
    S.busy = true; S.errs = null; paint();
    var ref = x.doc(x.collection(x.db, 'supportTickets')), b = x.writeBatch(x.db);
    b.set(ref, { uid: u, username: String(uname() || 'مستخدم').slice(0, 60), type: v.value.type, category: v.value.category, subject: v.value.subject, body: v.value.body, page: v.value.page, status: 'open', priority: 'normal', assignee: '', userUnread: false, staffUnread: true, lastBy: 'user', msgCount: 0, v: 1, createdAt: x.serverTimestamp(), updatedAt: x.serverTimestamp() });
    b.set(x.doc(x.db, 'supportLimits', u), { lastAt: x.serverTimestamp() });
    b.commit().then(function () { S.busy = false; S.done = { id: ref.id }; S.view = 'done'; return load(); }).then(paint).catch(function () { S.busy = false; S.errs = ['تعذّر الإرسال (قد تكون أرسلت تذكرة قبل قليل). جرّب بعد دقيقتين.']; paint(); });
  }
  function reply(id, text) {
    var x = f(), u = uid(), t = byId(id), m = Core.validateMessage(text); if (!x || !u || !t || S.busy) return;
    if (!m.ok) { toast(m.errors[0]); return; }
    if (!Core.userCan(t.status).reply) { toast('التذكرة مغلقة؛ أعد فتحها أولاً.'); return; }
    S.busy = true; paint();
    var b = x.writeBatch(x.db);
    b.set(x.doc(x.collection(x.db, 'supportTickets', id, 'messages')), { by: 'user', uid: u, name: String(uname() || 'مستخدم').slice(0, 60), text: m.value, createdAt: x.serverTimestamp() });
    b.update(x.doc(x.db, 'supportTickets', id), { status: 'open', staffUnread: true, lastBy: 'user', msgCount: x.increment(1), updatedAt: x.serverTimestamp() });
    b.commit().then(function () { S.busy = false; S.draft = ''; return Promise.all([load(), loadMsgs(id)]); }).then(paint).catch(function () { S.busy = false; toast('تعذّر إرسال الرد'); paint(); });
  }
  function setStatus(id, status) {
    var x = f(); if (!x || S.busy) return; S.busy = true;
    x.updateDoc(x.doc(x.db, 'supportTickets', id), { status: status, updatedAt: x.serverTimestamp() }).then(function () { S.busy = false; toast(status === 'closed' ? 'أُغلقت التذكرة' : 'أُعيد فتح التذكرة'); return load(); }).then(paint).catch(function () { S.busy = false; toast('تعذّر تنفيذ الطلب'); paint(); });
  }

  /* ---------- العرض ---------- */
  var pill = function (s) { return '<span class="st ' + s + '">' + ESC(Core.STATUS[s] || s) + '</span>'; };
  function hero() {
    return '<header class="hero"><div><span class="kicker">مركز الدعم</span><h1>الدعم</h1><p>أرسل مشكلة أو اقتراحاً أو سؤالاً، وتابع ردود الفريق هنا. تذاكرك خاصة بك فقط.</p></div><button type="button" class="btn pri" data-a="new">تذكرة جديدة</button></header>';
  }
  function listPane() {
    var L = S.tickets;
    var h = '<section class="pane lp"><h2>تذاكري' + (L && L.length ? ' (' + AR(L.length) + ')' : '') + '</h2>';
    if (L === null) h += '<div class="empty">جارٍ التحميل…</div>';
    else if (S.err) h += '<div class="empty">' + ESC(S.err) + '</div>';
    else if (!L.length) h += '<div class="empty"><b>لا تذاكر بعد</b><span>إن واجهت مشكلة أو عندك فكرة، افتح تذكرة جديدة.</span></div>';
    else h += '<div class="tl" role="list">' + L.map(function (t) {
      return '<button type="button" class="tk" role="listitem" data-a="open" data-id="' + ESC(t.id) + '" aria-current="' + (S.sel === t.id) + '">' + (t.userUnread ? '<i class="dot" aria-label="رد جديد"></i>' : '') + '<b>' + ESC(t.subject) + '</b><small>' + pill(t.status) + '<span>' + ESC(Core.TYPES[t.type] || '') + '</span><span>' + ESC(when(t.updatedAt)) + '</span></small></button>';
    }).join('') + '</div>';
    return h + '</section>';
  }
  function threadPane() {
    var t = S.sel && byId(S.sel), h = '<section class="pane rp">';
    if (!t) return h + '<div class="empty"><b>اختر تذكرة لعرض المحادثة</b><span>أو افتح تذكرة جديدة من الزر أعلاه.</span></div></section>';
    var can = Core.userCan(t.status), M = S.msgs[t.id] || [];
    h += '<button type="button" class="btn gh sm only-m" data-a="tolist" style="margin-bottom:10px">كل التذاكر</button>';
    h += '<div class="th-h"><div><h2>' + ESC(t.subject) + '</h2><div class="th-m">' + pill(t.status) + '<span>' + ESC(Core.TYPES[t.type] || '') + ' · ' + ESC(Core.CATS[t.category] || '') + '</span><span>#' + ESC(Core.shortId(t.id)) + '</span></div></div><div class="acts">' +
      (can.close ? '<button type="button" class="btn gh sm" data-a="close" data-id="' + ESC(t.id) + '">إغلاق التذكرة</button>' : '') + (can.reopen ? '<button type="button" class="btn gh sm" data-a="reopen" data-id="' + ESC(t.id) + '">إعادة الفتح</button>' : '') + '</div></div>';
    h += '<div class="msgs" aria-live="polite"><div class="msg user"><small>' + ESC(when(t.createdAt)) + ' · أنت</small>' + ESC(t.body) + '</div>' + M.map(function (m) { return '<div class="msg ' + m.by + '"><small>' + ESC(when(m.at)) + ' · ' + (m.by === 'staff' ? 'فريق احسمها' : 'أنت') + '</small>' + ESC(m.text) + '</div>'; }).join('') + '</div>';
    if (can.reply) h += '<label class="field"><span>ردّك</span><textarea id="sp-reply" maxlength="' + Core.MSG_MAX + '" placeholder="اكتب ردك هنا">' + ESC(S.draft || '') + '</textarea></label><div class="acts"><button type="button" class="btn pri" data-a="send" data-id="' + ESC(t.id) + '"' + (S.busy ? ' disabled' : '') + '>إرسال الرد</button></div>';
    else h += '<p class="note">التذكرة مغلقة. أعد فتحها إن احتجت متابعة.</p>';
    return h + '</section>';
  }
  function newView() {
    var d = S.draftT || { type: 'problem', category: 'other', subject: '', body: '' };
    return hero().replace('<button type="button" class="btn pri" data-a="new">تذكرة جديدة</button>', '<button type="button" class="btn gh" data-a="tolist">تذاكري</button>') +
      '<section class="pane" style="max-width:760px"><h2>تذكرة جديدة</h2>' +
      (S.errs && S.errs.length ? '<ul class="errs">' + S.errs.map(function (e) { return '<li>' + ESC(e) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="field"><span>النوع</span><div class="seg2" role="group" aria-label="النوع">' + Object.keys(Core.TYPES).map(function (k) { return '<button type="button" data-a="type" data-v="' + k + '" aria-pressed="' + (d.type === k) + '">' + Core.TYPES[k] + '</button>'; }).join('') + '</div></div>' +
      '<label class="field"><span>التصنيف</span><select id="sp-cat">' + Object.keys(Core.CATS).map(function (k) { return '<option value="' + k + '"' + (d.category === k ? ' selected' : '') + '>' + ESC(Core.CATS[k]) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span>العنوان</span><input id="sp-subj" maxlength="' + Core.SUBJ_MAX + '" value="' + ESC(d.subject) + '" autocomplete="off" placeholder="ملخص قصير للموضوع"><small id="sp-sc"></small></label>' +
      '<label class="field"><span>التفاصيل</span><textarea id="sp-body" maxlength="' + Core.BODY_MAX + '" placeholder="اشرح ما حدث: ماذا فعلت؟ وماذا ظهر لك؟">' + ESC(d.body) + '</textarea><small id="sp-bc"></small></label>' +
      '<div class="acts"><button type="button" class="btn pri" data-a="submit"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'جارٍ الإرسال…' : 'إرسال التذكرة') + '</button><button type="button" class="btn gh" data-a="tolist">إلغاء</button></div>' +
      '<p class="note">لا ترفق كلمات مرور أو بيانات خاصة. المرفقات غير مدعومة حالياً؛ صف المشكلة نصاً. قد تجد جوابك سريعاً في <a href="/faq" style="text-decoration:underline">الأسئلة الشائعة</a>.</p></section>';
  }
  function paint() {
    var b = $('#sp-body'); if (!b) return;
    var keep = document.activeElement && document.activeElement.id, pos = document.activeElement && document.activeElement.selectionStart;
    if (S.view === 'new') b.innerHTML = newView();
    else if (S.view === 'done') b.innerHTML = hero() + '<div class="done"><b style="font:700 20px var(--disp)">وصلتنا تذكرتك ✓</b><span>رقم التذكرة #' + ESC(Core.shortId(S.done && S.done.id)) + '. سنرد عليك هنا، وتظهر إشارة على التذكرة عند وجود رد جديد.</span><div class="acts"><button type="button" class="btn pri" data-a="tolist">تذاكري</button></div></div>';
    else b.innerHTML = hero() + '<div class="split" data-p="' + S.tab + '">' + listPane() + threadPane() + '</div>';
    if (keep) { var el = document.getElementById(keep); if (el && host.contains(el)) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } }
    counters();
  }
  function counters() { var s = $('#sp-subj'), bd = $('#sp-body-t'); var sc = $('#sp-sc'), bc = $('#sp-bc'), bt = host.querySelector('textarea#sp-body'); if (sc && s) sc.textContent = AR(s.value.length) + ' / ' + AR(Core.SUBJ_MAX); if (bc && bt) bc.textContent = AR(bt.value.length) + ' / ' + AR(Core.BODY_MAX); }

  /* ---------- أحداث ---------- */
  host.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a]'); if (!t || t.disabled) return; var a = t.dataset.a;
    if (a === 'back') { try { window.supportBack(); } catch (er) { window.show('home'); } }
    else if (a === 'new') { S.view = 'new'; S.errs = null; S.draftT = { type: 'problem', category: 'other', subject: '', body: '' }; paint(); window.scrollTo(0, 0); }
    else if (a === 'tolist') { S.view = 'list'; S.tab = 'l'; paint(); }
    else if (a === 'open') select(t.dataset.id);
    else if (a === 'type') { syncDraft(); S.draftT.type = t.dataset.v; paint(); }
    else if (a === 'submit') { syncDraft(); createTicket(S.draftT); }
    else if (a === 'send') { var ta = $('#sp-reply'); S.draft = ta ? ta.value : ''; reply(t.dataset.id, S.draft); }
    else if (a === 'close') setStatus(t.dataset.id, 'closed');
    else if (a === 'reopen') setStatus(t.dataset.id, 'open');
  });
  function syncDraft() { var d = S.draftT || (S.draftT = { type: 'problem', category: 'other', subject: '', body: '' }), c = $('#sp-cat'), s = $('#sp-subj'), b = host.querySelector('textarea#sp-body'); if (c) d.category = c.value; if (s) d.subject = s.value; if (b) d.body = b.value; d.page = curPage(); }
  host.addEventListener('input', function (e) { if (e.target.id === 'sp-subj' || e.target.id === 'sp-body') counters(); else if (e.target.id === 'sp-reply') S.draft = e.target.value; });

  /* تحديث دوري خفيف أثناء ظهور الصفحة فقط (يتوقف عند المغادرة أو إخفاء التبويب) */
  function tick() {
    if (!host.classList.contains('active') || document.hidden || S.view !== 'list' || S.busy) return;
    var cur = S.sel; load().then(function () { if (cur) return loadMsgs(cur); }).then(function () { if (host.classList.contains('active') && S.view === 'list' && !(document.activeElement && document.activeElement.id === 'sp-reply')) paint(); });
  }
  function startPoll() { if (!S.poll) S.poll = setInterval(tick, 45000); }
  function stopPoll() { clearInterval(S.poll); S.poll = 0; }
  new MutationObserver(function () { if (host.classList.contains('active')) startPoll(); else stopPoll(); }).observe(host, { attributes: true, attributeFilter: ['class'] });

  window.EhsSupport = {
    open: function (o) {
      o = o || {}; var u = uid(); if (S.uid !== u) { S.uid = u; S.tickets = null; S.sel = null; S.msgs = {}; }   // تبديل الحساب: لا نُبقي بيانات الحساب السابق
      S.view = o.newTicket ? 'new' : 'list'; S.tab = 'l'; S.errs = null; S.busy = false; if (o.newTicket) S.draftT = { type: o.type || 'problem', category: 'other', subject: '', body: '' };
      paint(); startPoll(); return load().then(paint);
    },
    state: S
  };
})();
