/*
 * طبقة عزل نسخة المعاينة (تُحقن أولاً في كل صفحة من نسخة المعاينة فقط — لا تدخل الموقع الأساسي).
 *  - مستخدم تجريبي وFirestore في ذاكرة المتصفح فقط (لا حسابات ولا نقاط حقيقية).
 *  - جسر بث محاكى داخل المتصفح بدل الجسر الحقيقي (لا بث حقيقي ولا سيرفر).
 *  - سياسة CSP في رأس كل صفحة (connect-src 'self') تمنع أي اتصال بخدمات الإنتاج حتى لو حاول كود ما ذلك.
 */
(function () {
  'use strict';
  if (window.__ehsPreview) return;
  var P = (window.__ehsPreview = { sockets: [], seq: 0, variant: window.__EHS_VARIANT || '?' });

  window.__fakeUser = { uid: 'preview', email: 'preview@example.invalid', displayName: 'preview_guest', getIdToken: function () { return Promise.resolve('preview'); } };
  window.__fakeDb = window.__fakeDb || {};
  window.__fakeDb['users/preview'] = { username: 'preview_guest', usernameLower: 'preview_guest', email: 'preview@example.invalid' };

  /* ---------------- جسر البث المحاكى ---------------- */
  var BRIDGE = /(ehsmaha[a-z0-9-]*\.onrender\.com|\/ws(\?|$))/i;
  function FakeSocket(url) {
    var self = this; this.url = String(url); this.readyState = 0; this.onopen = this.onmessage = this.onclose = this.onerror = null; this._l = {};
    if (!BRIDGE.test(this.url)) { setTimeout(function () { self.readyState = 3; self._emit('error', {}); self._emit('close', { code: 1006 }); }, 0); return; }
    setTimeout(function () {
      if (self.readyState === 3) return;
      self.readyState = 1; self._emit('open', {});
      self._data({ type: 'bridge_status', state: 'connected', message: 'محاكاة', srv: 99, timestamp: Date.now() });
      self._ping = setInterval(function () { self._data({ type: 'bridge_ping', t: Date.now() }); }, 4000);
      P.sockets.push(self);
    }, 250);
  }
  FakeSocket.prototype._emit = function (type, ev) {
    var h = this['on' + type]; if (h) { try { h.call(this, ev); } catch (e) { console.error(e); } }
    (this._l[type] || []).forEach(function (f) { try { f(ev); } catch (e) { console.error(e); } });
  };
  FakeSocket.prototype._data = function (obj) { if (this.readyState === 1) this._emit('message', { data: JSON.stringify(obj) }); };
  FakeSocket.prototype.addEventListener = function (t, f) { (this._l[t] = this._l[t] || []).push(f); };
  FakeSocket.prototype.removeEventListener = function (t, f) { this._l[t] = (this._l[t] || []).filter(function (x) { return x !== f; }); };
  FakeSocket.prototype.send = function () {};
  FakeSocket.prototype.close = function () {
    if (this.readyState === 3) return; this.readyState = 3; clearInterval(this._ping);
    var i = P.sockets.indexOf(this); if (i >= 0) P.sockets.splice(i, 1); var self = this; setTimeout(function () { self._emit('close', { code: 1000 }); }, 0);
  };
  FakeSocket.CONNECTING = 0; FakeSocket.OPEN = 1; FakeSocket.CLOSING = 2; FakeSocket.CLOSED = 3;
  window.WebSocket = FakeSocket;

  /* فحص صحة الجسر يُجاب محلياً */
  var realFetch = window.fetch;
  window.fetch = function (input, init) {
    var u = String((input && input.url) || input), x = null;
    try { x = new URL(u, location.href); } catch (e) {}
    if (x && x.origin !== location.origin && /(^|\.)onrender\.com$/.test(x.hostname)) return Promise.resolve(new Response(/health/.test(u) ? 'ok' : '{}', { status: 200, headers: { 'content-type': 'application/json' } }));
    return realFetch.apply(this, arguments);
  };

  /* ---------------- توليد مشاركين ورسائل محاكاة ---------------- */
  var NAMES = ['سارة', 'خالد', 'نورة', 'فهد', 'ريم', 'سلطان', 'لمى', 'ماجد', 'جود', 'تركي', 'هند', 'بدر', 'شهد', 'مشعل', 'دانة', 'راشد'];
  function send(text, id, nick) {
    var msg = { messages: [{ type: 'WebcastChatMessage', comment: text, timestamp: Date.now(), user: { uniqueId: id, nickname: nick, profilePictureUrl: '', isFollower: true, followKnown: true, followRole: 1, followInfo: { followStatus: 1 } } }] };
    P.sockets.forEach(function (s) { s._data(msg); });
  }
  /* count رسالة موزعة على spanMs. same=true: نفس المشاركين السابقين (إجابات)، وإلا مشاركون جدد (انضمام) */
  P.burst = function (count, text, spanMs, same) {
    var i = 0, base = same ? 0 : P.seq; if (!same) P.seq += count;
    var per = Math.max(0, (spanMs || 3000) / count);
    (function next() {
      var n = 0, batch = per < 16 ? Math.ceil(16 / Math.max(per, 0.5)) : 1;
      while (i < count && n++ < batch) { var k = base + i++; send(text, 'sim_' + k, NAMES[k % NAMES.length] + ' ' + (k + 1)); }
      if (i < count) setTimeout(next, Math.max(per, 16));
    })();
    return P.sockets.length;
  };
})();
