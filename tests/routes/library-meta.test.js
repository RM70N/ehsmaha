'use strict';
/* يتحقق أن shared/game-meta.js صادق: كل رقم/منصة/بعد يطابق شيفرة اللعبة الفعلية، وكل لعبة في السجل لها بيانات.
 *   node tests/routes/library-meta.test.js */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const M = require(path.join(ROOT, 'shared/game-meta.js'));
const src = require('../lib/index-source.js')(ROOT);
const home = fs.readFileSync(path.join(ROOT, 'home/home.html'), 'utf8');
let pass = 0, fail = 0; const ok = (n, c, x) => { c ? pass++ : (fail++, console.log('FAIL ' + n + (x ? ' — ' + x : ''))); if (c) console.log('PASS ' + n); };

// 1) تغطية السجل
const cards = {}; const re = /<div class="gcard"([^>]*)>([\s\S]*?)(?=<div class="gcard"|<!-- END)/g; let m;
while ((m = re.exec(home))) { const t = (m[1].match(/data-tag="([^"]+)"/) || [])[1]; cards[t] = (m[1] + m[2]); }
const regTags = Object.keys(cards).sort(), metaTags = Object.keys(M.GAMES).sort();
ok('كل لعبة في السجل لها بيانات (' + regTags.length + ')', regTags.every((t) => M.GAMES[t]), regTags.filter((t) => !M.GAMES[t]).join(','));
ok('لا بيانات للعبة غير موجودة بالسجل', metaTags.every((t) => cards[t]), metaTags.filter((t) => !cards[t]).join(','));
// 2) سلامة الحقول
ok('التصنيفات ضمن المعروف', metaTags.every((t) => (M.GAMES[t].tags || []).length >= 1 && M.GAMES[t].tags.every((x) => M.TAGS[x])));
ok('الافتراضي ضمن الحدود', metaTags.every((t) => { const p = M.GAMES[t].players; return !p || (p.min <= p.max && (p.def == null || (p.def >= p.min && p.def <= p.max))); }));
// 3) مطابقة الأرقام للمصدر
const inp = (id) => { const x = src.match(new RegExp('<input[^>]*id="' + id + '"[^>]*>')); return x ? { min: +(x[0].match(/min="(\d+)"/) || [])[1], max: +(x[0].match(/max="(\d+)"/) || [])[1], val: +(x[0].match(/value="(\d+)"/) || [])[1] } : null; };
const PL = { cr: 'cr-maxracers', ev: 'ev-maxplayers', maze: 'mz-maxplayers', glz: 'glz-maxplayers', 'volcanic-lands': 'volcanic-lands-maxplayers' };
Object.keys(PL).forEach((t) => { const i = inp(PL[t]), p = M.GAMES[t].players; ok('لاعبون ' + t + ' = حقل الإعداد', i && p.min === i.min && p.max === i.max && p.def === i.val, JSON.stringify([i, p])); });
const file = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
ok('almeezan: الحد 100 والافتراضي 100', /Math\.min\(100, this\.cfg\.maxPlayers/.test(file('almeezan3d.html')) && /const DEF = \{[^}]*maxPlayers: 100/.test(file('almeezan3d.html')));
ok('colorrush: 2..400 وافتراضي 200', /maxPlayers:200/.test(file('color-rush3d.html')) && /clamp\(Math\.round\(\+o\.maxPlayers\|\|200\),2,400\)/.test(file('color-rush3d.html')));
ok('dustarena: الحد 20', /Math\.min\(20,/.test(file('dust-arena3d.html')) && /maxPlayers: 20/.test(file('dust-arena3d.html')));
ok('xo: الحد 256', /MAX_PLAYERS:256/.test(file('xo.html')));
ok('harfnajat: الحد 120', /MAX_PLAYERS:120/.test(file('harf-alnajat3d.html')));
// الزمن
const T = { ev: ['ev-roundtime', 25], rlgl: ['rlgl-round-seconds', 90], tt10: ['tt10-timer-seconds', 45], glz: ['glz-round-seconds', 15], 'volcanic-lands': ['volcanic-lands-duration', 20], fg: ['fg-dur', 20], lastcard: ['lc-dur', 20], spot: ['ps-dur', 60], notwin: ['nt-dur', 30], xo: ['xo-turn-sec', 20] };
Object.keys(T).forEach((t) => { const i = inp(T[t][0]); ok('زمن ' + t + ' = ' + T[t][1], i && i.val === T[t][1] && M.GAMES[t].turnSec === T[t][1], JSON.stringify(i)); });
ok('dustarena: زمن الإجابة 12', /answerSec: 12/.test(file('dust-arena3d.html')) && M.GAMES.dustarena.turnSec === 12);
ok('harfnajat: 20 ثانية بوصف البطاقة', /٢٠ ثانية/.test(cards.harfnajat) && M.GAMES.harfnajat.turnSec === 20);
ok('كل turnSec في الميتا له سند أعلاه', metaTags.filter((t) => M.GAMES[t].turnSec != null).every((t) => T[t] || t === 'dustarena' || t === 'harfnajat'));
// 4) المنصات: لعبة بشاشة إعداد داخل الموقع تعرض الثلاث ⇔ platforms ثلاثية
const routes = require(path.join(ROOT, 'shared/routes.js')).ROUTES;
const pageOf = {}; routes.filter((r) => r.kind === 'game').forEach((r) => { pageOf[r.key === 'flagguess' ? 'fg' : r.key] = r.page; });
function block(page) { const i = src.indexOf('id="pg-' + page + '"'); if (i < 0) return null; const e = [src.indexOf('<div id="pg-', i + 10), src.indexOf('<section id="pg-', i + 10)].filter((x) => x > 0); return src.slice(i, Math.min(...e, i + 60000)); }
let checked = 0;
metaTags.forEach((t) => { const b = pageOf[t] && block(pageOf[t]); if (!b) return; const three = /تيك توك/.test(b) && /كيك/.test(b) && /يوتيوب/.test(b); const has = (M.GAMES[t].platforms || []).length === 3; checked++; ok('منصات ' + t + ' تطابق شاشة الإعداد', three === has, 'form=' + three + ' meta=' + has); });
ok('تم فحص منصات 10+ ألعاب على الأقل', checked >= 10, String(checked));
// 5) البعد 3D
const f3 = { findball: 'findball3d.html', bomb: 'bomb3d.html', tug: 'tug3d.html', roulette3d: 'roulette3d.html', almeezan: 'almeezan3d.html', latatayeh: 'la-tatayeh3d.html', harfnajat: 'harf-alnajat3d.html', colorrush: 'color-rush3d.html', dustarena: 'dust-arena3d.html', spaceodyssey: 'space-odyssey.html' };
Object.keys(f3).forEach((t) => ok('3D ' + t + ': الملف موجود', fs.existsSync(path.join(ROOT, f3[t])) && M.GAMES[t].dim === '3d'));
['cannon', 'wesh'].forEach((t) => ok('3D ' + t + ': البطاقة تعلن ذلك', /ثلاثي|3d/.test(cards[t]) && M.GAMES[t].dim === '3d'));
ok('لا 3D بلا سند', metaTags.filter((t) => M.GAMES[t].dim === '3d').every((t) => f3[t] || t === 'cannon' || t === 'wesh'));
// 6) الحجب من الترشيح
ok('recOff لـrou وroulette3d', M.GAMES.rou.recOff && M.GAMES.roulette3d.recOff);
console.log(pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
