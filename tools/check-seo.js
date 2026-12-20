#!/usr/bin/env node
'use strict';
/* فحص الظهور في البحث. يفشل عند أي خطأ ويطبع المسار والسبب.
 *   node tools/check-seo.js [مجلد_النشر] */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PUB = path.resolve(process.argv[2] || ROOT);
const { ROUTES } = require(path.join(ROOT, 'shared', 'routes.js'));
const SEO = require(path.join(ROOT, 'shared', 'seo.js'));
const errors = [];
const bad = (p, why) => errors.push(p + ' : ' + why);
const read = (rel) => { try { return fs.readFileSync(path.join(PUB, rel), 'utf8'); } catch (e) { bad(rel, 'ملف مفقود'); return ''; } };
const all = (h, re) => [...h.matchAll(re)].map((m) => m[1]);
const staticHtml = (h) => h.replace(/<script\b[\s\S]*?<\/script>/g, '');
const exists = (u) => { const rel = u.split(/[?#]/)[0].replace(/^\//, ''); return fs.existsSync(path.join(PUB, rel, rel === '' || rel.endsWith('/') ? 'index.html' : '')); };

const keys = new Set(ROUTES.map((r) => r.key));
ROUTES.forEach((r) => { if (!SEO.PAGES[r.key] === !SEO.NOINDEX.includes(r.key)) bad(r.path, 'غير مصنف: أضفه إلى PAGES أو NOINDEX في shared/seo.js'); });
Object.entries(SEO.PAGES).forEach(([k, p]) => {
  if (!['home', 'guide'].concat((SEO.GUIDE_PAGES || []).map((g) => g.key)).includes(k) && !keys.has(k)) bad(k, 'مفتاح بلا مسار');
  (p.r || []).forEach((x) => { if (!SEO.PAGES[x[0]]) bad(k, 'رابط مرتبط غير موجود: ' + x[0]); });
});
SEO.PAGES.guide.groups.forEach((g) => g[1].forEach((k) => { if (!SEO.PAGES[k]) bad('/streamer-games', 'لعبة غير معروفة: ' + k); }));

const indexed = [['/', 'index.html'], ['/streamer-games', 'streamer-games/index.html']].concat((SEO.GUIDE_PAGES || []).map((g) => [g.path, g.path.slice(1) + '/index.html']), ROUTES.filter((r) => SEO.PAGES[r.key]).map((r) => [r.path, r.path.slice(1) + '/index.html']));
const titles = new Map(), descs = new Map();
for (const [p, file] of indexed) {
  const raw = read(file); if (!raw) continue;
  const h = p === '/' ? raw.slice(0, raw.indexOf('<script type="module">')) : raw;
  const one = (name, re) => { const v = all(h, re); if (v.length !== 1) bad(p, name + ': العدد ' + v.length); return v[0] || ''; };
  const t = one('title', /<title>([^<]*)<\/title>/g), d = one('description', /<meta name="description" content="([^"]*)"/g);
  const c = one('canonical', /<link rel="canonical" href="([^"]*)"/g);
  if (c !== SEO.url(p)) bad(p, 'canonical خاطئ: ' + c);
  if (/<meta[^>]*name=["']keywords/i.test(raw.slice(0, 20000))) bad(p, 'meta keywords');
  if (/name="robots" content="[^"]*noindex/.test(h)) bad(p, 'noindex على صفحة مفهرسة');
  if (titles.has(t)) bad(p, 'عنوان مكرر مع ' + titles.get(t)); titles.set(t, p);
  if (descs.has(d)) bad(p, 'وصف مكرر مع ' + descs.get(d)); descs.set(d, p);
  const img = all(h, /property="og:image" content="([^"]*)"/g)[0] || '';
  if (!img.startsWith(SEO.SITE) || !exists(img.slice(SEO.SITE.length))) bad(p, 'صورة المشاركة مفقودة: ' + img);
  all(h, /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g).forEach((j) => { try { JSON.parse(j); } catch (e) { bad(p, 'JSON-LD تالف'); } });
  const body = staticHtml(raw);
  if (p !== '/') {
    if ((body.match(/<h1[\s>]/g) || []).length !== 1) bad(p, 'يجب وجود H1 واحد');
    all(body, /(?:href|src)="(\/[^"]*)"/g).forEach((u) => { if (!exists(u)) bad(p, 'رابط أو أصل مكسور: ' + u); });
  }
}
const locs = all(read('sitemap.xml'), /<loc>([^<]*)<\/loc>/g);
const want = indexed.map(([p]) => SEO.url(p)).concat(SEO.SITE + '/jam3atna/');
if (locs.length !== new Set(locs).size) bad('sitemap.xml', 'روابط مكررة');
want.forEach((u) => { if (!locs.includes(u)) bad('sitemap.xml', 'ناقص ' + u); });
locs.forEach((u) => { if (!want.includes(u)) bad('sitemap.xml', 'رابط غير متوقع ' + u); });
if (!read('robots.txt').includes('Sitemap: ' + SEO.SITE + '/sitemap.xml')) bad('robots.txt', 'سطر Sitemap مفقود');
const llms = read('llms.txt'); [...llms.matchAll(/\]\((https:[^)]+)\)/g)].forEach((m) => { if (!locs.includes(m[1]) && m[1] !== SEO.SITE + '/') bad('llms.txt', 'رابط ليس بالخريطة: ' + m[1]); });
if (!/^# /.test(llms)) bad('llms.txt', 'يجب أن يبدأ بعنوان');
for (const r of ROUTES) {
  if (!SEO.PAGES[r.key] && !/name="robots" content="noindex/.test(read(r.path.slice(1) + '/index.html'))) bad(r.path, 'صفحة خاصة بلا noindex');
  for (const l of r.legacy) if (!read(l.slice(1) + '/index.html').includes('rel="canonical" href="' + SEO.url(r.path) + '"')) bad(l, 'الرابط القديم لا يشير لوجهته');
}
const faq = fs.readFileSync(path.join(ROOT, 'faq', 'faq.html'), 'utf8');
if (/href="\/games\//.test(faq)) bad('faq/faq.html', 'روابط قديمة');
SEO.FAQ.forEach((f) => { if (!faq.includes(f[1]) || !read('faq/index.html').includes(f[1])) bad('/faq', 'السؤال لا يطابق المعروض: ' + f[0]); });

if (errors.length) { console.error(errors.join('\n')); console.error(errors.length + ' خطأ'); process.exit(1); }
console.log('OK: ' + indexed.length + ' صفحة مفهرسة، ' + locs.length + ' رابط في الخريطة');
