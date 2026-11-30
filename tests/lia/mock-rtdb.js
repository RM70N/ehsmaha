'use strict';
// RTDB مُحاكى داخل الصفحة (للاختبارات واللقطات): يُحقن بـ page.evaluate
const MOCK = () => {
  // RTDB مصغّر: مسارات، onValue، set/update/get، serverTimestamp (= الوقت الحالي)، وقاعدة قراءة config للمصرّح فقط (محاكاة لقواعد الخادم)
  const db = {}; const subs = []; const TS = { __ts: 1 };
  const get = (p) => p.split('/').filter(Boolean).reduce((o, k) => (o == null ? undefined : o[k]), db);
  const put = (p, v) => { const ks = p.split('/').filter(Boolean); let o = db; ks.slice(0, -1).forEach((k) => { o = o[k] = o[k] || {}; }); if (v === null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = v; };
  const res = (v) => JSON.parse(JSON.stringify(v, (k, x) => (x && x.__ts ? Date.now() : x)));
  const snap = (v) => ({ exists: () => v !== undefined && v !== null, val: () => v });
  const fire = () => subs.forEach((s) => { if (s.path.startsWith('.info')) return; const v = get(s.path); s.cb(snap(v === undefined ? undefined : JSON.parse(JSON.stringify(v)))); });
  window.__rtdb = db; window.__denied = { read: new Set() };
  const fbm = window.__fb = window.__fb || {}; fbm.auth = fbm.auth || {};
  fbm.rtdb = fbm.rtdb || {};
  fbm.rtdbRef = (r, p) => ({ path: p });
  fbm.rtdbServerTimestamp = () => TS;
  fbm.rtdbSet = async (r, v) => { put(r.path, res(v)); fire(); };
  fbm.rtdbUpdate = async (r, v) => { const cur = get(r.path) || {}; put(r.path, Object.assign({}, cur, res(v))); fire(); };
  fbm.rtdbGet = async (r) => snap(get(r.path) === undefined ? undefined : JSON.parse(JSON.stringify(get(r.path))));
  fbm.rtdbOnValue = (r, cb, err) => { const s = { path: r.path, cb }; subs.push(s);
    if (r.path === '.info/serverTimeOffset') { cb(snap(0)); return () => {}; }
    if (window.__denied.read.has(r.path)) { setTimeout(() => err && err(new Error('PERMISSION_DENIED')), 0); return () => {}; }
    setTimeout(() => cb(snap(get(r.path) === undefined ? undefined : JSON.parse(JSON.stringify(get(r.path))))), 0); return () => { subs.splice(subs.indexOf(s), 1); }; };
  window.__fire = fire;
};
module.exports = MOCK;
