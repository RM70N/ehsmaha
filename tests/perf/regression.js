'use strict';
/*
 * نظام منع تراجع الأداء (الإصدار 2).
 *
 *   node tests/perf/regression.js <deploy_dir> [--profile low|mid|desktop|ci] [--suite smoke|full]
 *                                 [--runs 3] [--retry 1] [--base <deploy_dir_of_base>] [--out result.json]
 *
 * وضعان:
 *  1) مطلق (الافتراضي): الوسيط من --runs تشغيلات لكل مقياس يُقارَن بعتبات perf-thresholds.json للملف الشخصي (profile).
 *  2) نسبي (--base): نفس المقاييس تُشغَّل على نسخة الأساس والنسخة الجديدة بالتناوب (ABAB) على نفس الجهاز،
 *     ويُعدّ التراجع فقط إن زادت القيمة عن ratio × الأساس وبفارق مطلق أكبر من minDelta. هذا يمتص تذبذب سرعة الأجهزة.
 * التعامل مع التذبذب: وسيط N تشغيلات + إعادة محاولة تلقائية للمقاييس الفاشلة (--retry) قبل اعتبارها تراجعاً.
 * ملاحظة: القياس على Chromium بدون GPU مع تقليل المعالج — الأرقام نسبية؛ الحدود الأدنى لـ LCP/INP/CLS «أهداف» تُقاس وتُسجَّل لا بوابات إلا ما كُتب في max.
 * الألعاب (suite=full/smoke) تحتاج الجسر الوهمي المحلي: bash tests/bridge/servers.sh start
 */
const path = require('path'); const fs = require('fs'); const zlib = require('zlib'); const { spawnSync } = require('child_process');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d; };
const DIR = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '_site');
const PROFILE = arg('profile', 'ci'), SUITE = arg('suite', 'smoke'), RUNS = +arg('runs', 3), RETRY = +arg('retry', 1), BASE = arg('base', null), OUT = arg('out', null);
const TH = JSON.parse(fs.readFileSync(path.join(__dirname, 'perf-thresholds.json'), 'utf8'));
const prof = TH.profiles[PROFILE === 'ci' ? TH.ciProfile : PROFILE]; if (!prof) throw new Error('ملف شخصي غير معروف: ' + PROFILE);
const RATE = prof.cpuRate; const here = (f) => path.join(__dirname, f);
const median = (a) => { const s = a.filter((x) => typeof x === 'number').sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };

function runJson(script, dir, args, env) {
  // تعليق المتصفح على المشغّلات المشتركة: نسجّل السبب ونعيد المحاولة مرة واحدة ظاهرة في السجل، ثم نفشل
  for (let attempt = 1; ; attempt++) {
    const t0 = Date.now();
    const r = spawnSync('node', [here(script), dir, ...args, '--json'], { encoding: 'utf8', timeout: 400000, env: Object.assign({}, process.env, env || {}) });
    const out = (r.stdout || '').replace(/\n\s*/g, ''); const m = out.match(/\{.*\}\s*$/); const secs = Math.round((Date.now() - t0) / 1000);
    console.error('[bench] ' + script + ' ' + dir + ' ' + secs + 's');
    if (m) return JSON.parse(m[0]);
    const why = script + ' لم يُنتج JSON (' + dir + '، ' + secs + 'ث، status=' + r.status + ' signal=' + r.signal + (r.error ? ' ' + r.error.code : '') + '): ' + (r.stderr || out).slice(-300);
    if (attempt >= 2) throw new Error(why);
    console.log('::warning title=perf-bench-retry::' + why.replace(/\r?\n/g, ' '));
  }
}
/* سجل المقاييس: كل مولّد يُرجع { اسم: قيمة } */
const GEN = {
  wheel: (d) => { const r = runJson('cw-wheel.bench.js', d, ['84', String(RATE)]); return { 'wheel.p95': r.p95, 'wheel.p99': r.p99, 'wheel.over100': r.over100, 'wheel.rebuilds': r.rebuilds, 'wheel.blankVisibleRowFrames': r.blankVisibleRowFrames, 'wheel.errors': r.errors, 'wheel.centerMismatch': r.centerMatchesPick ? 0 : 1 }; },
  grid: (d) => { const r = runJson('cw-grid.bench.js', d, ['85', '40', String(RATE)]); return { 'grid.elimCallMsAvg': r.elimCallMsAvg, 'grid.layoutsPerElim': r.layoutsPerElim, 'grid.frameP99': r.frameP99, 'grid.errors': r.errors }; },
  chat: (d) => { const r = runJson('chat-burst.bench.js', d, ['80', '400', String(RATE)]); return { 'chat.joinSyncMs': r.join.syncMs, 'chat.chatSyncMs': r.chat.syncMs, 'chat.chatItemsInDom': r.chat.chatItemsInDom }; },
  nav: (d) => { const r = runJson('nav-load.bench.js', d, [String(RATE)], { EHS_GZIP: '1' }); return { 'nav.nextFrameP95': r.nextFrameP95, 'nav.loadWallMs': r.loadWallMs, 'nav.lcpMs': r.lcp, 'nav.cls': r.cls, 'nav.inpMs': r.inp, 'nav.errors': r.errors }; },
  games: (d) => { const tags = SUITE === 'full' ? null : (TH.smokeGames || []); const idx = require('../bridge/games').map((g, i) => [g.tag, i + 1]); const out = {};
    const run = (from, to) => { const r = spawnSync('node', [here('game-cycle.bench.js'), String(prof.participants || 30), String(RATE), String(from), String(to)], { encoding: 'utf8', timeout: 600000, env: Object.assign({}, process.env, { SITE_ROOT: d }) }); const m = (r.stdout || '').match(/\{[\s\S]*\}\s*$/); if (!m) throw new Error('game-cycle لم يُنتج JSON: ' + (r.stderr || '').slice(-300)); return JSON.parse(m[0]); };
    const set = tags ? idx.filter(([t]) => tags.includes(t)) : idx;
    for (const [tag, i] of set) { const r = run(i, i).results[0]; if (!r || r.error) { out['game.' + tag + '.error'] = 1; continue; } const P = r.phases; out['game.' + tag + '.join.p95'] = P.join.p95; out['game.' + tag + '.round.max'] = P.round.max; out['game.' + tag + '.play.p95'] = P.play.p95; out['game.' + tag + '.exit.max'] = P.exit.max; out['game.' + tag + '.heapGrowthMB'] = +(r.heap1 - r.heap0).toFixed(1); out['game.' + tag + '.error'] = (r.pageErrors || []).length; }
    return out; },
};
function staticBudgets(dir) {
  const idx = fs.readFileSync(path.join(dir, 'index.html')); const html = idx.toString('utf8'); let js = 0;
  for (const m of html.matchAll(/<script[^>]*\ssrc="(\/[^"?]+)[^"]*"/g)) { const f = path.join(dir, m[1]); if (fs.existsSync(f)) js += zlib.gzipSync(fs.readFileSync(f), { level: 6 }).length; }
  return { 'static.indexHtmlGzKB': Math.round(zlib.gzipSync(idx, { level: 6 }).length / 1024), 'static.scriptsGzKB': Math.round(js / 1024), 'static.indexHtmlRawKB': Math.round(idx.length / 1024), 'static.scriptTags': (html.match(/<script\b/g) || []).length };
}
function measure(dir, which) { const all = {}; for (const w of which) Object.assign(all, GEN[w](dir)); return all; }
function medianRuns(dir, which, runs) { const acc = {}; for (let i = 0; i < runs; i++) { const m = measure(dir, which); for (const [k, v] of Object.entries(m)) (acc[k] = acc[k] || []).push(v); } const o = {}; for (const [k, v] of Object.entries(acc)) o[k] = median(v); return { med: o, raw: acc }; }

// مقياس يتعطّل على نسخة الأساس وحدها (مثلاً أبطأ من المهلة) لا يُسقط الفحص ولا يُتجاهل: تحذير ظاهر + تُحاسَب النسخة الجديدة عليه بالعتبة المطلقة.
// تعطّله على النسخة الجديدة يبقى فشلاً.
const baseBroken = new Set();
function medianBase(dir, which, runs) {
  const o = { med: {}, raw: {} };
  for (const w of which) {
    if (baseBroken.has(w)) continue;
    try { const r = medianRuns(dir, [w], runs); Object.assign(o.med, r.med); Object.assign(o.raw, r.raw); }
    catch (e) { baseBroken.add(w); console.log('::warning title=perf-base-unmeasurable::' + w + ' تعذّر قياسه على الأساس، يُطبَّق الحد المطلق: ' + String(e.message).replace(/\r?\n/g, ' ').slice(0, 300)); }
  }
  return o;
}
const genOf = (k) => { const g = k.split('.')[0]; return g === 'game' ? 'games' : g; };

const WHICH = ['wheel', 'grid', 'chat', 'nav'].concat(SUITE === 'none' ? [] : ['games']);
const result = { at: new Date().toISOString(), profile: PROFILE, cpuRate: RATE, suite: SUITE, runs: RUNS, mode: BASE ? 'relative' : 'absolute', failures: [], metrics: {}, raw: {}, targets: {} };
const statics = staticBudgets(DIR); Object.assign(result.metrics, statics);
let bad = 0; const fail = (name, v, why) => { bad++; result.failures.push({ name, value: v, why }); console.log('FAIL  ' + name.padEnd(36) + String(v).padStart(10) + '  ' + why); };
const ok = (name, v, why) => console.log('PASS  ' + name.padEnd(36) + String(v).padStart(10) + '  ' + why);
const gateOf = (name) => { if (prof.max[name] != null) return prof.max[name]; const m = name.match(/^game\.([^.]+)\.(.+)$/); if (m) return (prof.gameMax && prof.gameMax[m[1]] && prof.gameMax[m[1]][m[2]] != null) ? prof.gameMax[m[1]][m[2]] : (prof.gameDefault || {})[m[2]]; return undefined; };

(function main() {
  // الميزانيات الثابتة (حتمية، بلا تذبذب)
  for (const [k, max] of Object.entries(TH.budgets)) { const v = statics[k]; if (v == null) continue; (v <= max) ? ok(k, v, '≤ ' + max) : fail(k, v, 'تجاوز الميزانية ' + max); }
  let cur = medianRuns(DIR, WHICH, RUNS); let base = null;
  if (BASE) { base = medianBase(path.resolve(BASE), WHICH, RUNS); }
  const evaluate = (c, b) => { const fails = []; for (const [k, v] of Object.entries(c.med)) {
    if (v == null) continue;
    if (b && !baseBroken.has(genOf(k))) { const bv = b.med[k]; if (bv == null) continue; const rel = TH.relative; const isErr = /errors$|\.error$|Mismatch$/.test(k); if (isErr) { if (v > bv) fails.push([k, v, 'أخطاء أكثر من الأساس (' + bv + ')']); continue; }
      const minD = (rel.minDelta && rel.minDelta[k.split('.')[0]]) || rel.minDeltaDefault; if (v > bv * rel.ratio && v - bv > minD) fails.push([k, v, 'تراجع نسبي: ' + v + ' مقابل الأساس ' + bv + ' (×' + (v / (bv || 1)).toFixed(2) + ' > ' + rel.ratio + ')']); }
    else { const g = gateOf(k); if (g != null && v > g) fails.push([k, v, 'تجاوز العتبة ' + g]); } } return fails; };
  let fails = evaluate(cur, base);
  for (let attempt = 1; fails.length && attempt <= RETRY; attempt++) {  // إعادة محاولة تلقائية للمقاييس الفاشلة فقط قبل اعتبارها تراجعاً
    console.log('إعادة محاولة ' + attempt + ' لـ ' + fails.length + ' مقياس فاشل (تذبذب بيئة القياس)');
    const names = new Set(fails.map((f) => f[0].split('.')[0])); const which = WHICH.filter((w) => names.has(w === 'games' ? 'game' : w));
    const again = medianRuns(DIR, which, RUNS); const againBase = base ? medianBase(path.resolve(BASE), which, RUNS) : null;
    for (const [k, v] of Object.entries(again.med)) { cur.raw[k] = (cur.raw[k] || []).concat(again.raw[k]); cur.med[k] = median(cur.raw[k]); }
    if (againBase) for (const [k, v] of Object.entries(againBase.med)) { base.raw[k] = (base.raw[k] || []).concat(againBase.raw[k]); base.med[k] = median(base.raw[k]); }
    fails = evaluate(cur, base);
  }
  Object.assign(result.metrics, cur.med); result.raw = cur.raw; if (base) result.base = { metrics: base.med, raw: base.raw, unmeasured: [...baseBroken] };
  const failNames = new Set(fails.map((f) => f[0]));
  for (const [k, v] of Object.entries(cur.med)) if (!failNames.has(k)) { const g = BASE && !baseBroken.has(genOf(k)) ? null : gateOf(k); if (g != null) ok(k, v, '≤ ' + g); else if (BASE && base && base.med[k] != null) ok(k, v, 'الأساس ' + base.med[k]); }
  fails.forEach(([k, v, why]) => fail(k, v, why));
  // الأهداف (Web Vitals…) تُسجَّل وتُقارَن بصراحة لكنها لا تُسقط البناء إلا إن وُضعت في max
  for (const [k, t] of Object.entries(TH.targets)) { const v = cur.med[k]; if (v == null) continue; const met = v <= t; result.targets[k] = { value: v, target: t, met }; console.log((met ? 'TARGET-MET   ' : 'TARGET-MISS  ') + k.padEnd(30) + String(v).padStart(8) + '  (الهدف ≤ ' + t + ' — مقاس بـ ' + RATE + '× بلا GPU)'); }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
  fs.writeFileSync(here('last-run.json'), JSON.stringify(result, null, 1));
  console.log(bad ? '\n' + bad + ' مقياس تراجع' : '\nكل المقاييس ضمن الحدود');
  process.exit(bad ? 1 : 0);
})();
