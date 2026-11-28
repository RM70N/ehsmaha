import { chromium, serve, ARGS, ctx } from './lib.mjs'; import fs from 'node:fs';
const OUT = '../gameplay-captures/harf'; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const { port } = await serve(); const b = await chromium.launch({ args: ARGS });
const c = await ctx(b, 1024, 576); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${port}/harf-alnajat3d.html?manual&q=low`, { waitUntil: 'domcontentloaded' });
const A = { 'حيوان': { 'س': 'سمكة', 'ج': 'جمل', 'ح': 'حصان', 'ف': 'فيل', 'ق': 'قرد', 'ن': 'نمر', 'ك': 'كلب', 'ذ': 'ذئب', 'ب': 'بقرة', 'ت': 'تمساح', 'ز': 'زرافة', 'ص': 'صقر', 'غ': 'غزال', 'ع': 'عصفور', 'د': 'دب', 'ر': 'ريم', 'ث': 'ثعلب', 'خ': 'خروف', 'ا': 'اسد', 'ل': 'ليث', 'م': 'ماعز', 'ه': 'هدهد', 'و': 'وعل', 'ي': 'يمامة', 'ط': 'طاووس', 'ش': 'شاهين', 'ض': 'ضبع', 'ظ': 'ظبي' },
 'جماد': { 'ل': 'لمبة', 'ب': 'باب', 'ك': 'كرسي', 'ط': 'طاولة', 'م': 'مفتاح', 'س': 'سيارة', 'ق': 'قلم', 'ش': 'شباك', 'ح': 'حجر', 'ج': 'جدار', 'ف': 'فنجان', 'د': 'دفتر', 'ص': 'صحن', 'ر': 'رف', 'ن': 'نظارة', 'ت': 'تلفاز', 'ه': 'هاتف', 'ع': 'علبة', 'غ': 'غطاء', 'خ': 'خزانة', 'ز': 'زجاجة', 'ذ': 'ذهب', 'ض': 'ضوء', 'ظ': 'ظرف', 'ث': 'ثلاجة', 'و': 'وسادة', 'ي': 'يد', 'ا': 'ابريق' },
 'بلاد': { 'ب': 'بلجيكا', 'ت': 'تركيا', 'ج': 'جيبوتي', 'س': 'سوريا', 'ع': 'عمان', 'ف': 'فرنسا', 'ق': 'قطر', 'ك': 'كندا', 'ل': 'لبنان', 'م': 'مصر', 'ن': 'النرويج', 'ه': 'هولندا', 'ي': 'اليمن', 'ر': 'روسيا', 'ز': 'زامبيا', 'ش': 'شيلي', 'غ': 'غانا', 'ا': 'اليابان', 'د': 'دنمارك', 'ط': 'طاجيكستان', 'ص': 'الصين', 'ح': 'الحبشة', 'خ': 'خليج', 'و': 'وادي', 'ث': 'ثمانية', 'ض': 'ضفة', 'ظ': 'ظفار', 'ذ': 'ذهب' },
 'إنسان': { 'ك': 'كريم', 'س': 'سعد', 'م': 'محمد', 'ع': 'عبدالله', 'ف': 'فهد', 'ن': 'نواف', 'ر': 'ريم', 'ل': 'لجين', 'د': 'دانة', 'ب': 'بندر', 'ص': 'صالح', 'ح': 'حمد', 'ج': 'جود', 'ت': 'تركي', 'ه': 'هيفاء', 'ي': 'يوسف', 'ش': 'شهد', 'ق': 'قيس', 'ز': 'زياد', 'ط': 'طلال', 'غ': 'غلا', 'خ': 'خالد', 'و': 'وليد', 'ا': 'احمد', 'ذ': 'ذياب', 'ث': 'ثامر', 'ض': 'ضحى', 'ظ': 'ظافر' },
 'نبات': { 'ت': 'تمر', 'ن': 'نخلة', 'ر': 'رمان', 'ز': 'زيتون', 'ب': 'بصل', 'ع': 'عنب', 'ف': 'فراولة', 'ل': 'ليمون', 'م': 'موز', 'ط': 'طماطم', 'ج': 'جزر', 'خ': 'خيار', 'س': 'سدر', 'ق': 'قمح', 'ك': 'كمثرى', 'ح': 'حبحب', 'ش': 'شمام', 'ا': 'اناناس', 'د': 'دراق', 'ث': 'ثوم', 'ص': 'صنوبر', 'ي': 'ياسمين', 'ه': 'هيل' } };
const advance = (p, ms) => p.evaluate((ms) => window.HarfAlNajat._t.advance(ms / 1000, 1 / 60), ms);
await p.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
const click = (id) => p.evaluate((i) => document.getElementById(i)?.click(), id);
for (let i = 0; i < 4; i++) await advance(p, 200);
await click('b-start'); for (let i = 0; i < 4; i++) await advance(p, 200);
await click('b-open'); for (let i = 0; i < 4; i++) await advance(p, 200);
const names = ['سلطان', 'نورة', 'Shadow_7', 'دانة', 'ريم', 'بندر'];
await p.evaluate(([port, names]) => names.forEach((n, i) => HarfAlNajat.addParticipant({ userId: 't' + i, nickname: n, avatarUrl: `http://127.0.0.1:${port}/__av/a${i}.png` })), [port, names]);
for (let i = 0; i < 6; i++) await advance(p, 200);
await p.screenshot({ path: OUT + '/lobby.jpg', type: 'jpeg', quality: 93 });
await click('b-go');
const adv = (ms, noRender) => p.evaluate(([ms, nr]) => HarfAlNajat._t.advance(ms / 1000, 1 / 60, nr), [ms, noRender]);
for (let k = 0; k < 400; k++) { const ph = await p.evaluate(() => HarfAlNajat.getState().phase); if (ph === 'letter') break; await adv(250, true); }
const FPS = 8, N = FPS * 20; const log = []; let last = '', answeredFor = null, judgeSince = null;
for (let i = 0; i < N; i++) { await advance(p, 1000 / FPS); await p.screenshot({ path: `${OUT}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 });
  const s = await p.evaluate(() => { const st = HarfAlNajat.getState(); return { phase: st.phase, turn: st.turn, judge: document.getElementById('ov-judge')?.classList.contains('on') }; });
  const key = s.phase + (s.turn ? ':' + s.turn.letter + ':' + s.turn.category : ''); if (key !== last) { log.push({ frame: i, t: +(i / FPS).toFixed(2), key }); last = key; fs.writeFileSync(OUT + '/states.json', JSON.stringify(log, null, 1)); }
  if (s.phase === 'answer' && s.turn && !s.turn.answer && s.turn.timeLeft != null && answeredFor !== s.turn.id) { const ans = (A[s.turn.category] || {})[s.turn.letter]; const t0 = log.find((l) => l.key.startsWith(s.phase + ':' + s.turn.letter)); if (ans && i - (t0 ? t0.frame : i) >= FPS * 1.0) { answeredFor = s.turn.id; await p.evaluate(([u, n, a]) => HarfAlNajat.receiveEvent({ type: 'chat', comment: a, user: { uniqueId: u, nickname: n } }), [s.turn.userId, names[+s.turn.userId.slice(1)], ans]); log.push({ frame: i, answered: ans }); } }
  if (s.judge) { judgeSince ??= i; if (i - judgeSince >= FPS * 1.2) { await click('j-ok'); judgeSince = null; log.push({ frame: i, judged: 'ok' }); } } else judgeSince = null;
}
fs.writeFileSync(OUT + '/states.json', JSON.stringify(log, null, 1)); console.log('done', errs.slice(0, 3)); await b.close(); process.exit(0);
