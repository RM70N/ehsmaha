/* EHSMAHA FUSION ENGINE (gamefusion) — منطق صافٍ بلا DOM، يعمل في المتصفح وNode. */
(function (root) {
'use strict';
var VERSION = 1;
var norm = function (s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase(); };
var num = function (s) { var m = norm(s); return /^\d+(\.\d+)?$/.test(m) ? +m : NaN; };
function Rng(seed) { var a = seed >>> 0 || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
var pickOne = function (r, a) { return a[Math.floor(r() * a.length)]; };
var shuffle = function (r, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

var COUNTRIES = 'السعودية,مصر,الكويت,قطر,الإمارات,عمان,البحرين,الأردن,العراق,المغرب,تونس,الجزائر,اليمن,لبنان,سوريا,السودان,ليبيا,فلسطين,اليابان,الصين,الهند,تركيا,فرنسا,إيطاليا,إسبانيا,ألمانيا,البرازيل,الأرجنتين,كندا,المكسيك,روسيا,السويد,النرويج,اليونان,البرتغال,هولندا,كينيا,نيجيريا,بيرو,تشيلي,إندونيسيا,ماليزيا,كوريا,تايلند,سويسرا,النمسا,بولندا,إيرلندا,أيسلندا,كوبا'.split(',');

/* ───────── محتوى التحديات ───────── */
var Q = {
  word: [['مدرسة','مكان للتعلم'],['طائرة','تطير بالركاب'],['قهوة','تُشرب صباحاً'],['نخلة','تثمر تمراً'],['مفتاح','يفتح الأبواب'],['صحراء','رمال واسعة'],['ساعة','تعرف بها الوقت'],['جبل','أعلى من التل'],['مكتبة','فيها كتب'],['سفينة','تمشي في البحر']],
  who: [['ابن بطوطة','رحالة مغربي طاف العالم'],['عنترة','شاعر وفارس من الجاهلية'],['جحا','شخصية تراثية مشهورة بالطرائف'],['سندباد','بحّار خيالي من ألف ليلة'],['ابن سينا','طبيب ألّف «القانون»'],['الخوارزمي','أبو علم الجبر']],
  sent: ['النخلة العالية','صباح الخير يا رياض','من جد وجد','القهوة على النار','البحر هادئ الليلة','الصقر لا يصيد الذباب'],
  price: [['خبز صامولي كيس',2],['قهوة مختصة كوب',18],['شاحن جوال',75],['سماعة لاسلكية',249],['كيس رز ١٠ كيلو',85],['تذكرة سينما',65]],
  flags: [['اليابان','#fff','c','#bc002d'],['بنغلاديش','#006a4e','c','#f42a41'],['فرنسا','v','#0055a4,#fff,#ef4135'],['إيطاليا','v','#009246,#fff,#ce2b37'],['إيرلندا','v','#169b62,#fff,#ff883e'],['بلجيكا','v','#111,#fae042,#ed2939'],['ألمانيا','h','#111,#dd0000,#ffce00'],['روسيا','h','#fff,#0039a6,#d52b1e'],['بولندا','h','#fff,#dc143c'],['إندونيسيا','h','#e70011,#fff'],['أوكرانيا','h','#0057b7,#ffd700'],['نيجيريا','v','#008751,#fff,#008751']],
  emoji: [['برج إيفل','🗼 🇫🇷'],['كبسة','🍚 🍗'],['طيار','👨 ✈️'],['جمل','🐪'],['كرة السلة','🏀 🗑️'],['بطيخ','🍉'],['مطر','☁️ 💧']],
  top: [['أشياء تأخذها للبر',['خيمة','حطب','قهوة','ماء','سجادة','فحم','كشاف','تمر']],['فواكه مشهورة',['تفاح','موز','برتقال','عنب','مانجو','فراولة','بطيخ','رمان']],['أشياء في المطبخ',['قدر','ملعقة','ثلاجة','فرن','صحن','سكين','كوب','خلاط']],['حيوانات المزرعة',['غنم','بقر','دجاج','ماعز','حصان','حمار','بط','ارنب']]],
  mcq4: [['عاصمة السعودية؟',['الرياض','جدة','الدمام','أبها'],1],['كم ركعة في صلاة المغرب؟',['٢','٣','٤','٥'],2],['أكبر كوكب؟',['الأرض','زحل','المشتري','المريخ'],3],['٧ × ٨ = ؟',['54','56','64','48'],2],['أطول نهر؟',['الأمازون','الفرات','دجلة','النيل'],4],['كم عدد سور القرآن؟',['١١٠','١١٤','١٢٠','١٠٠'],2],['لون الزمرد؟',['أحمر','أزرق','أخضر','أصفر'],3]],
  mcq2: [['اليوم الوطني السعودي ٢٣ سبتمبر',['صح','خطأ'],1],['أول الخلفاء الراشدين',['عمر بن الخطاب','أبو بكر الصديق'],2],['جبل طويق يقع في',['نجد','عسير'],1],['قبلة المسلمين',['المسجد الأقصى','الكعبة'],2],['العلا تتبع منطقة',['المدينة المنورة','تبوك'],1]],
  cats: ['حيوان','جماد','نبات','إنسان','بلاد'], letters: 'ابتجحدرسشصطعفقكلمنهوي'.split(''),
  uniq: ['شي تلقاه في السيارة','أكلة شعبية','مدينة سعودية','شي لونه أبيض','رياضة تحبها'],
  lies: [['زرت ثلاث دول','أعرف أطبخ الكبسة','عمري ما ركبت طيارة'],['عندي قطوة','أصحى الفجر كل يوم','ما أشرب قهوة']],
  spot: ['انقطع النت وأنت تقول «اسمعوني زين»','أمك دخلت عليك وأنت تقلد مذيع','ضغطت «بث» وأنت نايم','ناديت الداعم باسم غلط']
};
var SAMPLE = 'بيت,قمر,ولد,نمر,رمل,ليل,لوز,زيت,تمر,راس,سمك,كتاب,باب,برج,جمل,لبن,نور,ريم,ماء,انف,فيل,لحم,مطر,رز,زهر,رمان,نخل,لوح,حبل'.split(',');

/* ───────── التحديات: كل لعبة تقدّم ميكانيكيتها المميزة كـ«تحدٍّ» ─────────
   start(x) يرجع حالة التحدي، on(x,t,p,msg) يقبل رسالة (true = انتهى)، end(x,t) يرجع {win,lose,note}، bot(x,t,p) رسالة تجريبية. */
var T = {};
function def(id, o) { T[id] = o; o.id = id; o.secs = o.secs || 20; }
function firstRight(id, title, gives, cmd, make, ok, secs) {
  def(id, { title: title, gives: gives, cmd: cmd, secs: secs, start: function (x) { var t = make(x); t.win = []; return t; },
    on: function (x, t, p, m) { if (!ok(t, m, x)) return false; t.win.push(p); return true; },
    end: function (x, t) { return { win: t.win, lose: [], note: 'الإجابة: ' + t.answer }; },
    bot: function (x, t) { return x.rnd() < .45 ? String(t.answer) : pickOne(x.rnd, SAMPLE); } });
}
var exact = function (t, m) { return norm(m) === norm(t.answer); };
firstRight('main', 'اوجد الكلمة', 'تخمين كلمة بحروف ملوّنة', 'اكتب تخمينك', function (x) { var w = pickOne(x.rnd, Q.word); return { answer: w[0], q: 'كلمة من ' + w[0].length + ' حروف — ' + w[1], tiles: true, marks: [] }; },
  function (t, m) { var a = norm(t.answer), g = norm(m); if (g.length === a.length) t.marks.push(g.split('').map(function (c, i) { return [c, a[i] === c ? 2 : a.indexOf(c) >= 0 ? 1 : 0]; })); return g === a; }, 30);
firstRight('guessword', 'خمّن الموضوع', 'خمّن الكلمة السرية', 'اكتب الكلمة', function (x) { var w = pickOne(x.rnd, Q.word); return { answer: w[0], q: 'تلميح: ' + w[1] }; }, exact);
firstRight('wai', 'من أنا؟', 'كشف شخصية من وصفها', 'اكتب اسم الشخصية', function (x) { var w = pickOne(x.rnd, Q.who); return { answer: w[0], q: w[1] }; }, exact);
firstRight('rw', 'عكس الكلمة', 'أسرع من يعكس الكلمة', 'اكتب الكلمة معكوسة', function (x) { var w = pickOne(x.rnd, Q.word)[0]; return { answer: w.split('').reverse().join(''), q: 'اعكس: ' + w }; }, exact, 15);
firstRight('lsc', 'ترتيب الحروف', 'أسرع من يرتب الحروف', 'اكتب الكلمة مرتبة', function (x) { var w = pickOne(x.rnd, Q.word)[0]; return { answer: w, q: 'رتّب: ' + shuffle(x.rnd, w.split('')).join(' · ') }; }, exact);
firstRight('wr', 'سباق الكلمات', 'كتابة الجملة بلا خطأ', 'اكتب الجملة كما هي', function (x) { var s = pickOne(x.rnd, Q.sent); return { answer: s, q: s }; }, function (t, m) { return m.trim() === t.answer; }, 15);
firstRight('draw', 'خمن الرسمة', 'الستريمر يرسم والشات يخمّن', 'اكتب اسم الرسمة', function (x) { var w = pickOne(x.rnd, ['قمر','بيت','شجرة','سمكة','قطوة','كوب','شمس','سيارة']); return { answer: w, q: 'ارسم في اللوحة', draw: true, secret: w }; }, exact, 40);
firstRight('ig', 'خمن الصورة', 'فك رموز الصورة', 'اكتب اسم الشي', function (x) { var w = pickOne(x.rnd, Q.emoji); return { answer: w[0], q: w[1], big: true }; }, exact);
firstRight('fg', 'خمن الدولة', 'تعرّف على العلم', 'اكتب اسم الدولة', function (x) { var f = pickOne(x.rnd, Q.flags); return { answer: f[0], q: 'علم أي دولة؟', flag: f }; }, exact);
firstRight('hq', 'حلّها قبلي', 'فك رمز الخزنة', 'اكتب ٣ أرقام', function (x) { var c = shuffle(x.rnd, '0123456789'.split('')).slice(0, 3).join(''); return { answer: c, q: 'رمز من ٣ أرقام مختلفة', tries: [] }; },
  function (t, m) { var g = norm(m); if (!/^\d{3}$/.test(g)) return false; var e = 0, h = 0; for (var i = 0; i < 3; i++) if (g[i] === t.answer[i]) e++; else if (t.answer.indexOf(g[i]) >= 0) h++; t.tries.push([g, e, h]); return g === t.answer; }, 40);
/* فك الرمز للبوت: يصفّي المرشحين من تلميحات الجميع */
T.hq.bot = function (x, t) { var c = []; for (var n = 0; n < 1000; n++) { var s = ('00' + n).slice(-3); if (s[0] === s[1] || s[1] === s[2] || s[0] === s[2]) continue; if (t.tries.every(function (r) { var e = 0, h = 0; for (var i = 0; i < 3; i++) if (r[0][i] === s[i]) e++; else if (s.indexOf(r[0][i]) >= 0) h++; return e === r[1] && h === r[2]; })) c.push(s); } return pickOne(x.rnd, c.length ? c : ['012']); };
firstRight('wesh', 'وش تغيّر؟', 'ملاحظة التغيير في المشهد', 'رقم العنصر', function (x) { var i = Math.floor(x.rnd() * 6); return { answer: i + 1, q: 'أي عنصر تغيّر لونه؟', before: [0,1,2,3,0,1], change: i, peek: 4 }; }, function (t, m) { return num(m) === t.answer; });
T.wesh.bot = function (x) { return String(1 + Math.floor(x.rnd() * 6)); };

function closest(id, title, gives, cmd, make, value, tries) {
  def(id, { title: title, gives: gives, cmd: cmd, start: function (x) { var t = make(x); t.v = {}; t.n = {}; return t; },
    on: function (x, t, p, m) { var v = value(t, m, x); if (v == null || (t.n[p] || 0) >= tries) return false; t.n[p] = (t.n[p] || 0) + 1; if (!(p in t.v) || v < t.v[p]) t.v[p] = v; return false; },
    end: function (x, t) { var r = Object.keys(t.v).sort(function (a, b) { return t.v[a] - t.v[b]; }); return { win: r.slice(0, Math.max(1, Math.floor(r.length / 3))).slice(0, r.length), lose: [], note: t.note }; },
    bot: function (x, t) { return t.gen(x); } });
}
closest('pgs', 'تخمين السعر', 'أقرب تقدير للسعر', 'اكتب السعر (محاولتين)', function (x) { var w = pickOne(x.rnd, Q.price); return { q: 'كم سعر: ' + w[0] + '؟', note: 'السعر ' + w[1] + ' ريال', ans: w[1], gen: function (x) { return String(Math.max(1, Math.round(w[1] * (.5 + x.rnd())))); } }; }, function (t, m) { var n = num(m); return isNaN(n) ? null : Math.abs(n - t.ans); }, 2);
closest('tmr', 'لعبة التوقيت', 'أقرب توقيت للهدف', 'اكتب «وقف»', function (x) { var s = 4 + Math.floor(x.rnd() * 7); return { q: 'أوقف عند ' + s + ' ثوانٍ', note: 'الهدف ' + s + ' ثوانٍ', target: s, clock: true, gen: function () { return 'وقف'; } }; }, function (t, m, x) { return norm(m) === 'وقف' ? Math.abs(x.elapsed() - t.target) : null; }, 1);
T.tmr.secs = 12;
closest('cannon', 'المدفع البشري', 'زاوية وقوة نحو هدف', 'اكتب: زاوية قوة', function (x) { var d = 40 + Math.floor(x.rnd() * 55); return { q: 'الهدف على بعد ' + d + ' متر', note: 'المسافة = القوة² × sin(٢×الزاوية) ÷ ١٠٠', d: d, gen: function (x) { return (20 + Math.floor(x.rnd() * 50)) + ' ' + (50 + Math.floor(x.rnd() * 50)); } }; },
  function (t, m) { var a = norm(m).split(' ').map(Number); if (a.length !== 2 || !(a[0] > 0 && a[0] < 90 && a[1] > 0 && a[1] <= 100)) return null; return Math.abs(a[1] * a[1] * Math.sin(2 * a[0] * Math.PI / 180) / 100 - t.d); }, 1);

def('cr', { title: 'سباق الشات', gives: 'كثرة التفاعل تصنع المتقدم', cmd: 'أي رسالة = خطوة', secs: 10, start: function () { return { q: 'اكتبوا! كل رسالة خطوة', c: {} }; }, on: function (x, t, p) { t.c[p] = (t.c[p] || 0) + 1; return t.c[p] >= 8; },
  end: function (x, t) { return { win: Object.keys(t.c).sort(function (a, b) { return t.c[b] - t.c[a]; }).slice(0, 3), lose: [] }; }, bot: function () { return 'يلا'; }, meter: function (t) { return t.c; }, max: 8 });
def('battery', { title: 'الزر المشحون', gives: 'سباق شحن البطارية', cmd: 'اكتب «اشحن»', secs: 20, start: function () { return { q: 'أول من يوصل ١٠٠٪', c: {} }; }, on: function (x, t, p, m) { if (norm(m) !== 'اشحن') return false; t.c[p] = Math.min(100, (t.c[p] || 0) + 5 + Math.floor(x.rnd() * 16)); return t.c[p] >= 100; },
  end: function (x, t) { return { win: Object.keys(t.c).sort(function (a, b) { return t.c[b] - t.c[a]; }).slice(0, 1), lose: [] }; }, bot: function () { return 'اشحن'; }, meter: function (t) { return t.c; }, max: 100 });
def('ev', { title: 'التصويت بالإقصاء', gives: 'الشات يصوّت ومن يقل تأييده يتضرر', cmd: 'اكتب رقم من تؤيده', start: function () { return { q: 'ادعم لاعباً برقمه — الأقل دعماً يتضرر', v: {}, voted: {} }; },
  on: function (x, t, p, m) { var id = x.byNum(num(m)); if (!id || id === p || t.voted[p]) return false; t.voted[p] = 1; t.v[id] = (t.v[id] || 0) + 1; return false; },
  end: function (x, t) { if (!Object.keys(t.voted).length) return { win: [], lose: [], note: 'ما صوّت أحد' }; var a = x.alive().slice().sort(function (p, q) { return (t.v[q] || 0) - (t.v[p] || 0); }); return { win: a.slice(0, 1), lose: a.slice(-1) }; },
  bot: function (x, t, p) { var o = x.alive().filter(function (i) { return i !== p; }); return String(x.num(pickOne(x.rnd, o))); } });
def('sniper', { title: 'القناص', gives: 'اختباء بأرقام ثم قنص الستريمر', cmd: 'اكتب رقم مربع ١–١٦', start: function () { return { q: 'اختبئوا! الستريمر يختار ٣ مربعات', hide: {}, shots: [], host: 'sniper' }; },
  on: function (x, t, p, m) { var n = num(m); if (!(n >= 1 && n <= 16) || t.hide[p]) return false; t.hide[p] = n; return false; },
  hostAct: function (x, t, n) { if (t.shots.indexOf(n) < 0) t.shots.push(n); return t.shots.length >= 3; },
  end: function (x, t) { var cells = t.shots.length ? t.shots : shuffle(x.rnd, [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]).slice(0, 3); var hid = Object.keys(t.hide); return { win: hid.filter(function (p) { return cells.indexOf(t.hide[p]) < 0; }), lose: hid.filter(function (p) { return cells.indexOf(t.hide[p]) >= 0; }), note: 'القنص على: ' + cells.join('، ') }; },
  bot: function (x) { return String(1 + Math.floor(x.rnd() * 16)); } });
def('hz', { title: 'مين بالصندوق؟', gives: 'كلٌّ مخبّأ ولا يعرف مكانه', cmd: 'اكتب «ادخل»', start: function (x) { return { q: 'اكتبوا «ادخل» ثم يفتح الستريمر صندوقاً', in: [], boxes: null, host: 'open' }; },
  on: function (x, t, p, m) { if (norm(m) !== 'ادخل' || t.in.indexOf(p) >= 0) return false; t.in.push(p); return false; }, hostAct: function (x, t, n) { t.open = n; return true; },
  end: function (x, t) { if (!t.in.length) return { win: [], lose: [] }; var order = shuffle(x.rnd, t.in), i = (t.open || 1) - 1; var out = order[i % order.length]; return { win: order.filter(function (p) { return p !== out; }), lose: [out], note: 'كان في الصندوق ' + x.name(out) }; },
  bot: function () { return 'ادخل'; } });
def('chairs', { title: 'الكرسي المتحرك', gives: 'كراسي أقل من اللاعبين', cmd: 'اكتب رقم الكرسي', secs: 12, start: function (x) { var n = x.alive().length - 1, nums = shuffle(x.rnd, Array.apply(null, Array(60)).map(function (_, i) { return i + 1; })).slice(0, n); return { q: 'احجز كرسيك', chairs: nums, sat: {} }; },
  on: function (x, t, p, m) { var n = num(m); if (t.chairs.indexOf(n) < 0 || t.sat[n] || Object.keys(t.sat).some(function (k) { return t.sat[k] === p; })) return false; t.sat[n] = p; return Object.keys(t.sat).length === t.chairs.length; },
  end: function (x, t) { var w = t.chairs.map(function (c) { return t.sat[c]; }).filter(Boolean); if (!w.length) return { win: [], lose: [] }; return { win: w, lose: x.alive().filter(function (p) { return w.indexOf(p) < 0; }) }; },
  bot: function (x, t) { var f = t.chairs.filter(function (c) { return !t.sat[c]; }); return String(pickOne(x.rnd, f.length ? f : t.chairs)); } });
def('findball', { title: 'اعثر على الكورة', gives: 'تتبّع الكوب', cmd: 'رقم الكوب ١–٣', secs: 12, start: function (x) { var s = 0, sw = []; var ball = s = Math.floor(x.rnd() * 3); var pos = s; for (var i = 0; i < 5; i++) { var a = Math.floor(x.rnd() * 3), b = (a + 1 + Math.floor(x.rnd() * 2)) % 3; sw.push([a, b]); if (pos === a) pos = b; else if (pos === b) pos = a; } return { q: 'وين الكورة؟', start: ball, swaps: sw, answer: pos + 1, v: {} }; },
  on: function (x, t, p, m) { var n = num(m); if (n >= 1 && n <= 3 && !t.v[p]) t.v[p] = n; return false; }, end: function (x, t) { var k = Object.keys(t.v); return { win: k.filter(function (p) { return t.v[p] === t.answer; }), lose: k.filter(function (p) { return t.v[p] !== t.answer; }), note: 'الكورة تحت ' + t.answer }; },
  bot: function (x, t) { return String(x.rnd() < .6 ? t.answer : 1 + Math.floor(x.rnd() * 3)); } });

function choiceQ(id, title, gives, cmd, make) {
  def(id, { title: title, gives: gives, cmd: cmd, start: function (x) { var t = make(x); t.v = {}; t.order = []; return t; },
    on: function (x, t, p, m) { var n = num(m); if (!(n >= 1 && n <= t.opts.length) || t.v[p]) return false; t.v[p] = n; t.order.push(p); return false; },
    end: function (x, t) { return { win: t.order.filter(function (p) { return t.v[p] === t.ans; }), lose: t.order.filter(function (p) { return t.v[p] !== t.ans; }), note: 'الصحيح: ' + t.opts[t.ans - 1] }; },
    bot: function (x, t) { return String(x.rnd() < .6 ? t.ans : 1 + Math.floor(x.rnd() * t.opts.length)); } });
}
choiceQ('glz', 'الطريق الزجاجي', 'خيارين: صح تعبر وخطأ ينكسر', 'اكتب ١ أو ٢', function (x) { var w = pickOne(x.rnd, Q.mcq2); return { q: w[0], opts: w[1], ans: w[2] }; });
choiceQ('volcanic-lands', 'الأراضي البركانية', 'سؤال بأربع خيارات وترتيب السرعة', 'رقم الإجابة', function (x) { var w = pickOne(x.rnd, Q.mcq4); return { q: w[0], opts: w[1], ans: w[2] }; });
choiceQ('ek', 'اكذب عليّ', 'كشف الكذبة بالتصويت', 'صوّت ١ أو ٢ أو ٣', function (x) { var w = pickOne(x.rnd, Q.lies), i = 2, o = shuffle(x.rnd, w); return { q: 'أي جملة من الستريمر كذبة؟', opts: o, ans: o.indexOf(w[i]) + 1 }; });

def('lastletter', {});
delete T.lastletter;
def('ll', { title: 'آخر حرف', gives: 'سلسلة كلمات بالأدوار', cmd: 'كلمة من آخر حرف', secs: 40, start: function (x) { var q = shuffle(x.rnd, x.alive()); return { q: 'ابدأ بحرف آخر الكلمة', queue: q, i: 0, last: 'قمر', used: { 'قمر': 1 }, ok: [], out: [], turns: true }; },
  turnOf: function (t) { return t.queue[t.i]; },
  on: function (x, t, p, m) { if (p !== t.queue[t.i]) return false; var w = norm(m), l = norm(t.last).slice(-1); if (w.length > 1 && w[0] === l && !t.used[w]) { t.used[w] = 1; t.last = w; t.ok.push(p); } else t.out.push(p); t.i++; return t.i >= t.queue.length; },
  end: function (x, t) { return { win: t.ok, lose: t.out.concat(t.i < t.queue.length ? [t.queue[t.i]] : []), note: 'آخر كلمة: ' + t.last }; },
  bot: function (x, t) { var l = norm(t.last).slice(-1), c = SAMPLE.filter(function (w) { return norm(w)[0] === l && !t.used[norm(w)]; }); return c.length && x.rnd() < .85 ? pickOne(x.rnd, c) : l + 'ابت' + Math.floor(x.rnd() * 99); } });
def('harfnajat', { title: 'حرف النجاة', gives: 'حرف وفئة، والفشل سقوط', cmd: 'كلمة تبدأ بالحرف', start: function (x) { var l = pickOne(x.rnd, Q.letters), c = pickOne(x.rnd, Q.cats); return { q: c + ' بحرف «' + l + '»', letter: l, ok: [], bad: {}, judge: true }; },
  on: function (x, t, p, m) { var w = norm(m); if (w.length > 1 && w[0] === norm(t.letter) && t.ok.indexOf(p) < 0) t.ok.push(p); return false; },
  end: function (x, t) { return { win: t.ok, lose: x.alive().filter(function (p) { return t.ok.indexOf(p) < 0; }), note: 'الستريمر يحكم: اضغط اسماً لرفض إجابته قبل الإنهاء' }; },
  hostAct: function (x, t, p) { t.ok = t.ok.filter(function (i) { return i !== p; }); return false; },
  bot: function (x, t) { return x.rnd() < .7 ? t.letter + 'مثال' : 'ما أعرف'; } });
def('notwin', { title: 'إجابة بلا توأم', gives: 'النقطة للإجابة التي لم يكتبها غيرك', cmd: 'إجابة واحدة', start: function (x) { return { q: pickOne(x.rnd, Q.uniq), v: {} }; }, on: function (x, t, p, m) { if (!t.v[p] && norm(m).length > 1) t.v[p] = norm(m); return false; },
  end: function (x, t) { var c = {}; Object.keys(t.v).forEach(function (p) { c[t.v[p]] = (c[t.v[p]] || 0) + 1; }); var k = Object.keys(t.v); return { win: k.filter(function (p) { return c[t.v[p]] === 1; }), lose: [], note: 'المكررة لا تُحتسب' }; },
  bot: function (x) { return pickOne(x.rnd, SAMPLE); } });
def('tt10', { title: 'توب 10', gives: 'إجابات مرتبة بنقاط متفاوتة', cmd: 'إجابة من القائمة', secs: 30, start: function (x) { var w = pickOne(x.rnd, Q.top); return { q: w[0], list: w[1], got: {}, score: {}, top: true }; },
  on: function (x, t, p, m) { var i = t.list.map(norm).indexOf(norm(m)); if (i < 0 || t.got[i]) return false; t.got[i] = p; t.score[p] = (t.score[p] || 0) + 10 - i; return Object.keys(t.got).length === t.list.length; },
  end: function (x, t) { return { win: Object.keys(t.score).sort(function (a, b) { return t.score[b] - t.score[a]; }), lose: [] }; }, bot: function (x, t) { return x.rnd() < .6 ? pickOne(x.rnd, t.list) : pickOne(x.rnd, SAMPLE); } });
def('spot', { title: 'ورّط الستريمر', gives: 'الشات يكتب المشهد والستريمر يختار', cmd: 'اكتب وش يقول الستريمر', secs: 30, start: function (x) { return { q: pickOne(x.rnd, Q.spot), v: {}, host: 'choose' }; }, on: function (x, t, p, m) { if (!t.v[p] && m.trim()) t.v[p] = m.trim().slice(0, 80); return false; },
  hostAct: function (x, t, p) { if (!t.v[p]) return false; t.choice = p; return true; }, end: function (x, t) { var p = t.choice || Object.keys(t.v)[0]; return { win: p ? [p] : [], lose: [], note: p ? 'المشهد: «' + t.v[p] + '»' : '' }; }, bot: function (x) { return pickOne(x.rnd, ['لحظة يا جماعة', 'أنا ما قلت شي', 'تمثيل كله تمثيل', 'النت من عندكم']); } });
def('cs', { title: 'سرقة التاج', gives: 'امسك التاج ٥ ثوانٍ قبل أن يُسرق', cmd: '«تاج» ثم «اسرق»', secs: 25, start: function () { return { q: 'من يصمد بالتاج؟', holder: null, at: 0, crown: true }; },
  on: function (x, t, p, m) { var w = norm(m); if (!t.holder && w === 'تاج') { t.holder = p; t.at = x.elapsed(); } else if (t.holder && t.holder !== p && w === 'اسرق') { t.holder = p; t.at = x.elapsed(); } return false; },
  tick: function (x, t) { return !!t.holder && x.elapsed() - t.at >= 5; }, end: function (x, t) { return { win: t.holder ? [t.holder] : [], lose: [] }; }, bot: function (x, t) { return !t.holder ? 'تاج' : x.rnd() < .25 ? 'اسرق' : 'هلا'; } });
def('maze', { title: 'المتاهة', gives: 'تحريك بالاتجاهات نحو التاج', cmd: 'يمين · يسار · فوق · تحت', secs: 45, start: function () { return { q: 'أول من يوصل التاج (أعلى اليسار)', pos: {}, walls: ['1,0','1,1','3,1','3,2','1,3','2,3'], best: null, maze: true }; },
  on: function (x, t, p, m) { var d = { 'يمين': [1,0], 'يسار': [-1,0], 'فوق': [0,-1], 'تحت': [0,1] }[norm(m)]; if (!d) return false; var c = t.pos[p] || [4,4], n = [c[0]+d[0], c[1]+d[1]]; if (n[0]<0||n[0]>4||n[1]<0||n[1]>4||t.walls.indexOf(n.join())>=0) return false; t.pos[p] = n; if (!n[0] && !n[1]) { t.best = p; return true; } return false; },
  end: function (x, t) { var k = Object.keys(t.pos).sort(function (a, b) { return (t.pos[a][0]+t.pos[a][1]) - (t.pos[b][0]+t.pos[b][1]); }); return { win: k.slice(0, 1), lose: [] }; }, bot: function (x) { return pickOne(x.rnd, ['يسار','فوق','يسار','فوق','يمين','تحت']); } });
def('rlgl', { title: 'الضوء الأخضر · الأحمر', gives: 'تحرك بالأخضر فقط', cmd: 'اكتب «تحرك»', secs: 16, start: function () { return { q: 'الأخضر تحرّك، الأحمر اثبت', c: {}, out: [], light: true }; },
  red: function (x) { return Math.floor(x.elapsed() / 4) % 2 === 1; },
  on: function (x, t, p, m) { if (norm(m) !== 'تحرك' || t.out.indexOf(p) >= 0) return false; if (T.rlgl.red(x)) t.out.push(p); else t.c[p] = (t.c[p] || 0) + 1; return false; },
  end: function (x, t) { return { win: Object.keys(t.c).filter(function (p) { return t.out.indexOf(p) < 0; }).sort(function (a, b) { return t.c[b] - t.c[a]; }), lose: t.out }; }, bot: function (x) { return (!T.rlgl.red(x) || x.rnd() < .08) ? 'تحرك' : 'استنى'; } });
def('colorrush', { title: 'ركز باللون', gives: 'احفظ نمط الألوان ثم قف على المطلوب', cmd: 'رقم المنصة ١–٩', secs: 14, start: function (x) { var cols = ['أحمر','أزرق','أخضر','أصفر'], g = []; for (var i = 0; i < 9; i++) g.push(Math.floor(x.rnd() * 4)); var c = g[Math.floor(x.rnd() * 9)]; return { q: 'قف على منصة لونها ' + cols[c], grid: g, color: c, peek: 4, v: {} }; },
  on: function (x, t, p, m) { var n = num(m); if (n >= 1 && n <= 9 && !t.v[p]) t.v[p] = n; return false; }, end: function (x, t) { var k = Object.keys(t.v); return { win: k.filter(function (p) { return t.grid[t.v[p]-1] === t.color; }), lose: k.filter(function (p) { return t.grid[t.v[p]-1] !== t.color; }), note: 'المنصات الصحيحة: ' + t.grid.map(function (c, i) { return c === t.color ? i + 1 : 0; }).filter(Boolean).join('، ') }; },
  bot: function (x, t) { var ok = []; t.grid.forEach(function (c, i) { if (c === t.color) ok.push(i + 1); }); return String(x.rnd() < .65 ? pickOne(x.rnd, ok) : 1 + Math.floor(x.rnd() * 9)); } });
def('almeezan', { title: 'الميزان', gives: 'الكفة الأثقل تسقط', cmd: 'اكتب يمين أو يسار', secs: 12, start: function () { return { q: 'اختر الجهة الأخف', v: {}, scale: true }; }, on: function (x, t, p, m) { var w = norm(m); if ((w === 'يمين' || w === 'يسار') && !t.v[p]) t.v[p] = w; return false; },
  end: function (x, t) { var k = Object.keys(t.v), r = k.filter(function (p) { return t.v[p] === 'يمين'; }), l = k.filter(function (p) { return t.v[p] === 'يسار'; }); if (r.length === l.length) return { win: [], lose: [], note: 'تعادل الكفتين' }; var light = r.length < l.length ? r : l; return { win: light, lose: k.filter(function (p) { return light.indexOf(p) < 0; }) }; }, bot: function (x) { return x.rnd() < .5 ? 'يمين' : 'يسار'; } });
def('xo', { title: 'إكس أو', gives: 'مبارزة على لوحة', cmd: 'رقم المربع ١–٩', secs: 60, start: function (x) { var d = shuffle(x.rnd, x.alive()).slice(0, 2); return { q: x.name(d[0]) + ' × ' + x.name(d[1]), duel: d, b: ['','','','','','','','',''], i: 0, turns: true, xo: true, w: null }; },
  turnOf: function (t) { return t.duel[t.i % 2]; },
  on: function (x, t, p, m) { var n = num(m) - 1; if (p !== t.duel[t.i % 2] || !(n >= 0 && n < 9) || t.b[n]) return false; var s = t.i % 2 ? 'O' : 'X'; t.b[n] = s; t.i++; if (['012','345','678','036','147','258','048','246'].some(function (l) { return l.split('').every(function (c) { return t.b[+c] === s; }); })) { t.w = p; return true; } return t.i >= 9; },
  end: function (x, t) { return { win: t.w ? [t.w] : [], lose: t.w ? t.duel.filter(function (p) { return p !== t.w; }) : [], note: t.w ? '' : 'تعادل' }; }, bot: function (x, t) { var f = []; t.b.forEach(function (v, i) { if (!v) f.push(i + 1); }); return String(pickOne(x.rnd, f)); } });
def('latatayeh', { title: 'لا تطيّحه', gives: 'اسحب قطعة دون إسقاط البرج', cmd: 'رقم القطعة', secs: 60, start: function (x) { var load = []; for (var i = 0; i < 18; i++) load.push(5 + Math.floor(x.rnd() * 26)); return { q: 'الرقم تحت القطعة هو ضغطها. تجاوز ١٠٠ يُسقط البرج', load: load, gone: {}, stress: 0, queue: shuffle(x.rnd, x.alive()), i: 0, turns: true, tower: true, fell: null }; },
  turnOf: function (t) { return t.queue[t.i % t.queue.length]; },
  on: function (x, t, p, m) { var n = num(m) - 1; if (p !== T.latatayeh.turnOf(t) || !(n >= 0 && n < 18) || t.gone[n]) return false; t.gone[n] = 1; t.stress += t.load[n]; t.i++; if (t.stress > 100) { t.fell = p; return true; } return false; },
  end: function (x, t) { var p = t.fell; return { win: p ? t.queue.filter(function (q) { return q !== p; }) : [], lose: p ? [p] : [], note: p ? 'البرج طاح' : 'البرج ثابت' }; },
  bot: function (x, t) { var f = []; t.load.forEach(function (l, i) { if (!t.gone[i]) f.push(i); }); f.sort(function (a, b) { return t.load[a] - t.load[b]; }); return String(f[Math.floor(x.rnd() * Math.min(6, f.length))] + 1); } });

function teamQ(id, title, gives, cmd, start, on, score) {
  def(id, { title: title, gives: gives, cmd: cmd, start: start, on: on, team: true, end: function (x, t) { var s = score(x, t); return { win: s.win, lose: [], note: s.note }; }, bot: function (x, t) { return t.gen(x); } });
}
teamQ('tug', 'شد الحبل', 'جهد جماعي لفريقين', 'اكتب «اسحب»', function () { return { q: 'الفريقان يسحبان!', c: [0, 0], by: {}, rope: true, gen: function () { return 'اسحب'; } }; },
  function (x, t, p, m) { if (norm(m) !== 'اسحب') return false; t.c[x.team(p)]++; t.by[p] = (t.by[p] || 0) + 1; return Math.abs(t.c[0] - t.c[1]) >= 5; },
  function (x, t) { var w = t.c[0] === t.c[1] ? -1 : t.c[0] > t.c[1] ? 0 : 1; return { win: Object.keys(t.by).filter(function (p) { return x.team(p) === w; }).sort(function (a, b) { return t.by[b] - t.by[a]; }), note: w < 0 ? 'تعادل' : 'فاز الفريق ' + (w + 1) }; });
T.tug.secs = 12;
teamQ('spaceodyssey', 'رحلة الفضاء', 'تصويت كل فريق وأغلبيته تحسم', 'صوّت ١–٤', function (x) { var w = pickOne(x.rnd, Q.mcq4); return { q: w[0], opts: w[1], ans: w[2], v: {}, gen: function (x) { return String(x.rnd() < .5 ? w[2] : 1 + Math.floor(x.rnd() * 4)); } }; },
  function (x, t, p, m) { var n = num(m); if (n >= 1 && n <= 4 && !t.v[p]) t.v[p] = n; return false; },
  function (x, t) { var win = []; [0, 1].forEach(function (k) { var ps = Object.keys(t.v).filter(function (p) { return x.team(p) === k; }), c = [0, 0, 0, 0, 0]; ps.forEach(function (p) { c[t.v[p]]++; }); var max = Math.max.apply(null, c); if (max && c[t.ans] === max && c.filter(function (v) { return v === max; }).length === 1) win = win.concat(ps.filter(function (p) { return t.v[p] === t.ans; })); }); return { win: win, note: 'الصحيح: ' + t.opts[t.ans - 1] }; });

/* تحديات القرار: صاحب قرار واحد يحدد هدفاً */
function pickTrial(id, title, gives, cmd, kind, opts) { def(id, { title: title, gives: gives, cmd: cmd, secs: 20, decision: kind, event: opts && opts.event }); }
pickTrial('rou', 'دائرة الإقصاء', 'الدائرة تختار صاحب قرار يقصي لاعباً مباشرة', 'رقم اللاعب', 'player', { event: true });
pickTrial('cw', 'الدول', 'دول سرية: اختر دولة وانكشف صاحبها', 'رقم أو اسم الدولة', 'country');
pickTrial('lastcard', 'البطاقة الأخيرة', 'اكشف بطاقة فيخرج صاحبها', 'رقم البطاقة', 'card');
pickTrial('bomb', 'القنبلة المتحركة', 'مرّر القنبلة قبل انفجار الفتيل', 'رقم لاعب', 'bomb');
pickTrial('box', 'الصندوق العشوائي', 'صناديق: إقصاء أو حصانة أو فاضي', '١ أو ٢ أو ٣', 'box');
pickTrial('roulette3d', 'الغرفة المظلمة', 'خاطر أو لا تخاطر', '١ خاطر · ٢ لا تخاطر', 'risk');
T.bomb.secs = 45;

/* ───────── الساحات: اللعبة الأساسية تحدد العالم والهدف وقانونها ─────────
   pick: إقصاء بقرار من العالم · climb: نجاة وارتفاع · race: سباق · score: جمع · team: فريقان */
var A = {};
function arena(id, type, o) { A[id] = Object.assign({ type: type }, o); }
arena('cw', 'pick', { world: 'خريطة الدول السرية', kind: 'country', law: 'لكل لاعب دولة سرية؛ اختيار دولة يقصي صاحبها' });
arena('rou', 'pick', { world: 'دائرة الإقصاء', kind: 'player', law: 'الدائرة تختار صاحب القرار ويقصي من الدائرة' });
arena('lastcard', 'pick', { world: 'طاولة البطاقات', kind: 'card', law: 'لكل لاعب بطاقة مقلوبة، وآخر بطاقة تفوز' });
arena('box', 'pick', { world: 'رف الصناديق', kind: 'box', law: 'صندوق إقصاء وصندوق حصانة وصندوق فاضي بترتيب متغير' });
arena('hz', 'pick', { world: 'جدار صناديق الحظ', kind: 'card', law: 'كل لاعب مخبأ بصندوق، وفتح الصندوق يخرج صاحبه', face: 'صندوق' });
arena('sniper', 'pick', { world: 'شبكة القناص', kind: 'card', law: 'كل لاعب مخبأ بمربع مرقّم، وإصابة مربعه تخرجه', face: 'مربع' });
arena('bomb', 'pick', { world: 'حلقة القنبلة', kind: 'bomb', law: 'من تنفجر بيده القنبلة يخرج' });
arena('chairs', 'pick', { world: 'حلقة الكراسي', kind: 'player', law: 'صاحب القرار يسحب كرسي لاعب', face: 'كرسي' });
arena('ev', 'pick', { world: 'منصات التصويت', kind: 'player', law: 'المتقدم بالتصويت يقصي منافساً' });
arena('roulette3d', 'pick', { world: 'طاولة الغرفة المظلمة', kind: 'risk', law: 'صاحب الدور يخاطر أو ينسحب من المخاطرة', d3: 1 });
arena('almeezan', 'pick', { world: 'كفّتا الميزان', kind: 'player', law: 'صاحب الحق يسقط لاعباً من الكفة', d3: 1 });
arena('latatayeh', 'pick', { world: 'البرج الخشبي', kind: 'player', law: 'صاحب الحق يسحب قطعة لاعب من البرج', d3: 1 });
arena('colorrush', 'pick', { world: 'منصات الألوان', kind: 'player', law: 'صاحب الحق يسحب منصة لاعب', d3: 1 });
arena('volcanic-lands', 'climb', { world: 'أبراج فوق اللافا', law: 'اللافا ترتفع كل دور، ومن تلحقه يخرج', rise: 1, win1: 3, winN: 2 });
arena('harfnajat', 'climb', { world: 'قمة البركان', law: 'النجاح يرفعك والفشل يقرّبك من اللافا', rise: 1, win1: 2, winN: 2, d3: 1 });
arena('glz', 'climb', { world: 'الجسر الزجاجي', law: 'الجسر ينهار من الخلف، وتقدّمك ينقذك', rise: 1, win1: 2, winN: 2, hazard: 'الانهيار' });
arena('cr', 'race', { world: 'حلبة السيارات', unit: 'خطوة', target: 10, win1: 3, winN: 1, law: 'أول سيارة تصل خط النهاية تفوز' });
arena('cannon', 'race', { world: 'ساحة المدفع', unit: '× ١٠ متر', target: 14, win1: 4, winN: 2, law: 'المسافات تتراكم، والأبعد أولاً يفوز', d3: 1 });
arena('rlgl', 'race', { world: 'ملعب الإشارة', unit: 'خطوة', target: 10, win1: 2, winN: 1, reset: 1, law: 'الخطأ يرجعك لخط البداية' });
arena('battery', 'race', { world: 'أعمدة الشحن', unit: '× ١٠٪', target: 10, win1: 3, winN: 1, law: 'أول بطارية تكتمل ١٠٠٪ تفوز' });
arena('maze', 'race', { world: 'ممرات المتاهة', unit: 'ممر', target: 8, win1: 2, winN: 1, law: 'أول من يقطع الممرات للتاج يفوز' });
arena('cs', 'race', { world: 'عرش التاج', unit: 'ثانية صمود', target: 5, win1: 2, winN: 0, steal: 1, law: 'الفائز بالدور يسرق ثانية من المتصدر' });
arena('tug', 'team', { world: 'حبل الساحة', target: 8, law: 'نتائج كل لاعب تسحب الحبل لفريقه', d3: 1 });
arena('spaceodyssey', 'team', { world: 'سباق المركبتين', target: 12, law: 'نتائج كل لاعب تدفع مركبة فريقه لكوكب الكنز', d3: 1 });
var score = function (id, world, unit, target, law, extra) { arena(id, 'score', Object.assign({ world: world, unit: unit, target: target, win1: 2, winN: 1, law: law }, extra)); };
score('main', 'لوح الحروف', 'حرف', 7, 'اجمع حروف «احسمها» السبعة'); score('guessword', 'ملف القضية', 'دليل', 6, 'أول من يكمل ملف الأدلة يفوز'); score('wai', 'ممر الأقنعة', 'قناع', 5, 'اكشف خمسة أقنعة'); score('rw', 'المرآة', 'انعكاس', 6, 'كل فوز انعكاس، والخطأ يقلب واحداً عليك'); score('lsc', 'رف المكعبات', 'مكعب', 7, 'أكمل رف المكعبات'); score('wr', 'شريط السرعة', 'سطر', 6, 'أسرع لاعب يأخذ سطرين'); score('draw', 'معرض الرسمات', 'لوحة', 5, 'املأ معرضك بخمس لوحات'); score('pgs', 'رف الأسعار', 'ريال', 8, 'اجمع ٨ ريالات من التقديرات'); score('tt10', 'سلّم العشرة', 'درجة', 10, 'اصعد درجات السلم العشر'); score('fg', 'صالة الأعلام', 'علم', 5, 'خمسة أعلام تحسم'); score('ig', 'ألبوم الصور', 'صورة', 5, 'أكمل ألبومك'); score('findball', 'أكواب الخفة', 'كورة', 5, 'اجمع خمس كور', { d3: 1 }); score('ek', 'ملفات الحقيقة', 'كشف', 5, 'اكشف خمس كذبات'); score('wesh', 'غرفة الملاحظة', 'ملاحظة', 5, 'خمس ملاحظات تحسم', { d3: 1 }); score('hq', 'خزنة الأرقام', 'ترس', 6, 'اجمع تروس الخزنة الستة'); score('notwin', 'خريطة التفرّد', 'نقطة', 7, 'أول من يصل ٧ نقاط'); score('spot', 'خشبة المسرح', 'تصفيق', 5, 'خمس تصفيقات للبطل'); score('ll', 'سلسلة الكلمات', 'حلقة', 7, 'أطول سلسلة تفوز');
score('xo', 'لوحة إكس أو الكبرى', 'خانة', 9, 'كل فوز يحجز خانة؛ ثلاث على خط تحسم', { line: 1 });
score('tmr', 'ساعة المضمار', 'دقيقة', 6, 'ست دقائق تحسم'); 

var IDS = Object.keys(A);

/* ───────── المحوّلات + المركّب ───────── */
var Adapters = { trial: function (id) { return T[id]; }, arena: function (id) { return A[id]; } };
function defaults(base, add) {
  var a = A[base], t = T[add];
  return { maxPlayers: 30, keyword: 'دخول', turnSeconds: 0, maxTurns: 40, strength: t.event ? 40 : (a.type === 'pick' ? (t.decision && t.decision !== a.kind ? 50 : 100) : 65), target: a.target || 0, selfPick: true, shields: true, late: false, sfx: true, motion: true };
}
function compose(base, add, names, settings) {
  var a = A[base], t = T[add];
  if (!a || !t || base === add) return null;
  var s = Object.assign(defaults(base, add), settings || {}), pct = s.strength;
  var win = { pick: 'آخر لاعب متبقٍ يفوز', climb: 'آخر ناجٍ فوق ' + (a.hazard || 'اللافا') + ' يفوز', race: 'أول من يصل ' + s.target + ' يفوز', score: a.line ? 'أول خط من ثلاث خانات يفوز' : 'أول من يجمع ' + s.target + ' يفوز', team: 'أول فريق يبلغ ' + s.target + ' يفوز' }[a.type];
  var rules = [], events = [];
  rules.push('العالم من ' + names[base] + ': ' + a.world + '. ' + a.law + '.');
  if (t.event) events = [{ label: 'تبدّل القرار: ' + (t.decision === 'player' ? 'اختيار لاعب مباشرة' : t.title), pct: pct }, { label: a.type === 'pick' ? baseTurnLabel(a) : 'دور ' + names[base] + ' الأصلي', pct: 100 - pct }];
  else events = [{ label: 'تحدي ' + names[add], pct: pct }, { label: a.type === 'pick' ? baseTurnLabel(a) : 'دور ' + names[base] + ' الأصلي', pct: 100 - pct }].filter(function (e) { return e.pct > 0; });
  if (t.decision) rules.push('من ' + names[add] + ': ' + t.gives + '.' + (s.selfPick && (t.decision === 'country' || t.decision === 'player' || t.decision === 'card') ? ' يمكن إقصاء النفس بالخطأ.' : ''));
  else {
    rules.push('من ' + names[add] + ': ' + t.gives + '.');
    rules.push({ pick: 'أول الناجحين في التحدي يأخذ قرار «' + a.world + '»، ومن يخسر التحدي يتضرر.', climb: 'الفائزون بالتحدي يرتفعون، والخاسرون ينزلون درجة.', race: 'الفائز الأول يتقدم ' + a.win1 + ' وبقية الفائزين ' + a.winN + '، والخاسر ' + (a.reset ? 'يرجع للبداية.' : 'يتراجع خطوة.'), score: 'الفائز الأول يأخذ ٢ والبقية ١' + (a.line ? ' (خانة واحدة لكل دور للأول).' : '، والخاسر يفقد ١.'), team: 'كل فوز فردي يُحسب لفريق صاحبه، وكل خسارة تخصم منه.' }[a.type]);
  }
  if (s.shields && a.type === 'pick') rules.push('حصانة واحدة كحد أقصى لكل لاعب، تمتص إقصاءً واحداً.');
  return { version: VERSION, base: base, add: add, name: names[base] + ' × ' + names[add], win: win, join: 'اكتب «' + s.keyword + '» للدخول', rules: rules, events: events,
    takes: [{ from: names[base], what: [a.world, a.law] }, { from: names[add], what: [t.gives, t.cmd] }],
    commands: [s.keyword, t.cmd].concat(a.type === 'pick' ? [pickCmd(a.kind)] : (pct < 100 ? [T[base].cmd] : [])),
    timing: t.event ? 'تُحدد النسبة مرة واحدة عند بداية كل دور' : (pct >= 100 ? 'تحدي ' + names[add] + ' في كل دور' : 'تحدي ' + names[add] + ' في ' + pct + '٪ من الأدوار بتوزيع منتظم'),
    why: a.world + ' يقدّم الهدف، و' + t.title + ' يقرر من يملك التأثير عليه.', settings: s };
}
function pickCmd(k) { return { country: 'رقم الدولة', player: 'رقم اللاعب', card: 'رقم البطاقة', box: '١ أو ٢ أو ٣', bomb: 'رقم لاعب لتمرير القنبلة', risk: '١ خاطر · ٢ لا تخاطر' }[k]; }
function baseTurnLabel(a) { return { country: 'اختيار دولة', player: 'دور الساحة: اختيار لاعب', card: 'اختيار بطاقة', box: 'اختيار صندوق', bomb: 'تمرير القنبلة', risk: 'خاطر أو لا' }[a.kind]; }

/* ───────── جلسة اللعب ───────── */
function Game(cfg, players, opt) {
  opt = opt || {};
  var g = this, a = A[cfg.base], s = cfg.settings;
  g.cfg = cfg; g.a = a; g.rnd = Rng(opt.seed || Date.now());
  g.now = opt.now || function () { return Date.now() / 1000; };
  g.players = players.map(function (p, i) { return { id: p.id, name: p.name, num: i + 1, team: i % 2, alive: true, score: 0, h: 2, shield: 0 }; });
  g.map = {}; g.players.forEach(function (p) { g.map[p.id] = p; });
  var cs = shuffle(g.rnd, COUNTRIES);
  g.players.forEach(function (p, i) { p.country = cs[i % cs.length]; });
  /* أرقام الدول والبطاقات مستقلة عن أرقام اللاعبين حتى تبقى سرية */
  shuffle(g.rnd, g.players).forEach(function (p, i) { p.slot = i + 1; });
  g.team = [0, 0]; g.lava = -1; g.board = Array(9).fill(null); g.turn = 0; g.acc = 0; g.phase = 'idle'; g.log = []; g.fx = []; g.winners = null; g.stall = 0;
  g.x = {
    rnd: g.rnd, alive: function () { return g.alive().map(function (p) { return p.id; }); }, name: function (id) { return g.map[id].name; }, num: function (id) { return g.map[id].num; }, team: function (id) { return g.map[id].team; },
    byNum: function (n) { var p = g.players.filter(function (q) { return q.alive && q.num === n; })[0]; return p && p.id; }, elapsed: function () { return g.now() - g.t0; }
  };
}
var P = Game.prototype;
P.alive = function () { return this.players.filter(function (p) { return p.alive; }); };
P.say = function (m) { this.log.unshift(m); };
P.next = function () {
  var g = this, a = g.a, s = g.cfg.settings, t = T[g.cfg.add];
  if (g.winners) return;
  if (g.turn >= s.maxTurns) return g.finishByStanding();
  g.turn++; g.fx = []; g.note = '';
  var use;
  if (t.event) use = g.rnd() * 100 < s.strength; else { g.acc += s.strength; use = g.acc >= 100; if (use) g.acc -= 100; }
  if ((g.cfg.add === 'xo' || g.cfg.add === 'chairs') && g.alive().length < 2) use = false;
  g.isAdded = use;
  if (use && !t.decision) return g.startTrial(t);
  if (use) return g.startPick(t.decision, g.decider(t.event), true);
  if (a.type === 'pick') return g.startPick(a.kind, g.decider(a.kind === 'player'), false);
  var bt = T[g.cfg.base];
  if (bt.decision) return g.startPick(bt.decision, g.decider(false), false);
  return g.startTrial(bt);
};
/* الدائرة تختار عشوائياً (طبيعتها)، وبقية القرارات بالدور */
P.decider = function (spin) {
  var al = this.alive();
  if (spin) return pickOne(this.rnd, al).id;
  this.order = this.order || 0; return al[this.order++ % al.length].id;
};
P.startTrial = function (t) { var g = this; g.t0 = g.now(); g.trial = t; g.state = t.start(g.x); g.pick = null; g.phase = 'trial'; g.secs = g.cfg.settings.turnSeconds || t.secs; };
P.startPick = function (kind, decider, fromAdded) {
  var g = this; g.t0 = g.now(); g.trial = null; g.phase = 'pick'; g.secs = g.cfg.settings.turnSeconds || (kind === 'bomb' ? 45 : 20);
  g.pick = { kind: kind, by: decider, added: fromAdded };
  if (kind === 'box') g.pick.boxes = shuffle(g.rnd, ['out', 'shield', 'empty']);
  if (kind === 'bomb') g.pick.fuse = 3 + Math.floor(g.rnd() * 5);
};
P.turnPlayer = function () { if (this.phase === 'pick') return this.pick.by; if (this.phase === 'trial' && this.trial.turnOf) return this.trial.turnOf(this.state); return null; };
P.message = function (id, msg) {
  var g = this, p = g.map[id];
  if (!p || !p.alive) return false;
  if (g.phase === 'trial') { if (g.trial.on(g.x, g.state, id, String(msg))) g.resolve(); return true; }
  if (g.phase !== 'pick' || id !== g.pick.by) return false;
  var k = g.pick.kind, n = num(msg), target = null;
  if (k === 'player' || k === 'bomb') { var tid = g.x.byNum(n); if (!tid || (tid === id && (k === 'bomb' || !g.cfg.settings.selfPick))) return false; target = tid; }
  else if (k === 'country' || k === 'card') {
    var hit = g.alive().filter(function (q) { return q.slot === n || (k === 'country' && norm(q.country) === norm(msg)); })[0];
    if (!hit || (hit.id === id && !g.cfg.settings.selfPick)) return false; target = hit.id;
  }
  if (k === 'bomb') {
    g.pick.by = target;
    if (--g.pick.fuse <= 0) { g.phase = 'result'; g.strike(target); g.say('انفجرت القنبلة على ' + g.map[target].name); g.check(); }
    return true;
  }
  if (k === 'box') {
    if (!(n >= 1 && n <= 3)) return false; var r = g.pick.boxes[n - 1]; g.phase = 'result'; g.pick.opened = n;
    if (r === 'out') g.strike(id); else if (r === 'shield') g.advance(id, 1, true);
    g.say(p.name + ' فتح الصندوق ' + n + ': ' + { out: 'إقصاء', shield: 'حصانة', empty: 'فاضي' }[r]); g.check(); return true;
  }
  if (k === 'risk') {
    if (n !== 1 && n !== 2) return false; g.phase = 'result';
    if (n === 1) { if (g.rnd() < .5) { g.strike(id); g.say(p.name + ' خاطر وخسر'); } else { g.advance(id, 2, true); g.say(p.name + ' خاطر وكسب'); } } else g.say(p.name + ' ما خاطر');
    g.check(); return true;
  }
  if (!target) return false;
  g.phase = 'result'; g.pick.target = target; g.strike(target);
  g.say(k === 'country' ? p.name + ' اختار ' + g.map[target].country + ': صاحبها ' + g.map[target].name : k === 'card' ? p.name + ' كشف بطاقة ' + g.map[target].name : p.name + ' اختار ' + g.map[target].name);
  g.check(); return true;
};
P.host = function (v) { if (this.phase === 'trial' && this.trial.hostAct && this.trial.hostAct(this.x, this.state, v)) this.resolve(); };
P.tick = function () {
  var g = this; if (g.phase !== 'trial' && g.phase !== 'pick') return false;
  if (g.phase === 'trial' && g.trial.tick && g.trial.tick(g.x, g.state)) { g.resolve(); return true; }
  if (g.x.elapsed() >= g.secs) { g.timeout(); return true; }
  return false;
};
P.timeout = function () {
  var g = this;
  if (g.phase === 'trial') return g.resolve();
  if (g.phase !== 'pick') return;
  g.phase = 'result';
  if (g.pick.kind === 'bomb') { g.strike(g.pick.by); g.say('انتهى الوقت والقنبلة مع ' + g.map[g.pick.by].name); }
  else g.say('انتهى الوقت ولم يُتخذ قرار');
  g.check();
};
P.strike = function (id) {
  var g = this, p = g.map[id], a = g.a;
  if (!p.alive) return;
  if (a.type === 'pick') {
    if (p.shield) { p.shield = 0; g.fx.push({ t: 'shield', id: id }); return; }
    if (g.alive().length > 1) { p.alive = false; g.fx.push({ t: 'out', id: id }); }
  } else if (a.type === 'climb') { p.h -= 1; g.fx.push({ t: 'down', id: id }); }
  else if (a.type === 'team') { g.team[p.team] = Math.max(0, g.team[p.team] - 1); }
  else if (a.line) { var i = g.board.lastIndexOf(id); if (i >= 0) g.board[i] = null; p.score = Math.max(0, p.score - 1); }
  else { p.score = a.reset ? 0 : Math.max(0, p.score - 1); g.fx.push({ t: 'down', id: id }); }
};
P.advance = function (id, n, quiet) {
  var g = this, p = g.map[id], a = g.a;
  if (!p.alive || !n) return;
  if (a.type === 'pick') { if (g.cfg.settings.shields) p.shield = 1; }
  else if (a.type === 'climb') p.h += n;
  else if (a.type === 'team') g.team[p.team] += 1;
  else if (a.line) {
    /* خانة واحدة: أفضل خانة تخدم خط اللاعب ثم تقطع خط غيره */
    var L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]], best = -1, bs = -1;
    for (var c = 0; c < 9; c++) if (!g.board[c]) { var v = 0; L.forEach(function (l) { if (l.indexOf(c) < 0) return; var m = l.filter(function (k) { return g.board[k] === id; }).length; v += m * m * 4 + 1; }); if (v > bs) { bs = v; best = c; } }
    if (best < 0) g.board = Array(9).fill(null); else g.board[best] = id;
    p.score++;
  } else p.score += n;
  if (!quiet) g.fx.push({ t: 'up', id: id });
};
P.resolve = function () {
  var g = this, a = g.a, r = g.trial.end(g.x, g.state);
  var live = function (id) { return g.map[id] && g.map[id].alive; };
  var win = r.win.filter(live), lose = r.lose.filter(live);
  g.note = r.note || ''; g.result = { win: win, lose: lose }; g.phase = 'result';
  if (a.type === 'pick') {
    /* لا يسقط أكثر من نصف الساحة في دور واحد */
    var cap = Math.max(1, Math.floor(g.alive().length / 2));
    lose.slice(0, cap).forEach(function (id) { g.strike(id); });
    var w = win.filter(live)[0];
    if (lose.length) g.say('خسر التحدي: ' + lose.slice(0, cap).map(function (i) { return g.map[i].name; }).join('، '));
    if (w && g.alive().length > 1) { g.say(g.map[w].name + ' كسب القرار'); g.startPick(a.kind, w, true); return; }
    if (!w && !lose.length) g.say('لا فائز في التحدي');
    g.check(); return;
  }
  if (a.line) { if (win[0]) g.advance(win[0], 1); }
  else if (a.type === 'team') { var got = [0, 0]; win.forEach(function (id) { var k = g.map[id].team; if (got[k] < 3) { got[k]++; g.advance(id, 1); g.map[id].score++; } }); var bad = [0, 0]; lose.forEach(function (id) { bad[g.map[id].team] = 1; }); bad.forEach(function (v, k) { if (v) g.team[k] = Math.max(0, g.team[k] - 1); }); }
  else {
    win.forEach(function (id, i) { g.advance(id, i ? a.winN : a.win1); });
    lose.forEach(function (id) { g.strike(id); });
    if (a.steal && win[0]) { var lead = g.players.filter(function (p) { return p.id !== win[0]; }).sort(function (x, y) { return y.score - x.score; })[0]; if (lead && lead.score) lead.score--; }
  }
  g.say(win.length ? 'فاز بالتحدي: ' + win.slice(0, 4).map(function (i) { return g.map[i].name; }).join('، ') : 'لا فائز في التحدي');
  g.check();
};
P.check = function () {
  var g = this, a = g.a, s = g.cfg.settings, al;
  if (a.type === 'climb') {
    if (g.turn > 1) g.lava += a.rise;
    var dead = g.alive().filter(function (p) { return p.h <= g.lava; });
    if (dead.length === g.alive().length) { var top = dead.slice().sort(function (x, y) { return y.h - x.h; })[0]; dead = dead.filter(function (p) { return p !== top; }); }
    dead.forEach(function (p) { p.alive = false; g.fx.push({ t: 'out', id: p.id }); g.say('ابتلع ' + (a.hazard || 'اللافا') + ' ' + p.name); });
  }
  al = g.alive();
  if ((a.type === 'pick' || a.type === 'climb') && al.length === 1) return g.end([al[0]]);
  if (a.line) {
    var l = ['012','345','678','036','147','258','048','246'];
    for (var i = 0; i < l.length; i++) { var c = l[i].split('').map(function (k) { return g.board[+k]; }); if (c[0] && c[0] === c[1] && c[1] === c[2]) return g.end([g.map[c[0]]]); }
  } else if (a.type === 'race' || a.type === 'score') {
    var w = g.players.filter(function (p) { return p.score >= s.target; }).sort(function (x, y) { return y.score - x.score; })[0]; if (w) return g.end([w]);
  }
  if (a.type === 'team') for (var k = 0; k < 2; k++) if (g.team[k] >= s.target) return g.end(g.players.filter(function (p) { return p.team === k; }));
};
P.finishByStanding = function () {
  var g = this, a = g.a;
  if (a.type === 'team') { var k = g.team[1] > g.team[0] ? 1 : 0; return g.end(g.players.filter(function (p) { return p.team === k; })); }
  var key = a.type === 'climb' ? 'h' : 'score';
  var r = g.alive().slice().sort(function (x, y) { return y[key] - x[key] || x.num - y.num; });
  g.say('انتهى حد الأدوار: الحسم بالترتيب'); g.end([r[0]]);
};
P.end = function (w) { this.winners = w; this.phase = 'end'; this.say('الفائز: ' + w.map(function (p) { return p.name; }).join('، ')); };
/* طرد/خروج لاعب: يخرج من الجولة فقط (لا يمسّ أي بيانات). صاحب القرار الخارج يسقط قراره */
P.remove = function (id) {
  var g = this, p = g.map[id];
  if (!p || !p.alive || g.winners) return false;
  p.alive = false; g.fx.push({ t: 'out', id: id }); g.say(p.name + ' خرج من الجولة');
  var al = g.alive();
  if (!al.length) { g.end([]); return true; }
  if ((g.a.type === 'pick' || g.a.type === 'climb') && al.length === 1) { g.end([al[0]]); return true; }
  if (g.phase === 'pick' && g.pick && g.pick.by === id) g.timeout();
  return true;
};
/* لاعب متأخر: ينضم لجولة جارية برقم جديد يلي آخر رقم (الأرقام الحالية ثابتة) ودولة/خانة غير مستخدمة */
P.addPlayer = function (p) {
  var g = this;
  if (!p || p.id == null || g.map[p.id]) return null;
  var num = g.players.reduce(function (m, q) { return Math.max(m, q.num); }, 0) + 1, slot = g.players.reduce(function (m, q) { return Math.max(m, q.slot); }, 0) + 1;
  var used = {}; g.players.forEach(function (q) { used[q.country] = 1; });
  var free = COUNTRIES.filter(function (c) { return !used[c]; }), country = free.length ? pickOne(g.rnd, free) : pickOne(g.rnd, COUNTRIES);
  var q = { id: p.id, name: p.name, num: num, team: g.players.filter(function (x) { return x.team === 0; }).length <= g.players.filter(function (x) { return x.team === 1; }).length ? 0 : 1, alive: true, score: 0, h: Math.max(2, g.lava + 2), shield: 0, slot: slot, country: country, late: true };
  g.players.push(q); g.map[q.id] = q; g.say(q.name + ' انضم متأخراً برقم ' + q.num);
  return q;
};
/* رسالة تجريبية واحدة لكل لاعب مطلوب منه */
P.botStep = function () {
  var g = this;
  if (g.phase === 'pick') {
    var by = g.pick.by, k = g.pick.kind, me = g.map[by], others = g.alive().filter(function (p) { return p.id !== by; });
    var o = pickOne(g.rnd, others.length ? others : [me]);
    var v = k === 'player' || k === 'bomb' ? o.num : k === 'country' || k === 'card' ? (g.rnd() < .1 ? me.slot : o.slot) : k === 'box' ? 1 + Math.floor(g.rnd() * 3) : 1 + Math.floor(g.rnd() * 2);
    g.message(by, String(v)); return;
  }
  if (g.phase !== 'trial') return;
  var t = g.trial;
  if (t.turnOf) { var id = t.turnOf(g.state); if (id) g.message(id, t.bot(g.x, g.state, id)); return; }
  var al = shuffle(g.rnd, g.alive());
  for (var i = 0; i < al.length && g.phase === 'trial' && g.trial === t; i++) g.message(al[i].id, t.bot(g.x, g.state, al[i].id));
};

/* ───────── عقدة التوافق: شرط كون اللعبة قابلة للدمج ─────────
   كل لعبة تُعرِّف: (أ) ساحة A[id] — العالم/القانون/الهدف عند اختيارها «أساسية».  (ب) تحدياً T[id] — ميكانيكيتها المميزة عند اختيارها «مضافة».
   ساحة: type ∈ pick|climb|race|score|team + world + law (+ kind لـ pick، + target/unit لـ race/score/team).
   تحدٍّ: إما decision (قرار اختيار يديره المحرك) أو الأربعة start/on/end/bot (تحدٍّ بالشات) + title/gives/cmd/secs.
   لعبة جديدة بميكانيكية جديدة كلياً لا تُعرض قابلةً للدمج حتى يُضاف لها محوّل (arena + trial) وتمر اختبار الأزواج. */
var ARENA_TYPES = ['pick', 'climb', 'race', 'score', 'team'], PICK_KINDS = ['country', 'player', 'card', 'box', 'bomb', 'risk'];
function contract(id) {
  var a = A[id], t = T[id], miss = [];
  if (!a) miss.push('arena'); else {
    if (ARENA_TYPES.indexOf(a.type) < 0) miss.push('arena.type');
    if (!a.world || !a.law) miss.push('arena.world/law');
    if (a.type === 'pick' && PICK_KINDS.indexOf(a.kind) < 0) miss.push('arena.kind');
    if ((a.type === 'race' || a.type === 'score' || a.type === 'team') && !(a.target > 0)) miss.push('arena.target');
  }
  if (!t) miss.push('trial'); else {
    if (!t.title || !t.gives || !t.cmd) miss.push('trial.title/gives/cmd');
    if (t.decision) { if (PICK_KINDS.indexOf(t.decision) < 0) miss.push('trial.decision'); }
    else ['start', 'on', 'end', 'bot'].forEach(function (k) { if (typeof t[k] !== 'function') miss.push('trial.' + k); });
  }
  return { id: id, ready: !miss.length, missing: miss, arena: a && a.type, trial: t && (t.decision ? 'decision:' + t.decision : 'challenge') };
}
function pairCount(n) { return { unordered: n * (n - 1) / 2, ordered: n * (n - 1) }; }
root.Fusion = { VERSION: VERSION, IDS: IDS, T: T, A: A, Adapters: Adapters, compose: compose, defaults: defaults, contract: contract, pairCount: pairCount, Game: Game, norm: norm, COUNTRIES: COUNTRIES };
})(typeof module !== 'undefined' ? module.exports : window);
