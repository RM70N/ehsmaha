'use strict';
// يحوّل مخرجات القياس الخام إلى جداول Markdown للتقارير (حتى تكون الأرقام قابلة لإعادة الإنتاج من الملفات الخام).
//   node tests/perf/make-tables.js games <before.jsonl> <after.jsonl>
const fs = require('fs');
const readL = (f) => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
if (process.argv[2] === 'games') {
  const B = readL(process.argv[3]), A = readL(process.argv[4]); const by = (arr) => Object.fromEntries(arr.map((r) => [r.tag, r]));
  const b = by(B), a = by(A); const g = (r, ph, k) => r && r.phases && r.phases[ph] && r.phases[ph][k] != null ? r.phases[ph][k] : '—';
  const fps = (r, ph) => { const x = r && r.phases && r.phases[ph]; return x && x.avg ? (1000 / x.avg).toFixed(0) : '—'; };
  console.log('| اللعبة | مرحلة | FPS (متوسط) قبل ← بعد | Frame avg ms | p95 ms | p99 ms | أقصى ms | إطارات >50ms | heap MB (قبل→بعد الدورة) |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const r of A) for (const ph of ['join', 'round', 'play', 'exit']) {
    const o = b[r.tag]; const cell = (k) => (o ? g(o, ph, k) : 'لم يُقس') + ' ← ' + g(r, ph, k);
    console.log('| ' + (ph === 'join' ? '`' + r.tag + '`' : '') + ' | ' + ph + ' | ' + (o ? fps(o, ph) : '—') + ' ← ' + fps(r, ph) + ' | ' + cell('avg') + ' | ' + cell('p95') + ' | ' + cell('p99') + ' | ' + cell('max') + ' | ' + cell('over50') + ' | ' + (ph === 'join' ? (o ? o.heap0 + '→' + o.heap1 : 'لم يُقس') + ' ← ' + r.heap0 + '→' + r.heap1 : '') + ' |');
  }
}
