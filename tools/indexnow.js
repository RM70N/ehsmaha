#!/usr/bin/env node
'use strict';
/* IndexNow: يُبلغ Bing وYandex وغيرهما (ومن يشاركهم) بالروابط المحدَّثة فور النشر. Google لا يدعم IndexNow (استخدم Search Console).
 *   node tools/indexnow.js            ← عرض ما سيُرسل فقط (لا شبكة)
 *   node tools/indexnow.js --submit   ← إرسال فعلي (بعد النشر وبعد أن يكون ملف المفتاح متاحاً على النطاق)
 * الروابط من sitemap.xml نفسه فلا تتعارض مع الخريطة. */
const fs = require('fs'), path = require('path'), https = require('https');
const ROOT = path.resolve(__dirname, '..');
const SEO = require(path.join(ROOT, 'shared', 'seo.js'));
const keyFile = fs.readdirSync(ROOT).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) { console.error('لا يوجد ملف مفتاح IndexNow في الجذر (شغّل: node tools/build-routes.js)'); process.exit(1); }
const key = fs.readFileSync(path.join(ROOT, keyFile), 'utf8').trim();
if (key !== keyFile.replace('.txt', '')) { console.error('محتوى ملف المفتاح لا يطابق اسمه'); process.exit(1); }
const host = SEO.SITE.replace(/^https:\/\//, '');
const urlList = [...fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!urlList.length || urlList.length > 10000) { console.error('عدد الروابط غير صالح: ' + urlList.length); process.exit(1); }
const body = JSON.stringify({ host, key, keyLocation: SEO.SITE + '/' + keyFile, urlList });
if (!process.argv.includes('--submit')) { console.log('وضع العرض: سيُرسل ' + urlList.length + ' رابطاً إلى api.indexnow.org\nkeyLocation: ' + SEO.SITE + '/' + keyFile); process.exit(0); }
const req = https.request('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) } }, (res) => {
  res.resume(); res.on('end', () => {
    // 200/202 = مقبول. 422/403 = مفتاح لا يطابق الملف المنشور (انتظر اكتمال النشر وأعد المحاولة).
    console.log('IndexNow HTTP ' + res.statusCode); process.exit(res.statusCode === 200 || res.statusCode === 202 ? 0 : 1);
  });
});
req.on('error', (e) => { console.error('فشل الإرسال: ' + e.message); process.exit(1); });
req.setTimeout(20000, () => { req.destroy(new Error('timeout')); });
req.end(body);
