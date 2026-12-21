'use strict';
// نظام منع تراجع الأداء: يشغّل قياسات حرب الدول (القرعة + شبكة الإقصاء + دفعة الشات) ويقارنها بعتبات perf-thresholds.json.
//   node tests/perf/regression.js [deploy_dir=_site] [--update-baseline]
// يخرج بالرمز 1 إذا تجاوز أي مقياس عتبته. القياس على Chromium بدون GPU مع تقليل المعالج 4× — الأرقام نسبية لا مطلقة.
const path = require('path'); const fs = require('fs'); const { spawnSync } = require('child_process');
const dir = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '_site');
const th = JSON.parse(fs.readFileSync(path.join(__dirname, 'perf-thresholds.json'), 'utf8'));
function run(script, args) {
  const r = spawnSync('node', [path.join(__dirname, script), dir, ...args, '--json'], { encoding: 'utf8', timeout: 170000 });
  const out = (r.stdout || '').replace(/\n\s*/g, ''); const m = out.match(/\{.*\}\s*$/);
  if (!m) throw new Error(script + ' لم يُنتج JSON: ' + (r.stderr || out).slice(-300));
  return JSON.parse(m[0]);
}
const results = { wheel: run('cw-wheel.bench.js', ['84', '4']), grid: run('cw-grid.bench.js', ['85', '40', '4']), chat: run('chat-burst.bench.js', ['80', '400', '4']), nav: run('nav-load.bench.js', ['4']) };
const flat = {
  'wheel.p95': results.wheel.p95, 'wheel.p99': results.wheel.p99, 'wheel.over100': results.wheel.over100, 'wheel.rebuilds': results.wheel.rebuilds,
  'wheel.blankVisibleRowFrames': results.wheel.blankVisibleRowFrames, 'wheel.errors': results.wheel.errors,
  'grid.elimCallMsAvg': results.grid.elimCallMsAvg, 'grid.layoutsPerElim': results.grid.layoutsPerElim, 'grid.frameP99': results.grid.frameP99, 'grid.errors': results.grid.errors,
  'chat.joinSyncMs': results.chat.join.syncMs, 'chat.chatSyncMs': results.chat.chat.syncMs, 'chat.chatItemsInDom': results.chat.chat.chatItemsInDom,
  'nav.nextFrameP95': results.nav.nextFrameP95, 'nav.loadWallMs': results.nav.loadWallMs, 'nav.errors': results.nav.errors,
};
let bad = 0;
for (const [k, max] of Object.entries(th.max)) {
  const v = flat[k]; const ok = typeof v === 'number' && v <= max; if (!ok) bad++;
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + k.padEnd(30) + String(v).padStart(10) + '  (الحد الأقصى ' + max + ')');
}
if (results.wheel.centerMatchesPick !== true) { bad++; console.log('FAIL  wheel.centerMatchesPick (الفائز المعروض ≠ المختار)'); }
else console.log('PASS  wheel.centerMatchesPick');
if (process.argv.includes('--update-baseline')) fs.writeFileSync(path.join(__dirname, 'last-run.json'), JSON.stringify({ at: new Date().toISOString(), flat }, null, 2));
console.log(bad ? '\n' + bad + ' مقياس تجاوز العتبة' : '\nكل المقاييس ضمن العتبات');
process.exit(bad ? 1 : 0);
