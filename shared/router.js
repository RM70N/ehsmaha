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
  // بيانات البحث والمشاركة للوجهة المعروضة (من shared/seo.js). r=null تعني الرئيسية، r=false صفحة غير معروفة.
  function meta(r) {
    var SEO = window.EHS_SEO; if (!SEO || !document.head) return;
    var path = r ? r.path : '/', m = r === false ? { index: false } : SEO.meta(r ? r.key : 'home', path);
    var p = r === false ? null : SEO.PAGES[r ? r.key : 'home'];
    var title = m.title || (r ? r.name + ' | احسمها' : 'احسمها'), desc = m.desc || (r ? r.name + ' في احسمها.' : '');
    var img = (p && p.img) || ['/og-image.png', 1200, 630, 'احسمها — ألعاب تفاعلية عربية'];
    function tag(sel, el, attrs, val) {
      var n = document.head.querySelector(sel);
      if (val == null) { if (n) n.remove(); return; }
      if (!n) { n = document.createElement(el); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); document.head.appendChild(n); }
      if (el === 'script') n.textContent = val; else n.setAttribute(el === 'link' ? 'href' : 'content', val);
    }
    function by(a, k, v) { var o = {}; o[a] = k; tag('meta[' + a + '="' + k + '"]', 'meta', o, v); }
    try {
      document.title = title;
      by('name', 'description', desc); by('name', 'robots', m.index ? 'index, follow' : 'noindex, follow');
      by('property', 'og:title', title); by('property', 'og:description', desc); by('property', 'og:url', m.url);
      by('property', 'og:image', SEO.SITE + img[0]); by('property', 'og:image:width', String(img[1])); by('property', 'og:image:height', String(img[2])); by('property', 'og:image:alt', img[3]);
      by('name', 'twitter:title', title); by('name', 'twitter:description', desc); by('name', 'twitter:image', SEO.SITE + img[0]); by('name', 'twitter:image:alt', img[3]);
      tag('link[rel="canonical"]', 'link', { rel: 'canonical' }, m.url);
      tag('#ehs-ld', 'script', { type: 'application/ld+json', id: 'ehs-ld' }, m.index ? JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', '@id': m.url + '#webpage', url: m.url, name: title, description: desc, inLanguage: 'ar', isPartOf: { '@id': SEO.SITE + '/#website' } }) : null);
    } catch (e) {}
  }
  function metaNow() {
    var r = fromLocation();
    meta(r || (norm(location.pathname) === '/' ? null : false));
  }
  function openRoute(r) {
    if (!r) return false;
    if (!signedIn()) { pending = r; return false; }          // لا نتجاوز الدخول: تُفتح بعد تسجيل الدخول
    navigating = true;
    try {
      var f = r.open && window[r.open];
      if (typeof f === 'function') f(); else if (r.page && typeof window.show === 'function') window.show(r.page);
      meta(r);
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
    if (!target) return;
    meta(page === 'home' ? null : byPage[page]);
    if (norm(location.pathname) === target) return;
    try { history.pushState({ ehs: page }, '', target + location.search + location.hash); } catch (e) {}
  }
  function wrapShow() {
    if (typeof window.show !== 'function' || window.show.__ehsRouter) return;
    var orig = window.show;
    window.show = function (page) { var out = orig.apply(this, arguments); try { sync(page); } catch (e) {} return out; };
    window.show.__ehsRouter = true;
  }
  function onPop() {
    metaNow();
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
  document.addEventListener('DOMContentLoaded', function () { wrapShow(); metaNow(); });
  window.addEventListener('load', wrapShow);
  window.addEventListener('popstate', onPop);
})();
