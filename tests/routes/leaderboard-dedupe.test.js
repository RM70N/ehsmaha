'use strict';
// لوحة الفائزين: لا تكرار للأسماء ولا نقص بالفوزات بعد نظام المعرّف الثابت (sid). بيانات مصطنعة؛ قراءة فقط (لا كتابة).
//   node tests/routes/leaderboard-dedupe.test.js [root]
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '../..')), PORT = 8819;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 500) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// بيانات مصطنعة تحاكي المشكلة: نفس الشخص بسجل sid عند ستريمر وبسجل قديم (بيوزر فقط) عند آخر، وتشكيل مختلف للاسم
const DB = {
  strA: { 'fteem_x': { nickname: 'فطيم', sid: 'tiktok#111', wins: 500, games: { 'حرب الدول': 500 } }, 'omar22': { nickname: 'OMAR22', sid: 'tiktok#222', wins: 60 }, 'lia_m': { nickname: 'Lia | M', wins: 90 }, 'solo_k': { nickname: 'Solo K', sid: 'tiktok#333', wins: 40 } },
  strB: { 'fteem_x': { nickname: 'فطيم', wins: 200 }, 'omar22': { nickname: 'OMAR22', wins: 40 }, 'lia_m2': { nickname: 'Lia | M', wins: 90 }, 'fateem_new': { nickname: 'فِطيم', sid: 'tiktok#111', wins: 87 }, 'old_merged': { nickname: 'قديم', wins: 0, mergedInto: 'fteem_x' } },
  strC: { 'tiktok:fteem_x': { nickname: 'فطيم', wins: 100 }, 'other': { nickname: 'Other', wins: 10 } },
};
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch();
  const p = await E.newPage(b, ROOT, PORT, {}); await p.addInitScript((db) => { localStorage.setItem('streamer_games_scores', JSON.stringify(db)); }, DB);
  await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'domcontentloaded' }); await sleep(3500);
  const out = await p.evaluate(() => { const before = localStorage.getItem('streamer_games_scores'); const w0 = window.__fakeLog.filter((x) => x.op !== 'get').length; const all = scoreBuildRanking(null).map(([k, v]) => [v.nickname, v.wins]); const a = scoreBuildRanking('strA').map(([k, v]) => [v.nickname, v.wins]); renderScorePanel(null); const after = localStorage.getItem('streamer_games_scores'); return { all, a, unchanged: before === after, writes: window.__fakeLog.filter((x) => x.op !== 'get').length - w0 }; });
  const m = Object.fromEntries(out.all);
  check('فطيم (3 سجلات + تشكيل مختلف + سجل sid) = صف واحد 887', m['فطيم'] === 887 && out.all.filter(([n]) => /فطيم/.test(n)).length === 1, out.all);
  check('OMAR22 صف واحد = 100', m['OMAR22'] === 100 && out.all.filter(([n]) => n === 'OMAR22').length === 1, out.all);
  check('Lia | M (سجلان بيوزرين مختلفين) صف واحد = 180', m['Lia | M'] === 180, out.all);
  check('أشخاص آخرون لم يتأثروا', m['Solo K'] === 40 && m['Other'] === 10, out.all);
  const total = out.all.reduce((s, [, w]) => s + w, 0); check('مجموع الفوزات المعروضة = المجموع الفعلي بلا نقص (1217) ولا يحسب السجل المدموج', total === 500 + 60 + 90 + 40 + 200 + 40 + 90 + 87 + 100 + 10, total);
  check('لا اسم مكرر بالقائمة', new Set(out.all.map(([n]) => n)).size === out.all.length, out.all);
  check('فلتر ستريمر واحد يعمل ويبقى بنفس منطق الدمج', Object.fromEntries(out.a)['فطيم'] === 500, out.a);
  check('القراءة فقط: لا تغيير بالتخزين ولا كتابة', out.unchanged && out.writes === 0, out);
  const page = await p.evaluate(() => { show('leaderboard'); const names = [...document.querySelectorAll('#lb-podium .lb-pod-name, #lb-list .lb-row-name')].map((e) => e.textContent); return { names, dup: names.length - new Set(names).size }; });
  check('صفحة لوحة الفائزين نفسها بلا أسماء مكررة', page.dup === 0 && page.names.length >= 4, page);
  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
