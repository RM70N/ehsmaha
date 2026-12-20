/* إدارة التصنيفات (استوديو المالك): أنواع التصنيفات، الحد الأدنى للجولات، لقطات الفترات، مراجعة المشبوه، الإخفاء الموثّق وسجل الإجراءات.
 * لا يغيّر نقاط أي لاعب: الإخفاء يُخرج الحساب من العرض فقط (قابل للتراجع) ويُسجَّل باسم المالك. الحماية الفعلية في firestore.rules. */
(function () {
  'use strict';
  const { esc, icon, fmt, $, $$ } = UI; const D = window.EhsAdminData; const O = window.Ops; const Core = window.EhsRankCore;
  if (!Core) return;
  const S = { cfg: { periods: { week: true, month: true }, views: { rate: true, game: true }, minRounds: 20, hidden: [], suspiciousGain: 300 }, snaps: [], sus: [], log: [], loaded: false, err: '' };
  const H = () => { try { return Adapter.host(); } catch (e) { return null; } };
  const FB = () => { const h = H(); return h && h.__fb; };
  const ms = (t) => (t && t.toMillis ? t.toMillis() : 0);
  const when = (t) => { const v = ms(t); return v ? new Date(v).toLocaleString('ar-SA-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; };

  async function load(v) {
    S.err = ''; S.loaded = false; paint(v);
    try {
      const f = FB(); if (!f) throw new Error('لا اتصال بقاعدة البيانات');
      const c = await f.getDoc(f.doc(f.db, 'config', 'rankings')); if (c.exists()) { const d = c.data() || {}; S.cfg = Object.assign({}, S.cfg, d, { periods: Object.assign({}, S.cfg.periods, d.periods), views: Object.assign({}, S.cfg.views, d.views), hidden: Array.isArray(d.hidden) ? d.hidden : [] }); }
      const now = Date.now(), P = { w: Core.periodId('w', now), m: Core.periodId('m', now) }; P.wp = Core.prevPeriodId(P.w); P.mp = Core.prevPeriodId(P.m);
      S.snaps = [];
      for (const k of ['w', 'wp', 'm', 'mp']) {
        const sn = await f.getDocs(f.query(f.collection(f.db, 'leaderboardBaselines'), f.where('pid', '==', P[k]))); let meta = null, n = 0; const map = {};
        sn.forEach((d) => { const x = d.data() || {}; if (x.streamer === '@meta') meta = x; else { n++; map[x.streamer] = { wins: x.wins || {} }; } });
        S.snaps.push({ k, pid: P[k], meta, n, map });
      }
      // المشبوه: أعلى زيادة أسبوعية (من لقطة الأسبوع الحالية) فوق العتبة
      const wk = S.snaps.find((s) => s.k === 'w'); S.sus = [];
      if (wk && wk.meta) {
        const lb = await f.getDocs(f.collection(f.db, 'leaderboards')); const db = {}; lb.forEach((d) => { db[d.id] = d.data() || {}; });
        const adj = Core.adjustDb(db, wk.map); const rows = [];
        Object.keys(adj).forEach((st) => Object.keys(adj[st]).forEach((k) => { if (adj[st][k].wins >= (S.cfg.suspiciousGain || 300)) rows.push({ st, k, nick: adj[st][k].nickname || k, gain: adj[st][k].wins }); }));
        S.sus = rows.sort((a, b) => b.gain - a.gain).slice(0, 15);
      }
      try { const lg = await f.getDocs(f.query(f.collection(f.db, 'adminActionLog'), f.where('action', '>=', 'ranking.'), f.where('action', '<', 'ranking/'))); const rows = []; lg.forEach((d) => rows.push(d.data())); S.log = rows.sort((a, b) => ms(b.ts) - ms(a.ts)).slice(0, 20); } catch (e) { S.log = []; }
      S.loaded = true;
    } catch (e) { S.err = String(e && e.message || e); }
    paint(v);
  }
  const NAMES = { w: 'هذا الأسبوع', wp: 'الأسبوع الماضي', m: 'هذا الشهر', mp: 'الشهر الماضي' };
  function body() {
    if (!S.loaded && !S.err) return O.skel(5);
    if (S.err) return O.error(S.err, 'rk-reload');
    const c = S.cfg;
    return `<div class="ops-cols"><div class="stack">
      <div class="panel"><div class="section-label">أنواع التصنيفات والإعدادات</div><div class="stack-s">
        <label class="cluster"><input type="checkbox" id="rk-c-week" ${c.periods.week !== false ? 'checked' : ''}> التصنيف الأسبوعي (الحالي والماضي)</label>
        <label class="cluster"><input type="checkbox" id="rk-c-month" ${c.periods.month !== false ? 'checked' : ''}> التصنيف الشهري (الحالي والماضي)</label>
        <label class="cluster"><input type="checkbox" id="rk-c-rate" ${c.views.rate !== false ? 'checked' : ''}> نسبة الفوز</label>
        <label class="cluster"><input type="checkbox" id="rk-c-game" ${c.views.game !== false ? 'checked' : ''}> التصنيف حسب اللعبة</label>
        <label class="cluster">الحد الأدنى للجولات لنسبة الفوز <input class="input" id="rk-c-min" type="number" min="1" max="1000" value="${esc(c.minRounds || 20)}" style="max-width:100px"></label>
        <label class="cluster">عتبة المراجعة: زيادة أسبوعية ≥ <input class="input" id="rk-c-sus" type="number" min="10" max="100000" value="${esc(c.suspiciousGain || 300)}" style="max-width:110px"></label>
        <div><button class="btn btn-primary btn-sm" data-rk-save>حفظ الإعدادات</button></div></div></div>
      <div class="panel"><div class="section-label">الحسابات المخفية من التصنيفات <span class="badge">${fmt(c.hidden.length)}</span></div><div class="stack-s">
        ${c.hidden.length ? c.hidden.map((h) => `<div class="ops-row" style="cursor:default"><span class="t"><b dir="ltr">${esc(h)}</b></span><button class="btn btn-ghost btn-sm" data-rk-unhide="${esc(h)}">إعادة للتصنيف</button></div>`).join('') : '<p class="muted small">لا حسابات مخفية.</p>'}
        <div class="cluster"><input class="input" id="rk-hide-q" placeholder="يوزر لإخفائه" dir="ltr" aria-label="يوزر لإخفائه"><button class="btn btn-ghost btn-sm" data-rk-hide>إخفاء</button></div>
        <p class="ops-note">الإخفاء لا يغيّر نقاط أي لاعب ولا يحذف شيئاً؛ يُخرج الحساب من عرض التصنيفات فقط، ويُسجَّل باسمك.</p></div></div>
    </div><div class="stack">
      <div class="panel"><div class="section-label">لقطات الفترات (أساس الأسبوعي والشهري)</div><div class="stack-s">
        ${S.snaps.map((s) => `<div class="ops-row" style="cursor:default"><span class="t"><b>${NAMES[s.k]}</b><span class="muted small" dir="ltr">${esc(s.pid)}</span></span><span class="muted small">${s.meta ? 'أُخذت ' + esc(when(s.meta.takenAt)) + ' · ' + fmt(s.n) + ' ستريمر' : 'لا لقطة بعد'}</span>${s.k === 'w' || s.k === 'm' ? `<button class="btn btn-ghost btn-sm" data-rk-retake="${s.k}">${s.meta ? 'إعادة اللقطة' : 'أخذ لقطة'}</button>` : ''}</div>`).join('')}
        <p class="ops-note">تؤخذ اللقطة تلقائياً عند أول فتح للتصنيف في الفترة. إعادة اللقطة تحذف القديمة وتأخذ الحالة الآن (تُصفِّر الأسبوعي/الشهري من هذه اللحظة) وتُسجَّل في سجل الإجراءات.</p></div></div>
      <div class="panel"><div class="section-label">مراجعة النتائج المشبوهة <span class="badge ${S.sus.length ? 'warn' : ''}">${fmt(S.sus.length)}</span></div><div class="stack-s">
        ${S.sus.length ? S.sus.map((r) => `<div class="ops-row" style="cursor:default"><span class="t"><b>${esc(r.nick)}</b><span class="muted small" dir="ltr">@${esc(r.k)} · ${esc(r.st)}</span></span><span class="num">+${fmt(r.gain)}</span><button class="btn btn-ghost btn-sm" data-rk-hide2="${esc(r.k)}">إخفاء</button></div>`).join('') : '<p class="muted small">لا زيادات أسبوعية فوق العتبة (' + fmt(S.cfg.suspiciousGain || 300) + ') أو لا لقطة أسبوعية بعد.</p>'}</div></div>
      <div class="panel"><div class="section-label">سجل الإجراءات الإدارية للتصنيفات</div><div class="stack-s">
        ${S.log.length ? S.log.map((l) => `<div class="ops-row" style="cursor:default"><span class="t"><b dir="ltr">${esc(l.action)}</b><span class="muted small">${esc(l.targetName || l.resourceId || '')}</span></span><span class="muted small">${esc(when(l.ts))}</span></div>`).join('') : '<p class="muted small">لا إجراءات مسجّلة بعد.</p>'}</div></div>
    </div></div>`;
  }
  function paint(v) { const m = $('#rk-main', v); if (m) m.innerHTML = body(); }
  const audit = (a, o) => { try { return D.log(a, Object.assign({ resourceType: 'ranking' }, o || {})); } catch (e) { return Promise.resolve(false); } };
  async function saveCfg(v, patch, auditAction, auditInfo) {
    const f = FB(); const next = Object.assign({}, S.cfg, patch);
    try { await f.setDoc(f.doc(f.db, 'config', 'rankings'), { periods: next.periods, views: next.views, minRounds: next.minRounds, hidden: next.hidden, suspiciousGain: next.suspiciousGain, updatedAt: f.serverTimestamp() }); S.cfg = next; await audit(auditAction, auditInfo); UI.toast('حُفظ'); load(v); }
    catch (e) { UI.toast('رفضت القواعد الحفظ', 'bad'); }
  }
  async function retake(v, k) {
    const s = S.snaps.find((x) => x.k === k); if (!s) return;
    if (!(await UI.confirm({ title: 'إعادة لقطة «' + NAMES[k] + '»', text: 'ستُحذف اللقطة الحالية وتُؤخذ لقطة جديدة من الحالة الآن، فيبدأ التصنيف ' + (k === 'w' ? 'الأسبوعي' : 'الشهري') + ' من هذه اللحظة. يُسجَّل الإجراء باسمك.', label: 'أعد اللقطة', danger: true }))) return;
    const f = FB(); let n = 0;
    try {
      const old = await f.getDocs(f.query(f.collection(f.db, 'leaderboardBaselines'), f.where('pid', '==', s.pid))); const ids = []; old.forEach((d) => ids.push(d.id));
      for (const id of ids) await f.deleteDoc(f.doc(f.db, 'leaderboardBaselines', id));
      const lb = await f.getDocs(f.collection(f.db, 'leaderboards')); const db = {}; lb.forEach((d) => { db[d.id] = d.data() || {}; });
      for (const d of Core.snapshotDocs(db, s.pid)) { await f.setDoc(f.doc(f.db, 'leaderboardBaselines', d.id), Object.assign({ takenAt: f.serverTimestamp() }, d.data)); n++; }
      await f.setDoc(f.doc(f.db, 'leaderboardBaselines', Core.docId(s.pid, '@meta')), { pid: s.pid, kind: s.pid[0], streamer: '@meta', wins: {}, n: 0, takenAt: f.serverTimestamp() });
      await audit('ranking.snapshot.retake', { resourceId: s.pid, meta: { docs: n, removed: ids.length } }); UI.toast('أُعيدت اللقطة'); load(v);
    } catch (e) { UI.toast('تعذّرت إعادة اللقطة: ' + String(e && e.code || e).slice(0, 60), 'bad'); }
  }
  Studio.actions['rk-reload'] = () => { const v = document.getElementById('view-rankings'); if (v) load(v); };
  Studio.register({ id: 'rankings', title: 'إدارة التصنيفات', en: 'RANKINGS', icon: 'trophy', desc: 'أنواع التصنيفات، لقطات الفترات، مراجعة المشبوه، والإخفاء الموثّق.',
    html() { return `<div class="ops-bar"><span class="grow muted small">لا يمكن من هنا تغيير نقاط أي لاعب.</span><button class="btn btn-ghost btn-sm" data-act="rk-reload">${icon('refresh')}تحديث</button></div><div id="rk-main" style="margin-top:12px"></div>`; },
    mount(v) {
      if (!O.owner()) { v.innerHTML = O.denied(); return; }
      v.addEventListener('click', (e) => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-rk-save')) {
          const n = (id) => $('#' + id, v);
          saveCfg(v, { periods: { week: n('rk-c-week').checked, month: n('rk-c-month').checked }, views: { rate: n('rk-c-rate').checked, game: n('rk-c-game').checked }, minRounds: Math.max(1, Math.min(1000, +n('rk-c-min').value || 20)), suspiciousGain: Math.max(10, Math.min(100000, +n('rk-c-sus').value || 300)) }, 'ranking.config.update', { resourceId: 'config/rankings' });
        } else if (t.hasAttribute('data-rk-hide') || t.dataset.rkHide2) {
          const h = Core.normHandle(t.dataset.rkHide2 || $('#rk-hide-q', v).value); if (!h || S.cfg.hidden.includes(h)) return;
          saveCfg(v, { hidden: S.cfg.hidden.concat([h]) }, 'ranking.hide', { resourceId: h, targetName: h });
        } else if (t.dataset.rkUnhide) saveCfg(v, { hidden: S.cfg.hidden.filter((x) => x !== t.dataset.rkUnhide) }, 'ranking.unhide', { resourceId: t.dataset.rkUnhide, targetName: t.dataset.rkUnhide });
        else if (t.dataset.rkRetake) retake(v, t.dataset.rkRetake);
      });
      load(v);
    } });
})();
