/*
 * محرك توزيع «احسمها» اليومي — Intelligent Daily Rotation Engine
 * وحدة نقية بلا اعتماد على DOM أو الشبكة، تعمل في المتصفح وفي Node (للمحاكاة والاختبار).
 *
 * المبادئ:
 *  1) السلسلة S = دورة0 ++ دورة1 ++ ... ؛ كل دورة ترتيبٌ كامل لكل الألعاب المؤهلة (كل لعبة مرة واحدة بالضبط).
 *     تشكيلة اليوم d = S[4d .. 4d+3] ← لا تتكرر لعبة قبل اكتمال الدورة، ويُكمَّل اليوم الأخير بألعاب بداية الدورة التالية
 *     (مثال 47 لعبة: 11 يوماً × 4 + يوم 12 = 3 متبقية + أول لعبة من الدورة الجديدة) بلا ضياع ولا تكرار داخل اليوم.
 *  2) حتمي بالكامل: نفس المدخلات (يوم الرياض + قائمة الألعاب + الدورات المجمَّدة) = نفس التشكيلة لكل الأجهزة، بلا كتابة بقاعدة البيانات.
 *  3) الدورة الجديدة تختلف عن السابقة: ترتيب مختلف، مجموعات رباعية مختلفة قدر الإمكان، ولا تبدأ بأواخر الدورة السابقة.
 *  4) التنويع: داخل اليوم الواحد تُفضَّل أصناف مختلفة، ولا تُضحّي قاعدة التنويع أبداً بقاعدة عدم التكرار/الاكتمال.
 *  5) الألعاب المعطّلة/تحت الصيانة تُؤجَّل (تُستبدل اليوم بأقرب لعبة صالحة وتبقى في مكانها بالدورة لتظهر لاحقاً).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EhsMixEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DAY_MS = 86400000, RIYADH_OFFSET_MS = 3 * 3600000, PER_DAY = 4;

  /* اليوم بتوقيت الرياض (UTC+3 بلا توقيت صيفي): رقم صحيح يزيد عند 00:00 بتوقيت الرياض */
  function riyadhDay(ms) { return Math.floor((ms + RIYADH_OFFSET_MS) / DAY_MS); }
  function riyadhDateString(day) { return new Date(day * DAY_MS).toISOString().slice(0, 10); }
  function nextChangeMs(ms) { return (riyadhDay(ms) + 1) * DAY_MS - RIYADH_OFFSET_MS; }

  function hash32(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffled(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* يبني سلسلة الدورة: تجميع رباعي متنوّع الأصناف على ترتيب عشوائي مبذور */
  function buildOrder(ids, cat, rand) {
    var pool = shuffled(ids, rand), out = [];
    while (pool.length) {
      var group = [pool.shift()], seen = {};
      seen[cat(group[0])] = 1;
      while (group.length < PER_DAY && pool.length) {
        var k = -1;
        for (var i = 0; i < pool.length; i++) { if (!seen[cat(pool[i])]) { k = i; break; } }
        if (k < 0) k = 0;                       // لا صنف جديد: نأخذ التالي (الاكتمال أهم من التنويع)
        var g = pool.splice(k, 1)[0]; group.push(g); seen[cat(g)] = 1;
      }
      out = out.concat(group);
    }
    return out;
  }


  /* يبدّل لاعبي رأس الدورة المتعارضين (مع آخر 4 من الدورة السابقة أو مع يوم العبور) بألعاب من بقية الدورة */
  function repairHead(cand, lastFour, tail, r) {
    var a = cand.slice(), head = PER_DAY;
    function bad(i, id) { return lastFour.indexOf(id) >= 0 || (i < r && tail.indexOf(id) >= 0); }
    for (var i = 0; i < head; i++) {
      if (!bad(i, a[i])) continue;
      for (var j = a.length - 1; j >= head; j--) {
        if (!bad(i, a[j])) { var t = a[i]; a[i] = a[j]; a[j] = t; break; }
      }
    }
    return a;
  }

  function groupsSig(order) {
    var s = {};
    for (var i = 0; i + PER_DAY <= order.length; i += PER_DAY) s[order.slice(i, i + PER_DAY).slice().sort().join('|')] = 1;
    return s;
  }

  /*
   * مولّد الدورات: ctx = { games:[{id,cat}], frozen:[[ids...]...], disabled:{} }
   * دورة k = المجمَّدة إن وُجدت (تُحفظ للمراجعة) وإلا الألعاب المؤهلة الحالية.
   */
  function Engine(ctx) {
    ctx = ctx || {};
    var self = this;
    this.games = {}; (ctx.games || []).forEach(function (g) { self.games[g.id] = g; });
    this.frozen = ctx.frozen || [];
    this.epochDay = ctx.epochDay || 0;           // اليوم (بتوقيت الرياض) الذي تبدأ منه الدورة 0
    this.disabled = ctx.disabled || {};
    this._cycles = [];                           // [{ids, order, start}]
    var cur = Object.keys(this.games).sort();
    this.currentIds = cur;
  }
  Engine.prototype.cat = function (id) { var g = this.games[id]; return (g && g.cat) || '?'; };
  Engine.prototype.idsForCycle = function (k) {
    var f = this.frozen[k];
    var base = f && f.length ? f.slice() : this.currentIds.slice();
    var self = this;
    // لعبة مجمَّدة لم تعد موجودة بالمكتبة تُحذف؛ ولا تُدرج ألعاب جديدة داخل دورة مجمَّدة (تدخل بالدورة التالية)
    return base.filter(function (id) { return !!self.games[id]; }).sort();
  };
  Engine.prototype.cycle = function (k) {
    while (this._cycles.length <= k) {
      var i = this._cycles.length, ids = this.idsForCycle(i), prev = this._cycles[i - 1];
      var order = null, best = null, bestScore = Infinity, self = this;
      var tries = ids.length <= PER_DAY ? 1 : 40;
      var rPrev = ids.length > PER_DAY && prev ? groupsSig(prev.order) : {};
      var start = prev ? prev.start + prev.order.length : 0, m = start % PER_DAY, r = (PER_DAY - m) % PER_DAY; // r = كم لعبة من رأس هذه الدورة تُكمل يوم العبور
      var tail = m && prev ? prev.order.slice(-m) : [];
      for (var t = 0; t < tries; t++) {
        var cand = buildOrder(ids, function (id) { return self.cat(id); }, rng(hash32('ehsmaha-daily-mix:' + i + ':' + t)));
        if (prev && ids.length >= 2 * PER_DAY) cand = repairHead(cand, prev.order.slice(-PER_DAY), tail, r);
        var score = 0;
        if (prev && ids.length > PER_DAY) {
          if (cand.join() === prev.order.join()) score += 1000;
          // رأس الدورة لا يعيد أواخر الدورة السابقة (يوم العبور لا يحتوي لعبة مرتين)
          var head = cand.slice(0, r);
          head.forEach(function (id) { if (tail.indexOf(id) >= 0) score += 500; });
          // لا تبدأ بأواخر الدورة السابقة (آخر 4)
          var lastFour = prev.order.slice(-PER_DAY);
          cand.slice(0, PER_DAY).forEach(function (id) { if (lastFour.indexOf(id) >= 0) score += 20; });
          // تجنّب نفس المجموعات الرباعية
          var sig = groupsSig(cand); Object.keys(sig).forEach(function (s) { if (rPrev[s]) score += 10; });
        }
        if (score < bestScore) { bestScore = score; best = cand; if (!score) break; }
      }
      order = best || [];
      this._cycles.push({ index: i, ids: ids, order: order, score: bestScore, start: start });
    }
    return this._cycles[k];
  };

  /* موضع اليوم في السلسلة المتصلة: يعيد الدورة والإزاحة لكل خانة */
  Engine.prototype.slot = function (pos) {
    var k = 0, acc = 0;
    for (;;) {
      var c = this.cycle(k);
      if (!c.order.length) throw new Error('لا توجد ألعاب مؤهلة');
      if (pos < acc + c.order.length) return { cycle: k, offset: pos - acc, id: c.order[pos - acc] };
      acc += c.order.length; k++;
    }
  };

  /* ترتيب المراحل داخل اليوم: أصناف متجاورة مختلفة متى أمكن، وبترتيب يختلف من يوم لآخر */
  Engine.prototype.stageOrder = function (ids, day) {
    var self = this, rand = rng(hash32('stages:' + day)), best = ids.slice(), bestScore = Infinity;
    for (var t = 0; t < 24; t++) {
      var cand = shuffled(ids, rand), s = 0;
      for (var i = 1; i < cand.length; i++) if (self.cat(cand[i]) === self.cat(cand[i - 1])) s++;
      if (s < bestScore) { bestScore = s; best = cand; if (!s) break; }
    }
    return best;
  };

  /*
   * تشكيلة يوم: day = رقم يوم الرياض.
   * الألعاب المعطّلة اليوم تُستبدل بالتالية الصالحة (لا تتكرر داخل اليوم ولا تُحذف من الدورة).
   */
  Engine.prototype.lineup = function (day) {
    var d = day - this.epochDay;
    if (d < 0) throw new Error('يوم قبل بداية الدورة 0');
    var base = d * PER_DAY, games = [], deferred = [], pos = base, guard = 0, ownCycle = this.slot(base).cycle;
    while (games.length < PER_DAY && guard++ < 4000) {
      var s = this.slot(pos++);
      if (games.indexOf(s.id) >= 0) continue;                  // يمنع التكرار داخل اليوم عند العبور بين دورتين
      if (this.disabled[s.id]) { if (deferred.indexOf(s.id) < 0) deferred.push(s.id); continue; }
      games.push(s.id);
    }
    if (games.length < PER_DAY) throw new Error('عدد الألعاب الصالحة أقل من ' + PER_DAY);
    return { day: day, date: riyadhDateString(day), cycle: ownCycle, games: this.stageOrder(games, day), deferred: deferred };
  };

  /* حالة الدورة الحالية لعرضها: كم ظهر وكم تبقّى */
  Engine.prototype.cycleStatus = function (day) {
    var d = day - this.epochDay, pos = d * PER_DAY, s = this.slot(pos), c = this.cycle(s.cycle);
    var shownToday = s.offset + PER_DAY;           // مع تشكيلة اليوم
    var used = Math.min(c.order.length, shownToday);
    return { cycle: s.cycle, total: c.order.length, used: used, remaining: Math.max(0, c.order.length - used), usedIds: c.order.slice(0, used), remainingIds: c.order.slice(used), dayInCycle: Math.floor(s.offset / PER_DAY) + 1 };
  };
  Engine.prototype.preview = function (fromDay, n) { var out = []; for (var i = 0; i < n; i++) out.push(this.lineup(fromDay + i)); return out; };

  return { Engine: Engine, riyadhDay: riyadhDay, riyadhDateString: riyadhDateString, nextChangeMs: nextChangeMs, hash32: hash32, rng: rng, PER_DAY: PER_DAY, DAY_MS: DAY_MS };
});
