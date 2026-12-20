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
const crypto = require('crypto');
/* تجزئة الناتج (أداء): كتل <script> الكبيرة المضمّنة والصور base64 الكبيرة تُنقل إلى assets/chunks/ بأسماء بتجزئة المحتوى.
   لا تغيير سلوكي: السكربت الخارجي المتزامن ينفَّذ بنفس الترتيب والنطاق العام؛ والصور تُخدَّم من نفس النطاق.
   الفائدة: تخزين مؤقت دائم (اسم يتغير فقط مع المحتوى) وتقليص ما تجلبه المداخل من /index.html. EHS_NO_CHUNKS=1 يعطّلها. */
const CHUNK_DIR = 'assets/chunks', SCRIPT_MIN = 20000, IMG_MIN = 3000;
const h10 = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 10);
const IMG_EXT = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif' };
function chunkify(html) {
  const files = {};
  html = html.replace(/<script>([\s\S]*?)<\/script>/g, (all, body) => {
    if (all.length < SCRIPT_MIN) return all;
    const name = CHUNK_DIR + '/s-' + h10(body) + '.js'; files[name] = body;
    return '<script src="/' + name + '"></script>';
  });
  html = html.replace(/data:(image\/(?:webp|png|jpeg|gif));base64,([A-Za-z0-9+\/=]+)/g, (all, mime, b64) => {
    if (all.length < IMG_MIN) return all;
    const buf = Buffer.from(b64, 'base64'); const name = CHUNK_DIR + '/i-' + h10(buf) + '.' + IMG_EXT[mime]; files[name] = buf;
    return '/' + name;
  });
  return { html, files };
}
// عكس التجزئة (للتحقق فقط): يعيد الكتل والصور إلى مكانها ويجب أن يساوي الناتج المضمَّن حرفياً
function unchunk(html, files) {
  html = html.replace(/<script src="\/(assets\/chunks\/s-[0-9a-f]{10}\.js)"><\/script>/g, (a, n) => '<script>' + files[n].toString('utf8') + '</script>');
  return html.replace(/\/(assets\/chunks\/i-[0-9a-f]{10}\.(webp|png|jpg|gif))/g, (a, n, ext) => 'data:' + Object.keys(IMG_EXT).find((k) => IMG_EXT[k] === ext) + ';base64,' + files[n].toString('base64'));
}

function build() {
  const shell = fs.readFileSync(SHELL, 'utf8').split('\n');
  const used = [];
  const out = shell.map((line, i) => {
    const m = MARK.exec(line); if (!m) return line;
    const f = path.join(ROOT, m[1]);
    if (!fs.existsSync(f)) throw new Error('ملف مضمَّن مفقود: ' + m[1] + ' (سطر ' + (i + 1) + ')');
    used.push(m[1]); return fs.readFileSync(f, 'utf8');
  });
  const inline = out.join('\n');
  if (process.env.EHS_NO_CHUNKS) return { text: inline, inline, used, files: {} };
  const { html, files } = chunkify(inline);
  return { text: html, inline, used, files };
}
function chunkNames() { const d = path.join(ROOT, CHUNK_DIR); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /^[si]-[0-9a-f]{10}\./.test(f)) : []; }
const cmd = process.argv[2];
if (cmd === 'build') {
  const { text, used, files } = build(); fs.writeFileSync(OUT, text);
  const dir = path.join(ROOT, CHUNK_DIR); fs.mkdirSync(dir, { recursive: true });
  const keep = new Set(Object.keys(files).map((n) => path.basename(n)));
  chunkNames().forEach((f) => { if (!keep.has(f)) fs.unlinkSync(path.join(dir, f)); });   // تنظيف الأجزاء القديمة
  Object.entries(files).forEach(([n, c]) => { const f = path.join(ROOT, n); if (!fs.existsSync(f)) fs.writeFileSync(f, c); });
  console.log('index.html مبني:', Buffer.byteLength(text), 'بايت من', used.length, 'ملف مضمَّن +', Object.keys(files).length, 'جزء في', CHUNK_DIR);
}
else if (cmd === 'check') {
  const { text, inline, files } = build(); let bad = 0;
  if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('index.html لا يطابق ناتج البناء — شغّل: node tools/split.js build'); bad = 1; }
  Object.entries(files).forEach(([n, c]) => { const f = path.join(ROOT, n); if (!fs.existsSync(f) || !fs.readFileSync(f).equals(Buffer.from(c))) { console.error('جزء مفقود/مختلف:', n); bad = 1; } });
  const extra = chunkNames().filter((f) => !Object.keys(files).some((n) => path.basename(n) === f)); if (extra.length) { console.error('أجزاء زائدة غير مستخدمة:', extra.length); bad = 1; }
  if (!process.env.EHS_NO_CHUNKS && unchunk(text, Object.fromEntries(Object.entries(files).map(([n, c]) => [n, Buffer.from(c)]))) !== inline) { console.error('التجزئة غير قابلة للعكس (المحتوى تغيّر)'); bad = 1; }
  if (bad) process.exit(1); console.log('OK: index.html وأجزاؤه تطابق ناتج البناء، والتجزئة قابلة للعكس حرفياً');
}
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
