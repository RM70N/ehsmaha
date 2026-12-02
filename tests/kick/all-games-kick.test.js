'use strict';
// G3 — كل لعبة بالموقع عبر مسار كيك الجديد (kickChatOpenWS + مكتبة kichat الحقيقية داخل index.html الحقيقي).
// كيك نفسه محاكى (WebSocket وهمي + kick.com معترَض). لكل لعبة: اتصال ← انضمام بالكلمة ← انقطاع وتعافٍ ← بدء لعب ← إيقاف ← قناة غير موجودة.
//   node tests/kick/all-games-kick.test.js [FROM] [TO]   → يطبع جدولاً ويكتب last-games-results.json
const H = require('../bridge/harness');
const games = require('../bridge/games');
const net = require('./fakenet');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FROM = Number(process.argv[2] || 1), TO = Number(process.argv[3] || 99);
const CAPS = { cr: ['cr-maxracers', 30], mz: ['mz-maxplayers', 30], ev: ['ev-maxplayers', 40], rlgl: ['rlgl-max-players', 50], glz: ['glz-maxplayers', 40], 'volcanic-lands': ['volcanic-lands-maxplayers', 60], cannon: ['cannon-s-max', 100] };
const ROUND = { gw: 'gwStartRound', main: 'startRound', sniper: 'startSniperRound', hz: 'startHzRound', rou: 'startRouletteRound', bomb: 'startBombRound', box: 'startBoxRound', cr: 'startCrRound', mz: 'startMzRound', ev: 'startEvRound', ll: 'startLastLetterRound', wai: 'startWAIRound', ig: 'startIGRound', rw: 'startRWRound', pgs: 'startPGRound', lsc: 'startLSCRound', wr: 'startWRRound', draw: 'startDrawRound', cw: 'startCountryWarRound', cs: 'startCrownStealRound', chairs: 'chairsStartRoundClick', findball: 'findballStartRoundClick', tug: 'startTugRound', rlgl: 'startRlglRound', 'volcanic-lands': 'vlStart', cannon: 'cannonStartRound' };

// أداة قياس تُحقن قبل الصفحة: تلفّ kickChatOpenWS لتسجيل كل اتصال تفتحه اللعبة وما يصل لمعالجها وما يُغلق
function instrument() {
  window.__kc = { opens: [], msgs: 0, toasts: [] };
  const wrap = () => {
    const orig = window.kickChatOpenWS;
    if (!orig || orig.__wrapped) return !!orig;
    const w = function (u, onEv, onOpen, onClose) {
      const rec = { user: u, opened: 0, closes: [], closedByGame: 0, ws: null };
      window.__kc.opens.push(rec);
      rec.ws = orig(u, (e) => { if (e && e.messages && e.messages.some((m) => m && m.user)) window.__kc.msgs++; return onEv(e); }, () => { rec.opened++; return onOpen && onOpen(); }, (c) => { rec.closes.push(c && c.code); return onClose && onClose(c); });
      const oc = rec.ws.close.bind(rec.ws); rec.ws.close = function (c) { rec.closedByGame++; return oc(c); };
      return rec.ws;
    };
    Object.keys(orig).forEach((k) => { w[k] = orig[k]; });
    w.__wrapped = true; window.kickChatOpenWS = w; return true;
  };
  const iv = setInterval(() => { if (wrap()) clearInterval(iv); }, 5);
}

const EXTRA = [{ name: 'findball (3D)', tag: 'findball', pmap: 'findballParticipants', launch: null, inputs: {}, st: 'findballGameStatus', kw: 'ادخل', connect: 'connectFindballTikTok', synthetic: true }];
const PAGE_DOT = () => { const d = document.querySelector('.page.active div.dot[id$="dot"], .page.active .dot'); return d ? (d.className.replace('dot', '').trim() || 'on') : null; };

async function runMode(browser, g0, mode) {
  const g = JSON.parse(JSON.stringify(g0));
  const r = { mode, conn: '-', join: '-', recover: '-', play: '-', stop: '-', notfound: '-', notes: [] };
  let st, page;
  try {
    page = await H.newPage(browser, { query: '?debug=1', pre: async (p) => {
      await p.addInitScript(instrument);
      st = await net.install(p, { plan: (slug) => ({ status: slug === 'ghostchan' ? 404 : 200, body: { id: 5, slug, user: { id: 1, username: slug }, chatroom: { id: 12345 } } }) });
    } });
    const pe = (fn, a) => page.evaluate(fn, a);
    const errs0 = page._errors.length;
    if (g.pre) g.pre = g.pre.replace("'tiktok'", "'kick'");
    if (mode === 'unified') {
      await pe(() => { homeOpenQuickConnect(); homeQcPickPlatform('kick'); document.getElementById('qc-main-input').value = '  @STREAMER1 '; homeStartQuickConnect(); });
      try { await page.waitForFunction(() => homeConnState.kick && homeConnState.kick.state === 'connected', null, { timeout: 15000 }); } catch (e) { r.notes.push('تعذّر الربط الموحّد'); }
      await pe(() => { try { homeCloseQuickConnect(); } catch (e) {} localStorage.setItem(STREAMER_USER_STORAGE_KEY, 'streamer1'); });
    }
    await pe((t) => { try { gamePlatform[t] = 'kick'; localStorage.setItem(HOME_CONNECTED_PLATFORM_KEY, 'kick'); localStorage.setItem(STREAMER_USER_STORAGE_KEY, 'streamer1'); } catch (e) {} }, g.tag);
    g.inputs = Object.assign({}, g0.inputs);
    if (CAPS[g.tag]) g.inputs[CAPS[g.tag][0]] = String(CAPS[g.tag][1]);
    // بعض الألعاب تقرأ يوزر كيك من متغيّر عام (gwKickUser/tt10KickUser/glzKickUser) لا من الحقل مباشرة؛ ولعبة findball نقطتها بملف تكامل منفصل
    const setUser = (u) => pe(([id, v, tag]) => {
      let el = document.getElementById(id); if (!el) { el = document.createElement('input'); el.id = id; el.style.display = 'none'; document.body.appendChild(el); } el.value = v;
      try { (0, eval)('typeof ' + tag + 'KickUser !== "undefined" && (' + tag + 'KickUser = ' + JSON.stringify(v.trim().replace(/^@/, '')) + ')'); } catch (e) {}
      if (tag === 'findball' && !document.getElementById('findball-dot')) { const d = document.createElement('div'); d.id = 'findball-dot'; d.className = 'dot'; document.body.appendChild(d); }
    }, [g.tag + '-kickuser', u, g.tag]);
    await setUser(' @STREAMER1 ');
    // الإطلاق يرفض بلا ربط موحّد (homeHasActiveConnection)، لذا مسار الاتصال المباشر (الدوال القديمة غير المستدعاة) يُختبر بلا إطلاق
    // نتجاوز شرط الإطلاق فقط (يوجد ربط موحّد) ليعمل إطلاق اللعبة، ثم نستدعي دالة الاتصال المباشر بأنفسنا
    if (mode === 'direct') await pe(() => { window.homeHasActiveConnection = () => true; });
    if (g.launch) { const l = await H.launch(page, g); r.launchErr = l.err || null; }
    else { await pe(() => { try { findballKeyword = 'ادخل'; findballGameStatus = 'waiting'; } catch (e) {} }); }
    if (mode === 'direct') await pe((fn) => { try { window[fn](); } catch (e) { window.__directErr = e.message; } }, g.connect);
    await sleep(1100);
    const wr = await pe(() => ({ opens: __kc.opens.length, opened: __kc.opens.reduce((a, o) => a + o.opened, 0) }));
    const dot = await pe(PAGE_DOT);
    const connected = mode === 'direct' ? (wr.opened >= 1 && st.reqs.length >= 1 && st.reqs[0] === 'streamer1') : (await pe(() => homeConnState.kick && homeConnState.kick.state === 'connected') && wr.opens === 1);
    r.conn = connected ? 'OK' + (mode === 'direct' ? ' dot=' + dot : '') : 'FAIL ' + JSON.stringify({ wr, dot, reqs: st.reqs, err: await pe(() => window.__directErr) });
    const kw = g.kw != null ? g.kw : (g.kwExpr ? await pe((e) => (0, eval)(e), g.kwExpr) : (g.tag === 'volcanic-lands' ? 'بركان' : 'مرحبا'));
    if (g.tag === 'draw') { await pe(() => { try { startDrawRound(); } catch (e) {} }); await sleep(300); }
    const has = (u) => g.pmap ? pe(([e, u]) => { const m = (0, eval)(e); return m.has ? m.has(u) : null; }, [g.pmap, (mode === 'direct' ? '' : 'kick:') + u]) : Promise.resolve(null);
    await pe(([a, b]) => { __kickNet.chat({ id: 'j1', user: a, text: b }); __kickNet.chat({ id: 'j2', user: 'Viewer_B', text: b + '!!' }); }, ['ViewerA', kw]);
    await sleep(500);
    const j1 = await has('ViewerA'), j2 = await has('Viewer_B'), gotMsgs = await pe(() => __kc.msgs);
    r.join = g.pmap ? (j1 && j2 ? 'OK' : 'FAIL ' + JSON.stringify({ j1, j2, gotMsgs })) : (gotMsgs >= 2 ? 'وصلت الرسائل (' + gotMsgs + ')' : 'FAIL msgs=' + gotMsgs);
    await pe(() => __kickNet.serverDrop());
    let rec = false; for (let k = 0; k < 60; k++) { if (await pe(() => __kickNet.open().length >= 1)) { rec = true; break; } await sleep(100); }
    const m0 = await pe(() => __kc.msgs);
    await pe(([a, b]) => __kickNet.chat({ id: 'j3', user: a, text: b }), ['ViewerC', kw]);
    await sleep(400);
    const m1 = await pe(() => __kc.msgs), j3 = await has('ViewerC'), opened2 = await pe(() => __kc.opens.reduce((a, o) => a + o.opened, 0));
    r.recover = rec && m1 === m0 + 1 && (g.pmap ? j3 : true) && opened2 === wr.opened ? 'OK' : 'FAIL ' + JSON.stringify({ rec, m0, m1, j3, onOpenCount: [wr.opened, opened2] });
    if (ROUND[g.tag] && g.tag !== 'draw') { r.roundErr = await pe(async (fn) => { try { await window[fn](); return null; } catch (e) { return e.message; } }, ROUND[g.tag]); }
    await sleep(500);
    const s1 = g.st ? await pe((e) => { try { return (0, eval)(e); } catch (x) { return null; } }, g.st) : null;
    const mp0 = await pe(() => __kc.msgs);
    for (const [k, t] of [['1', '1'], ['2', '٢'], ['3', 'اختيار'], ['4', kw], ['5', 'قمر']]) await pe(([u, t, id]) => __kickNet.chat({ id, user: u, text: t }), ['ViewerA', t, 'pl' + k]);
    await sleep(900);
    const mp1 = await pe(() => __kc.msgs), errs = page._errors.slice(errs0);
    r.play = !r.roundErr && errs.length === 0 && mp1 === mp0 + 5 ? 'OK status=' + s1 : 'FAIL ' + JSON.stringify({ roundErr: r.roundErr, errs: errs.slice(0, 2), mp: [mp0, mp1], s1 });
    await pe(() => { try { goHome(); } catch (e) {} });
    await sleep(800);
    const stop = await pe(() => ({ open: __kickNet.open().length, listeners: Object.keys(homeGameListeners).filter((t) => t !== 'bridge-fate').length, wrappers: __kc.opens.map((o) => o.ws.readyState) }));
    if (mode === 'direct') r.stop = stop.open === 0 && stop.wrappers.every((s) => s === 3) ? 'OK' : 'FAIL ' + JSON.stringify(stop);
    else r.stop = stop.listeners === 0 ? 'OK (المستمعون أُزيلوا؛ الربط الموحّد باقٍ بقصد)' : 'FAIL ' + JSON.stringify(stop);
    if (mode === 'direct') {
      const rq0 = st.reqs.length; await sleep(4800);
      if (st.reqs.length !== rq0) r.stop += ' | FAIL إعادة اتصال بعد الإيقاف';
      // قناة غير موجودة
      await pe(() => { __kc.opens.length = 0; });
      await setUser('ghostchan');
      await pe((t) => { try { gamePlatform[t] = 'kick'; } catch (e) {} }, g.tag);
      const rq1 = st.reqs.length;
      if (g.launch) await H.launch(page, g);
      await pe((fn) => { try { window[fn](); } catch (e) {} }, g.connect);
      await sleep(2500);
      const nf = await pe((f) => ({ closes: __kc.opens.map((o) => o.closes), opened: __kc.opens.reduce((a, o) => a + o.opened, 0), dot: f }), null).catch(() => null) || {};
      const nf2 = await pe(() => ({ closes: __kc.opens.map((o) => o.closes), opened: __kc.opens.reduce((a, o) => a + o.opened, 0) }));
      const dot2 = await pe(PAGE_DOT);
      r.notfound = nf2.opened === 0 && nf2.closes.some((c) => c.includes(4404)) && dot2 !== 'on' ? 'OK (4404، dot=' + dot2 + '، ' + (st.reqs.length - rq1) + ' طلب خلال 2.5ث)' : 'FAIL ' + JSON.stringify({ nf2, dot2 });
      await pe(() => { try { goHome(); } catch (e) {} });
      const rq2 = st.reqs.length; await sleep(4800);
      if (st.reqs.length !== rq2) r.notfound += ' | FAIL يعيد المحاولة بعد الإيقاف';
    }
  } catch (e) { r.notes.push('EXC ' + e.message.slice(0, 200)); }
  try { if (page) await page.context().close(); } catch (x) {}
  return r;
}

(async () => {
  await H.serveSite(); const browser = await H.launchBrowser();
  const rows = []; let i = 0;
  for (const g of games.concat(EXTRA)) {
    i++; if (i < FROM || i > TO) continue;
    const row = { n: i, game: g.name, tag: g.tag, direct: null, unified: null };
    if (g.connect) row.direct = await runMode(browser, g, 'direct'); else row.direct = { skipped: 'لا دالة اتصال مباشر معروفة للّعبة (مسار موحّد فقط)' };
    row.unified = g.synthetic ? { skipped: 'لعبة 3D بملف تكامل منفصل — لا يمكن إطلاقها هنا' } : await runMode(browser, g, 'unified');
    rows.push(row);
    const f = (r) => r.skipped ? 'تخطّي' : ['conn', 'join', 'recover', 'play', 'stop', 'notfound'].map((k) => k + '=' + String(r[k]).slice(0, 38)).join(' ') + (r.notes.length ? ' ' + r.notes.join(';') : '');
    console.log(row.n + ' ' + row.tag + '\n   D: ' + f(row.direct) + '\n   U: ' + f(row.unified));
  }
  fs.writeFileSync(path.join(__dirname, 'last-games-results.json'), JSON.stringify(rows, null, 1));
  const badOf = (r) => r && !r.skipped && ([r.conn, r.join, r.recover, r.play, r.stop, r.notfound].some((x) => String(x).includes('FAIL')) || r.notes.some((n) => n.startsWith('EXC') || n.startsWith('تعذّر')));
  const bad = rows.filter((r) => badOf(r.direct) || badOf(r.unified));
  console.log('\n' + rows.length + ' games, failing: ' + bad.length + (bad.length ? ' → ' + bad.map((r) => r.tag).join(',') : ''));
  await browser.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
