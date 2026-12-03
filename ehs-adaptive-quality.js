/* ehs-adaptive-quality.js — محرك الجودة التلقائي لألعاب احسمها ثلاثية الأبعاد.
 * لا واجهة له ولا إعداد يدوي. يراقب زمن الإطار الفعلي (رسم المتصفح الفعلي، وليس مواصفات الجهاز)
 * ويضبط «دقة التصيير الداخلية» فقط (Dynamic Resolution Scaling) بدون المساس بواجهة HTML أو منطق اللعبة.
 *
 * الاستخدام داخل اللعبة (سطران):
 *   EhsAdaptive.attach('اسم', function(){ ...أعد تطبيق حجم/دقة التصيير بنفس دالة resize الموجودة... });
 *   renderer.setPixelRatio( EhsAdaptive.pr(نسبة_اللعبة_المطلوبة) );
 * المستويات الداخلية (غير ظاهرة): 0 Performance · 1 Balanced · 2 Enhanced · 3 High Fidelity.
 * التشخيص (للتطوير فقط): ?perf=1 في الرابط أو localStorage.ehsPerfDebug='1' ← window.EhsAdaptive.stats().
 */
(function () {
  'use strict';
  if (window.EhsAdaptive) return;
  var CAP = [0.8, 1.0, 1.25, 1.5];                 // سقف نسبة البكسل الفعلية لكل مستوى
  var NAMES = ['Performance', 'Balanced', 'Enhanced', 'High Fidelity'];
  var FLOOR = 0.6;                                  // لا ننزل عنه (وضوح المجسمات الأساسية)
  var DROP_MS = 22;                                 // متوسط أبطأ من ~45fps
  var DROP_FAST_MS = 38;                            // ضغط شديد (<~26fps): قفز مستويين
  var DROP_WINDOW = 2800;                           // ثبات الضغط المطلوب قبل الخفض (2–4ث)
  var RISE_MS = 17.4;                               // لا نرفع إلا والأداء ≈ 60fps كاملة
  var RISE_WINDOW = 22000;                          // استقرار 15–30ث قبل الرفع
  var COOL_AFTER_DROP = 8000, COOL_AFTER_RISE = 25000;
  var WARMUP = 3000;                                // نتجاهل أول 3ث وما بعد كل تغيير/إخفاء/تحميل
  var MAX_GAP = 250;                                // فجوة أكبر = تحميل أصول/تبويب مخفي: لا تُحتسب

  var level = 1, ema = 16.7, sinceBad = 0, sinceGood = 0, lastChange = 0, ignoreUntil = 0;
  var listeners = [], attached = false, rafId = 0, last = 0, sampleCount = 0, names = {};
  var hist = new Float32Array(300), hi = 0, hn = 0, changes = 0;
  var debug = false;
  try { debug = /[?&]perf=1/.test(location.search) || localStorage.getItem('ehsPerfDebug') === '1'; } catch (e) {}

  function now() { return performance.now(); }
  function fire() { for (var i = 0; i < listeners.length; i++) { try { listeners[i](level); } catch (e) {} } }
  function setLevel(l, why) {
    l = Math.max(0, Math.min(3, l));
    if (l === level) return;
    level = l; lastChange = now(); ignoreUntil = lastChange + 1200; sinceBad = sinceGood = 0; changes++;
    if (debug) console.log('[EhsAdaptive] ' + NAMES[level] + ' (' + why + ') ema=' + ema.toFixed(1) + 'ms');
    fire();
  }
  function tick(t) {
    rafId = requestAnimationFrame(tick);
    if (!last) { last = t; return; }
    var dt = t - last; last = t;
    if (dt > MAX_GAP || document.hidden) { ignoreUntil = Math.max(ignoreUntil, now() + 800); return; }
    if (now() < ignoreUntil) return;
    sampleCount++;
    ema += (dt - ema) * 0.08;                       // متوسط أسّي (لا نتأثر بإطار شاذ واحد)
    hist[hi] = dt; hi = (hi + 1) % hist.length; if (hn < hist.length) hn++;
    var n = now();
    if (ema > DROP_MS) { sinceBad += dt; sinceGood = 0; } else if (ema < RISE_MS) { sinceGood += dt; sinceBad = 0; } else { sinceBad = Math.max(0, sinceBad - dt); sinceGood = 0; }
    if (sinceBad >= (ema > DROP_FAST_MS ? DROP_WINDOW * 0.55 : DROP_WINDOW) && n - lastChange > 1500 && level > 0) {
      setLevel(level - (ema > DROP_FAST_MS && level > 1 ? 2 : 1), 'خفض: ضغط مستمر');
    } else if (sinceGood >= RISE_WINDOW && n - lastChange > COOL_AFTER_RISE && level < 3) {
      setLevel(level + 1, 'رفع: استقرار');
    }
  }
  function onVis() { ignoreUntil = now() + 1500; last = 0; }

  window.EhsAdaptive = {
    /* تفعيل المراقبة (مرة واحدة لكل صفحة) وتسجيل دالة إعادة تطبيق الدقة */
    attach: function (name, applyFn) {
      names[name] = 1;
      if (typeof applyFn === 'function') listeners.push(applyFn);
      var remove = function () { var i = listeners.indexOf(applyFn); if (i >= 0) listeners.splice(i, 1); };
      if (attached) return remove; attached = true;
      lastChange = now(); ignoreUntil = lastChange + WARMUP;
      document.addEventListener('visibilitychange', onVis);
      window.addEventListener('resize', onVis);
      rafId = requestAnimationFrame(tick);
      return remove; /* استدعِها عند تفكيك المشهد لتجنب تراكم المستمعين */
    },
    /* نسبة البكسل الفعلية = الأدنى من (ما تطلبه اللعبة) و(سقف المستوى الحالي)، مع حدّ أدنى */
    pr: function (requested) {
      var r = +requested; if (!(r > 0)) r = window.devicePixelRatio || 1;
      return Math.max(FLOOR, Math.min(r, CAP[level]));
    },
    level: function () { return level; },
    levelName: function () { return NAMES[level]; },
    /* تدرّج مبسّط للألعاب التي لها مستويات داخلية جاهزة (low/medium/high) */
    tier: function () { return level <= 0 ? 'low' : (level === 1 ? 'medium' : 'high'); },
    stats: function () {
      var a = Array.prototype.slice.call(hist, 0, hn).sort(function (x, y) { return y - x; });
      var worst = a.slice(0, Math.max(1, Math.ceil(a.length * 0.01)));
      var avg = 0; for (var i = 0; i < a.length; i++) avg += a[i]; avg = a.length ? avg / a.length : 0;
      var low1 = worst.reduce(function (s, v) { return s + v; }, 0) / worst.length;
      return { level: NAMES[level], capPR: CAP[level], emaMs: +ema.toFixed(2), avgFps: avg ? +(1000 / avg).toFixed(1) : 0, low1Fps: low1 ? +(1000 / low1).toFixed(1) : 0, samples: sampleCount, changes: changes, games: Object.keys(names), rafActive: !!rafId };
    },
    /* للاختبار: فرض مستوى (لا يستخدمه الإنتاج) */
    _force: function (l) { setLevel(l, 'اختبار'); },
    _tune: function (o) { if (o.DROP_WINDOW) DROP_WINDOW = o.DROP_WINDOW; if (o.RISE_WINDOW) RISE_WINDOW = o.RISE_WINDOW; if (o.COOL_AFTER_RISE !== undefined) COOL_AFTER_RISE = o.COOL_AFTER_RISE; if (o.WARMUP !== undefined) ignoreUntil = now() + o.WARMUP; }
  };
})();
