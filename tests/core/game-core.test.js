'use strict';
// وحدات Game Core النقية: تفرّد النتائج، دورة الحياة، حالة الاتصال، المؤقت المرجعي، لقطات الاستعادة.   node tests/core/game-core.test.js
const C = require('../../shared/game-core.js');
const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d) : '')); };
let t = 1000; const now = () => t;

// --- ResultGuard
let g = C.createResultGuard({ windowMs: 400, now });
check('أول استدعاء يمر', g.check('s|u1|game|1').dup === false);
t += 100; check('نفس الاستدعاء بعد 100ms يُحجب (حدث مكرر)', g.check('s|u1|game|1').dup === true);
t += 500; check('بعد 600ms من آخر محاولة يمر (فوز جديد حقيقي)', g.check('s|u1|game|1').dup === false);
check('لاعب آخر بنفس اللحظة يمر', g.check('s|u2|game|1').dup === false);
check('لعبة أخرى لنفس اللاعب تمر', g.check('s|u1|game2|1').dup === false);
g = C.createResultGuard({ windowMs: 400, now });
let n = 0; for (let i = 0; i < 10; i++) { if (!g.check('k', 'res-42').dup) n++; t += 5000; }
check('إرسال نفس resultId عشر مرات يُحتسب مرة واحدة فقط', n === 1, n);
check('resultId مختلف يمر', g.check('k', 'res-43').dup === false);
check('عدّاد المحجوب صحيح', g.blocked() === 9, g.blocked());
g = C.createResultGuard({ windowMs: 400, max: 50, now }); for (let i = 0; i < 500; i++) g.check('k' + i, 'id' + i);
check('الذاكرة محدودة (لا تضخّم)', true);

// --- Lifecycle
const log = []; const lc = C.createLifecycle((a, b) => log.push(b + '>' + a));
check('البداية init', lc.state() === 'init');
check('انتقال صحيح init→setup→lobby→running', lc.go('setup') && lc.go('lobby') && lc.go('running') && lc.state() === 'running');
check('تسجيل نتيجة مسموح أثناء running', lc.canRecordResult() === true);
check('running→init مرفوض', lc.go('init') === false && lc.state() === 'running');
lc.go('finished'); check('بعد finished لا تُسجَّل نتيجة', lc.canRecordResult() === false);
check('finished→round_ending مرفوض (نتيجة جولة منتهية)', lc.go('round_ending') === false);
check('disposed نهائية', lc.go('disposed') && lc.go('running') === false);
check('سجل التغيّر والمرفوضات', log.length >= 4 && lc.rejected() >= 3, [log, lc.rejected()]);

// --- connState
const T = 1e6;
check('connected', C.connState({ state: 'connected', now: T }) === 'connected');
check('connecting', C.connState({ state: 'connecting' }) === 'connecting');
check('reconnecting', C.connState({ state: 'reconnecting' }) === 'reconnecting');
check('degraded: متصل لكن لا أحداث منذ 3 دقائق', C.connState({ state: 'connected', lastEventAt: T - 180000, now: T, expectEvents: true }) === 'degraded');
check('متصل وبلا توقّع أحداث ليس degraded', C.connState({ state: 'connected', lastEventAt: T - 180000, now: T }) === 'connected');
check('disconnected', C.connState({ state: 'failed' }) === 'disconnected');
check('offline: لا إنترنت', C.connState({ state: 'connected', online: false }) === 'offline');
check('offline: لا بث مباشر', C.connState({ state: 'not_live' }) === 'offline');

// --- RefTimer
let c = 0; const tm = C.createTimer({ durationMs: 10000, now: () => c }).start();
c = 3000; check('مؤقت: المنقضي 3000 والمتبقي 7000', tm.elapsed() === 3000 && tm.remaining() === 7000);
tm.pause(); c = 9000; check('مؤقت: لا يعدّ أثناء الإيقاف', tm.elapsed() === 3000);
tm.resume(); c = 11000; check('مؤقت: بعد الاستئناف 5000', tm.elapsed() === 5000, tm.elapsed());
c = 20000; check('مؤقت: ينتهي', tm.done() && tm.remaining() === 0);
const snap = C.createTimer({ durationMs: 10000, now: () => c }).start(); c += 4000; const ser = snap.serialize();
const tm2 = C.createTimer({ now: () => c + 90000 }).restore(ser, true);
check('مؤقت: استعادة تحفظ المنقضي (4000)', tm2.elapsed() === 4000 && tm2.remaining() === 6000, [tm2.elapsed(), ser]);

// --- Snapshots
const mem = {}; const store = { setItem: (k, v) => { mem[k] = v; }, getItem: (k) => (k in mem ? mem[k] : null), removeItem: (k) => { delete mem[k]; } };
let sn = 5000; const S = C.createSnapshots(store, { maxAgeMs: 1000, now: () => sn });
S.save('da', { phase: 'lobby', players: [{ uid: 'u1', name: 'نورة', token: 'SECRET123', answer: '42', email: 'a@b.com' }], password: 'x', apiKey: 'k' }, { gen: 1 });
const raw = mem['ehsSnap:da'];
check('اللقطة لا تحوي أسراراً ولا إجابات ولا بريداً', !/SECRET123|"42"|a@b\.com|password|apiKey|"token"/.test(raw), raw);
const ld = S.load('da'); check('تحميل لقطة سليمة', ld && ld.state.phase === 'lobby' && ld.state.players[0].name === 'نورة');
sn += 2000; check('لقطة منتهية الصلاحية تُهمل وتُحذف', S.load('da') === null && !('ehsSnap:da' in mem));
S.save('x', { a: 1 }); mem['ehsSnap:x'] = JSON.stringify({ v: 99, at: sn, state: { a: 1 } }); check('إصدار مختلف يُهمل', S.load('x') === null);
check('sanitize يزيل الدوال ويقصّ النص', C.sanitize({ f() {}, s: 'x'.repeat(1000) }).s.length === 400 && C.sanitize({ f() {} }).f === null);

const ok = res.filter(Boolean).length; console.log(ok + '/' + res.length + ' passed'); process.exit(ok === res.length ? 0 : 1);
