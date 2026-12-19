'use strict';
// مركز الظهور الرقمي بلوحة المالك: فحص حيّ للموقع المنشور، و«غير متاح» لما لا يُقاس.
const { boot, mkCheck, sleep } = require('./ops-studio-harness');
const { check, done } = mkCheck();
(async () => {
  const T = await boot(); const { f, go, fe, he } = T;
  // خادم الاختبار المشترك يردّ بـindex.html الجذر لأي مجلد؛ النشر الحقيقي (GitHub Pages) يردّ بـindex.html المجلد: نحاكيه هنا
  const fs = require('fs'), path = require('path'), ROOT = require('./harness').ROOT;
  await T.page.context().route(/^http:\/\/localhost:\d+\/[^?#]*\/$/, (route) => { const u = new URL(route.request().url()); const fp = path.join(ROOT, decodeURIComponent(u.pathname), 'index.html'); if (u.pathname !== '/' && fp.startsWith(ROOT) && fs.existsSync(fp)) return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(fp) }); return route.continue(); });
  await go('visibility', 400);
  await fe(() => document.querySelector('[data-act="vis-run"]') && document.querySelector('[data-act="vis-run"]').click());
  await f.waitForFunction(() => /آخر فحص/.test(document.querySelector('#vis-main').innerText), null, { timeout: 90000 });
  const txt = await fe(() => document.querySelector('#vis-main').innerText);
  const num = async (label) => fe((l) => { const k = [...document.querySelectorAll('#vis-main .ops-kpi')].find((x) => x.innerText.includes(l)); return k ? k.querySelector('.v').innerText.trim() : null; }, label);
  check('القسم مسجّل في مجموعة الأنظمة والمراقبة', await fe(() => !!Studio.sections.visibility));
  const n = await num('الصفحات في الخريطة'); check('عدد صفحات الخريطة من sitemap.xml الفعلي (≥ 60)', +n >= 60, n);
  check('ملفات sitemap.xml وrobots.txt وllms.txt وog-image.png تظهر سليمة', /sitemap\.xml[\s\S]*يعمل/.test(txt) && /robots\.txt[\s\S]*يعمل/.test(txt) && /llms\.txt[\s\S]*يعمل/.test(txt) && /og-image\.png[\s\S]*يعمل/.test(txt), txt.slice(0, 300));
  check('الصفحات التي بها مشاكل = /jam3atna/ فقط (تطبيق مستقل بلا H1 ثابت: بند معلّق موثّق)', await fe(() => { const b = [...document.querySelectorAll('#vis-main .ops-row b[dir=ltr]')].map((x) => x.innerText); return b.length === 1 && b[0] === '/jam3atna/'; }), await fe(() => [...document.querySelectorAll('#vis-main .ops-row b[dir=ltr]')].map((x) => x.innerText + ':' + x.nextSibling.innerText).slice(0, 5)));
  check('عناوين وأوصاف مكررة = 0', (await num('عناوين مكررة')) === '0' && (await num('أوصاف مكررة')) === '0');
  check('أداء البحث والاستشهاد في محركات الإجابة يظهران «غير متاح» لا أرقاماً', /Search Console[\s\S]*غير متاح/.test(txt) && /ChatGPT[\s\S]*غير متاح/.test(txt) && !/النقرات[^\n]*\d{2,}/.test(txt));
  // يكتشف الخلل فعلاً: نفسد صفحة ثم نفحص
  await he(() => { window.__realFetch = window.fetch; });
  await fe(() => { const rf = window.fetch.bind(window); window.fetch = (u, o) => /\/chat-race\/?$/.test(String(u)) ? Promise.resolve(new Response('<html><head><title></title></head><body></body></html>', { status: 200, headers: { 'content-type': 'text/html' } })) : rf(u, o); });
  await fe(() => document.querySelector('[data-act="vis-run"]').click());
  await f.waitForFunction(() => /آخر فحص/.test(document.querySelector('#vis-main').innerText), null, { timeout: 90000 }); await sleep(300);
  const t2 = await fe(() => document.querySelector('#vis-main').innerText);
  check('الفحص يلتقط صفحة بلا عنوان ووصف وcanonical', /chat-race/.test(t2) && /بلا عنوان/.test(t2) && /بلا وصف/.test(t2) && /بلا canonical/.test(t2), t2.slice(300, 700));
  check('بدون أخطاء JS من القسم الجديد', !T.ferr.some((e) => /visib|vis-/i.test(e)), T.ferr);
  await T.browser.close(); process.exit(done() ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
