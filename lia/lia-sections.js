/* LIA ON TOP — أقسام المرحلة 2 بتصميم «مجموعة الأميثيست»: التحكم المباشر، منشئ القواعد المخصصة، القدرات الحصرية، استوديو التحديات، البطولات، مجتمع LiA.
 * كلها فوق المحرك Lia.eng الذي يربط recordWin (كل ألعاب الستريمر). لا أرقام افتراضية ولا أزرار شكلية. */
(function () {
  'use strict';
  var Lia = window.Lia, U = Lia && Lia.ui, E = Lia && Lia.eng; if (!U || !E || U.__sec) return; U.__sec = 1;
  var esc = U.esc, fmt = U.fmt, mmss = U.mmss, ico = U.ico, use = U.use;
  var $ = function (id) { return document.getElementById(id); };
  var TAGS = { vip: 'VIP', member: 'عضو', fighter: 'مقاتل' };
  var X2DUR = 15;

  function fail(er) { var m = (er && er.message) || String(er); if (/PERMISSION_DENIED/i.test(m)) m = 'رفضها الخادم (صلاحية أو حدّ المالك أو تبريد)'; U.toast('تعذّر: ' + m); }
  function run(btn, p, okMsg, after) {
    if (btn) { btn.disabled = true; btn.classList.add('is-loading'); }
    p.then(function (r) { if (btn) { btn.classList.remove('is-loading'); U.flash(btn, 'is-ok', 1200); } if (okMsg) U.toast(okMsg); if (after) after(r); })
      .catch(function (er) { if (btn) { btn.classList.remove('is-loading'); U.flash(btn, 'is-err', 1100); } fail(er); })
      .then(function () { if (btn) btn.disabled = false; });
  }
  var perm = function (k) { return Lia.perm(k); };
  var head = function (t, p) { return '<header class="pg-h"><h2 class="lia-h">' + esc(t) + '</h2><p class="lia-p">' + p + '</p>' + use('fil-div', 'div') + '</header>'; };
  var panel = function (title, icon, body, cls, attrs) { return '<section class="panel lia-card slab ' + (cls || 'cut-a') + '"' + (attrs || '') + '><h3>' + ico(icon) + esc(title) + '</h3>' + use('fil-div', 'div') + body + '</section>'; };
  var denied = function (t) { return head(t, 'هذا القسم يحتاج صلاحية يمنحها مالك احسمها.') + '<div class="lia-empty">' + use('crystals') + '<span>لا تملك صلاحية هذا القسم.</span></div>'; };
  var fld = function (label, ctl, hint) { return '<label class="fld"><span>' + esc(label) + '</span>' + ctl + (hint ? '<small>' + hint + '</small>' : '') + '</label>'; };
  var text = function (id, v, attrs) { return '<input class="lia-in plain" id="' + id + '" value="' + esc(v == null ? '' : v) + '" ' + (attrs || '') + ' autocomplete="off">'; };
  var num = function (id, v, min, max) { return '<input class="lia-in plain" id="' + id + '" type="number" value="' + esc(v) + '" min="' + min + '" max="' + max + '" inputmode="numeric">'; };
  var sel = function (id, opts, extra) { return '<span class="selw"><select class="lia-in plain" id="' + id + '"' + (extra || '') + '>' + opts + '</select></span>'; };
  var opt = function (v, t, s) { return '<option value="' + esc(v) + '"' + (s ? ' selected' : '') + '>' + esc(t) + '</option>'; };
  var emptyBox = function (t) { return '<div class="lia-empty">' + use('crystals') + '<span>' + esc(t) + '</span></div>'; };
  var dt = function (t) { return t ? new Date(t - Lia.offset).toLocaleTimeString('ar-u-nu-latn', { hour: '2-digit', minute: '2-digit' }) : ''; };

  /* ---------- اللاعبون المعروفون: جلسة البث + المجتمع ---------- */
  function known(seenOnly) {
    var m = {}, s = Lia.session;
    if (s) Object.keys(s.players).forEach(function (k) { var p = s.players[k]; m[Lia.norm(p.uid)] = { uid: p.raw || p.uid, name: p.name, wins: p.wins, seen: true }; });
    if (!seenOnly) Object.keys(E.members).forEach(function (k) { var x = E.members[k]; if (x.uid && !m[Lia.norm(x.uid)]) m[Lia.norm(x.uid)] = { uid: x.uid, name: x.name, wins: 0 }; });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.wins - a.wins || a.name.localeCompare(b.name, 'ar'); });
  }
  function pickPlayer(id, seenOnly) {
    var l = known(seenOnly);
    if (!l.length) return '<div class="stt"><i></i>تظهر أسماء اللاعبين هنا بعد أول فوز في بثك.</div>';
    return sel(id, l.map(function (p) { return '<option value="' + esc(p.uid) + '" data-n="' + esc(p.name) + '">' + esc(p.name) + (p.wins ? ' — ' + p.wins + ' فوز' : '') + '</option>'; }).join(''));
  }
  function readPlayer(id) { var s = $(id); if (!s || !s.value) return null; var o = s.options[s.selectedIndex]; return { uid: s.value, name: o.getAttribute('data-n') || o.textContent }; }

  /* ---------- اختيار الألعاب: الكل افتراضياً = جميع ألعاب الستريمر ---------- */
  function gamePick(id) {
    var gs = E.gamesList();
    return '<div class="games" id="' + id + '"><label class="chk"><input type="checkbox" data-all checked><span class="bx"></span><b>كل ألعاب الستريمر</b></label>' +
      '<details class="gp"><summary>اختيار ألعاب محددة</summary><div class="gl">' + (gs.length ? gs.map(function (g) { return '<label class="chk"><input type="checkbox" data-g="' + esc(g) + '"><span class="bx"></span>' + esc(g) + '</label>'; }).join('') : '<span class="lia-p">لا ألعاب معروفة بعد.</span>') + '</div></details></div>';
  }
  function readGames(id) { var r = $(id); if (!r || r.querySelector('[data-all]').checked) return ''; return [].slice.call(r.querySelectorAll('[data-g]:checked')).map(function (c) { return c.getAttribute('data-g'); }).join('|'); }
  var gamesTxt = function (g) { return g ? 'في: ' + g.split('|').join('، ') : 'في كل ألعاب الستريمر'; };
  function gameChange(e) {
    var c = e.target, r = c.closest && c.closest('.games'); if (!r) return false;
    if (c.hasAttribute('data-all') && c.checked) [].forEach.call(r.querySelectorAll('[data-g]'), function (x) { x.checked = false; });
    else if (c.hasAttribute('data-g') && c.checked) r.querySelector('[data-all]').checked = false;
    else if (!r.querySelector('[data-g]:checked')) r.querySelector('[data-all]').checked = true;
    return true;
  }

  /* ================= 1) التحكم المباشر ================= */
  function liveCells() {
    var x = Lia.x2Active(), cr = E.crown(), bo = E.boost(), g = U.curGame();
    var chs = Object.keys(E.ch).map(function (k) { return E.ch[k]; }).filter(E.chActive)[0], trs = Object.keys(E.tour).map(function (k) { return E.tour[k]; }).filter(E.tourActive)[0];
    var rulesOn = Object.keys(E.rules).filter(function (k) { return E.rules[k].enabled === true; }).length;
    var cells = [
      ['sp3', 'البث', U.connected() ? 'متصل' : 'غير متصل', g ? g : 'لا لعبة نشطة', U.connected()],
      ['sp3', 'مضاعفة X2', x ? mmss(Lia.x2Remaining()) : 'متوقفة', x ? 'مفعّلة الآن' : '', x],
      ['sp3', 'القواعد المخصصة', fmt(rulesOn) + ' فعّالة', E.paused() ? 'موقوفة مؤقتاً' : 'تعمل على كل فوز', rulesOn && !E.paused()],
      ['sp3', 'التاج المضاعف', cr ? cr.target.name : 'لا يوجد', cr ? mmss(cr.left) : '', !!cr],
      ['sp4', 'دفعة الفوز التالي', bo ? '+' + bo.extra + ' جاهزة' : 'غير مجهَّزة', bo ? 'تنتهي بعد ' + mmss(bo.left) : '', !!bo],
      ['sp4', 'التحدي', chs ? chs.title : 'لا يوجد', chs ? 'يتبقى ' + mmss(chs.startedAt + chs.minutes * 60000 - Lia.now()) : '', !!chs],
      ['sp4', 'البطولة', trs ? trs.name : 'لا يوجد', trs && trs.minutes ? 'يتبقى ' + mmss(trs.startedAt + trs.minutes * 60000 - Lia.now()) : (trs ? 'مدة مفتوحة' : ''), !!trs]
    ];
    return cells.map(function (c) { return '<article class="lia-card tile txt slab ' + c[0] + (c[4] ? ' act' : '') + '"><div class="k">' + esc(c[1]) + '</div><div class="v">' + esc(c[2]) + '</div>' + (c[3] ? '<div class="s">' + esc(c[3]) + '</div>' : '') + '</article>'; }).join('');
  }
  function liveFeed() {
    var feed = E.feed.slice(0, 15);
    if (!feed.length) return emptyBox('لا فوزات بعد في هذه الجلسة. تظهر هنا لحظة حدوثها.');
    return '<div class="frow h"><span>الوقت</span><span>اللاعب</span><span>اللعبة</span><span>المحتسب</span><span>التأثير</span></div>' + feed.map(function (f) {
      return '<div class="frow"><span class="num">' + dt(f.at + Lia.offset) + '</span><span class="pn">' + esc(f.name) + '</span><span>' + esc(f.game || '—') + '</span><span><b>' + fmt(f.counted) + '</b>' + (f.counted > 1 ? '<small>أساس ' + fmt(f.base) + '</small>' : '') + '</span><span>' + (f.bonus ? '<span class="tg plus">+' + fmt(f.bonus) + '</span> ' : '') + esc((f.notes || []).join('، ')) + '</span></div>';
    }).join('');
  }
  var live = {
    html: function () {
      var can = Lia.perm('x2'), canA = perm('abilities'), mb = E.maxBonus();
      return head('التحكم المباشر', 'كل ما تحتاجه أثناء البث في مكان واحد. الأزرار تعمل فوراً على بثك الحالي.') +
        panel('إجراءات سريعة', 'live', '<div class="acts">' +
          (can ? '<button type="button" class="lia-btn pri" data-x="x2on">' + ico('spark') + 'تفعيل X2 ' + X2DUR + ' دقيقة</button><button type="button" class="lia-btn dng" data-x="x2off">' + ico('stop') + 'إيقاف X2</button>' : '') +
          (canA ? '<button type="button" class="lia-btn" data-x="boost">' + ico('bolt') + 'تجهيز دفعة +' + Math.min(2, mb) + '</button>' : '') +
          '<button type="button" class="lia-btn" data-x="pause" id="lx-pause"></button></div>' +
          '<div class="acts" style="margin-top:10px"><button type="button" class="lia-btn" data-go="rules">' + ico('rules') + 'القواعد</button><button type="button" class="lia-btn" data-go="abilities">' + ico('bolt') + 'القدرات</button><button type="button" class="lia-btn" data-go="challenges">' + ico('flag') + 'التحديات</button><button type="button" class="lia-btn" data-go="tournaments">' + ico('trophy') + 'البطولات</button><button type="button" class="lia-btn" data-go="community">' + ico('users') + 'المجتمع</button></div>' +
          '<p class="sm-note">' + ico('lock') + '«إيقاف التأثيرات» يوقف القواعد والتاج والدفعة وتقدّم التحديات والبطولات دون حذف شيء. مضاعفة X2 لها زرها الخاص.</p>') +
        '<div class="tiles" id="lx-cells">' + liveCells() + '</div>' +
        '<div class="sec-h"><h3 class="lia-h sm">آخر الفوزات في بثك</h3>' + use('fil-div', 'div') + '</div><div id="lx-live">' + liveFeed() + '</div>';
    },
    mount: function () { live.update(); },
    update: function () { var c = $('lx-cells'); if (c) c.innerHTML = liveCells(); var f = $('lx-live'); if (f) f.innerHTML = liveFeed(); var p = $('lx-pause'); if (p) p.innerHTML = (E.paused() ? ico('play') + 'استئناف التأثيرات' : ico('pause') + 'إيقاف التأثيرات مؤقتاً'); },
    click: function (e) {
      var go = e.target.closest('[data-go]'); if (go) { U.go(go.dataset.go); return true; }
      var b = e.target.closest('[data-x]'); if (!b) return false; var a = b.dataset.x, mx = +(Lia.config && Lia.config.x2MaxMinutes) || 60;
      if (a === 'x2on') run(b, Lia.startX2(Math.min(X2DUR, mx)), 'تم تفعيل X2 لمدة ' + Math.min(X2DUR, mx) + ' دقيقة');
      else if (a === 'x2off') run(b, Lia.stopX2(), 'تم إيقاف X2');
      else if (a === 'boost') run(b, E.armBoost(Math.min(2, E.maxBonus())), 'الدفعة جاهزة: أول فوز قادم يحصل على إضافة');
      else if (a === 'pause') run(b, E.setPaused(!E.paused()), E.paused() ? 'تم استئناف التأثيرات' : 'تم إيقاف التأثيرات مؤقتاً');
      return true;
    }
  };

  /* ================= 2) منشئ القواعد المخصصة ================= */
  var CONDS = { any: 'كل فوز', first: 'أول فوز للاعب في البث', streak: 'انتصارات متتالية لنفس اللاعب', nth: 'كل فوز رقم N في البث', member: 'فوز أحد أعضاء مجتمع LiA' };
  function condTxt(r) { return ({ any: 'كل فوز', first: 'أول فوز للاعب في هذا البث', streak: 'عند ' + r.condN + ' انتصارات متتالية أو أكثر لنفس اللاعب', nth: 'كل فوز رقم ' + r.condN + ' في البث', member: 'فوز عضو من مجتمع LiA' + (r.tag ? ' (' + (TAGS[r.tag] || r.tag) + ')' : '') })[r.cond]; }
  function effTxt(r) { return r.mode === 'mult' ? 'يُضاعَف الفوز ×' + r.value : '+' + r.value + ' فوز إضافي'; }
  function previewRule() {
    var c = $('rb-cond'); if (!c) return;
    var o = { cond: c.value, condN: +$('rb-n').value || 1, mode: $('rb-mode').value, value: +$('rb-v').value || 0, tag: $('rb-tag').value };
    $('rb-nw').hidden = !(o.cond === 'streak' || o.cond === 'nth'); $('rb-tw').hidden = o.cond !== 'member';
    $('rb-prev').lastChild.textContent = condTxt(o) + ' ← ' + effTxt(o) + ' — ' + gamesTxt(readGames('rb-games'));
  }
  function rulesList() {
    var ids = Object.keys(E.rules).sort(function (a, b) { return (E.rules[b].createdAt || 0) - (E.rules[a].createdAt || 0); });
    if (!ids.length) return emptyBox('لا قواعد بعد. أنشئ أول قاعدة من النموذج.');
    return ids.map(function (id) {
      var r = E.rules[id], on = r.enabled === true;
      return '<div class="itm' + (on ? '' : ' off') + '"><span class="gi">' + ico('rules') + '</span><div class="tx"><div class="tt">' + esc(r.name) + '</div><div class="ds">' + esc(condTxt(r)) + ' ← <b>' + esc(effTxt(r)) + '</b> — ' + esc(gamesTxt(r.games)) + '</div></div>' +
        '<button type="button" class="sw btn ' + (on ? 'on' : '') + '" role="switch" aria-checked="' + on + '" data-x="tog" data-id="' + esc(id) + '"><span class="tr"></span><span>' + (on ? 'مفعّلة' : 'متوقفة') + '</span></button>' +
        '<button type="button" class="lia-btn dng" data-x="del" data-id="' + esc(id) + '">' + ico('trash') + 'حذف</button></div>';
    }).join('');
  }
  var rules = {
    html: function () {
      if (!perm('rules')) return denied('منشئ القواعد المخصصة');
      var mb = E.maxBonus();
      return head('منشئ القواعد المخصصة', 'اصنع قواعد تمنح فوزات إضافية عند شروط تحددها. تعمل على كل ألعاب الستريمر لأنها تمرّ على كل فوز، ولا تنقص فوزاً أبداً. القواعد المتحققة معاً لا تتجاوز <b>' + mb + '</b> فوزاً إضافياً لكل فوز (حدّ يضعه المالك ويفرضه الخادم).') +
        panel('قاعدة جديدة', 'plus', '<div class="fgrid">' + fld('اسم القاعدة', text('rb-name', '', 'maxlength="60" placeholder="مثال: ضربة الحظ"')) +
          fld('الشرط', sel('rb-cond', Object.keys(CONDS).map(function (k) { return opt(k, CONDS[k]); }).join(''))) +
          '<div id="rb-nw" hidden>' + fld('الرقم N', num('rb-n', 3, 1, 100)) + '</div>' +
          '<div id="rb-tw" hidden>' + fld('وسم العضو', sel('rb-tag', opt('', 'أي عضو') + opt('vip', 'VIP') + opt('member', 'عضو') + opt('fighter', 'مقاتل'))) + '</div>' +
          fld('نوع الأثر', sel('rb-mode', opt('add', 'إضافة فوزات') + opt('mult', 'مضاعفة الفوز'))) +
          fld('القيمة', num('rb-v', Math.min(2, mb), 1, Math.max(mb, 3)), 'إضافة 1–' + mb + ' • مضاعفة 2 أو 3') + '</div>' +
          '<div class="fld"><span>الألعاب</span>' + gamePick('rb-games') + '</div>' +
          '<div class="prev" id="rb-prev">' + ico('spark') + '<span></span></div><div class="acts" style="margin-top:12px"><button type="button" class="lia-btn pri wide" data-x="save">' + ico('check') + 'حفظ وتفعيل القاعدة</button></div>') +
        '<div class="sec-h"><h3 class="lia-h sm">قواعدك (<span id="rb-cnt">' + Object.keys(E.rules).length + '</span>)</h3>' + use('fil-div', 'div') + '</div><div id="rb-list">' + rulesList() + '</div>';
    },
    mount: function () { previewRule(); },
    update: function () { var l = $('rb-list'); if (l) { l.innerHTML = rulesList(); $('rb-cnt').textContent = Object.keys(E.rules).length; } },
    change: function (e) { if (gameChange(e) || e.target.closest('#rb-cond,#rb-mode,#rb-n,#rb-v,#rb-tag')) previewRule(); },
    input: function (e) { if (e.target.closest('#rb-n,#rb-v')) previewRule(); },
    click: function (e) {
      var b = e.target.closest('[data-x]'); if (!b) return false; var a = b.dataset.x, id = b.dataset.id;
      if (a === 'tog') run(null, E.toggleRule(id, !E.rules[id].enabled), null);
      else if (a === 'del') run(b, E.delRule(id), 'تم حذف القاعدة');
      else if (a === 'save') run(b, E.saveRule({ name: $('rb-name').value, cond: $('rb-cond').value, condN: $('rb-n').value, tag: $('rb-tag').value, mode: $('rb-mode').value, value: $('rb-v').value, games: readGames('rb-games') }), 'تم حفظ القاعدة وهي تعمل الآن', function () { $('rb-name').value = ''; });
      return true;
    }
  };

  /* ================= 3) القدرات الحصرية ================= */
  function abilState() {
    var cr = E.crown(), bo = E.boost(), g = E.abil.gift, cd = g && g.at && Lia.now() < g.at + 20000 ? Math.ceil((g.at + 20000 - Lia.now()) / 1000) : 0;
    return { crown: cr ? 'فعّال لـ <b>' + esc(cr.target.name) + '</b> — المتبقي ' + mmss(cr.left) : 'غير فعّال', boost: bo ? 'جاهزة +' + bo.extra + ' — تنتهي بعد ' + mmss(bo.left) : 'غير مجهَّزة', gift: cd ? 'تبريد ' + cd + ' ث' : (g && g.target ? 'آخر هدية: ' + esc(g.target.name) + ' (+' + g.extra + ')' : 'جاهزة'), cr: !!cr, bo: !!bo, gOn: !cd };
  }
  var abilities = {
    html: function () {
      if (!perm('abilities')) return denied('القدرات الحصرية');
      var mb = E.maxBonus(), s = abilState();
      return head('القدرات الحصرية', 'ثلاث قدرات تضيف فوزات حقيقية في لوحة الفائزين العامة. الحد الأقصى للإضافة <b>' + mb + '</b> لكل مرة، ويفرض الخادم الحد والتبريد.') +
        '<div class="cols3">' +
        panel('التاج المضاعف', 'crown', '<p class="lia-p">كل فوز للاعب المختار يُسجَّل مضاعفاً (فوزان بدل فوز) طوال المدة.</p>' + fld('اللاعب', pickPlayer('ab-cp')) + fld('المدة', sel('ab-cm', [5, 10, 15, 30].map(function (m) { return opt(m, m + ' دقيقة'); }).join(''))) +
          '<div class="stt on" id="ab-cs"><i></i><span>' + s.crown + '</span></div><div class="acts"><button type="button" class="lia-btn pri" data-x="crown">' + ico('crown') + 'منح التاج</button><button type="button" class="lia-btn dng" data-x="crownoff" id="ab-cx">' + ico('x') + 'سحب التاج</button></div>', 'cut-a') +
        panel('دفعة الفوز التالي', 'bolt', '<p class="lia-p">تجهّز إضافة تُمنح لأول لاعب يفوز بعد التجهيز في أي لعبة. تنتهي إن لم يفز أحد خلال 10 دقائق.</p>' + fld('الإضافة (1–' + mb + ')', num('ab-be', Math.min(2, mb), 1, mb)) +
          '<div class="stt" id="ab-bs"><i></i><span>' + s.boost + '</span></div><div class="acts"><button type="button" class="lia-btn pri" data-x="boost" id="ab-bb">' + ico('bolt') + 'تجهيز الدفعة</button></div>', 'cut-b') +
        panel('هدية القمر', 'gift', '<p class="lia-p">تمنح لاعباً فوزات فوراً، وتظهر له في لوحة الفائزين. تحتاج بثك مشغَّلاً. تبريد 20 ثانية بين الهدايا.</p>' + fld('اللاعب (ممن فازوا في بثك الحالي)', pickPlayer('ab-gp', true)) + fld('الفوزات (1–' + mb + ')', num('ab-ge', 1, 1, mb)) +
          '<div class="stt" id="ab-gs"><i></i><span>' + s.gift + '</span></div><div class="acts"><button type="button" class="lia-btn pri" data-x="gift">' + ico('gift') + 'إرسال الهدية</button></div>', 'cut-a') + '</div>';
    },
    update: function () {
      if (!$('ab-cs')) return; var s = abilState(), set = function (id, h, on) { var el = $(id); el.lastChild.innerHTML = h; el.classList.toggle('on', !!on); };
      set('ab-cs', s.crown, s.cr); set('ab-bs', s.boost, s.bo); set('ab-gs', s.gift, false); $('ab-cx').disabled = !s.cr; $('ab-bb').disabled = s.bo;
    },
    mount: function () { abilities.update(); },
    click: function (e) {
      var b = e.target.closest('[data-x]'); if (!b) return false; var a = b.dataset.x;
      if (a === 'crown') { var p = readPlayer('ab-cp'); if (!p) { U.toast('تعذّر: اختر لاعباً'); return true; } run(b, E.startCrown(p, $('ab-cm').value), 'مُنح التاج لـ ' + p.name); }
      else if (a === 'crownoff') run(b, E.stopCrown(), 'تم سحب التاج');
      else if (a === 'boost') run(b, E.armBoost($('ab-be').value), 'الدفعة جاهزة بانتظار الفوز التالي');
      else if (a === 'gift') { var q = readPlayer('ab-gp'); if (!q) { U.toast('تعذّر: اختر لاعباً'); return true; } run(b, E.sendGift(q, $('ab-ge').value), 'أُرسلت الهدية إلى ' + q.name); }
      return true;
    }
  };

  /* ================= 4) استوديو التحديات ================= */
  function chRows() {
    var ids = Object.keys(E.ch).sort(function (a, b) { return E.ch[b].startedAt - E.ch[a].startedAt; });
    var act = ids.filter(function (k) { return E.chActive(E.ch[k]); })[0], h = '';
    if (act) {
      var c = E.ch[act], P = E.chProg[act] || {}, rows = Object.keys(P).map(function (k) { return P[k]; }).sort(function (a, b) { return b.count - a.count; }).slice(0, 8);
      h += panel('تحدٍّ فعّال: ' + c.title, 'flag', '<p class="lia-p">' + (c.kind === 'streak' ? 'أول من يحقق ' + c.target + ' انتصارات متتالية' : 'أول من يحقق ' + c.target + ' انتصارات') + ' — ' + esc(gamesTxt(c.games)) + ' — الجائزة <b>+' + c.reward + '</b> — المتبقي <b>' + mmss(c.startedAt + c.minutes * 60000 - Lia.now()) + '</b></p>' +
        (rows.length ? rows.map(function (r) { return '<div class="pbar"><span class="n">' + esc(r.name) + '</span><span class="tr"><u style="--p:' + Math.min(1, r.count / c.target) + '"></u></span><b>' + r.count + '/' + c.target + '</b></div>'; }).join('') : '<div class="stt"><i></i>لم يتقدّم أحد بعد.</div>') +
        '<div class="acts" style="margin-top:14px"><button type="button" class="lia-btn dng" data-x="stop" data-id="' + esc(act) + '">' + ico('stop') + 'إنهاء التحدي</button></div>', 'cut-b');
    }
    var past = ids.filter(function (k) { return !E.chActive(E.ch[k]); }).slice(0, 8);
    h += '<div class="sec-h"><h3 class="lia-h sm">آخر التحديات</h3>' + use('fil-div', 'div') + '</div>' + (past.length ? past.map(function (k) {
      var c = E.ch[k], won = c.status === 'done' && c.winner;
      return '<div class="itm"><span class="gi">' + ico('flag') + '</span><div class="tx"><div class="tt">' + esc(c.title) + '</div><div class="ds">الهدف ' + c.target + ' — الجائزة <b>+' + c.reward + '</b></div></div>' + (won ? '<span>فاز: <b style="color:#fff">' + esc(c.winner.name) + '</b></span>' : '<span class="tg">' + (c.status === 'stopped' ? 'أُنهي' : 'انتهى الوقت بلا فائز') + '</span>') + '</div>';
    }).join('') : emptyBox('لا تحديات سابقة.'));
    return h;
  }
  var challenges = {
    html: function () {
      if (!perm('challenges')) return denied('استوديو التحديات');
      var mb = E.maxBonus();
      return head('استوديو التحديات', 'ابدأ تحدياً أثناء البث: أول لاعب يحقق الهدف يربح الجائزة تلقائياً في لوحة الفائزين. يعمل على كل الألعاب أو ألعاب تختارها. تحدٍّ واحد فعّال في كل مرة. التقدّم يُحسب من فوزات بثك فقط.') +
        panel('تحدٍّ جديد', 'plus', '<div class="fgrid">' + fld('عنوان التحدي', text('ch-t', '', 'maxlength="60" placeholder="مثال: أول من يفوز 3 مرات"')) +
          fld('النوع', sel('ch-k', opt('wins', 'أول من يحقق عدد انتصارات') + opt('streak', 'أول من يحقق انتصارات متتالية'))) + fld('الهدف (1–50)', num('ch-n', 3, 1, 50)) +
          fld('الجائزة بالفوزات (1–' + mb + ')', num('ch-r', Math.min(3, mb), 1, mb)) + fld('المدة بالدقائق (1–240)', num('ch-m', 30, 1, 240)) + '</div>' +
          '<div class="fld"><span>الألعاب</span>' + gamePick('ch-games') + '</div><div class="acts" style="margin-top:12px"><button type="button" class="lia-btn pri wide" data-x="start">' + ico('flag') + 'بدء التحدي</button></div>') +
        '<div id="ch-live">' + chRows() + '</div>';
    },
    update: function () { var l = $('ch-live'); if (l) l.innerHTML = chRows(); },
    change: function (e) { gameChange(e); },
    click: function (e) {
      var b = e.target.closest('[data-x]'); if (!b) return false;
      if (b.dataset.x === 'stop') run(b, E.stopChallenge(b.dataset.id), 'تم إنهاء التحدي');
      else run(b, E.startChallenge({ title: $('ch-t').value, kind: $('ch-k').value, target: $('ch-n').value, reward: $('ch-r').value, minutes: $('ch-m').value, games: readGames('ch-games') }), 'بدأ التحدي', function () { $('ch-t').value = ''; });
      return true;
    }
  };

  /* ================= 5) البطولات ================= */
  function trRows() {
    var ids = Object.keys(E.tour).sort(function (a, b) { return E.tour[b].startedAt - E.tour[a].startedAt; }), act = ids.filter(function (k) { return E.tourActive(E.tour[k]); })[0], h = '';
    if (act) {
      var t = E.tour[act], S = E.tourSt[act] || {}, rows = Object.keys(S).map(function (k) { return S[k]; }).sort(function (a, b) { return b.points - a.points || b.wins - a.wins; }).slice(0, 10);
      h += panel('بطولة جارية: ' + t.name, 'trophy', '<p class="lia-p">' + t.pointsPerWin + ' نقطة لكل انتصار — ' + esc(gamesTxt(t.games)) + ' — ' + (t.minutes ? 'المتبقي <b>' + mmss(t.startedAt + t.minutes * 60000 - Lia.now()) + '</b>' : 'مدة مفتوحة') + '</p>' +
        (rows.length ? '<div class="frow h" style="grid-template-columns:50px 1fr 110px 110px"><span>#</span><span>اللاعب</span><span>النقاط</span><span>الانتصارات</span></div>' + rows.map(function (r, i) { return '<div class="frow" style="grid-template-columns:50px 1fr 110px 110px"><span class="rk">' + (i + 1) + '</span><span class="pn">' + esc(r.name) + '</span><b>' + fmt(r.points) + '</b><b>' + fmt(r.wins) + '</b></div>'; }).join('') : '<div class="stt"><i></i>لا نقاط بعد. يبدأ الترتيب مع أول فوز في بثك.</div>') +
        '<div class="acts" style="margin-top:14px"><button type="button" class="lia-btn dng" data-x="end" data-id="' + esc(act) + '">' + ico('trophy') + 'إنهاء وتتويج البطل</button></div>', 'cut-b');
    }
    var past = ids.filter(function (k) { return !E.tourActive(E.tour[k]); }).slice(0, 8);
    h += '<div class="sec-h"><h3 class="lia-h sm">البطولات السابقة</h3>' + use('fil-div', 'div') + '</div>' + (past.length ? past.map(function (k) {
      var t = E.tour[k];
      return '<div class="itm"><span class="gi">' + ico('trophy') + '</span><div class="tx"><div class="tt">' + esc(t.name) + '</div><div class="ds">' + new Date(t.startedAt - Lia.offset).toLocaleString('ar') + '</div></div>' + (t.champion ? '<span>البطل: <b style="color:#fff">' + esc(t.champion.name) + '</b> — ' + fmt(t.champion.points) + ' نقطة</span>' : '<span class="tg">' + (t.status === 'stopped' ? 'أُنهيت' : 'بلا مشاركين') + '</span>') + '</div>';
    }).join('') : emptyBox('لا بطولات سابقة.'));
    return h;
  }
  var tournaments = {
    html: function () {
      if (!perm('tournaments')) return denied('البطولات');
      return head('البطولات', 'ابدأ بطولة تجمع نقاط الانتصارات في بثك عبر ألعاب متعددة، مع ترتيب مباشر وتتويج للبطل في نهايتها. النقاط تُحسب من الانتصارات الفعلية (بلا فوزات القواعد أو X2). بطولة واحدة فعّالة في كل مرة.') +
        panel('بطولة جديدة', 'plus', '<div class="fgrid">' + fld('اسم البطولة', text('tr-n', '', 'maxlength="60" placeholder="مثال: بطولة الليل"')) + fld('نقاط كل انتصار (1–10)', num('tr-p', 1, 1, 10)) +
          fld('المدة بالدقائق', num('tr-m', 60, 0, 720), '0 = مفتوحة حتى تنهيها، وحتى 720') + '</div><div class="fld"><span>الألعاب</span>' + gamePick('tr-games') + '</div>' +
          '<div class="acts" style="margin-top:12px"><button type="button" class="lia-btn pri wide" data-x="start">' + ico('trophy') + 'بدء البطولة</button></div>') +
        '<div id="tr-live">' + trRows() + '</div>';
    },
    update: function () { var l = $('tr-live'); if (l) l.innerHTML = trRows(); },
    change: function (e) { gameChange(e); },
    click: function (e) {
      var b = e.target.closest('[data-x]'); if (!b) return false;
      if (b.dataset.x === 'end') run(b, E.endTournament(b.dataset.id), 'انتهت البطولة وتُوِّج البطل');
      else run(b, E.startTournament({ name: $('tr-n').value, pointsPerWin: $('tr-p').value, minutes: $('tr-m').value, games: readGames('tr-games') }), 'بدأت البطولة', function () { $('tr-n').value = ''; });
      return true;
    }
  };

  /* ================= 6) مجتمع LiA ================= */
  var life = null, lifeLoading = false, cq = '';
  function loadLife() {
    if (lifeLoading || !Lia.perm('stats')) return; lifeLoading = true; var fb = window.__fb;
    fb.rtdbGet(fb.rtdbRef(fb.rtdb, 'liaOnTop/sessions')).then(function (snap) {
      var v = snap.exists() ? snap.val() : {}, m = {};
      Object.keys(v).forEach(function (k) { var P = v[k].players || {}; Object.keys(P).forEach(function (pk) { var p = P[pk], u = Lia.norm(p.uid) || pk; var a = m[u] || (m[u] = { uid: p.raw || p.uid || pk, name: p.name, wins: 0, counted: 0, sessions: 0 }); a.name = p.name || a.name; a.wins += p.wins || 0; a.counted += p.counted || 0; a.sessions++; }); });
      life = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.wins - a.wins; }); lifeLoading = false; community.update();
    }).catch(function () { life = []; lifeLoading = false; community.update(); });
  }
  function comRows() {
    var ms = Object.keys(E.members).map(function (k) { var m = E.members[k]; m._k = k; return m; }).filter(function (m) { return !cq || m.name.toLowerCase().indexOf(cq.toLowerCase()) >= 0; }).sort(function (a, b) { return (a.tag === 'vip' ? 0 : 1) - (b.tag === 'vip' ? 0 : 1) || a.name.localeCompare(b.name, 'ar'); });
    var all = Object.keys(E.members).map(function (k) { return E.members[k]; }), inC = function (u) { return !!E.isMember(u.uid, u.name); };
    var h = '<div class="cnt3"><div><div class="k">أعضاء المجتمع</div><div class="v">' + fmt(all.length) + '</div></div><div><div class="k">VIP</div><div class="v">' + fmt(all.filter(function (m) { return m.tag === 'vip'; }).length) + '</div></div><div><div class="k">مقاتلون</div><div class="v">' + fmt(all.filter(function (m) { return m.tag === 'fighter'; }).length) + '</div></div></div>';
    h += ms.length ? ms.map(function (m) {
      return '<div class="itm"><span class="gi">' + ico('user') + '</span><div class="tx"><div class="tt">' + esc(m.name) + ' <span class="tg ' + (m.tag === 'vip' ? 'vip' : m.tag === 'fighter' ? 'fighter' : '') + '">' + esc(TAGS[m.tag] || m.tag) + '</span></div>' + (m.note ? '<div class="ds">' + esc(m.note) + '</div>' : '') + '</div>' +
        '<span class="selw"><select class="lia-in plain" style="min-height:38px;width:auto;padding-inline-end:36px" data-tag="' + esc(m._k) + '" aria-label="الوسم">' + Object.keys(TAGS).map(function (t) { return opt(t, TAGS[t], m.tag === t); }).join('') + '</select></span>' +
        '<button type="button" class="lia-btn dng" data-x="del" data-id="' + esc(m._k) + '">' + ico('trash') + 'إزالة</button></div>';
    }).join('') : emptyBox(cq ? 'لا نتائج.' : 'لا أعضاء بعد. أضف لاعبيك المميزين من النموذج أو من قائمة أبرز اللاعبين أدناه.');
    h += '<div class="sec-h"><h3 class="lia-h sm">أبرز لاعبي بثك (كل الجلسات المحفوظة)</h3>' + use('fil-div', 'div') + '</div>';
    h += life === null ? emptyBox(Lia.perm('stats') ? 'جارِ التحميل…' : 'يتطلب صلاحية الإحصائيات.') : (life.length ? life.slice(0, 25).map(function (u, i) {
      return '<div class="itm"><span class="gi num">' + (i + 1) + '</span><div class="tx"><div class="tt">' + esc(u.name) + '</div><div class="ds"><b>' + fmt(u.wins) + '</b> انتصار — <b>' + fmt(u.counted) + '</b> محتسبة — ' + u.sessions + ' جلسة</div></div>' +
        (inC(u) ? '<span class="tg">عضو</span>' : '<button type="button" class="lia-btn" data-x="addp" data-u="' + esc(u.uid) + '" data-n="' + esc(u.name) + '">' + ico('plus') + 'أضِف للمجتمع</button>') + '</div>';
    }).join('') : emptyBox('لا جلسات محفوظة بعد.'));
    return h;
  }
  var community = {
    html: function () {
      if (!perm('community')) return denied('مجتمع LiA');
      return head('مجتمع LiA', 'قائمة لاعبيك المميزين بوسوم (VIP، عضو، مقاتل). تستخدمها قواعدك: «فوز عضو من مجتمع LiA» تمنحهم مزايا تلقائياً. وتعرض أبرز اللاعبين من فوزات بثك المحفوظة.') +
        panel('إضافة عضو', 'plus', '<div class="fgrid">' + fld('اسم اللاعب', text('cm-n', '', 'maxlength="40"')) + fld('معرّف تيك توك (اختياري، يربطه بفوزاته)', text('cm-u', '', 'dir="ltr" placeholder="username"')) +
          fld('الوسم', sel('cm-t', opt('member', 'عضو') + opt('vip', 'VIP') + opt('fighter', 'مقاتل'))) + fld('ملاحظة (اختياري)', text('cm-o', '', 'maxlength="80"')) + '</div>' +
          '<div class="acts" style="margin-top:12px"><button type="button" class="lia-btn pri wide" data-x="add">' + ico('plus') + 'إضافة للمجتمع</button></div>') +
        '<div class="tools"><label class="srch">' + ico('search') + '<input class="lia-in" id="cm-q" placeholder="ابحث في الأعضاء…" value="' + esc(cq) + '" autocomplete="off" aria-label="ابحث في الأعضاء"></label></div><div id="cm-live">' + comRows() + '</div>';
    },
    mount: function () { loadLife(); },
    update: function () { var l = $('cm-live'); if (l) l.innerHTML = comRows(); },
    input: function (e) { if (e.target.id === 'cm-q') { cq = e.target.value; community.update(); } },
    change: function (e) { var s = e.target.closest('[data-tag]'); if (s) { var m = E.members[s.dataset.tag]; if (m) run(null, E.addMember({ name: m.name, uid: m.uid, note: m.note, tag: s.value }), 'تم تحديث الوسم'); } },
    click: function (e) {
      var b = e.target.closest('[data-x]'); if (!b) return false; var a = b.dataset.x;
      if (a === 'add') run(b, E.addMember({ name: $('cm-n').value, uid: $('cm-u').value.trim() ? Lia.norm($('cm-u').value) : '', tag: $('cm-t').value, note: $('cm-o').value }), 'تمت الإضافة', function () { $('cm-n').value = ''; $('cm-u').value = ''; $('cm-o').value = ''; });
      else if (a === 'addp') run(b, E.addMember({ name: b.dataset.n, uid: b.dataset.u, tag: 'member' }), 'تمت إضافة ' + b.dataset.n);
      else if (a === 'del') run(b, E.delMember(b.dataset.id), 'تمت الإزالة');
      return true;
    }
  };

  U.addSection('live', live); U.addSection('rules', rules); U.addSection('abilities', abilities); U.addSection('challenges', challenges); U.addSection('tournaments', tournaments); U.addSection('community', community);
})();
