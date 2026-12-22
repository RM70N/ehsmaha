/* فصل دورة العرض عن حالة الجلسة لألعاب الإطارات (3D): عند مغادرة صفحة اللعبة دون «خروج» يبقى الإطار وحالة الجولة والمؤقتات
   والاتصال كما هي، لكن:
     1) أوامر الرسم على كرت الشاشة (draw*) تُتجاهل — لا أحد يرى الناتج.
     2) requestAnimationFrame يُخفَّض إلى ~30 إطارًا (أقل من سقف dt ≥ 50ms في كل الألعاب، فالمنطق المبني على الوقت لا يتباطأ).
   عند العودة يرجع كل شيء كما كان من الإطار التالي. لا يُعدَّل منطق أي لعبة. */
(function () {
  'use strict';
  var DRAW = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements'];
  function patch(win) {
    if (win.__ehsPower) return;
    win.__ehsPower = true;
    [win.WebGLRenderingContext, win.WebGL2RenderingContext].forEach(function (C) {
      if (!C) return;
      DRAW.forEach(function (n) {
        var o = C.prototype[n];
        if (o) C.prototype[n] = function () { if (!win.__ehsHidden) return o.apply(this, arguments); };
      });
    });
    var raf = win.requestAnimationFrame.bind(win), caf = win.cancelAnimationFrame.bind(win), seq = 0, pending = {};
    win.requestAnimationFrame = function (f) {
      if (!win.__ehsHidden) return raf(f);
      var id = -(++seq), job = pending[id] = { t: 0, r: 0 };
      job.t = win.setTimeout(function () { job.r = raf(function (ts) { delete pending[id]; f(ts); }); }, 28);
      return id;
    };
    /* المعرّفات السالبة هي إطاراتنا المؤجَّلة: إلغاؤها يجب أن يوقف الحلقة فعلاً (وإلا بقيت حلقة يتيمة بعد إيقاف اللعبة) */
    win.cancelAnimationFrame = function (id) {
      if (id < 0) { var job = pending[id]; if (job) { win.clearTimeout(job.t); if (job.r) caf(job.r); delete pending[id]; } return; }
      return caf(id);
    };
  }
  function sync(frame) {
    var page = frame.closest && frame.closest('.page');
    if (!page) return;
    try {
      var win = frame.contentWindow;
      if (!win || !win.requestAnimationFrame) return;
      patch(win);
      win.__ehsHidden = !page.classList.contains('active');
      win.__norender = win.__ehsHidden; // لعبة القنبلة تفحص هذا فتتخطى composer.render كاملاً (منطقها في مؤقّت مستقل)
    } catch (e) { /* إطار من أصل آخر: لا نلمسه */ }
  }
  function syncPage(page) { var f = page.getElementsByTagName('iframe'); for (var i = 0; i < f.length; i++) sync(f[i]); }
  function init() {
    var pages = document.querySelectorAll('.page'), mo = new MutationObserver(function (records) { for (var i = 0; i < records.length; i++) syncPage(records[i].target); });
    for (var i = 0; i < pages.length; i++) { mo.observe(pages[i], { attributes: true, attributeFilter: ['class'] }); }
    /* إطار يُحمَّل (src جديد) = نافذة جديدة تحتاج التغليف. حدث load لا ينتشر فنلتقطه بمرحلة الالتقاط */
    document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IFRAME') sync(e.target); }, true);
    Array.prototype.forEach.call(pages, syncPage);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
