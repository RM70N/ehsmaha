'use strict';
// G1 — اختبار وحدة محوّل كيك (kick-chat-adapter.js + مكتبة kichat.js الحقيقية) بمتصفح حقيقي.
// الخادم البعيد وحده محاكى (WebSocket وهمي بدل Pusher + اعتراض kick.com).
//   node tests/kick/adapter-unit.test.js
const H = require('../bridge/harness');
const net = require('./fakenet');
const results = []; const names = [];
const check = (n, ok, d) => { results.push(!!ok); names.push(n); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 500) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FAST = { emitProgress: true, backoffBaseMs: 20, backoffMaxMs: 100, fetchTimeoutMs: 300, joinTimeoutMs: 300, pingMs: 40, stallMs: 150, maxFailures: 7, blockedMaxFailures: 7 };

(async () => {
  await H.serveSite(); const browser = await H.launchBrowser();
  async function fresh(opts) {
    const ctx = await browser.newContext(); const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    page._errs = errs;
    const st = await net.install(page, opts);
    await page.goto('http://localhost:8765/tests/kick/blank.html', { waitUntil: 'load' });
    await page.evaluate((f) => {
      Object.assign(kickChatOpenWS.config, f);
      window.T = { open(name) { const r = { events: [], opened: 0, closes: [], t0: performance.now(), msgs: () => r.events.filter((e) => e.messages).map((e) => e.messages[0]), st: () => r.events.filter((e) => e.type === 'bridge_status') };
        r.ws = kickChatOpenWS(name, (e) => r.events.push(e), () => r.opened++, (c) => r.closes.push(Object.assign({}, c, { t: performance.now() - r.t0 })));
        window.__r = r; return r; } };
    }, FAST);
    return { page, st };
  }
  const R = (page, fn, arg) => page.evaluate(fn, arg);
  async function waitFor(page, fn, arg, ms = 4000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(25); } return false; }

  // ---- 1) التطبيع
  {
    const { page } = await fresh();
    const cases = [
      ['xqc', 'xqc'], ['@XQC', 'xqc'], ['  kick.com/xqc  ', 'xqc'], ['https://www.kick.com/Xqc/', 'xqc'], ['m.kick.com/xqc?x=1', 'xqc'], ['kick.com/xqc/videos', 'xqc'],
      ['‏xqc​', 'xqc'], ['@@my_name', 'my_name'], ['kick:XQC', 'xqc'], ['  @Kick:Xqc ', 'xqc'], ['kick:kick.com/xqc', 'xqc'], ['http://kick.com/a-b_c#x', 'a-b_c'],
      ['', null], ['   ', null], ['ab', null], ['x'.repeat(26), null], ['bad name', null], ['https://twitch.tv/xqc', null], ['kick.com/', null], ['a/b', null], ['@', null], ['اسم', null],
    ];
    const out = await R(page, (cs) => cs.map(([i]) => { const r = kickChatOpenWS.normalize(i); return r.ok ? r.slug : null; }), cases);
    cases.forEach(([i, want], k) => check('تطبيع: ' + JSON.stringify(i) + ' → ' + JSON.stringify(want), out[k] === want, out[k]));
    await page.context().close();
  }

  // ---- 2) تسلسل الانضمام الطبيعي + التحويل + إسقاط التكرار + طلب جلب واحد
  {
    const { page, st } = await fresh();
    await R(page, () => T.open('@XQC'));
    check('onOpen يُطلق بعد الاشتراك', await waitFor(page, () => __r.opened === 1));
    const ev = await R(page, () => ({ opened: __r.opened, rs: __r.ws.readyState, st: __r.st().map((s) => s.state + (s.stage ? ':' + s.stage : '')) }));
    check('تسلسل الحالات: connecting ← lib/info/socket/join ← connected', ev.st[0] === 'connecting' && ['progress:lib', 'progress:info', 'progress:socket', 'progress:join'].every((x) => ev.st.includes(x)) && ev.st[ev.st.length - 1] === 'connected', ev.st);
    check('readyState=1 و onOpen مرة واحدة', ev.rs === 1 && ev.opened === 1, ev);
    check('طلب جلب واحد فقط لمعلومات القناة (المكتبة تجلب مرتين عادةً)', st.reqs.length === 1 && st.reqs[0] === 'xqc', st.reqs);
    const subs = await R(page, () => __kickNet.sent.filter((s) => s.event === 'pusher:subscribe').map((s) => s.data.channel));
    check('الاشتراك بقناتَي الشات فقط (لا قنوات الأحداث/التوقعات)', subs.length === 2 && subs.includes('chatrooms.12345.v2') && subs.includes('chatroom_12345'), subs);
    await R(page, () => { __kickNet.chat({ id: 'm1', user: 'KhaledAli', text: 'مرحبا' }); __kickNet.chat({ id: 'm2', user: 'sara_x', text: 'ادخل ١٢٣', badges: [{ type: 'moderator' }] }); });
    await sleep(60);
    const msgs = await R(page, () => __r.msgs());
    check('رسالتان فقط (قناة الشات المزدوجة لا تضاعف)', msgs.length === 2, msgs.length);
    check('الرسالة تحمل id نصياً (لإسقاط التكرار في platformConnect)', msgs[0].id === 'm1' && msgs[1].id === 'm2', msgs.map((x) => x.id));
    const m = msgs[0];
    check('شكل الرسالة كالجسر القديم: WebcastChatMessage + uniqueId بحالة الأحرف الأصلية + isFollower', m.type === 'WebcastChatMessage' && m.comment === 'مرحبا' && m.user.uniqueId === 'KhaledAli' && m.user.nickname === 'KhaledAli' && m.user.profilePictureUrl === '' && m.user.followRole === 1 && m.user.isFollower === true && m.user.followInfo.followStatus === 1 && typeof m.timestamp === 'number', m);
    check('الحدث مغلّف {messages:[…]}', await R(page, () => __r.events.filter((e) => e.messages).every((e) => Array.isArray(e.messages) && e.messages.length === 1)));
    // رسالة بنفس المعرّف من ضمن reconnect لاحقاً لا تتكرر
    await R(page, () => __kickNet.chat({ id: 'm1', user: 'KhaledAli', text: 'مرحبا' }));
    await sleep(40);
    check('نفس معرّف الرسالة لا يُمرَّر مرتين', (await R(page, () => __r.msgs().length)) === 2);
    check('لا أخطاء صفحة', page._errs.length === 0, page._errs);
    await page.context().close();
  }

  // ---- 3) صيغة _ و -
  {
    const { page, st } = await fresh({ plan: (slug) => (slug === 'my_name' ? { status: 404, body: {} } : { status: 200, body: { id: 5, slug: 'my-name', user: { id: 1, username: 'My_Name' }, chatroom: { id: 12345 } } }) });
    await R(page, () => T.open('my_name'));
    check('my_name ← 404 ثم my-name ينجح', await waitFor(page, () => __r.opened === 1) && st.reqs.join() === 'my_name,my-name', st.reqs);
    await page.context().close();
  }

  // ---- 4) قناة غير موجودة / اسم غير صالح
  {
    const { page, st } = await fresh({ plan: () => ({ status: 404, body: {} }) });
    await R(page, () => T.open('nobodyhere'));
    check('قناة غير موجودة: onClose(4404) مرة واحدة بلا onOpen', await waitFor(page, () => __r.closes.length === 1));
    const r = await R(page, () => ({ c: __r.closes, opened: __r.opened, st: __r.st().filter((s) => s.state === 'error'), rs: __r.ws.readyState }));
    check('رمز 4404 + bridge_status error/user_not_found/fatal', r.c[0].code === 4404 && r.opened === 0 && r.st[0] && r.st[0].code === 'user_not_found' && r.st[0].fatal === true && r.rs === 3, r);
    await sleep(300);
    check('بلا إعادة محاولة بعد 404 (طلب واحد)', st.reqs.length === 1 && (await R(page, () => __r.closes.length)) === 1, st.reqs);
    check('لا مؤقتات معلّقة للمحوّل بعد الفشل النهائي', await R(page, () => __timers.iv.size === 0));
    await R(page, () => T.open('a/b'));
    check('اسم غير صالح: onClose(4404) غير متزامن (بعد عودة الدالة)', await waitFor(page, () => __r.closes.length === 1 && __r.closes[0].code === 4404));
    await page.context().close();
  }

  // ---- 5) فشل مؤقت ثم نجاح، و6 إخفاقات
  {
    const { page, st } = await fresh({ plan: (s, n) => (n <= 2 ? { status: 500, body: {} } : { status: 200, body: { id: 5, slug: s, user: { id: 1, username: s }, chatroom: { id: 12345 } } }) });
    await R(page, () => T.open('xqc'));
    check('إخفاقان مؤقتان ثم نجاح: onOpen مرة واحدة', await waitFor(page, () => __r.opened === 1, null, 6000) && st.reqs.length === 3, st.reqs);
    const rc = await R(page, () => __r.st().filter((s) => s.state === 'reconnecting').length);
    check('أُعلنت حالة reconnecting بين المحاولات', rc === 2, rc);
    await page.context().close();
  }
  {
    const { page, st } = await fresh({ plan: () => ({ status: 500, body: {} }) });
    await R(page, () => T.open('xqc'));
    check('7 إخفاقات متتالية (محاولة + 6 إعادات) ← onClose(1006)', await waitFor(page, () => __r.closes.length === 1, null, 8000));
    const r = await R(page, () => ({ c: __r.closes[0], opened: __r.opened, iv: __timers.iv.size }));
    check('1006 مرة واحدة، بلا onOpen، 7 طلبات بالضبط، لا مؤقتات', r.c.code === 1006 && r.opened === 0 && st.reqs.length === 7 && r.iv === 0, { r, n: st.reqs.length });
    const fin = await R(page, () => __r.st().filter((s) => s.state === 'error').map((s) => ({ fatal: s.fatal, code: s.code })));
    check('الفشل بعد استنفاد المحاولات: bridge_status error غير قاتل (fatal=false) ثم onClose', fin.length === 1 && fin[0].fatal === false && fin[0].code === 'server_error', fin);
    const gaps = await R(page, () => __r.st().filter((s) => s.state === 'reconnecting').map((s) => s.attempt));
    check('تسلسل رقم المحاولة بإعلانات reconnecting: 1..6', gaps.join() === '1,2,3,4,5,6', gaps);
    await page.context().close();
  }

  // ---- 6) تصنيف الحظر (Cloudflare/CORS/صفحة تحقق)
  for (const [label, plan, kind] of [['403 (Cloudflare)', () => ({ status: 403, body: {} }), 'blocked_403'], ['فشل شبكة/CORS', () => ({ abort: true }), 'network_or_cors'], ['صفحة HTML بحالة 200', () => ({ html: true }), 'blocked_challenge']]) {
    const { page, st } = await fresh({ plan });
    await R(page, () => T.open('xqc'));
    await waitFor(page, () => __r.closes.length === 1, null, 5000);
    const r = await R(page, () => ({ c: __r.closes[0], st: __r.st().filter((s) => s.state === 'error') }));
    check('تصنيف ' + label + ' ← ' + kind + ' (7 محاولات ثم 1006 بسبب واضح)', r.c && r.c.code === 1006 && r.c.reason === kind && r.st[0].code === kind && st.reqs.length === 7, { r, n: st.reqs.length });
    await page.context().close();
  }

  // ---- 7) انقطاع بعد الاتصال: إعادة اتصال بلا onOpen ثانٍ ولا جلب جديد
  {
    const { page, st } = await fresh();
    await R(page, () => T.open('xqc'));
    await waitFor(page, () => __r.opened === 1);
    await R(page, () => __kickNet.chat({ id: 'a1', user: 'u1', text: 'قبل' }));
    await R(page, () => __kickNet.serverDrop());
    check('بعد الانقطاع: يعود مشتركاً (socket جديد)', await waitFor(page, () => __kickNet.open().length === 1 && __r.ws.readyState === 1 && __r.st().some((s) => s.state === 'reconnecting'), null, 5000));
    await R(page, () => __kickNet.chat({ id: 'a2', user: 'u2', text: 'بعد' }));
    await sleep(60);
    const r = await R(page, () => ({ opened: __r.opened, closes: __r.closes.length, texts: __r.msgs().map((m) => m.comment), sockets: __kickNet.sockets.length, states: __r.st().map((s) => s.state) }));
    check('onOpen لم يتكرر ولا onClose، والرسائل بعد العودة تصل', r.opened === 1 && r.closes === 0 && r.texts.join('|') === 'قبل|بعد', r);
    check('إعادة الاتصال لم تجلب معلومات القناة ثانيةً', st.reqs.length === 1, st.reqs);
    check('أُعلنت connected مرتين (أول مرة + عند العودة)', r.states.filter((s) => s === 'connected').length === 2, r.states);
    // اتصال ميت صامت (بلا close): يُكتشف بحارس الصمت
    await R(page, () => { __kickNet.mode.pong = false; __kickNet.mode.silent = true; });
    check('اتصال صامت (لا pong) ← يُكتشف ويُعاد الاتصال', await waitFor(page, () => __kickNet.sockets.length >= 3, null, 3000));
    await R(page, () => { __kickNet.mode.pong = true; __kickNet.mode.silent = false; });
    await page.context().close();
  }

  // ---- 7ب) حدث online/visibility يعجّل إعادة المحاولة بدل انتظار التراجع
  {
    const { page, st } = await fresh({ plan: (s, n) => (n <= 1 ? { status: 500, body: {} } : { status: 200, body: { id: 5, slug: s, user: { id: 1, username: s }, chatroom: { id: 12345 } } }) });
    await R(page, () => { kickChatOpenWS.config.backoffBaseMs = 30000; kickChatOpenWS.config.backoffMaxMs = 30000; T.open('xqc'); });
    await waitFor(page, () => __r.st().some((s) => s.state === 'reconnecting'));
    await sleep(100);
    const before = st.reqs.length;
    await R(page, () => window.dispatchEvent(new Event('online')));
    check('حدث online أثناء انتظار التراجع (30ث) يعجّل المحاولة فوراً وينجح', await waitFor(page, () => __r.opened === 1, null, 3000) && st.reqs.length === before + 1, { before, now: st.reqs.length });
    await R(page, () => __r.ws.close(1000));
    const n2 = st.reqs.length; await R(page, () => window.dispatchEvent(new Event('online'))); await sleep(100);
    check('بعد الإغلاق المقصود: online لا يفعل شيئاً (المستمعون أُزيلوا)', st.reqs.length === n2 && (await R(page, () => __kickNet.open().length)) === 0);
    await page.context().close();
  }

  // ---- 8) اشتراك لا يكتمل (مهلة)
  {
    const { page } = await fresh();
    await R(page, () => { __kickNet.mode.subscribe = 'none'; T.open('xqc'); });
    check('اشتراك لا يكتمل ← join_timeout ثم إعادة محاولات ثم 1006', await waitFor(page, () => __r.closes.length === 1, null, 9000));
    check('السبب join_timeout', (await R(page, () => __r.closes[0].reason)) === 'join_timeout');
    await page.context().close();
  }

  // ---- 9) إغلاق مقصود: صامت ونظيف
  {
    const { page, st } = await fresh();
    await R(page, () => T.open('xqc'));
    await waitFor(page, () => __r.opened === 1);
    await R(page, () => __r.ws.close(1000));
    await sleep(150);
    const r = await R(page, () => ({ closes: __r.closes.length, rs: __r.ws.readyState, iv: __timers.iv.size, open: __kickNet.open().length, sockets: __kickNet.sockets.length }));
    check('close(1000): لا onClose، readyState=3، السوكت أُغلق، لا مؤقتات دورية', r.closes === 0 && r.rs === 3 && r.open === 0 && r.iv === 0, r);
    await R(page, () => { __r.ws.close(1000); __r.ws.close(); });
    check('close مكرر آمن', true);
    await R(page, () => __kickNet.chat({ id: 'z', user: 'u', text: 'x' }));
    await sleep(100);
    check('لا رسائل بعد الإغلاق ولا إعادة اتصال', (await R(page, () => ({ m: __r.msgs().length, s: __kickNet.sockets.length }))).m === 0 && (await R(page, () => __kickNet.sockets.length)) === 1);
    // إغلاق أثناء انتظار إعادة المحاولة
    await R(page, () => { __kickNet.mode.refuse = false; });
    await page.context().close();
  }
  {
    // إغلاق أثناء الجلب، وأثناء انتظار backoff، وأثناء تحميل المكتبة
    const { page, st } = await fresh({ plan: () => ({ delay: 200, status: 500, body: {} }) });
    await R(page, () => T.open('xqc'));
    await sleep(60);
    await R(page, () => __r.ws.close(1000));
    await sleep(700);
    check('إغلاق أثناء الجلب: لا onClose ولا طلبات إضافية', (await R(page, () => __r.closes.length)) === 0 && st.reqs.length === 1, st.reqs);
    await R(page, () => T.open('xqc'));
    await sleep(320);
    await R(page, () => __r.ws.close(1000));
    const n = st.reqs.length; await sleep(500);
    check('إغلاق أثناء انتظار إعادة المحاولة: لا طلب جديد', st.reqs.length === n && (await R(page, () => __r.closes.length)) === 0, { n, now: st.reqs.length });
    await page.context().close();
  }

  // ---- 10) محتوى الرسائل
  {
    const { page } = await fresh();
    await R(page, () => T.open('xqc')); await waitFor(page, () => __r.opened === 1);
    await R(page, () => {
      __kickNet.chat({ id: 'e1', user: 'A_b', text: '[emote:37226:KEKW] مرحبا [emote:1:x]' });
      __kickNet.chat({ id: 'e2', user: 'B', text: '[emote:37226:KEKW]' });                    // إيموجي فقط ← تُسقط
      __kickNet.chat({ id: 'e3', user: 'C', text: 'رد', type: 'reply', extra: { metadata: { original_sender: { username: 'A_b' }, original_message: { id: 'e1', content: 'x' } } } });
      __kickNet.chat({ id: 'e4', user: 'D', text: '‏١٢٣​  ' });
      __kickNet.chat({ id: 'e5', user: 'E', text: '   ' });
      __kickNet.chat({ id: 'e6', user: 'F', text: 'x', extra: { sender: null } });
      __kickNet.chat({ id: 'e7', user: 'G', text: 'hello', type: 'other' });
    });
    await sleep(80);
    const t = await R(page, () => __r.msgs().map((m) => m.user.uniqueId + ':' + m.comment));
    check('إيموجي كيك المخصّصة تُحذف من النص', t[0] === 'A_b:مرحبا', t);
    check('رسالة إيموجي فقط تُسقط', !t.some((x) => x.startsWith('B:')), t);
    check('الرد (reply) يمرّ بنصه', t.includes('C:رد'), t);
    check('رموز الاتجاه والأحرف الصفرية تُنظّف', t.includes('D:١٢٣'), t);
    check('رسالة فارغة/بلا مرسل/نوع غريب تُسقط', t.length === 3 && !t.some((x) => /^[EFG]:/.test(x)), t);
    await page.context().close();
  }

  // ---- 11) أداء: 1000 رسالة
  {
    const { page } = await fresh();
    await R(page, () => T.open('xqc')); await waitFor(page, () => __r.opened === 1);
    const r = await R(page, async () => {
      const t0 = performance.now();
      for (let i = 0; i < 1000; i++) __kickNet.chat({ id: 'b' + i, user: 'U' + (i % 50), text: 'رسالة ' + i });
      const ms = performance.now() - t0;
      return { ms, n: __r.msgs().length };
    });
    check('1000 رسالة سريعة (على قناتين = 2000 إطار): كلها تصل مرة واحدة بدون تكرار، وبزمن معقول', r.n === 1000 && r.ms < 2000, r);
    await page.context().close();
  }

  // ---- 12) فشل تحميل المكتبة، وخطاف الاختبار
  {
    const ctx = await browser.newContext(); const page = await ctx.newPage();
    await net.install(page);
    let vReq = 0;
    await page.route('**/vendor/kichat.browser.min.js*', (r) => { vReq++; return r.fulfill({ status: 404, body: 'no' }); });
    await page.goto('http://localhost:8765/tests/kick/blank.html');
    await page.evaluate((f) => { Object.assign(kickChatOpenWS.config, f, { maxFailures: 3 }); window.rec = { ev: [], closes: [], opened: 0 }; kickChatOpenWS('xqc', (e) => rec.ev.push(e), () => rec.opened++, (c) => rec.closes.push(c)); }, FAST);
    check('فشل تحميل المكتبة: onClose(1006) بسبب lib_load بعد المحاولات', await waitFor(page, () => rec.closes.length === 1, null, 5000));
    const c = await page.evaluate(() => rec.closes[0]);
    check('السبب lib_load ومحاولات تحميل متعددة', c.code === 1006 && c.reason === 'lib_load' && vReq >= 3, { c, vReq });
    // الخطاف: صنف بديل يُستخدم بدل المكتبة
    const used = await page.evaluate(async () => {
      let created = 0;
      window.__KICK_CHAT_CLASS_FOR_TEST = class { constructor() { created++; this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); } async join() { setTimeout(() => (this.h.message || []).forEach((f) => f({ id: 't1', content: 'x', sender: { username: 'TT' } })), 5); return {}; } connect() {} close() {} };
      window.rec2 = { ev: [], opened: 0 };
      kickChatOpenWS.config.joinTimeoutMs = 500; kickChatOpenWS.config.stallMs = 100000; // الصنف الوهمي لا يرسل إطارات raw
      const w = kickChatOpenWS('xqc', (e) => rec2.ev.push(e), () => rec2.opened++, () => {});
      await new Promise((r) => setTimeout(r, 400));
      w.close(1000);
      return { created, opened: rec2.opened, msg: rec2.ev.filter((e) => e.messages).map((e) => e.messages[0].user.uniqueId) };
    });
    check('الخطاف __KICK_CHAT_CLASS_FOR_TEST يعمل (صنف بديل عن المكتبة)', used.created === 1 && used.opened === 1 && used.msg[0] === 'TT', used);
    await ctx.close();
  }

  const ok = results.filter(Boolean).length;
  console.log('\n' + ok + '/' + results.length + ' passed');
  require('fs').writeFileSync(require('path').join(__dirname, 'last-unit-results.json'), JSON.stringify({ ok, total: results.length, items: names.map((n, i) => [n, results[i]]) }, null, 1));
  await browser.close(); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
