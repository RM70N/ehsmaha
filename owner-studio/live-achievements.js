/* إدارة الإنجازات (استوديو المالك): إنشاء/تعديل/تعطيل التعريفات، تفعيل الافتراضية، المنح الإداري بسجل تدقيق.
 * الحماية الفعلية في firestore.rules (achievementDefs للمالك فقط؛ earned الإداري للمالك فقط وللإنجازات من نوع «admin» فقط).
 * تعطيل إنجاز لا يسحب ما اكتُسب سابقاً (مستندات earned لا تُمسّ). */
(function () {
  'use strict';
  const { esc, icon, fmt, $, $$ } = UI; const A = window.EhsAchievements; const D = window.EhsAdminData; const O = window.Ops;
  if (!A) return;
  const S = { defs: [], raw: {}, loaded: false, err: '', busy: false };
  const H = () => { try { return Adapter.host(); } catch (e) { return null; } };
  const FB = () => { const h = H(); return h && h.__fb; };
  const ICONS = A.DEFAULTS.map((d) => d.icon).filter((v, i, a) => a.indexOf(v) === i);
  const CATN = (id) => (A.CATS.find((c) => c.id === id) || {}).name || id;
  const condTxt = (d) => d.cond.type === 'admin' ? 'منح إداري' : (A.TYPES[d.cond.type] || d.cond.type) + ' ≥ ' + fmt(d.cond.n);

  async function load(v) {
    S.err = ''; S.loaded = false; paint(v);
    try {
      const f = FB(); if (!f) throw new Error('لا اتصال بقاعدة البيانات');
      const sn = await f.getDocs(f.collection(f.db, 'achievementDefs')); const raw = {}; sn.forEach((d) => { raw[d.id] = d.data(); });
      S.raw = raw; S.defs = A.effective(raw); S.loaded = true;
    } catch (e) { S.err = String(e && e.message || e); }
    paint(v);
  }
  const statusOf = (d) => !d.seeded ? ['غير مفعّل بعد', 'warn'] : d.active === false ? ['معطّل (المكتسب محفوظ)', 'bad'] : ['فعّال', 'ok'];
  function body() {
    if (!S.loaded && !S.err) return O.skel(5);
    if (S.err) return O.error(S.err, 'ach-reload');
    const unseeded = S.defs.filter((d) => !d.seeded && d.builtin).length;
    const rows = S.defs.map((d) => { const st = statusOf(d); return `<tr><td><b>${esc(d.name)}</b><div class="muted small">${esc(d.desc)}</div></td><td>${esc(CATN(d.cat))}</td><td>${esc(condTxt(d))}</td><td>${d.reward ? esc('لقب: ' + d.reward.text) : '—'}</td><td><span class="badge ${st[1]}">${esc(st[0])}</span></td><td class="cluster"><button class="btn btn-ghost btn-sm" data-ach-edit="${esc(d.id)}">تعديل</button>${d.seeded ? `<button class="btn btn-ghost btn-sm" data-ach-toggle="${esc(d.id)}">${d.active === false ? 'تفعيل' : 'تعطيل'}</button>` : ''}${d.cond.type === 'admin' && d.seeded && d.active !== false ? `<button class="btn btn-primary btn-sm" data-ach-grant="${esc(d.id)}">منح للاعب</button>` : ''}</td></tr>`; }).join('');
    return `<div class="panel">${unseeded ? `<div class="ops-note" style="margin-bottom:12px"><b>${fmt(unseeded)}</b> إنجاز افتراضي غير مفعّل بعد: لا يُسجَّل للاعبين حتى تفعّله (تُنسخ تعريفاته إلى قاعدة البيانات لتتحقق منها القواعد). <button class="btn btn-primary btn-sm" data-ach-seed>تفعيل الإنجازات الافتراضية</button></div>` : ''}
      <div style="overflow-x:auto"><table class="tbl" style="width:100%"><thead><tr><th>الإنجاز</th><th>التصنيف</th><th>الشرط</th><th>المكافأة</th><th>الحالة</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="ops-note" style="margin-top:10px">المكافآت المدعومة: لقب نصي فقط (تجميلي، يظهر لصاحبه). لا مكافآت تغيّر نتائج اللعب. تعطيل الإنجاز يوقف تسجيله مستقبلاً ولا يسحبه ممن اكتسبه. الشروط المؤتمتة تتحقق منها القواعد من بيانات اللاعب المخزّنة.</p></div>`;
  }
  function paint(v) { const m = $('#ach-main', v); if (m) m.innerHTML = body(); }
  const stamp = (f) => f.serverTimestamp();
  const toDoc = (f, d) => ({ id: d.id, name: d.name, desc: d.desc, icon: d.icon, cat: d.cat, cond: { type: d.cond.type, n: Number(d.cond.n) || 0 }, ver: d.ver || 1, active: d.active !== false, order: d.order || 0, reward: d.reward || null, updatedAt: stamp(f) });

  async function seed(v) {
    const todo = S.defs.filter((d) => !d.seeded && d.builtin); if (!todo.length) return;
    if (!(await UI.confirm({ title: 'تفعيل الإنجازات الافتراضية', text: 'ستُنسخ ' + todo.length + ' تعريفات إلى قاعدة البيانات ويبدأ تسجيلها للاعبين الذين تحقق شرطهم (الانتصارات تُحتسب من الآن فقط). يمكنك تعطيل أي منها لاحقاً.', label: 'فعّل' }))) return;
    const f = FB(); let ok = 0, bad = 0;
    for (const d of todo) { try { await f.setDoc(f.doc(f.db, 'achievementDefs', d.id), toDoc(f, d)); ok++; } catch (e) { bad++; } }
    UI.toast(bad ? 'فُعِّل ' + ok + ' وفشل ' + bad + ' (راجع القواعد)' : 'فُعِّلت ' + ok + ' إنجازاً', bad ? 'bad' : 'ok');
    try { D.log('achievement.seed', { resourceType: 'achievement', resourceId: 'defaults', result: bad ? 'failed' : 'success', meta: { ok, bad } }); } catch (e) {}
    load(v);
  }
  function editor(v, id) {
    const ex = id ? S.defs.find((d) => d.id === id) : null; const f = FB();
    const d0 = ex ? JSON.parse(JSON.stringify(ex)) : { id: '', name: '', desc: '', icon: 'b-lvl5', cat: 'start', cond: { type: 'rounds', n: 10 }, ver: 1, active: true, order: 1000, reward: null };
    const m = UI.modal({ title: ex ? 'تعديل «' + ex.name + '»' : 'إنجاز جديد', wide: true, html: `<div class="am-grp" style="display:grid;gap:10px">
      <input class="input" id="ae-id" placeholder="المعرّف (إنجليزي صغير)" dir="ltr" ${ex ? 'disabled' : ''} value="${esc(d0.id)}" aria-label="المعرّف">
      <input class="input" id="ae-name" maxlength="40" placeholder="الاسم" value="${esc(d0.name)}" aria-label="الاسم"><input class="input" id="ae-desc" maxlength="140" placeholder="الوصف" value="${esc(d0.desc)}" aria-label="الوصف">
      <div class="cluster"><select class="input" id="ae-cat" aria-label="التصنيف">${A.CATS.map((c) => `<option value="${c.id}" ${c.id === d0.cat ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <select class="input" id="ae-type" aria-label="نوع الشرط">${Object.keys(A.TYPES).map((t) => `<option value="${t}" ${t === d0.cond.type ? 'selected' : ''}>${esc(A.TYPES[t])}</option>`).join('')}</select>
      <input class="input" id="ae-n" type="number" min="1" max="100000" value="${esc(d0.cond.n)}" aria-label="القيمة" style="max-width:110px"></div>
      <div class="cluster"><select class="input" id="ae-icon" aria-label="الأيقونة">${ICONS.map((i) => `<option value="${i}" ${i === d0.icon ? 'selected' : ''}>${esc(i)}</option>`).join('')}</select>
      <input class="input" id="ae-title" maxlength="24" placeholder="لقب المكافأة (اختياري)" value="${esc(d0.reward ? d0.reward.text : '')}" aria-label="اللقب"></div>
      <label class="cluster"><input type="checkbox" id="ae-active" ${d0.active !== false ? 'checked' : ''}> فعّال (تسجيله للاعبين)</label>
      <div id="ae-prev" class="ops-note"></div><div id="ae-err" style="color:var(--bad,#f87171)" role="alert"></div></div>`,
      foot: '<button class="btn btn-primary" data-save>حفظ</button><button class="btn btn-ghost" data-x>إلغاء</button>' });
    const read = () => { const t = $('#ae-type', m.el).value, ttl = $('#ae-title', m.el).value.trim(); return { id: ex ? ex.id : $('#ae-id', m.el).value.trim(), name: $('#ae-name', m.el).value.trim(), desc: $('#ae-desc', m.el).value.trim(), icon: $('#ae-icon', m.el).value, cat: $('#ae-cat', m.el).value, cond: { type: t, n: t === 'admin' ? 0 : Number($('#ae-n', m.el).value) }, ver: (ex ? ex.ver : 1), active: $('#ae-active', m.el).checked, order: ex ? ex.order : 1000, reward: ttl ? { type: 'title', text: ttl } : null }; };
    const prev = () => { const d = read(), e = A.validateDef(d); $('#ae-err', m.el).textContent = e.join(' · '); $('#ae-prev', m.el).innerHTML = `معاينة: <b>${esc(d.name || '—')}</b> — ${esc(d.desc || '')} · الشرط: ${esc(d.cond.type ? condTxt(d) : '')}${d.reward ? ' · لقب «' + esc(d.reward.text) + '»' : ''}`; return e; };
    m.el.addEventListener('input', prev); m.el.addEventListener('change', prev); prev();
    $('[data-save]', m.el).onclick = async (ev) => {
      let d = read(); const e = prev(); if (e.length) return;
      if (ex && (ex.cond.type !== d.cond.type || ex.cond.n !== d.cond.n)) d.ver = (ex.ver || 1) + 1;   // تغيير الشرط = إصدار جديد؛ المكتسب سابقاً يبقى بإصداره القديم
      if (!ex && S.defs.some((x) => x.id === d.id)) { $('#ae-err', m.el).textContent = 'المعرّف مستخدم'; return; }
      ev.currentTarget.disabled = true;
      try { await f.setDoc(f.doc(f.db, 'achievementDefs', d.id), toDoc(f, d)); UI.toast('حُفظ الإنجاز'); try { D.log(ex ? 'achievement.update' : 'achievement.create', { resourceType: 'achievement', resourceId: d.id, meta: { cat: d.cat, cond: d.cond.type } }); } catch (x) {} m.close(); load(v); }
      catch (x) { ev.currentTarget.disabled = false; $('#ae-err', m.el).textContent = 'رفضت القواعد الحفظ: ' + String(x && x.code || x && x.message || x).slice(0, 80); }
    };
  }
  async function toggle(v, id) {
    const d = S.defs.find((x) => x.id === id); if (!d) return; const f = FB(); const to = d.active === false;
    if (!(await UI.confirm({ title: to ? 'تفعيل «' + d.name + '»' : 'تعطيل «' + d.name + '»', text: to ? 'سيُسجَّل للاعبين الذين يحققون شرطه.' : 'يتوقف تسجيله للاعبين الجدد فقط. لا يُسحب ممن اكتسبه سابقاً.', label: to ? 'فعّل' : 'عطّل' }))) return;
    try { await f.setDoc(f.doc(f.db, 'achievementDefs', id), toDoc(f, Object.assign({}, d, { active: to }))); UI.toast(to ? 'فُعِّل' : 'عُطِّل'); try { D.log('achievement.' + (to ? 'enable' : 'disable'), { resourceType: 'achievement', resourceId: id }); } catch (e) {} load(v); }
    catch (e) { UI.toast('رفضت القواعد التعديل', 'bad'); }
  }
  function grant(v, id) {
    const d = S.defs.find((x) => x.id === id); const f = FB(); if (!d) return; let found = null;
    const m = UI.modal({ title: 'منح «' + d.name + '»', html: `<p class="lead">ابحث بيوزر الحساب في احسمها. يُسجَّل المنح باسمك في سجل الإجراءات، ولا يُمنح الإنجاز نفسه لنفس اللاعب مرتين.</p><div class="am-search"><input class="input" id="ag-q" placeholder="يوزر الحساب" dir="ltr" autocomplete="off" aria-label="يوزر الحساب"><button class="btn btn-primary" id="ag-find">بحث</button></div><div id="ag-res" style="margin-top:12px" aria-live="polite"></div>`, foot: '<button class="btn btn-ghost" data-x>إغلاق</button>' });
    const res = $('#ag-res', m.el);
    const find = async () => {
      const q = $('#ag-q', m.el).value; if (!D.key(q)) return; res.innerHTML = '<div class="skel"></div>';
      try {
        const u = await D.lookupUser(q); if (!u) { res.innerHTML = '<div class="state"><h4>لا يوجد حساب بهذا اليوزر</h4></div>'; return; }
        const ex = await f.getDoc(f.doc(f.db, 'userAchievements', u.uid, 'earned', id)); found = u;
        res.innerHTML = ex.exists() ? `<div class="state"><h4>${esc(u.username)} حاصل عليه بالفعل</h4></div>` : `<div class="cluster"><b>${esc(u.username)}</b><button class="btn btn-primary" id="ag-do">منح الإنجاز</button></div>`;
      } catch (e) { res.innerHTML = '<div class="state error"><h4>تعذّر البحث</h4></div>'; }
    };
    $('#ag-find', m.el).onclick = find; $('#ag-q', m.el).addEventListener('keydown', (e) => { if (e.key === 'Enter') find(); });
    m.el.addEventListener('click', async (e) => {
      if (!e.target.closest('#ag-do') || !found) return; const me = (D.me && D.me()) || {};
      e.target.disabled = true;
      try {
        await f.setDoc(f.doc(f.db, 'userAchievements', found.uid, 'earned', id), { id, at: f.serverTimestamp(), v: d.ver || 1, src: 'admin', by: me.uid });
        try { await D.log('achievement.grant', { resourceType: 'achievement', resourceId: id, targetUid: found.uid, targetName: found.username }); } catch (x) {}
        UI.toast('مُنح الإنجاز لـ' + found.username); m.close();
      } catch (x) { e.target.disabled = false; UI.toast('رفضت القواعد المنح', 'bad'); }
    });
  }
  Studio.actions['ach-reload'] = () => { const v = document.getElementById('view-achievements'); if (v) load(v); };
  Studio.register({ id: 'achievements', title: 'إدارة الإنجازات', en: 'ACHIEVEMENTS', icon: 'trophy', desc: 'تعريفات الإنجازات، التفعيل، التعطيل، والمنح الإداري بسجل تدقيق.',
    html() { return `<div class="ops-bar"><span class="grow muted small">لا يُسحب أي إنجاز مكتسب عند التعديل أو التعطيل.</span><button class="btn btn-primary btn-sm" data-ach-new>إنجاز جديد</button><button class="btn btn-ghost btn-sm" data-act="ach-reload">${icon('refresh')}تحديث</button></div><div id="ach-main" style="margin-top:12px"></div>`; },
    mount(v) {
      if (!O.owner()) { v.innerHTML = O.denied(); return; }
      v.addEventListener('click', (e) => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-ach-new')) editor(v, null); else if (t.hasAttribute('data-ach-seed')) seed(v);
        else if (t.dataset.achEdit) editor(v, t.dataset.achEdit); else if (t.dataset.achToggle) toggle(v, t.dataset.achToggle); else if (t.dataset.achGrant) grant(v, t.dataset.achGrant);
      });
      load(v);
    } });
})();
