'use strict';
// إدارة الإنجازات بلوحة المالك: تفعيل الافتراضية، إنشاء/تعديل/تعطيل، المنح الإداري بسجل تدقيق، وحماية غير المالك. بيانات اصطناعية للاختبار.
const { boot, mkCheck, sleep } = require('./ops-studio-harness');
const { check, done } = mkCheck();
(async () => {
  const T = await boot(); const { f, go, fe, he } = T;
  await he(() => {
    window.__defs = {}; window.__earned = {}; window.__writes = []; const x = window.__fbx;
    x.doc = (db, ...p) => ({ __path: p.join('/') });
    x.getDocs = async () => ({ forEach(cb) { Object.keys(window.__defs).forEach((id) => cb({ id, data: () => window.__defs[id] })); } });
    x.getDoc = async (r) => { const e = window.__earned[r.__path]; return { exists: () => !!e, data: () => e }; };
    x.serverTimestamp = () => ({ __ts: true });
    x.setDoc = async (r, v) => { window.__writes.push({ path: r.__path, data: v }); if (/^achievementDefs\//.test(r.__path)) window.__defs[r.__path.split('/')[1]] = v; if (/\/earned\//.test(r.__path)) window.__earned[r.__path] = v; };
  });
  await fe(() => { window.__logs = []; EhsAdminData.log = async (a, o) => { window.__logs.push([a, o]); return true; }; EhsAdminData.lookupUser = async (q) => ({ uid: 'uTarget0000000001', username: String(q) }); });
  await go('achievements', 900);
  const txt = () => fe(() => document.querySelector('#ach-main').innerText);
  check('القسم مسجّل ضمن مجموعة المكافآت', await fe(() => !!Studio.sections.achievements));
  let t = await txt();
  check('16 إنجازاً افتراضياً كلها «غير مفعّل بعد» + زر التفعيل', (t.match(/غير مفعّل بعد/g) || []).length === 17 && /تفعيل الإنجازات الافتراضية/.test(t), t.slice(0, 200));
  await fe(() => document.querySelector('[data-ach-seed]').click()); await sleep(400);
  await fe(() => document.querySelector('[data-ok]').click()); await sleep(1500);
  const W = await he(() => window.__writes);
  check('التفعيل كتب 16 تعريفاً بشكل صحيح (حقول محددة، ver، active، reward)', W.length === 16 && W.every((w) => /^achievementDefs\//.test(w.path) && Object.keys(w.data).sort().join() === 'active,cat,cond,desc,icon,id,name,order,reward,updatedAt,ver' && w.data.ver === 1 && w.data.active === true), W[0]);
  check('سجل التدقيق: achievement.seed', (await fe(() => window.__logs)).some((l) => l[0] === 'achievement.seed'));
  t = await txt();
  check('بعد التفعيل: كلها «فعّال» ولا لافتة تفعيل', (t.match(/فعّال/g) || []).length >= 16 && !/تفعيل الإنجازات الافتراضية/.test(t));
  // إنشاء
  await he(() => { window.__writes.length = 0; });
  await fe(() => document.querySelector('[data-ach-new]').click()); await sleep(400);
  await fe(() => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }; set('ae-id', 'Bad Id'); set('ae-name', 'إنجاز تجريبي'); set('ae-desc', 'لعبت 7 راوندات'); document.getElementById('ae-type').value = 'rounds'; set('ae-n', '7'); set('ae-title', 'مجرّب'); });
  await sleep(200);
  check('معرّف غير صالح يظهر خطأ ويمنع الحفظ', /المعرّف/.test(await fe(() => document.getElementById('ae-err').textContent)));
  await fe(() => { const e = document.getElementById('ae-id'); e.value = 'my_test'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(150);
  check('المعاينة تعرض الاسم والشرط واللقب', /إنجاز تجريبي/.test(await fe(() => document.getElementById('ae-prev').textContent)) && /مجرّب/.test(await fe(() => document.getElementById('ae-prev').textContent)));
  await fe(() => document.querySelector('[data-save]').click()); await sleep(1500);
  const w1 = (await he(() => window.__writes)).find((w) => w.path === 'achievementDefs/my_test');
  check('حُفظ الإنجاز الجديد بشرط rounds=7 ولقب', w1 && w1.data.cond.type === 'rounds' && w1.data.cond.n === 7 && w1.data.reward.text === 'مجرّب' && w1.data.ver === 1, w1);
  // تعديل الشرط → ver+1
  await he(() => { window.__writes.length = 0; });
  await fe(() => document.querySelector('[data-ach-edit="my_test"]').click()); await sleep(400);
  await fe(() => { const e = document.getElementById('ae-n'); e.value = '9'; e.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-save]').click(); }); await sleep(1500);
  const w2 = (await he(() => window.__writes)).find((w) => w.path === 'achievementDefs/my_test');
  check('تغيير الشرط يرفع الإصدار إلى 2 (المكتسب القديم لا يُمسّ)', w2 && w2.data.cond.n === 9 && w2.data.ver === 2, w2);
  // تعطيل
  await he(() => { window.__writes.length = 0; });
  await fe(() => document.querySelector('[data-ach-toggle="my_test"]').click()); await sleep(400);
  check('نافذة التعطيل توضّح أن المكتسب لا يُسحب', /لا يُسحب ممن اكتسبه/.test(await fe(() => document.querySelector('.dialog').innerText)));
  await fe(() => document.querySelector('[data-ok]').click()); await sleep(1500);
  const w3 = (await he(() => window.__writes)).find((w) => w.path === 'achievementDefs/my_test');
  check('التعطيل يكتب active=false فقط (بلا لمس earned)', w3 && w3.data.active === false && !(await he(() => window.__writes)).some((w) => /earned/.test(w.path)));
  check('الحالة تعرض «معطّل (المكتسب محفوظ)»', /معطّل \(المكتسب محفوظ\)/.test(await txt()));
  // منح إداري
  await he(() => { window.__writes.length = 0; });
  check('زر المنح يظهر للإنجازات الإدارية فقط', await fe(() => !!document.querySelector('[data-ach-grant="creator"]') && !document.querySelector('[data-ach-grant="lvl5"]')));
  await fe(() => document.querySelector('[data-ach-grant="creator"]').click()); await sleep(400);
  await fe(() => { document.getElementById('ag-q').value = 'target'; document.getElementById('ag-find').click(); }); await sleep(800);
  await fe(() => document.getElementById('ag-do').click()); await sleep(1200);
  const g = (await he(() => window.__writes)).find((w) => /userAchievements\/uTarget0000000001\/earned\/creator/.test(w.path));
  check('المنح كتب earned/creator بـsrc=admin وby=المالك وv', g && g.data.src === 'admin' && g.data.by === 'owneruid0000000001' && g.data.v === 1 && g.data.id === 'creator', g);
  check('سجل التدقيق: achievement.grant بهدف اللاعب', (await fe(() => window.__logs)).some((l) => l[0] === 'achievement.grant' && l[1].targetUid === 'uTarget0000000001' && l[1].resourceId === 'creator'));
  // منح مكرر
  await fe(() => document.querySelector('[data-ach-grant="creator"]').click()); await sleep(400);
  await fe(() => { document.getElementById('ag-q').value = 'target'; document.getElementById('ag-find').click(); }); await sleep(800);
  check('منح نفس اللاعب مرة ثانية: رسالة «حاصل عليه» وبلا زر', /حاصل عليه بالفعل/.test(await fe(() => document.getElementById('ag-res').innerText)) && !(await fe(() => !!document.getElementById('ag-do'))));
  const KNOWN = /webgl|reading 'forEach'|getIdToken is not a function/i;   // أخطاء بيئة الاختبار المعروفة (Firebase وهمي) وتظهر بكل اختبارات اللوحة قبل هذا العمل
  check('بلا أخطاء JS جديدة', !T.ferr.filter((e) => !KNOWN.test(e)).length && !T.perr.filter((e) => !KNOWN.test(e)).length, [T.ferr, T.perr]);
  await T.browser.close(); process.exit(done() ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
