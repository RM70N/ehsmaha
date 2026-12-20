#!/usr/bin/env node
'use strict';
/* ينسخ مداخل المسارات فقط (<مسار>/index.html) إلى مجلد الهدف. لا ينسخ ملفات المصدر (js/css/html الميزة).
 *   node tools/assemble-routes.js <مجلد_الهدف> */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const dest = process.argv[2];
if (!dest) { console.error('الاستخدام: node tools/assemble-routes.js <dest>'); process.exit(2); }
const { ROUTES } = require(path.join(ROOT, 'shared', 'routes.js'));
const dirs = cp.execFileSync('node', [path.join(__dirname, 'build-routes.js'), '--list'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
let n = 0;
for (const d of dirs) {
  const from = path.join(ROOT, d, 'index.html');
  if (!fs.existsSync(from)) { console.error('مدخل مفقود:', d); process.exit(1); }
  fs.mkdirSync(path.join(dest, d), { recursive: true });
  fs.copyFileSync(from, path.join(dest, d, 'index.html')); n++;
}
// ملفات إضافية لمسارات تحتاجها وقت التشغيل (مثل بيانات الأعلام)
ROUTES.forEach((r) => (r.assets || []).forEach((a) => {
  const d = r.path.replace(/^\//, ''), from = path.join(ROOT, d, a);
  if (!fs.existsSync(from)) { console.error('ملف مسار مفقود:', d + '/' + a); process.exit(1); }
  fs.copyFileSync(from, path.join(dest, d, a));
}));
// ملفات ثابتة مشتركة وصفحات مستقلة غير مولَّدة من السجل (خطوط التصميم الجديد، وألعاب الجمعات الثلاث المعزولة)
const ROOT_GEN = cp.execFileSync('node', [path.join(__dirname, 'build-routes.js'), '--root-list'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);   // robots/sitemap/llms + مفتاح IndexNow + ملفات إثبات الملكية إن وُجدت
const STATIC = ROOT_GEN.concat(['og-image.png', 'shared/eh-fonts.css', 'auth/auth-art.js', 'home/home-art.js', 'home/library-plus.js', 'leaderboard/leaderboard.css', 'leaderboard/rankings-core.js', 'leaderboard/rankings.js', 'insights', 'achievements', 'playlist', 'support', 'shared/achievements.js', 'shared/game-meta.js', 'game-fusion/engine.js', 'game-fusion/worlds.js', 'game-fusion/renderers.js', 'game-fusion/fusion-art.js', 'game-fusion/fusion.js', 'party-plus', 'objects-on-trial', 'reverse-story', 'who-wrote-the-script']);
STATIC.forEach((f) => {
  const from = path.join(ROOT, f);
  if (!fs.existsSync(from)) { console.error('ملف ثابت مفقود:', f); process.exit(1); }
  fs.mkdirSync(path.dirname(path.join(dest, f)), { recursive: true });
  fs.cpSync(from, path.join(dest, f), { recursive: true });
});
fs.writeFileSync(path.join(dest, 'version.json'), JSON.stringify({ v: process.env.GITHUB_SHA || String(Date.now()) }));   // معرّف النسخة المنشورة لفحص التحديث التلقائي
console.log('نُسخ ' + n + ' مدخل مسار إلى ' + dest);
