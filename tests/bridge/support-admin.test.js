'use strict';
// إدارة الدعم بلوحة المالك: قائمة مرتّبة، المحادثة، الرد (دفعة)، الحالة، الأولوية والمُسنَد، الملاحظات الداخلية، الردود الجاهزة، سجل التدقيق. بيانات اصطناعية.
const { boot, mkCheck, sleep } = require('./ops-studio-harness');
const { check, done } = mkCheck();
(async () => {
  const T = await boot(); const { go, fe, he } = T;
  await he(() => {
    const now = Date.now(), t = (ms) => ({ toMillis: () => ms });
    window.__db = {
      'supportTickets/t1': { uid: 'uA', username: 'سعد', type: 'problem', category: 'game', subject: 'اللعبة تتوقف', body: 'تتجمد الشاشة', page: 'home', status: 'open', priority: 'normal', assignee: '', staffUnread: true, userUnread: false, createdAt: t(now - 7200000), updatedAt: t(now - 3600000) },
      'supportTickets/t2': { uid: 'uB', username: 'ريم', type: 'suggestion', category: 'idea', subject: 'فكرة', body: 'وضع فاتح', status: 'pending', priority: 'high', staffUnread: false, createdAt: t(now - 9000000), updatedAt: t(now - 8000000) },
      'supportTickets/t3': { uid: 'uC', username: 'نورة', type: 'question', category: 'other', subject: 'سؤال قديم', body: 'كيف؟', status: 'closed', priority: 'low', createdAt: t(now - 86400000), updatedAt: t(now - 80000000) },
      'supportTickets/t1/messages/m1': { by: 'user', uid: 'uA', name: 'سعد', text: 'ما زالت المشكلة', createdAt: t(now - 3600000) },
      'feedbackCannedResponses/c1': { title: 'شكراً', text: 'شكراً لبلاغك، نعمل عليه.' }
    };
    window.__writes = []; const x = window.__fbx;
    x.collection = (db, ...p) => ({ __col: p.join('/') }); x.doc = (db, ...p) => (db && db.__col ? { __path: db.__col + '/auto1' } : { __path: p.join('/') });
    x.orderBy = () => ({}); x.limit = () => ({}); x.query = (c) => c; x.serverTimestamp = () => ({ __ts: true }); x.increment = (n) => ({ __inc: n });
    x.getDocs = async (q) => { const col = q.__col, items = []; Object.keys(window.__db).forEach((k) => { if (k.startsWith(col + '/') && !k.slice(col.length + 1).includes('/')) items.push({ id: k.slice(col.length + 1), data: () => window.__db[k] }); }); return { forEach: (cb) => items.forEach(cb) }; };
    const ap = (p, v, merge) => { const cur = window.__db[p] || {}; const nv = Object.assign({}, merge ? cur : {}); Object.keys(v).forEach((k) => { nv[k] = v[k] && v[k].__ts ? { toMillis: () => Date.now() } : v[k]; }); window.__db[p] = nv; };
    x.updateDoc = async (r, v) => { window.__writes.push({ op: 'update', path: r.__path, data: v }); ap(r.__path, v, true); };
    x.setDoc = async (r, v) => { window.__writes.push({ op: 'set', path: r.__path, data: v }); ap(r.__path, v, false); };
    x.writeBatch = () => { const ops = []; return { set: (r, v) => ops.push(['set', r, v]), update: (r, v) => ops.push(['update', r, v]), commit: async () => { ops.forEach(([op, r, v]) => { window.__writes.push({ op, path: r.__path, data: v, batch: true }); ap(r.__path, v, op === 'update'); }); } }; };
    x.auth = x.auth || {}; x.auth.currentUser = { uid: 'own1' };
  });
  await fe(() => { window.__logs = []; EhsAdminData.log = async (a, o) => { window.__logs.push([a, o]); return true; }; });
  await go('support', 1300);
  const txt = () => fe(() => document.querySelector('#sp-main').innerText);
  check('القسم مسجّل ضمن المجتمع', await fe(() => !!Studio.sections.support));
  let t = await txt();
  check('الافتراضي «النشطة»: تذكرتان (مفتوحة + بانتظار) والمغلقة مخفية', /اللعبة تتوقف/.test(t) && /فكرة/.test(t) && !/سؤال قديم/.test(t), t.slice(0, 200));
  check('الأولوية العالية أولاً', await fe(() => document.querySelector('#sp-list .id-item b').textContent === 'فكرة'));
  await fe(() => document.querySelector('[data-sp-f=all]').click()); await sleep(200);
  check('«الكل» يعرض الثلاث', await fe(() => document.querySelectorAll('#sp-list .id-item').length === 3));
  await fe(() => document.querySelector('[data-sp-id=t1]').click()); await sleep(900);
  t = await fe(() => document.querySelector('#sp-thread').innerText);
  check('المحادثة: النص الأول ورد المستخدم', /تتجمد الشاشة/.test(t) && /ما زالت المشكلة/.test(t));
  check('فتحها يضع staffUnread=false', (await he(() => window.__writes)).some((w) => w.path === 'supportTickets/t1' && w.data.staffUnread === false));
  await fe(() => { const s = document.getElementById('sp-can'); s.value = 'c1'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  check('الرد الجاهز يملأ صندوق الرد (من feedbackCannedResponses)', /شكراً لبلاغك/.test(await fe(() => document.getElementById('sp-rep').value)));
  await he(() => { window.__writes.length = 0; }); await fe(() => document.querySelector('[data-sp-send]').click()); await sleep(1300);
  const W = await he(() => window.__writes), m = W.find((w) => /messages\//.test(w.path)), u = W.find((w) => w.path === 'supportTickets/t1' && w.data.lastBy === 'staff');
  check('الرد: رسالة by=staff + تحديث (pending، userUnread، msgCount+1) بدفعة', m && m.data.by === 'staff' && m.batch && u && u.data.status === 'pending' && u.data.userUnread === true && u.data.staffUnread === false && u.data.msgCount.__inc === 1 && Object.keys(u.data).sort().join() === 'lastBy,msgCount,staffUnread,status,updatedAt,userUnread', W);
  check('سجل التدقيق: support.reply', (await fe(() => window.__logs)).some((l) => l[0] === 'support.reply' && l[1].resourceId === 't1'));
  await he(() => { window.__writes.length = 0; }); await fe(() => document.querySelector('[data-sp-st=resolved]').click()); await sleep(700);
  check('تم الحل: تحديث status=resolved + سجل support.status', (await he(() => window.__writes)).some((w) => w.path === 'supportTickets/t1' && w.data.status === 'resolved') && (await fe(() => window.__logs)).some((l) => l[0] === 'support.status'));
  check('بعد الحل يظهر زر «إعادة فتح»', await fe(() => !!document.querySelector('[data-sp-st=open]')));
  await fe(() => { document.getElementById('sp-prio').value = 'high'; document.getElementById('sp-asg').value = 'سلطان'; document.querySelector('[data-sp-meta]').click(); }); await sleep(600);
  check('الأولوية والمُسنَد يُحفظان', (await he(() => window.__db['supportTickets/t1'])).priority === 'high' && (await he(() => window.__db['supportTickets/t1'])).assignee === 'سلطان');
  await he(() => { window.__writes.length = 0; }); await fe(() => { document.getElementById('sp-note').value = 'متكرر من نفس الجهاز'; document.querySelector('[data-sp-note]').click(); }); await sleep(900);
  const nw = (await he(() => window.__writes)).find((w) => /^supportNotes\/t1\/items\//.test(w.path));
  check('الملاحظة الداخلية في supportNotes (منفصلة عن التذكرة) بحقول محددة', nw && Object.keys(nw.data).sort().join() === 'by,createdAt,text' && nw.data.text === 'متكرر من نفس الجهاز', nw);
  check('الملاحظة تظهر بقسم الداخلية وليس في المحادثة', await fe(() => /متكرر من نفس الجهاز/.test(document.querySelector('#sp-thread').innerText)));
  const KNOWN = /webgl|reading 'forEach'|getIdToken is not a function/i;
  check('بلا أخطاء JS جديدة', !T.ferr.filter((e) => !KNOWN.test(e)).length && !T.perr.filter((e) => !KNOWN.test(e)).length, [T.ferr, T.perr]);
  await T.browser.close(); process.exit(done() ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
