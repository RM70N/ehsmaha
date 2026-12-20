'use strict';
/* قوالب صفحات التعريف العامة. كل النصوص من shared/seo.js — لا تكتب نصاً خاصاً بلعبة هنا.
 * يستعملها tools/build-routes.js. */
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const { ROUTES } = require(path.join(ROOT, 'shared', 'routes.js'));
const SEO = require(path.join(ROOT, 'shared', 'seo.js'));
const byKey = {}; ROUTES.forEach((r) => { byKey[r.key] = r; }); (SEO.GUIDE_PAGES || []).forEach((r) => { byKey[r.key] = r; });
const GUIDE = { key: 'guide', path: '/streamer-games', name: 'ألعاب شات البث', kind: 'hub' };
const HUB = { solo: ['/solo', 'ألعاب فردية'], party: ['/party', 'ألعاب الجمعات'], streamer: [GUIDE.path, GUIDE.name] };

module.exports = function (esc) {
  const href = (p) => (p === '/' ? '/' : p + '/');
  const link = (p, text) => '<a href="' + href(p) + '">' + esc(text) + '</a>';
  const nameOf = (k) => SEO.PAGES[k].h1;
  const item = (k, why) => '<li>' + link(byKey[k].path, nameOf(k)) + (why ? ' — ' + esc(why) : '') + '</li>';
  const sec = (h, body) => '<section><h2>' + esc(h) + '</h2>' + body + '</section>';
  const para = (t) => '<p>' + esc(t) + '</p>';
  const ld = (o) => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';

  function body(r, p) {
    if (r.kind === 'guidepage') {
      return p.sections.map((x) => sec(x[0], Array.isArray(x[1]) ? '<ol>' + x[1].map((t) => '<li>' + esc(t) + '</li>').join('') + '</ol>' : para(x[1]))).join('') +
        (p.r && p.r.length ? sec('اقرأ أيضاً', '<ul>' + p.r.map((x) => item(x[0], x[1])).join('') + '</ul>') : '');
    }
    if (r.key === 'guide') {
      return SEO.PAGES.guide.groups.map((g) => sec(g[0], '<ul>' + g[1].map((k) => '<li>' + link(byKey[k].path, nameOf(k)) + ' — ' + esc(SEO.PAGES[k].p) + '</li>').join('') + '</ul>')).join('') +
        sec('كيف تبدأ جولة', steps()) + sec('لغير البث', '<p>' + link('/solo', 'ألعاب تلعبها لحالك') + ' · ' + link('/party', 'ألعاب لجمعتكم') + '</p>');
    }
    if (r.key === 'faq') return SEO.FAQ.map((f) => sec(f[0], para(f[1]))).join('') + sec('روابط الألعاب', '<ul>' + SEO.PAGES.guide.groups.map((g) => g[1].map((k) => item(k)).join('')).join('') + '</ul>');
    if (r.key === 'solo-home' || r.key === 'party-home') {
      const sect = r.key === 'solo-home' ? 'solo' : 'party';
      let h = sec(sect === 'solo' ? 'التحديات الفردية' : 'ألعاب الجمعات', '<ul>' + ROUTES.filter((x) => x.section === sect).map((x) => '<li>' + link(x.path, nameOf(x.key)) + ' — ' + esc(SEO.PAGES[x.key].d) + '</li>').join('') + '</ul>');
      if (sect === 'party') h += sec('تلعبون كل واحد من جواله؟', '<p><a href="/jam3atna/">جمعتنا: ألعاب جماعية من جوالاتكم</a></p>');
      return h;
    }
    let h = '';
    if (r.section === 'party') h += sec('طريقة البدء', '<ol><li>اضغط «العب الآن» وسجّل دخولك.</li><li>أدخل أسماء اللاعبين (' + esc(p.party) + ').</li><li>ابدؤوا الجولة على نفس الشاشة.</li></ol>');
    else if (r.section === 'solo') h += sec('طريقة البدء', '<ol><li>اضغط «العب الآن» وسجّل دخولك.</li><li>ابدأ التحدي من شاشة اللعبة.</li></ol>');
    else if (r.section === 'streamer' && !['dailymix', 'gamefusion'].includes(r.key)) h += sec('كيف تبدأ في بثك', steps());
    h += sec(r.section === 'streamer' ? 'وش يسوي المتابع' : 'طريقة اللعب', para(p.p)) + sec('كيف تفوز', para(p.w)) + sec('مثال', para(p.e));
    if (p.r && p.r.length) h += sec('ألعاب قريبة منها', '<ul>' + p.r.map((x) => item(x[0], x[1])).join('') + '</ul>');
    return h;
  }
  function steps() {
    return '<ol><li>سجّل دخولك في احسمها.</li><li>من الصفحة الرئيسية اضغط «ابدأ بثاً سريعاً»، اختر منصتك واكتب يوزرك، ثم «ابدأ الربط».</li><li>افتح اللعبة وحدد إعداداتها وابدأ.</li></ol><p>' + link('/guide/start', 'دليل البدء الكامل') + ' · ' + link('/guide/connection', 'حل مشاكل الربط') + ' · ' + link('/faq', 'مشاكل الربط ومشاركة المتابعين') + '</p>';
  }

  function publicPage(r) {
    const p = SEO.PAGES[r.key], url = SEO.url(r.path), isGame = r.kind === 'game' || r.key === 'wordle' || r.key === 'bridge' || r.key === 'ahsemha-home';
    const hub = isGame && r.key !== 'wordle' ? (HUB[r.section] || HUB.streamer) : null;
    const img = p.img || ['/og-image.png', 1200, 630, 'احسمها — ألعاب تفاعلية عربية'];
    const crumbs = [['/', 'احسمها']].concat(hub ? [hub] : (r.kind === 'guidepage' ? [[GUIDE.path, GUIDE.name]] : []), [[r.path, p.h1]]);
    const graph = [
      { '@type': isGame || r.key === 'faq' ? 'WebPage' : 'CollectionPage', '@id': url + '#webpage', url: url, name: p.t, description: p.d, inLanguage: 'ar', isPartOf: { '@id': SEO.SITE + '/#website' } },
      { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[1], item: SEO.url(c[0]) })) }
    ];
    if (isGame) graph.push({ '@type': 'VideoGame', name: p.h1, description: p.d, url: url, inLanguage: 'ar', gamePlatform: 'Web browser', publisher: { '@id': SEO.SITE + '/#organization' } });
    if (r.key === 'faq') graph.push({ '@type': 'FAQPage', mainEntity: SEO.FAQ.map((f) => ({ '@type': 'Question', name: f[0], acceptedAnswer: { '@type': 'Answer', text: f[1] } })) });
    const meta = (a, k, v) => '<meta ' + a + '="' + k + '" content="' + esc(v) + '">';
    const hubPage = r.key === 'guide' || r.kind === 'guidepage';
    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.t)}</title>
${[meta('name', 'description', p.d), meta('name', 'robots', 'index, follow'), '<link rel="canonical" href="' + url + '">',
      meta('property', 'og:type', 'website'), meta('property', 'og:site_name', 'احسمها'), meta('property', 'og:locale', 'ar_AR'), meta('property', 'og:title', p.t), meta('property', 'og:description', p.d), meta('property', 'og:url', url),
      meta('property', 'og:image', SEO.SITE + img[0]), meta('property', 'og:image:width', img[1]), meta('property', 'og:image:height', img[2]), meta('property', 'og:image:alt', img[3]),
      meta('name', 'twitter:card', 'summary_large_image'), meta('name', 'twitter:title', p.t), meta('name', 'twitter:description', p.d), meta('name', 'twitter:image', SEO.SITE + img[0]), meta('name', 'twitter:image:alt', img[3])].join('\n')}
<meta name="theme-color" content="#0d0620">
<link rel="icon" href="/favicon.ico?v=2">
<link rel="stylesheet" href="/shared/eh-fonts.css">
<style>html{background:#0b0518;color:#d9ceff;font-family:Tajawal,system-ui,sans-serif;line-height:1.9}body{margin:0 auto;max-width:720px;padding:16px}a{color:#b8a2ff}a:focus-visible{outline:3px solid #fff;outline-offset:2px}h1,h2{color:#fff;line-height:1.5;margin:.8em 0 .3em}h2{font-size:1.15rem}nav{font-size:.9rem}.play{display:inline-block;background:#7c3aed;color:#fff;padding:10px 26px;border-radius:999px;font-weight:800;text-decoration:none}.boot body>*{display:none}.boot body::after{content:'جاري التحميل…';display:block;text-align:center;padding-top:40vh}</style>
</head>
<body>
<header><a href="/"><img src="/assets/branding/icon-48.png" alt="احسمها EHSMAHA" width="40" height="40"></a></header>
<nav aria-label="مسار التنقل">${crumbs.slice(0, -1).map((c) => link(c[0], c[1])).join(' › ')} › <span aria-current="page">${esc(p.h1)}</span></nav>
<main>
<h1>${esc(p.h1)}</h1>
${para(p.i)}
<p><a class="play" href="${hubPage ? '/' : '?go=1'}" rel="nofollow">${hubPage ? 'ادخل احسمها' : r.key === 'faq' ? 'افتح في احسمها' : 'العب الآن'}</a></p>
<noscript><p>لتشغيل الألعاب فعّل JavaScript في المتصفح.</p></noscript>
${body(r, p)}
</main>
<footer><nav aria-label="أقسام احسمها">${[['/', 'الرئيسية'], [GUIDE.path, 'ألعاب شات البث'], ['/solo', 'ألعاب فردية'], ['/party', 'ألعاب الجمعات'], ['/faq', 'الأسئلة الشائعة']].filter((x) => x[0] !== r.path).map((x) => link(x[0], x[1])).join(' · ')}</nav></footer>
${ld({ '@context': 'https://schema.org', '@graph': graph })}
${hubPage ? '' : loader(r)}
</body>
</html>
`;
  }
  // الزائر يبقى في صفحة التعريف؛ المسجّل دخوله (أو من ضغط «العب الآن») يفتح التطبيق على نفس الرابط كالسابق.
  function loader(r) {
    return `<script>
/* مدخل ${r.key} — مولَّد (tools/build-routes.js). لا تعدّله يدوياً. */
(function () {
  var go = /[?&](go|frame|opslab|debug|play)=/.test(location.search), signed = false;
  try { for (var i = 0; i < localStorage.length; i++) if (String(localStorage.key(i)).indexOf('firebase:authUser:') === 0) { signed = true; break; } } catch (e) {}
  if (!go && !signed) return;
  document.documentElement.className = 'boot';
  function fb() { location.replace('/?r=${r.key}'); }
  fetch('/index.html', { credentials: 'same-origin' }).then(function (x) { if (!x.ok) throw 0; return x.text(); }).then(function (h) {
    if (h.indexOf('id="pg-home"') < 0) throw 0;
    h = h.replace(/<head>/i, '<head><base href="/">');
    document.open('text/html', 'replace'); document.write(h); document.close();
  }).catch(fb);
})();
</script>`;
  }
  // رابط قديم: تحويل لنفس الوجهة (الاستضافة ثابتة فلا يوجد 301) مع canonical ورابط ظاهر.
  function compat(r) {
    const to = href(r.path);
    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>${esc(r.name)} | انتقل الرابط</title>
<link rel="canonical" href="${SEO.url(r.path)}">
<noscript><meta http-equiv="refresh" content="0;url=${to}"></noscript>
<script>location.replace('${to}' + location.search + location.hash);</script>
</head>
<body><p><a href="${to}">${esc(r.name)} — الرابط الجديد</a></p></body>
</html>
`;
  }
  const noindex = (html) => html.replace(/<link rel="canonical"[^>]*>\n/, '<meta name="robots" content="noindex, follow">\n').replace('<noscript><meta http-equiv="refresh" content="0;url=/"></noscript>', '<noscript><p><a href="/">احسمها</a></p></noscript>');
  return { publicPage, compat, noindex, GUIDE };
};
