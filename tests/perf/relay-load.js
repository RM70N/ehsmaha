'use strict';
/* حمل محلي على الجسر (بلا شبكة خارجية): N غرفة × M عميل عبر /ws، يقيس زمن /health والذاكرة وتنظيف الغرف بعد الانفصال.
 * هذا اختبار الجسر نفسه (إدارة الغرف/العملاء) وليس محاكاة بث تيك توك حقيقي. لا يلمس أي خدمة إنتاج.
 *   node tests/perf/relay-load.js [rooms=150] [clientsPerRoom=6] */
const { spawn } = require('child_process'), path = require('path'), http = require('http');
const RELAY = path.resolve(__dirname, '../../tiktok-relay');
const WS = require(path.join(RELAY, 'node_modules', 'ws'));
const ROOMS = +process.argv[2] || 150, PER = +process.argv[3] || 6, PORT = 19000 + Math.floor(Math.random() * 500);
const get = (p) => new Promise((res) => { const t = Date.now(); http.get({ host: '127.0.0.1', port: PORT, path: p }, (r) => { let b = ''; r.on('data', (d) => b += d); r.on('end', () => res({ ms: Date.now() - t, body: b })); }).on('error', () => res({ ms: -1, body: '' })); });
const rss = (pid) => { try { return Math.round(+require('fs').readFileSync('/proc/' + pid + '/status', 'utf8').match(/VmRSS:\s+(\d+)/)[1] / 1024); } catch (e) { return -1; } };
(async () => {
  const child = spawn('node', ['src/index.js'], { cwd: RELAY, env: Object.assign({}, process.env, { PORT: String(PORT), HTTPS_PROXY: '', https_proxy: '' }), stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 2500));
  const base = await get('/health'); const m0 = rss(child.pid);
  let opened = 0, got = 0, errs = 0; const socks = [];
  for (let r = 0; r < ROOMS; r++) for (let c = 0; c < PER; c++) {
    const w = new WS('ws://127.0.0.1:' + PORT + '/ws?platform=tiktok&u=loadtest' + r);
    w.on('open', () => opened++); w.on('message', () => got++); w.on('error', () => errs++); socks.push(w);
  }
  await new Promise((r) => setTimeout(r, 8000));
  const lat = []; for (let i = 0; i < 20; i++) { lat.push((await get('/health')).ms); await new Promise((r) => setTimeout(r, 100)); }
  lat.sort((a, b) => a - b); const h = JSON.parse((await get('/health')).body || '{}'); const mLoad = rss(child.pid);
  socks.forEach((w) => { try { w.close(); } catch (e) {} });
  await new Promise((r) => setTimeout(r, 70000));   // مهلة إغلاق الغرفة بعد آخر عميل (~45 ث في السجلات)
  const h2 = JSON.parse((await get('/health')).body || '{}'); const mAfter = rss(child.pid);
  child.kill();
  const out = { rooms: ROOMS, clientsPerRoom: PER, totalClients: ROOMS * PER, opened, messagesReceived: got, socketErrors: errs, healthP50ms: lat[10], healthMaxms: lat[19], roomsDuringLoad: h.legacyBridgeRooms, roomsAfterDisconnect: h2.legacyBridgeRooms, rssMB: { start: m0, load: mLoad, after: mAfter } };
  console.log(JSON.stringify(out, null, 1));
  const ok = opened === ROOMS * PER && out.healthMaxms < 1500 && h2.legacyBridgeRooms === 0;
  console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
})();
