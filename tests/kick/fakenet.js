'use strict';
// شبكة وهمية لاختبارات كيك: WebSocket بدل Pusher + اعتراض واجهة kick.com عبر Playwright.
// المكتبة (kichat.js) والمحوّل حقيقيان؛ المحاكى فقط الخادم البعيد.
//   const net = await require('./fakenet').install(page, { slug:'xqc', username:'XQC' })
const CHATROOM = 12345;

// يُحقن بالصفحة قبل أي سكربت
function initScript(chatroomId) {
  const Real = window.WebSocket;
  const net = window.__kickNet = { sockets: [], sent: [], mode: { openDelay: 5, subscribe: 'ok', pong: true, refuse: false, silent: false }, chatroomId };
  function FakeWS(url) {
    if (!/ws-us2\.pusher\.com/.test(String(url))) return new Real(...arguments);
    const s = this; s.url = String(url); s.readyState = 0; s.onopen = s.onmessage = s.onclose = s.onerror = null; s._closedBy = null;
    net.sockets.push(s);
    setTimeout(() => {
      if (s.readyState !== 0) return;
      if (net.mode.refuse) { s.readyState = 3; s.onerror && s.onerror({}); s.onclose && s.onclose({ code: 1006, reason: '' }); return; }
      s.readyState = 1; s.onopen && s.onopen({});
      s._push({ event: 'pusher:connection_established', data: JSON.stringify({ socket_id: '1.2', activity_timeout: 120 }) });
    }, net.mode.openDelay);
  }
  FakeWS.prototype._push = function (obj) { if (this.readyState === 1 && !net.mode.silent && this.onmessage) this.onmessage({ data: JSON.stringify(obj) }); };
  FakeWS.prototype.send = function (d) {
    let o; try { o = JSON.parse(d); } catch (e) { return; }
    net.sent.push(o);
    if (o.event === 'pusher:subscribe' && net.mode.subscribe === 'ok') setTimeout(() => this._push({ event: 'pusher_internal:subscription_succeeded', channel: o.data.channel, data: '{}' }), 2);
    if (o.event === 'pusher:ping' && net.mode.pong) setTimeout(() => this._push({ event: 'pusher:pong', data: '{}' }), 2);
  };
  FakeWS.prototype.close = function (code) {
    if (this.readyState >= 2) return;
    this.readyState = 2; this._closedBy = 'client';
    setTimeout(() => { this.readyState = 3; this.onclose && this.onclose({ code: code || 1000, reason: '' }); }, 1);
  };
  FakeWS.CONNECTING = 0; FakeWS.OPEN = 1; FakeWS.CLOSING = 2; FakeWS.CLOSED = 3;
  window.WebSocket = FakeWS;
  net.open = () => net.sockets.filter((s) => s.readyState === 1);
  net.serverDrop = () => net.open().forEach((s) => { s.readyState = 3; s._closedBy = 'server'; s.onclose && s.onclose({ code: 1006, reason: '' }); });
  // رسالة شات كما يرسلها كيك: تصل على قناتَي الشات معاً (لذلك يلزم إسقاط التكرار)
  net.chat = (m, single) => {
    const data = JSON.stringify(Object.assign({ id: m.id, chatroom_id: net.chatroomId, content: m.text, type: m.type || 'message', created_at: new Date().toISOString(), sender: { id: m.uid || 1, username: m.user, slug: String(m.user).toLowerCase(), identity: { color: '#fff', badges: m.badges || [] } } }, m.extra || {}));
    net.open().forEach((s) => {
      s._push({ event: 'App\\Events\\ChatMessageEvent', channel: 'chatrooms.' + net.chatroomId + '.v2', data });
      if (!single) s._push({ event: 'App\\Events\\ChatMessageEvent', channel: 'chatroom_' + net.chatroomId, data });
    });
  };
  // عدّاد مؤقتات نشطة (لإثبات عدم تسرّب المؤقتات بعد الإغلاق)
  const T = window.__timers = { to: new Set(), iv: new Set() };
  const sT = window.setTimeout, cT = window.clearTimeout, sI = window.setInterval, cI = window.clearInterval;
  window.setTimeout = function (fn, ms, ...a) { const id = sT(function () { T.to.delete(id); return typeof fn === 'function' ? fn.apply(this, arguments) : 0; }, ms, ...a); T.to.add(id); return id; };
  window.clearTimeout = function (id) { T.to.delete(id); return cT(id); };
  window.setInterval = function (fn, ms, ...a) { const id = sI(fn, ms, ...a); T.iv.add(id); return id; };
  window.clearInterval = function (id) { T.iv.delete(id); return cI(id); };
}

// plan(slug, n) => {status, body} | {abort:true} | {html:true} | {delay:ms,...}
async function install(page, opts = {}) {
  const state = { reqs: [], plan: null, chatroomId: opts.chatroomId || CHATROOM };
  const info = (slug, user) => ({ id: 777, slug, user: { id: 9, username: user || slug.toUpperCase() }, chatroom: { id: state.chatroomId } });
  state.info = info;
  state.plan = opts.plan || ((slug) => ({ status: 200, body: info(slug) }));
  await page.addInitScript(initScript, state.chatroomId);
  await page.route(/^https:\/\/kick\.com\/api\/v2\/channels\/[^/]+\/info/, async (route) => {
    const slug = decodeURIComponent(route.request().url().match(/channels\/([^/]+)\/info/)[1]);
    state.reqs.push(slug);
    const n = state.reqs.length;
    const p = await state.plan(slug, n);
    const cors = { 'access-control-allow-origin': '*' };
    if (p.delay) await new Promise((r) => setTimeout(r, p.delay));
    if (p.abort) return route.abort('failed');
    if (p.html) return route.fulfill({ status: 200, headers: cors, contentType: 'text/html', body: '<html>Just a moment...</html>' });
    return route.fulfill({ status: p.status, headers: cors, contentType: 'application/json', body: JSON.stringify(p.body || {}) });
  });
  return state;
}
module.exports = { install, initScript, CHATROOM };
