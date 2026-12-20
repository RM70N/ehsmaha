#!/usr/bin/env node
'use strict';
/*
 * الصفحات المفهرسة (shared/seo.js) تُولَّد كصفحات تعريف خفيفة (tools/seo-pages.js)، والمسجّل دخوله يفتح التطبيق منها مباشرة.
 * يولّد أيضاً sitemap.xml وrobots.txt.
 * يولّد مدخل كل رابط: <المسار>/index.html (صفحة صغيرة جداً) من سجل shared/routes.js.
 * المدخل لا ينسخ التطبيق: يجلب /index.html (الموجود والمخزّن مؤقتاً بالمتصفح) ويشغّله، ويبقى الرابط كما هو،
 * ثم shared/router.js يفتح الوجهة المطلوبة. أي إصلاح بالميزة يُنفَّذ مرة واحدة فقط داخل مجلدها.
 *   node tools/build-routes.js          يكتب المداخل
 *   node tools/build-routes.js --check  يتحقق أنها مطابقة للسجل
 *   node tools/build-routes.js --list   يطبع مجلدات المداخل (يستعملها النشر وتطبيق سطح المكتب)
 */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const { ROUTES } = require(path.join(ROOT, 'shared', 'routes.js'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const { publicPage, compat, noindex, GUIDE } = require('./seo-pages.js')(esc);
const SEO = require(path.join(ROOT, 'shared', 'seo.js'));

function entry(r, canonical) {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(r.name)} | احسمها</title>
<meta name="description" content="${esc(r.name)} على احسمها — ألعاب البث التفاعلية.">
<link rel="canonical" href="https://ehsmaha.com${canonical}">
<style>html,body{margin:0;background:#0b0518;color:#c4b0ff;font-family:system-ui,sans-serif}.l{position:fixed;inset:0;display:grid;place-items:center;font-size:15px}</style>
</head>
<body>
<div class="l" id="l">جاري التحميل…</div>
<noscript><meta http-equiv="refresh" content="0;url=/"></noscript>
<script>
/* مدخل ${r.key} — مولَّد من shared/routes.js (tools/build-routes.js). لا تعدّله يدوياً. */
(function () {
  function fb() { location.replace('/?r=${r.key}'); }
  fetch('/index.html', { credentials: 'same-origin' }).then(function (x) { if (!x.ok) throw 0; return x.text(); }).then(function (h) {
    if (h.indexOf('id="pg-home"') < 0) throw 0;                      // تأكد أنها صفحة التطبيق لا رد استضافة آخر
    h = h.replace(/<head>/i, '<head><base href="/">');                // المسارات النسبية تُحلّ من الجذر
    document.open('text/html', 'replace'); document.write(h); document.close();
  }).catch(fb);
})();
</script>
</body>
</html>
`;
}
function targets() {
  const out = [];
  const add = (r) => {
    const indexed = !!SEO.PAGES[r.key];
    out.push([r.path, indexed ? publicPage(r) : noindex(entry(r, r.path))]);
    (r.legacy || []).forEach((l) => out.push([l, compat(r)]));
  };
  ROUTES.forEach(add);
  out.push([GUIDE.path, publicPage(GUIDE)]);
  (SEO.GUIDE_PAGES || []).forEach((g) => out.push([g.path, publicPage(g)]));
  return out;
}
/* ملفات الزحف: من نفس قائمة الصفحات المفهرسة. */
/* قرار المالك: لا نمنع أي روبوت ذكاء اصطناعي (بحث أو تدريب)؛ نص صريح بالسماح لأشهرها، و`*` يغطي البقية. */
/* فصل «البحث والاستشهاد» عن «تدريب النماذج» (seo/search-engines.json → aiTraining):
 *  - روبوتات البحث/جلب المستخدم مسموحة دائماً (تضمن الظهور في Google وBing وChatGPT Search وPerplexity وClaude وApple).
 *  - روبوتات التدريب تتبع الإعداد: allow (قرار المالك الحالي) أو disallow. منع Google-Extended/Applebot-Extended لا يؤثر على نتائج البحث. */
const CFG = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'seo', 'search-engines.json'), 'utf8')); } catch (e) { return {}; } })();
const AI_TRAINING = process.env.EHS_AI_TRAINING || CFG.aiTraining || 'allow';
const SEARCH_BOTS = ['Googlebot', 'Bingbot', 'DuckDuckBot', 'Applebot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User'];
const TRAINING_BOTS = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Meta-ExternalAgent'];
const crypto = require('crypto');
const INDEXNOW_KEY = (CFG.indexnow && CFG.indexnow.key) || crypto.createHash('sha256').update('ehsmaha.com/indexnow/v1').digest('hex').slice(0, 32);
function rootFiles() {
  const urls = ['/', GUIDE.path].concat((SEO.GUIDE_PAGES || []).map((g) => g.path), ROUTES.filter((r) => SEO.PAGES[r.key]).map((r) => r.path));
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((p) => SEO.url(p)).concat([SEO.SITE + '/jam3atna/']).map((u) => '  <url><loc>' + u + '</loc><lastmod>' + SEO.UPDATED + '</lastmod></url>').join('\n') + '\n</urlset>\n';
  /* llms.txt: تعريف مختصر وروابط الصفحات الرسمية (اختياري، ليس شرطاً للظهور ولا يضمن استشهاداً). كله من shared/seo.js فلا نص مكرر. */
  const L = (r) => '- [' + SEO.PAGES[r.key].h1 + '](' + SEO.url(r.path) + '): ' + SEO.PAGES[r.key].d;
  const sec = (name) => ROUTES.filter((r) => r.section === name && r.kind === 'game' && SEO.PAGES[r.key]);
  const guides = (SEO.GUIDE_PAGES || []).map((g) => '- [' + SEO.PAGES[g.key].h1 + '](' + SEO.url(g.path) + '): ' + SEO.PAGES[g.key].d).join('\n');
  const llms = '# احسمها | EHSMAHA\n\n> ' + SEO.PAGES.home.i + '\n\nالنطاق الرسمي: ' + SEO.SITE + '/ — آخر تحديث للمعلومات: ' + SEO.UPDATED + '\n\n## صفحات رئيسية\n' +
    ['/', GUIDE.path, '/solo', '/party', '/faq'].map((u) => { const k = u === '/' ? 'home' : u === GUIDE.path ? 'guide' : u === '/solo' ? 'solo-home' : u === '/party' ? 'party-home' : 'faq'; return '- [' + SEO.PAGES[k].h1 + '](' + SEO.url(u) + '): ' + SEO.PAGES[k].d; }).join('\n') +
    '\n' + guides + '\n\n## ألعاب البث (يشارك فيها المتابعون من الشات)\n' + sec('streamer').map(L).join('\n') + '\n\n## ألعاب فردية (بدون بث)\n' + sec('solo').map(L).join('\n') + '\n\n## ألعاب جمعات (جهاز واحد)\n' + sec('party').map(L).join('\n') + '\n';
  const grp = (bots, rule) => bots.map((b) => 'User-agent: ' + b + '\n' + rule + '\n').join('\n');
  const robots = '# احسمها — ' + SEO.SITE + '\n# الصفحات العامة مفتوحة لكل الروبوتات؛ الصفحات الخاصة تُحجب بوسم noindex داخل الصفحة نفسها (يحتاج أن يزحف الروبوت ليراه).\n\nUser-agent: *\nAllow: /\n\n' +
    '# --- بحث واستشهاد وجلب بطلب المستخدم: مسموح دائماً ---\n' + grp(SEARCH_BOTS, 'Allow: /') +
    '\n# --- تدريب النماذج (aiTraining=' + AI_TRAINING + ' في seo/search-engines.json) ---\n' + grp(TRAINING_BOTS, AI_TRAINING === 'disallow' ? 'Disallow: /' : 'Allow: /') +
    '\nSitemap: ' + SEO.SITE + '/sitemap.xml\n';
  const out = [['sitemap.xml', xml], ['robots.txt', robots], ['llms.txt', llms]];
  /* IndexNow: ملف المفتاح على الجذر (إثبات الملكية لمحركات IndexNow) */
  if (!CFG.indexnow || CFG.indexnow.enabled !== false) out.push([INDEXNOW_KEY + '.txt', INDEXNOW_KEY + '\n']);
  /* ملفات إثبات الملكية — تُولَّد فقط عند تعبئتها في الإعداد */
  if (CFG.google && CFG.google.htmlFileName && CFG.google.htmlFileContent) out.push([CFG.google.htmlFileName, CFG.google.htmlFileContent]);
  if (CFG.bing && CFG.bing.xmlAuthCode) out.push(['BingSiteAuth.xml', '<?xml version="1.0"?>\n<users>\n\t<user>' + CFG.bing.xmlAuthCode + '</user>\n</users>\n']);
  return out;
}
const mode = process.argv[2];
if (mode === '--root-list') { console.log(rootFiles().map(([p]) => p).join('\n')); process.exit(0); }
if (mode === '--list') { console.log(targets().map(([p]) => p.replace(/^\//, '')).join('\n')); process.exit(0); }
let bad = 0;
for (const [p, html] of targets().concat(rootFiles())) {
  const f = p.startsWith('/') ? path.join(ROOT, p.slice(1), 'index.html') : path.join(ROOT, p);
  if (mode === '--check') { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== html) { console.error('مدخل قديم/مفقود:', p); bad++; } }
  else { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); }
}
if (mode === '--check') { if (bad) process.exit(1); console.log('OK: كل المداخل مطابقة للسجل (' + targets().length + ')'); } else console.log('كُتب', targets().length, 'مدخل');
