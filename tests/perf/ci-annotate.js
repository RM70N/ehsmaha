'use strict';
// يحوّل ناتج regression.js إلى ملاحظات GitHub (تظهر على الـcommit/PR وتُقرأ عبر API دون تنزيل ملفات).
//   node tests/perf/ci-annotate.js perf-result.json <exitCode>
const fs = require('fs'); const file = process.argv[2], code = process.argv[3];
const out = (level, title, msg) => console.log(`::${level} title=${title}::${String(msg).replace(/%/g, '%25').replace(/\r?\n/g, '%0A')}`);
if (!fs.existsSync(file)) { out('error', 'perf', 'لم يُنتج ملف النتائج (exit ' + code + ')'); process.exit(0); }
const r = JSON.parse(fs.readFileSync(file, 'utf8'));
const m = r.metrics || {}, b = (r.base && r.base.metrics) || {};
const keys = Object.keys(m).sort();
const lines = keys.map((k) => k + '=' + m[k] + (b[k] != null ? ' (base ' + b[k] + ')' : ''));
for (let i = 0; i < lines.length; i += 20) out('notice', 'perf-metrics-' + (i / 20 + 1), lines.slice(i, i + 20).join('\n'));
(r.failures || []).slice(0, 8).forEach((f) => out('error', 'perf-regression ' + f.name, f.why));
out('notice', 'perf-exit', 'mode=' + r.mode + ' profile=' + r.profile + ' suite=' + r.suite + ' runs=' + r.runs + ' failures=' + (r.failures || []).length + ' exit=' + code);
