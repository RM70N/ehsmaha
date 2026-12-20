/* EHSMAHA Error & Health Monitoring — التقاط أخطاء الواجهة وتجميعها بأمان.
 *
 * يعتمد على ما هو موجود: مخزن RTDB الخاص بـEhsOps (ops/ops-core.js) والمسار fsMirror/clientErrorLog/$id
 * المعرَّف أصلاً بقواعد database.rules.json (كتابة للمسجَّل، قراءة للمالك فقط) — بلا أي تعديل على القواعد.
 *
 * ما يلتقطه: أخطاء JS غير المعالجة، Promise rejections، فشل تحميل الأصول المهمة (سكربت/ستايل/صور /assets)،
 * وتقارير صريحة (EhsHealth.report). لا يسجّل تعليقات المستخدمين ولا محتوى الشات.
 * الحماية: إزالة الروابط/الإيميلات/الرموز/الأرقام الطويلة، تجميع بصمة مكررة (عدّاد لا سجلات)، حد معدل، حد أقصى لعدد البصمات.
 * الاحتفاظ: 14 يوماً (ينظّفه المالك من غرفة العمليات: EhsHealth.purgeOld). التعطيل: localStorage['ehs_ops_off']='1' أو ['ehs_core_off']='1'. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.EhsHealth = factory(root);
})(typeof self !== 'undefined' ? self : this, function (win) {
  'use strict';
  var LEVELS = ['INFO', 'WARNING', 'ERROR', 'CRITICAL', 'SECURITY'];
  var RETENTION_DAYS = 14, FLUSH_MS = 30000, MAX_FPS = 25, MAX_QUEUE = 40, MIN_GAP_MS = 60000, MAX_WRITES_PER_MIN = 10;
  var PATH = 'fsMirror/clientErrorLog/';

  /* ---------- تنظيف البيانات الحساسة (دالة نقية) ---------- */
  function scrub(s, max) {
    s = String(s == null ? '' : s);
    s = s.replace(/https?:\/\/[^\s)'"<>]+/gi, function (u) { try { var x = new URL(u); return x.origin + x.pathname.replace(/[0-9a-f]{16,}/gi, ':id'); } catch (e) { return '[url]'; } })
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]')
      .replace(/\b(Bearer|Token|Basic)\s+[A-Za-z0-9._~+\/=-]{8,}/gi, '$1 [redacted]')
      .replace(/\b(api[-_]?key|token|secret|password|pass|auth|sig|signature)\s*[=:]\s*[^\s&,;'")]+/gi, '$1=[redacted]')
      .replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[id]')
      .replace(/\b\d{9,}\b/g, '[num]');
    return s.slice(0, max || 200);
  }
  function stackTop(stack) {
    if (!stack) return '';
    return String(stack).split('\n').slice(0, 4).map(function (l) { return scrub(l.trim(), 140); }).join(' | ').slice(0, 480);
  }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function dayKey(t) { var d = new Date(t || Date.now()); return d.getUTCFullYear() + ('0' + (d.getUTCMonth() + 1)).slice(-2) + ('0' + d.getUTCDate()).slice(-2); }
  function fingerprint(type, msg, stack) { return hash(type + '|' + scrub(msg, 120) + '|' + stackTop(stack).split(' | ')[1] ); }

  /* ---------- المُجمِّع (منطق نقي قابل للاختبار) ---------- */
  function createCollector(opt) {
    opt = opt || {}; var now = opt.now || Date.now, fps = {}, nFps = 0, queue = [], writes = [], dropped = 0;
    return {
      add: function (rec) {
        var fp = fingerprint(rec.type, rec.msg, rec.stack), e = fps[fp];
        if (!e) {
          if (nFps >= (opt.maxFps || MAX_FPS)) { dropped++; return null; }
          e = fps[fp] = { fp: fp, level: rec.level, type: rec.type, msg: scrub(rec.msg, 200), stack: stackTop(rec.stack), n: 0, sent: 0, lastSent: 0, first: now(), page: rec.page || '', game: rec.game || '', conn: rec.conn || '', dev: rec.dev || '', ver: rec.ver || '' }; nFps++;
        }
        e.n++; e.last = now(); if (LEVELS.indexOf(rec.level) > LEVELS.indexOf(e.level)) e.level = rec.level;
        return e;
      },
      /* ما يجب كتابته الآن: بصمات تغيّر عدّادها ومرّ عليها الحد الأدنى، ضمن حد الكتابات بالدقيقة */
      due: function () {
        var t = now(), out = []; writes = writes.filter(function (w) { return t - w < 60000; });
        Object.keys(fps).forEach(function (k) {
          var e = fps[k]; if (e.n === e.sent) return; if (e.sent > 0 && t - e.lastSent < (opt.minGap == null ? MIN_GAP_MS : opt.minGap)) return;
          if (writes.length + out.length >= (opt.maxWrites || MAX_WRITES_PER_MIN)) return; out.push(e);
        });
        return out;
      },
      mark: function (e) { e.lastSent = now(); writes.push(e.lastSent); var d = e.n - e.sent; e.sent = e.n; return d; },
      stats: function () { return { fingerprints: nFps, dropped: dropped, pending: Object.keys(fps).filter(function (k) { return fps[k].n !== fps[k].sent; }).length }; },
      _fps: fps
    };
  }

  var api = { LEVELS: LEVELS, RETENTION_DAYS: RETENTION_DAYS, PATH: PATH, scrub: scrub, stackTop: stackTop, fingerprint: fingerprint, createCollector: createCollector, dayKey: dayKey };
  if (!win || !win.document) return api;

  /* ---------- الربط بالمتصفح ---------- */
  var off = false; try { off = win.localStorage.getItem('ehs_ops_off') === '1' || win.localStorage.getItem('ehs_core_off') === '1'; } catch (e) {}
  if (off || /[?&]opslab=1/.test(win.location.search)) { api.disabled = true; return api; }
  var col = createCollector(), timer = null;
  function store() { try { return win.EhsOps && win.EhsOps.store && win.EhsOps.store(); } catch (e) { return null; } }
  function uid() { try { if (win.EhsOps && win.EhsOps._uidOverride) return win.EhsOps._uidOverride; var f = win.__fb; var u = f && f.auth && f.auth.currentUser; return u ? u.uid : null; } catch (e) { return null; } }
  function ctx() {
    var page = ''; try { var a = win.document.querySelector('.page.active'); page = a ? a.id : ''; } catch (e) {}
    var conn = ''; try { conn = typeof win.homeConnOverall === 'function' ? String(win.homeConnOverall()) : ''; } catch (e) {}
    var ver = ''; try { var s = win.document.querySelector('script[src*="/assets/chunks/s-"]'); ver = s ? s.getAttribute('src').replace(/.*\/s-([0-9a-f]+)\.js.*/, '$1') : ''; } catch (e) {}
    var dev = ''; try { dev = win.EhsOps && win.EhsOps.deviceKind ? win.EhsOps.deviceKind() : ''; } catch (e) {}
    return { page: win.location.pathname.slice(0, 60) + (page ? '#' + page : ''), game: page.replace(/^pg-/, '').slice(0, 40), conn: conn, ver: ver, dev: dev };
  }
  function report(level, type, msg, stack) {
    try {
      if (LEVELS.indexOf(level) < 0) level = 'ERROR'; if (queue_len() > MAX_QUEUE) return;
      var c = ctx(); col.add({ level: level, type: type, msg: msg, stack: stack, page: c.page, game: c.game, conn: c.conn, dev: c.dev, ver: c.ver });
      schedule();
    } catch (e) {}
  }
  function queue_len() { return col.stats().pending; }
  function schedule() { if (!timer) timer = setTimeout(function () { timer = null; flush(); }, 4000); }
  function flush() {
    var st = store(), u = uid(); if (!st || !u) { if (col.stats().pending) { timer = setTimeout(function () { timer = null; flush(); }, FLUSH_MS); } return; }
    col.due().forEach(function (e) {
      var d = col.mark(e), key = dayKey() + '_' + e.fp;
      try {
        st.txn(PATH + key, function (c) { c = c || { n: 0 }; c.n = (c.n || 0) + d; c.level = e.level; c.type = e.type; c.msg = e.msg; c.stack = e.stack; c.page = e.page; c.game = e.game; c.conn = e.conn; c.dev = e.dev; c.ver = e.ver; c.first = c.first || e.first; c.last = e.last; c.day = dayKey(); return c; });
      } catch (err) {}
    });
    if (col.stats().pending) schedule();
  }
  api.report = report; api.flush = flush; api.stats = function () { return col.stats(); };
  api.info = function (t, m) { report('INFO', t, m); }; api.warn = function (t, m) { report('WARNING', t, m); };
  api.error = function (t, m, s) { report('ERROR', t, m, s); }; api.critical = function (t, m, s) { report('CRITICAL', t, m, s); }; api.security = function (t, m) { report('SECURITY', t, m); };
  api._collector = col;
  /* تنظيف السجلات الأقدم من مدة الاحتفاظ — يستدعيه المالك من غرفة العمليات */
  api.purgeOld = function (days) {
    var st = store(); if (!st) return Promise.resolve(0); var cutoff = dayKey(Date.now() - (days || RETENTION_DAYS) * 86400000);
    return Promise.resolve(st.get(PATH.replace(/\/$/, ''))).then(function (all) {
      var n = 0; Object.keys(all || {}).forEach(function (k) { if (/^\d{8}_/.test(k) && k.slice(0, 8) < cutoff) { n++; try { st.set(PATH + k, null); } catch (e) {} } }); return n;
    }).catch(function () { return 0; });
  };

  win.addEventListener('error', function (ev) {
    try {
      var t = ev && ev.target;
      if (t && t !== win && t.tagName) {   // فشل تحميل أصل
        var u = t.src || t.href || ''; if (!/\/assets\/|\.js(\?|$)|\.css(\?|$)/.test(u) || /gstatic|googleapis|googletagmanager|tiktokcdn|avatar|proxy/i.test(u)) return;
        report('WARNING', 'resource_failed', t.tagName.toLowerCase() + ' ' + u); return;
      }
      if (/ResizeObserver loop|Script error\.?$/i.test(ev.message || '')) return;
      report('ERROR', 'js_error', (ev.message || 'error') + (ev.filename ? ' @' + ev.filename + ':' + ev.lineno : ''), ev.error && ev.error.stack);
    } catch (e) {}
  }, true);
  win.addEventListener('unhandledrejection', function (ev) {
    try {
      var r = ev && ev.reason, code = r && (r.code || ''), msg = r && (r.message || String(r)) || 'rejection';
      if (/permission-denied|PERMISSION_DENIED/.test(code + ' ' + msg)) { report('SECURITY', 'permission_denied', msg); return; }
      if (/AbortError|Failed to fetch|NetworkError|Load failed/i.test(msg)) { report('WARNING', 'network', msg); return; }
      report('ERROR', 'promise_rejection', msg, r && r.stack);
    } catch (e) {}
  });
  win.addEventListener('pagehide', function () { try { flush(); } catch (e) {} });
  win.addEventListener('fb-ready', function () { setTimeout(flush, 3000); });
  return api;
});
