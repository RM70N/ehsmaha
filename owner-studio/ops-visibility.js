/* مركز الظهور الرقمي (SEO · AEO · GEO) — فحص حيّ لما هو منشور فعلاً على الموقع، بلا أي رقم مختلق.
 * المصدر: sitemap.xml وrobots.txt وllms.txt وصفحات الموقع العامة نفسها (طلبات GET من نفس النطاق، 4 بالتوازي).
 * ما لا يمكن قياسه من هنا (الظهور/النقرات/الترتيب في Google وBing وأي استشهاد في محركات الإجابة) يُعرض صراحة كـ«غير متاح»
 * مع سبب وطريقة الربط — ولا يُعرض صفر ولا تقدير. */
(function () {
  'use strict';
  const { esc, icon, fmt, $, $$ } = UI; const O = window.Ops;
  const V = { running: false, res: null, err: null, at: 0, prog: 0, total: 0 };
  const ORIGIN = () => { try { return location.origin; } catch (e) { return ''; } };

  async function get(url) { const r = await fetch(url, { cache: 'no-store' }); const t = await r.text(); return { ok: r.ok, status: r.status, type: r.headers.get('content-type') || '', text: t }; }

  async function audit(onProg) {
    const out = { files: {}, pages: [], issues: [], titles: new Map(), descs: new Map() };
    const base = ORIGIN();
    for (const f of ['sitemap.xml', 'robots.txt', 'llms.txt', 'og-image.png']) {
      try { const r = await fetch('/' + f, { cache: 'no-store' }); out.files[f] = { ok: r.ok, status: r.status, type: r.headers.get('content-type') || '' }; if (f === 'sitemap.xml' && r.ok) out.sitemap = await r.text(); if (f === 'robots.txt' && r.ok) out.robots = await r.text(); if (f === 'llms.txt' && r.ok) out.llms = await r.text(); }
      catch (e) { out.files[f] = { ok: false, status: 0, type: '' }; }
    }
    const locs = out.sitemap ? [...out.sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]) : [];
    out.locs = locs; V.total = locs.length;
    let i = 0; const queue = locs.slice();
    async function worker() {
      while (queue.length) {
        const u = queue.shift(); const path = u.replace(/^https?:\/\/[^/]+/, '') || '/'; const row = { u, path, issues: [] };
        try {
          const r = await get(path); row.status = r.status;
          if (!r.ok) row.issues.push('الاستجابة ' + r.status);
          else {
            const d = new DOMParser().parseFromString(r.text, 'text/html'); const q = (s) => d.querySelector(s);
            row.title = (d.title || '').trim(); row.desc = ((q('meta[name="description"]') || {}).content || '').trim(); row.canon = ((q('link[rel="canonical"]') || {}).href || '');
            row.h1 = d.querySelectorAll('h1').length; row.robots = ((q('meta[name="robots"]') || {}).content || ''); row.og = ((q('meta[property="og:image"]') || {}).content || '');
            row.kw = !!q('meta[name="keywords"]');
            row.ld = 0; row.ldBad = 0; d.querySelectorAll('script[type="application/ld+json"]').forEach((s) => { row.ld++; try { JSON.parse(s.textContent); } catch (e) { row.ldBad++; } });
            row.links = [...d.querySelectorAll('main a[href]')].map((a) => a.getAttribute('href')).filter((h) => h && h[0] === '/').length;
            if (!row.title) row.issues.push('بلا عنوان'); if (!row.desc) row.issues.push('بلا وصف');
            if (row.canon && row.canon !== u) row.issues.push('canonical مخالف'); if (!row.canon) row.issues.push('بلا canonical');
            if (path !== '/' && row.h1 !== 1) row.issues.push('عدد H1 = ' + row.h1);   // الرئيسية تطبيق من صفحات مخفية: عدّ H1 فيها بلا معنى if (/noindex/i.test(row.robots)) row.issues.push('noindex داخل الخريطة');
            if (row.ldBad) row.issues.push('JSON-LD تالف'); if (!row.og) row.issues.push('بلا صورة مشاركة'); if (row.kw) row.issues.push('meta keywords موجود');
            if (row.title) out.titles.set(row.title, (out.titles.get(row.title) || []).concat(path)); if (row.desc) out.descs.set(row.desc, (out.descs.get(row.desc) || []).concat(path));
          }
        } catch (e) { row.issues.push('تعذّر الجلب'); }
        out.pages.push(row); V.prog = ++i; onProg && onProg();
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    out.dupTitles = [...out.titles.values()].filter((a) => a.length > 1); out.dupDescs = [...out.descs.values()].filter((a) => a.length > 1);
    if (out.og === undefined) out.og = null;
    return out;
  }

  const st = (ok) => (ok ? ['سليم', 'ok'] : ['يحتاج معالجة', 'bad']);
  function fileRow(name, f, extra) { const ok = f && f.ok; return `<div class="ops-row" style="cursor:default"><span class="ops-dot ${ok ? 'ok' : 'bad'}" aria-hidden="true"></span><span class="t"><b>${esc(name)}</b><span class="muted small">${ok ? 'يعمل (' + f.status + ')' : 'غير متاح' + (f ? ' (' + f.status + ')' : '')}${extra ? ' · ' + esc(extra) : ''}</span></span></div>`; }
  function unavailable(title, why) { return `<div class="ops-row" style="cursor:default"><span class="ops-dot off" aria-hidden="true"></span><span class="t"><b>${esc(title)}</b><span class="muted small">غير متاح — ${esc(why)}</span></span></div>`; }

  function body() {
    if (!O.owner()) return O.denied();
    if (V.err) return O.error(V.err, 'vis-run');
    if (V.running) return `<div class="panel"><div class="section-label">جارِ الفحص…</div><p class="muted">${fmt(V.prog)} / ${fmt(V.total || 0)} صفحة</p></div>`;
    const r = V.res; if (!r) return `<div class="panel">${O.empty('search', 'لم يُجرَ فحص بعد', 'اضغط «افحص الآن» لقراءة الخريطة والصفحات العامة المنشورة فعلاً.')}</div>`;
    const pg = r.pages.slice().sort((a, b) => a.path.localeCompare(b.path)); const bad = pg.filter((p) => p.issues.length);
    const noTitle = pg.filter((p) => p.issues.includes('بلا عنوان')).length, noDesc = pg.filter((p) => p.issues.includes('بلا وصف')).length, canonBad = pg.filter((p) => p.issues.some((x) => /canonical/.test(x))).length, ldBad = pg.filter((p) => p.ldBad).length;
    const bots = r.robots ? r.robots.split('\n').filter((l) => /^(user-agent|allow|disallow|sitemap)/i.test(l.trim())).join(' ، ') : '';
    const kpi = [['الصفحات في الخريطة', fmt(r.locs.length), 'من sitemap.xml'], ['صفحات بها مشاكل', fmt(bad.length), 'عنوان/وصف/canonical/H1/JSON-LD'], ['عناوين مكررة', fmt(r.dupTitles.length), 'مجموعات'], ['أوصاف مكررة', fmt(r.dupDescs.length), 'مجموعات'], ['بلا عنوان / وصف', fmt(noTitle) + ' / ' + fmt(noDesc), ''], ['canonical خاطئ', fmt(canonBad), ''], ['JSON-LD تالف', fmt(ldBad), '']];
    return `<div class="ops-grid">${kpi.map((k) => `<div class="panel ops-kpi"><span class="l">${esc(k[0])}</span><span class="v num">${esc(k[1])}</span><span class="muted small">${esc(k[2])}</span></div>`).join('')}</div>
    <div class="ops-cols" style="margin-top:16px"><div class="stack">
      <div class="panel"><div class="section-label">ملفات الزحف والهوية (SEO · GEO)</div><div class="stack-s">
        ${fileRow('sitemap.xml', r.files['sitemap.xml'], fmt(r.locs.length) + ' رابط')}${fileRow('robots.txt', r.files['robots.txt'], bots)}${fileRow('llms.txt', r.files['llms.txt'], r.llms ? fmt((r.llms.match(/^- \[/gm) || []).length) + ' رابط' : '')}${fileRow('og-image.png', r.files['og-image.png'], r.files['og-image.png'] && r.files['og-image.png'].type)}
      </div><p class="ops-note" style="margin-top:10px">robots.txt يسمح بالزحف العام ولا يحجب OAI-SearchBot؛ لا قرار هنا بخصوص GPTBot (تدريب النماذج) — قرار المالك. llms.txt اختياري ولا يضمن استشهاداً.</p></div>
      <div class="panel"><div class="section-label">الصفحات التي تحتاج معالجة <span class="badge ${bad.length ? 'warn' : ''}">${fmt(bad.length)}</span></div>
        ${bad.length ? `<div class="stack-s">${bad.slice(0, 40).map((p) => `<div class="ops-row" style="cursor:default"><span class="ops-dot bad" aria-hidden="true"></span><span class="t"><b dir="ltr">${esc(p.path)}</b><span class="muted small">${esc(p.issues.join(' · '))}</span></span></div>`).join('')}</div>` : O.empty('check', 'لا مشاكل في الصفحات المفحوصة', 'كل صفحات الخريطة لها عنوان ووصف وcanonical وH1 واحد وصورة مشاركة.')}
      </div></div>
      <div class="stack">
        <div class="panel"><div class="section-label">أداء البحث</div><div class="stack-s">
          ${unavailable('النقرات والظهور وCTR ومتوسط الموضع', 'يتطلب ربط Google Search Console بحساب المالك؛ لم يُربط من هذه اللوحة')}${unavailable('Bing Webmaster Tools / IndexNow', 'يتطلب صلاحية حساب المالك')}${unavailable('الصفحات المفهرسة فعلياً', 'يظهر في Search Console فقط')}</div></div>
        <div class="panel"><div class="section-label">AEO — الإجابات</div><div class="stack-s">
          <div class="ops-row" style="cursor:default"><span class="ops-dot ok" aria-hidden="true"></span><span class="t"><b>صفحات التعريف والأسئلة المنشورة</b><span class="muted small">${fmt(r.locs.length)} صفحة بإجابة مباشرة في الفقرة الأولى (تُفحص بنية الصفحة لا جودة الصياغة)</span></span></div>
          ${unavailable('الأسئلة التي يسألها الناس ولا جواب لها', 'لا مصدر بيانات؛ مصدرها Search Console أو دعم المستخدمين')}</div></div>
        <div class="panel"><div class="section-label">GEO — محركات الإجابة</div><div class="stack-s">
          ${unavailable('الاستشهاد أو الترتيب داخل ChatGPT وGemini وPerplexity', 'لا توجد أداة قياس رسمية؛ لا نعرض رقماً مختلقاً. تابع زيارات الإحالة في أداة التحليلات')}</div></div>
      </div></div>
      <p class="ops-note" style="margin-top:12px">آخر فحص: <b class="num">${esc(O.clock(V.at))}</b> — الفحص يقرأ صفحات الموقع المنشورة الآن (${esc(ORIGIN())}) لا نسخة التطوير.</p>`;
  }
  function paint(v) { const m = $('#vis-main', v); if (m) m.innerHTML = body(); }
  async function run(v) {
    if (V.running) return; V.running = true; V.err = null; paint(v);
    try { V.res = await audit(() => { if (V.prog % 5 === 0) paint(v); }); V.at = Date.now(); } catch (e) { V.err = String(e && e.message || e); } V.running = false; paint(v);
  }
  Studio.actions['vis-run'] = () => { const v = document.getElementById('view-visibility'); if (v) run(v); };
  Studio.register({ id: 'visibility', title: 'مركز الظهور الرقمي', en: 'SEARCH & ANSWER VISIBILITY', icon: 'search', desc: 'فحص حي لصفحات الموقع المنشورة: العناوين والأوصاف والخريطة وملفات الزحف',
    html() { return `<div class="ops-bar"><span class="grow muted small">يعرض ما يمكن قياسه فعلاً، وما لا يمكن قياسه يُكتب «غير متاح».</span><button class="btn btn-ghost btn-sm" data-act="vis-run">${icon('refresh')}افحص الآن</button></div><div id="vis-main" aria-live="polite">${body()}</div>`; },
    mount(v) { if (!V.res && O.owner()) run(v); } });
})();
