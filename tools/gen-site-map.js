#!/usr/bin/env node
'use strict';
/* يولّد docs/SITE-MAP.md (خريطة الصيانة) من shared/routes.js + ملفات المجلدات + app/shell.html. لا يدويّ. */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const { ROUTES, EXTERNAL } = require(path.join(ROOT, 'shared', 'routes.js'));
const shell = fs.readFileSync(path.join(ROOT, 'app', 'shell.html'), 'utf8').split('\n');
const inc = {}; shell.forEach((l, i) => { const m = /^\{\{@include ([^\s}]+)\}\}$/.exec(l); if (m) inc[m[1]] = i + 1; });
// حدود كتل <script> داخل الهيكل لتحديد «أين بقي المنطق»
const blocks = []; for (let i = 0; i < shell.length; i++) if (shell[i] === '<script>') { let j = i + 1; while (j < shell.length && shell[j] !== '</script>') j++; blocks.push({ a: i + 2, b: j, t: shell.slice(i + 1, j).join('\n') }); i = j; }
const files = (r) => { const f = r.path.replace(/^\//, ''), b = path.basename(f); const o = { dir: f, b }; ['html', 'js', 'css'].forEach((e) => { const n = fs.readdirSync(path.join(ROOT, f)).filter((x) => x === b + '.' + e || new RegExp('^' + b + '-\\d+\\.' + e + '$').test(x)); o[e] = n.map((x) => f + '/' + x); }); return o; };
function logicWhere(r, fl) {
  if (fl.js.length) return '`' + fl.js.join('`, `') + '`';
  if (r.key === 'profile') return '`profile/profile.js`, `profile/profile-ui.js`';
  if (!r.open) return 'دالة `show(\'' + r.page + '\')` من النواة (لا منطق خاص)';
  const re = new RegExp('(^|\\n)\\s*(async\\s+)?function\\s+' + r.open + '\\s*\\(');
  const b = blocks.find((x) => re.test(x.t));
  if (b) return 'داخل `app/shell.html` سطور ' + b.a + '–' + b.b + ' (كتلة مشتركة)';
  const mm = shell.findIndex((l) => new RegExp('(window\\.)?' + r.open + '\\s*=').test(l));
  return mm >= 0 ? 'داخل `app/shell.html` ~سطر ' + (mm + 1) : 'ملف مستقل مرتبط (انظر الاعتمادات)';
}
function deps(r) {
  const out = []; const f = path.join(ROOT, r.path.replace(/^\//, ''), '');
  const text = [shell.join('\n')].concat(fs.readdirSync(f).filter((x) => x.endsWith('.js')).map((x) => fs.readFileSync(path.join(f, x), 'utf8'))).join('\n');
  if (r.open) { const i = text.search(new RegExp('function\\s+' + r.open + '\\s*\\(')); if (i >= 0) { let d = 0, k = text.indexOf('{', i), e = k; for (; e < text.length; e++) { if (text[e] === '{') d++; else if (text[e] === '}') { d--; if (!d) break; } } const body = text.slice(k, e); [...new Set(body.match(/[\w.\/-]+\.html/g) || [])].forEach((x) => out.push(x)); if (/launch\(|homeSetQuickConnectResume/.test(body)) out.push('يتطلب ربط بث'); } }
  return [...new Set(out)];
}
let md = '# خريطة صيانة احسمها (مولَّدة تلقائياً)\n\n> المصدر: `shared/routes.js` + مجلدات الميزات + `app/shell.html`. أعد التوليد: `node tools/gen-site-map.js`. لا تعدّل هذا الملف يدوياً.\n\n';
md += '**كيف تعمل البنية**: `app/shell.html` هيكل التطبيق + علامات `{{@include …}}` ← `node tools/split.js build` يولّد `index.html` (ملف النشر الوحيد للتطبيق). كل رابط ثابت له مجلد فيه `index.html` صغير (مولَّد) يحمّل نفس `index.html` ثم `shared/router.js` يفتح الوجهة بنفس الدالة التي يستدعيها الكرت. تعديل ميزة = تعديل ملفها في مجلدها ثم `build`.\n\n';
md += '| # | الاسم | المفتاح | الرابط الجديد | روابط قديمة | ملف المدخل | الماركب | المنطق | الستايل | اعتمادات |\n|---|---|---|---|---|---|---|---|---|---|\n';
ROUTES.forEach((r, i) => {
  const fl = files(r);
  md += '| ' + (i + 1) + ' | ' + r.name + ' | `' + r.key + '` | `' + r.path + '` | ' + ((r.legacy || []).map((l) => '`' + l + '`').join('، ') || '—') + ' | `' + r.path.replace(/^\//, '') + '/index.html` | ' + (fl.html.length ? '`' + fl.html.join('`, `') + '`' : (r.key === 'profile' ? '`profile/profile.html`' : (r.key === 'cw' ? '`country/country.html`' : '—'))) + ' | ' + logicWhere(r, fl) + ' | ' + (fl.css.length ? '`' + fl.css.join('`, `') + '`' : (r.key === 'profile' ? '`profile/profile.css`' : r.key === 'cw' ? '`country/country.css`' : 'داخل الهيكل')) + ' | ' + (['النواة المشتركة (show/auth/ترحيل الأحداث)'].concat(deps(r)).join('؛ ')) + ' |\n';
});
md += '\n## صفحات خارجية مستقلة أصلاً (لم تُغيَّر)\n\n| المفتاح | المسار |\n|---|---|\n' + (EXTERNAL || []).map((e) => '| `' + (e.key || e.name) + '` | `' + (e.path || e.url || '') + '` |').join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'docs', 'SITE-MAP.md'), md); console.log('docs/SITE-MAP.md —', ROUTES.length, 'مسار');
