/*
 * بيانات ألعاب المكتبة المنظّمة — مصدر واحد للمرشحات والمعاينة والترشيح (المرحلة الثانية، المشروع 1).
 * المفتاح = data-tag لبطاقة اللعبة في السجل الأصلي (.gcard[data-tag]) وليس مفتاح المسار.
 *
 * قاعدة صارمة: لا نضع رقماً لا نستطيع إثباته من شيفرة اللعبة. القيمة المجهولة = غياب الحقل (وتظهر في الواجهة «غير محدد»).
 * tests/routes/library-meta.test.js يقارن كل رقم هنا بالمصدر الحقيقي (حقول الإعداد وثوابت صفحات الألعاب).
 *
 *   dim     : '3d' عندما تفتح اللعبة صفحة *3d المستقلة أو تُعلن البطاقة أنها ثلاثية الأبعاد؛ وإلا يُترك الحقل (لا ندّعي 2D).
 *   players : {min,max,def} — أقصى عدد يسمح به إعداد اللعبة (cap) وافتراضيه؛ ليس عدد المتفرجين ولا المتوسط الفعلي.
 *   turnSec : زمن الإجابة/الدور/الجولة الافتراضي بالثواني كما في حقل الإعداد (يختلف معناه باختلاف اللعبة؛ تفصيله في note).
 *   platforms: المنصات التي يعرض إعداد اللعبة حقول ربط لها (tiktok/kick/youtube)؛ غائب = لم يُتحقق.
 *   tags    : تصنيف تحريري (editorial) من وصف اللعبة وآليتها، يمكن للمالك تعديله. المفاتيح في TAGS.
 *   recOff  : true = لا تُقترح تلقائياً ولا تدخل إنجازات/قوائم جديدة (قرار الأمان؛ بانتظار تأكيد المالك).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.EhsGameMeta = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAGS = {
    iq: 'ذكاء وتركيز', words: 'أسئلة وكلمات', reflex: 'سرعة بديهة', teams: 'تعاون بين الفرق', compete: 'تحديات تنافسية', chat: 'تعمل عبر الشات'
  };
  var ALL3 = ['tiktok', 'kick', 'youtube'];
  var G = {
    cw:            { tags: ['compete'], platforms: ALL3 },
    main:          { tags: ['words'], platforms: ALL3 },
    guessword:     { tags: ['words'], platforms: ALL3 },
    cannon:        { dim: '3d', tags: ['compete'] },
    cr:            { tags: ['reflex', 'compete'], players: { min: 2, max: 30, def: 10 }, platforms: ALL3 },
    ev:            { tags: ['compete'], players: { min: 3, max: 40, def: 12 }, turnSec: 25, note: { turnSec: 'مدة كل جولة' }, platforms: ALL3 },
    sniper:        { tags: ['compete'], platforms: ALL3 },
    battery:       { tags: ['reflex'], platforms: ALL3 },
    rou:           { tags: ['compete'], recOff: true, platforms: ALL3 },
    tmr:           { tags: ['reflex'], platforms: ALL3 },
    bomb:          { dim: '3d', tags: ['reflex', 'compete'], platforms: ALL3 },
    ll:            { tags: ['words', 'reflex'], platforms: ALL3 },
    wai:           { tags: ['words', 'iq'], platforms: ALL3 },
    rw:            { tags: ['words', 'reflex'], platforms: ALL3 },
    pgs:           { tags: ['iq'], platforms: ALL3 },
    cs:            { tags: ['reflex', 'compete'], platforms: ALL3 },
    lsc:           { tags: ['words', 'reflex'], platforms: ALL3 },
    box:           { tags: ['compete'], platforms: ALL3 },
    chairs:        { tags: ['reflex'], platforms: ALL3 },
    findball:      { dim: '3d', tags: ['iq'] },
    wr:            { tags: ['words', 'reflex'], platforms: ALL3 },
    draw:          { tags: ['words', 'iq'], platforms: ALL3 },
    tug:           { dim: '3d', tags: ['teams', 'reflex'], platforms: ALL3 },
    rlgl:          { tags: ['reflex'], turnSec: 90, note: { turnSec: 'مدة الجولة' }, platforms: ALL3 },
    maze:          { tags: ['iq'], players: { min: 2, max: 30, def: 12 }, platforms: ALL3 },
    tt10:          { tags: ['words', 'iq'], turnSec: 45, note: { turnSec: 'مؤقت السؤال عند تفعيله' }, platforms: ALL3 },
    glz:           { tags: ['words', 'iq'], players: { min: 2, max: 40, def: 20 }, turnSec: 15, note: { turnSec: 'زمن السؤال' }, platforms: ALL3 },
    'volcanic-lands': { tags: ['words', 'iq'], players: { min: 2, max: 60, def: 60 }, turnSec: 20, note: { turnSec: 'مدة السؤال' }, platforms: ALL3 },
    hz:            { tags: ['compete'], platforms: ALL3 },
    ig:            { tags: ['words', 'iq'], platforms: ALL3 },
    roulette3d:    { dim: '3d', tags: ['compete'], recOff: true },
    xo:            { tags: ['iq', 'compete'], players: { min: 2, max: 256 }, turnSec: 20, note: { turnSec: 'مدة دور اللاعب' } },
    ek:            { tags: ['iq'], platforms: ALL3 },
    almeezan:      { dim: '3d', tags: ['compete'], players: { min: 2, max: 100, def: 100 }, platforms: ALL3 },
    wesh:          { dim: '3d', tags: ['iq', 'reflex'], platforms: ALL3 },
    hq:            { tags: ['iq'] },
    latatayeh:     { dim: '3d', tags: ['iq'], platforms: ALL3 },
    harfnajat:     { dim: '3d', tags: ['words', 'reflex'], players: { min: 2, max: 120 }, turnSec: 20, note: { turnSec: 'زمن الإجابة' }, platforms: ALL3 },
    spaceodyssey:  { dim: '3d', tags: ['teams', 'words'] },
    colorrush:     { dim: '3d', tags: ['reflex', 'iq'], players: { min: 2, max: 400, def: 200 }, platforms: ALL3 },
    dustarena:     { dim: '3d', tags: ['reflex', 'compete'], players: { min: 2, max: 20, def: 20 }, turnSec: 12, note: { turnSec: 'زمن الإجابة' } },
    fg:            { tags: ['words'], turnSec: 20, note: { turnSec: 'مدة الجولة' } },
    lastcard:      { tags: ['compete'], turnSec: 20, note: { turnSec: 'مدة الدور' } },
    spot:          { tags: ['compete'], turnSec: 60, note: { turnSec: 'مدة الجولة' } },
    notwin:        { tags: ['iq'], turnSec: 30, note: { turnSec: 'مدة الجولة' } },
    dailymix:      { tags: ['compete'] },
    gamefusion:    { tags: ['compete'] }
  };

  /* عتبات المرشحات (موثّقة في الواجهة): تُطبَّق فقط على الألعاب التي تتوفر بياناتها */
  var PLAYER_BUCKETS = [
    { id: 'p30', name: 'حتى 30 لاعباً', test: function (m) { return m <= 30; } },
    { id: 'p100', name: '31 – 100 لاعب', test: function (m) { return m > 30 && m <= 100; } },
    { id: 'p100p', name: 'أكثر من 100', test: function (m) { return m > 100; } }
  ];
  var TIME_BUCKETS = [
    { id: 't15', name: 'سريعة (حتى 15 ث)', test: function (s) { return s <= 15; } },
    { id: 't30', name: 'متوسطة (16–30 ث)', test: function (s) { return s > 15 && s <= 30; } },
    { id: 't30p', name: 'طويلة (أكثر من 30 ث)', test: function (s) { return s > 30; } }
  ];

  function get(tag) { return G[tag] || null; }
  function playerBucket(tag) { var g = G[tag]; if (!g || !g.players) return null; for (var i = 0; i < PLAYER_BUCKETS.length; i++) if (PLAYER_BUCKETS[i].test(g.players.max)) return PLAYER_BUCKETS[i].id; return null; }
  function timeBucket(tag) { var g = G[tag]; if (!g || g.turnSec == null) return null; for (var i = 0; i < TIME_BUCKETS.length; i++) if (TIME_BUCKETS[i].test(g.turnSec)) return TIME_BUCKETS[i].id; return null; }
  return { TAGS: TAGS, GAMES: G, PLAYER_BUCKETS: PLAYER_BUCKETS, TIME_BUCKETS: TIME_BUCKETS, get: get, playerBucket: playerBucket, timeBucket: timeBucket };
});
