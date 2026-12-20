/*
 * منطق التصنيفات (المرحلة الثانية، المشروع 4) — نقي بلا DOM ولا شبكة.
 *
 * نظام النقاط الحالي لا يتغير: leaderboards/{streamer}[key].wins تراكمي. الفترات (أسبوعي/شهري) تُحسب بطرح «لقطة أساس»
 * (leaderboardBaselines) أُخذت أول مرة فُتحت فيها الفترة؛ فالفترة تُحسب من وقت اللقطة الفعلي (يُعرض للمستخدم) لا من منتصف الليل افتراضاً.
 * التاريخ قبل أول لقطة غير موجود ولا يُختلق.
 *
 * التوقيت: توقيت السعودية (UTC+3 بلا توقيت صيفي). بداية الأسبوع الأحد 00:00 (مطابق لبوت الديسكورد WEEK_START_DAY=0)، بداية الشهر اليوم 1 الساعة 00:00.
 * التعادل: النقاط تنازلياً ثم الاسم المعروض (ترتيب عربي) ثم المفتاح — ترتيب ثابت؛ الرتبة المعروضة تشترك بين المتعادلين (1،2،2،4).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.EhsRankCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DAY = 86400000, TZ = 3 * 3600000, MAX_ENTRIES = 8000;
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var ymd = function (y, m, d) { return y + '-' + pad(m) + '-' + pad(d); };
  function localParts(ms) { var d = new Date(ms + TZ); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay() }; }
  function startOfDayMs(y, m, d) { return Date.UTC(y, m - 1, d) - TZ; }

  /* معرّف الفترة: w_YYYY-MM-DD (يوم الأحد) | m_YYYY-MM-01 */
  function periodId(kind, ms) {
    var p = localParts(ms);
    if (kind === 'm') return 'm_' + ymd(p.y, p.m, 1);
    var sun = new Date(Date.UTC(p.y, p.m - 1, p.d) - p.dow * DAY); // رجوع لأحد هذا الأسبوع
    return 'w_' + ymd(sun.getUTCFullYear(), sun.getUTCMonth() + 1, sun.getUTCDate());
  }
  function periodStartMs(pid) { var m = /^[wm]_(\d{4})-(\d\d)-(\d\d)$/.exec(pid); return m ? startOfDayMs(+m[1], +m[2], +m[3]) : null; }
  function prevPeriodId(pid) {
    var s = periodStartMs(pid); if (s == null) return null;
    return periodId(pid[0], pid[0] === 'm' ? s - DAY : s - 7 * DAY);
  }
  var docId = function (pid, streamer) { return pid + '__' + String(streamer).replace(/[\/\s]/g, '_').slice(0, 80); };

  /* لقطات الأساس من لوحة الستريمرات (db = {streamer:{key:{wins,nickname,mergedInto}}}). حد أقصى MAX_ENTRIES للمستند. */
  function snapshotDocs(db, pid) {
    var kind = pid[0], out = [];
    Object.keys(db || {}).forEach(function (st) {
      var wins = {}, n = 0;
      Object.keys(db[st] || {}).forEach(function (k) { var v = db[st][k]; if (!v || v.mergedInto) return; var w = Math.floor(Number(v.wins) || 0); if (w > 0 && n < MAX_ENTRIES) { wins[k] = w; n++; } });
      if (n) out.push({ id: docId(pid, st), data: { pid: pid, kind: kind, streamer: String(st).slice(0, 80), wins: wins, n: n } });
    });
    return out;
  }
  /* قاعدة بيانات «معدّلة»: wins = max(0, الحالي − الأساس)، تُسقَط الصفوف الصفرية، وتُحذف خريطة الألعاب (تفصيل اللعبة للكل فقط) */
  function adjustDb(db, base) {
    var out = {};
    Object.keys(db || {}).forEach(function (st) {
      var b = (base && base[st] && base[st].wins) || {}, bucket = {};
      Object.keys(db[st] || {}).forEach(function (k) {
        var v = db[st][k]; if (!v || typeof v !== 'object' || v.mergedInto) return;
        var w = Math.max(0, Math.floor(Number(v.wins) || 0) - (Number(b[k]) || 0));
        if (w > 0) bucket[k] = { nickname: v.nickname, wins: w, sid: v.sid };
      });
      if (Object.keys(bucket).length) out[st] = bucket;
    });
    return out;
  }
  /* الفترة السابقة = لقطة الفترة التالية − لقطة الفترة السابقة (تُبنى من أسماء db الحالية) */
  function pastDb(db, baseNext, basePrev) {
    var fake = {};
    Object.keys(baseNext || {}).forEach(function (st) {
      var bucket = {}, w = (baseNext[st] && baseNext[st].wins) || {};
      Object.keys(w).forEach(function (k) { var cur = db && db[st] && db[st][k]; bucket[k] = { nickname: (cur && cur.nickname) || k, wins: w[k], sid: cur && cur.sid }; });
      fake[st] = bucket;
    });
    return adjustDb(fake, basePrev);
  }
  function gameDb(db, game) {
    var out = {};
    Object.keys(db || {}).forEach(function (st) {
      var bucket = {};
      Object.keys(db[st] || {}).forEach(function (k) { var v = db[st][k]; if (!v || v.mergedInto || !v.games) return; var w = Math.floor(Number(v.games[game]) || 0); if (w > 0) bucket[k] = { nickname: v.nickname, wins: w, sid: v.sid }; });
      if (Object.keys(bucket).length) out[st] = bucket;
    });
    return out;
  }
  function gamesIn(db) {
    var c = {};
    Object.keys(db || {}).forEach(function (st) { Object.keys(db[st] || {}).forEach(function (k) { var v = db[st][k]; if (!v || v.mergedInto || !v.games) return; Object.keys(v.games).forEach(function (g) { if (Number(v.games[g]) > 0) c[g] = (c[g] || 0) + 1; }); }); });
    return Object.keys(c).sort(function (a, b) { return c[b] - c[a] || a.localeCompare(b, 'ar'); });
  }

  /* ترتيب ثابت + رتب مشتركة للمتعادلين. hidden: مفاتيح يخفيها المالك (لا تُغيّر نقاطها). */
  function rank(entries, hidden) {
    var hid = {}; (hidden || []).forEach(function (h) { hid[normHandle(h)] = 1; });
    var arr = entries.filter(function (e) { return !hid[normHandle(e[0])]; }).slice().sort(function (a, b) {
      return (b[1].wins || 0) - (a[1].wins || 0) || String(a[1].nickname || '').localeCompare(String(b[1].nickname || ''), 'ar') || String(a[0]).localeCompare(String(b[0]));
    });
    var r = 0, prev = null;
    return arr.map(function (e, i) { if (prev === null || (e[1].wins || 0) !== prev) { r = i + 1; prev = e[1].wins || 0; } return [e[0], Object.assign({}, e[1], { rank: r })]; });
  }
  function normHandle(v) { return String(v || '').trim().replace(/^@/, '').replace(/^(tiktok|twitch|kick|youtube):/i, '').toLowerCase(); }
  var nrm = function (s) { return String(s || '').toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim(); };
  function search(ranked, q) { var n = nrm(q); if (!n) return ranked; return ranked.filter(function (e) { return nrm(e[1].nickname).indexOf(n) >= 0 || normHandle(e[0]).indexOf(n) >= 0; }); }
  function ownRank(ranked, handles) {
    var hs = {}; (handles || []).forEach(function (h) { var x = normHandle(h); if (x) hs[x] = 1; });
    for (var i = 0; i < ranked.length; i++) if (hs[normHandle(ranked[i][0])]) return { rank: ranked[i][1].rank, wins: ranked[i][1].wins, of: ranked.length, key: ranked[i][0] };
    return null;
  }
  /* نسبة الفوز: rows = [{key,wins,rounds}] من playerStats (تُعدّ من تفعيل العدّاد). حد أدنى للجولات. */
  function rateBoard(rows, minRounds) {
    return rows.filter(function (r) { return (Number(r.rounds) || 0) >= minRounds && (Number(r.rounds) || 0) > 0; }).map(function (r) { var rate = Math.min(1, (Number(r.wins) || 0) / r.rounds); return { key: r.key, wins: Number(r.wins) || 0, rounds: Number(r.rounds), rate: rate }; })
      .sort(function (a, b) { return b.rate - a.rate || b.wins - a.wins || String(a.key).localeCompare(String(b.key)); })
      .map(function (r, i, a) { var rk = i === 0 || r.rate !== a[i - 1].rate ? i + 1 : a[i - 1]._rk; r._rk = rk; r.rank = rk; return r; });
  }
  return { MAX_ENTRIES: MAX_ENTRIES, periodId: periodId, periodStartMs: periodStartMs, prevPeriodId: prevPeriodId, docId: docId, snapshotDocs: snapshotDocs, adjustDb: adjustDb, pastDb: pastDb, gameDb: gameDb, gamesIn: gamesIn, rank: rank, search: search, ownRank: ownRank, rateBoard: rateBoard, normHandle: normHandle, localParts: localParts };
});
