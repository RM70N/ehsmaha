'use strict';
// G4 — تراجعي: لعبتان (box وcw) عبر تويتش بعد التعديل: ربط ← انضمام ← لعب ← إيقاف. (تويتش محاكى بنفس طريقة platforms-smoke.)
// ويتأكد أن كيك لا يُفتح بالخطأ (لا اتصال كيك ولا طلب kick.com) أثناء ذلك.
//   node tests/kick/regression-twitch.test.js
const H = require('../bridge/harness'); const net = require('./fakenet'); const games = require('../bridge/games');
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await H.serveSite(); const browser = await H.launchBrowser(); let st;
  const page = await H.newPage(browser, { query: '?debug=1', pre: async (p) => { st = await net.install(p); } });
  await page.evaluate(() => {
    window.tw = { emit: null, closed: 0, opened: 0 };
    window.twitchOpenIRC = function (ch, onChat, onOpen, onClose) { tw.emit = (d, u, m) => onChat(d, u, m); tw.opened++; setTimeout(onOpen, 10); return { close() { tw.closed++; }, send() {}, readyState: 1 }; };
    platformConnect('twitch', { username: 'tchan' }, homeDispatchToGameListeners, () => {});
    localStorage.setItem(STREAMER_USER_STORAGE_KEY, 'tchan'); localStorage.setItem(HOME_CONNECTED_PLATFORM_KEY, 'twitch');
  });
  await sleep(300);
  check('تويتش متصل عبر المسار الموحّد', await page.evaluate(() => homeConnState.twitch.state === 'connected'));
  for (const tag of ['box', 'cw']) {
    const g = JSON.parse(JSON.stringify(games.find((x) => x.tag === tag)));
    await page.evaluate(() => { try { goHome(); } catch (e) {} });
    await page.evaluate((t) => { gamePlatform[t] = 'twitch'; }, tag);
    const l = await H.launch(page, g);
    check(tag + ': أُطلقت اللعبة بلا خطأ وسجّلت مستمعها', !l.err && l.listeners.includes(tag), l);
    const names = ['TwA', 'TwB', 'TwC'];
    await page.evaluate(([n, kw]) => n.forEach((u) => tw.emit(u, u.toLowerCase(), kw)), [names, g.kw]);
    await sleep(500);
    const joined = await page.evaluate(([e]) => [...(0, eval)(e).keys()], [g.pmap]);
    check(tag + ': انضمام 3 مستخدمين تويتش (twitch:…)', names.every((u) => joined.includes('twitch:' + u.toLowerCase())), joined);
    const r = await page.evaluate(async (fn) => { try { await window[fn](); return null; } catch (e) { return e.message; } }, tag === 'box' ? 'startBoxRound' : 'startCountryWarRound');
    await sleep(600);
    check(tag + ': بدء الجولة بلا أخطاء', r === null, r);
    await page.evaluate(() => { try { goHome(); } catch (e) {} });
    await sleep(300);
    check(tag + ': الإيقاف يزيل المستمع ويُبقي اتصال تويتش', await page.evaluate(() => !homeGameListeners.box && !homeGameListeners.cw && homeConnState.twitch.state === 'connected' && tw.closed === 0));
  }
  check('لم يُفتح أي اتصال كيك ولا طلب لـkick.com أثناء ذلك', st.reqs.length === 0 && (await page.evaluate(() => __kickNet.sockets.length)) === 0, st.reqs);
  check('لا أخطاء صفحة', page._errors.length === 0, page._errors.slice(0, 3));
  const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); await browser.close(); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
