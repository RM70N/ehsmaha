/* قوائم التشغيل (المرحلة 2 / المشروع 5): منطق نقي بلا DOM — التحقق من القائمة وفحص توافق ألعابها وملخص الجلسة.
 * القائمة = ترتيب ألعاب يختاره الستريمر؛ تُشغَّل بنفس محرك جلسة «احسمها» (daily-mix/mix-session.js) بلا نظام ثانٍ.
 * لا نقاط ولا فوز جديد هنا: كل لعبة تحسب فوزها الأصلي كما هي، ونقاط القائمة (100/75/50) منفصلة عن نقاط الحساب.
 * الحقائق التي نفحصها تأتي من سجل المكتبة الحقيقي (قابلة للتشغيل/صيانة/فريق) ومن shared/game-meta.js (منصات، recOff). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.EhsPlaylistCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MIN = 2, HARD_MAX = 12, DEF_MAX = 8, NAME_MAX = 40, LISTS_MAX = 20;
  var ID_RE = /^[A-Za-z0-9_-]{1,40}$/;

  function cleanName(s) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX); }
  function maxFor(cfg) { var m = cfg && +cfg.maxGames; return m >= MIN && m <= HARD_MAX ? Math.floor(m) : DEF_MAX; }

  /* sanitize: يُبقي معرّفات صالحة فقط، بلا تكرار، بنفس الترتيب */
  function cleanGames(arr) {
    var seen = {}, out = [];
    (Array.isArray(arr) ? arr : []).forEach(function (g) { g = String(g == null ? '' : g); if (ID_RE.test(g) && !seen[g]) { seen[g] = 1; out.push(g); } });
    return out;
  }

  /* registry: [{id,name,fn,runnable,off,team,cat}] — من سجل المكتبة الحقيقي.
   * ctx: {cfg:{enabled,maxGames,disabledGames[]}, meta:EhsGameMeta.get, platforms:['tiktok',...], phase:'save'|'start'}
   * يرجع {ok, issues:[{level:'block'|'warn', code, game?, msg}]} — block يمنع الحفظ/البدء، warn تنبيه فقط. */
  function validate(list, registry, ctx) {
    ctx = ctx || {}; var cfg = ctx.cfg || {}, issues = [], reg = {}, start = ctx.phase === 'start';
    (registry || []).forEach(function (g) { reg[g.id] = g; });
    var name = cleanName(list && list.name), games = cleanGames(list && list.games), max = maxFor(cfg);
    var add = function (level, code, msg, game) { issues.push({ level: level, code: code, msg: msg, game: game || null }); };
    if (cfg.enabled === false) add('block', 'disabled', 'قوائم التشغيل متوقفة مؤقتاً من إدارة الموقع.');
    if (!name) add('block', 'name', 'اكتب اسماً للقائمة.');
    if (list && Array.isArray(list.games) && list.games.length !== games.length) add('warn', 'dedupe', 'أُزيلت ألعاب مكرّرة أو غير صالحة من القائمة.');
    if (games.length < MIN) add('block', 'min', 'اختر لعبتين على الأقل.');
    if (games.length > max) add('block', 'max', 'الحد الأقصى ' + max + ' ألعاب في القائمة.');
    var dis = {}; (cfg.disabledGames || []).forEach(function (g) { dis[g] = 1; });
    var teams = 0, plat = ctx.platforms || [];
    games.forEach(function (id) {
      var g = reg[id], m = ctx.meta ? ctx.meta(id) : null, nm = g ? g.name : id;
      if (!g) { add('block', 'unknown', 'اللعبة «' + id + '» غير موجودة في المكتبة حالياً.', id); return; }
      if (m && m.recOff) { add('block', 'recoff', '«' + nm + '» غير متاحة ضمن قوائم التشغيل.', id); return; }
      if (dis[id]) { add('block', 'ownerOff', '«' + nm + '» استبعدتها الإدارة من قوائم التشغيل.', id); return; }
      if (!g.runnable) { add('block', 'notRunnable', '«' + nm + '» لا يمكن تشغيلها الآن.', id); return; }
      if (g.off) add(start ? 'block' : 'warn', 'maintenance', '«' + nm + '» تحت الصيانة' + (start ? '، احذفها من القائمة قبل البدء.' : ' حالياً؛ لن تبدأ القائمة قبل عودتها.'), id);
      if (g.team) teams++;
      if (m && m.platforms && plat.length && !plat.some(function (p) { return m.platforms.indexOf(p) >= 0; })) add('warn', 'platform', '«' + nm + '» لا تعرض إعداد ربط لمنصتك المتصلة.', id);
    });
    if (teams && teams < games.length) add('warn', 'teamsMix', 'القائمة تخلط ألعاب الفرق بغيرها: كل أعضاء الفريق الفائز يأخذون نقاط المركز الأول.');
    if (games.length >= MIN && games.length <= max && !issues.some(function (i) { return i.level === 'block'; }) && games.length > 6) add('warn', 'long', 'قائمة طويلة: تأكد أن مشاركيك سيبقون حتى آخر مرحلة.');
    return { ok: !issues.some(function (i) { return i.level === 'block'; }), issues: issues, name: name, games: games };
  }

  /* ملخص جلسة منتهية (يُكتب بـ playlistSessions): بيانات نتيجة القائمة فقط، منفصلة عن نتائج الألعاب الفردية ونقاط الحساب */
  function summarize(S, status, now) {
    var players = Object.keys(S.players || {}).map(function (k) { var p = S.players[k]; return { name: String(p.name || p.id || '').slice(0, 40), pts: (p.pts || []).reduce(function (a, b) { return a + b; }, 0) }; });
    players.sort(function (a, b) { return b.pts - a.pts || a.name.localeCompare(b.name, 'ar'); });
    var played = 0; (S.stageWins || []).forEach(function (w, i) { if (i < S.stage || (S.phase === 'results' || S.phase === 'final') && i === S.stage) played++; });
    if (S.phase === 'final') played = S.games.length;
    return {
      listId: String(S.listId || '').slice(0, 40), name: cleanName(S.name), games: S.games.slice(0, HARD_MAX), stages: S.games.length,
      played: Math.min(played, S.games.length), status: status === 'completed' ? 'completed' : 'ended',
      participants: Object.keys(S.participants || {}).length, scored: players.length,
      top: players.slice(0, 3).filter(function (p) { return p.pts > 0; }), startedAt: +S.startedAt || (now || 0)
    };
  }
  return { MIN: MIN, HARD_MAX: HARD_MAX, DEF_MAX: DEF_MAX, NAME_MAX: NAME_MAX, LISTS_MAX: LISTS_MAX, cleanName: cleanName, cleanGames: cleanGames, maxFor: maxFor, validate: validate, summarize: summarize };
});
