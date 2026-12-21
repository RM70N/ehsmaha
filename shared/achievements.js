/*
 * سجل الإنجازات المركزي (المرحلة الثانية، المشروع 3) — منطق نقي بلا DOM ولا شبكة (متصفح + Node).
 *
 * يطوّر نظام «الأوسمة» الموجود في الملف الشخصي (profile/profile.js: PROFILE_ACHIEVEMENTS) ولا يكرره:
 * المعرّفات والأسماء والأوصاف والأيقونات للـ12 وساماً الحالية مطابقة حرفياً (يفحصه tests/routes/achievements-registry.test.js).
 *
 * شرط الحصول (cond) يُقاس على بيانات مخزّنة فقط، وتتحقق منه قواعد Firestore نفسها عند تسجيل الإنجاز (انظر firestore.rules → achEligible):
 *   level   : levels/{key}.level
 *   rounds  : levels/{key}.roundsPlayed          (راوند أُكمل فعلاً)
 *   games   : عدد مفاتيح levels/{key}.gamesPlayCount  (ألعاب مختلفة لُعب فيها راوند)
 *   frames  : طول levels/{key}.ownedFrames
 *   wins    : playerStats/{key}.wins             (يبدأ العدّ من تفعيله؛ لا انتصارات تاريخية مختلقة)
 *   solowins: users/{uid}.soloWinCount           (عدّاد قائم أصلاً بالألعاب الفردية؛ يكتبه العميل — ثقة أقل، موثّق في تقرير الأمان)
 *   admin   : لا يُمنح تلقائياً؛ يمنحه المالك فقط بسجل تدقيق
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.EhsAchievements = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var CATS = [
    { id: 'start', name: 'البداية' }, { id: 'progress', name: 'التقدم' }, { id: 'variety', name: 'المتنوع' },
    { id: 'solo', name: 'الفردي' }, { id: 'collect', name: 'التزيين' }, { id: 'creator', name: 'المبدع' }, { id: 'champion', name: 'البطل' }
  ];
  var TYPES = {
    level: 'المستوى', rounds: 'الراوندات', games: 'ألعاب مختلفة', frames: 'الإطارات المملوكة', wins: 'الانتصارات', solowins: 'انتصارات الفردي', admin: 'منح إداري'
  };
  function A(id, name, icon, desc, cat, type, n, extra) { return Object.assign({ id: id, name: name, icon: icon, desc: desc, cat: cat, cond: { type: type, n: n }, ver: 1, active: true, order: 0, reward: null, builtin: true }, extra || {}); }
  var DEFAULTS = [
    A('wins1', 'أول انتصار', 'b-wins1', 'حقّقت أول انتصار لك (يُحتسب من تفعيل الإنجازات)', 'start', 'wins', 1),
    A('rounds10', 'بداية الطريق', 'b-rounds10', 'لعبت 10 راوندات', 'start', 'rounds', 10),
    A('lvl5', 'الخطوة الأولى', 'b-lvl5', 'وصلت لفل 5', 'start', 'level', 5),
    A('lvl10', 'لاعب نشيط', 'b-lvl10', 'وصلت لفل 10', 'progress', 'level', 10, { reward: { type: 'title', text: 'لاعب نشيط' } }),
    A('lvl20', 'محترف', 'b-lvl20', 'وصلت لفل 20', 'progress', 'level', 20, { reward: { type: 'title', text: 'محترف' } }),
    A('lvl30', 'أسطورة', 'b-lvl30', 'وصلت لفل 30', 'progress', 'level', 30, { reward: { type: 'title', text: 'أسطورة' } }),
    A('rounds50', 'مدمن ألعاب', 'b-rounds50', 'لعبت 50 راوند', 'progress', 'rounds', 50),
    A('rounds200', 'محترف الراوندات', 'b-rounds200', 'لعبت 200 راوند', 'progress', 'rounds', 200, { reward: { type: 'title', text: 'محترف الراوندات' } }),
    A('wins10', 'منتصر', 'b-wins10', 'حقّقت 10 انتصارات (تُحتسب من تفعيل الإنجازات)', 'progress', 'wins', 10),
    A('games3', 'متنوع', 'b-games3', 'لعبت 3 ألعاب مختلفة', 'variety', 'games', 3),
    A('games8', 'مستكشف الألعاب', 'b-games8', 'لعبت 8 ألعاب مختلفة', 'variety', 'games', 8, { reward: { type: 'title', text: 'مستكشف' } }),
    A('solo5', 'بطل الفردي', 'b-solo5', '5 فوزات بالألعاب الفردية', 'solo', 'solowins', 5),
    A('solo20', 'أسطورة الفردي', 'b-solo20', '20 فوز بالألعاب الفردية', 'solo', 'solowins', 20),
    A('frames1', 'مزيّن', 'b-frames1', 'امتلكت أول إطار', 'collect', 'frames', 1),
    A('creator', 'مبدع احسمها', 'b-creator', 'قدّمت فكرة اعتُمدت في المنصة (يمنحه فريق احسمها)', 'creator', 'admin', 0, { reward: { type: 'title', text: 'مبدع' } }),
    A('champion', 'بطل البطولة', 'b-champion', 'فزت ببطولة رسمية (يمنحه فريق احسمها)', 'champion', 'admin', 0, { reward: { type: 'title', text: 'بطل' } })
  ];
  DEFAULTS.forEach(function (d, i) { d.order = i + 1; });

  var num = function (v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; };
  /* data: { level, roundsPlayed, gamesPlayCount, ownedFrames, wins, soloWinCount } */
  function metric(type, data) {
    data = data || {};
    switch (type) {
      case 'level': return Math.max(1, num(data.level) || 1);
      case 'rounds': return num(data.roundsPlayed);
      case 'games': return Object.keys(data.gamesPlayCount || {}).filter(function (k) { return num((data.gamesPlayCount || {})[k]) > 0; }).length;
      case 'frames': return Array.isArray(data.ownedFrames) ? data.ownedFrames.length : 0;
      case 'wins': return num(data.wins);
      case 'solowins': return num(data.soloWinCount);
      default: return null;
    }
  }
  function progress(def, data) {
    if (!def || !def.cond || def.cond.type === 'admin') return { cur: null, n: null, pct: null, done: false, manual: true };
    var cur = metric(def.cond.type, data), n = def.cond.n;
    return { cur: cur, n: n, pct: n > 0 ? Math.min(100, Math.floor(cur / n * 100)) : 100, done: cur >= n, manual: false };
  }
  var eligible = function (def, data) { return !!(def && def.active !== false && def.cond && def.cond.type !== 'admin' && progress(def, data).done); };

  /* تكوين الإنجازات الفعّالة: الافتراضية + تعديلات/إضافات المالك من achievementDefs (بالمعرّف). تعطيل = active:false (لا يسحب المكتسب) */
  function effective(overrides) {
    var map = {}; DEFAULTS.forEach(function (d) { map[d.id] = Object.assign({}, d, { cond: Object.assign({}, d.cond) }); map[d.id].seeded = false; });
    Object.keys(overrides || {}).forEach(function (id) {
      var o = overrides[id] || {}, base = map[id] || { id: id, builtin: false, order: 1000 };
      var m = Object.assign({}, base, o, { id: id, seeded: true });
      if (o.cond) m.cond = { type: o.cond.type, n: Number(o.cond.n) || 0 };
      m.builtin = !!(map[id] && map[id].builtin);
      map[id] = m;
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  }
  /* شكل مستند الإنجاز عند الكتابة بالمالك (يطابق firestore.rules → achievementDefs) */
  function validateDef(d) {
    var e = [];
    if (!d || typeof d !== 'object') return ['بيانات غير صالحة'];
    if (!/^[a-z0-9_]{2,30}$/.test(String(d.id || ''))) e.push('المعرّف: حروف إنجليزية صغيرة/أرقام/_ (2–30)');
    if (!d.name || String(d.name).length > 40) e.push('الاسم مطلوب (حتى 40 حرفاً)');
    if (!d.desc || String(d.desc).length > 140) e.push('الوصف مطلوب (حتى 140 حرفاً)');
    if (!CATS.some(function (c) { return c.id === d.cat; })) e.push('تصنيف غير معروف');
    if (!d.cond || !TYPES[d.cond.type]) e.push('نوع الشرط غير معروف');
    else if (d.cond.type !== 'admin' && !(Number(d.cond.n) >= 1 && Number(d.cond.n) <= 100000)) e.push('قيمة الشرط بين 1 و100000');
    if (d.reward && (d.reward.type !== 'title' || !d.reward.text || String(d.reward.text).length > 24)) e.push('المكافأة: لقب حتى 24 حرفاً فقط');
    if (!/^b-[a-z0-9]{2,20}$/.test(String(d.icon || ''))) e.push('الأيقونة غير صالحة');
    return e;
  }
  return { CATS: CATS, TYPES: TYPES, DEFAULTS: DEFAULTS, metric: metric, progress: progress, eligible: eligible, effective: effective, validateDef: validateDef };
});
