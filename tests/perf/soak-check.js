'use strict';
// يقرأ ناتج soak.bench.js ويفشل إن ظهر تسرّب: ميل heap/DOM/مؤقتات/مستمعين موجب بعد فترة الإحماء، أو أخطاء صفحة.
//   node tests/perf/soak-check.js soak-result.json
const r = JSON.parse(require('fs').readFileSync(process.argv[2] || '/tmp/soak-out.json', 'utf8')); const TH = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'perf-thresholds.json'), 'utf8')).soak;
let bad = 0; const chk = (name, v, max) => { const okk = v <= max; if (!okk) bad++; console.log((okk ? 'PASS  ' : 'FAIL  ') + name.padEnd(28) + String(v).padStart(9) + '  (الحد ' + max + ')'); };
console.log('دورات:', r.cycles, ' دقائق:', r.minutes, ' heap: ' + r.firstHeap + ' → ' + r.lastHeap + ' MB');
chk('slope.heapMB/cycle', r.slopePerCycle.heapMB, TH.heapMBPerCycle); chk('slope.nodes/cycle', r.slopePerCycle.nodes, TH.nodesPerCycle); chk('slope.timers/cycle', r.slopePerCycle.timers, TH.timersPerCycle);
chk('slope.evListeners/cycle', r.slopePerCycle.evListeners, TH.listenersPerCycle); chk('slope.iframes/cycle', r.slopePerCycle.iframes, TH.iframesPerCycle); chk('slope.canvas/cycle', r.slopePerCycle.canvas, TH.canvasPerCycle); chk('pageErrors', r.pageErrors, 0);
process.exit(bad ? 1 : 0);
