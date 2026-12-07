#!/usr/bin/env node
'use strict';
/* ينقل ماركب (markup) الصفحة الرئيسية لكل مسار في السجل من app/shell.html إلى <مجلد>/<اسم>.html بدون أي تغيير بالمحتوى.
 * يتحقق عدّاد div أن النطاق صفحة كاملة، ثم يُشغَّل tools/split.js check للتأكد من مطابقة index.html بايت ببايت. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const { ROUTES } = require(path.join(ROOT, 'shared', 'routes.js'));
const lines = fs.readFileSync(path.join(ROOT, 'app', 'shell.html'), 'utf8').split('\n');
const jobs = [], skipped = [];
for (const r of ROUTES) {
  if (!r.page) continue;
  const idx = lines.findIndex((l) => l.indexOf('id="pg-' + r.page + '"') >= 0 && /^<div\b/.test(l));
  if (idx < 0) { skipped.push(r.key + ' (إما مضمَّنة أصلاً أو لم تُوجد)'); continue; }
  let depth = 0, end = -1;
  for (let i = idx; i < lines.length; i++) {
    const o = (lines[i].match(/<div\b/g) || []).length, c = (lines[i].match(/<\/div>/g) || []).length;
    depth += o - c;
    if (depth === 0) { end = i; break; }
    if (depth < 0 || /^<script|^<style/.test(lines[i])) break;
  }
  if (end < 0) { skipped.push(r.key + ' (عدّاد div لم يغلق)'); continue; }
  jobs.push({ r, a: idx + 1, b: end + 1 });
}
jobs.sort((x, y) => y.a - x.a);
for (let i = 1; i < jobs.length; i++) if (jobs[i - 1].a <= jobs[i].b) { console.error('تداخل:', jobs[i].r.key); process.exit(1); }
for (const j of jobs) {
  const folder = j.r.path.replace(/^\//, ''), base = path.basename(folder);
  cp.execFileSync('node', ['tools/split.js', 'extract', folder + '/' + base + '.html', String(j.a), String(j.b)], { cwd: ROOT, stdio: 'pipe' });
}
console.log('نُقل', jobs.length, 'ماركب صفحة؛ تخطّي:', skipped.join(' | ') || 'لا شيء');
