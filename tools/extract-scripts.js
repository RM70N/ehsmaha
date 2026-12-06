#!/usr/bin/env node
'use strict';
/* ينقل منطق كل لعبة/صفحة (كتلة <script> المستقلة التي تعرّف دالة فتحها) إلى <مجلد>/<اسم>.js فقط إن كانت الكتلة
 * خاصة بمسار واحد (لا النواة المشتركة). لا تغيير بالمحتوى؛ يُتحقق بـ tools/split.js check. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const { ROUTES } = require(path.join(ROOT, 'shared', 'routes.js'));
const lines = fs.readFileSync(path.join(ROOT, 'app', 'shell.html'), 'utf8').split('\n');
const blocks = [];
for (let i = 0; i < lines.length; i++) if (lines[i] === '<script>') { let j = i + 1; while (j < lines.length && lines[j] !== '</script>') j++; blocks.push({ a: i + 2, b: j, text: lines.slice(i + 1, j).join('\n') }); i = j; }
const owner = new Map();
for (const r of ROUTES) {
  if (!r.open) continue;
  const re = new RegExp('(^|\\n)\\s*(async\\s+)?function\\s+' + r.open + '\\s*\\(');
  const hits = blocks.filter((b) => re.test(b.text));
  if (hits.length !== 1) continue;
  if (!owner.has(hits[0])) owner.set(hits[0], []);
  owner.get(hits[0]).push(r);
}
const jobs = [], shared = [];
for (const [b, rs] of owner) { if (rs.length === 1 && b.b - b.a + 1 > 1 && b.text.length < 900000) jobs.push({ b, r: rs[0] }); else shared.push(rs.map((r) => r.key).join('+') + ' [' + b.a + '-' + b.b + ']'); }
jobs.sort((x, y) => y.b.a - x.b.a);
for (const j of jobs) {
  const folder = j.r.path.replace(/^\//, ''), base = path.basename(folder);
  cp.execFileSync('node', ['tools/split.js', 'extract', folder + '/' + base + '.js', String(j.b.a), String(j.b.b)], { cwd: ROOT, stdio: 'pipe' });
}
console.log('نُقل منطق', jobs.length, 'مسار؛ كتل مشتركة/نواة بقيت داخل الهيكل:', shared.join(' | ') || 'لا شيء');
