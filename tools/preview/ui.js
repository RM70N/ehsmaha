/* لوحة نسخة المعاينة: محاكاة مشاركين + تسجيل أداء بضغطة واحدة. لا تدخل الموقع الأساسي. */
(function () {
  'use strict';
  if (window.top !== window || window.__ehsPreviewUi) return;
  window.__ehsPreviewUi = true;
  var P = window.__ehsPreview, rec = null;

  var css = '#pvw-btn{position:fixed;z-index:2147483000;left:8px;bottom:8px;border:0;border-radius:999px;padding:10px 14px;background:#f59e0b;color:#1a1200;font:700 13px sans-serif;box-shadow:0 4px 14px #0008;cursor:pointer}' +
    '#pvw{position:fixed;z-index:2147483000;left:8px;bottom:58px;width:min(330px,calc(100vw - 16px));max-height:70vh;overflow:auto;background:#140d26;color:#ede9ff;border:2px solid #f59e0b;border-radius:14px;padding:12px;font:13px/1.6 sans-serif;direction:rtl;text-align:right}' +
    '#pvw[hidden]{display:none}#pvw b{color:#fbbf24}#pvw input{width:100%;box-sizing:border-box;margin:4px 0;padding:8px;border-radius:8px;border:1px solid #5b4a8a;background:#0b0518;color:#fff;font:14px sans-serif}' +
    '#pvw button{margin:4px 0 4px 4px;padding:9px 11px;border-radius:9px;border:0;background:#7c3aed;color:#fff;font:700 12.5px sans-serif;cursor:pointer}#pvw button.alt{background:#2a1b4d}#pvw textarea{width:100%;box-sizing:border-box;height:120px;background:#0b0518;color:#c4b0ff;border-radius:8px;font:11px monospace;direction:ltr}#pvw hr{border:0;border-top:1px solid #3b2870}';
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstChild; }

  function boot() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var btn = el('<button id="pvw-btn" type="button">🧪 معاينة</button>');
    var box = el('<div id="pvw" hidden><div><b>نسخة معاينة تجريبية — ' + (P.variant === 'before' ? 'قبل التحسين (الحالية)' : 'بعد التحسين') + '</b><br>بيانات محاكاة فقط: لا بث ولا حسابات ولا نقاط حقيقية.</div><hr>' +
      '<div>1) افتح لعبة واربط البث بأي اسم.<br>2) اكتب كلمة الانضمام واضغط:</div><input id="pvw-kw" value="ادخل" aria-label="الكلمة">' +
      '<button data-j="10">انضمام 10</button><button data-j="50">انضمام 50</button><button data-j="200">انضمام 200</button><button data-j="1000" class="alt">1000</button>' +
      '<br><button data-chat="100" class="alt">100 رسالة شات</button><button data-chat="400" class="alt">400 رسالة</button><div id="pvw-info"></div><hr>' +
      '<div><b>تسجيل الأداء</b>: اضغط «ابدأ»، استخدم الموقع طبيعياً، ثم «أوقف» وأرسل النتيجة.</div>' +
      '<button id="pvw-rec">⏺ ابدأ التسجيل</button><button id="pvw-copy" class="alt" hidden>📋 انسخ النتيجة</button><button id="pvw-share" class="alt" hidden>📤 شارك الملف</button><textarea id="pvw-out" hidden readonly></textarea></div>');
    document.body.appendChild(box); document.body.appendChild(btn);
    btn.onclick = function () { box.hidden = !box.hidden; };
    var info = box.querySelector('#pvw-info');
    box.addEventListener('click', function (e) {
      var j = e.target.getAttribute && e.target.getAttribute('data-j'), c = e.target.getAttribute && e.target.getAttribute('data-chat');
      if (!j && !c) return;
      var n = P.burst(+(j || c), j ? box.querySelector('#pvw-kw').value : 'تعليق تجريبي', j ? Math.max(1500, +j * 12) : +c * 25, !!c);
      info.textContent = n ? 'أُرسلت ' + (j || c) + (j ? ' محاولة انضمام' : ' رسالة') : '⚠️ لا يوجد بث مربوط بعد — اربط البث من الصفحة الرئيسية أولاً';
    });
    var recBtn = box.querySelector('#pvw-rec'), copy = box.querySelector('#pvw-copy'), share = box.querySelector('#pvw-share'), out = box.querySelector('#pvw-out');
    recBtn.onclick = function () {
      if (!rec) { rec = start(); recBtn.textContent = '⏹ أوقف التسجيل'; btn.textContent = '⏺ يسجّل…'; out.hidden = copy.hidden = share.hidden = true; box.hidden = true; return; }
      var r = rec.stop(); rec = null; recBtn.textContent = '⏺ ابدأ التسجيل'; btn.textContent = '🧪 معاينة';
      out.value = JSON.stringify(r); out.hidden = copy.hidden = false; share.hidden = !(navigator.share);
    };
    copy.onclick = function () { out.select(); (navigator.clipboard ? navigator.clipboard.writeText(out.value) : Promise.reject()).catch(function () { document.execCommand('copy'); }); copy.textContent = '✅ نُسخ — الصقه في المحادثة'; };
    share.onclick = function () {
      var f; try { f = new File([out.value], 'ehs-perf-' + P.variant + '-' + Date.now() + '.json', { type: 'application/json' }); } catch (e) {}
      navigator.share(f && navigator.canShare && navigator.canShare({ files: [f] }) ? { files: [f] } : { text: out.value }).catch(function () {});
    };
  }

  function start() {
    var t0 = performance.now(), last = t0, frames = [], longs = [], cls = 0, lcp = 0, evs = [], on = true, pages = [], obs = [];
    function po(type, cb, extra) { try { var o = new PerformanceObserver(function (l) { l.getEntries().forEach(cb); }); var cfg = { type: type, buffered: true }; for (var k in extra) cfg[k] = extra[k]; o.observe(cfg); obs.push(o); } catch (e) {} }
    po('longtask', function (e) { if (e.startTime >= t0) longs.push(Math.round(e.duration)); });
    po('layout-shift', function (e) { if (!e.hadRecentInput) cls += e.value; });
    po('largest-contentful-paint', function (e) { lcp = e.startTime; });
    po('event', function (e) { if (e.interactionId && e.startTime >= t0) evs.push(e.duration); }, { durationThreshold: 16 });
    var mem0 = performance.memory ? performance.memory.usedJSHeapSize : null;
    function page() { var p = document.querySelector('.page.active'); return p ? p.id : ''; }
    requestAnimationFrame(function loop(t) {
      if (!on) return; var d = t - last; last = t;
      if (!document.hidden && d < 30000) { frames.push(d); var p = page(); var cur = pages[pages.length - 1]; if (!cur || cur.id !== p) pages.push(cur = { id: p, frames: 0, ms: 0, max: 0, over50: 0 }); cur.frames++; cur.ms += d; if (d > cur.max) cur.max = d; if (d > 50) cur.over50++; }
      requestAnimationFrame(loop);
    });
    function q(a, p) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? +a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(1) : null; }
    return { stop: function () {
      on = false; obs.forEach(function (o) { try { o.disconnect(); } catch (e) {} });
      var sum = frames.reduce(function (a, b) { return a + b; }, 0);
      return { v: P.variant, at: new Date().toISOString(), ua: navigator.userAgent, screen: screen.width + 'x' + screen.height + '@' + devicePixelRatio, cores: navigator.hardwareConcurrency || null, mem: navigator.deviceMemory || null,
        seconds: +((performance.now() - t0) / 1000).toFixed(1), frames: frames.length, avgFps: sum ? +(1000 * frames.length / sum).toFixed(1) : null, p50: q(frames, 0.5), p95: q(frames, 0.95), p99: q(frames, 0.99), max: q(frames, 1),
        over50: frames.filter(function (x) { return x > 50; }).length, over100: frames.filter(function (x) { return x > 100; }).length,
        longTasks: longs.length, longMs: longs.reduce(function (a, b) { return a + b; }, 0), longMax: longs.length ? Math.max.apply(null, longs) : 0,
        lcp: Math.round(lcp), cls: +cls.toFixed(3), inp: evs.length ? Math.round(q(evs, 0.98)) : null,
        heapMB: performance.memory ? [mem0 && +(mem0 / 1048576).toFixed(1), +(performance.memory.usedJSHeapSize / 1048576).toFixed(1)] : null, nodes: document.getElementsByTagName('*').length,
        pages: pages.filter(function (p) { return p.frames > 5; }).slice(0, 40).map(function (p) { return { id: p.id, s: +(p.ms / 1000).toFixed(1), fps: +(1000 * p.frames / p.ms).toFixed(0), max: Math.round(p.max), over50: p.over50 }; }) };
    } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
