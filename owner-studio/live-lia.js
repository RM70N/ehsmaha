/* LIA ON TOP — Exclusive Access (للمالك): تثبيت حساب LiA، حساب بثها، الصلاحيات المستقلة، حد X2، السحب الفوري.
 * يكتب إلى RTDB liaOnTop/config؛ القواعد (database.rules.json) تحصر الكتابة بالمالك وتحصر القراءة بالمالك وبحساب LiA المثبَّت. */
(function () {
  'use strict';
  const { esc, icon, fmt, $ } = UI, L = Studio.live, { H } = L;
  const PERMS = [['access', 'الوصول إلى اللوحة'], ['x2', 'تفعيل X2'], ['stats', 'الإحصائيات وحفظ الجلسات'], ['rules', 'منشئ القواعد المخصصة'], ['abilities', 'القدرات الحصرية'], ['challenges', 'استوديو التحديات'], ['tournaments', 'البطولات'], ['community', 'مجتمع LiA']];
  let cfg = null, loaded = false, audit = [];
  const fb = () => H.__fb, ref = (p) => fb().rtdbRef(fb().rtdb, p);
  async function load(v) {
    try { const s = await fb().rtdbGet(ref('liaOnTop/config')); cfg = s.exists() ? s.val() : null; } catch (e) { cfg = null; UI.toast('تعذّر قراءة الإعدادات: ' + e.message, 'bad'); }
    try { const a = await fb().rtdbGet(ref('liaOnTop/audit')); audit = a.exists() ? Object.values(a.val()).sort((x, y) => (y.at || 0) - (x.at || 0)).slice(0, 40) : []; } catch (e) { audit = []; }
    loaded = true; const m = $('#lia-own', v); if (m) m.innerHTML = body();
  }
  const row = (k, l, on) => `<label class="u-row" style="gap:10px;cursor:pointer"><input type="checkbox" data-perm="${k}" ${on ? 'checked' : ''} style="width:22px;height:22px"><span style="flex:1">${esc(l)}</span></label>`;
  function body() {
    if (!loaded) return '<div class="skel"></div>';
    const c = cfg || { uid: '', username: '418_', tiktok: '', enabled: false, x2MaxMinutes: 30, maxBonus: 3, perms: { access: true, x2: true, stats: true, rules: true, abilities: true, challenges: true, tournaments: true, community: true } }, P = c.perms || {};
    return `<div class="panel stack-s">
      <div class="section-label">حساب LiA</div>
      <div class="field"><label for="lo-user">اسم مستخدم LiA في احسمها</label><input id="lo-user" class="input" value="418_" readonly title="اللوحة مقفلة على الحساب 418_ وحساب المالك فقط" autocomplete="off"></div>
      <div class="field"><label for="lo-uid">معرّف الحساب (UID) — يُملأ تلقائياً من الاسم، أو الصقه يدوياً</label><input id="lo-uid" class="input" value="${esc(c.uid || '')}" dir="ltr"></div>
      <div class="field"><label for="lo-tt">حساب تيك توك المرتبط ببثها (بدون @)</label><input id="lo-tt" class="input" value="${esc(c.tiktok || '')}" dir="ltr" placeholder="tiktok_handle"></div>
      <div class="field"><label for="lo-max">أقصى مدة لـ X2 (دقيقة، 1–240)</label><input id="lo-max" class="input" type="number" min="1" max="240" value="${esc(c.x2MaxMinutes || 30)}"></div>
      <div class="field"><label for="lo-mb">أقصى فوزات إضافية لكل فوز (1–50) — يحدّ القواعد والقدرات والتحديات، ويفرضه الخادم</label><input id="lo-mb" class="input" type="number" min="1" max="50" value="${esc(c.maxBonus || 3)}"></div>
      <div class="section-label" style="margin-top:8px">الصلاحيات المستقلة</div>${PERMS.map(([k, l]) => row(k, l, P[k] === true)).join('')}
      <div class="cluster" style="gap:8px;margin-top:10px"><button class="btn btn-primary" data-save="1">${icon('check')}حفظ وتفعيل</button><button class="btn btn-ghost" data-save="0">حفظ كمعطّل</button><button class="btn btn-ghost" data-revoke style="color:var(--bad,#f87171)">سحب الوصول فوراً</button></div>
      <p class="hint">الحالة الحالية: <b>${c.enabled ? 'مفعّلة' : 'معطّلة'}</b>. السحب يوقف الوصول فوراً من الخادم، والعمليات السابقة تبقى في السجل.</p></div>
      <div class="panel" style="margin-top:14px"><div class="section-label">سجل العمليات (آخر 40)</div>${audit.length ? audit.map((a) => `<div class="cluster" style="justify-content:space-between;padding:6px 0;border-top:1px solid var(--line-2)"><span>${esc(a.type)}</span><span class="hint">${a.at ? new Date(a.at).toLocaleString('ar') : ''}</span></div>`).join('') : '<p class="hint">لا عمليات بعد.</p>'}</div>`;
  }
  async function resolveUid(name) {
    name = String(name || '').trim().toLowerCase(); if (!name) return '';
    try { H.ownerUsersEnsure && H.ownerUsersEnsure(); } catch (e) {}
    for (let i = 0; i < 20; i++) { const u = (H.eval ? H.eval('ownerUsersCache') : []).find((x) => String(x.username || '').toLowerCase() === name); if (u) return u._uid; await new Promise((r) => setTimeout(r, 250)); }
    return '';
  }
  Studio.register({
    id: 'lia', title: 'LIA ON TOP', en: 'EXCLUSIVE ACCESS', icon: 'crown', desc: 'ثبّت حساب LiA وحدّد صلاحياتها المستقلة وحد X2، واسحب الوصول فوراً.',
    html() { return '<div id="lia-own">' + body() + '</div>'; },
    mount(v) {
      load(v);
      v.addEventListener('click', async (e) => {
        if (e.target.closest('[data-revoke]')) {
          if (!cfg) { UI.toast('لا إعدادات لسحبها', 'bad'); return; }
          if (!(await UI.confirm({ title: 'سحب الوصول', text: 'سحب وصول LiA فوراً؟ تتوقف اللوحة والـX2 عندها من الخادم.', label: 'سحب', danger: true }))) return;
          try { await fb().rtdbSet(ref('liaOnTop/config'), Object.assign({}, cfg, { enabled: false })); await fb().rtdbSet(ref('liaOnTop/audit/' + Date.now().toString(36)), { at: fb().rtdbServerTimestamp(), by: 'owner', type: 'access.revoke' }); UI.toast('تم سحب الوصول'); load(v); } catch (er) { UI.toast('تعذّر: ' + er.message, 'bad'); }
          return;
        }
        const sv = e.target.closest('[data-save]'); if (!sv) return;
        const username = '418_'; let uid = $('#lo-uid', v).value.trim();
        const tiktok = $('#lo-tt', v).value.trim().replace(/^@+/, '').toLowerCase(), max = Math.round(+$('#lo-max', v).value);
        if (!uid && username) { uid = await resolveUid(username); if (uid) $('#lo-uid', v).value = uid; }
        if (!uid) { UI.toast('لم أجد حساباً بهذا الاسم — الصق معرّف الحساب (UID) يدوياً', 'bad'); return; }
        if (!tiktok) { UI.toast('اكتب حساب تيك توك المرتبط ببثها', 'bad'); return; }
        if (!(max >= 1 && max <= 240)) { UI.toast('مدة X2 بين 1 و240 دقيقة', 'bad'); return; }
        const maxBonus = Math.round(+$('#lo-mb', v).value); if (!(maxBonus >= 1 && maxBonus <= 50)) { UI.toast('الحد الأقصى للفوزات الإضافية بين 1 و50', 'bad'); return; }
        const perms = {}; PERMS.forEach(([k]) => { const c = v.querySelector('[data-perm="' + k + '"]'); perms[k] = !!(c && c.checked); });
        const next = { uid, username, tiktok, enabled: sv.dataset.save === '1', x2MaxMinutes: max, maxBonus, perms, updatedAt: fb().rtdbServerTimestamp() };
        try { await fb().rtdbSet(ref('liaOnTop/config'), next); await fb().rtdbSet(ref('liaOnTop/audit/' + Date.now().toString(36)), { at: fb().rtdbServerTimestamp(), by: 'owner', type: 'config.save', data: { enabled: next.enabled, x2MaxMinutes: max, maxBonus, perms } }); UI.toast(next.enabled ? 'تم الحفظ والتفعيل' : 'تم الحفظ (معطّل)'); load(v); } catch (er) { UI.toast('تعذّر الحفظ: ' + er.message, 'bad'); }
      });
    }
  });
})();
