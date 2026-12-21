/* الدعم (استوديو المالك): تذاكر المستخدمين، الرد، الحالة، الأولوية، المُسنَد، ملاحظات داخلية، وسجل إجراءات.
 * القراءة والكتابة للمالك فقط بحكم firestore.rules (supportTickets/supportNotes). الملاحظات الداخلية لا تظهر للمستخدم أبداً (مجموعة منفصلة).
 * الردود الجاهزة من المجموعة الموجودة أصلاً feedbackCannedResponses (لا نظام مكرر). صندوق «اقتراحات» القديم (feedback) باقٍ كما هو. */
(function () {
  'use strict';
  const { esc, icon, fmt, $, $$ } = UI; const D = window.EhsAdminData; const O = window.Ops; const Core = window.EhsSupportCore;
  if (!Core) return;
  const S = { list: [], sel: null, msgs: {}, notes: {}, canned: [], filter: 'active', loaded: false, err: '', busy: false };
  const H = () => { try { return Adapter.host(); } catch (e) { return null; } };
  const FB = () => { const h = H(); return h && h.__fb; };
  const ms = (t) => (t && t.toMillis ? t.toMillis() : (typeof t === 'number' ? t : 0));
  const when = (t) => { const v = ms(t); return v ? new Date(v).toLocaleString('ar-SA-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; };
  const audit = (a, o) => { try { return D.log(a, Object.assign({ resourceType: 'support' }, o || {})); } catch (e) { return Promise.resolve(false); } };

  async function load(v) {
    S.err = ''; S.loaded = false; paint(v);
    try {
      const f = FB(); if (!f) throw new Error('لا اتصال بقاعدة البيانات');
      const sn = await f.getDocs(f.query(f.collection(f.db, 'supportTickets'), f.orderBy('updatedAt', 'desc'), f.limit(200)));
      S.list = []; sn.forEach((d) => { const x = d.data() || {}; S.list.push(Object.assign({ id: d.id }, x, { createdAt: ms(x.createdAt), updatedAt: ms(x.updatedAt) })); });
      try { const c = await f.getDocs(f.collection(f.db, 'feedbackCannedResponses')); S.canned = []; c.forEach((d) => { const x = d.data() || {}; const t = String(x.text || x.body || x.message || ''); if (t) S.canned.push({ id: d.id, title: String(x.title || x.name || t.slice(0, 30)), text: t }); }); } catch (e) { S.canned = []; }
      S.loaded = true;
    } catch (e) { S.err = String(e && e.message || e); }
    paint(v);
  }
  async function loadThread(id, v) {
    const f = FB();
    try {
      const m = await f.getDocs(f.collection(f.db, 'supportTickets', id, 'messages')); S.msgs[id] = []; m.forEach((d) => { const x = d.data() || {}; S.msgs[id].push({ by: x.by, name: x.name, text: x.text, at: ms(x.createdAt) }); }); S.msgs[id].sort((a, b) => a.at - b.at);
      const n = await f.getDocs(f.collection(f.db, 'supportNotes', id, 'items')); S.notes[id] = []; n.forEach((d) => { const x = d.data() || {}; S.notes[id].push({ id: d.id, text: x.text, by: x.by, at: ms(x.createdAt) }); }); S.notes[id].sort((a, b) => a.at - b.at);
    } catch (e) { S.msgs[id] = S.msgs[id] || []; S.notes[id] = S.notes[id] || []; }
    const t = S.list.find((x) => x.id === id);
    if (t && t.staffUnread) { try { await f.updateDoc(f.doc(f.db, 'supportTickets', id), { staffUnread: false }); t.staffUnread = false; } catch (e) {} }
    paint(v);
  }
  const shown = () => { const L = Core.sortStaff(S.list); return S.filter === 'all' ? L : S.filter === 'active' ? L.filter((t) => t.status === 'open' || t.status === 'pending') : L.filter((t) => t.status === S.filter); };
  const pill = (s) => `<span class="badge ${s === 'open' ? 'violet' : s === 'pending' ? 'warn' : s === 'resolved' ? 'ok' : ''}">${esc(Core.STATUS[s] || s)}</span>`;

  function threadHtml() {
    const t = S.list.find((x) => x.id === S.sel); if (!t) return '<div class="state">' + icon('bulb') + '<h4>اختر تذكرة</h4></div>';
    const M = S.msgs[t.id] || [], N = S.notes[t.id] || [];
    return `<article class="stack-s">
      <div class="cluster">${pill(t.status)}<span class="muted small">${esc(Core.TYPES[t.type] || '')} · ${esc(Core.CATS[t.category] || '')}</span><span class="muted small" dir="ltr">#${esc(Core.shortId(t.id))}</span><span class="muted small">من: <b>${esc(t.username || '—')}</b>${t.page ? ' · صفحة: ' + esc(t.page) : ''}</span></div>
      <h3 class="h1" style="font-size:22px">${esc(t.subject)}</h3>
      <div class="panel"><div class="muted small">${esc(when(t.createdAt))}</div><p class="body" style="white-space:pre-wrap">${esc(t.body)}</p></div>
      ${M.map((m) => `<div class="panel" style="${m.by === 'staff' ? 'border-color:var(--v)' : ''}"><div class="muted small">${esc(when(m.at))} · ${m.by === 'staff' ? 'فريق احسمها' : esc(t.username || 'المستخدم')}</div><p class="body" style="white-space:pre-wrap">${esc(m.text)}</p></div>`).join('')}
      <div class="cluster"><label class="small muted">الأولوية <select class="input" id="sp-prio">${Object.keys(Core.PRIO).map((k) => `<option value="${k}"${t.priority === k ? ' selected' : ''}>${Core.PRIO[k]}</option>`).join('')}</select></label>
        <label class="small muted">المُسنَد <input class="input" id="sp-asg" maxlength="60" value="${esc(t.assignee || '')}" placeholder="اسم الموظف" style="max-width:160px"></label><button class="btn btn-ghost btn-sm" data-sp-meta>حفظ</button></div>
      <div class="panel"><div class="section-label">رد على المستخدم</div>${S.canned.length ? `<select class="input" id="sp-can" aria-label="رد جاهز"><option value="">رد جاهز…</option>${S.canned.map((c) => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join('')}</select>` : ''}
        <textarea class="input" id="sp-rep" rows="4" maxlength="${Core.MSG_MAX}" placeholder="اكتب الرد (يراه المستخدم)" style="width:100%;margin-top:8px"></textarea>
        <div class="cluster" style="margin-top:8px"><button class="btn btn-primary btn-sm" data-sp-send ${S.busy ? 'disabled' : ''}>إرسال الرد</button>
        <button class="btn btn-ghost btn-sm" data-sp-st="resolved">تم الحل</button><button class="btn btn-ghost btn-sm" data-sp-st="closed">إغلاق</button>${t.status === 'resolved' || t.status === 'closed' ? '<button class="btn btn-ghost btn-sm" data-sp-st="open">إعادة فتح</button>' : ''}</div></div>
      <div class="panel"><div class="section-label">ملاحظات داخلية (لا يراها المستخدم)</div>${N.length ? N.map((n) => `<div class="ops-row" style="cursor:default"><span class="t"><b>${esc(n.by || '')}</b><span class="muted small">${esc(n.text)}</span></span><span class="muted small">${esc(when(n.at))}</span></div>`).join('') : '<p class="muted small">لا ملاحظات.</p>'}
        <div class="cluster" style="margin-top:8px"><input class="input" id="sp-note" maxlength="${Core.NOTE_MAX}" placeholder="ملاحظة للفريق" style="flex:1;min-width:160px"><button class="btn btn-ghost btn-sm" data-sp-note>إضافة</button></div></div>
    </article>`;
  }
  function body() {
    if (!S.loaded && !S.err) return O.skel(5);
    if (S.err) return O.error(S.err, 'sp-reload');
    const c = Core.counts(S.list), L = shown();
    const chips = [['active', 'النشطة', c.open + c.pending], ['open', 'مفتوحة', c.open], ['pending', 'بانتظار المستخدم', c.pending], ['resolved', 'محلولة', c.resolved], ['closed', 'مغلقة', c.closed], ['all', 'الكل', S.list.length]];
    return `<div class="seg" role="group" aria-label="تصفية">${chips.map(([k, t, n]) => `<button data-sp-f="${k}" aria-pressed="${S.filter === k}" class="${S.filter === k ? 'on' : ''}">${t} <span class="badge">${fmt(n)}</span></button>`).join('')}</div>
      <div class="id-wrap" style="margin-top:12px"><div class="id-list" id="sp-list" role="listbox">${L.length ? L.map((t) => `<button class="id-item" role="option" aria-selected="${t.id === S.sel}" data-sp-id="${esc(t.id)}"><span class="cluster" style="gap:8px">${pill(t.status)}${t.priority === 'high' ? '<span class="badge bad">عالية</span>' : ''}${t.staffUnread ? '<span class="badge violet">جديد</span>' : ''}</span><b>${esc(t.subject)}</b><span class="faint small">${esc(t.username || '—')} · ${esc(when(t.updatedAt))}</span></button>`).join('') : '<div class="state"><h4>لا تذاكر هنا</h4></div>'}</div>
      <div id="sp-thread" style="display:flex;flex-direction:column" aria-live="polite">${threadHtml()}</div></div>`;
  }
  function paint(v) { const m = $('#sp-main', v); if (m) m.innerHTML = body(); }

  async function update(v, t, patch, action, extra) {
    const f = FB(); S.busy = true;
    try { await f.updateDoc(f.doc(f.db, 'supportTickets', t.id), Object.assign({ updatedAt: f.serverTimestamp() }, patch)); Object.assign(t, patch, { updatedAt: Date.now() }); await audit(action, Object.assign({ resourceId: t.id, targetUid: t.uid, targetName: t.username }, extra || {})); UI.toast('تم'); }
    catch (e) { UI.toast('رفضت القواعد الإجراء', 'bad'); }
    S.busy = false; paint(v);
  }
  async function sendReply(v, t, text) {
    const m = Core.validateMessage(text); if (!m.ok) { UI.toast(m.errors[0], 'bad'); return; }
    if (S.busy) return;
    S.busy = true; paint(v);
    let sent = false;
    try {
      const f = FB(); if (!f) throw new Error('لا اتصال بقاعدة البيانات');
      const u = f.auth && f.auth.currentUser; if (!u) throw new Error('انتهت جلسة الدخول، أعد تسجيل الدخول');
      const b = f.writeBatch(f.db);
      b.set(f.doc(f.collection(f.db, 'supportTickets', t.id, 'messages')), { by: 'staff', uid: u.uid, name: 'فريق احسمها', text: m.value, createdAt: f.serverTimestamp() });
      b.update(f.doc(f.db, 'supportTickets', t.id), { status: Core.afterStaffReply(t.status), userUnread: true, staffUnread: false, lastBy: 'staff', msgCount: f.increment(1), updatedAt: f.serverTimestamp() });
      await Promise.race([b.commit(), new Promise((_, rej) => setTimeout(() => rej(new Error('انتهت مهلة الإرسال (تحقق من الاتصال)')), 20000))]);
      sent = true;
      t.status = Core.afterStaffReply(t.status);
      try { await audit('support.reply', { resourceId: t.id, targetUid: t.uid, targetName: t.username }); } catch (e) {}
      await loadThread(t.id, v); UI.toast('أُرسل الرد'); await load(v);
    } catch (e) {
      if (!sent) { const why = (e && (e.code || e.message)) ? String(e.code || e.message).slice(0, 120) : ''; UI.toast('تعذّر إرسال الرد' + (why ? ': ' + why : ''), 'bad'); }
    }
    S.busy = false; paint(v);
  }
  Studio.actions['sp-reload'] = () => { const v = document.getElementById('view-support'); if (v) load(v); };
  Studio.register({ id: 'support', title: 'الدعم', en: 'SUPPORT', icon: 'bulb', desc: 'تذاكر اللاعبين: الرد، الحالة، الأولوية، والملاحظات الداخلية.',
    html() { return `<div class="ops-bar"><span class="grow muted small">الردود تظهر للمستخدم في صفحة «الدعم». الملاحظات الداخلية خاصة بالفريق.</span><button class="btn btn-ghost btn-sm" data-act="sp-reload">${icon('refresh')}تحديث</button></div><div id="sp-main" style="margin-top:12px"></div>`; },
    mount(v) {
      if (!O.owner()) { v.innerHTML = O.denied(); return; }
      v.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return; const t = S.list.find((x) => x.id === S.sel);
        if (b.dataset.spF) { S.filter = b.dataset.spF; paint(v); }
        else if (b.dataset.spId) { S.sel = b.dataset.spId; paint(v); loadThread(S.sel, v); }
        else if (b.hasAttribute('data-sp-send') && t) sendReply(v, t, ($('#sp-rep', v) || {}).value);
        else if (b.dataset.spSt && t) update(v, t, { status: b.dataset.spSt }, 'support.status', { meta: { status: b.dataset.spSt } });
        else if (b.hasAttribute('data-sp-meta') && t) update(v, t, { priority: $('#sp-prio', v).value, assignee: String($('#sp-asg', v).value || '').trim().slice(0, 60) }, 'support.meta', { meta: { priority: $('#sp-prio', v).value } });
        else if (b.hasAttribute('data-sp-note') && t) {
          const n = Core.validateNote(($('#sp-note', v) || {}).value); if (!n.ok) { UI.toast(n.errors[0], 'bad'); return; }
          const f = FB(); f.setDoc(f.doc(f.collection(f.db, 'supportNotes', t.id, 'items')), { text: n.value, by: 'المالك', createdAt: f.serverTimestamp() }).then(() => audit('support.note', { resourceId: t.id, targetUid: t.uid })).then(() => loadThread(t.id, v)).catch(() => UI.toast('رفضت القواعد الحفظ', 'bad'));
        }
      });
      v.addEventListener('change', (e) => { if (e.target.id === 'sp-can') { const c = S.canned.find((x) => x.id === e.target.value); if (c) { $('#sp-rep', v).value = c.text; } } });
      load(v);
    } });
})();
