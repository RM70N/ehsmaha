'use strict';
// G2 — تكامل platformConnect('kick') داخل index.html الحقيقي: المحوّل + مكتبة kichat الحقيقيين، وكيك نفسه محاكى.
//   node tests/kick/platform-integration.test.js
const H = require('../bridge/harness');
const net = require('./fakenet');
const results = [];
const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 500) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await H.serveSite(); const browser = await H.launchBrowser();
  let st;
  const page = await H.newPage(browser, { query: '?debug=0', pre: async (p) => {
    st = await net.install(p, { plan: (slug) => ({ status: slug === 'ghostchan' ? 404 : 200, body: { id: 5, slug, user: { id: 1, username: slug }, chatroom: { id: slug === 'other' ? 22222 : 12345 } } }) });
  } });
  const R = (fn, arg) => page.evaluate(fn, arg);
  const waitFor = async (fn, arg, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(30); } return false; };
  await R(() => { window.cap = []; window.stat = []; homeRegisterGameListener('t', (e) => cap.push(e)); });
  check('محوّل كيك محمّل ومعرَّف بالصفحة الرئيسية', await R(() => typeof kickChatOpenWS === 'function' && typeof kickChatDiag === 'function' && typeof window['kickBridge' + 'OpenWS'] === 'undefined'));

  // أ) ربط بإدخال غير نظيف
  await R(() => platformConnect('kick', { username: '  @XQC ' }, homeDispatchToGameListeners, (p, s, i) => stat.push([p, s, i && i.code])));
  check('ربط كيك: الحالة connected + onStatus(connected)', await waitFor(() => homeConnState.kick && homeConnState.kick.state === 'connected' && stat.some((x) => x[1] === 'connected')), await R(() => ({ s: homeConnState.kick && homeConnState.kick.state, stat })));
  check('الجلب استُخدم باسم مطبَّع xqc (طلب واحد)', st.reqs.join() === 'xqc', st.reqs);
  await R(() => __kickNet.chat({ id: 'k1', user: 'Ali_Q', text: 'ادخل' }));
  await sleep(80);
  const c1 = await R(() => cap.flatMap((e) => e.messages.filter((m) => m && m.user)).map((m) => ({ u: m.user.uniqueId, raw: m.user.rawUniqueId, pf: m.user.platform, sp: m.sourcePlatform, txt: m.comment })));
  check('الرسالة وصلت للّعبة: uniqueId=kick:Ali_Q + sourcePlatform=kick', c1.length === 1 && c1[0].u === 'kick:Ali_Q' && c1[0].raw === 'Ali_Q' && c1[0].pf === 'kick' && c1[0].sp === 'kick' && c1[0].txt === 'ادخل', c1);
  await R(() => { __kickNet.chat({ id: 'k1', user: 'Ali_Q', text: 'ادخل' }); __kickNet.chat({ id: 'k2', user: 'sara', text: 'مرحبا' }); });
  await sleep(80);
  check('لا تكرار (نفس id + قناتا الشات)', (await R(() => cap.flatMap((e) => e.messages.filter((m) => m && m.user)).length)) === 2);

  // ب) تعدد المنصات وعزلها
  await R(() => { window.tw = {}; window.twitchOpenIRC = function (ch, onChat, onOpen) { tw.emit = (d, u, m) => onChat(d, u, m); tw.closed = 0; setTimeout(onOpen, 10); return { close() { tw.closed++; }, send() {}, readyState: 1 }; }; platformConnect('twitch', { username: 'tchan' }, homeDispatchToGameListeners, () => {}); });
  await waitFor(() => homeConnState.twitch && homeConnState.twitch.state === 'connected');
  await R(() => tw.emit('TUser', 'tuser', 'ادخل'));
  await sleep(60);
  const ids = await R(() => cap.flatMap((e) => e.messages.filter((m) => m && m.user)).map((m) => m.user.uniqueId));
  check('كيك وتويتش معاً: كل منصة بمعرّفها المركّب', ids.includes('kick:Ali_Q') && ids.includes('twitch:tuser'), ids);
  await R(() => platformDisconnect('kick'));
  await sleep(100);
  const iso = await R(() => ({ kick: !!homeConnections.kick, kstate: !!homeConnState.kick, tw: homeConnState.twitch.state, twClosed: tw.closed, open: __kickNet.open().length }));
  check('فصل كيك لا يمسّ تويتش، وسوكت كيك يُغلق', !iso.kick && !iso.kstate && iso.tw === 'connected' && iso.twClosed === 0 && iso.open === 0, iso);

  // ج) إعادة الاتصال بلا تكرار
  const before = await R(() => cap.flatMap((e) => e.messages.filter((m) => m && m.user)).length);
  await R(() => platformConnect('kick', { username: 'xqc' }, homeDispatchToGameListeners, (p, s) => stat.push([p, s])));
  check('إعادة ربط كيك بعد فصل', await waitFor(() => homeConnState.kick && homeConnState.kick.state === 'connected'));
  await R(() => __kickNet.chat({ id: 'r1', user: 'ReUser', text: 'x' }));
  await sleep(80);
  const after = await R(() => ({ n: cap.flatMap((e) => e.messages.filter((m) => m && m.user)).length, open: __kickNet.open().length }));
  check('بعد فصل/إعادة ربط: رسالة واحدة فقط وسوكت واحد مفتوح (لا اتصالات متراكمة)', after.n === before + 1 && after.open === 1, { before, after });

  // د) تبديل المستخدم أثناء الاتصال
  await R(() => platformConnect('kick', { username: 'other' }, homeDispatchToGameListeners, () => {}));
  check('تبديل الستريمر: يتصل بالجديد', await waitFor(() => homeConnState.kick.state === 'connected' && __kickNet.open().length === 1 && homeConnections.kick.username === 'other'));
  const n0 = await R(() => cap.flatMap((e) => e.messages.filter((m) => m && m.user)).length);
  await R(() => { __kickNet.chatroomId = 12345; __kickNet.chat({ id: 'old1', user: 'OldRoom', text: 'x' }); __kickNet.chatroomId = 22222; __kickNet.chat({ id: 'new1', user: 'NewRoom', text: 'x' }); });
  await sleep(100);
  const got = await R(() => cap.flatMap((e) => e.messages.filter((m) => m && m.user)).map((m) => m.user.rawUniqueId).slice(-3));
  check('بعد التبديل: رسائل القناة الجديدة فقط، والقديمة لا تصل ولا سوكت قديم', got.includes('NewRoom') && !got.includes('OldRoom') && (await R(() => __kickNet.open().length)) === 1 && (await R(() => cap.flatMap((e) => e.messages.filter((m) => m && m.user)).length)) === n0 + 1, got);

  // هـ) انقطاع ثم عودة داخلية
  await R(() => __kickNet.serverDrop());
  check('انقطاع الشبكة: المحوّل يعيد الاتصال داخلياً ويبقى connected', await waitFor(() => __kickNet.open().length === 1 && homeConnState.kick.state === 'connected', null, 6000));
  const nn = await R(() => cap.flatMap((e) => e.messages.filter((m) => m && m.user)).length);
  await R(() => { __kickNet.chat({ id: 'af1', user: 'AfterDrop', text: 'x' }); });
  await sleep(80);
  check('الرسائل تصل بعد العودة مرة واحدة', (await R(() => cap.flatMap((e) => e.messages.filter((m) => m && m.user)).length)) === nn + 1);

  // و) قناة غير موجودة
  await R(() => { stat.length = 0; platformDisconnect('kick'); platformConnect('kick', { username: 'ghostchan' }, homeDispatchToGameListeners, (p, s, i) => stat.push([p, s, i && i.code])); });
  const reqs0 = st.reqs.length;
  check('قناة غير موجودة: failed + user_not_found بلا إعادة محاولة', await waitFor(() => homeConnState.kick && homeConnState.kick.state === 'failed' && stat.some((x) => x[1] === 'failed' && x[2] === 'user_not_found')), await R(() => stat));
  await sleep(4800);
  check('لا إعادة محاولة بعد 4ث (retry timer)', st.reqs.length === reqs0 + 1 && (await R(() => homeConnState.kick.state)) === 'failed', { reqs0, now: st.reqs.length });

  const errs = page._errors;
  check('لا أخطاء JavaScript بالصفحة', errs.length === 0, errs);
  const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); await browser.close(); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
