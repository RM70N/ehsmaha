#!/usr/bin/env python3
"""يبني fusion-original-rounds.html: ملف مستقل متكامل من نفس مصادر الموقع (لا يعدّل أي ملف فيه).
يستخرج من app/shell.html الأنماط ومساعدات العرض وشاشة الفوز الأصلية للألعاب المدعومة، ويضمّها مع محرك الدمج
وواجهته ومحوّلات العرض الأصلية. وضع التجربة فقط (بلا بث ولا حسابات): المشاركون تجريبيون ولا تُسجَّل فوزات.
  python3 tools/build-fusion-standalone.py out.html"""
import re, sys, json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
shell = rd('app/shell.html')
def between(s, a, b, start=0):
    i = s.index(a, start); j = s.index(b, i + len(a)); return s[i + len(a):j], j + len(b)
# متغيرات الموقع (:root الأولى)
i = shell.index(':root {'); depth = 0; j = i
while True:
    c = shell[j]
    if c == '{': depth += 1
    elif c == '}':
        depth -= 1
        if depth == 0: break
    j += 1
root_css = shell[i:j + 1]
m = shell.index('ROUND SCREEN — NEW DESIGN (شاشات الراوند')
round_css, p = between(shell, '<style>', '</style>', m)
round_js, p = between(shell, '<script>', '</script>', p)
m = shell.index('شاشة الفوز الجديدة EhsemhaWin')
win_css, p = between(shell, '<style>', '</style>', m)
w0 = shell.index('<script>', p); w1 = shell.index('window.EhsemhaWin={', w0); w2 = shell.index('\n})();', w1) + len('\n})();')
win_js = shell[w0 + 8:w2]
h0 = shell.index('<div class="ehsemha-win-root" id="ehsemha-win"'); win_html = shell[h0:shell.index('<script>', h0)]
cj = rd('country/country.js'); a = cj.index('const cwCountryBank = ['); b = cj.index('];', a) + 2
bank = cj[a:b]
country_css = rd('country/country.css')
fonts = rd('shared/eh-fonts.css')
gf = lambda p: rd('game-fusion/' + p)
fusion_html = gf('fusion.html')
# تهيئة: كل ما يلزم من بيئة الموقع في وضع مستقل
games = json.load(open(os.path.join(R, 'game-fusion/standalone-games.json'), encoding='utf-8'))
boot = """
window.toast = function (m) { try { var t = document.getElementById('gf-toast'); t.textContent = m; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(function () { t.hidden = true; }, 3000); } catch (e) {} };
window.show = function (p) { if (p === 'home') location.reload(); }; window.goHome = function () { location.reload(); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function fxPlaySlapSound() {}
window.EhsFusionStore = (function () { var k = 'ehs.fusion.standalone.v1', l = []; try { l = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) {}
  var w = function () { try { localStorage.setItem(k, JSON.stringify(l)); } catch (e) {} };
  return { list: function () { return l.slice(); }, get: function (id) { return l.filter(function (f) { return f.id === id; })[0]; }, put: function (f) { l = l.filter(function (x) { return x.id !== f.id; }); l.unshift(f); w(); return Promise.resolve({ local: true, cloud: false, why: 'نسخة مستقلة: الحفظ على هذا الجهاز' }); }, remove: function (id) { l = l.filter(function (x) { return x.id !== id; }); w(); return Promise.resolve({}); } }; })();
(function () { var F = window.Fusion, ART = window.EHS_FUSION_ART, G = %s;
  var D = { games: G.filter(function (g) { return F.contract(g.id).ready; }), covers: ART.covers, col: ART.col, logo: ART.logo };
  var api = window.EhsFusionBoot(D); window.__gf = api; document.getElementById('pg-gamefusion').classList.add('active');
  api.openLab(); })();
""" % json.dumps(games, ensure_ascii=False)
out = ['<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>دمج الألعاب — الراوند بتصميم اللعبة الأساسية</title>',
  '<style>', fonts, '\n', root_css, '\nbody{margin:0;background:var(--bg);color:#F3EFFF;font-family:Tajawal,system-ui,sans-serif}.page{display:none}.page.active{display:block}.hidden{display:none!important}', '</style>',
  '<style>', rd('ehsmaha-stream-header.css'), '</style><style>', round_css, '</style><style>', country_css, '</style><style>', win_css, '</style>',
  '<style>', gf('fusion.css'), gf('fusion-extra.css'), gf('orig-cw.css'), gf('orig-extra.css'), '#pg-gamefusion{display:block}', '</style></head><body>', fusion_html,
  win_html, '<script>', rd('ehsmaha-stream-header.js'), '</script><script>', bank, '\n', round_js, '\n', win_js, '</script>',
  '<script>', gf('engine.js'), '</script><script>', gf('worlds.js'), '</script><script>', gf('fusion-art.js'), '</script><script>', gf('renderers.js'), '</script>',
  '<script>', boot.split('(function () { var F')[0], '</script><script>', gf('fusion.js'), '</script><script>(function () { var F' + boot.split('(function () { var F')[1], '</script></body></html>']
open(sys.argv[1] if len(sys.argv) > 1 else 'fusion-original-rounds.html', 'w', encoding='utf-8').write(''.join(out))
print('ok', sum(len(x) for x in out))
