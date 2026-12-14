/* دمج الألعاب — OriginalGameRenderers: طبقة العرض الأصلية للّعبة الأساسية.
   الفكرة: محرك الدمج (Fusion Engine) هو مصدر الحقيقة لحالة الراوند، وكل محوّل هنا يقرأ هذه الحالة ويعرضها
   بنفس مكوّنات وتصميم اللعبة الأصلية في احسمها (نفس الأصناف CSS ونفس مساعدات العرض rdGrad/rdChipInner/rdElimOverlay
   ونفس شاشة الفوز EhsemhaWin) بلا أي منطق لعب أصلي يعمل بالتوازي (لا مستمع شات ثانٍ ولا مؤقت ثانٍ ولا recordWin).
   واجهة المحوّل:  mount(host, g, ctx) · update(g, ctx) · tick(g, ctx) · unmount().
   ctx: { esc, user(id)→{nickname,avatar}, again(), lobby(), panel(g)→{title,sub,html}, nextBtn(g) }  */
(function () {
  'use strict';
  var REG = {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var norm = function (t) { return String(t || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ''); };
  var G = function (n, d) { try { return typeof window[n] !== 'undefined' ? window[n] : d; } catch (e) { return d; } };
  var grad = function (i) { return typeof rdGrad === 'function' ? rdGrad(i) : 'linear-gradient(145deg,#c9b4ff,#7c3aed)'; };
  var chip = function (u) { return typeof rdChipInner === 'function' ? rdChipInner(u) : esc(Array.from((u && u.nickname) || '؟')[0]); };
  var reduced = function () { return matchMedia('(prefers-reduced-motion:reduce)').matches; };

  /* علم الدولة من «بنك الدول» الأصلي للعبة الدول (نفس الصور cwFlagImg)، مع احتياط لما غاب اسمه */
  var EXTRA = { 'كوبا': { code: 'cu', flag: '🇨🇺' }, 'الجزائر': { code: 'dz', flag: '🇩🇿' }, 'كوريا': { code: 'kr', flag: '🇰🇷' }, 'تايلند': { code: 'th', flag: '🇹🇭' } };
  function flagOf(name) {
    var bank = []; try { bank = cwCountryBank; } catch (e) {}
    var n = norm(name), hit = bank.filter(function (c) { return norm(c.name) === n; })[0] || (EXTRA[name] ? { name: name, code: EXTRA[name].code, flag: EXTRA[name].flag } : null);
    if (!hit) return '<span class="cw-country-flag">🏳️</span>';
    return typeof cwFlagImg === 'function' ? cwFlagImg(hit) : '<span class="cw-country-flag">' + esc(hit.flag) + '</span>';
  }

  /* ───────── نافذة الاختيار المؤقتة: عنصر وظيفي بنفس مكوّنات اللعبة الأصلية (ليست تصميماً جديداً للراوند) ───────── */
  function pickPanel(g, ctx) {
    var p = ctx.panel(g); if (!p) return '';
    return '<div class="fxo-pick' + (g.phase === 'trial' ? ' fxo-trial' : '') + '" role="dialog" aria-live="polite"><div class="fxo-pick-box"><div class="fxo-pick-t">' + esc(p.title) + '</div>' + (p.sub ? '<div class="fxo-pick-s">' + esc(p.sub) + '</div>' : '') + '<div class="fxo-pick-b fxo-live">' + p.html + '</div></div></div>';
  }
  /* قائمة اللاعبين المتبقين بأرقامهم بمكوّن «خلية القائمة» الأصلي rd-rcell */
  function rosterCells(g, ctx, onlyAlive) {
    return g.players.filter(function (q) { return !onlyAlive || q.alive; }).map(function (q, i) {
      var u = ctx.user(q.id);
      return '<div class="rd-rcell' + (g.pick && g.pick.by === q.id ? ' chooser' : '') + '"><div class="rd-rcell-chip" style="background:' + grad(q.num - 1) + '">' + chip(u) + '</div><div class="rd-rcell-num">' + q.num + '</div><div class="rd-rcell-name">' + esc(q.name) + '</div></div>';
    }).join('');
  }
  function countryCards(g, ctx) {
    return g.alive().slice().sort(function (a, b) { return a.slot - b.slot; }).map(function (q, i) {
      return '<div class="rd-ccard"><div class="rd-cnum" aria-hidden="true">' + q.slot + '</div><div class="rd-ccard-aim"></div><div class="rd-chip" style="background:' + grad(i) + '">' + flagOf(q.country) + '</div><div class="rd-cname">' + esc(q.country) + '</div></div>';
    }).join('');
  }

  /* مراقب الإقصاء: يطلق المؤثر الأصلي مرة واحدة لكل لاعب */
  function Outs() { this.s = {}; }
  Outs.prototype.fire = function (g, ctx, stageId, sub, sound) {
    var me = this;
    g.players.forEach(function (q) { if (!q.alive && !me.s[q.id]) { me.s[q.id] = 1; if (me.ready) { var u = ctx.user(q.id); try { rdElimOverlay(stageId, { nickname: q.name, avatar: u && u.avatar }, typeof sub === 'function' ? sub(q) : sub, sound); } catch (e) {} } } });
    me.ready = true;
  };

  function winner(g, ctx, id, prizeFn) {
    var w = (g.winners || [])[0]; var key = 'fusion#' + id + '#' + (g.turn) + '#' + (w ? w.id : 'none');
    if (!window.EhsemhaWin || ctx.shown === key) return; ctx.shown = key;
    var u = w ? ctx.user(w.id) : null;
    window.EhsemhaWin.show({ key: key, id: id, name: w ? w.name : 'انتهى الراوند', avatar: (u && u.avatar) || '', tag: w ? '' : 'لا يوجد فائز', prize: w ? prizeFn(w) : '', actions: [{ label: 'إعادة الجولة', primary: true, onClick: function () { ctx.again(); } }, { label: 'تغيير المشاركين', onClick: function () { ctx.lobby(); } }] });
  }
  function hideWin() { try { window.EhsemhaWin.hide(); } catch (e) {} }

  /* ═════════════ الدول (cw): مسرح الراوند الأصلي بمنشور القرعة وبطاقات الدول والأعلام ═════════════ */
  var cw = {
    id: 'cw', title: 'الدول',
    mount: function (host, g, ctx) {
      host.innerHTML = '<div class="rd-stage fxo-cw" id="fxo-stage"><div class="rd-l1"></div><div class="rd-l2"></div><div class="rd-l3"></div><div class="rd-inner">' +
        '<div class="rd-head"><div class="rd-head-side"><span class="rd-num-gold" data-r="remain">0</span><span class="rd-head-lbl">متبقّون</span></div><div class="rd-head-side"><span class="rd-head-lbl">الجولة</span><span class="rd-num-pink" data-r="round">1</span></div></div>' +
        '<div class="rd-body"><div class="rd-lens"><div class="rd-lens-view"><div class="rd-lens-track" data-r="track"></div></div><div class="rd-lens-vig"></div><div class="rd-lens-line"></div><div class="rd-beam l"></div><div class="rd-beam r"></div><div class="rd-scan"></div>' +
        '<div class="cw-timer" data-r="timer" aria-hidden="true"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="cw-timer-bg" cx="50" cy="50" r="44"/><circle class="cw-timer-ring" data-r="ring" cx="50" cy="50" r="44"/></svg><div class="cw-timer-num" data-r="tnum">15</div><div class="cw-timer-lbl">ثانية</div></div><div class="rd-lens-tag">منشور القرعة</div></div>' +
        '<div class="cw-turn-banner" data-r="banner"><div class="cw-turn-title">الدور على</div><div class="cw-turn-name" data-r="who">—</div></div><div class="rd-cgrid" data-r="grid"></div></div>' +
        '<div class="rd-foot"><div class="cw-spin-result" data-r="res"></div><div class="rd-cta" data-r="cta"></div></div></div><div data-r="ov"></div></div>';
      this.h = host; this.q = function (k) { return host.querySelector('[data-r=' + k + ']'); }; this.outs = new Outs(); this.lastBy = null; this.gridSig = '';
    },
    lens: function (g, ctx, by, spin) {
      var al = g.alive(), n = al.length, track = this.q('track'); if (!n) { track.innerHTML = ''; return; }
      var idx = Math.max(0, al.findIndex(function (p) { return p.id === by; })), self = this;
      var draw = function (pos) {
        var base = Math.floor(pos), frac = pos - base, html = '';
        for (var i = -1; i <= 2; i++) { var k = (((base + i) % n) + n) % n, p = al[k], u = ctx.user(p.id); html += '<div class="rd-lens-row" data-uid="' + esc(p.id) + '"><div class="rd-chipwrap"><div class="rd-lens-chip" style="background:' + grad(k) + '">' + chip(u || p.name) + '</div></div><div class="rd-lens-name">' + esc(p.name) + '</div></div>'; }
        track.innerHTML = html; track.style.transform = 'translateY(' + (-(frac + 1) * 30).toFixed(3) + 'cqw)';
      };
      clearInterval(this.spinT);
      if (!spin || reduced() || n < 2) { draw(idx); return; }
      var step = 0, total = 14, from = idx - total; this.spinT = setInterval(function () { step++; draw(from + step * (total / total)); if (step >= total) { clearInterval(self.spinT); draw(idx); } }, 70);
    },
    update: function (g, ctx) {
      var q = this.q, al = g.alive(), by = g.phase === 'pick' ? g.pick.by : null;
      q('remain').textContent = al.length; q('round').textContent = Math.max(1, g.turn);
      /* شبكة الدول: الباقون فقط (المُقصى يختفي) */
      var sig = al.map(function (p) { return p.id + p.slot; }).join('|');
      if (sig !== this.gridSig) { this.gridSig = sig; q('grid').innerHTML = countryCards(g, ctx); }
      /* صاحب الدور (منشور القرعة + اللافتة + النتيجة) */
      if (by !== this.lastBy) { this.lens(g, ctx, by || (al[0] && al[0].id), !!by); this.lastBy = by; }
      var banner = q('banner'), res = q('res');
      if (by) { q('who').textContent = g.map[by].name; banner.className = 'cw-turn-banner show'; res.textContent = '🎯 الدور على ' + g.map[by].name + '!'; res.className = 'cw-spin-result show'; }
      else { banner.className = 'cw-turn-banner'; res.textContent = g.phase === 'trial' ? '🎯 ' + g.trial.title + ' — ' + g.trial.cmd : g.phase === 'result' ? (g.log[0] || '') : ''; res.className = 'cw-spin-result' + (res.textContent ? ' show' : ''); }
      var cta = q('cta'), nb = ctx.nextBtn(g); if (cta.dataset.n !== String(nb)) { cta.dataset.n = String(nb); cta.innerHTML = nb ? '<button class="rd-btn" data-next>الدور التالي</button>' : ''; }
      /* الإقصاء بالمؤثر الأصلي + سطر «بواسطة» */
      var who = g.pick && g.pick.by && g.map[g.pick.by] ? g.map[g.pick.by].name : '';
      this.outs.fire(g, ctx, 'fxo-stage', function (p) { return 'دولة ' + p.country + (who ? ' — بواسطة ' + who : ''); }, 'cw_elim');
      /* نافذة الاختيار الوظيفية المؤقتة (اختيار لاعب برقمه، أو تحدّي اللعبة المضافة)، وتختفي بعد القرار */
      var ov = q('ov'), need = this.needPanel(g), key = need ? g.turn + ':' + g.phase + ':' + (g.pick ? g.pick.kind : g.trial && g.trial.id) : '';
      if (key !== ov.dataset.k) { ov.dataset.k = key; ov.innerHTML = need ? pickPanel(g, ctx) : ''; }
      if (g.winners && g.phase === 'end') winner(g, ctx, 'countrywar-winner', function (w) { return 'دولته (' + w.country + ') آخر من بقي في الحرب'; }); else if (ctx.shown) { ctx.shown = null; hideWin(); }
    },
    needPanel: function (g) { return g.phase === 'trial' || (g.phase === 'pick' && g.pick.kind !== 'country'); },
    tick: function (g) {
      var t = this.q('timer'), live = (g.phase === 'pick' || g.phase === 'trial') && !g.winners;
      if (!live) { t.classList.remove('show', 'low'); return; }
      var left = Math.max(0, g.secs - g.x.elapsed()), frac = left / g.secs;
      t.classList.add('show'); t.classList.toggle('low', left <= 5 && g.secs > 5);
      this.q('tnum').textContent = Math.ceil(left); this.q('ring').style.strokeDashoffset = String(276.46 * (1 - frac));
    },
    unmount: function () { clearInterval(this.spinT); hideWin(); }
  };

  /* ═════════════ دائرة الإقصاء (rou): لوحة اللاعبين وأرقامهم + الحلقة وعقد اللاعبين + لافتة صاحب الدور ═════════════ */
  var rou = {
    id: 'rou', title: 'دائرة الإقصاء',
    mount: function (host, g, ctx) {
      host.innerHTML = '<div class="rd-stage fxo-rou" id="fxo-stage"><div class="rd-l1"></div><div class="rd-l2"></div><div class="rd-l3"></div><div class="rd-inner">' +
        '<div class="rd-head"><div class="rd-head-side"><span class="rd-num-gold" data-r="remain">0</span><span class="rd-head-lbl">متبقّون</span></div><div class="rd-head-side"><span class="rd-head-lbl">الجولة</span><span class="rd-num-pink" data-r="round">1</span></div></div>' +
        '<div class="rd-body"><div class="rd-roster"><div class="rd-roster-head"><div class="rd-roster-t1">اللاعبون وأرقامهم</div><div class="rd-roster-t2">اكتب الرقم في الشات</div></div><div class="rd-roster-grid" data-r="roster"></div></div>' +
        '<div class="rd-chooser" data-r="chooser"><span class="rd-chooser-lbl">الدور عليه</span><span class="rd-chooser-name" data-r="who">—</span></div>' +
        '<div class="rd-circle"><div class="rd-circle-box" data-r="box"><div class="rd-ring-in"></div><div class="rd-ring-dash"></div><div class="rd-ring" data-r="ring"><div class="rd-ring-grad"></div><div class="rd-ring-dot"></div></div><div class="rd-center"><div class="rd-center-num" data-r="cnum">0</div><div class="rd-center-lbl">داخل الدائرة</div></div><div data-r="nodes" class="fxo-nodes"></div></div></div></div>' +
        '<div class="rd-foot"><div class="spin-result" data-r="res"></div><div class="rd-cta" data-r="cta"></div></div></div><div data-r="ov"></div></div>';
      this.h = host; this.q = function (k) { return host.querySelector('[data-r=' + k + ']'); }; this.outs = new Outs(); this.sig = '';
    },
    update: function (g, ctx) {
      var q = this.q, al = g.alive(), n = al.length, by = g.phase === 'pick' ? g.pick.by : null, step = 360 / Math.max(1, n);
      q('remain').textContent = n; q('round').textContent = Math.max(1, g.turn); q('cnum').textContent = n;
      var sig = al.map(function (p) { return p.id; }).join('|') + '#' + (by || '');
      if (sig !== this.sig) {
        this.sig = sig; q('box').style.setProperty('--rd-ns', (n <= 12 ? 1 : Math.max(0.45, 12 / n)).toFixed(2));
        q('roster').innerHTML = al.map(function (p, i) { var u = ctx.user(p.id); return '<div class="rd-rcell' + (p.id === by ? ' chooser' : '') + '"><div class="rd-rcell-chip" style="background:' + grad(i) + '">' + chip(u || p.name) + '</div><div class="rd-rcell-num">' + p.num + '</div><div class="rd-rcell-name">' + esc(p.name) + '</div></div>'; }).join('');
        q('nodes').innerHTML = al.map(function (p, i) { var a = (i * step - 90) * Math.PI / 180; return '<div class="rd-pnode' + (p.id === by ? ' live' : '') + '" style="left:' + (50 + 42 * Math.cos(a)).toFixed(2) + '%;top:' + (50 + 40 * Math.sin(a)).toFixed(2) + '%"><div class="rd-pnode-av" style="background:' + grad(i) + '"><div class="rd-pnode-glow"></div>' + p.num + '</div><div class="rd-pnode-name">' + esc(p.name) + '</div></div>'; }).join('');
      }
      var ch = q('chooser'); if (by) { q('who').textContent = g.map[by].name; ch.className = 'rd-chooser show'; } else ch.className = 'rd-chooser';
      if (by) { var bi = al.findIndex(function (p) { return p.id === by; }); q('ring').style.transform = 'rotate(' + (-(bi * step) - step / 2 + 720).toFixed(2) + 'deg)'; }
      var res = q('res'); res.textContent = g.phase === 'trial' ? g.trial.title + ' — ' + g.trial.cmd : g.phase === 'result' ? (g.log[0] || '') : by ? 'الدور على ' + g.map[by].name : ''; res.className = 'spin-result' + (res.textContent ? ' show' : ''); res.style.display = res.textContent ? 'block' : 'none';
      var cta = q('cta'), nb = ctx.nextBtn(g); if (cta.dataset.n !== String(nb)) { cta.dataset.n = String(nb); cta.innerHTML = nb ? '<button class="rd-btn" data-next>الدور التالي</button>' : ''; }
      var who = by && g.map[by] ? g.map[by].name : '';
      this.outs.fire(g, ctx, 'fxo-stage', who ? 'بواسطة ' + who : '', 'rou_elim');
      var ov = q('ov'), need = g.phase === 'trial' || (g.phase === 'pick' && g.pick.kind !== 'player'), key = need ? g.turn + ':' + g.phase + ':' + (g.pick ? g.pick.kind : g.trial && g.trial.id) : '';
      if (key !== ov.dataset.k) { ov.dataset.k = key; ov.innerHTML = need ? pickPanel(g, ctx) : ''; }
      if (g.winners && g.phase === 'end') winner(g, ctx, 'rou-winner', function () { return 'آخر لاعب بقي داخل الدائرة'; }); else if (ctx.shown) { ctx.shown = null; hideWin(); }
    },
    tick: function () {},
    unmount: function () { hideWin(); }
  };

  function panelSync(self, g, ctx, need) {
    var ov = self.q('ov'), key = need ? g.turn + ':' + g.phase + ':' + (g.pick ? g.pick.kind : g.trial && g.trial.id) : '';
    if (key !== ov.dataset.k) { ov.dataset.k = key; ov.innerHTML = need ? pickPanel(g, ctx) : ''; }
  }

  /* ═════════════ الكرسي المتحرك (chairs): حلقة أسماء اللاعبين حول الكراسي المخفية بنفس مكوّنات اللعبة الأصلية ═════════════ */
  var chairs = {
    id: 'chairs', title: 'الكرسي المتحرك',
    mount: function (host, g, ctx) {
      host.innerHTML = '<div class="rd-stage fxo-chairs" id="fxo-stage"><div class="rd-l1"></div><div class="rd-l2"></div><div class="rd-l3"></div><div class="rd-inner">' +
        '<div class="rd-head"><div class="rd-head-side"><span class="rd-num-gold" data-r="remain">0</span><span class="rd-head-lbl">متبقّون</span></div><div class="rd-head-side"><span class="rd-head-lbl">الجولة</span><span class="rd-num-pink" data-r="round">1</span></div></div>' +
        '<div class="rd-circle"><div class="chairs-circle-wrap show" data-r="wrap"><div class="chairs-circle" data-r="circle"></div><div class="rd-chairs-hidden"><span>الكراسي<br>مخفيّة</span></div></div></div>' +
        '<div class="rd-foot"><div class="rd-hint" data-r="hint"></div><div class="rd-cta" data-r="cta"></div></div></div><div data-r="ov"></div></div>';
      this.q = function (k) { return host.querySelector('[data-r=' + k + ']'); }; this.outs = new Outs(); this.sig = '';
    },
    update: function (g, ctx) {
      var q = this.q, al = g.alive(), n = al.length, by = g.phase === 'pick' ? g.pick.by : null;
      q('remain').textContent = n; q('round').textContent = Math.max(1, g.turn);
      var sig = al.map(function (p) { return p.id; }).join('|') + '#' + (by || '');
      if (sig !== this.sig) { this.sig = sig; q('circle').innerHTML = al.map(function (p, i) { var a = 2 * Math.PI * i / n - Math.PI / 2, u = ctx.user(p.id); return '<div class="chairs-avatar-slot" style="left:' + (50 + 41 * Math.cos(a)).toFixed(2) + '%;top:' + (50 + 44 * Math.sin(a)).toFixed(2) + '%"><div class="chairs-username-tag' + (p.id === by ? ' claimed' : '') + (p.shield ? ' immune' : '') + '"><span class="rd-chip" style="background:' + grad(i) + '">' + chip(u || p.name) + '</span><span>' + p.num + ' · ' + esc(p.name) + '</span></div></div>'; }).join(''); }
      q('hint').textContent = g.phase === 'pick' ? 'الدور على ' + g.map[by].name + ' — يسحب كرسي لاعب' : g.phase === 'trial' ? g.trial.title + ' — ' + g.trial.cmd : g.phase === 'result' ? (g.log[0] || '') : '';
      var cta = q('cta'), nb = ctx.nextBtn(g); if (cta.dataset.n !== String(nb)) { cta.dataset.n = String(nb); cta.innerHTML = nb ? '<button class="rd-btn" data-next>الدور التالي</button>' : ''; }
      var who = by && g.map[by] ? g.map[by].name : '';
      this.outs.fire(g, ctx, 'fxo-stage', who ? 'بواسطة ' + who : '', 'chairs_elim');
      panelSync(this, g, ctx, g.phase === 'trial' || (g.phase === 'pick' && g.pick.kind !== 'player'));
      if (g.winners && g.phase === 'end') winner(g, ctx, 'chairs-winner', function () { return 'آخر من بقي على كرسيه'; }); else if (ctx.shown) { ctx.shown = null; hideWin(); }
    },
    tick: function () {}, unmount: function () { hideWin(); }
  };

  /* ═════════════ سباق الشات (cr): مضمار السيارات الأصلي (مسارات cr-lane وسيارات الإيموجي والعلم 🏁) ═════════════ */
  var CARS = ['🚗', '🚕', '🚙', '🏎️', '🚓', '🚑', '🚒', '🛻', '🚌', '🚐', '🚜', '🏍️'];
  var cr = {
    id: 'cr', title: 'سباق الشات',
    mount: function (host, g, ctx) {
      host.innerHTML = '<div class="fxo-page fxo-cr" id="fxo-stage"><div class="game-title-header"><div class="gth-icon">🏎️</div><div class="gth-name">سباق الشات</div><div class="gth-desc">كل رسالة بالشات خطوة، وكل هدية دفعة أكبر! أول سيارة توصل خط النهاية تفوز.</div></div><div class="status-strip active" data-r="strip"></div><div class="cr-track-wrap" data-r="track"></div><div class="rd-cta" data-r="cta"></div><div data-r="ov" class="fxo-ovwrap"></div></div>';
      this.q = function (k) { return host.querySelector('[data-r=' + k + ']'); }; this.outs = new Outs(); this.sig = '';
    },
    update: function (g, ctx) {
      var q = this.q, T = Math.max(1, g.cfg.settings.target || 10), sig = g.players.map(function (p) { return p.id; }).join('|');
      if (sig !== this.sig) { this.sig = sig; q('track').innerHTML = g.players.map(function (p, i) { return '<div class="cr-lane" data-id="' + esc(p.id) + '"><div class="cr-lane-track"></div><div class="cr-car"><span class="cr-car-name">' + p.num + ' · ' + esc(p.name) + '</span><span class="cr-car-emoji">' + CARS[i % CARS.length] + '</span></div></div>'; }).join(''); }
      q('track').style.setProperty('--n', g.players.length);
      var lanes = q('track').children, wi = (g.winners || []).map(function (w) { return w.id; });
      g.players.forEach(function (p, i) {
        var lane = lanes[i]; if (!lane) return; var car = lane.querySelector('.cr-car'), usable = Math.max(40, lane.clientWidth - 70), pct = Math.min(1, p.score / T);
        car.style.right = (6 + usable * pct) + 'px'; lane.classList.toggle('winner', wi.indexOf(p.id) >= 0); lane.style.opacity = p.alive ? '' : '.35';
      });
      q('strip').className = 'status-strip ' + (g.winners ? 'finished' : 'active');
      q('strip').textContent = g.winners ? '🏆 انتهى السباق!' : g.phase === 'trial' ? '🏎️ ' + g.trial.title + ' — ' + g.trial.cmd : g.phase === 'result' ? (g.log[0] || '') : '🏎️ السباق شغال — اكتبوا بالشات عشان تتحرك سياراتكم!';
      var cta = q('cta'), nb = ctx.nextBtn(g); if (cta.dataset.n !== String(nb)) { cta.dataset.n = String(nb); cta.innerHTML = nb ? '<button class="rd-btn" data-next>الدور التالي</button>' : ''; }
      panelSync(this, g, ctx, g.phase === 'trial' || g.phase === 'pick');
      if (g.winners && g.phase === 'end') winner(g, ctx, 'cr-winner', function (w) { return 'أول سيارة تعبر خط النهاية'; }); else if (ctx.shown) { ctx.shown = null; hideWin(); }
    },
    tick: function () {}, unmount: function () { hideWin(); }
  };

  /* ═════════════ PageHost: يعرض صفحة اللعبة الأصلية نفسها (#pg-<لعبة> بدومها وCSS الحقيقيين) بالشاشة الكاملة،
     ويملأ عناصرها الأصلية من حالة محرك الدمج. لا يُشغَّل أي منطق أصلي (لا مستمع/مؤقت/recordWin) لأن الصفحة لم تُبدأ أصلاً. ═════════════ */
  var $id = function (pg, id) { return pg.querySelector('#' + id); };
  var setT = function (pg, id, t) { var e = $id(pg, id); if (e) e.textContent = t; return e; };
  var disp = function (pg, id, on, v) { var e = $id(pg, id); if (e) e.style.display = on ? (v || 'block') : 'none'; return e; };
  function board(pg, g, ctx, T) {
    /* لوحة المشاركين الأصلية (p-username-tag) كعدّاد تقدّم الساحة */
    var wrap = pg.querySelector('.participants-usernames'); if (!wrap) return;
    var sig = g.players.map(function (p) { return p.id + ':' + p.alive + ':' + p.score + ':' + p.h; }).join('|');
    if (wrap.dataset.sig === sig) return; wrap.dataset.sig = sig;
    var frag = [];
    wrap.innerHTML = g.players.map(function (p, i) {
      var u = ctx.user(p.id), val = g.a.type === 'pick' ? (p.shield ? '🛡️' : '') : g.a.type === 'climb' ? p.h : p.score + (g.cfg.settings.target ? '/' + g.cfg.settings.target : '');
      var el; try { el = buildParticipantChip(Object.assign({ uniqueId: p.id, nickname: p.name, avatar: '' }, u || {}, { nickname: p.name }), p.num); } catch (e) { el = null; }
      if (!el) return '<div class="p-username-tag" style="width:84px;opacity:' + (p.alive ? 1 : .3) + '"><div class="p-avatar-circle" style="background:' + grad(i) + '">' + chip(u || p.name) + '</div><span class="p-username-name">' + esc(p.name) + '</span></div>';
      el.style.opacity = p.alive ? 1 : .3; el.insertAdjacentHTML('beforeend', '<b style="color:#F2C66D;font-size:13px">' + esc(val) + '</b>'); frag.push(el); return '';
    }).join('');
    frag.forEach(function (e) { wrap.appendChild(e); });
    var c = pg.querySelector('.participants-big-count'); if (c) c.textContent = g.alive().length;
    var l = pg.querySelector('.participants-label'); if (l) l.textContent = 'متبقّون في الراوند';
  }
  function pageHost(spec) {
    return {
      id: spec.id, title: spec.title, page: spec.page,
      mount: function (host, g, ctx) {
        var pg = document.getElementById('pg-' + spec.page); if (!pg) throw new Error('pg-' + spec.page);
        this.pg = pg; this.saved = pg.getAttribute('style'); pg.classList.add('fxo-live'); var gsS = pg.querySelector('.gs-stage'); this.gsHad = gsS && gsS.classList.contains('has-live'); this.pgHad = pg.classList.contains('gs-live'); if (gsS) gsS.classList.add('has-live'); this.outs = new Outs();
        ['display:flex', 'flex-direction:column', 'position:fixed', 'left:0', 'right:0', 'top:var(--fxo-top,84px)', 'bottom:0', 'z-index:35', 'overflow:auto', 'height:auto', 'max-height:none', 'padding:0', 'background:var(--bg)'].forEach(function (d) { var k = d.split(':'); pg.style.setProperty(k[0], k.slice(1).join(':'), 'important'); });
        var w = document.createElement('div'); w.className = 'fxo-ovwrap'; w.id = 'fxo-ov-stage'; w.innerHTML = '<div data-r="ov"></div>'; pg.appendChild(w); this.ow = w;
        var c = document.createElement('div'); c.className = 'fxo-ctrl'; pg.appendChild(c); this.ctl = c;
        this.q = function (k) { return w.querySelector('[data-r=' + k + ']'); };
        if (spec.mount) spec.mount(pg, g, ctx);
      },
      update: function (g, ctx) {
        var pg = this.pg, hh = document.querySelector('#gf-header'); pg.style.setProperty('--fxo-top', (hh ? Math.round(hh.getBoundingClientRect().bottom) : 84) + 'px');
        var st = pg.querySelector('.status-strip'); if (st) { st.className = 'status-strip ' + (g.winners ? 'finished' : 'active'); st.textContent = g.winners ? '🏆 انتهت الجولة' : g.phase === 'trial' ? '▶ ' + g.trial.title + ' — ' + g.trial.cmd : g.phase === 'pick' ? '🎯 القرار عند ' + g.map[g.pick.by].name : g.phase === 'result' ? (g.log[0] || '') : ''; }
        board(pg, g, ctx);
        if (spec.fill) spec.fill(pg, g, ctx, { setT: setT, disp: disp, left: function () { return Math.max(0, Math.ceil(g.secs - g.x.elapsed())); } });
        var nb = ctx.nextBtn(g); if (this.ctl.dataset.n !== String(nb)) { this.ctl.dataset.n = String(nb); this.ctl.innerHTML = nb ? '<button class="rd-btn" data-next>الدور التالي</button>' : ''; }
        var who = g.pick && g.pick.by && g.map[g.pick.by] ? g.map[g.pick.by].name : '';
        this.outs.fire(g, ctx, 'fxo-ov-stage', who ? 'بواسطة ' + who : '', '');
        var ov = this.q('ov'), need = g.phase === 'trial' ? !spec.inline : g.phase === 'pick', key = need ? g.turn + ':' + g.phase + ':' + (g.pick ? g.pick.kind : g.trial && g.trial.id) : '';
        if (key !== ov.dataset.k) { ov.dataset.k = key; ov.innerHTML = need ? pickPanel(g, ctx) : ''; }
        if (g.winners && g.phase === 'end') winner(g, ctx, spec.win || (spec.page + '-winner'), function () { return spec.prize || 'فاز بالجولة'; }); else if (ctx.shown) { ctx.shown = null; hideWin(); }
      },
      tick: function (g) { if (spec.tick) spec.tick(this.pg, g, { setT: setT, left: function () { return Math.max(0, Math.ceil(g.secs - g.x.elapsed())); } }); },
      unmount: function () { var pg = this.pg; if (!pg) return; pg.classList.remove('fxo-live'); var gsS2 = pg.querySelector('.gs-stage'); if (gsS2 && !this.gsHad) gsS2.classList.remove('has-live'); if (this.saved == null) pg.removeAttribute('style'); else pg.setAttribute('style', this.saved); if (this.ow) this.ow.remove(); if (this.ctl) this.ctl.remove(); var wrap = pg.querySelector('.participants-usernames'); if (wrap) delete wrap.dataset.sig; if (spec.unmount) spec.unmount(pg); this.pg = null; hideWin(); }
    };
  }

  /* عائلة «سؤال/كلمة/صورة في الشات»: صندوق السؤال الأصلي + المؤقت + كشف الإجابة */
  function qSpec(id, title, page, p) {
    var strip = function (q) { return String(q == null ? '' : q).replace(/^(اعكس|رتّب|رتب)\s*:\s*/, ''); };
    return { id: id, title: title, page: page, inline: true,
      fill: function (pg, g, ctx, H) {
        var trial = g.phase === 'trial', res = g.phase === 'result';
        if (trial) { H.disp(pg, p.box, true); H.setT(pg, p.display, strip(g.state.q)); if (p.hint) H.setT(pg, p.hint, g.trial.cmd); }
        if (p.timerBox) { H.disp(pg, p.timerBox, trial); if (trial) H.setT(pg, p.timer, H.left()); }
        if (p.reveal) { H.disp(pg, p.noWin, res && !!g.note); if (res) H.setT(pg, p.reveal, String(g.note || '').replace(/^[^:]*:\s*/, '')); }
        if (res && p.hideBox) H.disp(pg, p.box, false);
      },
      tick: function (pg, g, H) { if (p.timer && g.phase === 'trial') H.setT(pg, p.timer, H.left()); } };
  }
  var PAGES = [
    qSpec('rw', 'عكس الكلمة', 'reverseword', { box: 'rw-word-box', display: 'rw-word-display', hint: 'rw-answer-hint', timerBox: 'rw-timer-box', timer: 'rw-timer-num', noWin: 'rw-no-winner-box', reveal: 'rw-reveal-answer', hideBox: true }),
    qSpec('wai', 'من أنا؟', 'whoami', { box: 'wai-desc-box', display: 'wai-desc-display', timerBox: 'wai-timer-box', timer: 'wai-timer-num', noWin: 'wai-no-winner-box', reveal: 'wai-reveal-name', hideBox: true }),
    qSpec('pgs', 'تخمين السعر', 'priceguess', { box: 'pgs-product-box', display: 'pgs-product-display', noWin: 'pgs-no-winner-box', reveal: 'pgs-reveal-price', hideBox: true }),
    qSpec('lsc', 'ترتيب الحروف', 'letterscramble', { box: 'lsc-word-box', display: 'lsc-word-display', hint: 'lsc-word-hint', timerBox: 'lsc-timer-box', timer: 'lsc-timer-num' }),
    qSpec('wr', 'سباق الكلمات', 'wordrace', { box: 'wr-word-box', display: 'wr-word-display' }),
    qSpec('ig', 'خمن الصورة', 'ig', { box: 'ig-card', display: 'ig-card-emoji', timerBox: 'ig-timer-box', timer: 'ig-timer-num', noWin: 'ig-no-winner-box', reveal: 'ig-reveal-answer', hideBox: false })
  ];
  PAGES.push({ id: 'battery', title: 'الزر المشحون', page: 'battery', win: 'battery-winner', fill: function (pg, g, ctx, H) {
    var T = Math.max(1, g.cfg.settings.target || 10), lead = g.players.slice().sort(function (a, b) { return b.score - a.score; })[0], pct = Math.min(100, Math.round((lead ? lead.score : 0) / T * 100));
    var fill = $id(pg, 'battery-fill-bar'); if (fill) fill.style.height = pct + '%'; H.setT(pg, 'battery-pct-num', pct + '%');
    H.setT(pg, 'battery-last-charger', lead && lead.score ? lead.name : '—'); H.setT(pg, 'battery-last-line', lead && lead.score ? 'يتصدر الشحن' : 'لسا محد شحن'); } });

  /* صفحات أصلية بقشرتها الكاملة (عنوان اللعبة وشريط الحالة ولوحة المشاركين + عناصر الجولة الأصلية حيث رُبطت) */
  function chrome(id, title, page, fill) { return { id: id, title: title, page: page, fill: fill }; }
  var holderOf = function (g) { return g.state && g.state.holder ? g.map[g.state.holder] : null; };
  PAGES.push(
    chrome('cs', 'سرقة التاج', 'crownsteal', function (pg, g, ctx, H) { var h = holderOf(g); H.disp(pg, 'cs-waiting-box', false); H.disp(pg, 'cs-crown-box', true, 'flex'); H.setT(pg, 'cs-holder-name', h ? h.name : 'التاج حر'); H.setT(pg, 'cs-timer-num', h ? Math.max(0, 5 - Math.floor(g.x.elapsed() - (g.state.at || 0))) : '—'); }),
    chrome('box', 'الصندوق العشوائي', 'box', function (pg, g, ctx, H) { var by = g.phase === 'pick' ? g.map[g.pick.by] : null; H.disp(pg, 'box-turn-banner', !!by, 'flex'); if (by) { H.setT(pg, 'box-turn-name', by.name); H.setT(pg, 'box-timer-num', H.left()); } }),
    chrome('tt10', 'توب 10', 'tt10', function (pg, g, ctx, H) { H.disp(pg, 'tt10-waiting-box', false); H.disp(pg, 'tt10-play-box', true); H.setT(pg, 'tt10-question-text', g.phase === 'trial' ? String(g.state.q || g.trial.title) : g.trial ? g.trial.title : ''); H.setT(pg, 'tt10-round-num', g.turn); }),
    chrome('glz', 'الجسر الزجاجي', 'glz', function (pg, g, ctx, H) { H.disp(pg, 'glz-lobby-box', false); H.disp(pg, 'glz-play-box', true); H.setT(pg, 'glz-question-text', g.phase === 'trial' ? String(g.state.q || g.trial.title) : (g.log[0] || '')); H.setT(pg, 'glz-round-num', g.turn); H.setT(pg, 'glz-alive-num', g.alive().length); }),
    chrome('ll', 'آخر حرف', 'lastletter', function (pg, g, ctx, H) { var by = g.phase === 'pick' ? g.map[g.pick.by] : null; if (by) H.setT(pg, 'll-cur-name', by.name); H.setT(pg, 'll-timer-num', H.left()); }),
    chrome('guessword', 'خمّن الموضوع', 'guessword', null), chrome('ev', 'التصويت بالإقصاء', 'ev', function (pg, g, ctx, H) { H.setT(pg, 'ev-timer-num', H.left()); }),
    chrome('sniper', 'القناص', 'sniper', null), chrome('tmr', 'لعبة التوقيت', 'timer', null), chrome('rlgl', 'الإشارة', 'rlgl', null),
    chrome('maze', 'المتاهة', 'maze', null), chrome('hz', 'ضربة الحظ', 'hz', null), chrome('draw', 'خمن الرسمة', 'draw', null),
    chrome('volcanic-lands', 'أبراج فوق اللافا', 'volcanic-lands', null),
    chrome('cannon', 'المدفع البشري', 'cannon', null),
    chrome('main', 'اوجد الكلمة', 'dash', function (pg, g, ctx, H) { H.setT(pg, 'main-timer-num', H.left()); H.setT(pg, 'main-hint-display', g.phase === 'trial' ? String(g.state.q || g.trial.title) : (g.log[0] || '')); H.disp(pg, 'main-hint-box', true, 'flex'); H.disp(pg, 'main-timer-box', true, 'flex'); }),
    { id: 'fg', title: 'تخمين الأعلام', page: 'flagguess', mount: function (pg) { setView(pg, 'play'); }, unmount: function (pg) { unView(pg); },
      fill: function (pg, g, ctx, H) { H.setT(pg, 'fg-round', g.turn); H.setT(pg, 'fg-num', g.alive().length); H.setT(pg, 'fg-secs', H.left()); H.setT(pg, 'fg-ask', g.phase === 'trial' ? String(g.state.q || g.trial.title) : (g.log[0] || '')); } }
  );

  /* ═════════════ صفحة الإعداد وصفحة الانتظار بتصميم اللعبة الأساسية (صفحاتها الأصلية نفسها) ═════════════ */
  var PMAP = { cw: 'countrywar', rou: 'roulette', tmr: 'timer', ll: 'lastletter', wai: 'whoami', rw: 'reverseword', pgs: 'priceguess', cs: 'crownsteal', lsc: 'letterscramble', wr: 'wordrace', fg: 'flagguess', main: 'dash' };
  var pgEl = function (id) { return document.getElementById('pg-' + id); };
  var gamePage = function (id) { var p = PMAP[id] || id; var e = pgEl(p); return e && !e.querySelector('iframe') && e.querySelector('.participants-usernames') ? p : null; };
  var setupPage = function (id) { var p = 'setup-' + (PMAP[id] || id); return pgEl(p) ? p : null; };
  var TAKE = ['display:flex', 'flex-direction:column', 'position:fixed', 'left:0', 'right:0', 'top:var(--fxo-top,84px)', 'bottom:0', 'z-index:35', 'overflow:auto', 'height:auto', 'max-height:none', 'padding:0', 'background:var(--bg)'];
  function takeOver(pg) {
    var saved = pg.getAttribute('style'), hh = document.querySelector('#gf-header');
    pg.classList.add('fxo-live'); pg.style.setProperty('--fxo-top', (hh ? Math.round(hh.getBoundingClientRect().bottom) : 84) + 'px');
    TAKE.forEach(function (d) { var k = d.split(':'); pg.style.setProperty(k[0], k.slice(1).join(':'), 'important'); });
    return function () { pg.classList.remove('fxo-live'); if (saved == null) pg.removeAttribute('style'); else pg.setAttribute('style', saved); };
  }
  var hid = [];
  function hideEls(pg, sel) { [].forEach.call(pg.querySelectorAll(sel), function (e) { if (!e.hasAttribute('data-fxo-hide')) { e.setAttribute('data-fxo-hide', '1'); hid.push(e); } }); }
  function unhide() { hid.forEach(function (e) { e.removeAttribute('data-fxo-hide'); }); hid = []; }
  function retitle(pg, cfg) { var n = pg.querySelector('.gth-name'); if (n) { pg.__n = pg.__n || n.textContent; n.textContent = cfg.name; } var d = pg.querySelector('.gth-desc'); if (d) { pg.__d = pg.__d || d.textContent; d.textContent = cfg.win; } }
  function retitleBack(pg) { var n = pg.querySelector('.gth-name'); if (n && pg.__n != null) n.textContent = pg.__n; var d = pg.querySelector('.gth-desc'); if (d && pg.__d != null) d.textContent = pg.__d; delete pg.__n; delete pg.__d; }

  /* صفحة الإعداد: صفحة إعداد اللعبة الأساسية الأصلية (عنوانها وإطارها وحقولها) + حقول الدمج: الكلمة المفتاحية والعدد */
  var setupHost = {
    supports: function (id) { return true; },
    show: function (o) {
      this.hide(); var base = o.cfg.base, sp = setupPage(base), cfg = o.cfg, self = this;
      var kw = '<div class="field"><label for="fxo-kw">الكلمة المفتاحية للانضمام</label><input type="text" id="fxo-kw" maxlength="20" value="' + esc(cfg.settings.keyword) + '" placeholder="مثال: ادخل" autocomplete="off" /><div class="field-hint">من يكتبها بالشات ينضم للراوند</div></div>' +
        '<div class="field"><label for="fxo-max">أقصى عدد للمشاركين</label><input type="number" id="fxo-max" min="2" max="60" value="' + esc(cfg.settings.maxPlayers) + '" dir="ltr" style="direction:ltr;text-align:right" /></div>';
      var pair = '<div class="fxo-pair"><span>' + esc(o.names[cfg.base]) + '</span><b>×</b><span>' + esc(o.names[cfg.add]) + '</span></div><div class="setup-sub fxo-rules">' + esc(cfg.win) + ' · ' + esc(cfg.join) + '</div>';
      var btns = '<button class="btn-primary" type="button" data-fxo="start">جهّز الساحة</button><button class="btn-primary fxo-alt" type="button" data-fxo="test">جرّب بدون بث (تجربة معلنة)</button><button class="btn-primary fxo-alt" type="button" data-fxo="back">رجوع للدمج</button><div class="status-msg" id="gamefusion-status" role="alert"></div>';
      var block = document.createElement('div'); block.className = 'fxo-setup-block'; block.innerHTML = pair + kw + btns;
      var pg, box;
      if (sp) {
        pg = pgEl(sp); box = pg.querySelector('.setup-box') || pg; this.restore = takeOver(pg); this.pg = pg;
        hideEls(pg, '.legacy-connect-box,.back-btn,.btn-primary,.status-msg,.field,.api-section,.platform-toggle,.adv-section,[id$="-adv"]');
        var t = pg.querySelector('.setup-title'); if (t) { this.t0 = t.textContent; t.textContent = t.textContent.split(' ')[0] + ' إعداد ' + cfg.name; }
        var sub = pg.querySelector('.setup-sub'); if (sub) { this.s0 = sub.textContent; sub.textContent = 'ساحة ' + o.names[cfg.base] + ' بميكانيكية ' + o.names[cfg.add]; }
        if (pg.querySelector('.setup-box')) (sub || box).insertAdjacentElement('afterend', block); else { block.classList.add('fxo-setup-float'); pg.appendChild(block); }
        this.block = block; this.t = t; this.sub = sub;
      } else {
        pg = document.createElement('div'); pg.className = 'page'; pg.innerHTML = '<div class="setup-box"><div class="setup-title">إعداد ' + esc(cfg.name) + '</div></div>'; pg.querySelector('.setup-box').appendChild(block); document.body.appendChild(pg); this.restore = takeOver(pg); this.pg = pg; this.gen = true; this.block = block;
      }
      var q = function (k) { return block.querySelector('[data-fxo=' + k + ']'); };
      var grab = function () { var kwv = block.querySelector('#fxo-kw').value.trim() || 'دخول', mx = Math.max(2, Math.min(60, +block.querySelector('#fxo-max').value || 30)); return { keyword: kwv, maxPlayers: mx }; };
      q('start').onclick = function () { o.onStart(grab()); }; q('test').onclick = function () { o.onTest(grab()); }; q('back').onclick = function () { o.onBack(); };
      block.querySelector('#fxo-kw').onkeydown = function (e) { if (e.key === 'Enter') o.onStart(grab()); };
      setTimeout(function () { try { block.querySelector('#fxo-kw').focus(); } catch (e) {} }, 50);
    },
    hide: function () {
      if (!this.pg) return; unhide();
      if (this.block) this.block.remove();
      if (this.t && this.t0 != null) this.t.textContent = this.t0; if (this.sub && this.s0 != null) this.sub.textContent = this.s0;
      if (this.restore) this.restore(); if (this.gen) this.pg.remove();
      this.pg = this.block = this.restore = this.t = this.sub = null; this.gen = false; this.t0 = this.s0 = null;
    }
  };

  /* صفحة الانتظار: صفحة اللعبة الأصلية في حالة الانتظار (لوحة المشاركين بأفتاراتهم وإطاراتهم وأسمائهم + الكلمة المفتاحية) */
  var lobbyHost = {
    supports: function (id) { return !!gamePage(id); },
    show: function (o) {
      var base = o.cfg.base, id = gamePage(base); if (!id) return false;
      var pg = pgEl(id);
      if (this.pg !== pg) { this.hide(); this.pg = pg; this.restore = takeOver(pg); hideEls(pg, '.top-bar,.game-bottom-row,.panel-right,.rf-badge'); var c = document.createElement('div'); c.className = 'fxo-ctrl'; pg.appendChild(c); this.ctl = c; retitle(pg, o.cfg); }
      var ov = pg.querySelector('.participants-overlay'); if (ov) ov.style.display = 'flex';
      var st = pg.querySelector('.status-strip'); if (st) { st.className = 'status-strip waiting'; st.textContent = '⏳ في انتظار المشاركين — اكتب «' + o.keyword + '» في الشات للانضمام'; }
      var kwb = pg.querySelector('.game-special-btn'); if (kwb) { kwb.style.setProperty('display', 'inline-flex', 'important'); kwb.innerHTML = 'الكلمة المفتاحية: <b>' + esc(o.keyword) + '</b> 🔑'; }
      var wrap = pg.querySelector('.participants-usernames');
      var sig = o.players.map(function (p) { return p.id + p.name + (p.avatar || ''); }).join('|');
      if (wrap && wrap.dataset.lsig !== sig) {
        wrap.dataset.lsig = sig; wrap.innerHTML = '';
        if (!o.players.length) wrap.innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
        o.players.forEach(function (p, i) { var u = Object.assign({ uniqueId: p.id, nickname: p.name, avatar: p.avatar || '' }, p.user || {}, { nickname: p.name }); try { wrap.appendChild(buildParticipantChip(u, i + 1)); } catch (e) { wrap.insertAdjacentHTML('beforeend', '<div class="p-username-tag"><div class="p-avatar-circle" style="background:' + grad(i) + '">' + chip(u) + '</div><span class="p-username-name">' + esc(p.name) + '</span></div>'); } });
      }
      var cn = pg.querySelector('.participants-big-count'); if (cn) cn.textContent = o.players.length;
      var lb = pg.querySelector('.participants-label'); if (lb) lb.textContent = 'مشارك دخل ' + o.cfg.name + ' (الحد ' + o.cfg.settings.maxPlayers + ')';
      var b = this.ctl.querySelector('button'); if (!b) { this.ctl.innerHTML = '<button class="rd-btn" data-begin type="button">▶ ابدأ الراوند</button>'; b = this.ctl.querySelector('button'); b.onclick = function () { o.onStart(); }; }
      b.disabled = o.players.length < 2; b.style.opacity = b.disabled ? '.5' : '1';
      return true;
    },
    hide: function () {
      if (!this.pg) return; var pg = this.pg; unhide(); retitleBack(pg);
      var ov = pg.querySelector('.participants-overlay'); if (ov) ov.style.display = ''; var kwb = pg.querySelector('.game-special-btn'); if (kwb) kwb.style.removeProperty('display');
      var wrap = pg.querySelector('.participants-usernames'); if (wrap) { delete wrap.dataset.lsig; wrap.innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>'; }
      var st = pg.querySelector('.status-strip'); if (st) { st.className = 'status-strip waiting'; }
      if (this.ctl) this.ctl.remove(); if (this.restore) this.restore(); this.pg = this.ctl = this.restore = null;
    }
  };

  /* ألعاب الستريمر الجديدة (البطاقة الأخيرة · ورّط الستريمر · إجابة بلا توأم): صفحاتها الأصلية في وضع «اللعب» */
  var setView = function (pg, v) { pg.__v0 = pg.__v0 || pg.dataset.view; pg.dataset.view = v; };
  var unView = function (pg) { if (pg.__v0) pg.dataset.view = pg.__v0; delete pg.__v0; };
  PAGES.push({ id: 'lastcard', title: 'البطاقة الأخيرة', page: 'lastcard', win: 'lastcard-winner', prize: 'آخر بطاقة بقيت على الطاولة',
    mount: function (pg) { setView(pg, 'play'); var b = pg.querySelector('#lc-board'); if (b) { this.b0 = b.innerHTML; b.className = 'lc-board picking'; } },
    unmount: function (pg) { unView(pg); var b = pg.querySelector('#lc-board'); if (b) { b.textContent = ''; b.className = 'lc-board'; } var t = pg.querySelector('#lc-turn'); if (t) t.textContent = ''; },
    fill: function (pg, g, ctx, H) {
      var b = pg.querySelector('#lc-board'), sig = g.players.map(function (p) { return p.id + p.alive; }).join('|');
      if (b && b.dataset.sig !== sig) {
        b.dataset.sig = sig; b.textContent = '';
        g.players.slice().sort(function (x, y) { return x.slot - y.slot; }).forEach(function (p) {
          var u = ctx.user(p.id), n = document.createElement('div'); n.className = 'lc-card down' + (p.alive ? '' : ' gone');
          n.innerHTML = '<div class="lc-inner"><div class="lc-face lc-front"><small>' + p.slot + '</small><span class="s3-av"></span><b>' + esc(p.name) + '</b></div><div class="lc-face lc-back-face"><b>' + p.slot + '</b><span>احسمها</span></div></div>';
          var av = n.querySelector('.s3-av'); if (window.S3 && S3.avatar) av.replaceWith(S3.avatar({ nickname: p.name, avatar: u && u.avatar })); b.appendChild(n);
        });
      }
      H.setT(pg, 'lc-count', g.alive().length); H.setT(pg, 'lc-count-label', 'بطاقة باقية');
      var by = g.phase === 'pick' ? g.map[g.pick.by] : null;
      H.setT(pg, 'lc-turn', by ? 'الدور على ' + by.name + ' — اكتب رقم البطاقة' : g.phase === 'trial' ? g.trial.title + ' — ' + g.trial.cmd : g.phase === 'result' ? (g.log[0] || '') : '');
    } });
  PAGES.push({ id: 'spot', title: 'ورّط الستريمر', page: 'spot', win: 'spot-winner', inline: true,
    mount: function (pg) { setView(pg, 'play'); }, unmount: function (pg) { unView(pg); H0(pg, 'ps-text', ''); },
    fill: function (pg, g, ctx, H) { H.setT(pg, 'ps-count', g.alive().length); H.setT(pg, 'ps-round', 'الجولة ' + g.turn); H.setT(pg, 'ps-clock', g.phase === 'trial' || g.phase === 'pick' ? H.left() : ''); H.setT(pg, 'ps-type', g.trial ? g.trial.title : ''); H.setT(pg, 'ps-text', g.phase === 'trial' ? String(g.state.q || '') : (g.log[0] || '')); } });
  PAGES.push({ id: 'notwin', title: 'إجابة بلا توأم', page: 'notwin', win: 'notwin-winner', inline: true,
    mount: function (pg) { setView(pg, 'play'); }, unmount: function (pg) { unView(pg); H0(pg, 'nt-qtext', ''); },
    fill: function (pg, g, ctx, H) { H.setT(pg, 'nt-total', g.alive().length); H.setT(pg, 'nt-round', 'الجولة ' + g.turn); H.setT(pg, 'nt-clock', g.phase === 'trial' || g.phase === 'pick' ? H.left() : ''); H.setT(pg, 'nt-cat', g.trial ? g.trial.title : ''); H.setT(pg, 'nt-qtext', g.phase === 'trial' ? String(g.state.q || '') : (g.log[0] || '')); } });
  function H0(pg, id, t) { var e = pg.querySelector('#' + id); if (e) e.textContent = t; }

  window.EhsFusionRenderers = {
    register: function (id, r) { REG[id] = r; },
    get: function (id) { return REG[id] || null; },
    ids: function () { return Object.keys(REG); },
    title: function (id) { return REG[id] ? REG[id].title : null; },
    setup: setupHost, lobby: lobbyHost,
    helpers: { esc: esc, flagOf: flagOf, rosterCells: rosterCells, countryCards: countryCards, grad: grad, chip: chip }
  };
  window.EhsFusionRenderers.register('cw', cw); window.EhsFusionRenderers.register('rou', rou); window.EhsFusionRenderers.register('chairs', chairs); window.EhsFusionRenderers.register('cr', cr); PAGES.forEach(function (sp) { window.EhsFusionRenderers.register(sp.id, pageHost(sp)); });
})();
