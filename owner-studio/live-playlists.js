/* إدارة قوائم التشغيل (استوديو المالك): تفعيل/إيقاف الميزة، الحد الأقصى للألعاب، استبعاد ألعاب، وآخر ملخصات الجلسات.
 * لا يمرّ بقوائم الستريمرات الخاصة (القواعد تمنع المالك من قراءتها)؛ يرى ملخصات الجلسات المنتهية فقط. الحماية الفعلية في firestore.rules. */
(function () {
  'use strict';
  const { esc, icon, fmt, $ } = UI; const D = window.EhsAdminData; const O = window.Ops; const Core = window.EhsPlaylistCore;
  if (!Core) return;
  const S = { cfg: { enabled: true, maxGames: Core.DEF_MAX, disabledGames: [] }, sess: [], loaded: false, err: '' };
  const H = () => { try { return Adapter.host(); } catch (e) { return null; } };
  const FB = () => { const h = H(); return h && h.__fb; };
  const when = (t) => { const v = t && t.toMillis ? t.toMillis() : 0; return v ? new Date(v).toLocaleString('ar-SA-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; };
  const gameIds = () => { try { return Object.keys(window.EhsGameMeta ? window.EhsGameMeta.GAMES : {}).sort(); } catch (e) { return []; } };

  async function load(v) {
    S.err = ''; S.loaded = false; paint(v);
    try {
      const f = FB(); if (!f) throw new Error('لا اتصال بقاعدة البيانات');
      const c = await f.getDoc(f.doc(f.db, 'config', 'playlists'));
      if (c.exists()) { const d = c.data() || {}; S.cfg = { enabled: d.enabled !== false, maxGames: Core.maxFor(d), disabledGames: Array.isArray(d.disabledGames) ? d.disabledGames.filter((x) => typeof x === 'string') : [] }; }
      const sn = await f.getDocs(f.query(f.collection(f.db, 'playlistSessions'), f.orderBy('endedAt', 'desc'), f.limit(20)));
      S.sess = []; sn.forEach((d) => S.sess.push(Object.assign({ id: d.id }, d.data())));
      S.loaded = true;
    } catch (e) { S.err = String(e && e.message || e); }
    paint(v);
  }
  function body() {
    if (!S.loaded && !S.err) return O.skel(4);
    if (S.err) return O.error(S.err, 'pl-reload');
    const c = S.cfg, ids = gameIds().filter((g) => !c.disabledGames.includes(g));
    return `<div class="ops-cols"><div class="stack">
      <div class="panel"><div class="section-label">الإعدادات</div><div class="stack-s">
        <label class="cluster"><input type="checkbox" id="pl-c-on" ${c.enabled ? 'checked' : ''}> تفعيل قوائم التشغيل للجميع</label>
        <label class="cluster">الحد الأقصى لألعاب القائمة <input class="input" id="pl-c-max" type="number" min="2" max="12" value="${esc(c.maxGames)}" style="max-width:90px"></label>
        <div><button class="btn btn-primary btn-sm" data-pl-save>حفظ الإعدادات</button></div>
        <p class="ops-note">إيقاف الميزة يمنع الإنشاء والبدء فقط؛ لا يحذف قوائم الستريمرات ولا يقطع جلسة جارية.</p></div></div>
      <div class="panel"><div class="section-label">ألعاب مستبعدة من القوائم <span class="badge">${fmt(c.disabledGames.length)}</span></div><div class="stack-s">
        ${c.disabledGames.length ? c.disabledGames.map((g) => `<div class="ops-row" style="cursor:default"><span class="t"><b dir="ltr">${esc(g)}</b></span><button class="btn btn-ghost btn-sm" data-pl-allow="${esc(g)}">إعادة</button></div>`).join('') : '<p class="muted small">لا ألعاب مستبعدة.</p>'}
        <div class="cluster"><select class="input" id="pl-ex" aria-label="لعبة لاستبعادها"><option value="">اختر لعبة…</option>${ids.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join('')}</select><button class="btn btn-ghost btn-sm" data-pl-ban>استبعاد</button></div>
        <p class="ops-note">ألعاب القمار المحاكى (recOff) مستبعدة دائماً من الشيفرة، ولا تحتاج إدخالاً هنا.</p></div></div>
    </div><div class="stack">
      <div class="panel"><div class="section-label">آخر الجلسات المنتهية <span class="badge">${fmt(S.sess.length)}</span></div><div class="stack-s">
        ${S.sess.length ? S.sess.map((s) => `<div class="ops-row" style="cursor:default"><span class="t"><b>${esc(s.name || '—')}</b><span class="muted small">${fmt(s.played)} من ${fmt(s.stages)} مراحل · ${fmt(s.participants)} مشارك · ${s.status === 'completed' ? 'مكتملة' : 'أُنهيت قبل اكتمالها'}</span></span><span class="muted small">${esc(when(s.endedAt))}</span></div>`).join('') : '<p class="muted small">لا جلسات مسجّلة بعد.</p>'}
        <p class="ops-note">ملخصات نتيجة القائمة فقط (لا بيانات المشاهدين ولا نقاط الحسابات).</p></div></div>
    </div></div>`;
  }
  function paint(v) { const m = $('#pl-main', v); if (m) m.innerHTML = body(); }
  async function saveCfg(v, patch, action, info) {
    const f = FB(); const n = Object.assign({}, S.cfg, patch);
    try { await f.setDoc(f.doc(f.db, 'config', 'playlists'), { enabled: n.enabled, maxGames: n.maxGames, disabledGames: n.disabledGames, updatedAt: f.serverTimestamp() }); S.cfg = n; try { await D.log(action, Object.assign({ resourceType: 'playlist' }, info || {})); } catch (e) {} UI.toast('حُفظ'); load(v); }
    catch (e) { UI.toast('رفضت القواعد الحفظ', 'bad'); }
  }
  Studio.actions['pl-reload'] = () => { const v = document.getElementById('view-playlists'); if (v) load(v); };
  Studio.register({ id: 'playlists', title: 'إدارة قوائم التشغيل', en: 'PLAYLISTS', icon: 'layers', desc: 'تفعيل الميزة، الحد الأقصى، استبعاد ألعاب، وملخصات الجلسات.',
    html() { return `<div class="ops-bar"><span class="grow muted small">قوائم الستريمرات خاصة بأصحابها ولا يراها المالك.</span><button class="btn btn-ghost btn-sm" data-act="pl-reload">${icon('refresh')}تحديث</button></div><div id="pl-main" style="margin-top:12px"></div>`; },
    mount(v) {
      if (!O.owner()) { v.innerHTML = O.denied(); return; }
      v.addEventListener('click', (e) => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-pl-save')) saveCfg(v, { enabled: $('#pl-c-on', v).checked, maxGames: Math.max(2, Math.min(12, +$('#pl-c-max', v).value || Core.DEF_MAX)) }, 'playlist.config.update', { resourceId: 'config/playlists' });
        else if (t.hasAttribute('data-pl-ban')) { const g = $('#pl-ex', v).value; if (g && !S.cfg.disabledGames.includes(g)) saveCfg(v, { disabledGames: S.cfg.disabledGames.concat([g]) }, 'playlist.game.exclude', { resourceId: g, targetName: g }); }
        else if (t.dataset.plAllow) saveCfg(v, { disabledGames: S.cfg.disabledGames.filter((x) => x !== t.dataset.plAllow) }, 'playlist.game.allow', { resourceId: t.dataset.plAllow, targetName: t.dataset.plAllow });
      });
      load(v);
    } });
})();
