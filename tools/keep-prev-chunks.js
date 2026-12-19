#!/usr/bin/env node
'use strict';
/* يحافظ على أجزاء النسخة المنشورة حالياً (assets/chunks) داخل حزمة النشر الجديدة.
 * السبب: أسماء الأجزاء بتجزئة المحتوى، وGitHub Pages يستبدل الحزمة كاملة عند كل نشر؛ زائر لدى متصفحه index.html قديم (حتى 10 دقائق
 * بعد النشر) كان سيطلب جزءاً محذوفاً فتنكسر صفحته. نجلب أجزاء index.html المنشور الآن ونضيفها فقط إن لم تكن موجودة (جيل واحد سابق).
 * أي فشل (لا إنترنت، أول نشر…) يُتجاهل بصمت ولا يفشل النشر.   node tools/keep-prev-chunks.js <https://ehsmaha.com> <_site> */
const fs = require('fs'), path = require('path');
const base = (process.argv[2] || 'https://ehsmaha.com').replace(/\/$/, ''), dir = path.resolve(process.argv[3] || '_site');
(async () => {
  try {
    const r = await fetch(base + '/index.html', { redirect: 'follow' }); if (!r.ok) return console.log('keep-prev-chunks: لا نسخة منشورة (' + r.status + ')');
    const names = [...new Set([...(await r.text()).matchAll(/\/(assets\/chunks\/[si]-[0-9a-f]{10}\.[a-z0-9]+)/g)].map((m) => m[1]))];
    let kept = 0;
    for (const n of names) {
      const f = path.join(dir, n); if (fs.existsSync(f)) continue;
      const x = await fetch(base + '/' + n); if (!x.ok) continue;
      fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(await x.arrayBuffer())); kept++;
    }
    console.log('keep-prev-chunks: أُبقي ' + kept + ' جزءاً من النسخة المنشورة (من ' + names.length + ' مشار إليها)');
  } catch (e) { console.log('keep-prev-chunks: تجاوز (' + (e && e.message) + ')'); }
})();
