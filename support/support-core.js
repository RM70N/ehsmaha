/* الدعم (المرحلة 2 / المشروع 6): منطق نقي بلا DOM — التحقق من التذكرة والرد، الحالات، وترتيب القوائم.
 * التذكرة وثيقة supportTickets/{id} (النص الأول داخلها) + رسائل فرعية messages/{id} للردود + ملاحظات داخلية منفصلة
 * supportNotes/{id}/items (لا يقرؤها المستخدم أبداً). لا مرفقات: Firebase Storage غير مستخدم في المنصة. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.EhsSupportCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TYPES = { problem: 'مشكلة', suggestion: 'اقتراح', question: 'سؤال' };
  var CATS = { account: 'الحساب والدخول', game: 'لعبة أو جولة', stream: 'البث والاتصال', rewards: 'النقاط والإطارات والإنجازات', idea: 'فكرة جديدة', other: 'أخرى' };
  var STATUS = { open: 'مفتوحة', pending: 'بانتظار ردّك', resolved: 'تم الحل', closed: 'مغلقة' };
  var PRIO = { low: 'منخفضة', normal: 'عادية', high: 'عالية' };
  var SUBJ_MIN = 3, SUBJ_MAX = 80, BODY_MIN = 10, BODY_MAX = 2000, MSG_MAX = 2000, NOTE_MAX = 1000, COOLDOWN_MS = 120000, OPEN_MAX = 10;

  function clean(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\r\n?/g, '\n').replace(/\n{4,}/g, '\n\n\n').trim().slice(0, max); }
  function oneLine(s, max) { return clean(s, max).replace(/\s+/g, ' '); }

  /* يتحقق ويعيد القيم المنظّفة؛ errors رسائل عربية تُعرض للمستخدم */
  function validateTicket(t, ctx) {
    ctx = ctx || {}; var e = [], v = {
      type: TYPES[t && t.type] ? t.type : 'problem', category: CATS[t && t.category] ? t.category : 'other',
      subject: oneLine(t && t.subject, SUBJ_MAX), body: clean(t && t.body, BODY_MAX), page: oneLine(t && t.page, 40)
    };
    if (v.subject.length < SUBJ_MIN) e.push('اكتب عنواناً لا يقل عن ' + SUBJ_MIN + ' أحرف.');
    if (v.body.length < BODY_MIN) e.push('اشرح الموضوع بما لا يقل عن ' + BODY_MIN + ' أحرف.');
    if (ctx.openCount != null && ctx.openCount >= OPEN_MAX) e.push('لديك ' + OPEN_MAX + ' تذاكر مفتوحة؛ أغلق بعضها قبل فتح جديدة.');
    if (ctx.lastAt && ctx.now && ctx.now - ctx.lastAt < COOLDOWN_MS) e.push('انتظر قليلاً قبل إرسال تذكرة جديدة (دقيقتان بين كل تذكرة).');
    return { ok: !e.length, errors: e, value: v };
  }
  function validateMessage(text) { var v = clean(text, MSG_MAX); return { ok: v.length >= 1, value: v, errors: v.length ? [] : ['اكتب نص الرد.'] }; }
  function validateNote(text) { var v = clean(text, NOTE_MAX); return { ok: v.length >= 1, value: v, errors: v.length ? [] : ['اكتب نص الملاحظة.'] }; }

  /* انتقالات الحالة المسموحة */
  function userCan(status) { return { reply: status !== 'closed', close: status !== 'closed', reopen: status === 'resolved' || status === 'closed' }; }
  function afterUserReply(status) { return status === 'closed' ? 'closed' : 'open'; }
  function afterStaffReply(status) { return status === 'closed' ? 'closed' : 'pending'; }

  /* ترتيب قائمة المستخدم: غير المقروء أولاً ثم الأحدث تحديثاً */
  function sortMine(list) { return list.slice().sort(function (a, b) { return (b.userUnread ? 1 : 0) - (a.userUnread ? 1 : 0) || (b.updatedAt || 0) - (a.updatedAt || 0); }); }
  /* ترتيب لوحة الإدارة: الأولوية ثم غير المقروء ثم الأقدم تحديثاً للمفتوحة */
  function sortStaff(list) {
    var pr = { high: 0, normal: 1, low: 2 }, act = function (t) { return t.status === 'open' || t.status === 'pending' ? 0 : 1; };
    return list.slice().sort(function (a, b) { return act(a) - act(b) || (pr[a.priority] != null ? pr[a.priority] : 1) - (pr[b.priority] != null ? pr[b.priority] : 1) || (b.staffUnread ? 1 : 0) - (a.staffUnread ? 1 : 0) || (b.updatedAt || 0) - (a.updatedAt || 0); });
  }
  function counts(list) { var c = { open: 0, pending: 0, resolved: 0, closed: 0 }; list.forEach(function (t) { if (c[t.status] != null) c[t.status]++; }); return c; }
  function shortId(id) { return String(id || '').slice(-6).toUpperCase(); }

  return { TYPES: TYPES, CATS: CATS, STATUS: STATUS, PRIO: PRIO, SUBJ_MAX: SUBJ_MAX, BODY_MAX: BODY_MAX, MSG_MAX: MSG_MAX, NOTE_MAX: NOTE_MAX, COOLDOWN_MS: COOLDOWN_MS, OPEN_MAX: OPEN_MAX, clean: clean, validateTicket: validateTicket, validateMessage: validateMessage, validateNote: validateNote, userCan: userCan, afterUserReply: afterUserReply, afterStaffReply: afterStaffReply, sortMine: sortMine, sortStaff: sortStaff, counts: counts, shortId: shortId };
});
