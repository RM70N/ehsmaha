'use strict';

// احتياط قراءة Firestore من نسخة Realtime Database لما تخلص الحصة
const test = require('node:test');
const assert = require('node:assert/strict');
const { Timestamp, FieldPath } = require('firebase-admin/firestore');
const { wrapDb, _internal } = require('../database/fsFallback');

const quotaErr = () => Object.assign(new Error('8 RESOURCE_EXHAUSTED: Quota exceeded.'), { code: 8 });

// RTDB وهمية: ref(path).get() / limitToFirst(1).get()
function fakeRtdb(tree) {
  const at = (path) => path.split('/').filter(Boolean).reduce((o, k) => (o == null ? undefined : o[k]), tree);
  const snap = (v) => ({ exists: () => v !== undefined && v !== null, val: () => v });
  return { ref: (p) => ({ get: async () => snap(at(p)), limitToFirst: () => ({ get: async () => snap(at(p)) }) }) };
}

// Firestore وهمي: كل القراءات ترمي خطأ الحصة (أو تنجح لو ok=true)
function fakeRaw(state) {
  const fail = () => { state.calls += 1; if (state.ok) return null; throw quotaErr(); };
  const query = () => {
    const q = {
      where: () => q, orderBy: () => q, limit: () => q, select: () => q, startAt: () => q, startAfter: () => q, endAt: () => q,
      get: async () => { fail(); return { docs: [{ id: 'real' }], size: 1, empty: false }; },
      count: () => ({ get: async () => { fail(); return { data: () => ({ count: 99 }) }; } })
    };
    return q;
  };
  return {
    collection: () => ({ ...query(), doc: () => ({ get: async () => { fail(); return { id: 'real', exists: true, data: () => ({}) }; }, collection: () => query() }) }),
    batch: () => ({ marker: 'batch' })
  };
}

const TREE = {
  fsMirror: {
    users: {
      u1: { username: 'سعود', usernameLower: 'سعود', createdAt: { __ts: 1_700_000_000_000 } },
      u2: { username: 'Ali', usernameLower: 'ali' }
    },
    usernames: { 'سعود': { uid: 'u1' } },
    levels: {
      a: { xp: 500, username: 'A' },
      b: { xp: 300, username: 'B' },
      c: { xp: 100, username: 'C', updatedAt: { __ts: 2_000 } },
      d: { xp: 0, username: 'D' }
    },
    friendships: {}
  }
};

function setup(ok = false) {
  _internal.reset();
  const state = { calls: 0, ok };
  const db = wrapDb(fakeRaw(state), () => fakeRtdb(TREE));
  return { db, state };
}

test('doc.get: خلصت الحصة ← يقرأ الوثيقة من RTDB (مع Timestamp)، والغائبة exists=false', async () => {
  const { db } = setup();
  const s = await db.collection('users').doc('u1').get();
  assert.equal(s.exists, true);
  assert.equal(s.id, 'u1');
  assert.equal(s.data().username, 'سعود');
  assert.equal(s.data().createdAt.toMillis(), 1_700_000_000_000);
  const none = await db.collection('users').doc('nope').get();
  assert.equal(none.exists, false);
  // مجموعة غير منعكسة أصلاً ← خطأ الحصة الأصلي (الأمر يعرض رسالته المعتادة)
  await assert.rejects(() => db.collection('ghosts').doc('x').get(), /RESOURCE_EXHAUSTED/);
});

test('الاستعلامات: where / orderBy desc / limit / select / count من RTDB', async () => {
  const { db } = setup();
  const top = await db.collection('levels').orderBy('xp', 'desc').limit(2).select('xp', 'username').get();
  assert.deepEqual(top.docs.map((d) => d.id), ['a', 'b']);
  assert.equal(top.docs[0].get('xp'), 500);
  const byName = await db.collection('users').where('usernameLower', '==', 'ali').limit(1).get();
  assert.equal(byName.empty, false);
  assert.equal(byName.docs[0].id, 'u2');
  assert.equal((await db.collection('users').where('usernameLower', '==', 'zzz').get()).empty, true);
  assert.equal((await db.collection('levels').where('xp', '>', 0).count().get()).data().count, 3);
  assert.equal((await db.collection('levels').where('xp', '>', 300).count().get()).data().count, 1);
  const recent = await db.collection('levels').where('updatedAt', '>=', Timestamp.fromMillis(1_000)).get();
  assert.deepEqual(recent.docs.map((d) => d.id), ['c']);
});

test('ترقيم بالمعرّف (__name__ + startAfter) وبحث البادئة (startAt/endAt) مثل الكود الحقيقي', async () => {
  const { db } = setup();
  const p1 = await db.collection('levels').select('xp').orderBy('__name__').limit(2).get();
  assert.deepEqual(p1.docs.map((d) => d.id), ['a', 'b']);
  const p2 = await db.collection('levels').select('xp').orderBy('__name__').limit(2).startAfter(p1.docs[1]).get();
  assert.deepEqual(p2.docs.map((d) => d.id), ['c', 'd']);
  const pre = await db.collection('users').orderBy('usernameLower').startAt('al').endAt('al').limit(5).get();
  assert.deepEqual(pre.docs.map((d) => d.id), ['u2']);
  const byId = await db.collection('levels').orderBy(FieldPath.documentId()).startAt('b').endAt('c').get();
  assert.deepEqual(byId.docs.map((d) => d.id), ['b', 'c']);
});

test('بعد الاحتياط: لا نضرب Firestore كل طلب، والأخطاء الثانية ما تنبلع، والكتابات تمر للأصل', async () => {
  const { db, state } = setup();
  await db.collection('users').doc('u1').get();
  const after = state.calls;
  await db.collection('users').doc('u2').get();
  await db.collection('levels').get();
  assert.equal(state.calls, after, 'ما رجعنا لـFirestore خلال فترة الاحتياط');
  assert.equal(db.batch().marker, 'batch');
  // خطأ مو حصة ← يطلع كما هو بدون احتياط
  _internal.reset();
  const raw = { collection: () => ({ doc: () => ({ get: async () => { throw Object.assign(new Error('PERMISSION_DENIED'), { code: 7 }); } }) }) };
  await assert.rejects(() => wrapDb(raw, () => fakeRtdb(TREE)).collection('users').doc('u1').get(), /PERMISSION_DENIED/);
  assert.equal(_internal.inFallback(), false);
});

test('بدون RTDB أو لو Firestore شغّال: سلوك عادي', async () => {
  _internal.reset();
  const okState = { calls: 0, ok: true };
  const live = wrapDb(fakeRaw(okState), () => fakeRtdb(TREE));
  assert.equal((await live.collection('levels').get()).docs[0].id, 'real');
  const noRtdb = wrapDb(fakeRaw({ calls: 0, ok: false }), () => null);
  _internal.reset();
  await assert.rejects(() => noRtdb.collection('levels').get(), /RESOURCE_EXHAUSTED/);
});
