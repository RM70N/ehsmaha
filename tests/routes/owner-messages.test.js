'use strict';
// رسائل المالك: (1) مستلم موجود بمجموعة users بلا مستند usernames (حالة الشاشة المبلّغ عنها) تصل (2) مستخدم غير موجود يُرفض
// (3) رسالة لستريمر يبث الآن: يُبحث بيوزر البث عن ستريمر مربوط ثم تُسلَّم لحسابه بالموقع؛ غير مربوط يُرفض ولا كتابة.
// كل شيء محلي: Firebase وهمي، لا اتصال بالإنتاج.   node tests/routes/owner-messages.test.js <root>
const path = require('path'); const E = require('./env');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '../..')), PORT = 8817;
const results = []; const check = (n, ok, d) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DB = {
  'users/uidB': { username: 'TORZ_77i', usernameLower: 'torz_77i' },              // لا يوجد usernames/torz_77i عمداً
  'users/uidS': { username: 'Sara_Site', usernameLower: 'sara_site' },
  'usernames/sara_site': { uid: 'uidS', username: 'Sara_Site' },
  'activeStreamers/cannon': { username: 'sara.live', platform: 'tiktok', gameTag: 'cannon', gameName: 'المدفع', uid: 'uidS' },
};
(async () => {
  const srv = await E.serve(ROOT, PORT); const b = await E.launch();
  const p = await E.newPage(b, ROOT, PORT, { db: DB }); await p.context().addInitScript(() => { window.__fakeRich = true; });
  await p.addInitScript(() => { window.__fakeUser && (window.__fakeUser.email = 'malshaifan1@gmail.com'); });
  await p.goto('http://localhost:' + PORT + '/', { waitUntil: 'domcontentloaded' }); await sleep(3500);
  const send = (fn, user, text) => p.evaluate(async ([fn, user, text]) => {
    window.__fakeLog.length = 0;
    document.getElementById('msg-personal-username').value = user; document.getElementById('msg-personal-text').value = text;
    await window[fn](); await new Promise((r) => setTimeout(r, 300));
    return { note: document.getElementById('msg-personal-note').textContent, writes: window.__fakeLog.filter((x) => x.op === 'set').map((x) => x.path + '|' + (x.data && x.data.text)) };
  }, [fn, user, text]);
  let r = await send('ownerSendPersonalMessage', 'TORZ_77i', 'ارحب');
  check('مستخدم بمجموعة users بلا مستند usernames: تُكتب الرسالة لمفتاحه ولا يظهر «ما فيه مستخدم»', r.writes.includes('personalMessages/torz_77i|ارحب') && !/ما فيه/.test(r.note), r);
  r = await send('ownerSendPersonalMessage', '@torz_77I', 'تجربة');
  check('اليوزر بحروف مختلطة و@ يُطبَّع', r.writes.includes('personalMessages/torz_77i|تجربة'), r);
  r = await send('ownerSendPersonalMessage', 'nobody_here', 'x');
  check('يوزر غير موجود: رفض بلا كتابة', /ما فيه مستخدم/.test(r.note) && r.writes.length === 0, r);
  r = await send('ownerSendStreamerMessage', 'Sara.Live', 'اشتقنا لك');
  check('ستريمر يبث الآن: تصل لحسابه بالموقع (sara_site)', r.writes.includes('personalMessages/sara_site|اشتقنا لك'), r);
  r = await send('ownerSendStreamerMessage', '@sara.live', 'مرة ثانية');
  check('يقبل @ وحروف مختلطة', r.writes.includes('personalMessages/sara_site|مرة ثانية'), r);
  r = await send('ownerSendStreamerMessage', 'not_live_user', 'x');
  check('يوزر ليس ستريمر مربوطاً الآن: رفض بلا كتابة', /ما لقيت ستريمر/.test(r.note) && r.writes.length === 0, r);
  // واجهة الاستوديو: قسم «ستريمر يبث الآن»
  const ui = await p.evaluate(async () => { await OwnerStudio.open && OwnerStudio.open(); await new Promise((r) => setTimeout(r, 2500)); const f = document.getElementById('owner-studio-frame'); if (!f) return { noframe: true }; const w = f.contentWindow; w.Studio.go('messages'); await new Promise((r) => setTimeout(r, 800)); const seg = [...w.document.querySelectorAll('#ms-seg button')].map((x) => x.textContent); const btn = [...w.document.querySelectorAll('#ms-seg button')].find((x) => /ستريمر/.test(x.textContent)); if (btn) btn.click(); await new Promise((r) => setTimeout(r, 800)); const label = (w.document.querySelector('#ms-user label') || {}).textContent; const send = w.document.getElementById('ms-send'); w.document.getElementById('ms-u').value = 'sara.live'; w.document.getElementById('ms-u').dispatchEvent(new Event('input', { bubbles: true })); w.document.getElementById('ms-t').value = 'من الاستوديو'; w.document.getElementById('ms-t').dispatchEvent(new Event('input', { bubbles: true })); window.__fakeLog.length = 0; if (send) send.click(); await new Promise((r) => setTimeout(r, 1500)); return { seg, label, writes: window.__fakeLog.filter((x) => x.op === 'set').map((x) => x.path + '|' + (x.data && x.data.text)) }; });
  check('استوديو المالك: القسم الجديد ظاهر ويرسل لستريمر يبث الآن', ui.seg && ui.seg.some((t) => /ستريمر/.test(t)) && ui.writes && ui.writes.includes('personalMessages/sara_site|من الاستوديو'), ui);
  // جهة المستلم: حساب TORZ_77i يستمع على personalMessages/torz_77i، وعند وصول مستند حديث يظهر البانر بنصه
  const q = await E.newPage(b, ROOT, PORT, { db: DB }); await q.context().addInitScript(() => { window.__fakeRich = true; });
  await q.addInitScript(() => { setTimeout(() => { window.__fakeUser && (window.__fakeUser.displayName = 'TORZ_77i'); }, 0); });
  await q.goto('http://localhost:' + PORT + '/', { waitUntil: 'domcontentloaded' }); await sleep(3500);
  const rc = await q.evaluate(async () => {
    window.currentUsername = 'TORZ_77i'; try { currentUsername = 'TORZ_77i'; } catch (e) {} personalMsgListenerStarted = false; personalMessageBoot();
    const subs = Object.keys(window.__fakeFs.l).filter((k) => /personalMessages/.test(k));
    (window.__fakeFs.l['personalMessages/torz_77i'] || []).forEach((cb) => cb({ exists: () => true, data: () => ({ text: 'ارحب يا افضل ستريمر', sentAt: Date.now(), position: 'center', durationMode: 'permanent' }) }));
    await new Promise((r) => setTimeout(r, 400));
    const bn = document.getElementById('msg-personal-banner'); return { subs, visible: bn.classList.contains('visible'), text: document.getElementById('msg-personal-banner-text').textContent };
  });
  check('المستلم: يستمع على مفتاح اسمه ويظهر البانر بنص الرسالة', rc.subs.includes('personalMessages/torz_77i') && rc.visible && rc.text === 'ارحب يا افضل ستريمر', rc);
  await b.close(); srv.close(); const ok = results.filter(Boolean).length; console.log('\n' + ok + '/' + results.length + ' passed'); process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.log('FATAL', e.stack || e.message); process.exit(2); });
