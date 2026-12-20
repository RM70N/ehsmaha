import test from 'node:test';
import assert from 'node:assert/strict';
import { ConnectionManager } from '../src/manager.js';

// محاكاة تحمّل واستعادة لمدير الاتصال بساعة وهمية (بلا شبكة وبلا خدمات خارجية): ضغط دخول جماعي، انقطاع مزوّد ثم تعافٍ،
// failover للاحتياطي عند الحظر، انتهاء البث وإعادة الربط، تكرار track، التنظيف، وإنتاجية الأحداث.
function clock() {
  let t = 0, seq = 0; const q = [];
  return {
    now: () => t,
    setTimer: (fn, ms) => { const id = ++seq; q.push({ id, at: t + ms, fn }); return id; },
    clearTimer: (id) => { const i = q.findIndex((x) => x.id === id); if (i >= 0) q.splice(i, 1); },
    pending: () => q.length,
    async advance(ms, step = 50) {
      const end = t + ms;
      while (t < end) {
        t = Math.min(end, t + step);
        for (;;) { q.sort((a, b) => a.at - b.at); if (!q.length || q[0].at > t) break; const x = q.shift(); try { x.fn(); } catch (e) {} await new Promise((r) => setImmediate(r)); }
        await new Promise((r) => setImmediate(r));
      }
    },
  };
}
function rngSeed(s = 7) { return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
function provider(name, state) {
  const p = { name, calls: [], handles: new Map(),
    async connect(u, { onEvent }) {
      p.calls.push([state.clock.now(), u]);
      if (state.mode === 'network') { const e = new Error('net'); e.kind = 'network'; throw e; }
      if (state.mode === 'blocked') { const e = new Error('blocked'); e.kind = 'blocked'; e.retryAfterMs = 30000; throw e; }
      if (state.mode === 'offline') { const e = new Error('off'); e.kind = 'offline'; throw e; }
      const h = { disconnect() {}, emit: (ev) => onEvent(ev) }; p.handles.set(u, h); return h;
    },
    classify(e) { return { kind: e.kind || 'network', retryAfterMs: e.retryAfterMs }; } };
  return p;
}
function make(over = {}) {
  const c = clock(), state = { mode: 'ok', clock: c }, fbState = { mode: 'ok', clock: c }, prim = provider('piratetok', state), fb = provider('euler-free', fbState);
  const m = new ConnectionManager(Object.assign({ primaryProvider: prim, fallbackProvider: fb, enableFallback: false, now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, rng: rngSeed(), pollIntervalMinMs: 30000, pollIntervalMaxMs: 60000, pollMaxConcurrency: 5, globalRatePerSec: 2, globalRateBurst: 5 }, over));
  return { c, state, fbState, prim, fb, m };
}

test('دخول جماعي: 300 يوزر لا يتجاوز معدل الاتصال المسموح، ثم يتصل الجميع', async () => {
  const { c, prim, m } = make();
  for (let i = 0; i < 300; i++) m.track('u' + i);
  await c.advance(200000);
  assert.equal(m.snapshot().active, 300, JSON.stringify(m.snapshot()));
  // لا نافذة ثانية واحدة فيها أكثر من burst + rate استدعاء
  const per = {}; prim.calls.forEach(([t]) => { const s = Math.floor(t / 1000); per[s] = (per[s] || 0) + 1; });
  assert.ok(Math.max(...Object.values(per)) <= 7, 'أقصى استدعاءات/ثانية = ' + Math.max(...Object.values(per)));
  console.log('# دخول جماعي: أقصى استدعاءات/ثانية = ' + Math.max(...Object.values(per)) + '، الاستدعاءات = ' + prim.calls.length);
  assert.equal(prim.calls.length, 300, 'اتصال واحد لكل يوزر بلا تكرار: ' + prim.calls.length);
});

test('انقطاع المزوّد 120ث ثم تعافٍ: لا عاصفة طلبات، ويعود الجميع بعد التعافي', async () => {
  const { c, state, prim, m } = make();
  state.mode = 'network';
  for (let i = 0; i < 50; i++) m.track('u' + i);
  await c.advance(120000);
  const during = prim.calls.length;
  assert.ok(during < 400, 'عدد المحاولات أثناء الانقطاع (تراجع أسّي + قاطع + محدّد معدل) = ' + during);
  console.log('# انقطاع 120ث لـ50 يوزراً: محاولات الاتصال = ' + during + ' (بلا قاطع/تراجع كانت ستتجاوز 2400 بمعدل 20/ث)');
  assert.equal(m.snapshot().active, 0);
  state.mode = 'ok';
  await c.advance(300000);
  assert.equal(m.snapshot().active, 50, JSON.stringify(m.snapshot()));
  assert.equal(m.snapshot().breakers.piratetok, 'closed');
});

test('حظر المزوّد الأساسي: failover للاحتياطي (إن فُعّل) ولا يستمر الضغط على المحظور', async () => {
  const { c, state, prim, fb, m } = make({ enableFallback: true });
  state.mode = 'blocked';   // الأساسي محظور؛ الاحتياطي سليم
  m.track('a'); m.track('b');
  await c.advance(3000);
  const primCalls = prim.calls.length;
  await c.advance(60000);
  assert.ok(primCalls <= 3, 'محاولات المحظور = ' + primCalls);
  assert.equal(m.snapshot().active, 2);
  assert.ok(fb.calls.length >= 2, 'اتصل الاحتياطي فعلاً: ' + fb.calls.length);
});

test('انتهاء البث (liveEnded) ثم عودته: ينظَّف الاتصال ويُعاد الربط تلقائياً', async () => {
  const { c, state, prim, m } = make();
  m.track('s1'); await c.advance(5000);
  assert.ok(m.isActive('s1'));
  prim.handles.get('s1').emit({ type: 'liveEnded', streamer: 's1' });
  assert.ok(!m.isActive('s1'));
  state.mode = 'offline'; await c.advance(70000); assert.ok(!m.isActive('s1'));
  state.mode = 'ok'; await c.advance(70000);
  assert.ok(m.isActive('s1'), 'يعود الربط بعد عودة البث');
});

test('تكرار track لنفس اليوزر لا يفتح اتصالين، وuntrack/shutdown ينظّفان المؤقتات', async () => {
  const { c, prim, m } = make();
  for (let i = 0; i < 10; i++) m.track('dup');
  await c.advance(5000);
  assert.equal(prim.calls.filter((x) => x[1] === 'dup').length, 1);
  for (let i = 0; i < 30; i++) m.track('x' + i);
  for (let i = 0; i < 30; i++) m.untrack('x' + i);
  assert.ok(!m.tracked.has('x1') && !m.timers.has('x1') && !m.attempts.has('x1'));
  await m.shutdown(); assert.equal(m.snapshot().active, 0); assert.equal(m.timers.size, 0);
});

test('إنتاجية الأحداث: 100,000 حدث عبر المدير بلا خطأ (قياس فعلي)', async () => {
  let n = 0; const { c, prim, m } = make({ onEvent: () => { n++; } });
  m.track('s'); await c.advance(5000);
  const h = prim.handles.get('s'); const t0 = process.hrtime.bigint();
  for (let i = 0; i < 100000; i++) h.emit({ type: 'WebcastChatMessage', streamer: 's', i });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.equal(n, 100000);
  console.log('# إنتاجية: 100000 حدث في ' + ms.toFixed(1) + 'ms (' + Math.round(100000 / (ms / 1000)) + ' حدث/ث)');
  assert.ok(ms < 2000, 'زمن 100k حدث = ' + ms);
});
