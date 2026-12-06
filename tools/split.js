#!/usr/bin/env node
'use strict';
/*
 * أدوات فصل index.html إلى مجلدات ميزات — بلا أي تغيير بالمحتوى النهائي.
 *   المصدر : app/shell.html  (هيكل الصفحة + علامات {{@include مسار}})
 *   المخرج : index.html      (يُولَّد؛ يطابق ما كان يعمل سابقاً بايت ببايت عند الفصل)
 *
 *   node tools/split.js build            يولّد index.html من app/shell.html + الملفات المضمّنة
 *   node tools/split.js check            يتأكد أن index.html الموجود = ناتج البناء (يفشل إن لم يتطابق)
 *   node tools/split.js extract <ملف> <من> <إلى>
 *                                         ينقل الأسطر [من..إلى] من app/shell.html إلى <ملف> ويضع مكانها علامة
 *   node tools/split.js inline <ملف>     يعيد الملف إلى مكانه داخل الهيكل (عكس extract)
 *
 * كل علامة يجب أن تكون وحدها في السطر. لا تعدّل index.html يدوياً: عدّل الملفات ثم شغّل build.
 */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SHELL = path.join(ROOT, 'app', 'shell.html'), OUT = path.join(ROOT, 'index.html');
const MARK = /^\{\{@include ([^\s}]+)\}\}$/;

function build() {
  const shell = fs.readFileSync(SHELL, 'utf8').split('\n');
  const used = [];
  const out = shell.map((line, i) => {
    const m = MARK.exec(line); if (!m) return line;
    const f = path.join(ROOT, m[1]);
    if (!fs.existsSync(f)) throw new Error('ملف مضمَّن مفقود: ' + m[1] + ' (سطر ' + (i + 1) + ')');
    used.push(m[1]); return fs.readFileSync(f, 'utf8');
  });
  return { text: out.join('\n'), used };
}
const cmd = process.argv[2];
if (cmd === 'build') { const { text, used } = build(); fs.writeFileSync(OUT, text); console.log('index.html مبني:', Buffer.byteLength(text), 'بايت من', used.length, 'ملف مضمَّن'); }
else if (cmd === 'check') { const { text } = build(); const cur = fs.readFileSync(OUT, 'utf8'); if (cur !== text) { console.error('index.html لا يطابق ناتج البناء — شغّل: node tools/split.js build'); process.exit(1); } console.log('OK: index.html يطابق ناتج البناء'); }
else if (cmd === 'extract') {
  const [file, from, to] = process.argv.slice(3); const a = +from, b = +to;
  const lines = fs.readFileSync(SHELL, 'utf8').split('\n');
  if (!(a >= 1 && b >= a && b <= lines.length)) throw new Error('نطاق أسطر غير صالح');
  if (lines.slice(a - 1, b).some((l) => MARK.test(l))) throw new Error('النطاق يحوي علامة مضمّنة أصلاً');
  const target = path.join(ROOT, file); if (fs.existsSync(target)) throw new Error('الملف موجود: ' + file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, lines.slice(a - 1, b).join('\n'));
  lines.splice(a - 1, b - a + 1, '{{@include ' + file + '}}');
  fs.writeFileSync(SHELL, lines.join('\n')); console.log('نُقلت الأسطر', a + '-' + b, 'إلى', file);
}
else if (cmd === 'inline') {
  const file = process.argv[3]; const lines = fs.readFileSync(SHELL, 'utf8').split('\n'); const i = lines.indexOf('{{@include ' + file + '}}');
  if (i < 0) throw new Error('لا علامة لهذا الملف'); lines[i] = fs.readFileSync(path.join(ROOT, file), 'utf8'); fs.writeFileSync(SHELL, lines.join('\n')); console.log('أُعيد', file);
}
else { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(cmd ? 1 : 0); }
