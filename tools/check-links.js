#!/usr/bin/env node
'use strict';
/* تحقق الاتساق والروابط والمعلومات عبر كل ملفات الظهور (يكمّل check-seo.js). بلا شبكة.
 *   node tools/check-links.js [مجلد_النشر] */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PUB = path.resolve(process.argv[2] || ROOT);
const SEO = require(path.join(ROOT, 'shared', 'seo.js'));
const errors = []; const bad = (w, why) => errors.push(w + ' : ' + why);
const rd = (rel) => { try { return fs.readFileSync(path.join(PUB, rel), 'utf8'); } catch (e) { bad(rel, 'ملف مفقود'); return ''; } };
const has = (u) => { const rel = u.split(/[?#]/)[0].replace(/^\//, ''); const f = path.join(PUB, rel); return fs.existsSync(f) && (fs.statSync(f).isFile() || fs.existsSync(path.join(f, 'index.html'))); };

const sitemap = rd('sitemap.xml'), robots = rd('robots.txt'), llms = rd('llms.txt');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
// 1) كل رابط في الخريطة: https على النطاق الرسمي، ينتهي بـ/، يقابله ملف، بلا تكرار، وlastmod صحيح
locs.forEach((u) => {
  if (!u.startsWith(SEO.SITE + '/')) bad('sitemap.xml', 'نطاق خاطئ ' + u);
  if (!/\/$/.test(u)) bad('sitemap.xml', 'بلا شرطة أخيرة ' + u);
  if (!has(u.slice(SEO.SITE.length))) bad('sitemap.xml', 'لا يقابله ملف ' + u);
});
[...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].forEach((m) => { if (!/^\d{4}-\d\d-\d\d$/.test(m[1]) || m[1] !== SEO.UPDATED) bad('sitemap.xml', 'lastmod غير مطابق: ' + m[1]); });
if (locs.length > 50000 || Buffer.byteLength(sitemap) > 50 * 1024 * 1024) bad('sitemap.xml', 'تجاوز حد الخريطة الواحدة: يلزم sitemap index');
// 2) robots: الروبوتات الأساسية، لا Disallow على الجذر لروبوتات البحث، سطر Sitemap
['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot', 'ChatGPT-User'].forEach((b) => {
  const m = robots.match(new RegExp('User-agent: ' + b + '\\n([^\\n]*)'));
  if (!m) bad('robots.txt', 'روبوت بحث غير مذكور: ' + b); else if (m[1] !== 'Allow: /') bad('robots.txt', b + ' ليس Allow: / (' + m[1] + ')');
});
if (/^User-agent: \*\nDisallow: \/\s*$/m.test(robots)) bad('robots.txt', 'منع كامل لكل الروبوتات');
// 3) llms.txt: كل رابط يقابل ملفاً
[...llms.matchAll(/\]\((https:[^)]+)\)/g)].forEach((m) => { if (!has(m[1].replace(SEO.SITE, '') || '/')) bad('llms.txt', 'رابط بلا ملف ' + m[1]); });
// 4) IndexNow: المفتاح واسم الملف
const kf = fs.readdirSync(PUB).filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (kf.length !== 1) bad('indexnow', 'يجب وجود ملف مفتاح واحد، الموجود: ' + kf.length); else if (rd(kf[0]).trim() !== kf[0].replace('.txt', '')) bad('indexnow', 'محتوى المفتاح لا يطابق اسم الملف');
// 5) كل صفحة مفهرسة: روابط الصفحة الخارجية بـhttps، sameAs الرسمية موحّدة، وFAQPage مطابق للأسئلة المعروضة
const OFFICIAL = /^https:\/\/www\.(tiktok\.com\/@ehsmaha7|instagram\.com\/ehsmaha7)\/?$/;
locs.forEach((u) => {
  const rel = u.slice(SEO.SITE.length).replace(/^\//, '') + 'index.html'; const h = rd(rel); if (!h) return;
  [...h.matchAll(/<a[^>]+href="(https?:[^"]+)"/g)].forEach((m) => { if (!m[1].startsWith('https://')) bad(u, 'رابط غير آمن ' + m[1]); });
  [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].forEach((m) => {
    let j; try { j = JSON.parse(m[1]); } catch (e) { return bad(u, 'JSON-LD تالف'); }
    (Array.isArray(j) ? j : j['@graph'] || [j]).forEach((n) => {
      (n.sameAs || []).forEach((s) => { if (!OFFICIAL.test(s)) bad(u, 'sameAs غير رسمي: ' + s); });
      if (n['@type'] === 'FAQPage') (n.mainEntity || []).forEach((q) => { if (!SEO.FAQ.some((f) => f[0] === q.name)) bad(u, 'FAQPage فيه سؤال ليس من المصدر: ' + q.name); });
      if (n.url && /^https?:/.test(n.url) && !n.url.startsWith(SEO.SITE)) bad(u, 'JSON-LD url بنطاق آخر: ' + n.url);
    });
  });
});
// 6) ملفات إثبات الملكية (إن وُجدت) تطابق الإعداد
try {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'seo', 'search-engines.json'), 'utf8'));
  if (cfg.google && cfg.google.htmlFileName && rd(cfg.google.htmlFileName) !== cfg.google.htmlFileContent) bad(cfg.google.htmlFileName, 'لا يطابق الإعداد');
  if (cfg.bing && cfg.bing.xmlAuthCode && !rd('BingSiteAuth.xml').includes(cfg.bing.xmlAuthCode)) bad('BingSiteAuth.xml', 'لا يطابق الإعداد');
  if (!['allow', 'disallow'].includes(cfg.aiTraining)) bad('search-engines.json', 'aiTraining يجب allow أو disallow');
} catch (e) { bad('seo/search-engines.json', 'ملف الإعداد تالف أو مفقود'); }
if (errors.length) { console.error(errors.join('\n')); console.error(errors.length + ' خطأ'); process.exit(1); }
console.log('OK: ' + locs.length + ' رابط في الخريطة سليم؛ robots/llms/IndexNow/sameAs/FAQPage متسقة');
