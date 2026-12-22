'use strict';
// تغطية JavaScript عند فتح الموقع: كم بايت من كل سكربت نُفِّذ فعلاً (على مستوى الدالة) خلال التحميل + 6 ثوانٍ خمول.
// يُستخدم لتحديد ما يمكن تأجيله بأمان (ما لم يُستدعَ إطلاقاً قبل تفاعل المستخدم).
//   node tests/perf/coverage.bench.js <deploy_dir> [--json]
const path = require('path'); const E = require('../routes/env'); const fs = require('fs');
const ROOT = path.resolve(process.argv[2] || '_site'), PORT = 9300 + Math.floor(Math.random() * 40); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const p = await E.newPage(b, ROOT, PORT, { viewport: { width: 1280, height: 800 } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.startPreciseCoverage', { callCount: false, detailed: false });
  await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' }); await sleep(6000);
  const { result } = await cdp.send('Profiler.takePreciseCoverage'); await cdp.send('Profiler.stopPreciseCoverage');
  const rows = []; for (const s of result) { if (!/localhost/.test(s.url)) continue; const rel = s.url.replace(/^.*localhost:\d+/, '').split('?')[0]; const f = path.join(ROOT, rel); if (!fs.existsSync(f) || !/\.js$/.test(f)) continue; const size = fs.statSync(f).size;
    const used = new Uint8Array(size); const all = []; for (const fn of s.functions) for (const r of fn.ranges) all.push(r); all.sort((a, c) => a.startOffset - c.startOffset || c.endOffset - a.endOffset); for (const r of all) { const v = r.count > 0 ? 1 : 0; for (let i = r.startOffset; i < Math.min(r.endOffset, size); i++) used[i] = v; } /* الأب أولاً ثم الأبناء يتجاوزونه: أعمق نطاق يحسم */ let u = 0; for (let i = 0; i < size; i++) u += used[i];
    rows.push({ file: rel, kb: Math.round(size / 1024), usedPct: Math.round(100 * u / size) }); }
  rows.sort((a, b) => b.kb - a.kb); const tot = rows.reduce((a, r) => a + r.kb, 0), usedKb = rows.reduce((a, r) => a + r.kb * r.usedPct / 100, 0);
  if (process.argv.includes('--json')) console.log(JSON.stringify({ totalKB: tot, usedKB: Math.round(usedKb), rows })); else { console.log('total JS KB', tot, 'executed ~KB', Math.round(usedKb), '(' + Math.round(100 * usedKb / tot) + '%)'); rows.slice(0, 25).forEach((r) => console.log(String(r.kb).padStart(6) + 'KB ' + String(r.usedPct).padStart(3) + '%  ' + r.file)); }
  await b.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
