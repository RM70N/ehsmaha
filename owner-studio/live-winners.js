/* لوحة الفائزين (للمالك): إعطاء/خصم/تحديد نقاط لأي لاعب، دمج حسابين، إنشاء لاعب بيوزر تيك توك، تغيير الاسم المعروض، حذف.
 * البحث بيوزر تيك توك أو باسم الحساب ولو بعدد قليل من الحروف مع اقتراحات من لوحة الفائزين الحالية.
 * يعمل على نفس بيانات اللوحة العامة (scoreLoad/scoreSave) فيتزامن مع Firestore تلقائياً كأي فوز عادي. */
(function () {
  'use strict';
  const { esc, icon, fmt, $, $$ } = UI, L = Studio.live, { H } = L;
  const GLOBAL = '__global__';
  const norm = (v) => String(v || '').trim().replace(/^@/, '').replace(/^(tiktok|twitch|kick|youtube):/i, '').toLowerCase();
  const strip = (v) => String(v || '').trim().replace(/^@/, '').replace(/^(tiktok|twitch|kick|youtube):/i, '');
  const load = () => { try { return H.scoreLoad() || {}; } catch (e) { return {}; } };
  const save = (db) => { H.scoreSave(db); try { H.renderScorePanel(L.G('scoreFilterStreamer') || null); } catch (e) {} };

  /* ---- فهرس الأشخاص: نفس الشخص = نفس المعرّف الثابت (sid) إن وُجد وإلا نفس اسم الحساب ---- */
  function people(db) {
    db = db || load();
    const map = new Map();
    Object.keys(db).forEach((streamer) => {
      const bucket = db[streamer] || {};
      Object.keys(bucket).forEach((key) => {
        const e = bucket[key]; if (!e || e.mergedInto) return;
        const id = e.sid || ('h:' + norm(key));
        let p = map.get(id);
        if (!p) { p = { id, nick: '', handle: strip(key), handles: new Set(), wins: 0, buckets: [] }; map.set(id, p); }
        p.handles.add(norm(key)); p.wins += (e.wins || 0);
        if (e.nickname) p.nick = e.nickname;
        p.buckets.push({ streamer, key, wins: e.wins || 0 });
      });
    });
    return Array.from(map.values());
  }
  function suggest(q, db) {
    const n = norm(q); if (!n) return [];
    const out = [];
    people(db).forEach((p) => {
      const nick = String(p.nick || '').toLowerCase();
      let score = -1;
      if (norm(p.handle) === n) score = 0;
      else if (norm(p.handle).startsWith(n) || nick.startsWith(n)) score = 1;
      else if (norm(p.handle).includes(n) || nick.includes(n)) score = 2;
      else p.handles.forEach((h) => { if (h.includes(n)) score = score < 0 ? 2 : Math.min(score, 2); });
      if (score >= 0) out.push({ p, score });
    });
    out.sort((a, b) => a.score - b.score || b.p.wins - a.p.wins);
    return out.slice(0, 8).map((x) => x.p);
  }
  const sugHtml = (list, q) => list.map((p) =>
    `<button type="button" class="u-row" data-pick="${esc(p.id)}" style="width:100%;text-align:start"><span class="av" aria-hidden="true">${esc([...String(p.nick || p.handle)][0] || '؟')}</span><span style="flex:1;min-width:0"><b>${esc(p.nick || p.handle)}</b><span class="hint" style="display:block">@${esc(p.handle)}</span></span><span class="chip" style="cursor:default;min-height:32px">${fmt(p.wins)} 🏆</span></button>`).join('') +
    (norm(q) && !list.some((p) => norm(p.handle) === norm(q)) ? `<button type="button" class="u-row" data-new="${esc(strip(q))}" style="width:100%;text-align:start"><span class="av" aria-hidden="true">+</span><span style="flex:1"><b>إضافة لاعب جديد</b><span class="hint" style="display:block">@${esc(strip(q))} — يوزر تيك توك غير موجود باللوحة</span></span></button>` : '');

  /* ---- العمليات على البيانات ---- */
  function keyFormat(db) {
    let pref = false;
    Object.values(db).some((b) => Object.keys(b || {}).some((k) => { if (/^tiktok:/i.test(k)) { pref = true; return true; } return false; }));
    return (h) => (pref ? 'tiktok:' : '') + strip(h);
  }
  function findEntry(db, streamer, person) {
    const b = db[streamer] || {};
    const keys = Object.keys(b).filter((k) => b[k] && !b[k].mergedInto && ((b[k].sid && person.id === b[k].sid) || person.handles.has(norm(k))));
    return keys.length ? keys[0] : null;
  }
  function applyPoints(person, streamer, amount, mode) {
    const db = load(); const mk = keyFormat(db);
    if (!db[streamer]) db[streamer] = {};
    let key = findEntry(db, streamer, person);
    if (!key) { key = mk(person.handle); db[streamer][key] = { nickname: person.nick || strip(person.handle), wins: 0, games: {} }; }
    const e = db[streamer][key]; const before = e.wins || 0;
    let next = mode === 'add' ? before + amount : mode === 'sub' ? before - amount : amount;
    next = Math.max(0, Math.round(next)); e.wins = next;
    if (!e.nickname) e.nickname = person.nick || strip(person.handle);
    save(db); return { before, after: next };
  }
  function rename(person, nick) {
    const db = load(); let n = 0;
    Object.keys(db).forEach((s) => { const b = db[s] || {}; Object.keys(b).forEach((k) => { const e = b[k]; if (e && !e.mergedInto && ((e.sid && e.sid === person.id) || person.handles.has(norm(k)))) { e.nickname = nick; n++; } }); });
    if (n) save(db); return n;
  }
  function remove(person) {
    const db = load(); let n = 0;
    Object.keys(db).forEach((s) => { const b = db[s] || {}; Object.keys(b).forEach((k) => { const e = b[k]; if (e && !e.mergedInto && ((e.sid && e.sid === person.id) || person.handles.has(norm(k)))) { b[k] = { nickname: e.nickname || k, wins: 0, games: {}, mergedInto: '__removed__' }; n++; } }); });
    if (n) save(db); return n;
  }

  /* ---- الواجهة ---- */
  let sel = null, notice = '';
  const personById = (id) => people().find((p) => p.id === id) || null;
  function box(label, inner) { return `<div class="panel stack-s" style="margin-bottom:16px"><div class="section-label">${label}</div>${inner}</div>`; }
  function searchBox(id, ph, extra) { return `<div class="search"><label class="sr-only" for="${id}">${esc(ph)}</label>${icon('search')}<input id="${id}" class="input" placeholder="${esc(ph)}" autocomplete="off" ${extra || ''}></div><div id="${id}-sug" class="stack-s" style="margin-top:8px"></div>`; }

  function detail(p) {
    if (!p) return `<p class="hint">ابحث عن لاعب أو اكتب يوزر تيك توك جديد لتبدأ.</p>`;
    const db = load(); const buckets = Object.keys(db).filter((s) => findEntry(db, s, p));
    const opts = [GLOBAL].concat(buckets.filter((s) => s !== GLOBAL)).concat(Object.keys(db).filter((s) => !buckets.includes(s) && s !== GLOBAL).slice(0, 300));
    const def = buckets.length === 1 ? buckets[0] : (buckets.length ? p.buckets.slice().sort((a, b) => b.wins - a.wins)[0].streamer : GLOBAL);
    const label = (s) => (s === GLOBAL ? 'عام (بدون ستريمر محدد)' : '@' + s) + (buckets.includes(s) ? ' — عنده ' + fmt((p.buckets.find((x) => x.streamer === s) || {}).wins || 0) : '');
    return `
      <div class="cluster" style="justify-content:space-between;align-items:center;margin-bottom:12px">
        <div><div class="h2" style="font-size:22px">${esc(p.nick || p.handle)}</div><div class="hint">@${esc(p.handle)}${p.handles.size > 1 ? ' · حسابات مرتبطة: ' + esc(Array.from(p.handles).join('، ')) : ''}</div></div>
        <span class="chip" style="cursor:default">المجموع <b class="num">${fmt(p.wins)}</b> 🏆</span>
      </div>
      ${p.buckets.length ? `<div class="stack-s" style="margin-bottom:14px">${p.buckets.map((b) => `<div class="cluster" style="justify-content:space-between"><span>${b.streamer === GLOBAL ? 'عام' : '@' + esc(b.streamer)}</span><b class="num">${fmt(b.wins)}</b></div>`).join('')}</div>` : '<p class="hint">لاعب جديد: ما عنده نقاط بعد.</p>'}
      <div class="field"><label for="wn-amt">عدد النقاط</label><input id="wn-amt" class="input" type="number" min="0" step="1" value="1"></div>
      <div class="field"><label for="wn-st">عند أي ستريمر</label><select id="wn-st" class="input">${opts.map((s) => `<option value="${esc(s)}" ${s === def ? 'selected' : ''}>${esc(label(s))}</option>`).join('')}</select></div>
      <div class="cluster" style="gap:8px;margin-top:10px;flex-wrap:wrap">
        <button class="btn btn-primary" data-op="add">${icon('plus')}إضافة نقاط</button>
        <button class="btn btn-ghost" data-op="sub">خصم نقاط</button>
        <button class="btn btn-ghost" data-op="set">تحديد الرقم بالضبط</button>
      </div>
      <div class="cluster" style="gap:8px;margin-top:14px;flex-wrap:wrap">
        <button class="btn btn-ghost btn-sm" data-act="rename">تغيير الاسم المعروض</button>
        <button class="btn btn-ghost btn-sm" data-act="mergeFrom">دمجه مع حساب آخر</button>
        <button class="btn btn-ghost btn-sm" data-act="remove" style="color:var(--bad,#f87171)">حذف من اللوحة</button>
      </div>`;
  }

  Studio.register({
    id: 'winners', title: 'لوحة الفائزين', en: 'WINNERS CONTROL', icon: 'trophy',
    desc: 'أعطِ نقاطاً لأي لاعب بيوزر تيك توك أو اسم الحساب، وادمج حسابين، وتحكّم بكل شيء في لوحة الفائزين.',
    html() {
      return `<div class="split">
        <div>${box('١) ابحث عن لاعب (يوزر تيك توك أو اسم الحساب — يكفي كم حرف)', searchBox('wn-q', 'اكتب كم حرف من يوزر تيك توك أو الاسم…'))}
          ${box('٢) دمج حسابين', `<p class="hint">مثلاً لاعب غيّر اسم حسابه: اكتب القديم والجديد وتنتقل كل فوزاته للجديد.</p>
            <div class="field"><label for="mg-old">الحساب القديم</label>${searchBox('mg-old', 'اكتب كم حرف…')}</div>
            <div class="field"><label for="mg-new">الحساب الجديد (يبقى هذا)</label>${searchBox('mg-new', 'اكتب كم حرف…')}</div>
            <div id="mg-info" class="hint" style="min-height:22px"></div>
            <button class="btn btn-primary" id="mg-go">${icon('check')}دمج الفوزات</button>`)}
        </div>
        <aside class="sticky"><div class="panel" id="wn-detail" aria-live="polite">${detail(sel)}</div></aside>
      </div>`;
    },
    mount(v) {
      const paintDetail = () => { sel = sel ? personById(sel.id) || sel : null; $('#wn-detail', v).innerHTML = detail(sel); };
      const bindSearch = (id, onPick) => {
        const inp = $('#' + id, v), out = $('#' + id + '-sug', v);
        const draw = () => { const q = inp.value; out.innerHTML = q.trim() ? sugHtml(suggest(q), q) : ''; };
        inp.addEventListener('input', draw);
        out.addEventListener('click', (e) => {
          const b = e.target.closest('[data-pick],[data-new]'); if (!b) return;
          if (b.dataset.pick) { const p = personById(b.dataset.pick); if (p) onPick(p, inp, out); }
          else { const h = b.dataset.new; onPick({ id: 'h:' + norm(h), nick: '', handle: h, handles: new Set([norm(h)]), wins: 0, buckets: [] }, inp, out); }
        });
        return { inp, out };
      };
      bindSearch('wn-q', (p, inp, out) => { sel = p; inp.value = ''; out.innerHTML = ''; paintDetail(); });
      const mgOld = bindSearch('mg-old', (p, inp, out) => { inp.value = p.handle; out.innerHTML = ''; mgInfo(); });
      const mgNew = bindSearch('mg-new', (p, inp, out) => { inp.value = p.handle; out.innerHTML = ''; mgInfo(); });
      const mgInfo = () => {
        const o = mgOld.inp.value, n = mgNew.inp.value, el = $('#mg-info', v);
        if (!norm(o) || !norm(n)) { el.textContent = ''; return; }
        if (norm(o) === norm(n)) { el.textContent = 'الحسابان متطابقان.'; return; }
        try { const i = H.lbMergePlan(o, n); el.textContent = i.plan.length ? `فوزات القديم ${fmt(i.oldWins)} + الجديد ${fmt(i.newWins)} = ${fmt(i.oldWins + i.newWins)} 🏆 (تُحسب على الحساب الجديد)` : 'ما لقيت فوزات للحساب القديم.'; } catch (e) { el.textContent = ''; }
      };
      mgOld.inp.addEventListener('input', mgInfo); mgNew.inp.addEventListener('input', mgInfo);
      $('#mg-go', v).onclick = async () => {
        const o = mgOld.inp.value, n = mgNew.inp.value;
        if (!norm(o) || !norm(n) || norm(o) === norm(n)) { UI.toast('اكتب حسابين مختلفين', 'bad'); return; }
        const r = H.lbMergeApply(o, n);
        if (!r.ok) { UI.toast(r.msg || 'ما لقيت فوزات للحساب القديم', 'bad'); return; }
        UI.toast('تم الدمج: المجموع ' + fmt(r.total) + ' 🏆'); mgOld.inp.value = ''; mgNew.inp.value = ''; $('#mg-info', v).textContent = ''; paintDetail();
      };
      $('#wn-detail', v).addEventListener('click', async (e) => {
        if (!sel) return;
        const op = e.target.closest('[data-op]');
        if (op) {
          const amt = Math.round(+$('#wn-amt', v).value); const st = $('#wn-st', v).value;
          if (!(amt >= 0) || (op.dataset.op !== 'set' && amt < 1)) { UI.toast('اكتب عدد نقاط صحيح', 'bad'); return; }
          const r = applyPoints(sel, st, amt, op.dataset.op);
          UI.toast(`تم: ${fmt(r.before)} ← ${fmt(r.after)} 🏆`); paintDetail(); return;
        }
        const act = e.target.closest('[data-act]'); if (!act) return;
        if (act.dataset.act === 'rename') {
          const m = UI.modal({ title: 'تغيير الاسم المعروض', html: `<div class="field"><label for="rn-v">الاسم الجديد</label><input id="rn-v" class="input" value="${esc(sel.nick || sel.handle)}"></div>`, foot: '<button class="btn btn-primary" data-ok>حفظ</button><button class="btn btn-ghost" data-no>تراجع</button>' });
          m.el.querySelector('[data-no]').onclick = m.close;
          m.el.querySelector('[data-ok]').onclick = () => { const nv = m.el.querySelector('#rn-v').value.trim(); if (!nv) return; rename(sel, nv); m.close(); UI.toast('تم تغيير الاسم'); paintDetail(); };
        } else if (act.dataset.act === 'mergeFrom') {
          mgOld.inp.value = sel.handle; mgNew.inp.focus(); mgInfo(); UI.toast('اكتب الحساب الجديد في خانة «دمج حسابين»');
        } else if (act.dataset.act === 'remove') {
          if (await UI.confirm({ title: 'حذف من لوحة الفائزين', text: 'حذف «' + (sel.nick || sel.handle) + '» ونقاطه (' + fmt(sel.wins) + ') من اللوحة؟', label: 'حذف', danger: true })) { remove(sel); sel = null; UI.toast('تم الحذف'); paintDetail(); }
        }
      });
    },
    refresh(v) { const d = $('#wn-detail', v); if (d) { sel = sel ? personById(sel.id) || sel : null; d.innerHTML = detail(sel); } }
  });
  window.__ownerWinners = { people, suggest, applyPoints, rename, remove, norm };
})();
