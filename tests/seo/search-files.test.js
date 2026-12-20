'use strict';
/* حزمة ملفات الظهور: فصل روبوتات البحث عن التدريب، مفتاح IndexNow، الخريطة، وتطابق الأدوات. يشغَّل بلا شبكة.
 *   node tests/seo/search-files.test.js */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
let pass = 0, fail = 0; const ok = (n, c) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n); };
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const cfg = JSON.parse(rd('seo/search-engines.json'));
const robots = rd('robots.txt');
const rule = (b) => (robots.match(new RegExp('User-agent: ' + b + '\\n([^\\n]*)')) || [])[1];
['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User', 'Applebot'].forEach((b) => ok('بحث/استشهاد مسموح: ' + b, rule(b) === 'Allow: /'));
const want = cfg.aiTraining === 'disallow' ? 'Disallow: /' : 'Allow: /';
['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot'].forEach((b) => ok('تدريب يتبع الإعداد (' + cfg.aiTraining + '): ' + b, rule(b) === want));
ok('سطر Sitemap رسمي', robots.includes('Sitemap: https://ehsmaha.com/sitemap.xml'));
// تبديل الإعداد يغيّر التدريب فقط (يُولَّد في ذاكرة العملية بلا لمس المستودع: نقرأ ناتج الدالة عبر --root-list بالبيئة)
const out = cp.execFileSync('node', ['-e', "process.env.EHS_AI_TRAINING='disallow';process.argv[2]='--print-robots';"+
  "const m=require('module');const src=require('fs').readFileSync('tools/build-routes.js','utf8');"+
  "const code=src.replace(/const mode = process.argv\\[2\\];[\\s\\S]*$/, 'console.log(rootFiles().find(f=>f[0]===\"robots.txt\")[1]);');"+
  "const mod=new m('tools/x.js',null);mod.filename=require('path').resolve('tools/x.js');mod.paths=m._nodeModulePaths('tools');mod._compile(code,mod.filename);"], { cwd: ROOT, encoding: 'utf8' });
const r2 = (b) => (out.match(new RegExp('User-agent: ' + b + '\\n([^\\n]*)')) || [])[1];
ok('disallow: GPTBot ممنوع', r2('GPTBot') === 'Disallow: /'); ok('disallow: Google-Extended ممنوع', r2('Google-Extended') === 'Disallow: /');
ok('disallow: Googlebot/Bingbot/OAI-SearchBot ما زالوا مسموحين', ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot'].every((b) => r2(b) === 'Allow: /'));
const kf = fs.readdirSync(ROOT).filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
ok('ملف مفتاح IndexNow واحد ومحتواه = اسمه', kf.length === 1 && rd(kf[0]).trim() === kf[0].replace('.txt', ''));
ok('indexnow.js وضع العرض يعمل بلا شبكة', /71 رابطاً/.test(cp.execFileSync('node', ['tools/indexnow.js'], { cwd: ROOT, encoding: 'utf8' })));
ok('assemble يقرأ الملفات الجذرية من build-routes', cp.execFileSync('node', ['tools/build-routes.js', '--root-list'], { cwd: ROOT, encoding: 'utf8' }).split('\n').includes(kf[0]));
ok('check-links ينجح', cp.spawnSync('node', ['tools/check-links.js'], { cwd: ROOT }).status === 0);
console.log(pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
