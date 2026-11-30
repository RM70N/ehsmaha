/* LIA ON TOP — محرك التأثيرات (يُحمَّل فقط بعد موافقة قواعد RTDB). يعمل على كل ألعاب الستريمر لأن كل فوز يمرّ عبر recordWin.
 * القواعد/القدرات/التحديات/البطولات تُحفظ في liaOnTop/* والخادم (قواعد RTDB) يفرض حدودها: حد المالك maxBonus، وقت الخادم، التبريد، والصلاحيات.
 * التأثيرات تُحسب في صفحة LiA (التي تستضيف اللعبة)، وتضيف فوزات فقط ولا تنقص أبداً. */
(function () {
  'use strict';
  var Lia = window.Lia; if (!Lia || Lia.eng) return;
  var norm = Lia.norm, enc = Lia.enc;
  var eng = Lia.eng = { rules: {}, members: {}, abil: {}, live: {}, ch: {}, chProg: {}, tour: {}, tourSt: {}, feed: [], _subbed: false, _boostUsed: {}, _claiming: {}, _streak: null, _chStreak: {} };
  var fb = function () { return window.__fb; };
  var ref = function (p) { return fb().rtdbRef(fb().rtdb, 'liaOnTop/' + p); };
  var ts = function () { return fb().rtdbServerTimestamp(); };
  var uidGen = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  eng.maxBonus = function () { var m = +(Lia.config && Lia.config.maxBonus); return m >= 1 ? Math.min(50, m) : 3; };

  /* ---------- مطابقة اسم اللعبة (عربي): بلا تشكيل/مسافات/ألف ممدودة؛ تطابق أو احتواء ---------- */
  function gnorm(s) { return String(s || '').toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^ء-يa-z0-9]+/g, ''); }
  eng.gnorm = gnorm;
  eng.gameMatch = function (games, game) {
    var g = String(games || '').trim(); if (!g || g === '*') return true;
    var n = gnorm(game); if (!n) return false;
    return g.split('|').some(function (x) { var a = gnorm(x); return a.length >= 2 && (a === n || n.indexOf(a) >= 0 || (a.indexOf(n) >= 0 && n.length >= 4)); });
  };
  eng.gamesList = function () {
    var out = {}; ((window.EHS_OPS_GAMES || [])).forEach(function (g) { if (g && g.title) out[g.title] = 1; });
    var s = Lia.session; if (s) Object.keys(s.games || {}).forEach(function (k) { var n = s.games[k].name; if (n && n !== '—') out[n] = 1; });
    return Object.keys(out).sort(function (a, b) { return a.localeCompare(b, 'ar'); });
  };

  /* ---------- اشتراكات البيانات ---------- */
  function sub(path, set) {
    Lia._unsubs.push(fb().rtdbOnValue(ref(path), function (s) { set(s.exists() ? s.val() : null); Lia.emit('eng'); }, function () {}));
  }
  function ensureSubs() {
    if (eng._subbed || !Lia.allowed || !fb() || !fb().rtdbOnValue) return; eng._subbed = true;
    sub('rules', function (v) { eng.rules = v || {}; });
    sub('community/members', function (v) { eng.members = v || {}; });
    sub('abilities', function (v) { eng.abil = v || {}; });
    sub('live', function (v) { eng.live = v || {}; });
    sub('challenges', function (v) { eng.ch = v || {}; });
    sub('chProgress', function (v) { eng.chProg = v || {}; });
    sub('tournaments', function (v) { eng.tour = v || {}; });
    sub('tourStandings', function (v) { eng.tourSt = v || {}; });
  }
  Lia.on(function (what) {
    if (what === 'auth') { eng._subbed = false; eng.rules = {}; eng.members = {}; eng.abil = {}; eng.live = {}; eng.ch = {}; eng.chProg = {}; eng.tour = {}; eng.tourSt = {}; }
    if (what === 'config') ensureSubs();
  });
  ensureSubs();

  /* ---------- حالات ---------- */
  eng.paused = function () { return eng.live && eng.live.paused === true; };
  eng.crown = function () {
    var c = eng.abil && eng.abil.crown; if (!c || !c.startedAt || !c.minutes || !c.target) return null;
    var end = c.startedAt + c.minutes * 60000; if (c.stoppedAt) end = Math.min(end, c.stoppedAt);
    return Lia.now() < end ? { target: c.target, endsAt: end, left: end - Lia.now() } : null;
  };
  eng.boost = function () {
    var b = eng.abil && eng.abil.boost; if (!b || !b.armedAt || b.usedAt || eng._boostUsed[b.armedAt]) return null;
    return Lia.now() < b.armedAt + 600000 ? { extra: b.extra, left: b.armedAt + 600000 - Lia.now(), armedAt: b.armedAt } : null;
  };
  eng.chActive = function (c) { return c && c.status === 'active' && Lia.now() < c.startedAt + c.minutes * 60000; };
  eng.tourActive = function (t) { return t && t.status === 'active' && (!t.minutes || Lia.now() < t.startedAt + t.minutes * 60000); };
  eng.isMember = function (uid, name) { var k = enc(norm(uid)); var m = eng.members[k] || eng.members[enc(norm(name))]; return m || null; };

  /* ---------- حساب الفوزات الإضافية لكل فوز (يستدعيه recordWin قبل الحفظ) ---------- */
  window.__liaExtraWins = function (info) {
    try {
      if (!Lia.allowed || !Lia.config || Lia._gifting || norm(info.streamer) !== norm(Lia.config.tiktok) || eng.paused()) return 0;
      var t = Date.now(), s = Lia.session, fresh = !s || t - s.lastAt > 3 * 3600 * 1000;
      var sWins = (fresh ? 0 : s.totals.wins) + 1, pk = enc(norm(info.uid) || info.name || '?');
      var pWins = ((!fresh && s.players[pk]) ? s.players[pk].wins : 0) + 1;
      var sid = fresh ? 'new' : s.id, st = eng._streak;
      eng._streak = st = (st && st.sid === sid && st.uid === pk) ? { sid: sid, uid: pk, count: st.count + 1 } : { sid: sid, uid: pk, count: 1 };
      var base = Math.max(1, +info.n || 1), mb = eng.maxBonus(), ruleExtra = 0, notes = [];
      Object.keys(eng.rules).forEach(function (id) {
        var r = eng.rules[id]; if (!r || r.enabled !== true || !eng.gameMatch(r.games, info.game)) return;
        var ok = r.cond === 'any' || (r.cond === 'first' && pWins === 1) || (r.cond === 'streak' && st.count >= r.condN) || (r.cond === 'nth' && sWins % r.condN === 0) ||
          (r.cond === 'member' && !!eng.isMember(info.uid, info.name) && (!r.tag || (eng.isMember(info.uid, info.name).tag === r.tag)));
        if (!ok) return;
        var e = r.mode === 'mult' ? base * (Math.min(3, Math.max(2, +r.value || 2)) - 1) : Math.max(0, +r.value || 0);
        if (e > 0) { ruleExtra += e; notes.push('قاعدة: ' + r.name); }
      });
      var extra = Math.min(mb, ruleExtra);                                   // سقف القواعد مجتمعة = حد المالك
      var cr = eng.crown(); if (cr && norm(cr.target.uid) === norm(info.uid)) { extra += base; notes.push('تاج مضاعف'); }
      var bo = eng.boost(); if (bo) { extra += Math.min(mb, bo.extra); notes.push('دفعة الفوز'); eng._boostUsed[bo.armedAt] = true; try { fb().rtdbUpdate(ref('abilities/boost'), { usedAt: ts() }); } catch (e) {} }
      info.notes = notes; eng._lastNotes = notes;
      return Math.max(0, Math.round(extra));
    } catch (e) { return 0; }
  };

  /* ---------- بعد تسجيل الفوز: تقدّم التحديات والبطولات ---------- */
  Lia.afterWin = function (ev, s, pk, t) {
    var key = enc(norm(ev.uid) || ev.name || '?'), name = ev.name || norm(ev.uid);
    eng.feed.unshift({ at: t, name: name, game: ev.game || '', counted: +ev.counted || 0, base: +ev.base || 0, bonus: +ev.bonus || 0, notes: eng._lastNotes || [] }); eng._lastNotes = []; if (eng.feed.length > 40) eng.feed.length = 40;
    if (eng.paused()) return;
    Object.keys(eng.ch).forEach(function (id) {
      var c = eng.ch[id]; if (!eng.chActive(c) || eng._claiming[id] || !eng.gameMatch(c.games, ev.game)) return;
      var P = (eng.chProg[id] = eng.chProg[id] || {}), cur = P[key] || { name: name, uid: ev.uid, count: 0 }, n;
      if (c.kind === 'streak') { var cs = eng._chStreak[id]; eng._chStreak[id] = cs = (cs && cs.uid === key) ? { uid: key, count: cs.count + 1 } : { uid: key, count: 1 }; n = cs.count; }
      else n = cur.count + 1;
      var rec = { name: name, uid: ev.uid, count: n, at: fb().rtdbServerTimestamp() };
      P[key] = { name: name, uid: ev.uid, count: n };
      try { fb().rtdbSet(ref('chProgress/' + id + '/' + key), rec); } catch (e) {}
      if (n >= c.target) {
        eng._claiming[id] = true;
        fb().rtdbUpdate(ref('challenges/' + id), { status: 'done', winner: { uid: String(ev.uid || ''), name: name }, endedAt: ts() }).then(function () {
          var g = eng.grant(ev.uid, name, c.reward, 'تحدي LiA');
          Lia.audit('challenge.win', { id: id, player: norm(ev.uid), reward: c.reward, applied: g.ok });
          Lia.emit('toast', g.ok ? ('أنجز ' + name + ' التحدي: +' + c.reward + ' فوز') : ('أنجز ' + name + ' التحدي لكن تعذّر إضافة الجائزة: ' + g.reason));
        }).catch(function () { eng._claiming[id] = false; });
      }
    });
    Object.keys(eng.tour).forEach(function (id) {
      var tr = eng.tour[id]; if (!eng.tourActive(tr) || !eng.gameMatch(tr.games, ev.game)) return;
      var S = (eng.tourSt[id] = eng.tourSt[id] || {}), cur = S[key] || { name: name, uid: ev.uid, points: 0, wins: 0 };
      var nx = { name: name, uid: ev.uid, points: cur.points + tr.pointsPerWin, wins: cur.wins + 1 }; S[key] = nx;
      try { fb().rtdbSet(ref('tourStandings/' + id + '/' + key), nx); } catch (e) {}
    });
  };

  /* ---------- منح فوزات مباشرة (هدية/جائزة تحدي): عبر recordWin نفسها حتى تظهر في لوحة الفائزين ---------- */
  function totalWins() {
    try { var b = (scoreLoad() || {})[scoreCurrentStreamer] || {}, n = 0; Object.keys(b).forEach(function (k) { if (b[k] && !b[k].mergedInto) n += b[k].wins || 0; }); return n; } catch (e) { return -1; }
  }
  eng.grant = function (uid, name, k, label) {
    try {
      k = Math.min(eng.maxBonus(), Math.max(1, Math.round(+k || 0)));
      if (typeof window.recordWin !== 'function') return { ok: false, reason: 'نظام الفوزات غير جاهز' };
      if (norm(scoreCurrentStreamer) !== norm(Lia.config && Lia.config.tiktok)) return { ok: false, reason: 'حساب بثك غير مشغَّل الآن' };
      var before = totalWins(); Lia._gifting = true;
      try { window.recordWin({ uniqueId: uid, nickname: name }, label || 'هدية LiA', k); } finally { Lia._gifting = false; }
      var after = totalWins(); if (before < 0 || after < 0) return { ok: false, reason: 'تعذّر التحقق' };
      return after - before >= k ? { ok: true, added: after - before } : { ok: false, reason: 'لم تُسجَّل الفوزات (فعالية مجمّدة أو إيقاف هدايا)' };
    } catch (e) { Lia._gifting = false; return { ok: false, reason: 'خطأ: ' + (e && e.message) }; }
  };

  /* ---------- إنهاء البطولات المنتهية وقتها ---------- */
  eng.champion = function (id) {
    var S = eng.tourSt[id] || {}, a = Object.keys(S).map(function (k) { return S[k]; }).sort(function (x, y) { return y.points - x.points || y.wins - x.wins; });
    return a[0] || null;
  };
  setInterval(function () {
    if (!Lia.allowed || !Lia.perm('tournaments')) return;
    Object.keys(eng.tour).forEach(function (id) {
      var t = eng.tour[id]; if (!t || t.status !== 'active' || !t.minutes || Lia.now() < t.startedAt + t.minutes * 60000 || eng._claiming['t' + id]) return;
      eng._claiming['t' + id] = true; eng.endTournament(id).catch(function () { eng._claiming['t' + id] = false; });
    });
  }, 5000);

  /* ---------- أوامر الكتابة (الخادم يفرض الحدود؛ هنا تحقّق مبكر برسائل مفهومة) ---------- */
  function need(p) { if (!Lia.perm(p)) throw new Error('لا تملك هذه الصلاحية'); }
  var P = function (fn) { return new Promise(function (res, rej) { try { res(fn()); } catch (e) { rej(e); } }); };
  eng.saveRule = function (r) {
    return P(function () {
      need('rules'); var mb = eng.maxBonus(), id = r.id || 'r' + uidGen();
      if (!r.id && Object.keys(eng.rules).length >= 30) throw new Error('الحد الأقصى 30 قاعدة');
      var name = String(r.name || '').trim().slice(0, 60); if (!name) throw new Error('اكتب اسم القاعدة');
      var v = Math.round(+r.value); if (r.mode === 'add' ? !(v >= 1 && v <= mb) : !(v >= 2 && v <= 3)) throw new Error(r.mode === 'add' ? 'الإضافة بين 1 و' + mb + ' (حد المالك)' : 'المضاعفة ×2 أو ×3');
      var condN = Math.round(+r.condN || 1); if (!(condN >= 1 && condN <= 100)) throw new Error('الرقم بين 1 و100');
      var o = { name: name, games: String(r.games || '').slice(0, 200), cond: r.cond, condN: condN, mode: r.mode, value: v, enabled: r.enabled !== false, createdAt: r.createdAt || ts() };
      if (r.tag) o.tag = String(r.tag).slice(0, 20);
      return fb().rtdbSet(ref('rules/' + id), o).then(function () { Lia.audit('rule.save', { id: id, name: name }); return id; });
    });
  };
  eng.toggleRule = function (id, on) { return P(function () { need('rules'); var r = eng.rules[id]; if (!r) throw new Error('القاعدة غير موجودة'); return fb().rtdbSet(ref('rules/' + id), Object.assign({}, r, { enabled: !!on })).then(function () { Lia.audit('rule.toggle', { id: id, on: !!on }); }); }); };
  eng.delRule = function (id) { return P(function () { need('rules'); return fb().rtdbSet(ref('rules/' + id), null).then(function () { Lia.audit('rule.delete', { id: id }); }); }); };
  eng.startCrown = function (target, minutes) {
    return P(function () {
      need('abilities'); minutes = Math.round(+minutes); if (!(minutes >= 1 && minutes <= 30)) throw new Error('المدة بين 1 و30 دقيقة'); if (!target || !target.uid) throw new Error('اختر لاعباً');
      if (eng.crown()) throw new Error('هناك تاج فعّال، أوقفه أولاً');
      return fb().rtdbSet(ref('abilities/crown'), { startedAt: ts(), minutes: minutes, target: { uid: String(target.uid).slice(0, 120), name: String(target.name || '').slice(0, 60) } }).then(function () { Lia.audit('ability.crown', { player: norm(target.uid), minutes: minutes }); });
    });
  };
  eng.stopCrown = function () { return P(function () { need('abilities'); if (!eng.crown()) return null; return fb().rtdbUpdate(ref('abilities/crown'), { stoppedAt: ts() }).then(function () { Lia.audit('ability.crown.stop', {}); }); }); };
  eng.armBoost = function (extra) {
    return P(function () {
      need('abilities'); extra = Math.round(+extra); if (!(extra >= 1 && extra <= eng.maxBonus())) throw new Error('الإضافة بين 1 و' + eng.maxBonus() + ' (حد المالك)');
      if (eng.boost()) throw new Error('هناك دفعة مجهَّزة بانتظار الفوز التالي');
      return fb().rtdbSet(ref('abilities/boost'), { armedAt: ts(), extra: extra }).then(function () { Lia.audit('ability.boost', { extra: extra }); });
    });
  };
  eng.sendGift = function (target, extra) {
    return P(function () {
      need('abilities'); extra = Math.round(+extra); if (!(extra >= 1 && extra <= eng.maxBonus())) throw new Error('الهدية بين 1 و' + eng.maxBonus() + ' (حد المالك)'); if (!target || !target.uid) throw new Error('اختر لاعباً');
      var g = eng.abil.gift; if (g && g.at && Lia.now() < g.at + 20000) throw new Error('انتظر ' + Math.ceil((g.at + 20000 - Lia.now()) / 1000) + ' ثانية بين الهدايا');
      if (norm(scoreCurrentStreamer) !== norm(Lia.config && Lia.config.tiktok)) throw new Error('حساب بثك غير مشغَّل الآن');
      return fb().rtdbSet(ref('abilities/gift'), { at: ts(), extra: extra, target: { uid: String(target.uid).slice(0, 120), name: String(target.name || '').slice(0, 60) } }).then(function () {
        var r = eng.grant(target.uid, target.name, extra, 'هدية LiA'); Lia.audit('ability.gift', { player: norm(target.uid), extra: extra, applied: r.ok });
        if (!r.ok) throw new Error('سُجّلت الهدية لكن لم تُضَف الفوزات: ' + r.reason); return r;
      });
    });
  };
  eng.startChallenge = function (c) {
    return P(function () {
      need('challenges'); var id = 'c' + uidGen(), title = String(c.title || '').trim().slice(0, 60); if (!title) throw new Error('اكتب عنوان التحدي');
      var target = Math.round(+c.target), reward = Math.round(+c.reward), minutes = Math.round(+c.minutes);
      if (!(target >= 1 && target <= 50)) throw new Error('الهدف بين 1 و50'); if (!(reward >= 1 && reward <= eng.maxBonus())) throw new Error('الجائزة بين 1 و' + eng.maxBonus() + ' (حد المالك)'); if (!(minutes >= 1 && minutes <= 240)) throw new Error('المدة بين 1 و240 دقيقة');
      if (Object.keys(eng.ch).some(function (k) { return eng.chActive(eng.ch[k]); })) throw new Error('هناك تحدٍ فعّال، أنهِه أولاً');
      return fb().rtdbSet(ref('challenges/' + id), { title: title, kind: c.kind === 'streak' ? 'streak' : 'wins', target: target, games: String(c.games || '').slice(0, 200), reward: reward, minutes: minutes, startedAt: ts(), status: 'active' }).then(function () { Lia.audit('challenge.start', { id: id, title: title }); return id; });
    });
  };
  eng.stopChallenge = function (id) { return P(function () { need('challenges'); return fb().rtdbUpdate(ref('challenges/' + id), { status: 'stopped', endedAt: ts() }).then(function () { Lia.audit('challenge.stop', { id: id }); }); }); };
  eng.startTournament = function (t) {
    return P(function () {
      need('tournaments'); var id = 't' + uidGen(), name = String(t.name || '').trim().slice(0, 60); if (!name) throw new Error('اكتب اسم البطولة');
      var pts = Math.round(+t.pointsPerWin), minutes = Math.round(+t.minutes || 0); if (!(pts >= 1 && pts <= 10)) throw new Error('نقاط الفوز بين 1 و10'); if (!(minutes >= 0 && minutes <= 720)) throw new Error('المدة بين 0 (مفتوحة) و720 دقيقة');
      if (Object.keys(eng.tour).some(function (k) { return eng.tourActive(eng.tour[k]); })) throw new Error('هناك بطولة فعّالة، أنهِها أولاً');
      return fb().rtdbSet(ref('tournaments/' + id), { name: name, games: String(t.games || '').slice(0, 200), pointsPerWin: pts, minutes: minutes, startedAt: ts(), status: 'active' }).then(function () { Lia.audit('tournament.start', { id: id, name: name }); return id; });
    });
  };
  eng.endTournament = function (id) {
    return P(function () {
      need('tournaments'); var ch = eng.champion(id), u = { status: 'ended', endedAt: ts() }; if (ch) u.champion = { name: ch.name, uid: String(ch.uid || ''), points: ch.points };
      return fb().rtdbUpdate(ref('tournaments/' + id), u).then(function () { Lia.audit('tournament.end', { id: id, champion: ch ? norm(ch.uid) : null }); });
    });
  };
  eng.addMember = function (m) {
    return P(function () {
      need('community'); var name = String(m.name || '').trim().slice(0, 40); if (!name) throw new Error('اكتب اسم اللاعب');
      var tag = ['vip', 'member', 'fighter'].indexOf(m.tag) >= 0 ? m.tag : 'member', k = enc(norm(m.uid) || norm(name));
      if (!eng.members[k] && Object.keys(eng.members).length >= 500) throw new Error('الحد الأقصى 500 عضو');
      var o = { name: name, tag: tag, addedAt: (eng.members[k] && eng.members[k].addedAt) || Date.now() }; if (m.uid) o.uid = String(m.uid).slice(0, 120); if (m.note) o.note = String(m.note).slice(0, 80);
      return fb().rtdbSet(ref('community/members/' + k), o).then(function () { Lia.audit('member.save', { key: k, tag: tag }); return k; });
    });
  };
  eng.delMember = function (k) { return P(function () { need('community'); return fb().rtdbSet(ref('community/members/' + k), null).then(function () { Lia.audit('member.delete', { key: k }); }); }); };
  eng.setPaused = function (on) { return P(function () { if (!Lia.allowed) throw new Error('no-permission'); return fb().rtdbSet(ref('live/paused'), !!on).then(function () { Lia.audit(on ? 'effects.pause' : 'effects.resume', {}); }); }); };
})();
