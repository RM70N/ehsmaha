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

  window.EhsFusionRenderers = {
    register: function (id, r) { REG[id] = r; },
    get: function (id) { return REG[id] || null; },
    ids: function () { return Object.keys(REG); },
    title: function (id) { return REG[id] ? REG[id].title : null; },
    helpers: { esc: esc, flagOf: flagOf, rosterCells: rosterCells, countryCards: countryCards, grad: grad, chip: chip }
  };
  window.EhsFusionRenderers.register('cw', cw); window.EhsFusionRenderers.register('rou', rou); window.EhsFusionRenderers.register('chairs', chairs); window.EhsFusionRenderers.register('cr', cr);
})();
