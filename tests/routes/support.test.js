'use strict';
// صفحة الدعم في متصفح حقيقي (Firebase وهمي معزول بذاكرة بسيطة): إنشاء تذكرة بدفعة + حد الفاصل، المحادثة، الرد، الإغلاق/إعادة الفتح،
// علامة «مقروء»، عزل الحساب، الضيف، الجوال. بيانات اصطناعية للاختبار فقط. التحقق بالقواعد مغطى في rules-support.test.mjs.
//   node tests/routes/support.test.js <deploy_dir>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2]), PORT = 8848;
const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 300) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function install(o) {
  const f = window.__fb; window.__db = o.db; window.__writes = []; const T = (ms) => ({ toMillis: () => ms });
  Object.keys(o.db).forEach((k) => { const d = o.db[k]; Object.keys(d).forEach((x) => { if (d[x] && d[x].__ms !== undefined) d[x] = T(d[x].__ms); }); });
  f.collection = (db, ...p) => ({ __col: p.join('/') }); f.doc = (db, ...p) => (db && db.__col ? { __path: db.__col + '/auto' + Math.random().toString(36).slice(2, 8) } : { __path: p.join('/') });
  f.where = (a, op, v) => ({ a, op, v }); f.orderBy = () => ({}); f.limit = () => ({}); f.query = (c, ...cs) => Object.assign({}, c, { cs });
  f.serverTimestamp = () => ({ __ts: true }); f.increment = (n) => ({ __inc: n });
  const norm = (v) => { const r = {}; Object.keys(v).forEach((k) => { r[k] = v[k] && v[k].__ts ? T(Date.now()) : v[k]; }); return r; };
  const apply = (path, v, merge) => { const cur = window.__db[path] || {}; const nv = Object.assign({}, merge ? cur : {}); Object.keys(v).forEach((k) => { const x = v[k]; nv[k] = x && x.__ts ? T(Date.now()) : x && x.__inc != null ? (cur[k] || 0) + x.__inc : x; }); window.__db[path] = nv; };
  f.getDocs = async (q) => { const col = q.__col, items = []; Object.keys(window.__db).forEach((k) => { if (k.startsWith(col + '/') && !k.slice(col.length + 1).includes('/')) { const d = window.__db[k]; const w = (q.cs || []).find((c) => c.a); if (w && d[w.a] !== w.v) return; items.push({ id: k.slice(col.length + 1), data: () => d }); } }); return { forEach: (cb) => items.forEach(cb), size: items.length }; };
  f.getDoc = async (r) => { const v = window.__db[r.__path]; return { exists: () => v !== undefined, data: () => v }; };
  f.updateDoc = async (r, v) => { window.__writes.push({ op: 'update', path: r.__path, data: v }); apply(r.__path, v, true); };
  f.setDoc = async (r, v) => { window.__writes.push({ op: 'set', path: r.__path, data: v }); apply(r.__path, v, false); };
  f.writeBatch = () => { const ops = []; return { set: (r, v) => ops.push(['set', r, v]), update: (r, v) => ops.push(['update', r, v]), commit: async () => { ops.forEach(([op, r, v]) => { window.__writes.push({ op, path: r.__path, data: v, batch: true }); apply(r.__path, v, op === 'update'); }); } }; };
  f.auth = f.auth || {}; f.auth.currentUser = { uid: o.uid };
}
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch(); const base = 'http://localhost:' + PORT; const errs = [];
  const T = (ms) => ({ __ms: ms });
  const p = await E.newPage(b, ROOT, PORT, {}); const reqs = []; p.on('request', (r) => reqs.push(r.url())); p.on('pageerror', (e) => { if (!/webgl/i.test(e.message)) errs.push(e.message); });
  await p.goto(base + '/', { waitUntil: 'load' }); await sleep(3500);
  await p.evaluate(() => document.querySelectorAll('.wlc-root').forEach((e) => e.remove()));
  check('لا شيء من الدعم يُحمَّل في الرئيسية (كسول)', !reqs.some((u) => /\/support\//.test(u)), reqs.filter((u) => /support/.test(u)));
  const NOW = Date.now();
  const db = {
    'supportTickets/tkA': { uid: 'u1', username: 'tester', type: 'problem', category: 'game', subject: 'اللعبة تتوقف', body: 'عند بدء الجولة تتجمد الشاشة.', status: 'pending', userUnread: true, staffUnread: false, lastBy: 'staff', msgCount: 1, createdAt: T(NOW - 5 * 3600000), updatedAt: T(NOW - 3600000) },
    'supportTickets/tkA/messages/m1': { by: 'staff', uid: 'own1', name: 'فريق احسمها', text: 'جرّب تحديث الصفحة ثم أخبرنا.', createdAt: T(NOW - 3600000) },
    'supportTickets/tkB': { uid: 'u1', username: 'tester', type: 'suggestion', category: 'idea', subject: 'فكرة لعبة جديدة', body: 'أقترح لعبة أسئلة سريعة للفرق.', status: 'closed', userUnread: false, staffUnread: false, lastBy: 'user', msgCount: 0, createdAt: T(NOW - 9 * 86400000), updatedAt: T(NOW - 8 * 86400000) },
    'supportTickets/tkOther': { uid: 'u2', username: 'غريب', type: 'problem', category: 'other', subject: 'تذكرة مستخدم آخر', body: 'لا يجب أن تظهر لي هذه التذكرة أبداً.', status: 'open', createdAt: T(NOW), updatedAt: T(NOW) }
  };
  await p.evaluate(install, { db, uid: 'u1' });
  await p.evaluate(() => { window.__drawerCalls = []; });
  await p.evaluate(() => { sideDrawerOpen(); }); await sleep(900);
  await p.click('#side-drawer [data-go=support]'); await sleep(2600);
  check('لا بند/نافذة «اقتراح أو مشكلة واجهتني» القديمة في القائمة أو الصفحة', await p.evaluate(() => !document.getElementById('feedback-modal-overlay') && !/اقتراح أو مشكلة واجهتني/.test(document.getElementById('side-drawer').textContent) && typeof feedbackOpen === 'undefined'));
  check('بند «الدعم» في القائمة يفتح صفحة الدعم على «تذكرة جديدة»', await p.evaluate(() => document.getElementById('pg-support').classList.contains('active') && !!document.getElementById('sp-subj')) && reqs.some((u) => /support\/support\.js/.test(u)));
  // تحقق المدخلات
  await p.fill('#sp-subj', 'ab'); await p.fill('textarea#sp-body', 'قصير'); await p.click('[data-a=submit]'); await sleep(300);
  check('مدخلات ناقصة: رسائل الخطأ بلا أي كتابة', await p.evaluate(() => document.querySelectorAll('.errs li').length === 2) && (await p.evaluate(() => window.__writes.length)) === 0);
  await p.click('[data-a=type][data-v=suggestion]'); await p.selectOption('#sp-cat', 'idea'); await p.fill('#sp-subj', 'اقتراح تحسين القائمة'); await p.fill('textarea#sp-body', 'أتمنى إضافة وضع فاتح للقائمة الجانبية لتناسب الأجهزة.'); await sleep(150);
  check('العدّادات تتحدث', /٨٠/.test(await p.evaluate(() => document.getElementById('sp-sc').textContent)), await p.evaluate(() => document.getElementById('sp-sc').textContent));
  await p.click('[data-a=submit]'); await sleep(1400);
  const W = await p.evaluate(() => window.__writes), tw = W.find((w) => /^supportTickets\/[^/]+$/.test(w.path)), lw = W.find((w) => /^supportLimits\/u1$/.test(w.path));
  check('الإنشاء: دفعة واحدة تكتب التذكرة وsupportLimits معاً', tw && lw && tw.batch && lw.batch, W.map((w) => w.path));
  check('شكل التذكرة مطابق للقواعد (حقول محددة، open، normal، staffUnread)', tw && Object.keys(tw.data).sort().join() === 'assignee,body,category,createdAt,lastBy,msgCount,page,priority,staffUnread,status,subject,type,uid,updatedAt,userUnread,username,v' && tw.data.status === 'open' && tw.data.priority === 'normal' && tw.data.type === 'suggestion' && tw.data.category === 'idea' && tw.data.uid === 'u1' && tw.data.userUnread === false && tw.data.staffUnread === true && tw.data.v === 1, tw && tw.data);
  check('شاشة «وصلتنا تذكرتك» برقم التذكرة', await p.evaluate(() => /وصلتنا تذكرتك/.test(document.getElementById('sp-body').textContent) && /#/.test(document.getElementById('sp-body').textContent)));
  await p.click('[data-a=tolist]'); await sleep(600);
  check('القائمة: 3 تذاكر لي فقط (تذكرة المستخدم الآخر لا تظهر)', await p.evaluate(() => document.querySelectorAll('#pg-support .tk').length === 3 && !/مستخدم آخر/.test(document.getElementById('sp-body').textContent)), await p.evaluate(() => [...document.querySelectorAll('#pg-support .tk b')].map((e) => e.textContent)));
  check('التذكرة غير المقروءة أولاً وعليها نقطة', await p.evaluate(() => { const f = document.querySelector('#pg-support .tk'); return !!f.querySelector('.dot') && /اللعبة تتوقف/.test(f.textContent); }), await p.evaluate(() => document.querySelector('#pg-support .tk').outerHTML.slice(0, 200)));
  // حد الفاصل
  await p.click('[data-a=new]'); await p.fill('#sp-subj', 'تذكرة ثانية سريعة'); await p.fill('textarea#sp-body', 'نص كافٍ لتذكرة ثانية متتالية مباشرة.'); await p.evaluate(() => { window.__writes.length = 0; }); await p.click('[data-a=submit]'); await sleep(400);
  check('تذكرة ثانية فوراً: تُمنع برسالة الفاصل بلا كتابة', await p.evaluate(() => /دقيقتان/.test(document.querySelector('.errs') ? document.querySelector('.errs').textContent : '')) && (await p.evaluate(() => window.__writes.length)) === 0);
  await p.click('[data-a=tolist]'); await sleep(300);
  // فتح التذكرة المرد عليها
  await p.evaluate(() => { window.__writes.length = 0; }); await p.click('.tk[data-id=tkA]'); await sleep(900);
  check('المحادثة: نص التذكرة + رد الفريق', await p.evaluate(() => { const t = document.querySelector('.rp').textContent; return /تتجمد الشاشة/.test(t) && /جرّب تحديث الصفحة/.test(t) && /فريق احسمها/.test(t); }));
  check('فتح الرد يضع «مقروء» فقط (حقل userUnread وحده)', (await p.evaluate(() => window.__writes)).some((w) => w.path === 'supportTickets/tkA' && Object.keys(w.data).join() === 'userUnread' && w.data.userUnread === false));
  check('اختفاء نقطة الرد الجديد', await p.evaluate(() => !document.querySelector('.tk[data-id=tkA] .dot')));
  // رد المستخدم
  await p.fill('#sp-reply', 'جرّبت ولا تزال المشكلة'); await p.evaluate(() => { window.__writes.length = 0; }); await p.click('[data-a=send]'); await sleep(1200);
  const rw = await p.evaluate(() => window.__writes), rm = rw.find((w) => /messages\//.test(w.path)), ru = rw.find((w) => w.path === 'supportTickets/tkA');
  check('الرد: رسالة by=user وتحديث التذكرة (open، staffUnread، msgCount+1) بدفعة', rm && rm.data.by === 'user' && rm.data.uid === 'u1' && rm.batch && ru && ru.data.status === 'open' && ru.data.staffUnread === true && ru.data.lastBy === 'user' && ru.data.msgCount.__inc === 1 && Object.keys(ru.data).sort().join() === 'lastBy,msgCount,staffUnread,status,updatedAt', rw);
  check('الرد يظهر في المحادثة وحالة التذكرة «مفتوحة»', await p.evaluate(() => /ولا تزال المشكلة/.test(document.querySelector('.rp').textContent) && /مفتوحة/.test(document.querySelector('.rp .st').textContent)));
  // إغلاق وإعادة فتح
  await p.click('[data-a=close]'); await sleep(900);
  check('الإغلاق: تحديث status=closed فقط مع updatedAt، وصندوق الرد يختفي', (await p.evaluate(() => window.__writes)).some((w) => w.path === 'supportTickets/tkA' && w.data.status === 'closed' && Object.keys(w.data).sort().join() === 'status,updatedAt') && await p.evaluate(() => !document.getElementById('sp-reply') && /مغلقة/.test(document.querySelector('.rp').textContent)));
  await p.click('[data-a=reopen]'); await sleep(900);
  check('إعادة الفتح تُعيد صندوق الرد', await p.evaluate(() => !!document.getElementById('sp-reply')));
  // عزل الحساب
  await p.evaluate(() => { window.__fb.auth.currentUser = { uid: 'u2' }; show('home'); return supportOpen(); }); await sleep(1500);
  check('تبديل الحساب: يظهر تذاكر الحساب الجديد فقط', await p.evaluate(() => [...document.querySelectorAll('#pg-support .tk b')].map((e) => e.textContent).join() === 'تذكرة مستخدم آخر'));
  // لا أخطاء + الجوال + الضيف
  const m = await E.newPage(b, ROOT, PORT, { viewport: { width: 390, height: 844 } }); await m.goto(base + '/', { waitUntil: 'load' }); await sleep(3000);
  await m.evaluate(install, { db, uid: 'u1' }); await m.evaluate(() => supportOpen()); await sleep(1800); await m.click('.tk[data-id=tkA]'); await sleep(800);
  check('الجوال: لا تمرير أفقي', (await m.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1);
  check('الجوال: المحادثة تعرض زر «كل التذاكر»', await m.evaluate(() => getComputedStyle(document.querySelector('.rp .only-m')).display !== 'none'));
  const g = await E.newPage(b, ROOT, PORT, { user: false }); await g.goto(base + '/', { waitUntil: 'load' }); await sleep(3000);
  await g.evaluate(() => supportOpen()); await sleep(700);
  check('الضيف: لا تُفتح الصفحة', !(await g.evaluate(() => { const e = document.getElementById('pg-support'); return e && e.classList.contains('active'); })));
  check('بلا أخطاء JavaScript', errs.length === 0, errs);
  await b.close(); srv.close(); const okc = res.filter(Boolean).length; console.log(okc + '/' + res.length + ' passed'); process.exit(okc === res.length ? 0 : 1);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
