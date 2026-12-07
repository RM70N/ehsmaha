'use strict';

// احتياط قراءة Firestore: لما تخلص حصة Firestore (RESOURCE_EXHAUSTED) نقرأ نفس البيانات من النسخة المنعكسة
// بـRealtime Database (fsMirror/<collection>/<docId>) اللي الموقع نفسه يكتبها مع كل كتابة (انظر fs-failover.js).
// تشتغل بشكل شفاف: firestore.db() يرجّع واجهة تغلّف Firestore الحقيقي — نفس الاستدعاءات (collection/doc/where/
// orderBy/limit/select/startAt/count/get)، فكل أمر (بروفايل، احصائيات، متصدرين، فائزين، احداث…) يستفيد بدون تعديل.
//  • الكتابات تمر للأصل كما هي (وتفشل لو الحصة خالصة — الأوامر تتعامل معها).
//  • أول خطأ حصة ← نقلب لوضع الاحتياط ونعيد تجربة Firestore كل بضع دقائق (يرجع تلقائياً لما تتجدد الحصة).
//  • لو المجموعة ما هي منعكسة بـRTDB أو RTDB غير متاحة ← نرمي خطأ Firestore الأصلي (الأمر يعرض رسالته المعتادة).

const { Timestamp } = require('firebase-admin/firestore');
const logger = require('../utils/logger');

const ROOT = 'fsMirror';
const SUB = '__sub_';
const RETRY_MS = 3 * 60 * 1000; // كم نبقى بالاحتياط قبل ما نجرب Firestore مرة ثانية
const COLLECTION_TTL_MS = 5 * 60 * 1000; // كاش مجموعة كاملة بالذاكرة (للاستعلامات)
const MAX_CACHED_COLLECTIONS = 12;
const RTDB_TIMEOUT_MS = 20 * 1000;

let fallbackUntil = 0;
let lastLogAt = 0;
const collectionCache = new Map(); // path -> { at, docs:[{id,data}] }

const isQuotaError = (err) => !!err && (err.code === 8 || err.code === 'resource-exhausted' || /RESOURCE_EXHAUSTED|quota exceeded|quota/i.test(String(err.message || '')));
const inFallback = () => Date.now() < fallbackUntil;
function enterFallback(err) {
  const wasOn = inFallback();
  fallbackUntil = Date.now() + RETRY_MS;
  if (!wasOn || Date.now() - lastLogAt > 10 * 60 * 1000) {
    lastLogAt = Date.now();
    logger.warn('🛟 حصة Firestore خلصت — القراءة من النسخة الاحتياطية (Realtime Database) تلقائياً', { code: err && err.code });
  }
}

// ---- ترميز مفاتيح RTDB (نفس fs-failover.js) ----
const ILLEGAL = /[.$#[\]/%]/g;
const encKey = (k) => String(k).replace(ILLEGAL, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'));
const decKey = (k) => String(k).replace(/%([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const mirrorPath = (segs) => segs.reduce((out, s, i) => `${out}/${i >= 2 && i % 2 === 0 ? SUB : ''}${encKey(s)}`, ROOT);

function decode(v) {
  if (Array.isArray(v)) return v.map((x) => decode(x == null ? null : x));
  if (v && typeof v === 'object') {
    const keys = Object.keys(v);
    if (keys.length === 1 && keys[0] === '__ts' && typeof v.__ts === 'number') return Timestamp.fromMillis(v.__ts);
    const out = {};
    for (const k of keys) out[decKey(k)] = decode(v[k]);
    return out;
  }
  return v;
}
function nodeToData(node) {
  if (!node || typeof node !== 'object') return {};
  const fields = {};
  for (const k of Object.keys(node)) if (!k.startsWith(SUB)) fields[k] = node[k];
  return decode(fields);
}

// ---- قراءة RTDB ----
function withTimeout(p) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('RTDB timeout'), { code: 'RTDB_TIMEOUT' })), RTDB_TIMEOUT_MS))]);
}

// ---- لقطات بنفس شكل Firestore ----
const getPath = (data, field) => String(field).split('.').reduce((o, k) => (o == null ? undefined : o[k]), data);
function makeDocSnap(id, data, exists, pathSegs) {
  return {
    id,
    exists,
    data: () => (exists ? data : undefined),
    get: (field) => (exists ? getPath(data, field) : undefined),
    ref: { id, path: pathSegs.join('/') },
    readTime: Timestamp.now()
  };
}
function makeQuerySnap(docs) {
  return { docs, size: docs.length, empty: docs.length === 0, forEach: (cb, t) => docs.forEach((d, i) => cb.call(t, d, i)), readTime: Timestamp.now() };
}

async function readDoc(real, segs) {
  const rtdb = real.__rtdb();
  if (!rtdb) return null;
  const snap = await withTimeout(rtdb.ref(mirrorPath(segs)).get());
  if (snap.exists()) return makeDocSnap(segs[segs.length - 1], nodeToData(snap.val()), true, segs);
  // الوثيقة مو موجودة: نتأكد إن المجموعة منعكسة أصلاً (وإلا ما نقدر نجزم إنها محذوفة)
  const colSnap = await withTimeout(rtdb.ref(mirrorPath(segs.slice(0, -1))).limitToFirst(1).get());
  return colSnap.exists() ? makeDocSnap(segs[segs.length - 1], undefined, false, segs) : null;
}

async function loadCollection(real, segs) {
  const key = segs.join('/');
  const hit = collectionCache.get(key);
  if (hit && Date.now() - hit.at < COLLECTION_TTL_MS) return hit.docs;
  const rtdb = real.__rtdb();
  if (!rtdb) return null;
  const snap = await withTimeout(rtdb.ref(mirrorPath(segs)).get());
  if (!snap.exists()) return null;
  const val = snap.val() || {};
  const docs = Object.keys(val).filter((k) => val[k] && typeof val[k] === 'object').map((k) => ({ id: decKey(k), data: nodeToData(val[k]) }));
  if (collectionCache.size >= MAX_CACHED_COLLECTIONS) collectionCache.delete(collectionCache.keys().next().value);
  collectionCache.set(key, { at: Date.now(), docs });
  return docs;
}

// ---- محرك الاستعلام ----
const isTs = (v) => v && typeof v === 'object' && typeof v.toMillis === 'function';
function norm(v) {
  if (isTs(v)) return v.toMillis();
  if (v instanceof Date) return v.getTime();
  return v;
}
const segsOf = (f) => (f && typeof f === 'object' ? (Array.isArray(f.segments) ? f.segments : Array.isArray(f._segments) ? f._segments : null) : null);
const fieldName = (f) => (typeof f === 'string' ? f : segsOf(f) ? segsOf(f).join('.') : String(f));
const isDocId = (f) => fieldName(f) === '__name__';

function cmp(a, b) {
  a = norm(a);
  b = norm(b);
  if (a === b) return 0;
  const ta = typeof a;
  const tb = typeof b;
  if (ta !== tb) return ta < tb ? -1 : 1;
  return a < b ? -1 : 1;
}
function matches(doc, [field, op, rawVal]) {
  const dv = isDocId(field) ? doc.id : norm(getPath(doc.data, fieldName(field)));
  const v = norm(rawVal);
  if (dv === undefined || dv === null) return op === '!=' ? dv !== v : op === 'not-in' ? !(Array.isArray(v) && v.includes(dv)) : false;
  switch (op) {
    case '==': return dv === v;
    case '!=': return dv !== v;
    case '<': return typeof dv === typeof v && dv < v;
    case '<=': return typeof dv === typeof v && dv <= v;
    case '>': return typeof dv === typeof v && dv > v;
    case '>=': return typeof dv === typeof v && dv >= v;
    case 'in': return Array.isArray(v) && v.map(norm).includes(dv);
    case 'not-in': return Array.isArray(v) && !v.map(norm).includes(dv);
    case 'array-contains': return Array.isArray(dv) && dv.map(norm).includes(v);
    case 'array-contains-any': return Array.isArray(dv) && Array.isArray(v) && dv.some((x) => v.map(norm).includes(norm(x)));
    default: return false;
  }
}
const sortVal = (doc, field) => (isDocId(field) ? doc.id : getPath(doc.data, fieldName(field)));

function runQuery(docs, spec) {
  let rows = docs.filter((d) => spec.wheres.every((w) => matches(d, w)));
  const orders = spec.orders.length ? spec.orders : [{ field: '__name__', dir: 'asc' }];
  // Firestore يستبعد الوثائق اللي ما فيها حقل الترتيب
  for (const o of orders) if (!isDocId(o.field)) rows = rows.filter((d) => sortVal(d, o.field) !== undefined);
  rows.sort((a, b) => {
    for (const o of orders) {
      const c = cmp(sortVal(a, o.field), sortVal(b, o.field));
      if (c) return o.dir === 'desc' ? -c : c;
    }
    return 0;
  });
  const bound = (doc, vals, orderList) => {
    for (let i = 0; i < vals.length && i < orderList.length; i++) {
      const c = cmp(sortVal(doc, orderList[i].field), vals[i]);
      if (c) return orderList[i].dir === 'desc' ? -c : c;
    }
    return 0;
  };
  const valsOf = (b) => (b.snap ? orders.map((o) => sortVal({ id: b.snap.id, data: b.snap.data() }, o.field)) : b.vals);
  if (spec.startAt) rows = rows.filter((d) => { const c = bound(d, valsOf(spec.startAt), orders); return spec.startAt.after ? c > 0 : c >= 0; });
  if (spec.endAt) rows = rows.filter((d) => { const c = bound(d, valsOf(spec.endAt), orders); return spec.endAt.before ? c < 0 : c <= 0; });
  if (spec.offset) rows = rows.slice(spec.offset);
  if (spec.limit != null) rows = rows.slice(0, spec.limit);
  return rows;
}
function project(data, select) {
  if (!select || !select.length) return data;
  const out = {};
  for (const f of select) {
    const name = fieldName(f);
    if (name in data) out[name] = data[name];
  }
  return out;
}

// ---- الغلاف ----
const emptySpec = () => ({ wheres: [], orders: [], limit: null, offset: 0, select: null, startAt: null, endAt: null });

function wrapQuery(real, rawQuery, segs, spec) {
  const chain = (fn, mutate) => (...args) => wrapQuery(real, rawQuery[fn](...args), segs, mutate(structuredCloneSpec(spec), args));
  const overrides = {
    where: chain('where', (s, a) => (s.wheres.push([a[0], a[1], a[2]]), s)),
    orderBy: chain('orderBy', (s, a) => (s.orders.push({ field: a[0], dir: a[1] || 'asc' }), s)),
    limit: chain('limit', (s, a) => ((s.limit = a[0]), s)),
    offset: chain('offset', (s, a) => ((s.offset = a[0]), s)),
    select: chain('select', (s, a) => ((s.select = a), s)),
    startAt: chain('startAt', (s, a) => ((s.startAt = a[0] && a[0].exists !== undefined ? { snap: a[0] } : { vals: a }), s)),
    startAfter: chain('startAfter', (s, a) => ((s.startAt = a[0] && a[0].exists !== undefined ? { snap: a[0], after: true } : { vals: a, after: true }), s)),
    endAt: chain('endAt', (s, a) => ((s.endAt = a[0] && a[0].exists !== undefined ? { snap: a[0] } : { vals: a }), s)),
    endBefore: chain('endBefore', (s, a) => ((s.endAt = a[0] && a[0].exists !== undefined ? { snap: a[0], before: true } : { vals: a, before: true }), s)),
    get: () => guarded(() => rawQuery.get(), async () => {
      const docs = await loadCollection(real, segs);
      if (!docs) return null;
      const rows = runQuery(docs, spec).map((d) => makeDocSnap(d.id, project(d.data, spec.select), true, [...segs, d.id]));
      return makeQuerySnap(rows);
    }),
    count: () => ({
      get: () => guarded(() => rawQuery.count().get(), async () => {
        const docs = await loadCollection(real, segs);
        if (!docs) return null;
        const n = runQuery(docs, { ...spec, limit: spec.limit, select: null }).length;
        return { data: () => ({ count: n }) };
      })
    })
  };
  return proxyOver(rawQuery, overrides);
}
const structuredCloneSpec = (s) => ({ ...s, wheres: [...s.wheres], orders: [...s.orders] });

function wrapCollection(real, rawCol, segs) {
  const base = wrapQuery(real, rawCol, segs, emptySpec());
  const overrides = {
    doc: (id) => (id === undefined ? rawCol.doc() : wrapDoc(real, rawCol.doc(id), [...segs, String(id)]))
  };
  return proxyOver(base, overrides);
}

function wrapDoc(real, rawDoc, segs) {
  const overrides = {
    get: () => guarded(() => rawDoc.get(), () => readDoc(real, segs)),
    collection: (name) => wrapCollection(real, rawDoc.collection(name), [...segs, name])
  };
  return proxyOver(rawDoc, overrides);
}

function proxyOver(target, overrides) {
  return new Proxy(target, {
    get(t, prop) {
      if (prop in overrides) return overrides[prop];
      const v = t[prop];
      return typeof v === 'function' ? v.bind(t) : v;
    }
  });
}

/** يجرّب Firestore (إلا لو بوضع الاحتياط)، ولو خلصت الحصة يقرأ من RTDB. null من الاحتياط = ما نقدر ← الخطأ الأصلي */
async function guarded(primary, fallback) {
  if (!inFallback()) {
    try {
      return await primary();
    } catch (err) {
      if (!isQuotaError(err)) throw err;
      enterFallback(err);
      return viaFallback(fallback, err);
    }
  }
  return viaFallback(fallback, null, primary);
}
async function viaFallback(fallback, original, retry) {
  try {
    const r = await fallback();
    if (r) return r;
  } catch (err) {
    logger.warn('🛟 تعذّرت القراءة من النسخة الاحتياطية', { code: err && err.code, error: err && err.message });
  }
  if (original) throw original;
  // وضع الاحتياط بدون خطأ أصلي بيدنا: نجرب Firestore مرة وحدة عشان نرمي خطأ حقيقي بدل null
  return retry();
}

/** يغلّف كائن Firestore (db()) — rtdbGetter يرجّع قاعدة Realtime Database أو null */
function wrapDb(rawDb, rtdbGetter) {
  const real = { __rtdb: rtdbGetter };
  return proxyOver(rawDb, {
    collection: (name) => wrapCollection(real, rawDb.collection(name), [name]),
    doc: (path) => {
      const segs = String(path).split('/').filter(Boolean);
      return wrapDoc(real, rawDb.doc(path), segs);
    }
  });
}

module.exports = {
  wrapDb,
  isQuotaError,
  _internal: { runQuery, matches, mirrorPath, decode, nodeToData, enterFallback, reset: () => { fallbackUntil = 0; collectionCache.clear(); }, inFallback }
};
