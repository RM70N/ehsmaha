/*
 * موجّه احسمها: يربط الروابط المباشرة (/profile، /country …) بالتطبيق الحالي دون إعادة كتابته.
 *  - يقرأ shared/routes.js (EHS_ROUTES) ويفتح الوجهة بنفس الدالة التي يستدعيها الكرت/الزر اليوم.
 *  - لا يتجاوز الدخول: غير المسجّل يبقى بالمسار المعتاد (الهبوط/الدخول) ثم تُفتح وجهته بعد تسجيل الدخول.
 *  - يزامن شريط العنوان مع التنقل داخل الموقع (pushState) فيعمل التحديث والرجوع والتقدّم.
 *  - روابط غير معروفة (مثل روابط الإحالة /name-2024) لا يمسّها.
 */
(function () {
  'use strict';
  var API = window.EHS_ROUTES || { ROUTES: [] };
  var byPath = {}, byKey = {}, byPage = {};
  function norm(p) {
    p = String(p || '/').split('?')[0].split('#')[0].replace(/\/index\.html$/i, '/');
    if (p.length > 1) p = p.replace(/\/+$/, '');
    return p || '/';
  }
  API.ROUTES.forEach(function (r) {
    byKey[r.key] = r; byPath[norm(r.path)] = r;
    (r.legacy || []).forEach(function (l) { byPath[norm(l)] = r; });
    if (r.page && !byPage[r.page]) byPage[r.page] = r;
  });
  var pending = null, navigating = false;

  function signedIn() { try { return typeof currentUser !== 'undefined' && !!currentUser && typeof currentUsername !== 'undefined' && !!currentUsername; } catch (e) { return false; } }
  function title(r) { try { document.title = r.name + ' | احسمها'; } catch (e) {} }
  function openRoute(r) {
    if (!r) return false;
    if (!signedIn()) { pending = r; return false; }          // لا نتجاوز الدخول: تُفتح بعد تسجيل الدخول
    navigating = true;
    try {
      var f = r.open && window[r.open];
      if (typeof f === 'function') f(); else if (r.page && typeof window.show === 'function') window.show(r.page);
      title(r);
      // فتح برمجي من داخل التطبيق (غير مطابق للرابط الحالي): نضيف سجلاً ليعمل التحديث/الرجوع. الاسم القديم لنفس الوجهة لا يُستبدل.
      if (byPath[norm(location.pathname)] !== r) { try { history.pushState({ ehs: r.page }, '', r.path + location.search + location.hash); } catch (e2) {} }
    } catch (e) { try { console.error('[router]', r.key, e); } catch (x) {} }
    finally { navigating = false; }
    return true;
  }
  function fromLocation() {
    var r = byPath[norm(location.pathname)];
    if (!r) { try { var q = new URLSearchParams(location.search).get('r'); if (q && byKey[q]) r = byKey[q]; } catch (e) {} }
    return r || null;
  }
  // مزامنة العنوان بعد كل show() (عند وجود وجهة معلّقة لا نلمس العنوان حتى تُفتح)
  function sync(page) {
    if (pending || navigating) return;
    var target = page === 'home' ? '/' : (byPage[page] ? norm(byPage[page].path) : null);
    if (!target || norm(location.pathname) === target) return;
    try { history.pushState({ ehs: page }, '', target + location.search + location.hash); } catch (e) {}
    if (byPage[page]) title(byPage[page]);
  }
  function wrapShow() {
    if (typeof window.show !== 'function' || window.show.__ehsRouter) return;
    var orig = window.show;
    window.show = function (page) { var out = orig.apply(this, arguments); try { sync(page); } catch (e) {} return out; };
    window.show.__ehsRouter = true;
  }
  function onPop() {
    var r = fromLocation();
    if (r) { openRoute(r); return; }
    if (norm(location.pathname) === '/' && signedIn() && typeof window.show === 'function') { navigating = true; try { window.show('home'); } finally { navigating = false; } }
  }
  window.EhsRouter = {
    routes: API.ROUTES, resolve: function (p) { return byPath[norm(p)] || null; }, pathFor: function (key) { return byKey[key] ? byKey[key].path : null; },
    open: function (key) { return openRoute(byKey[key]); },
    afterAuth: function () { if (!pending) return; var r = pending; pending = null; setTimeout(function () { openRoute(r); }, 0); },
    _state: function () { return { pending: pending && pending.key, navigating: navigating }; }
  };
  pending = fromLocation();
  if (pending && norm(location.pathname) === '/') { try { history.replaceState(null, '', pending.path + location.hash); } catch (e) {} }  // ?r=key → رابط نظيف
  document.addEventListener('DOMContentLoaded', wrapShow);
  window.addEventListener('load', wrapShow);
  window.addEventListener('popstate', onPop);
})();
