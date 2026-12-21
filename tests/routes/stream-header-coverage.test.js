'use strict';
// كل صفحة لعبة ستريمر (فيها أزرار الرئيسية/طرد/ريست بالنمط القديم) لازم تكون في قائمة الهيدر الموحّد (ehsmaha-stream-header-glue.js).
//   node tests/routes/stream-header-coverage.test.js
const fs = require('fs'), path = require('path'); const R = path.resolve(__dirname, '../..');
const glue = fs.readFileSync(R + '/ehsmaha-stream-header-glue.js', 'utf8');
const GAMES = new Set(glue.match(/var GAMES = \(([\s\S]*?)\)\.split/)[1].replace(/['+\s]+/g, ' ').trim().split(' '));
const srcs = ['app/shell.html', 'new-streamer-games/games.html'].map((f) => fs.readFileSync(R + '/' + f, 'utf8')).join('\n');
const found = new Set();
const re = /<div[^>]*id="pg-([a-z0-9-]+)"[^>]*>/g; let m;
while ((m = re.exec(srcs))) { const chunk = srcs.slice(m.index, m.index + 2500); if (/class="[^"]*btn-kick|class="[^"]*btn-reset/.test(chunk) && !/-winner$|^setup|^wordle/.test(m[1])) found.add(m[1]); }
const missing = [...found].filter((x) => !GAMES.has(x));
let ok = missing.length === 0;
console.log((ok ? 'PASS ' : 'FAIL ') + 'كل صفحات ألعاب الستريمر (' + found.size + ' صفحة بأزرار طرد/ريست) مغطاة بالهيدر الموحّد', missing);
['lastcard', 'spot', 'notwin'].forEach((g) => { const k = GAMES.has(g); ok = ok && k; console.log((k ? 'PASS ' : 'FAIL ') + g + ' في قائمة الهيدر'); });
process.exit(ok ? 0 : 1);
