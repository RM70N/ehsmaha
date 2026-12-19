import test from 'node:test';
import assert from 'node:assert/strict';
import { ScoreService } from '../src/scoreService.js';
import { FakeFirestore } from './fakeFirestore.js';

const OWNER = 'owner@example.test';
function make(over = {}) {
  const db = new FakeFirestore(); let t = 1_000_000;
  const tokens = { tA: { uid: 'uA', email: 'a@x.test' }, tB: { uid: 'uB', email: 'b@x.test' }, tO: { uid: 'uO', email: OWNER } };
  const svc = new ScoreService({ db, verifyToken: async (tk) => tokens[tk] || null, ownerEmail: OWNER, now: () => t, ...over });
  return { db, svc, tick: (ms) => { t += ms; } };
}
const win = (o = {}) => Object.assign({ resultId: 'r-' + Math.random().toString(36).slice(2, 12), streamer: 'streamer_a', key: 'viewer1', nickname: 'نورة', game: 'سباق', n: 1 }, o);
const wins = (db, board, key) => { const d = db.store.get('leaderboards/' + board); return d && d[key] ? d[key].wins : 0; };

test('بلا توكن أو بتوكن خاطئ: 401 ولا كتابة', async () => {
  const { svc, db } = make();
  assert.equal((await svc.applyWin('', win())).status, 401);
  assert.equal((await svc.applyWin('bad', win())).status, 401);
  assert.equal(db.store.size, 0);
});

test('مدخلات سيئة تُرفض: resultId/n/key/streamer', async () => {
  const { svc } = make();
  assert.equal((await svc.applyWin('tA', win({ resultId: 'x' }))).status, 400);
  assert.equal((await svc.applyWin('tA', win({ n: 0 }))).status, 400);
  assert.equal((await svc.applyWin('tA', win({ n: 999999 }))).status, 400);
  assert.equal((await svc.applyWin('tA', win({ key: 'a/b' }))).status, 400);
  assert.equal((await svc.applyWin('tA', win({ streamer: '###' }))).status, 400);
});

test('أول كاتب يحجز اللوحة، وغيره يُرفض (S1)', async () => {
  const { svc, db } = make();
  assert.equal((await svc.applyWin('tA', win({ n: 2 }))).status, 200);
  assert.equal(wins(db, 'streamer_a', 'viewer1'), 2);
  const r = await svc.applyWin('tB', win({ n: 10 }));
  assert.equal(r.status, 403); assert.equal(r.json.error, 'board_owned_by_other');
  assert.equal(wins(db, 'streamer_a', 'viewer1'), 2, 'لم تتغير نقاط اللوحة');
  assert.equal(db.store.get('scoreBoardOwners/streamer_a').uid, 'uA');
});

test('ربط tiktokLinks الرسمي يسبق الحجز بالأولوية', async () => {
  const { svc, db } = make();
  db.store.set('tiktokLinks/streamer_a', { ehsmahaUid: 'uB' });
  assert.equal((await svc.applyWin('tA', win())).status, 403);
  assert.equal((await svc.applyWin('tB', win())).status, 200);
});

test('المالك يتجاوز ملكية اللوحة', async () => {
  const { svc, db } = make();
  await svc.applyWin('tA', win());
  assert.equal((await svc.applyWin('tO', win({ n: 5 }))).status, 200);
  assert.equal(wins(db, 'streamer_a', 'viewer1'), 6);
});

test('تكرار resultId عشر مرات = احتساب واحد (تفرّد)', async () => {
  const { svc, db } = make(); const w = win({ n: 3 });
  const rs = []; for (let i = 0; i < 10; i++) rs.push(await svc.applyWin('tA', w));
  assert.equal(rs.filter((r) => !r.json.duplicate).length, 1);
  assert.equal(wins(db, 'streamer_a', 'viewer1'), 3);
  assert.ok(db.store.get('scoreResults/' + w.resultId).uid === 'uA', 'سجل تدقيق');
});

test('حد المعدل لكل مستخدم/لوحة', async () => {
  const { svc, tick } = make({ maxPerMinute: 5 });
  let ok = 0, limited = 0;
  for (let i = 0; i < 12; i++) { const r = await svc.applyWin('tA', win()); if (r.status === 200) ok++; else if (r.status === 429) limited++; }
  assert.equal(ok, 5); assert.equal(limited, 7);
  tick(61000); assert.equal((await svc.applyWin('tA', win())).status, 200, 'يعود بعد دقيقة');
});

test('اللوحة العامة __global__: اللاعب يكتب لنفسه فقط', async () => {
  const { svc, db } = make();
  db.store.set('users/uA', { username: 'Nora', usernameLower: 'nora' });
  assert.equal((await svc.applyWin('tA', win({ streamer: '__global__', key: 'nora' }))).status, 200);
  assert.equal((await svc.applyWin('tA', win({ streamer: '__global__', key: 'someone_else' }))).status, 403);
  assert.equal((await svc.applyWin('tA', win({ streamer: '__global__', key: 'uA' }))).status, 200);
  assert.equal(wins(db, '__global__', 'nora'), 1);
});

test('الإضافة تحفظ بقية اللاعبين والألعاب وتزيد عدّاد اللعبة', async () => {
  const { svc, db } = make();
  db.store.set('leaderboards/streamer_a', { other: { nickname: 'س', wins: 7, games: { x: 7 } } });
  await svc.applyWin('tA', win({ key: 'v', game: 'سباق', n: 2 }));
  await svc.applyWin('tA', win({ key: 'v', game: 'سباق', n: 1 }));
  const d = db.store.get('leaderboards/streamer_a');
  assert.equal(d.other.wins, 7); assert.equal(d.v.wins, 3); assert.equal(d.v.games['سباق'], 3);
});
