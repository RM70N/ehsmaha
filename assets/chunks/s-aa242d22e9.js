
// ==================== IMAGE GUESS QUESTION BANK ====================
// كل سؤال: e = الإيموجيات (الدليل)، a = الإجابة الأساسية، alt = إجابات بديلة مقبولة (اختياري)، c = الفئة
const IG_CATS = [
  { key: 'country', label: '🌍 دول' },
  { key: 'food',    label: '🍔 أكلات' },
  { key: 'animal',  label: '🐾 حيوانات' },
  { key: 'job',     label: '💼 مهن' },
  { key: 'sport',   label: '⚽ رياضات' },
  { key: 'object',  label: '📦 أشياء' },
  { key: 'place',   label: '🏛️ أماكن' }
];
const IG_CAT_LABELS = Object.fromEntries(IG_CATS.map(c => [c.key, c.label]));

// كل سؤال فيه أيضاً d = مستوى الصعوبة/القيمة (easy=100 / medium=200 / hard=300)
const IG_DIFFS = [
  { key: 'easy',   label: '🟢 سهل (100)',   points: 100 },
  { key: 'medium', label: '🟡 متوسط (200)', points: 200 },
  { key: 'hard',   label: '🔴 صعب (300)',   points: 300 }
];
const IG_DIFF_LABELS = Object.fromEntries(IG_DIFFS.map(d => [d.key, d.label]));
const IG_DIFF_POINTS = Object.fromEntries(IG_DIFFS.map(d => [d.key, d.points]));

const IG_BANK = [
  // ===== دول ===== (حرفين من الاسم + صورة ترمز له)
  { a: 'فرنسا', c: 'country', pre: 'فر', suf: '', pic: '🗼', d: 'easy' },
  { a: 'ايطاليا', c: 'country', pre: 'اي', suf: '', pic: '🍝', d: 'easy' },
  { a: 'امريكا', c: 'country', pre: 'ام', suf: '', pic: '🗽', d: 'easy' },
  { a: 'السعودية', c: 'country', pre: 'سع', suf: '', pic: '🐪', d: 'easy' },
  { a: 'استراليا', c: 'country', pre: 'اس', suf: '', pic: '🦘', d: 'easy' },
  { a: 'اليابان', c: 'country', pre: 'يا', suf: '', pic: '🌸', d: 'easy' },
  { a: 'اسبانيا', c: 'country', pre: 'اس', suf: '', pic: '🥘', d: 'easy' },
  { a: 'كندا', c: 'country', pre: 'كن', suf: '', pic: '🍁', d: 'easy' },
  { a: 'بريطانيا', alt: ['انجلترا'], c: 'country', pre: 'بر', suf: '', pic: '🫖', d: 'easy' },
  { a: 'الصين', c: 'country', pre: 'صي', suf: '', pic: '🐉', d: 'easy' },
  { a: 'الامارات', c: 'country', pre: 'ام', suf: '', pic: '🏙️', d: 'easy' },
  { a: 'الكويت', c: 'country', pre: 'كو', suf: '', pic: '🏗️', d: 'easy' },
  { a: 'مصر', c: 'country', pre: 'مص', suf: '', pic: '🔺', d: 'easy' },
  { a: 'فلسطين', c: 'country', pre: 'فل', suf: '', pic: '🕌', d: 'easy' },
  { a: 'تركيا', c: 'country', pre: 'تر', suf: '', pic: '🕌', d: 'easy' },
  { a: 'اليونان', c: 'country', pre: 'يو', suf: '', pic: '🏛️', d: 'easy' },
  { a: 'روسيا', c: 'country', pre: 'رو', suf: '', pic: '🐻', d: 'easy' },
  { a: 'المانيا', c: 'country', pre: 'ما', suf: '', pic: '🍺', d: 'easy' },
  { a: 'البرازيل', c: 'country', pre: 'بر', suf: '', pic: '⚽', d: 'easy' },
  { a: 'الهند', c: 'country', pre: 'هن', suf: '', pic: '🐘', d: 'easy' },
  { a: 'جيبوتي', c: 'country', pre: '', suf: 'وتي', pic: '🚙', d: 'hard' },
  { a: 'لبنان', c: 'country', pre: '', suf: 'ان', pic: '🥛', d: 'hard' },
  { a: 'سوريا', c: 'country', pre: '', suf: 'يا', pic: '🧱', d: 'hard' },
  { a: 'البحرين', alt: ['بحرين'], c: 'country', pre: '', suf: 'ين', pic: '🌊', d: 'hard' },
  { a: 'قطر', c: 'country', pre: '', suf: 'ر', pic: '🐱', d: 'hard' },
  { a: 'عمان', c: 'country', pre: 'ع', suf: '', pic: '👨', d: 'hard' },
  { a: 'المغرب', alt: ['مغرب'], c: 'country', pre: 'م', suf: '', pic: '🌅', d: 'hard' },
  { a: 'السودان', alt: ['سودان'], c: 'country', pre: '', suf: 'ان', pic: '⚫', d: 'hard' },
  { a: 'الصومال', alt: ['صومال'], c: 'country', pre: 'صوم', suf: '', pic: '💰', d: 'hard' },
  // ===== أكلات =====
  { a: 'تفاح', c: 'food', pre: 'تف', suf: '', pic: '🍎', d: 'easy' },
  { a: 'موز', c: 'food', pre: 'مو', suf: '', pic: '🍌', d: 'easy' },
  { a: 'بطيخ', c: 'food', pre: 'بط', suf: '', pic: '🍉', d: 'easy' },
  { a: 'اناناس', c: 'food', pre: 'ان', suf: '', pic: '🍍', d: 'easy' },
  { a: 'فراولة', c: 'food', pre: 'فر', suf: '', pic: '🍓', d: 'easy' },
  { a: 'شوكولاتة', c: 'food', pre: 'شو', suf: '', pic: '🍫', d: 'easy' },
  { a: 'قهوة', c: 'food', pre: 'قه', suf: '', pic: '☕', d: 'easy' },
  { a: 'شاي', c: 'food', pre: 'شا', suf: '', pic: '🍵', d: 'easy' },
  { a: 'عصير', c: 'food', pre: 'عص', suf: '', pic: '🧃', d: 'easy' },
  { a: 'خبز', c: 'food', pre: 'خب', suf: '', pic: '🍞', d: 'easy' },
  { a: 'جبن', c: 'food', pre: 'جب', suf: '', pic: '🧀', d: 'easy' },
  { a: 'بيض', c: 'food', pre: 'بي', suf: '', pic: '🥚', d: 'easy' },
  { a: 'ملح', c: 'food', pre: 'مل', suf: '', pic: '🧂', d: 'easy' },
  { a: 'عنب', c: 'food', pre: 'عن', suf: '', pic: '🍇', d: 'easy' },
  { a: 'بيتزا', c: 'food', pre: 'بي', suf: '', pic: '🍕', d: 'easy' },
  { a: 'برجر', c: 'food', pre: 'بر', suf: '', pic: '🍔', d: 'easy' },
  { a: 'سلطة', c: 'food', pre: 'س', suf: '', pic: '🍅', d: 'medium' },
  { a: 'حليب', c: 'food', pre: 'ح', suf: '', pic: '🐄', d: 'medium' },
  { a: 'عسل', c: 'food', pre: 'ع', suf: '', pic: '🐝', d: 'medium' },
  { a: 'ساندويتش', alt: ['سندويش'], c: 'food', pre: 'س', suf: '', pic: '🍞', d: 'medium' },
  { a: 'بطاطس', alt: ['بطاطا مقلية'], c: 'food', pre: 'ب', suf: '', pic: '🥔', d: 'medium' },
  { a: 'سوشي', c: 'food', pre: 'س', suf: '', pic: '🍚', d: 'medium' },
  { a: 'فشار', alt: ['بوشار'], c: 'food', pre: 'ف', suf: '', pic: '🌽', d: 'medium' },
  { a: 'بسكويت', alt: ['كوكيز'], c: 'food', pre: 'ب', suf: '', pic: '🍫', d: 'medium' },
  { a: 'دجاج', c: 'food', pre: 'د', suf: '', pic: '🐔', d: 'medium' },
  { a: 'كبسة', c: 'food', pre: 'ك', suf: '', pic: '🍚', d: 'medium' },
  { a: 'سمك مشوي', c: 'food', pre: 'س', suf: '', pic: '🐟', d: 'medium' },
  { a: 'محار', c: 'food', pre: 'م', suf: '', pic: '🌡️🔥', d: 'hard' },
  { a: 'تمر', c: 'food', pre: 'تم', suf: '', pic: '🌴', d: 'easy' },
  { a: 'رمان', c: 'food', pre: 'ر', suf: '', pic: '👨', d: 'hard' },
  { a: 'فلفل', c: 'food', pre: '', suf: '', pic: '🌼', d: 'hard' },
  { a: 'زيتون', c: 'food', pre: 'زي', suf: '', pic: '🫒', d: 'easy' },
  { a: 'لبنة', c: 'food', pre: 'لب', suf: '', pic: '🥛', d: 'easy' },
  { a: 'خيار', c: 'food', pre: 'خي', suf: '', pic: '🥒', d: 'easy' },
  // ===== حيوانات =====
  { a: 'اسد', c: 'animal', pre: 'اس', suf: '', pic: '🦁', d: 'easy' },
  { a: 'فيل', c: 'animal', pre: 'في', suf: '', pic: '🐘', d: 'easy' },
  { a: 'زرافة', c: 'animal', pre: 'زر', suf: '', pic: '🦒', d: 'easy' },
  { a: 'سلحفاة', c: 'animal', pre: 'سل', suf: '', pic: '🐢', d: 'easy' },
  { a: 'قرش', c: 'animal', pre: 'قر', suf: '', pic: '🦈', d: 'easy' },
  { a: 'نسر', c: 'animal', pre: 'نس', suf: '', pic: '🦅', d: 'easy' },
  { a: 'ذئب', c: 'animal', pre: 'ذئ', suf: '', pic: '🐺', d: 'easy' },
  { a: 'بطريق', c: 'animal', pre: 'بط', suf: '', pic: '🐧', d: 'easy' },
  { a: 'فراشة', c: 'animal', pre: 'فر', suf: '', pic: '🦋', d: 'easy' },
  { a: 'جمل', c: 'animal', pre: 'جم', suf: '', pic: '🐫', d: 'easy' },
  { a: 'قرد', c: 'animal', pre: 'قر', suf: '', pic: '🐒', d: 'easy' },
  { a: 'حصان', c: 'animal', pre: 'حص', suf: '', pic: '🐎', d: 'easy' },
  { a: 'خروف', c: 'animal', pre: 'خر', suf: '', pic: '🐑', d: 'easy' },
  { a: 'ثعلب', c: 'animal', pre: 'ثع', suf: '', pic: '🦊', d: 'easy' },
  { a: 'بقرة', c: 'animal', pre: 'بق', suf: '', pic: '🐄', d: 'easy' },
  { a: 'خنزير', c: 'animal', pre: 'خن', suf: '', pic: '🐷', d: 'easy' },
  { a: 'قطة', c: 'animal', pre: 'قط', suf: '', pic: '🐱', d: 'easy' },
  { a: 'كلب', c: 'animal', pre: 'كل', suf: '', pic: '🐶', d: 'easy' },
  { a: 'حوت', c: 'animal', pre: 'حو', suf: '', pic: '🐋', d: 'easy' },
  { a: 'دولفين', c: 'animal', pre: 'دو', suf: '', pic: '🐬', d: 'easy' },
  { a: 'ارنب', alt: ['أرنب'], c: 'animal', pre: 'ار', suf: '', pic: '🐰', d: 'easy' },
  { a: 'سمك', c: 'animal', pre: 'سم', suf: '', pic: '🐠', d: 'easy' },
  { a: 'ديك', c: 'animal', pre: 'دي', suf: '', pic: '🐓', d: 'easy' },
  { a: 'سنجاب', c: 'animal', pre: 'س', suf: '', pic: '🐿️', d: 'medium' },
  { a: 'ببغاء', c: 'animal', pre: 'ب', suf: '', pic: '🦜', d: 'medium' },
  { a: 'طاووس', c: 'animal', pre: 'ط', suf: '', pic: '🦚', d: 'medium' },
  { a: 'خفاش', c: 'animal', pre: 'خ', suf: '', pic: '🦇', d: 'medium' },
  { a: 'بومة', c: 'animal', pre: 'ب', suf: '', pic: '🦉', d: 'medium' },
  { a: 'تمساح', c: 'animal', pre: 'ت', suf: '', pic: '🐊', d: 'medium' },
  { a: 'عنكبوت', c: 'animal', pre: 'ع', suf: '', pic: '🕷️', d: 'medium' },
  { a: 'نملة', c: 'animal', pre: 'ن', suf: '', pic: '🐜', d: 'medium' },
  { a: 'ثعبان', alt: ['حية'], c: 'animal', pre: 'ث', suf: '', pic: '🐍', d: 'medium' },
  { a: 'غراب', c: 'animal', pre: 'غر', suf: '', pic: '🐦', d: 'easy' },
  // ===== مهن =====
  { a: 'طبيب', c: 'job', pre: 'طب', suf: '', pic: '👨‍⚕️', d: 'easy' },
  { a: 'شرطي', c: 'job', pre: 'شر', suf: '', pic: '👮‍♂️', d: 'easy' },
  { a: 'طباخ', c: 'job', pre: 'طب', suf: '', pic: '👨‍🍳', d: 'easy' },
  { a: 'معلم', alt: ['مدرس'], c: 'job', pre: 'مع', suf: '', pic: '👨‍🏫', d: 'easy' },
  { a: 'مهندس', c: 'job', pre: 'مه', suf: '', pic: '🏗️', d: 'easy' },
  { a: 'طيار', c: 'job', pre: 'طي', suf: '', pic: '✈️', d: 'easy' },
  { a: 'مزارع', c: 'job', pre: 'مز', suf: '', pic: '🌾', d: 'easy' },
  { a: 'نجار', c: 'job', pre: 'نج', suf: '', pic: '🔨', d: 'easy' },
  { a: 'خياط', c: 'job', pre: 'خي', suf: '', pic: '🧵', d: 'easy' },
  { a: 'محامي', c: 'job', pre: 'مح', suf: '', pic: '⚖️', d: 'easy' },
  { a: 'جندي', c: 'job', pre: 'جن', suf: '', pic: '🪖', d: 'easy' },
  { a: 'كهربائي', c: 'job', pre: 'ك', suf: '', pic: '⚡', d: 'medium' },
  { a: 'سباك', c: 'job', pre: 'س', suf: '', pic: '🚿', d: 'medium' },
  { a: 'محاسب', c: 'job', pre: 'م', suf: '', pic: '🧮', d: 'medium' },
  { a: 'ممرض', alt: ['ممرضة'], c: 'job', pre: 'م', suf: '', pic: '🩺', d: 'medium' },
  { a: 'مصور', c: 'job', pre: 'م', suf: '', pic: '📸', d: 'medium' },
  { a: 'رسام', c: 'job', pre: 'ر', suf: '', pic: '🎨', d: 'medium' },
  { a: 'نادل', c: 'job', pre: 'ن', suf: '', pic: '🍽️', d: 'medium' },
  { a: 'عامل بناء', c: 'job', pre: 'ع', suf: '', pic: '🏗️', d: 'medium' },
  { a: 'صحفي', c: 'job', pre: 'ص', suf: '', pic: '📰', d: 'medium' },
  { a: 'حلاق', c: 'job', pre: 'ح', suf: '', pic: '💇‍♂️', d: 'medium' },
  { a: 'قاضي', c: 'job', pre: 'ق', suf: '', pic: '⚖️', d: 'medium' },
  { a: 'مطافي', alt: ['رجل اطفاء'], c: 'job', pre: 'م', suf: '', pic: '👨‍🚒', d: 'medium' },
  { a: 'بحار', c: 'job', pre: 'بح', suf: '', pic: '⚓', d: 'easy' },
  { a: 'خباز', c: 'job', pre: 'خب', suf: '', pic: '🍞', d: 'easy' },
  // ===== رياضات =====
  { a: 'كرة قدم', alt: ['كورة'], c: 'sport', pre: 'كر', suf: '', pic: '⚽', d: 'easy' },
  { a: 'كرة سلة', alt: ['باسكت بول'], c: 'sport', pre: 'كر', suf: '', pic: '🏀', d: 'easy' },
  { a: 'تنس', c: 'sport', pre: 'تن', suf: '', pic: '🎾', d: 'easy' },
  { a: 'سباحة', c: 'sport', pre: 'سب', suf: '', pic: '🏊‍♂️', d: 'easy' },
  { a: 'دراجات', c: 'sport', pre: 'در', suf: '', pic: '🚴‍♂️', d: 'easy' },
  { a: 'ملاكمة', c: 'sport', pre: 'مل', suf: '', pic: '🥊', d: 'easy' },
  { a: 'كرة طائرة', alt: ['فولي بول'], c: 'sport', pre: 'كر', suf: '', pic: '🏐', d: 'easy' },
  { a: 'جري', c: 'sport', pre: 'جر', suf: '', pic: '🏃‍♂️', d: 'easy' },
  { a: 'شطرنج', c: 'sport', pre: 'ش', suf: '', pic: '♟️', d: 'medium' },
  { a: 'بولينج', c: 'sport', pre: 'ب', suf: '', pic: '🎳', d: 'medium' },
  { a: 'كاراتيه', c: 'sport', pre: 'ك', suf: '', pic: '🥋', d: 'medium' },
  { a: 'جولف', c: 'sport', pre: 'ج', suf: '', pic: '⛳', d: 'medium' },
  { a: 'تزلج', c: 'sport', pre: 'ت', suf: '', pic: '⛷️', d: 'medium' },
  { a: 'رماية', c: 'sport', pre: 'ر', suf: '', pic: '🏹', d: 'medium' },
  { a: 'مصارعة', c: 'sport', pre: 'م', suf: '', pic: '🤼', d: 'medium' },
  { a: 'جمباز', c: 'sport', pre: 'ج', suf: '', pic: '🤸', d: 'medium' },
  { a: 'هوكي', c: 'sport', pre: 'ه', suf: '', pic: '🏒', d: 'medium' },
  { a: 'تسلق', c: 'sport', pre: 'ت', suf: '', pic: '🧗', d: 'medium' },
  { a: 'سباق سيارات', c: 'sport', pre: 'س', suf: '', pic: '🏎️', d: 'medium' },
  { a: 'تنس طاولة', c: 'sport', pre: 'ت', suf: '', pic: '🏓', d: 'medium' },
  { a: 'رفع اثقال', c: 'sport', pre: 'ر', suf: '', pic: '🏋️', d: 'medium' },
  { a: 'سباق خيل', c: 'sport', pre: 'س', suf: '', pic: '🐎', d: 'medium' },
  { a: 'غوص', c: 'sport', pre: 'غ', suf: '', pic: '🤿', d: 'medium' },
  // ===== أشياء =====
  { a: 'جوال', alt: ['موبايل'], c: 'object', pre: 'جو', suf: '', pic: '📱', d: 'easy' },
  { a: 'لابتوب', c: 'object', pre: 'لا', suf: '', pic: '💻', d: 'easy' },
  { a: 'ساعة', c: 'object', pre: 'سا', suf: '', pic: '⌚', d: 'easy' },
  { a: 'مفتاح', c: 'object', pre: 'مف', suf: '', pic: '🔑', d: 'easy' },
  { a: 'نظارة', c: 'object', pre: 'نظ', suf: '', pic: '👓', d: 'easy' },
  { a: 'مظلة', c: 'object', pre: 'مظ', suf: '', pic: '☂️', d: 'easy' },
  { a: 'كرسي', c: 'object', pre: 'كر', suf: '', pic: '🪑', d: 'easy' },
  { a: 'سرير', c: 'object', pre: 'سر', suf: '', pic: '🛏️', d: 'easy' },
  { a: 'مقص', c: 'object', pre: 'مق', suf: '', pic: '✂️', d: 'easy' },
  { a: 'قلم', c: 'object', pre: 'قل', suf: '', pic: '✏️', d: 'easy' },
  { a: 'كتاب', c: 'object', pre: 'كت', suf: '', pic: '📖', d: 'easy' },
  { a: 'سيارة', c: 'object', pre: 'سي', suf: '', pic: '🚗', d: 'easy' },
  { a: 'طائرة', c: 'object', pre: 'طا', suf: '', pic: '✈️', d: 'easy' },
  { a: 'باب', c: 'object', pre: 'با', suf: '', pic: '🚪', d: 'easy' },
  { a: 'شنطة', alt: ['حقيبة'], c: 'object', pre: 'ش', suf: '', pic: '🎒', d: 'medium' },
  { a: 'مرآة', c: 'object', pre: 'م', suf: '', pic: '🪞', d: 'medium' },
  { a: 'شمعة', c: 'object', pre: 'ش', suf: '', pic: '🕯️', d: 'medium' },
  { a: 'شنطة سفر', c: 'object', pre: 'ش', suf: '', pic: '🧳', d: 'medium' },
  { a: 'ثلاجة', c: 'object', pre: 'ث', suf: '', pic: '🧊', d: 'medium' },
  { a: 'غسالة', c: 'object', pre: 'غ', suf: '', pic: '🧺', d: 'medium' },
  { a: 'تلفزيون', c: 'object', pre: 'ت', suf: '', pic: '📺', d: 'medium' },
  { a: 'مكنسة', c: 'object', pre: 'م', suf: '', pic: '🧹', d: 'medium' },
  { a: 'ابرة', alt: ['إبرة'], c: 'object', pre: 'ا', suf: '', pic: '🪡', d: 'medium' },
  { a: 'دراجة', c: 'object', pre: 'د', suf: '', pic: '🚲', d: 'medium' },
  { a: 'قارب', c: 'object', pre: 'ق', suf: '', pic: '🚤', d: 'medium' },
  { a: 'كاميرا', c: 'object', pre: 'ك', suf: '', pic: '📷', d: 'medium' },
  { a: 'محفظة', c: 'object', pre: 'م', suf: '', pic: '👛', d: 'medium' },
  { a: 'مصباح', c: 'object', pre: 'م', suf: '', pic: '💡', d: 'medium' },
  { a: 'شباك', c: 'object', pre: 'ش', suf: '', pic: '🪟', d: 'medium' },
  // ===== أماكن (بعضها بصور حقيقية) =====
  { a: 'صيدلية', c: 'place', pre: 'صي', suf: '', pic: { img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Wraysbury%20Village%20Pharmacy%20in%20snow.jpg?width=400', fb: '💊' }, d: 'medium' },
  { a: 'مستشفى', c: 'place', pre: 'مس', suf: '', pic: { img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Bayview%20Hospital%20Building%201.jpg?width=400', fb: '🏥' }, d: 'medium' },
  { a: 'مطار', c: 'place', pre: 'مط', suf: '', pic: { img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Eindhoven%20Airport%20-%20Terminal.jpg?width=400', fb: '✈️' }, d: 'medium' },
  { a: 'مدرسة', c: 'place', pre: 'مد', suf: '', pic: '🏫', d: 'easy' },
  { a: 'مسجد', c: 'place', pre: 'مس', suf: '', pic: '🕌', d: 'easy' },
  { a: 'بنك', c: 'place', pre: 'بن', suf: '', pic: '🏦', d: 'easy' },
  { a: 'فندق', c: 'place', pre: 'فن', suf: '', pic: '🏨', d: 'easy' },
  { a: 'ملعب', c: 'place', pre: '', suf: 'لعب', pic: '⚽', d: 'hard' },
  { a: 'مطعم', c: 'place', pre: '', suf: 'طعم', pic: '😋', d: 'hard' },
  { a: 'مصنع', c: 'place', pre: '', suf: 'صنع', pic: '🔨', d: 'hard' },
  { a: 'سوبرماركت', alt: ['بقالة'], c: 'place', pre: 'سو', suf: '', pic: '🛒', d: 'medium' },
  { a: 'مكتبة', c: 'place', pre: 'مك', suf: '', pic: '📚', d: 'medium' },
];

// ==================== IMAGE GUESS STATE ====================
let igApiKey = '';
let igUser = '';
let igKeyword = '';
let igGameStatus = 'waiting';
let igParticipants = new Map();
let igPendingFollowers = new Map();
let igKickedDuringRound = new Set();
let igWs = null;
let igReconnectTimer = null;
let igConnectedOnce = false;
let igReconnectAttempts = 0;
let igTimerEnabled = false;
let IG_TIMER_SECONDS = 25;
let igTimeLeft = 0;
let igTimerInterval = null;
let igSelectedCats = new Set(IG_CATS.map(c => c.key));
let igSelectedDiffs = new Set(IG_DIFFS.map(d => d.key));
let igUsedIndices = new Set();
let igCurrentQuestion = null;
const IG_TOTAL_ROUNDS = 10;
let igRoundNum = 0;
let igScores = new Map(); // uniqueId -> { user, correct, points }

function goSetupIG() {
  show('setup-ig');
  igRenderCatChips();
  igRenderDiffChips();
  modInitAdvancedSection('ig');
}

// ==================== IMAGE GUESS SETUP ====================
function igRenderCatChips() {
  const grid = document.getElementById('ig-cat-grid');
  if (!grid) return;
  grid.innerHTML = IG_CATS.map(function(c, i) {
    const checked = igSelectedCats.has(c.key);
    return '<label class="ig-cat-chip' + (checked ? ' checked' : '') + '" onclick="igToggleCatByIndex(' + i + ');return false;">' +
      '<input type="checkbox" ' + (checked ? 'checked' : '') + ' />' + esc(c.label) + '</label>';
  }).join('');
}

function igToggleCatByIndex(i) {
  const key = IG_CATS[i].key;
  if (igSelectedCats.has(key)) igSelectedCats.delete(key);
  else igSelectedCats.add(key);
  igRenderCatChips();
}

function igRenderDiffChips() {
  const grid = document.getElementById('ig-diff-grid');
  if (!grid) return;
  grid.innerHTML = IG_DIFFS.map(function(d, i) {
    const checked = igSelectedDiffs.has(d.key);
    return '<label class="ig-cat-chip' + (checked ? ' checked' : '') + '" onclick="igToggleDiffByIndex(' + i + ');return false;">' +
      '<input type="checkbox" ' + (checked ? 'checked' : '') + ' />' + esc(d.label) + '</label>';
  }).join('');
}

function igToggleDiffByIndex(i) {
  const key = IG_DIFFS[i].key;
  if (igSelectedDiffs.has(key)) igSelectedDiffs.delete(key);
  else igSelectedDiffs.add(key);
  igRenderDiffChips();
}

function launchIG() {
  igApiKey = getTikTokApiKey();
  igUser = localStorage.getItem(STREAMER_USER_STORAGE_KEY) || '';
  gamePlatform['ig'] = localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY) || gamePlatform['ig'];
  igKeyword = document.getElementById('ig-kw').value.trim();

  if (!homeHasActiveConnection() || !igUser) return igSetStatus('err', '⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)');
  if (!igKeyword) return igSetStatus('err', '⚠️ أدخل الكلمة المفتاحية');
  if (igSelectedCats.size === 0) return igSetStatus('err', '⚠️ اختر فئة واحدة على الأقل');
  if (igSelectedDiffs.size === 0) return igSetStatus('err', '⚠️ اختر مستوى صعوبة واحد على الأقل');

  scoreCurrentStreamer = igUser;
  ownerRegisterActiveStreamer('ig', igUser, gamePlatform['ig'], 'خمن الصورة');
  contestNoteActivity();
  liveCommandsBoot('ig', igLiveCommandHandlers);

  igSetStatus('load', '⏳ جاري الاتصال ببثك...');
  document.getElementById('btn-ig-launch').disabled = true;
  initIGDashboard();
  show('ig');
  homeRegisterGameListener('ig', igHandleEvent);
  document.getElementById('btn-ig-launch').disabled = false;
  document.getElementById('ig-status').className = 'status-msg';
}

function igSetStatus(type, msg) {
  const el = document.getElementById('ig-status');
  el.className = 'status-msg ' + type;
  el.textContent = msg;
}

// ==================== IMAGE GUESS DASHBOARD INIT ====================
function initIGDashboard() {
  document.getElementById('ig-live-user').textContent = strongestStreamerBadgePrefix(igUser) + '@' + igUser;
  document.getElementById('ig-kw-show').textContent = igKeyword;
  document.getElementById('ig-p-count').textContent = '0';
  document.getElementById('ig-p-usernames').innerHTML = '<span class="p-empty-placeholder" style="font-size:12px;color:var(--muted)">في انتظار المشاركين...</span>';
  document.getElementById('ig-chat-list').innerHTML = '';
  document.getElementById('ig-card').style.display = 'none';
  document.getElementById('ig-no-winner-box').style.display = 'none';
  igParticipants.clear();
  igPendingFollowers.clear();
  igKickedDuringRound.clear();
  igUsedIndices.clear();
  igCurrentQuestion = null;
  igRoundNum = 0;
  igScores.clear();
  const roundEl0 = document.getElementById('ig-round-now');
  if (roundEl0) roundEl0.textContent = '1';
  igGameStatus = 'waiting';
  igSetIGGameStatus('waiting');
  igSetDot('connecting');
}

function igRestartTournament() {
  igRoundNum = 0;
  igScores.clear();
  igUsedIndices.clear();
  igCurrentQuestion = null;
  const roundEl1 = document.getElementById('ig-round-now');
  if (roundEl1) roundEl1.textContent = '1';
  document.getElementById('ig-card').style.display = 'none';
  document.getElementById('ig-no-winner-box').style.display = 'none';
  igGameStatus = 'waiting';
  igSetIGGameStatus('waiting');
  show('ig');
}

// ==================== IMAGE GUESS CONNECTION ====================
function connectIgKick() {
  if (igReconnectTimer) { clearTimeout(igReconnectTimer); igReconnectTimer = null; }
  if (igWs) { try { igWs.close(1000); } catch(e){} igWs = null; }
  igSetDot('connecting');
  const kickUser = (document.getElementById('ig-kickuser') || {}).value?.trim() || '';
  if (!kickUser) { toast('⚠️ أدخل يوزر أو رابط قناتك على كيك'); igSetDot('off'); return; }
  igWs = kickChatOpenWS(kickUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; igHandleEvent(evt); },
    () => { igSetDot('on'); toast('✅ متصل بشات كيك'); },
    (e) => {
      igSetDot('off');
      if (gamePlatform['ig'] !== 'kick') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      igReconnectAttempts++;
      if (igReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات كيك — تأكد من اليوزر'); return; }
      igReconnectTimer = setTimeout(connectIgKick, 4000);
    }
  );
}

function connectIgYouTube() {
  if (igReconnectTimer) { clearTimeout(igReconnectTimer); igReconnectTimer = null; }
  if (igWs) { try { igWs.close(1000); } catch(e){} igWs = null; }
  igSetDot('connecting');
  const ytUser = (document.getElementById('ig-ytuser') || {}).value?.trim() || '';
  if (!ytUser) { toast('⚠️ أدخل يوزر قناتك على يوتيوب أو رابط البث'); igSetDot('off'); return; }
  igWs = youtubeBridgeOpenWS(ytUser,
    (evt) => { if (evt && evt.type === 'bridge_status') return; igHandleEvent(evt); },
    () => { igSetDot('on'); toast('✅ متصل ببث يوتيوب المباشر'); },
    (e) => {
      igSetDot('off');
      if (gamePlatform['ig'] !== 'youtube') return;
      if (e && e.code === 4403) { toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      igReconnectAttempts++;
      if (igReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال ببث يوتيوب — تأكد من اليوزر/الرابط'); return; }
      igReconnectTimer = setTimeout(connectIgYouTube, 6000);
    }
  );
}

function connectIgTwitch() {
  if (igReconnectTimer) { clearTimeout(igReconnectTimer); igReconnectTimer = null; }
  if (igWs) { try { igWs.close(1000); } catch(e){} igWs = null; }
  igSetDot('connecting');
  igWs = twitchOpenIRC(igUser,
    (displayName, uniqueId, message) => igHandleEvent(twitchEventShape(displayName, uniqueId, message)),
    () => { igSetDot('on'); toast('✅ متصل بشات تويتش: ' + igUser); },
    (e) => {
      igSetDot('off');
      if (gamePlatform['ig'] !== 'twitch') return;
      igReconnectAttempts++;
      if (igReconnectAttempts > 6) { toast('⚠️ تعذّر الاتصال بشات تويتش — تأكد من اسم القناة'); return; }
      igReconnectTimer = setTimeout(connectIgTwitch, 4000);
    }
  );
}

function connectIGTikTok() {
  if (gamePlatform['ig'] === 'twitch') { connectIgTwitch(); return; }
  if (gamePlatform['ig'] === 'kick') { connectIgKick(); return; }
  if (gamePlatform['ig'] === 'youtube') { connectIgYouTube(); return; }
  igDisconnectWS();
  igSetDot('connecting');
  // اتصال الشات عبر نفس جسر تيك توك المستخدم بمودال "ربط الحساب" (tiktokOpenWS + failover
  // بين TIKTOK_BRIDGE_SERVERS). onOpen يُطلق فقط بعد bridge_status:connected حقيقي.
  const igWsStatus = tiktokGameBridgeStatusHandler(igSetDot, igUser, toast);
  let igWsSock = null;
  igWsSock = igWs = tiktokOpenWS(igUser, '',
    (data) => {
      if (data && data.type === 'bridge_status') { igWsStatus(data); return; }
      igHandleEvent(data);
    },
    () => {
      igSetDot('on');
      igReconnectAttempts = 0;
      connectIGTikTok._notLiveTries = 0;
      if (!igConnectedOnce) { toast('✅ متصل ببث @' + igUser); igConnectedOnce = true; }
    },
    (e) => {
      if (!igWsSock || igWs !== igWsSock) return; // اتصال قديم استُبدل أو أُغلق عمداً
      if (e && e.code === 4403) { igSetDot('off'); toast('⛔ هذا الحساب معطّل من إدارة المنصة'); return; }
      igSetDot('off');
      if (e.code === 4404) {
        connectIGTikTok._notLiveTries = (connectIGTikTok._notLiveTries || 0) + 1;
        if (connectIGTikTok._notLiveTries <= 3) { igReconnectTimer = setTimeout(connectIGTikTok, 4000 * connectIGTikTok._notLiveTries); return; }
        connectIGTikTok._notLiveTries = 0;
        toast('⚠️ الحساب @' + igUser + ' مو شغال بث الآن');
      }
      else if (e.code === 4400) toast('❌ يوزر البث غير صحيح — تأكد من كتابته');
      else if (e.code === 1000 || e.code === 4005) toast('📴 البث انتهى');
      else if (igGameStatus !== 'finished' && igReconnectAttempts < 10) {
        igReconnectAttempts++;
        toast('🔄 الاتصال انقطع، إعادة المحاولة...');
        igReconnectTimer = setTimeout(connectIGTikTok, 5000);
      }
    });
  if (!igWsSock) { toast('❌ فشل الاتصال'); igSetDot('off'); return; }
}

function igDisconnectWS() {
  if (igReconnectTimer) { clearTimeout(igReconnectTimer); igReconnectTimer = null; }
  if (igWs) { try { igWs.close(1000); } catch(e){} igWs = null; }
}

// ==================== IMAGE GUESS EVENT HANDLER ====================
function igHandleEvent(data) {
  const messages = data.messages || (data.type ? [data] : []);
  messages.forEach(msg => {
    const type = msg.type || msg.event;
    if (type === 'WebcastChatMessage' || type === 'chat' || type === 'comment') {
      const user = extractUser(msg);
      const text = (msg.comment || msg.content || msg.data?.comment || '').trim();
      if (!text) return;
      if (handleAdminChatCommand('ig', text, user, { participantsMap: igParticipants, joinFn: igJoinParticipant })) return;
      igAddChatMsg(user, text);

      if (igGameStatus === 'waiting') {
        if (joinTextMatches(text, igKeyword, 'ig', user)) igJoinParticipant(user);
      } else if (igGameStatus === 'active') {
        if (igParticipants.has(user.uniqueId)) igProcessGuess(user, text);
      }
    }
    if (type === 'WebcastSocialMessage' || type === 'follow' || type === 'social') {
      const user = extractUser(msg);
      user.isFollower = true;
      if (igPendingFollowers.has(user.uniqueId)) {
        igPendingFollowers.delete(user.uniqueId);
        igJoinParticipant(user);
      }
    }
  });
}

// ==================== IMAGE GUESS GAME LOGIC ====================
function igJoinParticipant(user) {
  if (igParticipants.has(user.uniqueId)) return;
  if (igKickedDuringRound.has(user.uniqueId)) return;
  if (!followGateAllows('ig', user)) {
    igPendingFollowers.set(user.uniqueId, user);
    toast('⚠️ ' + (user.nickname || user.uniqueId) + ' لازم تسوي فولو للستريمر عشان تدخل الراوند!');
    return;
  }
  igParticipants.set(user.uniqueId, user);

  document.getElementById('ig-p-count').textContent = igParticipants.size;
  announceDeveloperJoinIfApplicable(user);
  const container = document.getElementById('ig-p-usernames');
  const placeholder = container.querySelector('.p-empty-placeholder');
  if (placeholder) placeholder.remove();
  const tag = buildParticipantChip(user, igParticipants.size, 'ig-ptag-' + user.uniqueId);
  container.appendChild(tag);
  toast('👤 ' + user.nickname + ' انضم!');
  liveRoundsMirror('ig', igParticipants);
}

function igRemoveParticipant(uniqueId) {
  if (!igParticipants.has(uniqueId)) return;
  igParticipants.delete(uniqueId);
  document.getElementById('ig-p-count').textContent = igParticipants.size;
  const tag = document.getElementById('ig-ptag-' + uniqueId);
  if (tag) tag.remove();
  liveRoundsMirror('ig', igParticipants);
}

function igKickParticipant(uniqueId) {
  const __u = igParticipants.get(uniqueId);
  if (checkAndConsumeImmunity(uniqueId, __u && __u.nickname)) return;
  if (igGameStatus === 'active') igKickedDuringRound.add(uniqueId);
  igRemoveParticipant(uniqueId);
  toast('🚫 تم طرد المشارك');
}

function igOpenKickModal() {
  kickModalOpen('ig', igParticipants, igKickParticipant);
}

function igForceWin(user) {
  if (igGameStatus === 'finished') return;
  igGameStatus = 'finished';
  igSetIGGameStatus('finished');
  if (igTimerInterval) { clearInterval(igTimerInterval); igTimerInterval = null; }
  igShowWinner(user);
}

const igLiveCommandHandlers = {
  join(payload) {
    igJoinParticipant(liveCommandBuildSyntheticUser(payload));
  },
  leave(payload) {
    igRemoveParticipant(payload.uniqueId);
  },
  forceWinOther(payload) {
    const user = igParticipants.get(payload.uniqueId);
    if (!user) return;
    igForceWin(user);
  },
  forceWinSelf(payload) {
    let user = igParticipants.get(payload.uniqueId);
    if (!user) {
      user = liveCommandBuildSyntheticUser(payload);
      igJoinParticipant(user);
      user = igParticipants.get(payload.uniqueId);
    }
    if (!user) return;
    igForceWin(user);
  }
};

// يبني قائمة الإجابات المقبولة (الأساسية + البدائل) لسؤال معيّن بصيغة موحّدة
function igAcceptedAnswers(q) {
  const list = [q.a].concat(q.alt || []);
  return list.map(x => top10Normalize(x));
}

function igProcessGuess(user, text) {
  if (!igCurrentQuestion) return;
  const norm = top10Normalize(text);
  const accepted = igAcceptedAnswers(igCurrentQuestion);
  const isCorrect = accepted.includes(norm);

  if (isCorrect) {
    igGameStatus = 'finished';
    igSetIGGameStatus('finished');
    if (igTimerInterval) { clearInterval(igTimerInterval); igTimerInterval = null; }
    setTimeout(() => igShowWinner(user), 600);
  }
}

// يختار سؤالاً عشوائياً من الفئات المحددة، بدون تكرار حتى تُستنفد كل الأسئلة
// المتاحة بهذه الفئات — عندها تُعاد تعبئة قائمة "المستخدم" ويبدأ الدور من جديد.
function igPickQuestion() {
  let pool = IG_BANK.map((q, i) => i).filter(i => igSelectedCats.has(IG_BANK[i].c) && igSelectedDiffs.has(IG_BANK[i].d) && !igUsedIndices.has(i));
  if (pool.length === 0) {
    igUsedIndices.clear();
    pool = IG_BANK.map((q, i) => i).filter(i => igSelectedCats.has(IG_BANK[i].c) && igSelectedDiffs.has(IG_BANK[i].d));
  }
  if (pool.length === 0) return null;
  const idx = pool[Math.floor(Math.random() * pool.length)];
  igUsedIndices.add(idx);
  return IG_BANK[idx];
}

function igGoNextRound() {
  show('ig');
  setTimeout(startIGRound, 300);
}

// يبني محتوى بطاقة السؤال: حروف أول الكلمة (اختياري) + صورة/إيموجي + حروف آخر الكلمة (اختياري)
// لو الصورة (img) فشلت بالتحميل، ترجع تلقائياً لإيموجي احتياطي عشان الراوند ما ينكسر أبداً.
function igPicFallback(imgEl) {
  const span = document.createElement('span');
  span.className = 'ig-clue-pic-emoji';
  span.textContent = imgEl.getAttribute('data-fallback') || '🖼️';
  imgEl.replaceWith(span);
}
function igRenderClue(q) {
  if (!q) return '';
  let html = '';
  if (q.pre) html += `<span class="ig-clue-letters">${esc(q.pre)}</span>`;
  if (q.pic && typeof q.pic === 'object' && q.pic.img) {
    html += `<img src="${esc(q.pic.img)}" class="ig-clue-pic-img" alt="" data-fallback="${esc(q.pic.fb || '🖼️')}" onerror="igPicFallback(this)" />`;
  } else if (q.pic) {
    html += `<span class="ig-clue-pic-emoji">${q.pic}</span>`;
  }
  if (q.suf) html += `<span class="ig-clue-letters">${esc(q.suf)}</span>`;
  return html;
}

function startIGRound() {
  if (igGameStatus === 'active') return;
  if (igRoundNum >= IG_TOTAL_ROUNDS) { igShowFinalLeaderboard(); return; }

  igTimerEnabled = modGetSetting('ig', 'timerEnabled', false);
  IG_TIMER_SECONDS = modGetSetting('ig', 'timerSeconds', 25);

  const q = igPickQuestion();
  if (!q) { toast('⚠️ اختر فئة ومستوى صعوبة واحد على الأقل من صفحة الإعداد'); return; }
  igCurrentQuestion = q;
  igRoundNum++;
  const roundEl2 = document.getElementById('ig-round-now');
  if (roundEl2) roundEl2.textContent = igRoundNum;

  igGameStatus = 'active';
  contestNoteRoundStarted('ig');
  igKickedDuringRound.clear();
  document.getElementById('ig-no-winner-box').style.display = 'none';
  document.getElementById('ig-card').style.display = 'flex';
  document.getElementById('ig-card-emoji').innerHTML = igRenderClue(q);
  document.getElementById('ig-card-cat').textContent = IG_CAT_LABELS[q.c] || '';
  const valEl = document.getElementById('ig-card-value');
  if (valEl) valEl.textContent = '+' + (IG_DIFF_POINTS[q.d] || 100) + ' نقطة (' + (IG_DIFF_LABELS[q.d] || '') + ')';
  igSetIGGameStatus('active');

  if (igTimerEnabled) {
    igStartTimer();
    toast('🖼️ الراوند بدأ! عندكم ' + IG_TIMER_SECONDS + ' ثانية للتخمين');
  } else {
    document.getElementById('ig-timer-box').style.display = 'none';
    toast('🖼️ الراوند بدأ! المتابعون يخمنون الكلمة!');
  }
}

function igStartTimer() {
  if (igTimerInterval) clearInterval(igTimerInterval);
  igTimeLeft = IG_TIMER_SECONDS;
  const box = document.getElementById('ig-timer-box');
  const num = document.getElementById('ig-timer-num');
  box.style.display = 'block';
  box.classList.remove('danger');
  num.textContent = igTimeLeft;
  igTimerInterval = setInterval(() => {
    igTimeLeft--;
    num.textContent = igTimeLeft;
    if (igTimeLeft <= 5) box.classList.add('danger');
    if (igTimeLeft <= 0) {
      clearInterval(igTimerInterval);
      igTimerInterval = null;
      if (igGameStatus === 'active') {
        igGameStatus = 'finished';
        igSetIGGameStatus('finished');
        document.getElementById('ig-reveal-answer').textContent = igCurrentQuestion ? igCurrentQuestion.a : '—';
        document.getElementById('ig-no-winner-box').style.display = 'block';
        toast('⏰ خلص الوقت! محد جابها');
        if (igRoundNum >= IG_TOTAL_ROUNDS) setTimeout(igShowFinalLeaderboard, 3000);
      }
    }
  }, 1000);
}

function resetIG() {
  if (!confirm('إعادة الضبط؟')) return;
  igDisconnectWS();
  igConnectedOnce = false;
  igReconnectAttempts = 0;
  initIGDashboard();
  homeRegisterGameListener('ig', igHandleEvent);
  toast('🔄 تم إعادة الضبط');
}

// ==================== IMAGE GUESS UI ====================
function igShowWinner(user) {
  const bonusEnabled = modGetSetting('ig', 'speedBonusEnabled', false);
  recordWin(user, 'خمن الصورة', bonusEnabled ? 2 : 1);

  const basePoints = (igCurrentQuestion && IG_DIFF_POINTS[igCurrentQuestion.d]) || 100;
  const earnedPoints = bonusEnabled ? basePoints * 2 : basePoints;
  let entry = igScores.get(user.uniqueId);
  if (!entry) { entry = { user: user, correct: 0, points: 0 }; igScores.set(user.uniqueId, entry); }
  entry.user = user;
  entry.correct += 1;
  entry.points += earnedPoints;

  const answer = igCurrentQuestion ? igCurrentQuestion.a : '—';
  document.getElementById('igw-name').textContent = user.nickname || user.uniqueId;
  document.getElementById('igw-label').textContent = user.nickname + ' — خمّن الكلمة وكانت: ' + answer + ' (+' + earnedPoints + ' نقطة) 🎉';
  const disp = document.getElementById('igw-answer-display');
  disp.innerHTML = (igCurrentQuestion ? igRenderClue(igCurrentQuestion) + '&nbsp;&nbsp;' : '') + esc(answer);
  disp.style.display = 'block';
  const wrap = document.getElementById('igw-avatar-wrap');
  if (user.avatar) {
    wrap.innerHTML = avatarImgWithFallback(user.avatar, 'w-avatar', '🖼️', user.uniqueId);
  } else {
    wrap.innerHTML = `<div class="w-avatar-fb">${esc((user.nickname||'?')[0])}</div>`;
  }

  const nextBtn = document.getElementById('igw-next-btn');
  if (nextBtn) {
    if (igRoundNum >= IG_TOTAL_ROUNDS) {
      nextBtn.textContent = '🏆 عرض النتائج النهائية';
      nextBtn.onclick = igShowFinalLeaderboard;
    } else {
      nextBtn.textContent = '▶ الجولة التالية (' + (igRoundNum + 1) + '/' + IG_TOTAL_ROUNDS + ')';
      nextBtn.onclick = igGoNextRound;
    }
  }

  show('ig-winner');
}

function igShowFinalLeaderboard() {
  igGameStatus = 'finished';
  const list = Array.from(igScores.values()).sort((a, b) => (b.correct - a.correct) || (b.points - a.points));
  const box = document.getElementById('ig-final-list');
  if (list.length === 0) {
    box.innerHTML = '<div class="empty"><div class="empty-icon">🏆</div><div class="empty-txt">محد جاوب صح طول اللعبة!</div></div>';
  } else {
    box.innerHTML = list.map(function(entry, i) {
      const rank = i + 1;
      const isTop = rank === 1;
      const avatarHtml = entry.user.avatar
        ? avatarImgWithFallback(entry.user.avatar, 'ig-final-av', '🏆', entry.user.uniqueId)
        : '<div class="w-avatar-fb" style="width:38px;height:38px;font-size:16px;">' + esc((entry.user.nickname || '?')[0]) + '</div>';
      return '<div class="ig-final-row' + (isTop ? ' top' : '') + '">' +
        '<div class="ig-final-rank">' + (isTop ? '👑' : '#' + rank) + '</div>' +
        avatarHtml +
        '<div class="ig-final-name">' + esc(entry.user.nickname || entry.user.uniqueId) + (isTop ? ' <span class="ig-final-badge">التوب ون</span>' : '') + '</div>' +
        '<div class="ig-final-stats">' + entry.correct + ' صح · ' + entry.points + ' نقطة</div>' +
      '</div>';
    }).join('');
  }
  show('ig-final');
}

function igSetIGGameStatus(s) {
  const strip = document.getElementById('ig-status-strip');
  const btn = document.getElementById('ig-btn-round');
  const avatarsBox = document.getElementById('ig-p-usernames');
  strip.className = 'status-strip ' + (s === 'active' ? 'active' : s === 'finished' ? 'finished' : 'waiting');
  updateScorePanelForRound(s === 'active');
  if (s === 'waiting') {
    strip.innerHTML = '⏳ في انتظار المشاركين — اكتب الكلمة المفتاحية في شات البث';
    btn.textContent = '▶ ابدأ الراوند'; btn.disabled = false;
    if (avatarsBox) avatarsBox.style.display = '';
  } else if (s === 'active') {
    strip.innerHTML = '🖼️ الراوند شغال — المتابعون يخمنون الكلمة!';
    btn.textContent = '⏸ الراوند شغال...'; btn.disabled = true;
    if (avatarsBox) avatarsBox.style.display = 'none'; // نخفي أفتارات المشاركين وقت الراوند عشان التركيز على السؤال
  } else if (s === 'finished') {
    strip.innerHTML = '🏆 انتهى الراوند!';
    btn.textContent = '▶ ابدأ راوند جديد'; btn.disabled = false;
    if (avatarsBox) avatarsBox.style.display = '';
  }
}

function igSetDot(state) {
  const dot = document.getElementById('ig-dot');
  dot.className = 'dot';
  if (state === 'off') dot.classList.add('off');
  else if (state === 'connecting') dot.classList.add('connecting');
}

function igAddChatMsg(user, text) {
  const list = document.getElementById('ig-chat-list');
  const empty = list.querySelector('.empty');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'chat-item';
  item.innerHTML = avatarHTML(user,'chat-av') + `<div class="chat-bubble"><div class="chat-name">${esc(user.nickname)}</div><div class="chat-txt">${esc(text)}</div></div>`;
  list.appendChild(item);
  (window.ehsStickBottom||function(e){e.scrollTop=e.scrollHeight})(list);
  while (list.children.length > 120) list.removeChild(list.firstChild);
}
