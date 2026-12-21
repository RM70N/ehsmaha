/*
 * مركز إحصائيات الستريمر — منطق التجميع (نقي، بلا DOM ولا شبكة؛ يعمل في المتصفح وNode للاختبار).
 * المصدر: جلسات الستريمر نفسه في RTDB (opsSessions/{sid} + rounds + conn) التي تكتبها طبقة العمليات EhsOps.
 * لا نخترع رقماً: ما لا تدعمه البيانات يرجع null ويظهر في الواجهة «غير متاح». المشاركون = المشاركون الظاهرون في اللعبة، لا مشاهدو البث.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.EhsInsightsCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DAY = 86400000, RIYADH = 3 * 3600000, RETENTION_DAYS = 90, LIVE_STALE_MS = 3 * 60000, MAX_ROUND_MS = 6 * 3600000;
  var num = function (v) { return typeof v === 'number' && isFinite(v) ? v : null; };
  var arr = function (o) { return !o ? [] : Array.isArray(o) ? o.filter(Boolean) : Object.keys(o).map(function (k) { return o[k]; }).filter(Boolean); };
  function riyadhDay(ms) { return Math.floor((ms + RIYADH) / DAY); }
  function dayStr(d) { return new Date(d * DAY).toISOString().slice(0, 10); }
  function dayStartMs(d) { return d * DAY - RIYADH; }

  /* جلسة خام ← جلسة منظّمة */
  function normalize(sid, s, now) {
    now = now || Date.now();
    var start = num(s.start), last = num(s.last), ended = num(s.ended);
    var state = s.state === 'ended' ? 'ended' : s.state === 'lost' ? 'lost' : (s.state === 'live' && last && now - last <= LIVE_STALE_MS ? 'live' : 'lost');
    var end = ended || (state === 'live' ? null : last) || null;
    var rounds = arr(s.rounds).map(function (r) {
      var rs = num(r.start), re = num(r.end), ms = rs && re && re >= rs && re - rs <= MAX_ROUND_MS ? re - rs : null;
      return { game: String(r.game || ''), name: String(r.name || r.game || ''), start: rs, end: re, ms: ms, state: r.state === 'complete' ? 'complete' : r.state === 'running' ? 'running' : 'stopped', parts: num(r.parts) };
    });
    var conn = arr(s.conn).map(function (c) { return { t: num(c.t), platform: String(c.platform || ''), from: String(c.from || ''), to: String(c.to || '') }; });
    var drops = 0, attempts = 0, ok = 0;
    conn.forEach(function (c) {
      if (c.to === 'connecting' || c.to === 'reconnecting') attempts++;
      if (c.to === 'connected') ok++;
      if (c.from === 'connected' && c.to !== 'connected') drops++;
    });
    return { sid: sid, start: start, end: end, state: state, streamer: String(s.streamer || ''), platform: String(s.platform || s.plat || ''), dev: String(s.dev || ''),
      peak: num(s.peak), avgP: num(s.avgP) && s.avgP > 0 ? s.avgP : null, rounds: rounds, nRounds: rounds.length, nDone: rounds.filter(function (r) { return r.state === 'complete'; }).length,
      conn: { attempts: attempts, ok: ok, drops: drops }, durMs: start && end && end >= start ? end - start : null };
  }
  function normalizeAll(map, now) {
    var minStart = (now || Date.now()) - RETENTION_DAYS * DAY;
    return Object.keys(map || {}).map(function (k) { return normalize(k, map[k] || {}, now); })
      .filter(function (s) { return s.start && s.start >= minStart; }).sort(function (a, b) { return b.start - a.start; });
  }

  /* نطاق زمني: kind = current | last | today | 7d | 30d | custom */
  function select(list, kind, now, custom) {
    now = now || Date.now();
    var today = riyadhDay(now);
    if (kind === 'current') return list.filter(function (s) { return s.state === 'live'; }).slice(0, 1);
    if (kind === 'last') return list.slice(0, 1);
    var from, to = now;
    if (kind === 'today') from = dayStartMs(today);
    else if (kind === '7d') from = dayStartMs(today - 6);
    else if (kind === '30d') from = dayStartMs(today - 29);
    else if (kind === 'custom' && custom && custom.from) { var dIdx = function (str) { return Math.floor(Date.parse(str + 'T00:00:00Z') / DAY); }; from = dayStartMs(dIdx(custom.from)); to = custom.to ? dayStartMs(dIdx(custom.to)) + DAY - 1 : now; }
    else return list;
    return list.filter(function (s) { return s.start >= from && s.start <= to; });
  }

  function aggregate(sel) {
    var out = { sessions: sel.length, completed: 0, lost: 0, live: 0, rounds: 0, roundsDone: 0, avgRoundMs: null, roundMsN: 0,
      peak: null, avgParts: null, partsCover: 0, conn: { attempts: 0, ok: 0, drops: 0, successRate: null }, perDay: [], games: [] };
    var rms = 0, ps = 0, days = {}, games = {};
    sel.forEach(function (s) {
      if (s.state === 'ended') out.completed++; else if (s.state === 'lost') out.lost++; else out.live++;
      out.rounds += s.nRounds; out.roundsDone += s.nDone;
      if (s.peak != null && (out.peak == null || s.peak > out.peak)) out.peak = s.peak;
      if (s.avgP != null) { ps += s.avgP; out.partsCover++; }
      out.conn.attempts += s.conn.attempts; out.conn.ok += s.conn.ok; out.conn.drops += s.conn.drops;
      var d = dayStr(riyadhDay(s.start)); var dd = days[d] || (days[d] = { day: d, sessions: 0, rounds: 0, peak: 0 });
      dd.sessions++; dd.rounds += s.nRounds; if (s.peak > dd.peak) dd.peak = s.peak;
      s.rounds.forEach(function (r) {
        if (r.ms != null && r.state === 'complete') { rms += r.ms; out.roundMsN++; }
        var g = games[r.game] || (games[r.game] = { tag: r.game, name: r.name || r.game, rounds: 0, done: 0, partsSum: 0, partsN: 0 });
        g.rounds++; if (r.state === 'complete') g.done++; if (r.parts != null) { g.partsSum += r.parts; g.partsN++; } if (r.name && !g.name) g.name = r.name;
      });
    });
    if (out.roundMsN) out.avgRoundMs = Math.round(rms / out.roundMsN);
    if (out.partsCover) out.avgParts = Math.round(ps / out.partsCover * 10) / 10;
    if (out.conn.attempts) out.conn.successRate = Math.min(1, out.conn.ok / out.conn.attempts);
    out.perDay = Object.keys(days).sort().map(function (k) { return days[k]; });
    out.games = Object.keys(games).map(function (k) { var g = games[k]; return { tag: g.tag, name: g.name, rounds: g.rounds, done: g.done, completion: g.rounds ? g.done / g.rounds : null, avgParts: g.partsN ? Math.round(g.partsSum / g.partsN * 10) / 10 : null, partsN: g.partsN }; })
      .sort(function (a, b) { return b.rounds - a.rounds; });
    return out;
  }

  /* CSV: BOM لـExcel، وتحييد خلايا قد تُفسَّر صيغاً (= + - @) */
  function csvCell(v) {
    var s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCsv(rows) { return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n'; }
  var STATE_AR = { ended: 'منتهية', lost: 'انقطعت', live: 'جارية' };
  function iso(ms) { return ms ? new Date(ms + RIYADH).toISOString().replace('T', ' ').slice(0, 16) : ''; }
  var mins = function (ms) { return ms == null ? '' : Math.round(ms / 600) / 100; };
  function sessionsCsv(sel) {
    return toCsv([['بداية الجلسة (توقيت السعودية)', 'نهاية الجلسة', 'المدة بالدقائق', 'الحالة', 'المنصة', 'الجولات', 'الجولات المكتملة', 'ذروة المشاركين', 'متوسط المشاركين', 'مرات انقطاع الاتصال']]
      .concat(sel.map(function (s) { return [iso(s.start), iso(s.end), mins(s.durMs), STATE_AR[s.state], s.platform, s.nRounds, s.nDone, s.peak == null ? '' : s.peak, s.avgP == null ? '' : s.avgP, s.conn.drops]; })));
  }
  function roundsCsv(s) {
    return toCsv([['اللعبة', 'بداية الجولة', 'المدة بالدقائق', 'الحالة', 'المشاركون (ذروة الجولة)']]
      .concat(s.rounds.map(function (r) { return [r.name, iso(r.start), mins(r.ms), r.state === 'complete' ? 'مكتملة' : r.state === 'running' ? 'جارية' : 'متوقفة', r.parts == null ? '' : r.parts]; })));
  }
  return { RETENTION_DAYS: RETENTION_DAYS, normalize: normalize, normalizeAll: normalizeAll, select: select, aggregate: aggregate, sessionsCsv: sessionsCsv, roundsCsv: roundsCsv, toCsv: toCsv, csvCell: csvCell, riyadhDay: riyadhDay, dayStr: dayStr, iso: iso };
});
