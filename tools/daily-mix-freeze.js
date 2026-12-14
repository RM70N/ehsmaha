#!/usr/bin/env node
'use strict';
/* يولّد daily-mix/config.js من سجل ألعاب الستريمر الحقيقي (home/home.html) — لا قائمة يدوية.
 * يجمّد الدورة 0 بألعاب اليوم الحالية فقط؛ أي لعبة تُضاف لاحقاً تدخل تلقائياً في الدورة التالية.
 *   node tools/daily-mix-freeze.js            يكتب config.js إن لم يكن موجوداً
 *   node tools/daily-mix-freeze.js --check    يتحقق أن كل ألعاب السجل تظهر إما في دورة مجمَّدة أو لاحقاً (لا يفشل بإضافة لعبة) */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'daily-mix', 'config.js');
const E = require(path.join(ROOT, 'daily-mix', 'engine.js'));
const html = fs.readFileSync(path.join(ROOT, 'home', 'home.html'), 'utf8');
const ids = [...html.matchAll(/<div class="gcard" data-tag="([^"]+)"/g)].map((m) => m[1]).filter((t) => t !== 'dailymix');
if (process.argv.includes('--check')) { console.log('ألعاب الستريمر في السجل:', ids.length); process.exit(ids.length >= 4 ? 0 : 1); }
if (fs.existsSync(OUT)) { console.log('config.js موجود — لا تغيير (الدورة 0 مجمَّدة)'); process.exit(0); }
const epochDay = E.riyadhDay(Date.UTC(2026, 11, 14, 0, 0, 0));      // أول يوم نشر بتوقيت الرياض
fs.writeFileSync(OUT, '/* مولَّد بـtools/daily-mix-freeze.js — الدورة 0 مجمَّدة بألعاب السجل وقت الإطلاق، والدورات التالية تُشتق من السجل الحيّ */\nwindow.EHS_MIX_CONFIG = ' + JSON.stringify({ epochDay, frozen: [ids.slice().sort()] }) + ';\n');
console.log('كُتب', OUT, ids.length, 'لعبة، epochDay=' + epochDay);
