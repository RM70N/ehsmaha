/* EHSMAHA Game Core — طبقة تشغيل مشتركة صغيرة (وحدات نقية قابلة للاختبار بـNode ومتصفح).
 *
 * لا تكرر ما هو موجود: الجلسات والراوندات وأحداث الاتصال والتجميع موجودة في ops/ops-core.js (EhsOps).
 * هذه الطبقة تضيف فقط ما كان ناقصاً بعد الفحص (reports/phase01/PHASE-01-INITIAL-AUDIT.md):
 *   1) ResultGuard  — تفرّد النتائج: منع احتساب نفس الفوز مرتين (مفتاح صريح resultId، أو نافذة قصيرة لنفس الاستدعاء حرفياً).
 *   2) Lifecycle    — آلة حالات لدورة حياة اللعبة تمنع الانتقالات غير الصحيحة (مثل تسجيل نتيجة بعد انتهاء الجولة).
 *   3) connState    — حالة اتصال موحّدة: connected | connecting | reconnecting | degraded | disconnected | offline.
 *   4) RefTimer     — مؤقت يعتمد وقتاً مرجعياً (لا يتأثر ببطء FPS) ويدعم الإيقاف المؤقت والتسلسل/الاستعادة.
 *   5) Snapshots    — لقطات حالة الجولة للاستعادة: مُنظَّفة من الأسرار، بإصدار وصلاحية زمنية، قابلة للتعطيل.
 * لا يغيّر سياسة النقاط ولا قوانين أي لعبة. التعطيل الكامل: localStorage['ehs_core_off']='1'. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EhsGameCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- 1) تفرّد النتائج ---------- */
  function createResultGuard(opt) {
    opt = opt || {};
    var windowMs = opt.windowMs == null ? 400 : opt.windowMs, max = opt.max || 4000, now = opt.now || Date.now;
    var ids = new Map(), recent = new Map(), blocked = 0;
    function trim(m) { while (m.size > max) m.delete(m.keys().next().value); }
    return {
      /* يعيد {dup, why}. id صريح (resultId) يُحجب مدى الجلسة؛ وإلا يُحجب نفس المفتاح الحرفي خلال windowMs فقط. */
      check: function (key, id) {
        var t = now();
        if (id != null && id !== '') {
          id = String(id); if (ids.has(id)) { blocked++; return { dup: true, why: 'resultId' }; }
          ids.set(id, t); trim(ids); return { dup: false };
        }
        if (windowMs > 0) {
          var last = recent.get(key);
          if (last != null && t - last < windowMs) { blocked++; recent.set(key, t); return { dup: true, why: 'window' }; }
          recent.set(key, t); trim(recent);
        }
        return { dup: false };
      },
      blocked: function () { return blocked; },
      reset: function () { ids.clear(); recent.clear(); blocked = 0; }
    };
  }

  /* ---------- 2) دورة حياة اللعبة ---------- */
  var STATES = ['init', 'setup', 'lobby', 'starting', 'running', 'paused', 'round_ending', 'finished', 'disposed'];
  var NEXT = {
    init: ['setup', 'lobby', 'disposed'],
    setup: ['lobby', 'starting', 'running', 'disposed'],
    lobby: ['setup', 'starting', 'running', 'disposed'],
    starting: ['running', 'lobby', 'setup', 'disposed'],
    running: ['paused', 'round_ending', 'finished', 'lobby', 'setup', 'disposed'],
    paused: ['running', 'round_ending', 'finished', 'lobby', 'setup', 'disposed'],
    round_ending: ['running', 'finished', 'lobby', 'setup', 'disposed'],
    finished: ['lobby', 'setup', 'starting', 'running', 'disposed'],
    disposed: []
  };
  function createLifecycle(onChange, initial) {
    var cur = initial || 'init', rejected = 0, hist = [];
    return {
      state: function () { return cur; },
      can: function (next) { return NEXT[cur] ? NEXT[cur].indexOf(next) >= 0 : false; },
      go: function (next) {
        if (next === cur) return true;
        if (STATES.indexOf(next) < 0 || !this.can(next)) { rejected++; return false; }
        var prev = cur; cur = next; hist.push([prev, next]); if (hist.length > 50) hist.shift();
        if (onChange) { try { onChange(next, prev); } catch (e) {} }
        return true;
      },
      /* النتيجة تُقبل فقط أثناء الجولة أو لحظة إنهائها */
      canRecordResult: function () { return cur === 'running' || cur === 'round_ending'; },
      rejected: function () { return rejected; },
      history: function () { return hist.slice(); }
    };
  }

  /* ---------- 3) حالة الاتصال الموحّدة ---------- */
  var CONN = ['connected', 'connecting', 'reconnecting', 'degraded', 'disconnected', 'offline'];
  /* in: { state: 'connected'|'connecting'|'reconnecting'|'failed'|'disconnected'|'not_live'|..., lastEventAt, now, staleMs, online, hasBroadcast } */
  function connState(i) {
    i = i || {}; var now = i.now == null ? Date.now() : i.now, stale = i.staleMs || 90000, s = String(i.state || '');
    if (i.online === false) return 'offline';
    if (s === 'connecting') return 'connecting';
    if (s === 'reconnecting') return 'reconnecting';
    if (s === 'connected' || s === 'live' || s === 'open') {
      if (i.lastEventAt != null && now - i.lastEventAt > stale && i.expectEvents) return 'degraded';
      return 'connected';
    }
    if (i.hasBroadcast === false || s === 'not_live') return 'offline';
    return 'disconnected';
  }

  /* ---------- 4) مؤقت بوقت مرجعي ---------- */
  function createTimer(o) {
    o = o || {}; var clock = o.now || Date.now, dur = +o.durationMs || 0, startedAt = null, acc = 0, paused = false, pausedAt = 0;
    return {
      start: function () { startedAt = clock(); acc = 0; paused = false; return this; },
      pause: function () { if (startedAt != null && !paused) { paused = true; pausedAt = clock(); } return this; },
      resume: function () { if (paused) { acc += clock() - pausedAt; paused = false; } return this; },
      elapsed: function () { if (startedAt == null) return 0; var end = paused ? pausedAt : clock(); return Math.max(0, end - startedAt - acc); },
      remaining: function () { return Math.max(0, dur - this.elapsed()); },
      done: function () { return startedAt != null && this.remaining() <= 0; },
      serialize: function () { return { dur: dur, elapsed: this.elapsed(), paused: paused || startedAt == null }; },
      restore: function (s, resume) { dur = +s.dur || dur; startedAt = clock() - (+s.elapsed || 0); acc = 0; paused = !resume; pausedAt = clock(); return this; }
    };
  }

  /* ---------- 5) لقطات الاستعادة ---------- */
  var SECRET_KEY = /pass(word)?|token|secret|api[-_]?key|auth|cookie|e-?mail|answer|solution|hidden|phone/i;
  function sanitize(v, depth) {
    depth = depth || 0; if (depth > 8) return null;
    if (Array.isArray(v)) return v.slice(0, 500).map(function (x) { return sanitize(x, depth + 1); });
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (k) { if (!SECRET_KEY.test(k)) o[k] = sanitize(v[k], depth + 1); }); return o; }
    if (typeof v === 'function' || typeof v === 'undefined') return null;
    if (typeof v === 'string') return v.slice(0, 400);
    return v;
  }
  var SNAP_VERSION = 1;
  function createSnapshots(storage, opt) {
    opt = opt || {}; var prefix = opt.prefix || 'ehsSnap:', maxAge = opt.maxAgeMs || 30 * 60 * 1000, now = opt.now || Date.now;
    function off() { try { return typeof localStorage !== 'undefined' && localStorage.getItem('ehs_core_off') === '1'; } catch (e) { return false; } }
    return {
      save: function (key, state, meta) {
        if (off() || !storage) return false;
        try { storage.setItem(prefix + key, JSON.stringify({ v: SNAP_VERSION, at: now(), meta: sanitize(meta || {}), state: sanitize(state) })); return true; } catch (e) { return false; }
      },
      load: function (key) {
        if (off() || !storage) return null;
        try { var s = JSON.parse(storage.getItem(prefix + key) || 'null'); if (!s || s.v !== SNAP_VERSION || !s.state) return null; if (now() - s.at > maxAge) { storage.removeItem(prefix + key); return null; } return s; } catch (e) { return null; }
      },
      clear: function (key) { try { storage && storage.removeItem(prefix + key); } catch (e) {} }
    };
  }

  return { STATES: STATES, CONN: CONN, createResultGuard: createResultGuard, createLifecycle: createLifecycle, connState: connState, createTimer: createTimer, createSnapshots: createSnapshots, sanitize: sanitize, SNAP_VERSION: SNAP_VERSION };
});
