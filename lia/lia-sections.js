/* LIA ON TOP — أقسام المرحلة 2: التحكم المباشر، منشئ القواعد المخصصة، القدرات الحصرية، استوديو التحديات، البطولات، مجتمع LiA.
 * كلها تعمل فوق المحرك Lia.eng الذي يربط recordWin (كل ألعاب الستريمر). لا أرقام افتراضية ولا أزرار شكلية. */
(function () {
  'use strict';
  var Lia = window.Lia, U = Lia && Lia.ui, E = Lia && Lia.eng; if (!U || !E || U.__sec) return; U.__sec = 1;
  var esc = U.esc, fmt = U.fmt, mmss = U.mmss;
  var $ = function (id) { return document.getElementById(id); };
  var TAGS = { vip: 'VIP', member: 'عضو', fighter: 'مقاتل' };
  var X2DUR = 15;

  function note(m, bad) { U.toast((bad ? '⚠ ' : '') + m); }
  function fail(er) { var m = (er && er.message) || String(er); if (/PERMISSION_DENIED/i.test(m)) m = 'رفضها الخادم (صلاحية أو حدّ المالك أو تبريد)'; note(m, true); }
  function run(btn, p, okMsg, after) { if (btn) btn.disabled = true; p.then(function (r) { if (okMsg) note(okMsg); if (after) after(r); }).catch(fail).then(function () { if (btn) btn.disabled = false; }); }
  var card = function (title, body, extra) { return '<div class="lia-card lx-card"' + (extra || '') + '><div class="lx-t">' + esc(title) + '</div>' + body + '</div>'; };
  var lbl = function (t, inner) { return '<label class="lx-f"><span>' + esc(t) + '</span>' + inner + '</label>'; };
  var inp = function (id, v, attrs) { return '<input class="lia-in" id="' + id + '" value="' + esc(v == null ? '' : v) + '" ' + (attrs || '') + '>'; };
  var perm = function (k) { return Lia.perm(k); };
  var denied = function () { return '<div class="lia-empty">لا تملك صلاحية هذا القسم. يحدّدها مالك احسمها.</div>'; };

  /* ---------- اللاعبون المعروفون: جلسة البث + المجتمع ---------- */
  function known(seenOnly) {
    var m = {}, s = Lia.session;
    if (s) Object.keys(s.players).forEach(function (k) { var p = s.players[k]; m[Lia.norm(p.uid)] = { uid: p.raw || p.uid, name: p.name, wins: p.wins, seen: true }; });
    if (!seenOnly) Object.keys(E.members).forEach(function (k) { var x = E.members[k]; if (x.uid && !m[Lia.norm(x.uid)]) m[Lia.norm(x.uid)] = { uid: x.uid, name: x.name, wins: 0 }; });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.wins - a.wins || a.name.localeCompare(b.name, 'ar'); });
  }
  function pickPlayer(id, seenOnly) {
    var l = known(seenOnly);
    if (!l.length) return '<div class="lia-empty" style="padding:12px">تظهر أسماء اللاعبين هنا بعد أول فوز في بثك.</div>';
    return '<select class="lia-in" id="' + id + '">' + l.map(function (p) { return '<option value="' + esc(p.uid) + '" data-n="' + esc(p.name) + '">' + esc(p.name) + (p.wins ? ' — ' + p.wins + ' فوز' : '') + '</option>'; }).join('') + '</select>';
  }
  function readPlayer(id) { var s = $(id); if (!s || !s.value) return null; var o = s.options[s.selectedIndex]; return { uid: s.value, name: o.getAttribute('data-n') || o.textContent }; }

  /* ---------- اختيار الألعاب (الكل افتراضياً = جميع ألعاب الستريمر) ---------- */
  function gamePick(id) {
    var gs = E.gamesList();
    return '<div class="lx-games" id="' + id + '"><label class="lx-chk"><input type="checkbox" data-all checked> <b>كل ألعاب الستريمر</b></label>' +
      '<details class="lx-det"><summary>اختيار ألعاب محددة</summary><div class="lx-gl">' + (gs.length ? gs.map(function (g) { return '<label class="lx-chk"><input type="checkbox" data-g="' + esc(g) + '"> ' + esc(g) + '</label>'; }).join('') : '<span class="lia-p">لا ألعاب معروفة بعد.</span>') + '</div></details></div>';
  }
  function readGames(id) {
    var r = $(id); if (!r) return ''; if (r.querySelector('[data-all]').checked) return '';
    return [].slice.call(r.querySelectorAll('[data-g]:checked')).map(function (c) { return c.getAttribute('data-g'); }).join('|');
  }
  function gamesTxt(g) { return g ? 'في: ' + g.split('|').join('، ') : 'في كل ألعاب الستريمر'; }
  function gameChange(e) {
    var c = e.target; if (!c.closest || !c.closest('.lx-games')) return false; var r = c.closest('.lx-games');
    if (c.hasAttribute('data-all') && c.checked) [].forEach.call(r.querySelectorAll('[data-g]'), function (x) { x.checked = false; });
    else if (c.hasAttribute('data-g') && c.checked) r.querySelector('[data-all]').checked = false;
    else if (!r.querySelector('[data-g]:checked')) r.querySelector('[data-all]').checked = true;
    return true;
  }
  var dt = function (t) { return t ? new Date(t - Lia.offset).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' }) : ''; };

  /* ================= 1) التحكم المباشر ================= */
  function liveBody() {
    var x = Lia.x2Active(), cr = E.crown(), bo = E.boost(), paused = E.paused(), g = U.curGame();
    var chs = Object.keys(E.ch).map(function (k) { return E.ch[k]; }).filter(E.chActive)[0], trs = Object.keys(E.tour).map(function (k) { return E.tour[k]; }).filter(E.tourActive)[0];
    var rulesOn = Object.keys(E.rules).filter(function (k) { return E.rules[k].enabled === true; }).length;
    var cells = [
      ['البث', U.connected() ? 'متصل' : 'غير متصل', g ? esc(g) : 'لا لعبة نشطة'],
      ['مضاعفة X2', x ? mmss(Lia.x2Remaining()) : 'متوقفة', x ? 'مفعّلة الآن' : ''],
      ['القواعد المخصصة', fmt(rulesOn) + ' فعّالة', paused ? 'موقوفة مؤقتاً' : 'تعمل على كل فوز'],
      ['التاج المضاعف', cr ? esc(cr.target.name) : 'لا يوجد', cr ? mmss(cr.left) : ''],
      ['دفعة الفوز التالي', bo ? '+' + bo.extra + ' جاهزة' : 'غير مجهَّزة', bo ? 'تنتهي بعد ' + mmss(bo.left) : ''],
      ['التحدي', chs ? esc(chs.title) : 'لا يوجد', chs ? 'يتبقى ' + mmss(chs.startedAt + chs.minutes * 60000 - Lia.now()) : ''],
      ['البطولة', trs ? esc(trs.name) : 'لا يوجد', trs && trs.minutes ? 'يتبقى ' + mmss(trs.startedAt + trs.minutes * 60000 - Lia.now()) : (trs ? 'مفتوحة' : '')]
    ];
    var feed = E.feed.slice(0, 15);
    return '<div class="lia-grid">' + cells.map(function (c) { return '<div class="lia-card"><div class="k">' + c[0] + '</div><div class="v" style="font-size:20px">' + c[1] + '</div>' + (c[2] ? '<div class="s">' + c[2] + '</div>' : '') + '</div>'; }).join('') + '</div>' +
      '<h3 class="lia-h" style="font-size:16px">آخر الفوزات في بثك</h3>' + (feed.length ? '<div class="lia-card" style="overflow:auto"><table class="lia-tbl"><thead><tr><th>الوقت</th><th>اللاعب</th><th>اللعبة</th><th>المحتسب</th><th>التأثير</th></tr></thead><tbody>' +
        feed.map(function (f) { return '<tr><td>' + dt(f.at + Lia.offset) + '</td><td>' + esc(f.name) + '</td><td>' + esc(f.game || '—') + '</td><td><b>' + fmt(f.counted) + '</b>' + (f.counted > 1 ? ' <span style="color:var(--mut)">(أساس ' + fmt(f.base) + ')</span>' : '') + '</td><td>' + (f.bonus ? '<span class="lx-tag">+' + fmt(f.bonus) + '</span> ' : '') + esc((f.notes || []).join('، ')) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="lia-empty">لا فوزات بعد في هذه الجلسة. تظهر هنا لحظة حدوثها.</div>');
  }
  var live = {
    html: function () {
      var can = Lia.perm('x2'), canA = perm('abilities'), mb = E.maxBonus();
      return '<h2 class="lia-h">التحكم المباشر</h2><p class="lia-p">كل ما تحتاجه أثناء البث في مكان واحد. الأزرار تعمل فوراً على بثك الحالي.</p>' +
        '<div class="lia-card lx-card"><div class="lx-t">إجراءات سريعة</div><div class="lx-row">' +
        (can ? '<button class="lia-btn pri" data-x="x2on">تفعيل X2 ' + X2DUR + ' دقيقة</button><button class="lia-btn dng" data-x="x2off">إيقاف X2</button>' : '') +
        (canA ? '<button class="lia-btn" data-x="boost">تجهيز دفعة +' + Math.min(2, mb) + '</button>' : '') +
        '<button class="lia-btn" data-x="pause" id="lx-pause"></button></div>' +
        '<div class="lx-row" style="margin-top:10px"><button class="lia-btn" data-go="rules">القواعد</button><button class="lia-btn" data-go="abilities">القدرات</button><button class="lia-btn" data-go="challenges">التحديات</button><button class="lia-btn" data-go="tournaments">البطولات</button><button class="lia-btn" data-go="community">المجتمع</button></div>' +
        '<p class="lia-p" style="margin:10px 0 0">«إيقاف التأثيرات» يوقف القواعد والتاج والدفعة وتقدّم التحديات والبطولات دون حذف شيء. مضاعفة X2 لها زرها الخاص.</p></div>' +
        '<div id="lx-live" style="margin-top:14px">' + liveBody() + '</div>';
    },
    mount: function () { live.update(); },
    update: function () { var el = $('lx-live'); if (el) el.innerHTML = liveBody(); var p = $('lx-pause'); if (p) { p.textContent = E.paused() ? 'استئناف التأثيرات' : 'إيقاف التأثيرات مؤقتاً'; p.classList.toggle('on', E.paused()); } },
    click: function (e) {
      var go = e.target.closest('[data-go]'); if (go) { U.go(go.dataset.go); return true; }
      var b = e.target.closest('[data-x]'); if (!b) return false; var a = b.dataset.x;
      if (a === 'x2on') run(b, Lia.startX2(X2DUR), 'تم تفعيل X2 لمدة ' + X2DUR + ' دقيقة');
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
    var c = $('rb-cond'), m = $('rb-mode'); if (!c) return;
    var o = { cond: c.value, condN: +$('rb-n').value || 1, mode: m.value, value: +$('rb-v').value || 0, tag: $('rb-tag').value };
    $('rb-nw').style.display = (o.cond === 'streak' || o.cond === 'nth') ? '' : 'none'; $('rb-tw').style.display = o.cond === 'member' ? '' : 'none';
    $('rb-prev').textContent = condTxt(o) + ' ← ' + effTxt(o) + ' — ' + gamesTxt(readGames('rb-games'));
  }
  function rulesList() {
    var ids = Object.keys(E.rules).sort(function (a, b) { return (E.rules[b].createdAt || 0) - (E.rules[a].createdAt || 0); });
    return ids.length ? ids.map(function (id) { var r = E.rules[id]; return '<div class="lx-item"><div style="flex:1;min-width:200px"><b>' + esc(r.name) + '</b><div class="lia-p" style="margin:3px 0 0">' + esc(condTxt(r)) + ' ← <b style="color:var(--lav)">' + esc(effTxt(r)) + '</b> — ' + esc(gamesTxt(r.games)) + '</div></div>' +
      '<button class="lia-btn ' + (r.enabled ? 'on' : '') + '" data-x="tog" data-id="' + esc(id) + '">' + (r.enabled ? 'مفعّلة' : 'متوقفة') + '</button><button class="lia-btn dng" data-x="del" data-id="' + esc(id) + '">حذف</button></div>'; }).join('') : '<div class="lia-empty">لا قواعد بعد. أنشئ أول قاعدة من النموذج.</div>';
  }
  var rules = {
    html: function () {
      if (!perm('rules')) return '<h2 class="lia-h">منشئ القواعد المخصصة</h2>' + denied();
      var mb = E.maxBonus();
      return '<h2 class="lia-h">منشئ القواعد المخصصة</h2><p class="lia-p">اصنع قواعد تمنح فوزات إضافية عند شروط تحددها. تعمل على كل ألعاب الستريمر لأنها تمرّ على كل فوز، ولا تنقص فوزاً أبداً. القواعد المتحققة معاً لا تتجاوز <b>' + mb + '</b> فوزاً إضافياً لكل فوز (حدّ يضعه المالك ويفرضه الخادم).</p>' +
        card('قاعدة جديدة', '<div class="lx-grid">' + lbl('اسم القاعدة', inp('rb-name', '', 'maxlength="60" placeholder="مثال: ضربة الحظ"')) +
        lbl('الشرط', '<select class="lia-in" id="rb-cond">' + Object.keys(CONDS).map(function (k) { return '<option value="' + k + '">' + CONDS[k] + '</option>'; }).join('') + '</select>') +
        '<div id="rb-nw" style="display:none">' + lbl('الرقم N', inp('rb-n', 3, 'type="number" min="1" max="100"')) + '</div>' +
        '<div id="rb-tw" style="display:none">' + lbl('وسم العضو', '<select class="lia-in" id="rb-tag"><option value="">أي عضو</option><option value="vip">VIP</option><option value="member">عضو</option><option value="fighter">مقاتل</option></select>') + '</div>' +
        lbl('نوع الأثر', '<select class="lia-in" id="rb-mode"><option value="add">إضافة فوزات</option><option value="mult">مضاعفة الفوز</option></select>') +
        lbl('القيمة (إضافة 1–' + mb + ' • مضاعفة 2 أو 3)', inp('rb-v', Math.min(2, mb), 'type="number" min="1" max="' + Math.max(mb, 3) + '"')) + '</div>' +
        '<div class="lx-f"><span>الألعاب</span>' + gamePick('rb-games') + '</div>' +
        '<div class="lx-prev" id="rb-prev"></div><div class="lx-row"><button class="lia-btn pri" data-x="save">حفظ وتفعيل القاعدة</button></div>') +
        '<h3 class="lia-h" style="font-size:16px;margin-top:18px">قواعدك (<span id="rb-cnt">' + Object.keys(E.rules).length + '</span>)</h3><div id="rb-list">' + rulesList() + '</div>';
    },
    mount: function () { previewRule(); },
    update: function () { var l = $('rb-list'); if (l) { l.innerHTML = rulesList(); $('rb-cnt').textContent = Object.keys(E.rules).length; } },
    change: function (e) { if (gameChange(e) || e.target.closest('#rb-cond,#rb-mode,#rb-n,#rb-v,#rb-tag')) previewRule(); },
    input: function () { previewRule(); },
    click: function (e) {
      var b = e.target.closest('[data-x]'); if (!b) return false; var a = b.dataset.x, id = b.dataset.id;
      if (a === 'tog') run(b, E.toggleRule(id, !E.rules[id].enabled), null);
      else if (a === 'del') run(b, E.delRule(id), 'تم حذف القاعدة');
      else if (a === 'save') run(b, E.saveRule({ name: $('rb-name').value, cond: $('rb-cond').value, condN: $('rb-n').value, tag: $('rb-tag').value, mode: $('rb-mode').value, value: $('rb-v').value, games: readGames('rb-games') }), 'تم حفظ القاعدة وهي تعمل الآن', function () { $('rb-name').value = ''; });
      return true;
    }
  };

  /* ================= 3) القدرات الحصرية ================= */
  function abilState() {
    var cr = E.crown(), bo = E.boost(), g = E.abil.gift, cd = g && g.at && Lia.now() < g.at + 20000 ? Math.ceil((g.at + 20000 - Lia.now()) / 1000) : 0;
    return { crown: cr ? 'فعّال لـ <b>' + esc(cr.target.name) + '</b> — المتبقي ' + mmss(cr.left) : 'غير فعّال', boost: bo ? 'جاهزة +' + bo.extra + ' — تنتهي بعد ' + mmss(bo.left) : 'غير مجهَّزة', gift: cd ? 'تبريد ' + cd + ' ث' : (g && g.target ? 'آخر هدية: ' + esc(g.target.name) + ' (+' + g.extra + ')' : 'جاهزة'), cr: !!cr, bo: !!bo };
  }
  var abilities = {
    html: function () {
      if (!perm('abilities')) return '<h2 class="lia-h">القدرات الحصرية</h2>' + denied();
      var mb = E.maxBonus(), s = abilState();
      return '<h2 class="lia-h">القدرات الحصرية</h2><p class="lia-p">ثلاث قدرات تضيف فوزات حقيقية في لوحة الفائزين العامة. الحد الأقصى للإضافة <b>' + mb + '</b> لكل مرة، ويفرض الخادم الحد والتبريد.</p><div class="lx-cols">' +
        card('التاج المضاعف', '<p class="lia-p">كل فوز للاعب المختار يُسجَّل مضاعفاً (فوزان بدل فوز) طوال المدة.</p>' + lbl('اللاعب', pickPlayer('ab-cp')) + lbl('المدة', '<select class="lia-in" id="ab-cm">' + [5, 10, 15, 30].map(function (m) { return '<option value="' + m + '">' + m + ' دقيقة</option>'; }).join('') + '</select>') +
          '<div class="lx-st" id="ab-cs">' + s.crown + '</div><div class="lx-row"><button class="lia-btn pri" data-x="crown">منح التاج</button><button class="lia-btn dng" data-x="crownoff" id="ab-cx">سحب التاج</button></div>') +
        card('دفعة الفوز التالي', '<p class="lia-p">تجهّز إضافة تُمنح لأول لاعب يفوز بعد التجهيز في أي لعبة. تنتهي إن لم يفز أحد خلال 10 دقائق.</p>' + lbl('الإضافة (1–' + mb + ')', inp('ab-be', Math.min(2, mb), 'type="number" min="1" max="' + mb + '"')) +
          '<div class="lx-st" id="ab-bs">' + s.boost + '</div><div class="lx-row"><button class="lia-btn pri" data-x="boost" id="ab-bb">تجهيز الدفعة</button></div>') +
        card('هدية القمر', '<p class="lia-p">تمنح لاعباً فوزات فوراً، وتظهر له في لوحة الفائزين. تحتاج بثك مشغَّلاً. تبريد 20 ثانية بين الهدايا.</p>' + lbl('اللاعب (ممن فازوا في بثك الحالي)', pickPlayer('ab-gp', true)) + lbl('الفوزات (1–' + mb + ')', inp('ab-ge', 1, 'type="number" min="1" max="' + mb + '"')) +
          '<div class="lx-st" id="ab-gs">' + s.gift + '</div><div class="lx-row"><button class="lia-btn pri" data-x="gift">إرسال الهدية</button></div>') + '</div>';
    },
    update: function () { if (!$('ab-cs')) return; var s = abilState(); $('ab-cs').innerHTML = s.crown; $('ab-bs').innerHTML = s.boost; $('ab-gs').innerHTML = s.gift; $('ab-cx').disabled = !s.cr; $('ab-bb').disabled = s.bo; },
    mount: function () { abilities.update(); },
    click: function (e) {
      var b = e.target.closest('[data-x]'); if (!b) return false; var a = b.dataset.x;
      if (a === 'crown') { var p = readPlayer('ab-cp'); if (!p) return note('اختر لاعباً', true), true; run(b, E.startCrown(p, $('ab-cm').value), 'مُنح التاج لـ ' + p.name); }
      else if (a === 'crownoff') run(b, E.stopCrown(), 'تم سحب التاج');
      else if (a === 'boost') run(b, E.armBoost($('ab-be').value), 'الدفعة جاهزة بانتظار الفوز التالي');
      else if (a === 'gift') { var q = readPlayer('ab-gp'); if (!q) return note('اختر لاعباً', true), true; run(b, E.sendGift(q, $('ab-ge').value), 'أُرسلت الهدية إلى ' + q.name); }
      return true;
    }
  };

  /* ================= 4) استوديو التحديات ================= */
  function chRows() {
    var ids = Object.keys(E.ch).sort(function (a, b) { return E.ch[b].startedAt - E.ch[a].startedAt; });
    var act = ids.filter(function (k) { return E.chActive(E.ch[k]); })[0], h = '';
    if (act) {
      var c = E.ch[act], P = E.chProg[act] || {}, rows = Object.keys(P).map(function (k) { return P[k]; }).sort(function (a, b) { return b.count - a.count; }).slice(0, 8);
      h += '<div class="lia-card lx-card" style="border-color:var(--orc)"><div class="lx-t">تحدٍّ فعّال: ' + esc(c.title) + '</div><p class="lia-p" style="margin:0 0 8px">' + (c.kind === 'streak' ? 'أول من يحقق ' + c.target + ' انتصارات متتالية' : 'أول من يحقق ' + c.target + ' انتصارات') + ' — ' + esc(gamesTxt(c.games)) + ' — الجائزة <b>+' + c.reward + '</b> — المتبقي <b>' + mmss(c.startedAt + c.minutes * 60000 - Lia.now()) + '</b></p>' +
        (rows.length ? rows.map(function (r) { return '<div class="lx-bar"><span>' + esc(r.name) + '</span><div><i style="width:' + Math.min(100, r.count / c.target * 100) + '%"></i></div><b>' + r.count + '/' + c.target + '</b></div>'; }).join('') : '<div class="lia-p">لم يتقدّم أحد بعد.</div>') +
        '<div class="lx-row" style="margin-top:10px"><button class="lia-btn dng" data-x="stop" data-id="' + esc(act) + '">إنهاء التحدي</button></div></div>';
    }
    var past = ids.filter(function (k) { return !E.chActive(E.ch[k]); }).slice(0, 8);
    h += '<h3 class="lia-h" style="font-size:16px;margin-top:16px">آخر التحديات</h3>' + (past.length ? '<div class="lia-card" style="overflow:auto"><table class="lia-tbl"><thead><tr><th>التحدي</th><th>الهدف</th><th>الجائزة</th><th>النتيجة</th></tr></thead><tbody>' + past.map(function (k) { var c = E.ch[k]; return '<tr><td>' + esc(c.title) + '</td><td>' + c.target + '</td><td>+' + c.reward + '</td><td>' + (c.status === 'done' && c.winner ? 'فاز: <b>' + esc(c.winner.name) + '</b>' : (c.status === 'stopped' ? 'أُنهي' : 'انتهى الوقت بلا فائز')) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="lia-empty">لا تحديات سابقة.</div>');
    return h;
  }
  var challenges = {
    html: function () {
      if (!perm('challenges')) return '<h2 class="lia-h">استوديو التحديات</h2>' + denied();
      var mb = E.maxBonus();
      return '<h2 class="lia-h">استوديو التحديات</h2><p class="lia-p">ابدأ تحدياً أثناء البث: أول لاعب يحقق الهدف يربح الجائزة تلقائياً في لوحة الفائزين. يعمل على كل الألعاب أو ألعاب تختارها. تحدٍّ واحد فعّال في كل مرة. التقدّم يُحسب من فوزات بثك فقط.</p>' +
        card('تحدٍّ جديد', '<div class="lx-grid">' + lbl('عنوان التحدي', inp('ch-t', '', 'maxlength="60" placeholder="مثال: أول من يفوز 3 مرات"')) +
          lbl('النوع', '<select class="lia-in" id="ch-k"><option value="wins">أول من يحقق عدد انتصارات</option><option value="streak">أول من يحقق انتصارات متتالية</option></select>') +
          lbl('الهدف (1–50)', inp('ch-n', 3, 'type="number" min="1" max="50"')) + lbl('الجائزة بالفوزات (1–' + mb + ')', inp('ch-r', Math.min(3, mb), 'type="number" min="1" max="' + mb + '"')) +
          lbl('المدة بالدقائق (1–240)', inp('ch-m', 30, 'type="number" min="1" max="240"')) + '</div><div class="lx-f"><span>الألعاب</span>' + gamePick('ch-games') + '</div><div class="lx-row"><button class="lia-btn pri" data-x="start">بدء التحدي</button></div>') +
        '<div id="ch-live" style="margin-top:14px">' + chRows() + '</div>';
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
      h += '<div class="lia-card lx-card" style="border-color:var(--orc)"><div class="lx-t">بطولة جارية: ' + esc(t.name) + '</div><p class="lia-p" style="margin:0 0 8px">' + t.pointsPerWin + ' نقطة لكل انتصار — ' + esc(gamesTxt(t.games)) + ' — ' + (t.minutes ? 'المتبقي <b>' + mmss(t.startedAt + t.minutes * 60000 - Lia.now()) + '</b>' : 'مدة مفتوحة') + '</p>' +
        (rows.length ? '<table class="lia-tbl"><thead><tr><th>#</th><th>اللاعب</th><th>النقاط</th><th>الانتصارات</th></tr></thead><tbody>' + rows.map(function (r, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td><b>' + fmt(r.points) + '</b></td><td>' + fmt(r.wins) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="lia-p">لا نقاط بعد. يبدأ الترتيب مع أول فوز في بثك.</div>') +
        '<div class="lx-row" style="margin-top:10px"><button class="lia-btn dng" data-x="end" data-id="' + esc(act) + '">إنهاء وتتويج البطل</button></div></div>';
    }
    var past = ids.filter(function (k) { return !E.tourActive(E.tour[k]); }).slice(0, 8);
    h += '<h3 class="lia-h" style="font-size:16px;margin-top:16px">البطولات السابقة</h3>' + (past.length ? '<div class="lia-card" style="overflow:auto"><table class="lia-tbl"><thead><tr><th>البطولة</th><th>البداية</th><th>البطل</th></tr></thead><tbody>' + past.map(function (k) { var t = E.tour[k]; return '<tr><td>' + esc(t.name) + '</td><td>' + new Date(t.startedAt - Lia.offset).toLocaleString('ar') + '</td><td>' + (t.champion ? '<b>' + esc(t.champion.name) + '</b> — ' + fmt(t.champion.points) + ' نقطة' : (t.status === 'stopped' ? 'أُنهيت' : 'بلا مشاركين')) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="lia-empty">لا بطولات سابقة.</div>');
    return h;
  }
  var tournaments = {
    html: function () {
      if (!perm('tournaments')) return '<h2 class="lia-h">البطولات</h2>' + denied();
      return '<h2 class="lia-h">البطولات</h2><p class="lia-p">ابدأ بطولة تجمع نقاط الانتصارات في بثك عبر ألعاب متعددة، مع ترتيب مباشر وتتويج للبطل في نهايتها. النقاط تُحسب من الانتصارات الفعلية (بلا فوزات القواعد أو X2). بطولة واحدة فعّالة في كل مرة.</p>' +
        card('بطولة جديدة', '<div class="lx-grid">' + lbl('اسم البطولة', inp('tr-n', '', 'maxlength="60" placeholder="مثال: بطولة الليل"')) + lbl('نقاط كل انتصار (1–10)', inp('tr-p', 1, 'type="number" min="1" max="10"')) +
          lbl('المدة بالدقائق (0 = مفتوحة حتى تنهيها، حتى 720)', inp('tr-m', 60, 'type="number" min="0" max="720"')) + '</div><div class="lx-f"><span>الألعاب</span>' + gamePick('tr-games') + '</div><div class="lx-row"><button class="lia-btn pri" data-x="start">بدء البطولة</button></div>') +
        '<div id="tr-live" style="margin-top:14px">' + trRows() + '</div>';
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
      Object.keys(v).forEach(function (k) { var P = v[k].players || {}; Object.keys(P).forEach(function (pk) { var p = P[pk], u = Lia.norm(p.uid) || pk; var a = m[u] || (m[u] = { uid: p.uid || pk, name: p.name, wins: 0, counted: 0, sessions: 0 }); a.name = p.name || a.name; a.wins += p.wins || 0; a.counted += p.counted || 0; a.sessions++; }); });
      life = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.wins - a.wins; }); lifeLoading = false; community.update();
    }).catch(function () { life = []; lifeLoading = false; community.update(); });
  }
  function comRows() {
    var ms = Object.keys(E.members).map(function (k) { var m = E.members[k]; m._k = k; return m; }).filter(function (m) { return !cq || m.name.toLowerCase().indexOf(cq.toLowerCase()) >= 0; }).sort(function (a, b) { return (a.tag === 'vip' ? 0 : 1) - (b.tag === 'vip' ? 0 : 1) || a.name.localeCompare(b.name, 'ar'); });
    var all = Object.keys(E.members).map(function (k) { return E.members[k]; }), v = all.filter(function (m) { return m.tag === 'vip'; }).length;
    var inC = function (u) { return !!E.isMember(u.uid, u.name); };
    return '<div class="lia-grid"><div class="lia-card"><div class="k">أعضاء المجتمع</div><div class="v">' + fmt(all.length) + '</div></div><div class="lia-card"><div class="k">VIP</div><div class="v">' + fmt(v) + '</div></div><div class="lia-card"><div class="k">مقاتلون</div><div class="v">' + fmt(all.filter(function (m) { return m.tag === 'fighter'; }).length) + '</div></div></div>' +
      (ms.length ? '<div class="lia-card" style="overflow:auto"><table class="lia-tbl"><thead><tr><th>العضو</th><th>الوسم</th><th>ملاحظة</th><th></th></tr></thead><tbody>' + ms.map(function (m) { return '<tr><td><b>' + esc(m.name) + '</b></td><td><select class="lia-in" style="min-height:34px;width:auto" data-tag="' + esc(m._k) + '">' + Object.keys(TAGS).map(function (t) { return '<option value="' + t + '"' + (m.tag === t ? ' selected' : '') + '>' + TAGS[t] + '</option>'; }).join('') + '</select></td><td>' + esc(m.note || '') + '</td><td><button class="lia-btn dng" style="min-height:34px" data-x="del" data-id="' + esc(m._k) + '">إزالة</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="lia-empty">' + (cq ? 'لا نتائج.' : 'لا أعضاء بعد. أضف لاعبيك المميزين من النموذج أو من قائمة أبرز اللاعبين أدناه.') + '</div>') +
      '<h3 class="lia-h" style="font-size:16px;margin-top:18px">أبرز لاعبي بثك (كل الجلسات المحفوظة)</h3>' +
      (life === null ? '<div class="lia-empty">' + (Lia.perm('stats') ? 'جارِ التحميل…' : 'يتطلب صلاحية الإحصائيات.') + '</div>' : (life.length ? '<div class="lia-card" style="overflow:auto"><table class="lia-tbl"><thead><tr><th>#</th><th>اللاعب</th><th>انتصارات</th><th>محتسبة</th><th>جلسات</th><th></th></tr></thead><tbody>' + life.slice(0, 25).map(function (u, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(u.name) + '</td><td>' + fmt(u.wins) + '</td><td>' + fmt(u.counted) + '</td><td>' + u.sessions + '</td><td>' + (inC(u) ? '<span class="lx-tag">عضو</span>' : '<button class="lia-btn" style="min-height:34px" data-x="addp" data-u="' + esc(u.uid) + '" data-n="' + esc(u.name) + '">أضِف للمجتمع</button>') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="lia-empty">لا جلسات محفوظة بعد.</div>'));
  }
  var community = {
    html: function () {
      if (!perm('community')) return '<h2 class="lia-h">مجتمع LiA</h2>' + denied();
      return '<h2 class="lia-h">مجتمع LiA</h2><p class="lia-p">قائمة لاعبيك المميزين بوسوم (VIP، عضو، مقاتل). تستخدمها قواعدك: «فوز عضو من مجتمع LiA» تمنحهم مزايا تلقائياً. وتعرض أبرز اللاعبين من فوزات بثك المحفوظة.</p>' +
        card('إضافة عضو', '<div class="lx-grid">' + lbl('اسم اللاعب', inp('cm-n', '', 'maxlength="40"')) + lbl('معرّف تيك توك (اختياري، يربطه بفوزاته)', inp('cm-u', '', 'dir="ltr" placeholder="username"')) +
          lbl('الوسم', '<select class="lia-in" id="cm-t"><option value="member">عضو</option><option value="vip">VIP</option><option value="fighter">مقاتل</option></select>') + lbl('ملاحظة (اختياري)', inp('cm-o', '', 'maxlength="80"')) + '</div><div class="lx-row"><button class="lia-btn pri" data-x="add">إضافة للمجتمع</button></div>') +
        '<div style="margin:14px 0 10px">' + inp('cm-q', cq, 'placeholder="ابحث في الأعضاء…" autocomplete="off"') + '</div><div id="cm-live">' + comRows() + '</div>';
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
