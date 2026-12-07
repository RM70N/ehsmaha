#!/usr/bin/env node
'use strict';
/*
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
  ROUTES.forEach((r) => {
    out.push([r.path, entry(r, r.path)]);
    (r.legacy || []).forEach((l) => out.push([l, entry(r, r.path)]));
  });
  return out;
}
const mode = process.argv[2];
if (mode === '--list') { console.log(targets().map(([p]) => p.replace(/^\//, '')).join('\n')); process.exit(0); }
let bad = 0;
for (const [p, html] of targets()) {
  const f = path.join(ROOT, p.replace(/^\//, ''), 'index.html');
  if (mode === '--check') { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== html) { console.error('مدخل قديم/مفقود:', p); bad++; } }
  else { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); }
}
if (mode === '--check') { if (bad) process.exit(1); console.log('OK: كل المداخل مطابقة للسجل (' + targets().length + ')'); } else console.log('كُتب', targets().length, 'مدخل');
