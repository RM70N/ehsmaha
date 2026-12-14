/* دمج الألعاب (gamefusion) — الطبقة الدائمة الخفيفة: المسار، حفظ دمجات الستريمر بحسابه، كروت المكتبة، وتحميل الواجهة الثقيلة كسولاً.
   لا تعتمد على محرك الدمج: المحرك/العوالم/الأغلفة/الواجهة (game-fusion/*.js) تُحمَّل عند أول فتح فقط. */
(function () {
  'use strict';
  var SELF = 'gamefusion', COL = 'gameFusions', LEGACY = 'ehs.gamefusion.v1', LS = 'ehs.gamefusion.v2.';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var uid = function () { try { return (typeof currentUser !== 'undefined' && currentUser && currentUser.uid) || null; } catch (e) { return null; } };
  var toast = function (m) { try { window.toast(m); } catch (e) {} };

  /* ══ المخزن: Firestore (gameFusions/{fusionId}) + نسخة محلية لكل حساب ══
     السجل المحلي: {id,name,base,add,rulesVersion,settings,style,created,lastPlayed,updated,sync}
     مستند السحابة: {fusionId,ownerUid,name,baseGameId,secondaryGameId,settings,rulesVersion,coverStyle,createdAt,updatedAt,lastPlayedAt}
     لا غلاف مخزَّن: يُركَّب من coverStyle + اللعبتين + الاسم. */
  var items = [], loadedUid = undefined, listeners = [], dels = [], busy = null;
  var key = function (u) { return LS + (u || 'guest'); };
  function lsRead(u) { try { var v = JSON.parse(localStorage.getItem(key(u)) || '{}'); return { items: Array.isArray(v.items) ? v.items : [], dels: Array.isArray(v.dels) ? v.dels : [] }; } catch (e) { return { items: [], dels: [] }; } }
  function lsWrite() { try { localStorage.setItem(key(loadedUid || null), JSON.stringify({ items: items, dels: dels })); return true; } catch (e) { return false; } }
  function emit() { listeners.forEach(function (f) { try { f(); } catch (e) { console.warn('[fusion] listener', e); } }); }
  var toCloud = function (f, u) { return { fusionId: f.id, ownerUid: u, name: String(f.name).slice(0, 60), baseGameId: f.base, secondaryGameId: f.add, settings: f.settings || {}, rulesVersion: f.rulesVersion || 1, coverStyle: f.style | 0, createdAt: Date.parse(f.created) || Date.now(), updatedAt: f.updated || Date.now(), lastPlayedAt: f.lastPlayed ? (Date.parse(f.lastPlayed) || null) : null }; };
  var fromCloud = function (d) { return { id: d.fusionId, name: d.name, base: d.baseGameId, add: d.secondaryGameId, rulesVersion: d.rulesVersion || 1, settings: d.settings || {}, style: d.coverStyle | 0, created: new Date(d.createdAt || Date.now()).toISOString(), lastPlayed: d.lastPlayedAt ? new Date(d.lastPlayedAt).toISOString() : null, updated: d.updatedAt || 0, sync: 'cloud' }; };
  var why = function (e) { var c = (e && (e.code || e.message)) || ''; return /permission/.test(c) ? 'صلاحية الحفظ السحابي غير مفعّلة بعد على الخادم' : /unavailable|network|timeout/i.test(c) ? 'تعذّر الاتصال بالخادم' : 'تعذّر الحفظ السحابي'; };
  var dbReady = function () { try { return !!(uid() && typeof fb !== 'undefined' && fb && fb.db); } catch (e) { return false; } };

  var Store = {
    list: function () { return items.slice().sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); }); },
    get: function (id) { return items.filter(function (f) { return f.id === id; })[0]; },
    onChange: function (fn) { listeners.push(fn); },
    uid: function () { return loadedUid || null; },
    put: function (f, o) {
      o = o || {};
      var rec = Object.assign({}, f, { updated: Date.now() }); delete rec.cover; delete rec.rules;
      items = items.filter(function (x) { return x.id !== rec.id; }); items.unshift(rec); dels = dels.filter(function (d) { return d !== rec.id; });
      var okLocal = lsWrite(); emit();
      var u = uid();
      if (!u) { rec.sync = 'local'; lsWrite(); return Promise.resolve({ local: okLocal, cloud: false, why: 'سجّل الدخول لتحفظه بحسابك وتصل له من أي جهاز' }); }
      if (!dbReady()) return Promise.resolve({ local: okLocal, cloud: false, why: 'قاعدة البيانات غير جاهزة' });
      return fb.setDoc(fb.doc(fb.db, COL, rec.id), toCloud(rec, u)).then(function () { rec.sync = 'cloud'; lsWrite(); return { local: okLocal, cloud: true }; }, function (e) { rec.sync = 'local'; lsWrite(); console.warn('[fusion] save', e); return { local: okLocal, cloud: false, why: why(e) }; });
    },
    remove: function (id) {
      var f = Store.get(id); items = items.filter(function (x) { return x.id !== id; });
      if (dels.indexOf(id) < 0) dels.push(id); lsWrite(); emit();
      if (!dbReady()) return Promise.resolve({ cloud: false });
      return fb.deleteDoc(fb.doc(fb.db, COL, id)).then(function () { dels = dels.filter(function (d) { return d !== id; }); lsWrite(); return { cloud: true }; }, function (e) { console.warn('[fusion] delete', e); return { cloud: false, why: why(e) }; });
    },
    /* يقرأ دمجات الحساب من Firestore ويدمجها مع المحلي (الأحدث يفوز) ثم يرفع ما لم يُرفع */
    loadCloud: function () {
      var u = uid(); if (!u || !dbReady()) return Promise.resolve(false);
      return fb.getDocs(fb.query(fb.collection(fb.db, COL), fb.where('ownerUid', '==', u))).then(function (snap) {
        if (uid() !== u) return false;
        var remote = {}; snap.docs.forEach(function (d) { var x = d.data(); if (x && x.fusionId && x.ownerUid === u) remote[x.fusionId] = fromCloud(x); });
        var byId = {}; items.forEach(function (f) { byId[f.id] = f; });
        var out = [], push = [];
        Object.keys(remote).forEach(function (id) { if (dels.indexOf(id) >= 0) return; var l = byId[id]; if (l && (l.updated || 0) > (remote[id].updated || 0)) { out.push(l); push.push(l); } else out.push(remote[id]); });
        items.forEach(function (l) { if (!remote[l.id]) { out.push(l); push.push(l); } });   // محلي لم يُرفع بعد
        items = out; lsWrite(); emit();
        dels.slice().forEach(function (id) { fb.deleteDoc(fb.doc(fb.db, COL, id)).then(function () { dels = dels.filter(function (d) { return d !== id; }); lsWrite(); }, function () {}); });
        push.forEach(function (l) { fb.setDoc(fb.doc(fb.db, COL, l.id), toCloud(l, u)).then(function () { l.sync = 'cloud'; lsWrite(); }, function (e) { console.warn('[fusion] sync', e); }); });
        return true;
      }, function (e) { console.warn('[fusion] load', e); return false; });
    }
  };
  /* تبدّل الحساب: نحمّل نسخة هذا الحساب المحلية فوراً ثم نكمل من السحابة. الخروج يُفرغ دمجات الحساب السابق من الذاكرة */
  function watch() {
    var u = uid();
    if (u === loadedUid) return;
    loadedUid = u; var l = lsRead(u); items = l.items; dels = l.dels;
    if (u) { try { var old = JSON.parse(localStorage.getItem(LEGACY) || '[]'); if (Array.isArray(old) && old.length) { old.forEach(function (f) { if (f && f.base && f.add && !Store.get(f.id)) items.push({ id: f.id, name: f.name, base: f.base, add: f.add, rulesVersion: f.rulesVersion || 1, settings: f.settings || {}, style: f.style | 0, created: f.created, lastPlayed: f.lastPlayed || null, updated: Date.now(), sync: 'local' }); }); localStorage.removeItem(LEGACY); } } catch (e) {} }
    lsWrite(); emit(); if (u) Store.loadCloud().then(function () { if (u === loadedUid) syncCards(); });
  }
  setInterval(watch, 1500); watch();
  window.EhsFusionStore = Store;

  /* ══ كروت المكتبة: «الدمجات المحفوظة» تدخل سجل الألعاب الحقيقي فتظهر في مكتبة الستريمر كأي لعبة (بحث/مفضلة/تصنيف) ══ */
  var REG = function () { return document.querySelector('#pg-home .hlob-registry'); };
  var CATNAME = { chat: 'chat', teams: 'teams', luck: 'luck', guess: 'guess', '3d': '3d' };
  function regInfo(tag) { var c = document.querySelector('#pg-home .hlob-registry .gcard[data-tag="' + tag + '"]'); return c ? { cat: c.dataset.category || 'luck', name: (c.querySelector('.gcard-name') || {}).textContent || tag } : null; }
  function syncCards() {
    var reg = REG(); if (!reg) return;
    [].forEach.call(reg.querySelectorAll('.gcard[data-fusion]'), function (c) { c.remove(); });
    Store.list().forEach(function (f) {
      var b = regInfo(f.base), a = regInfo(f.add); if (!b || !a || f.base === f.add) return;
      var el = document.createElement('div'); el.className = 'gcard'; el.dataset.tag = 'gf-' + f.id; el.dataset.fusion = f.id; el.dataset.feature = 'fusion-saved';
      el.dataset.category = CATNAME[b.cat] ? b.cat : 'mix'; el.dataset.extraCats = 'mix';
      var nm = b.name.replace(/\s+/g, ' ').trim(), nm2 = a.name.replace(/\s+/g, ' ').trim();
      el.dataset.short = 'دمج خاص: ' + nm + ' × ' + nm2;
      el.setAttribute('onclick', "goGameFusionRun('" + String(f.id).replace(/[^\w-]/g, '') + "')");
      el.innerHTML = '<span class="badge" data-badge-slot></span><div class="gcard-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/></svg></div><div class="gcard-name">' + esc(f.name) + '</div><div class="gcard-desc">دمج خاص يجمع ' + esc(nm) + ' و' + esc(nm2) + ' في جولة واحدة بقواعد مشتركة. من صنعك أنت وحدك تراه وتشغّله.</div><div class="gcard-tags"><span class="gcard-tag" style="background:rgba(255,197,61,.16);color:#FFC53D;">دمج خاص</span></div>';
      reg.appendChild(el);
    });
    try { if (typeof gamesPinButtonsInject === 'function') gamesPinButtonsInject(); if (typeof gamesPinButtonsSyncAll === 'function') gamesPinButtonsSyncAll(); } catch (e) {}
  }
  Store.onChange(function () { clearTimeout(Store._t); Store._t = setTimeout(syncCards, 50); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncCards); else syncCards();
  window.addEventListener('load', function () { setTimeout(syncCards, 600); });

  /* غلاف الكرت داخل المكتبة (CSS فقط، من أغلفة الألعاب الحقيقية بدون تحميل أي ملف ثقيل) */
  var art = function (id) { return window.EhsHomeArt ? window.EhsHomeArt(id) : ''; };
  window.EhsFusionCover = {
    main: function () { return '<div class="gfc gfc-main" aria-hidden="true"><div class="gfc-h h1">' + art('cw') + '</div><div class="gfc-h h2">' + art('rou') + '</div><div class="gfc-core"><i></i><i></i><img src="/assets/branding/icon-96.png" alt=""></div><span class="gfc-say">اصنع دمجك</span></div>'; },
    saved: function (tag) { var f = Store.get(String(tag).replace(/^gf-/, '')); if (!f) return ''; return '<div class="gfc" aria-hidden="true"><div class="gfc-h h1">' + art(f.add) + '</div><div class="gfc-h h2">' + art(f.base) + '</div><div class="gfc-core"><i></i><i></i><img src="/assets/branding/icon-96.png" alt=""></div><span class="gfc-seal">دمج خاص</span></div>'; }
  };
  window.EhsFusionHome = {
    /* أزرار «تعديل/حذف» داخل لوحة تفاصيل الكرت للدمج المحفوظ */
    decoratePanel: function (tag, body) {
      if (!body || String(tag).indexOf('gf-') !== 0) return;
      var id = String(tag).slice(3), box = body.querySelector('.gf-own'); if (box) box.remove();
      box = document.createElement('div'); box.className = 'gf-own';
      box.innerHTML = '<button type="button" class="btn btn-gh btn-sm" data-gf="edit">تعديل الدمج</button><button type="button" class="btn btn-gh btn-sm" data-gf="del">حذف الدمج</button>';
      box.querySelector('[data-gf=edit]').onclick = function () { window.goGameFusionEdit(id); };
      box.querySelector('[data-gf=del]').onclick = function () { var f = Store.get(id); if (f && confirm('تحذف «' + f.name + '»؟ الألعاب الأساسية ما تتأثر.')) Store.remove(id).then(function (r) { toast(r.cloud === false && r.why ? 'انحذف من هذا الجهاز، وتعذّر الحذف من الحساب: ' + r.why : 'انحذف الدمج'); }); };
      body.appendChild(box);
    }
  };

  /* ══ التحميل الكسول: المحرك ← العوالم ← الأغلفة ← الواجهة ══ */
  var base = '/game-fusion/', booted = null, api = null;
  function load(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = base + src; s.async = false; s.onload = res; s.onerror = function () { rej(new Error('تعذّر تحميل ' + src)); }; document.head.appendChild(s); }); }

  /* ══ مكتبة الألعاب الحقيقية: سجل الصفحة الرئيسية هو المصدر (لا قائمة ثابتة) ══
     تُستبعد: gamefusion/dailymix/الدمجات المحفوظة (data-feature)، والألعاب المعطّلة، وما ليس له عقدة توافق جاهزة */
  var CAT_AR = { chat: 'شات جماعي', teams: 'فرق', luck: 'حظ وإقصاء', guess: 'تخمين', '3d': 'ثلاثية الأبعاد' };
  function registryGames() {
    return [].slice.call(document.querySelectorAll('#pg-home .hlob-registry .gcard[data-tag]')).filter(function (c) { return !c.dataset.feature && c.dataset.tag !== SELF && c.dataset.tag !== 'dailymix'; }).map(function (c) {
      var slot = c.querySelector('[data-badge-slot]'), b = slot ? ['maintenance', 'new', 'update'].filter(function (x) { return slot.classList.contains(x); })[0] || '' : '';
      var t = function (s) { var e = c.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
      return { id: c.dataset.tag, name: t('.gcard-name') || c.dataset.tag, desc: t('.gcard-desc'), cat: CAT_AR[c.dataset.category] ? c.dataset.category : 'luck', extra: c.dataset.extraCats || '', badge: b === 'new' ? 'badge new' : 'badge', off: c.classList.contains('disabled') || b === 'maintenance' };
    });
  }
  function buildData(F) {
    var ART = window.EHS_FUSION_ART || { covers: {}, col: {}, logo: '' }, all = registryGames(), ok = [], skipped = [];
    all.forEach(function (g) { var ct = F.contract(g.id); if (g.off) skipped.push({ id: g.id, why: 'معطّلة مؤقتاً' }); else if (!ct.ready) skipped.push({ id: g.id, why: 'لا عقدة توافق: ' + ct.missing.join(',') }); else ok.push(g); });
    return { games: ok, covers: ART.covers, col: ART.col, logo: ART.logo || '/assets/branding/icon-96.png', skipped: skipped };
  }
  var D = null;
  function ensure() {
    if (booted) return booted.then(function () { var d = buildData(window.Fusion); D.games.length = 0; d.games.forEach(function (g) { D.games.push(g); }); D.skipped = d.skipped; if (api) api.refresh(); return api; });
    booted = Promise.resolve().then(function () { return window.Fusion ? 0 : load('engine.js'); }).then(function () { return window.Kits ? 0 : load('worlds.js'); }).then(function () { return window.EhsFusionRenderers ? 0 : load('renderers.js'); }).then(function () { return window.EHS_FUSION_ART ? 0 : load('fusion-art.js'); }).then(function () { return window.EhsFusionBoot ? 0 : load('fusion.js'); }).then(function () {
      D = buildData(window.Fusion); api = window.EhsFusionBoot(D); window.EhsFusion.api = api; window.EhsFusion.data = D; return api;
    }).catch(function (e) { booted = null; console.error('[fusion]', e); toast('تعذّر تحميل دمج الألعاب، حاول مرة ثانية'); throw e; });
    return booted;
  }
  function openPage(fn) { try { window.show('gamefusion'); } catch (e) { return; } ensure().then(fn).catch(function () {}); }
  window.EhsFusion = { open: function () { openPage(function (a) { a.S.cfg = null; a.S.editing = null; a.openLab(); }); }, ensure: ensure, Store: Store, registryGames: registryGames, syncCards: syncCards };
  window.goGameFusion = function (preset) { openPage(function (a) { a.openLab(typeof preset === 'string' ? preset : undefined); }); };
  window.goGameFusionRun = function (id) { openPage(function (a) { var f = Store.get(id); if (!f) return a.toast('هذا الدمج غير موجود في حسابك'); if (!a.S || !a.loadSaved) return; a.loadSaved(id, true); }); };
  window.goGameFusionEdit = function (id) { openPage(function (a) { if (!Store.get(id)) return a.toast('هذا الدمج غير موجود في حسابك'); a.loadSaved(id, false); }); };
})();
