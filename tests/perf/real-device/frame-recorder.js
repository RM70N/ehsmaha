/*
 * مسجّل أداء للأجهزة الحقيقية — يُلصق في Console (أو يُحقن كـ bookmarklet) على الجهاز/المتصفح المراد قياسه.
 * لا يُضاف للموقع ولا يغيّر شيئاً فيه؛ يقرأ فقط (rAF + PerformanceObserver) ويطبع ملخصاً ويحمّل JSON خاماً.
 *   1) افتح الصفحة/اللعبة وجهّز السيناريو  2) الصق هذا الملف  3) نفّذ السيناريو أثناء التسجيل (افتراضي 60 ث)
 *   لتغيير المدة: window.__EHS_REC_SECONDS = 120 قبل اللصق.
 */
(function () {
  var SEC = window.__EHS_REC_SECONDS || 60, frames = [], longs = [], shifts = 0, lcp = 0, evs = [], t0 = performance.now(), last = t0, stop = false;
  var po = function (type, cb, extra) { try { var o = new PerformanceObserver(function (l) { l.getEntries().forEach(cb); }); o.observe(Object.assign({ type: type, buffered: true }, extra || {})); return o; } catch (e) { return null; } };
  po('longtask', function (e) { longs.push(Math.round(e.duration)); }); po('layout-shift', function (e) { if (!e.hadRecentInput) shifts += e.value; });
  po('largest-contentful-paint', function (e) { lcp = e.startTime; }); po('event', function (e) { if (e.interactionId) evs.push(e.duration); }, { durationThreshold: 16 });
  var mem0 = performance.memory ? performance.memory.usedJSHeapSize : null;
  (function loop(t) { frames.push(t - last); last = t; if (!stop && t - t0 < SEC * 1000) requestAnimationFrame(loop); else finish(); })(performance.now());
  function q(a, p) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? +a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(1) : null; }
  function finish() {
    frames.shift(); var avg = frames.reduce(function (a, b) { return a + b; }, 0) / (frames.length || 1);
    var r = { ua: navigator.userAgent, screen: screen.width + 'x' + screen.height + '@' + devicePixelRatio, cores: navigator.hardwareConcurrency, deviceMemoryGB: navigator.deviceMemory || null,
      seconds: SEC, frames: frames.length, avgFps: +(1000 / avg).toFixed(1), avgFrameMs: +avg.toFixed(1), p95Ms: q(frames, .95), p99Ms: q(frames, .99), maxMs: q(frames, 1),
      framesOver50ms: frames.filter(function (x) { return x > 50; }).length, framesOver100ms: frames.filter(function (x) { return x > 100; }).length,
      longTasks: longs.length, longTaskTotalMs: longs.reduce(function (a, b) { return a + b; }, 0), longTaskMaxMs: Math.max.apply(null, longs.concat([0])),
      lcpMs: Math.round(lcp), cls: +shifts.toFixed(3), inpApproxMs: evs.length ? Math.round(q(evs, .98)) : null,
      heapStartMB: mem0 && +(mem0 / 1048576).toFixed(1), heapEndMB: performance.memory && +(performance.memory.usedJSHeapSize / 1048576).toFixed(1), domNodes: document.getElementsByTagName('*').length };
    console.table(r); window.__EHS_REC_RESULT = r;
    try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 1)], { type: 'application/json' })); a.download = 'ehs-perf-' + Date.now() + '.json'; a.click(); } catch (e) {}
  }
  window.__EHS_REC_STOP = function () { stop = true; }; console.log('تسجيل الأداء بدأ لمدة ' + SEC + ' ثانية — نفّذ السيناريو الآن (للإيقاف المبكر: __EHS_REC_STOP())');
})();
