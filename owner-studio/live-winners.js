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
    next = Math.max(0, Math.round(next)); e.wins = next; e.ownerEditAt = Date.now();   // الأحدث يفوز عند المزامنة (يمنع رجوع الخصم من نسخة قديمة)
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

  /* دمج لاعبين كاملين (كل حساباتهما بكل الستريمرز): نقاط الأول تنضم للثاني ويُعلَّم سجل الأول «مدموج» */
  function mergePeople(from, to) {
    const db = load(); const mk = keyFormat(db); let moved = 0;
    const streamers = new Set(from.buckets.map((b) => b.streamer));
    streamers.forEach((streamer) => {
      const b = db[streamer] || {}; const now = Date.now();
      const fromKeys = Object.keys(b).filter((k) => b[k] && !b[k].mergedInto && ((b[k].sid && b[k].sid === from.id) || from.handles.has(norm(k))));
      if (!fromKeys.length) return;
      let tk = findEntry(db, streamer, to);
      if (!tk) { tk = mk(to.handle); b[tk] = { nickname: to.nick || strip(to.handle), wins: 0, games: {} }; }
      const t = b[tk]; t.games = t.games || {};
      fromKeys.forEach((k) => {
        const e = b[k]; if (k === tk) return;
        t.wins = (t.wins || 0) + (e.wins || 0); moved += (e.wins || 0);
        Object.entries(e.games || {}).forEach(([g, c]) => { t.games[g] = (t.games[g] || 0) + (c || 0); });
        if (e.sid && !t.sid) t.sid = e.sid;   // نفس الشخص لو لعب بالاسم القديم لاحقاً تكمل نقاطه على السجل الجديد
        b[k] = { nickname: e.nickname || k, wins: 0, games: {}, mergedInto: tk };
      });
      t.ownerEditAt = now;
    });
    if (moved || streamers.size) save(db); return moved;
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

  /* ---- لوحة الفائزين كاملة: صف لكل لاعب مع «تعديل الفوزات» و«دمج»، ووضع «تحديد الدمج» لاختيار حسابين ودمجهما ---- */
  function openBoard(onChange) {
    let mergeMode = false, picked = [], filter = '';
    const m = UI.modal({ title: 'لوحة الفائزين كاملة', wide: true, html: '<div id="bd-root"></div>' });
    const root = m.el.querySelector('#bd-root');
    const ranked = () => people().sort((a, b) => b.wins - a.wins);
    function paint() {
      const all = ranked(); const f = norm(filter);
      const list = f ? all.filter((p) => norm(p.handle).includes(f) || String(p.nick || '').toLowerCase().includes(f) || Array.from(p.handles).some((h) => h.includes(f))) : all;
      const rows = list.slice(0, 300).map((p) => {
        const idx = all.indexOf(p) + 1; const on = picked.includes(p.id);
        return `<div class="u-row" data-id="${esc(p.id)}" style="gap:10px;${on ? 'outline:2px solid #7C3AED;' : ''}">
          ${mergeMode ? `<input type="checkbox" data-chk ${on ? 'checked' : ''} aria-label="تحديد" style="width:22px;height:22px">` : ''}
          <b class="num" style="min-width:34px">${idx}</b>
          <span style="flex:1;min-width:0"><b>${esc(p.nick || p.handle)}</b><span class="hint" style="display:block">@${esc(p.handle)}${p.handles.size > 1 ? ' (+' + (p.handles.size - 1) + ')' : ''}</span></span>
          <span class="chip" style="cursor:default;min-height:32px">${fmt(p.wins)} 🏆</span>
          ${mergeMode ? '' : '<button class="btn btn-ghost btn-sm" data-edit>تعديل الفوزات</button><button class="btn btn-ghost btn-sm" data-merge>دمج</button>'}
        </div>`; }).join('');
      root.innerHTML = `<div class="cluster" style="gap:8px;margin-bottom:12px;flex-wrap:wrap;align-items:center">
          <div class="search" style="flex:1;min-width:200px"><label class="sr-only" for="bd-q">بحث</label>${icon('search')}<input id="bd-q" class="input" placeholder="ابحث باسم الحساب أو يوزر تيك توك…" autocomplete="off" value="${esc(filter)}"></div>
          <button class="btn ${mergeMode ? 'btn-primary' : 'btn-ghost'}" id="bd-mode">${mergeMode ? 'إلغاء تحديد الدمج' : 'تحديد الدمج'}</button>
          ${mergeMode ? `<button class="btn btn-primary" id="bd-do" ${picked.length === 2 ? '' : 'disabled'}>دمج المحدد (${picked.length}/2)</button>` : ''}
        </div>
        ${mergeMode ? '<p class="hint">حدّد حسابين ثم اضغط «دمج المحدد» واختر أيهما يبقى.</p>' : ''}
        <div class="stack-s" id="bd-rows" style="max-height:60vh;overflow:auto">${rows || '<p class="hint">لا نتائج.</p>'}</div>
        <p class="hint" style="margin-top:8px">${fmt(list.length)} لاعب${list.length > 300 ? ' (أول 300)' : ''}</p>`;
      const q = root.querySelector('#bd-q'); q.addEventListener('input', () => { filter = q.value; const pos = q.selectionStart; paint(); const nq = root.querySelector('#bd-q'); nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (e) {} });
    }
    const personOf = (el) => { const r = el.closest('[data-id]'); return r ? personById(r.dataset.id) : null; };
    function editModal(p) {
      const db = load(); const buckets = Object.keys(db).filter((x) => findEntry(db, x, p));
      const st = buckets.length ? buckets : [GLOBAL];
      const em = UI.modal({ title: 'تعديل فوزات: ' + (p.nick || p.handle), html: `
        <p class="hint">@${esc(p.handle)} — المجموع الحالي ${fmt(p.wins)} 🏆</p>
        <div class="field"><label for="ed-amt">عدد النقاط</label><input id="ed-amt" class="input" type="number" min="0" step="1" value="1"></div>
        <div class="field"><label for="ed-st">عند أي ستريمر</label><select id="ed-st" class="input">${st.map((x) => `<option value="${esc(x)}">${x === GLOBAL ? 'عام' : '@' + esc(x)} — ${fmt((p.buckets.find((b) => b.streamer === x) || {}).wins || 0)}</option>`).join('')}</select></div>`,
        foot: '<button class="btn btn-primary" data-op="add">إضافة</button><button class="btn btn-ghost" data-op="sub">خصم</button><button class="btn btn-ghost" data-op="set">تحديد الرقم</button>' });
      em.el.querySelectorAll('[data-op]').forEach((b) => { b.onclick = () => {
        const amt = Math.round(+em.el.querySelector('#ed-amt').value); const op = b.dataset.op;
        if (!(amt >= 0) || (op !== 'set' && amt < 1)) { UI.toast('اكتب عدد نقاط صحيح', 'bad'); return; }
        const r = applyPoints(p, em.el.querySelector('#ed-st').value, amt, op);
        UI.toast(`تم: ${fmt(r.before)} ← ${fmt(r.after)} 🏆`); em.close(); paint(); onChange && onChange();
      }; });
    }
    function mergeModal(a, b) {
      const mm = UI.modal({ title: 'دمج حسابين', html: `<p class="hint">اختر الحساب الذي يبقى (تنتقل إليه كل الفوزات):</p>
        <div class="stack-s">${[a, b].map((p, i) => `<label class="u-row" style="gap:10px;cursor:pointer"><input type="radio" name="keep" value="${i}" ${i === 1 ? 'checked' : ''}><span style="flex:1"><b>${esc(p.nick || p.handle)}</b><span class="hint" style="display:block">@${esc(p.handle)}</span></span><span class="chip" style="cursor:default;min-height:32px">${fmt(p.wins)} 🏆</span></label>`).join('')}</div>
        <p class="hint" id="mm-sum" style="margin-top:10px">المجموع بعد الدمج: <b class="num">${fmt(a.wins + b.wins)}</b> 🏆</p>`,
        foot: '<button class="btn btn-primary" data-ok>دمج</button><button class="btn btn-ghost" data-no>تراجع</button>' });
      mm.el.querySelector('[data-no]').onclick = mm.close;
      mm.el.querySelector('[data-ok]').onclick = () => {
        const keep = +mm.el.querySelector('input[name=keep]:checked').value; const to = keep ? b : a, from = keep ? a : b;
        const moved = mergePeople(from, to); mm.close(); picked = []; mergeMode = false;
        UI.toast(`تم الدمج: ${fmt(moved)} نقطة انتقلت إلى «${to.nick || to.handle}»`); paint(); onChange && onChange();
      };
    }
    root.addEventListener('click', (e) => {
      if (e.target.closest('#bd-mode')) { mergeMode = !mergeMode; picked = []; paint(); return; }
      if (e.target.closest('#bd-do')) { const [a, b] = picked.map(personById); if (a && b) mergeModal(a, b); return; }
      const row = e.target.closest('[data-id]'); if (!row) return; const p = personOf(row); if (!p) return;
      if (e.target.closest('[data-edit]')) { editModal(p); return; }
      if (e.target.closest('[data-merge]')) { mergeMode = true; picked = [p.id]; paint(); UI.toast('حدّد الحساب الثاني ثم «دمج المحدد»'); return; }
      if (mergeMode && !e.target.closest('button')) { picked = picked.includes(p.id) ? picked.filter((x) => x !== p.id) : picked.length < 2 ? picked.concat(p.id) : [picked[1], p.id]; paint(); }
    });
    paint();
  }

  Studio.register({
    id: 'winners', title: 'لوحة الفائزين', en: 'WINNERS CONTROL', icon: 'trophy',
    desc: 'أعطِ نقاطاً لأي لاعب بيوزر تيك توك أو اسم الحساب، وادمج حسابين، وتحكّم بكل شيء في لوحة الفائزين.',
    html() {
      return `<div class="split">
        <div><button class="btn btn-primary" id="wn-board" style="width:100%;margin-bottom:16px">${icon('trophy')}عرض لوحة الفائزين كاملة (تعديل ودمج)</button>
          ${box('١) ابحث عن لاعب (يوزر تيك توك أو اسم الحساب — يكفي كم حرف)', searchBox('wn-q', 'اكتب كم حرف من يوزر تيك توك أو الاسم…'))}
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
      $('#wn-board', v).onclick = () => openBoard(() => paintDetail());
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
