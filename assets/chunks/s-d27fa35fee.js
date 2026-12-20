
// بنك كلمات وردل — مصنّف حسب عدد الحروف (4/5/6/7)، فصحى وعامية مدمجة، بدون أي تكرار (لا حرفي ولا بعد تطبيع الهمزات/التاء المربوطة).
const WORDLE_WORD_BANK = {
  4: ["كتاب","دفتر","شباك","كرسي","طريق","شارع","مطعم","فندق","مسجد","غابة","وادي","نجمة","سماء","هواء","تراب","صخرة","غيمة","شتاء","ربيع","خريف","ليلة","صباح","مساء","ساعة","حياة","زواج","فتاة","خالة","صديق","معلم","طبيب","قاضي","شرطي","جندي","عامل","فلاح","صياد","تاجر","بائع","طباخ","خباز","نجار","حداد","خياط","سائق","طيار","ملاح","كاتب","شاعر","رسام","ممثل","مغني","لاعب","حارس","مدرب","رئيس","وزير","أمير","حاكم","قائد","زعيم","سفير","دولة","قرية","حدود","سلام","حديد","نحاس","زجاج","قماش","حرير","معدن","طاقة","وقود","طعام","شراب","دجاج","حليب","زبدة","فلفل","خضار","تفاح","بطيخ","مشمش","خيار","رقبة","ذراع","إصبع","ركبة","دواء","علاج","حادث","راحة","يقظة","سؤال","جواب","حديث","كلام","بكاء","صراخ","خطاب","مجلة","فيلم","رقصة","لوحة","متحف","مسرح","هاتف","شاشة","شبكة","لعبة","سباق","تزلج","دوري","فريق","ملعب","نقطة","درجة","سرعة","خبرة","نجاح","طموح","ماضي","حاضر","ذكرى","تخرج","فكرة","قرار","فرصة","راتب","ثروة","متجر","شركة","مصنع","ورشة","مكتب","موظف","مدير","زميل","ندوة","دورة","رحلة","مطار","محطة","قطار","جواز","وجهة","كبسة","مندي","جريش","هريس","سليق","مطبق","فتوت","حنيذ","منسف","ثريد","مفطح","جبنة","كشنة","بهار","دقيق","سميد","لبنة","قشطة","خبزة","طاسة","بخور","دخون","مجمر","جوال","سيكل","بنشر","شنطة","علبة","قعدة","جلسة","سهرة","فسحة","ونسة","عيال","حريم","بنات","شباب","تيته","اخوي","اختي","ابوي","تمام","ماشي","خلاص","تسلم","حياك","جعان","زحمة","دوام","فلوس","ريال","هللة","غالي","رخيص","مسوي","قاعد","واقف","بروح","بيجي","خلنا","خلني","ايوه","يبغى","أبغى","يدري","أدري","شوية","كذاك","يمكن","شكله","يقدر","يبيك","سواق","بياع","لحام","جزار","بقال","صراف","دلال","مطوع","وجيه","بدوي","حضري","قروي","مدني","جبلي","نجدي","غربي","غترة","شماغ","عقال","طرحة","نقاب","برقع","مشلح","فروة","خنجر","بشوت","بلوت","عجاج","غبرة","سموم","دكان","حارة","فريج","مقيل","برية","كشتة","مخيم","زقاق","كنبة","مكيف","سخان","خلاط","شاحن","قروب","شيبس","برجر","شاهي","دقوس","بكرة","فيلا","مسبح","كورة"],
  5: ["طاولة","سيارة","مدرسة","جامعة","مكتبة","كنيسة","حديقة","صحراء","عاصفة","دقيقة","ثانية","أسبوع","تاريخ","ولادة","امرأة","صديقة","معلمة","طبيبة","مهندس","محامي","مواطن","مدينة","منطقة","عاصمة","خريطة","معركة","هزيمة","اتفاق","قانون","دستور","حكومة","سياسة","تجارة","صناعة","زراعة","بترول","توابل","فاكهة","ليمون","طماطم","بطاطس","ملفوف","سبانخ","جراحة","عملية","إصابة","صداقة","عداوة","شجاعة","تواضع","إهانة","رسالة","مقالة","رواية","قصيدة","صحيفة","إعلان","مسلسل","أغنية","تمثال","سينما","حاسوب","برمجة","تطبيق","سباحة","رماية","بطولة","جمهور","تشجيع","خسارة","تعادل","نتيجة","تدريب","تمرين","لياقة","مهارة","موهبة","تجربة","شهادة","دراسة","تعليم","معرفة","مشكلة","مشروع","وظيفة","مزرعة","إدارة","مؤتمر","سياحة","ميناء","حافلة","دراجة","سفينة","حقيبة","تذكرة","بوصلة","اتساع","تعاون","تنافس","تخطيط","تنظيم","تطوير","تحسين","تجديد","ترميم","تشييد","تعمير","تصنيع","تسويق","توزيع","تصدير","تخزين","تغليف","تسليم","توصيل","تحويل","ترجمة","تفسير","تحليل","تقييم","تصحيح","تدقيق","تنسيق","توثيق","تسجيل","عصيدة","عريكة","قرصان","معصوب","مضغوط","مرقوق","كليجا","بليلة","حنيني","إيدام","صينية","فنجال","زبدية","مبخرة","مدخنة","دبابة","مكينة","دولاب","صندوق","عزومة","صاحبي","رفيقي","جماعة","خالتي","والدي","خوالي","مشكور","يعطيك","حياكم","تدرون","زعلان","مبسوط","فرحان","تعبان","عطشان","نعسان","كسلان","زهقان","مشوار","تمشية","مصروف","خربان","ملخبط","بنروح","الحين","بعدين","علطول","وشلون","يمديك","سمسار","ساحلي","حجازي","عسيري","جنوبي","شمالي","تهامي","قصيمي","حائلي","مكاوي","عباية","سديري","مشالح","دومنة","طرنيب","مخربط","فشخرة","بقالة","مرتبة","تلفون","ريموت","فيديو","راوتر","بطاطا","كاتشب","مضيرة","لبنية","الصبح","وانيت","كرفان","ايميل","فلاشة","سماعة","قنينة","طرمبة","طلمبة","بلاطة","مقاول","تاكسي","باصات","بيتزا","دونات","كنافة","فلافل","مشروم","طحينة","جاكيت","فستان","بلوزة","كوتشي","جوارب","طاقية","نظارة","سلسلة","أسورة","محفظة","منشفة","سجادة","موكيت","ستارة","ستائر","وشفيك","مادام","دفاية","مكواة","تكييف","سبليت","فريزر","بلندر","فرايز","ناجتس","كبكيك","ماركة","بونية","كاوتش","دينمو"],
  6: ["مستشفى","صيدلية","معاهدة","برلمان","انتخاب","اقتصاد","كهرباء","برتقال","فراولة","كبرياء","احترام","اعتذار","برنامج","موسيقى","كاميرا","إنترنت","مصارعة","ملاكمة","مباراة","مستقبل","امتحان","اختيار","اجتماع","محاضرة","تأشيرة","انقلاب","احتفال","اقتراح","اكتشاف","اختراع","انتصار","انكسار","اضطراب","انفجار","احتراق","انهيار","اعتراف","اعتراض","انطلاق","اجتهاد","امتناع","انسحاب","انتشار","احتياج","اهتمام","التزام","ابتسام","اكتئاب","انبهار","انسجام","اندماج","معالجة","أرضيات","أساسات","إشارات","لافتات","علامات","بيانات","سياسات","قوانين","عقوبات","غرامات","شهادات","حوارات","نقاشات","خطابات","لقاءات","زيارات","جمعيات","منظمات","مؤسسات","إدارات","جامعات","حضانات","مكتبات","سينمات","مطارات","دوارات","شاحنات","حافلات","دراجات","طائرات","غواصات","صواريخ","مركبات","محركات","إطارات","مصابيح","كابلات","محولات","مولدات","صمامات","أنابيب","خزانات","صهاريج","حاويات","صناديق","زجاجات","سكاكين","ثلاجات","غسالات","مكيفات","خلاطات","مقاسات","مسافات","مساحات","كثافات","حرارات","رطوبات","ذبذبات","ترددات","مفاتيح","مشاريع","مواضيع","موازين","مسارات","منتجات","انبساط","انقباض","انزعاج","انشغال","ارتباط","ارتفاع","انخفاض","اقتراب","لقيمات","مهلبية","شكشوكة","سمبوسة","مطازيز","مفروكة","رجاجيل","والدتي","تسلمين","يعافيك","شخبارك","وشلونك","متضايق","مستانس","يقدرون","صحراوي","شرقاوي","متلخبط","متنرفز","متفشخر","متذاكي","متعالي","دربونة","بلكونة","لابتوب","موبايل","مبكبكة","مكرونة","بسكويت","شوكولا","امبارح","دوبلكس","جاكوزي","دكاكين","بقالات","فناجيل","باسورد","سماعات","بطارية","كهربجي","بنشرجي","بقلاوة","كاسترد","شاورما","مثلجات","كرافتة","بنطلون","قفازات","نظارات","بطانية","باركيه","وشفيها","جيلاتو","همبرجر","بروستد","شيبسات","بانكيك","بلوتوث","هاشتاق","ريسبشن","بديكير","سيشوار","كاجوال","فورمال","كلاسيك","ماركات","انتركم","دبرياج","دركسون","مخللات","متكبرة","مغرورة","مبسوطة","فرحانة","تعبانة","زعلانة","نعسانة","كسلانة","زهقانة","جعانين","خايفين","غضبانة","خجلانة","حيرانة","قهوجية","شبعانة","ملهوفة","مرتاحة","متعبين","جاهزين","غايبين","واصلين","راجعين","رايحين","قاعدين","واقفين","نايمين","متأخرة","مسافرة","نازلين","طالعين","داخلين","خارجين","لابسين","شايلين","حاططين","فاهمين","عارفين","سامعين","شايفين","قايلين","ساكتين","مدعوين","محرجين","مقصرين","متفقين","متأكدة","محتاجة","متفائل","متشائم","مطلقين","متقاعد","موظفين","عاطلين","مسجلين"],
  7: ["بلاستيك","فاصوليا","باذنجان","استوديو","استراحة","استقلال","استعداد","استثمار","استسلام","استقبال","استئناف","استفسار","استغلال","استخدام","استرخاء","استعارة","استقرار","استيراد","تلفزيون","معلومات","استبيان","استطلاع","تشريعات","معاهدات","مفاوضات","مناظرات","تصريحات","مؤتمرات","منتجعات","متنزهات","مختبرات","إستادات","تقاطعات","بطاريات","إشعاعات","استعمال","استخراج","استنتاج","استفتاء","استكشاف","استهلاك","استقطاب","استعلام","استنكار","استنزاف","استبدال","استحمام","استحقاق","استعادة","استنساخ","استنفار","استيعاب","استيقاظ","استعراض","استضافة","استملاك","استعطاف","استنهاض","استيطان","استئجار","استعباد","استملاء","جغرافيا","اجتماعي","اقتصادي","حيوانات","استفهام","استجواب","استفزاز","استرجاع","استرداد","استلزام","استقطاع","استيلاء","استهزاء","استنجاد","استنشاق","مقترحات","ملاحظات","مطالبات","مراسلات","محاضرات","تاريخية","تعليمية","كهربائي","رياضيات","ابتكاري","استغفار","جمهورية","اتفاقية","انطلاقة","ميزانية","متكاملة","متوازنة","متناسقة","متباينة","مباريات","فيضانات","إنجازات","برتقالة","استقصاء","استنباط","استرسال","استشهاد","استرشاد","استمالة","متفاوتة","متكافئة","متجانسة","متباعدة","متقاربة","متشابكة","متغيرات","مكتسبات","متطلبات","متعلقات","صيدلاني","مستشارة","اطمئنان","مقرمشات","مشروبات","مأكولات","مخبوزات","محفوظات","منسوجات","ديوانية","كمبيوتر","ستالايت","معكرونة","مايونيز","ساندويش","سيراميك","ألمنيوم","استانلس","ليموزين","بورسلان","كونترول","كرواسون","سباغيتي","لازانيا","تشيزكيك","مانيكير","اكسسوار","مونوريل","متضايقة","متنرفزة","متلخبطة","متذاكية","متفشخرة","زعلانين","فرحانين","تعبانين","مبسوطين","عطشانين","نعسانين","كسلانين","زهقانين","غضبانين","خجلانين","حيرانين","كهربجية","شاورمجي","فلافلجي","شبعانين","ملهوفين","مرتاحين","مشغولين","متأخرين","متقدمين","موجودين","مسافرين","معزومين","مرزوقين","محظوظين","مشتاقين","منزعجين","متعودين","مقتنعين","متأكدين","مترددين","محتاجين","مرتبطين","منشغلين","متضررين","مسرورين","مشهورين","مجروحين","مخطوبين","متزوجين","منفصلين","متبرعين","متطوعين","متدربين","مبتعثين","معروفين","مبرمجين","محاسبين","مهندسين","متكيفين","متفهمين","متعصبين","متحفظين","متجولين","منسحبين","منتقلين","منتشرين","منعزلين","منشرحين","منضبطين","منفتحين","منغلقين","منكسرين","منبهرين","منتظمين","مندهشين","مبتسمين","مبتهجين","مبتدئين","محترفين","محتفلين","محتارين","مختلفين","محشورين","مخنوقين","متحمسين","مقهورين","مستعدين","مستورين","ملتزمين","منتبهين","منسجمين","مندمجين","منقسمين","منبطحين","منطلقين","منهزمين","منتصرين","محافظين","متحيزين","متمردين","متعطلين","مغتربين","متطلعين","متفرجين","منتظرين","متذكرين","منفعلين","متعلقين","متوفرين"]
};

const WDL_USED_WORDS_STORAGE_KEY = 'wdl_used_words_v2';
const WDL_COLOR_RANK = { gray: 1, orange: 2, green: 3 };
const WDL_KB_ROWS = [
  ['ذ','ض','ص','ث','ق','ف','غ','ع','ه','خ','ح','ج'],
  ['ش','س','ي','ب','ل','ا','ت','ن','م','ك','ط'],
  ['ENTER','ئ','ء','ؤ','ر','ى','ة','و','ز','ظ','BACK']
];

let wdlMode = 'solo';
let wdlSettings = { duration: 120, length: 5, attempts: 6 };
let wdlSecretWord = '';
let wdlRows = [];
let wdlStatus = 'idle'; // idle | active | finished
let wdlTimeLeft = 0;
let wdlTimerInterval = null;
let wdlCurrentInput = '';
let wdlKeyState = {};
let wdlLastRevealedIndex = -1;
let wdlStreamerUser = '';

// ==================== اختيار الكلمة (بدون أي تكرار) ====================
// تخزين مخصّص للعبة وردل (لا يُشارك مع gwLoadPersistedSet/gwSavePersistedSet
// المستخدمتين بلعبة "اوجد الكلمة" لأنهما تحدّان الحفظ بآخر 200 كلمة فقط —
// حد كان سيسمح بتكرار كلمات قبل أن يستنفد البنك فعلياً، خصوصاً أن بنك وردل
// الآن يتجاوز 200 كلمة لكل تصنيف). هنا كل كلمة "استُخدمت" لطول معيّن تُخزَّن
// (بشكلها بعد gwNormalizeWordForDedup) في مصفوفة خاصة بذلك الطول فقط، بلا أي
// سقف — فما تتكرر كلمة أبداً طالما بقيت كلمات غير مستخدمة بنفس الطول. فقط
// بعد استنفاد بنك الطول بالكامل تبدأ دورة جديدة نظيفة (الاحتمال الوحيد
// المنطقي لبنك محدود الحجم).
function wdlLoadUsedWordsMap() {
  try {
    const raw = localStorage.getItem(WDL_USED_WORDS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) || {}) : {};
  } catch (e) { return {}; }
}

function wdlSaveUsedWordsMap(map) {
  try { localStorage.setItem(WDL_USED_WORDS_STORAGE_KEY, JSON.stringify(map)); } catch (e) {}
}

function wdlPickSecretWord(len) {
  const bank = WORDLE_WORD_BANK[len] || [];
  if (!bank.length) return '';
  const usedMap = wdlLoadUsedWordsMap();
  const usedForLen = new Set(usedMap[len] || []);
  let candidates = bank.filter(w => !usedForLen.has(gwNormalizeWordForDedup(w)));
  if (!candidates.length) {
    usedForLen.clear(); // استُهلك بنك هذا الطول بالكامل بدون أي تكرار — تبدأ دورة جديدة
    candidates = bank;
  }
  const word = candidates[Math.floor(Math.random() * candidates.length)];
  usedForLen.add(gwNormalizeWordForDedup(word));
  usedMap[len] = Array.from(usedForLen);
  wdlSaveUsedWordsMap(usedMap);
  return word;
}

// ==================== شاشة اختيار الوضع ====================
function wdlChooseMode(mode) {
  wdlMode = mode;
  if (mode === 'solo') { wdlOpenSetup(); return; }
  if (typeof homeHasActiveConnection === 'function' && homeHasActiveConnection()) {
    wdlOpenSetup();
  } else {
    if (typeof homeSetQuickConnectResume === 'function') homeSetQuickConnectResume(wdlOpenSetup);
    if (typeof homeOpenQuickConnect === 'function') homeOpenQuickConnect();
  }
}

function wdlModeSelectRefresh() {
  const el = document.getElementById('wdl-mode-conn-status');
  if (!el) return;
  const connected = typeof homeHasActiveConnection === 'function' && homeHasActiveConnection();
  const labels = { tiktok: 'تيك توك', twitch: 'تويتش', kick: 'كيك', youtube: 'يوتيوب' };
  let platform = '';
  try { platform = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || ''; } catch (e) {}
  el.textContent = connected ? ('متصل · ' + (labels[platform] || platform || '')) : 'غير متصل';
  el.classList.toggle('online', connected);
  el.classList.toggle('offline', !connected);
}

// ==================== شاشة الإعدادات ====================
function wdlOpenSetup() {
  wdlSetSetupStatus('', '');
  const sub = document.getElementById('wdl-setup-sub');
  if (sub) sub.textContent = wdlMode === 'streamer' ? 'اضبط إعدادات الجولة قبل بدء البث' : 'اضبط إعدادات الجولة وابدأ اللعب بنفسك';
  show('wordle-setup');
}

function wdlSetSetupStatus(kind, msg) {
  const el = document.getElementById('wdl-setup-status');
  if (!el) return;
  el.className = 'status-msg ' + (kind || '');
  el.textContent = msg || '';
}

function wdlPickChip(btn, group) {
  const row = btn.parentElement;
  Array.prototype.forEach.call(row.children, c => c.classList.remove('active'));
  btn.classList.add('active');
  wdlSettings[group] = parseInt(btn.getAttribute('data-value'), 10);
}

// ==================== بدء الجولة ====================
function wdlStartRound() {
  if (wdlMode === 'streamer' && !(typeof homeHasActiveConnection === 'function' && homeHasActiveConnection())) {
    wdlSetSetupStatus('err', 'اربط بثك أولاً من الصفحة الرئيسية');
    return;
  }
  wdlSetSetupStatus('', '');

  wdlSecretWord = wdlPickSecretWord(wdlSettings.length);
  wdlRows = [];
  wdlKeyState = {};
  wdlCurrentInput = '';
  wdlLastRevealedIndex = -1;
  wdlStatus = 'active';

  show('wordle-game');
  const kb = document.getElementById('wdl-keyboard');

  if (wdlMode === 'solo') {
    if (kb) kb.style.display = 'flex';
    wdlRenderKeyboard();
    document.removeEventListener('keydown', wdlOnPhysicalKey);
    document.addEventListener('keydown', wdlOnPhysicalKey);
  } else {
    if (kb) kb.style.display = 'none';
    try { wdlStreamerUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || ''; } catch (e) { wdlStreamerUser = ''; }
    let platform = '';
    try { platform = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || ''; } catch (e) {}
    if (typeof gamePlatform === 'object') gamePlatform['wordle'] = platform || gamePlatform['wordle'] || '';
    if (typeof ownerRegisterActiveStreamer === 'function') ownerRegisterActiveStreamer('wordle', wdlStreamerUser, gamePlatform['wordle'], 'وردل');
    if (typeof contestNoteActivity === 'function') contestNoteActivity();
    if (typeof contestNoteRoundStarted === 'function') contestNoteRoundStarted('wordle');
    homeRegisterGameListener('wordle', wdlHandleEvent);
  }

  wdlRenderBoard();
  wdlBeginTimer();
}

// ==================== المؤقّت ====================
function wdlFormatTime(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

function wdlUpdateTimerUI() {
  const el = document.getElementById('wdl-timer');
  if (el) {
    el.textContent = wdlFormatTime(Math.max(wdlTimeLeft, 0));
    el.classList.toggle('danger', wdlTimeLeft <= 10);
  }
  const info = document.getElementById('wdl-attempts-info');
  if (info) info.textContent = 'المحاولات: ' + wdlRows.length + '/' + wdlSettings.attempts;
}

function wdlBeginTimer() {
  wdlTimeLeft = wdlSettings.duration;
  wdlUpdateTimerUI();
  if (wdlTimerInterval) clearInterval(wdlTimerInterval);
  wdlTimerInterval = setInterval(() => {
    wdlTimeLeft--;
    wdlUpdateTimerUI();
    if (wdlTimeLeft <= 0) {
      clearInterval(wdlTimerInterval);
      wdlTimerInterval = null;
      if (wdlStatus === 'active') wdlEndRound('timeout', null);
    }
  }, 1000);
}

// ==================== اللوحة ====================
function wdlRenderBoard() {
  const board = document.getElementById('wdl-board');
  if (!board) return;
  let html = '';
  for (let i = 0; i < wdlSettings.attempts; i++) {
    if (wdlRows[i]) {
      html += wdlBuildFilledRowHtml(wdlRows[i], i === wdlLastRevealedIndex);
    } else if (wdlMode === 'solo' && wdlStatus === 'active' && i === wdlRows.length) {
      html += wdlBuildCurrentInputRowHtml();
    } else {
      html += wdlBuildEmptyRowHtml();
    }
  }
  board.innerHTML = html;
  board.scrollTop = board.scrollHeight;
}

function wdlBuildEmptyRowHtml() {
  let boxes = '';
  for (let j = 0; j < wdlSettings.length; j++) boxes += '<div class="wdl-box"></div>';
  const userSlot = wdlMode === 'streamer' ? '<div class="wdl-row-user"></div>' : '';
  return '<div class="wdl-row wdl-row-empty' + (wdlMode === 'solo' ? ' wdl-row-solo' : '') + '">' + userSlot +
    '<div class="wdl-row-letters">' + boxes + '</div></div>';
}

function wdlBuildCurrentInputRowHtml() {
  const chars = Array.from(wdlCurrentInput);
  let boxes = '';
  for (let j = 0; j < wdlSettings.length; j++) {
    const ch = chars[j] || '';
    boxes += '<div class="wdl-box' + (ch ? ' wdl-box-filled' : '') + '">' + esc(ch) + '</div>';
  }
  return '<div class="wdl-row wdl-row-solo wdl-row-current"><div class="wdl-row-letters">' + boxes + '</div></div>';
}

function wdlBuildFilledRowHtml(row, animate) {
  const chars = Array.from(row.text);
  const boxes = chars.map((ch, i) => {
    const delay = animate ? (' style="animation-delay:' + (i * 90) + 'ms"') : '';
    const animCls = animate ? ' wdl-box-anim' : '';
    return '<div class="wdl-box ' + row.colors[i] + animCls + '"' + delay + '>' + esc(ch) + '</div>';
  }).join('');

  let userHtml = '';
  if (wdlMode === 'streamer') {
    if (row.user) {
      const nameRaw = row.user.nickname || row.user.uniqueId || '؟';
      const initial = esc(nameRaw.charAt(0));
      const avatarHtml = row.user.avatar
        ? avatarImgWithFallback(row.user.avatar, 'wdl-row-av', initial, row.user.uniqueId)
        : '<div class="wdl-row-av-fb">' + initial + '</div>';
      userHtml = '<div class="wdl-row-user" title="' + esc(nameRaw) + '">' + avatarHtml +
        '<span class="wdl-row-name">' + esc(nameRaw) + '</span></div>';
    } else {
      userHtml = '<div class="wdl-row-user"></div>';
    }
  }
  return '<div class="wdl-row wdl-row-filled' + (wdlMode === 'solo' ? ' wdl-row-solo' : '') + '">' + userHtml +
    '<div class="wdl-row-letters">' + boxes + '</div></div>';
}

// ==================== إرسال محاولة (مشتركة بين الوضعين) ====================
function wdlSubmitGuess(text, user) {
  if (wdlStatus !== 'active') return;
  if (wdlRows.length >= wdlSettings.attempts) return;
  const colors = checkGuess(text, wdlSecretWord);
  if (!colors) return;

  const row = { text, colors, user: user || null };
  wdlRows.push(row);
  wdlLastRevealedIndex = wdlRows.length - 1;
  wdlUpdateKeyState(text, colors);
  wdlRenderBoard();
  if (wdlMode === 'solo') wdlRenderKeyboard();
  wdlUpdateTimerUI();

  const won = colors.every(c => c === 'green');
  if (won) { wdlEndRound('win', user || null); return; }
  if (wdlRows.length >= wdlSettings.attempts) wdlEndRound('lose', null);
}

// ==================== وضع "فردي": لوحة مفاتيح + كيبورد خارجي ====================
function wdlUpdateKeyState(text, colors) {
  Array.from(text).forEach((ch, i) => {
    const c = colors[i];
    if (!wdlKeyState[ch] || WDL_COLOR_RANK[c] > WDL_COLOR_RANK[wdlKeyState[ch]]) {
      wdlKeyState[ch] = c;
    }
  });
}

function wdlRenderKeyboard() {
  const kb = document.getElementById('wdl-keyboard');
  if (!kb || wdlMode !== 'solo') return;
  kb.innerHTML = WDL_KB_ROWS.map(row => {
    return '<div class="wdl-key-row">' + row.map(k => {
      const label = k === 'ENTER' ? 'إدخال' : (k === 'BACK' ? 'حذف' : k);
      const wide = (k === 'ENTER' || k === 'BACK') ? ' wide' : '';
      const stateClass = (k !== 'ENTER' && k !== 'BACK' && wdlKeyState[k]) ? (' ' + wdlKeyState[k]) : '';
      return '<button type="button" class="wdl-key' + wide + stateClass + '" onclick="wdlKeyPress(\'' + k + '\')">' + esc(label) + '</button>';
    }).join('') + '</div>';
  }).join('');
}

function wdlKeyPress(key) {
  if (wdlMode !== 'solo' || wdlStatus !== 'active') return;
  if (key === 'ENTER') { wdlSubmitCurrentGuess(); return; }
  if (key === 'BACK') {
    const arr = Array.from(wdlCurrentInput);
    arr.pop();
    wdlCurrentInput = arr.join('');
    wdlRenderBoard();
    return;
  }
  if (Array.from(wdlCurrentInput).length >= wdlSettings.length) return;
  wdlCurrentInput += key;
  wdlRenderBoard();
}

function wdlSubmitCurrentGuess() {
  const text = wdlCurrentInput;
  if (Array.from(text).length !== wdlSettings.length) {
    toast('أكمل الكلمة أولاً — ' + wdlSettings.length + ' حروف');
    return;
  }
  wdlCurrentInput = '';
  wdlSubmitGuess(text, null);
}

function wdlOnPhysicalKey(e) {
  if (wdlMode !== 'solo' || wdlStatus !== 'active') return;
  const active = document.querySelector('.page.active');
  if (!active || active.id !== 'pg-wordle-game') return;
  if (e.key === 'Enter') { e.preventDefault(); wdlSubmitCurrentGuess(); return; }
  if (e.key === 'Backspace') { e.preventDefault(); wdlKeyPress('BACK'); return; }
  if (e.key && e.key.length === 1 && /[ء-ي]/.test(e.key)) {
    wdlKeyPress(e.key);
  }
}

// ==================== وضع "ستريمر": قراءة الشات ====================
function wdlHandleEvent(data) {
  if (wdlStatus !== 'active') return;
  const messages = (data && data.messages) || (data && data.type ? [data] : []);
  messages.forEach(msg => {
    if (wdlStatus !== 'active') return;
    const type = msg.type || msg.event;
    if (type !== 'WebcastChatMessage' && type !== 'chat' && type !== 'comment') return;
    const text = (msg.comment || msg.content || (msg.data && msg.data.comment) || '').trim();
    if (!text || /\s/.test(text)) return;
    if (Array.from(text).length !== wdlSettings.length) return;
    const user = extractUser(msg);
    wdlSubmitGuess(text, user);
  });
}

// ==================== نهاية الجولة ====================
function wdlEndRound(result, user) {
  wdlStatus = 'finished';
  if (wdlTimerInterval) { clearInterval(wdlTimerInterval); wdlTimerInterval = null; }
  document.removeEventListener('keydown', wdlOnPhysicalKey);
  if (typeof homeUnregisterGameListener === 'function') homeUnregisterGameListener('wordle');

  const titleEl = document.getElementById('wdl-winner-title');
  const nameEl = document.getElementById('wdl-winner-name');
  const labelEl = document.getElementById('wdl-winner-label');
  const wordEl = document.getElementById('wdl-winner-word');
  const avatarWrap = document.getElementById('wdl-winner-avatar-wrap');

  wordEl.textContent = wdlSecretWord;
  avatarWrap.innerHTML = '';
  nameEl.style.display = 'none';

  if (result === 'win' && user) {
    titleEl.textContent = 'فاز بالجولة';
    nameEl.textContent = user.nickname || user.uniqueId;
    nameEl.style.display = '';
    labelEl.textContent = 'خمّن الكلمة الصحيحة';
    const initial = esc((user.nickname || user.uniqueId || '؟').charAt(0));
    avatarWrap.innerHTML = user.avatar
      ? avatarImgWithFallback(user.avatar, 'w-avatar', initial, user.uniqueId)
      : '<div class="w-avatar-fb">' + initial + '</div>';
    if (typeof recordWin === 'function') recordWin(user, 'وردل', 1);
  } else if (result === 'win') {
    titleEl.textContent = 'أحسنت';
    labelEl.textContent = 'خمّنت الكلمة الصحيحة';
  } else {
    titleEl.textContent = 'انتهت الجولة';
    labelEl.textContent = result === 'timeout' ? 'انتهى الوقت قبل تخمين الكلمة' : 'انتهت كل المحاولات دون تخمين الكلمة';
  }

  show('wordle-winner');
}

function wdlPlayAgain() {
  wdlOpenSetup();
}

// ==================== الخروج ====================
function wdlTeardown() {
  if (wdlTimerInterval) { clearInterval(wdlTimerInterval); wdlTimerInterval = null; }
  if (typeof homeUnregisterGameListener === 'function') homeUnregisterGameListener('wordle');
  document.removeEventListener('keydown', wdlOnPhysicalKey);
  wdlStatus = 'idle';
}

function wdlGoHome() {
  wdlTeardown();
  goHome();
}

// تسجيل اللعبة في محاكي المطوّر الموجود أصلاً — إضافة لا تعديل.
if (typeof TST_GAME_REGISTRY === 'object' && TST_GAME_REGISTRY) {
  TST_GAME_REGISTRY['wordle'] = {
    pageId: 'wordle-game', participantsVar: null, joinFn: null,
    handleFn: 'wdlHandleEvent', name: 'وردل',
  };
}
