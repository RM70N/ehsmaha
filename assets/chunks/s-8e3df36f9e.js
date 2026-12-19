
/* الأراضي البركانية — منطق اللعبة (مولَّد آلياً من games/volcanic-lands/src).
   لا تعدّل هذا الملف يدوياً: عدّل المصدر ثم شغّل npm run build && npm run inject. */
"use strict";
(() => {
  // data/questions.ar.json
  var questions_ar_default = {
    total_questions: 999,
    questions: [
      {
        id: 1,
        question: "ما هو اسم أم النبي محمد صلى الله عليه وسلم؟",
        options: [
          "آمنة بنت وهب",
          "حليمة السعدية",
          "خديجة بنت خويلد",
          "فاطمة بنت أسد"
        ],
        correct_answer: "آمنة بنت وهب",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 2,
        question: "ما هي أكبر جزيرة في العالم؟",
        options: [
          "نيوغينيا",
          "مدغشقر",
          "بورنيو",
          "جرينلاند"
        ],
        correct_answer: "جرينلاند",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 3,
        question: "ما اسم الحصان المجنح في الأساطير اليونانية؟",
        options: [
          "سيربيروس",
          "المينوتور",
          "القنطور",
          "بيغاسوس"
        ],
        correct_answer: "بيغاسوس",
        correct_index: 3,
        difficulty: "hard",
        category: "ثقافة عامة"
      },
      {
        id: 4,
        question: "من هو الإمبراطور الفرنسي الذي توّج نفسه بعد الثورة الفرنسية؟",
        options: [
          "شارل ديغول",
          "نابليون بونابرت",
          "لويس السادس عشر",
          "لويس الرابع عشر"
        ],
        correct_answer: "نابليون بونابرت",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 5,
        question: "في أي عام انتهت الحرب العالمية الثانية؟",
        options: [
          "1943",
          "1939",
          "1950",
          "1945"
        ],
        correct_answer: "1945",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 6,
        question: "من هو القائد الهندي الذي قاد حركة الاستقلال السلمية عن بريطانيا؟",
        options: [
          "جواهر لال نهرو",
          "سوبهاس تشاندرا بوس",
          "محمد علي جناح",
          "المهاتما غاندي"
        ],
        correct_answer: "المهاتما غاندي",
        correct_index: 3,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 7,
        question: "من هو الشاعر السوري الملقب بـ'شاعر المرأة والحب' في العصر الحديث؟",
        options: [
          "بدر شاكر السياب",
          "نزار قباني",
          "أحمد شوقي",
          "محمود درويش"
        ],
        correct_answer: "نزار قباني",
        correct_index: 1,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 8,
        question: "ما هي آخر سورة نزلت من القرآن الكريم في قول راجح؟",
        options: [
          "سورة الناس",
          "سورة الإخلاص",
          "سورة النصر",
          "سورة الكوثر"
        ],
        correct_answer: "سورة النصر",
        correct_index: 2,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 9,
        question: "ما هي الدولة التي تضم أكبر عدد من الأهرامات في العالم؟",
        options: [
          "بيرو",
          "السودان",
          "المكسيك",
          "مصر"
        ],
        correct_answer: "السودان",
        correct_index: 1,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 10,
        question: "ما هو الشهر الذي وُلد فيه النبي محمد صلى الله عليه وسلم؟",
        options: [
          "شهر ربيع الأول",
          "شهر شعبان",
          "شهر رجب",
          "شهر رمضان"
        ],
        correct_answer: "شهر ربيع الأول",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 11,
        question: "من هو عالم الكيمياء المسلم الملقب بأبي الكيمياء؟",
        options: [
          "الخوارزمي",
          "الرازي",
          "جابر بن حيان",
          "ابن سينا"
        ],
        correct_answer: "جابر بن حيان",
        correct_index: 2,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 12,
        question: "من هو أب علم الطب المعروف بقسم أبقراط الذي يقسمه الأطباء؟",
        options: [
          "أبقراط",
          "الرازي",
          "ابن سينا",
          "جالينوس"
        ],
        correct_answer: "أبقراط",
        correct_index: 0,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 13,
        question: "ما هي علامة نصب الاسم المفرد الأصلية؟",
        options: [
          "الكسرة",
          "السكون",
          "الفتحة",
          "الضمة"
        ],
        correct_answer: "الفتحة",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 14,
        question: "من هو النبي الذي أعطي معجزة العصا؟",
        options: [
          "موسى عليه السلام",
          "إبراهيم عليه السلام",
          "هارون عليه السلام",
          "يوشع عليه السلام"
        ],
        correct_answer: "موسى عليه السلام",
        correct_index: 0,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 15,
        question: "ما اسم الحضارة القديمة التي أسست مدينة البتراء في الأردن؟",
        options: [
          "الأنباط",
          "الكنعانيون",
          "الآشوريون",
          "الفينيقيون"
        ],
        correct_answer: "الأنباط",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 16,
        question: "إلى أين أُسري بالنبي محمد في رحلة الإسراء والمعراج؟",
        options: [
          "من المدينة إلى الشام",
          "من مكة إلى المدينة",
          "من مكة إلى اليمن",
          "من المسجد الحرام إلى المسجد الأقصى"
        ],
        correct_answer: "من المسجد الحرام إلى المسجد الأقصى",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 17,
        question: "من هو مؤلف صحيح البخاري؟",
        options: [
          "الإمام البخاري",
          "الإمام الترمذي",
          "الإمام مسلم",
          "الإمام أحمد"
        ],
        correct_answer: "الإمام البخاري",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 18,
        question: "ما اسم الجزيرة السعودية الواقعة في الخليج العربي وترتبط بجسر مع البر الرئيسي؟",
        options: [
          "جزيرة جانا",
          "جزيرة فرسان",
          "جزيرة تاروت",
          "جزيرة أملج"
        ],
        correct_answer: "جزيرة تاروت",
        correct_index: 2,
        difficulty: "hard",
        category: "السعودية"
      },
      {
        id: 19,
        question: "من هو الموسيقار النمساوي الذي أَلّف موسيقى منذ طفولته المبكرة ويُعد من عباقرة الموسيقى الكلاسيكية؟",
        options: [
          "فولفغانغ أماديوس موزارت",
          "باخ",
          "شوبان",
          "بيتهوفن"
        ],
        correct_answer: "فولفغانغ أماديوس موزارت",
        correct_index: 0,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 20,
        question: "ما هي عاصمة تايلاند؟",
        options: [
          "باتايا",
          "بانكوك",
          "تشيانغ ماي",
          "بوكيت"
        ],
        correct_answer: "بانكوك",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 21,
        question: "ما اسم البطولة السعودية المحلية الأولى لكرة القدم للأندية؟",
        options: [
          "دوري روشن السعودي للمحترفين",
          "دوري الدرجة الأولى",
          "كأس الملك",
          "كأس السوبر السعودي"
        ],
        correct_answer: "دوري روشن السعودي للمحترفين",
        correct_index: 0,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 22,
        question: "ما اسم الصحابي الذي جُمع القرآن في عهده لأول مرة؟",
        options: [
          "عثمان بن عفان",
          "أبو بكر الصديق",
          "عمر بن الخطاب",
          "زيد بن ثابت"
        ],
        correct_answer: "أبو بكر الصديق",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 23,
        question: "ما اسم المطار الدولي الرئيسي في الدمام؟",
        options: [
          "مطار الملك خالد الدولي",
          "مطار الملك فهد الدولي",
          "مطار الملك عبدالعزيز الدولي",
          "مطار الأمير نايف"
        ],
        correct_answer: "مطار الملك فهد الدولي",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 24,
        question: "كم عدد لاعبي فريق البيسبول الأساسيين في الملعب؟",
        options: [
          "تسعة لاعبين",
          "سبعة لاعبين",
          "ستة لاعبين",
          "أحد عشر لاعباً"
        ],
        correct_answer: "تسعة لاعبين",
        correct_index: 0,
        difficulty: "hard",
        category: "رياضة"
      },
      {
        id: 25,
        question: "من هو الملك الإنجليزي الذي انفصل عن الكنيسة الكاثوليكية وأسس الكنيسة الأنجليكانية؟",
        options: [
          "إدوارد الأول",
          "هنري الثامن",
          "ريتشارد قلب الأسد",
          "إليزابيث الأولى"
        ],
        correct_answer: "هنري الثامن",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 26,
        question: "من هو الكاتب الروسي صاحب رواية 'الجريمة والعقاب'؟",
        options: [
          "أنطون تشيخوف",
          "نيكولاي غوغول",
          "ليو تولستوي",
          "فيودور دوستويفسكي"
        ],
        correct_answer: "فيودور دوستويفسكي",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 27,
        question: "ما اسم الرياضة التي تعتمد على ضرب كرة صغيرة بعصا لإدخالها في حفرة عبر ملعب واسع مع أقل عدد ضربات؟",
        options: [
          "البولينغ",
          "الكريكيت",
          "الغولف",
          "الهوكي على العشب"
        ],
        correct_answer: "الغولف",
        correct_index: 2,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 28,
        question: "ما هي عاصمة ألمانيا؟",
        options: [
          "برلين",
          "فرانكفورت",
          "هامبورغ",
          "ميونخ"
        ],
        correct_answer: "برلين",
        correct_index: 0,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 29,
        question: "من هو اللاعب الجزائري الفائز بالكرة الذهبية الأفريقية عدة مرات؟",
        options: [
          "رياض محرز",
          "إسلام سليماني",
          "يوسف بلايلي",
          "بغداد بونجاح"
        ],
        correct_answer: "رياض محرز",
        correct_index: 0,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 30,
        question: "في أي مدينة أُقيمت الألعاب الأولمبية الصيفية لعام 2024؟",
        options: [
          "باريس",
          "لوس أنجلوس",
          "لندن",
          "طوكيو"
        ],
        correct_answer: "باريس",
        correct_index: 0,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 31,
        question: "ما هي عاصمة أوكرانيا؟",
        options: [
          "لفيف",
          "خاركيف",
          "كييف",
          "أوديسا"
        ],
        correct_answer: "كييف",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 32,
        question: "ما اسم المعاهدة التي أنهت الحرب العالمية الأولى رسمياً بين الحلفاء وألمانيا؟",
        options: [
          "معاهدة فرساي",
          "معاهدة وستفاليا",
          "معاهدة فيينا",
          "معاهدة يالطا"
        ],
        correct_answer: "معاهدة فرساي",
        correct_index: 0,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 33,
        question: "كم عدد أيام السنة الميلادية العادية؟",
        options: [
          "365 يوماً",
          "360 يوماً",
          "364 يوماً",
          "366 يوماً"
        ],
        correct_answer: "365 يوماً",
        correct_index: 0,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 34,
        question: "ما اسم الفعل الذي يدل على حدث وقع وانتهى في الزمن الماضي؟",
        options: [
          "الفعل المضارع",
          "فعل الأمر",
          "الفعل الماضي",
          "اسم الفاعل"
        ],
        correct_answer: "الفعل الماضي",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 35,
        question: "من هو سائق الفورمولا 1 الألماني الحائز على أكبر عدد بطولات عالمية (7 بطولات)؟",
        options: [
          "سيباستيان فيتل",
          "لويس هاميلتون وحده الأكثر",
          "ميشائيل شوماخر (تعادل معه لويس هاميلتون لاحقاً)",
          "ألان بروست"
        ],
        correct_answer: "ميشائيل شوماخر (تعادل معه لويس هاميلتون لاحقاً)",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 36,
        question: "ما هي المدينة التي تُلقب بـ'المدينة الخالدة'؟",
        options: [
          "القدس",
          "روما",
          "أثينا",
          "القاهرة"
        ],
        correct_answer: "روما",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 37,
        question: "ما اسم البحر الذي يفصل بين شبه الجزيرة العربية وأفريقيا؟",
        options: [
          "البحر المتوسط",
          "البحر الأحمر",
          "بحر العرب",
          "الخليج العربي"
        ],
        correct_answer: "البحر الأحمر",
        correct_index: 1,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 38,
        question: "من هو الشاعر الذي اشتهر بشعر الغزل والوصف الحسي في العصر العباسي؟",
        options: [
          "المتنبي",
          "أبو العتاهية",
          "أبو نواس",
          "البحتري"
        ],
        correct_answer: "أبو نواس",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 39,
        question: "ما اسم الإمبراطورية التي أسسها قورش الكبير؟",
        options: [
          "الإمبراطورية العثمانية",
          "الإمبراطورية الفارسية (الأخمينية)",
          "الإمبراطورية الرومانية",
          "الإمبراطورية البيزنطية"
        ],
        correct_answer: "الإمبراطورية الفارسية (الأخمينية)",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 40,
        question: "ما هي عملة المغرب؟",
        options: [
          "الريال",
          "الدرهم المغربي",
          "الدينار",
          "الجنيه"
        ],
        correct_answer: "الدرهم المغربي",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 41,
        question: "في أي غار اختبأ النبي محمد وأبو بكر أثناء الهجرة؟",
        options: [
          "غار الطور",
          "غار الحبشة",
          "غار ثور",
          "غار حراء"
        ],
        correct_answer: "غار ثور",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 42,
        question: "من هي أول امرأة تطير إلى الفضاء؟",
        options: [
          "مي جيميسون",
          "فالنتينا تيريشكوفا",
          "سالي رايد",
          "إيلين كولينز"
        ],
        correct_answer: "فالنتينا تيريشكوفا",
        correct_index: 1,
        difficulty: "hard",
        category: "شخصيات"
      },
      {
        id: 43,
        question: "في أي عشر من رمضان يُستحب طلب ليلة القدر؟",
        options: [
          "العشر الأوسط",
          "العشر الأواخر",
          "النصف الأول",
          "العشر الأوائل"
        ],
        correct_answer: "العشر الأواخر",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 44,
        question: "ما هي عملة اليمن؟",
        options: [
          "الدينار",
          "الجنيه",
          "الريال اليمني",
          "الدرهم"
        ],
        correct_answer: "الريال اليمني",
        correct_index: 2,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 45,
        question: "كم عدد ركعات صلاة العشاء؟",
        options: [
          "ركعتان",
          "خمس ركعات",
          "أربع ركعات",
          "ثلاث ركعات"
        ],
        correct_answer: "أربع ركعات",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 46,
        question: "ما اسم الحدث الرياضي العالمي الذي يجمع رياضات متعددة كل أربع سنوات ويشمل السباحة وألعاب القوى؟",
        options: [
          "بطولة العالم لألعاب القوى",
          "كأس العالم",
          "الألعاب الأولمبية",
          "الألعاب الآسيوية"
        ],
        correct_answer: "الألعاب الأولمبية",
        correct_index: 2,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 47,
        question: "ما اسم الرياضة الملاكمية التي تعتمد على اللكمات فقط بدون ركل؟",
        options: [
          "الملاكمة",
          "الكاراتيه",
          "المصارعة الحرة",
          "الكيك بوكسينغ"
        ],
        correct_answer: "الملاكمة",
        correct_index: 0,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 48,
        question: "ما هو اسم البطولة العالمية لكرة القدم التي تُقام كل أربع سنوات؟",
        options: [
          "كوبا أمريكا",
          "كأس العالم",
          "كأس الأمم الأفريقية",
          "دوري أبطال أوروبا"
        ],
        correct_answer: "كأس العالم",
        correct_index: 1,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 49,
        question: "من هو الفنان الذي رسم سقف كنيسة سيستين في الفاتيكان؟",
        options: [
          "ليوناردو دافنشي",
          "دوناتيلو",
          "مايكل أنجلو",
          "رافاييل"
        ],
        correct_answer: "مايكل أنجلو",
        correct_index: 2,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 50,
        question: "ما هو أكبر بلد عربي من حيث المساحة؟",
        options: [
          "السودان",
          "الجزائر",
          "السعودية",
          "ليبيا"
        ],
        correct_answer: "الجزائر",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 51,
        question: "كم كان عمر النبي محمد عند بعثته بالرسالة؟",
        options: [
          "خمسون عاماً",
          "أربعون عاماً",
          "خمسة وعشرون عاماً",
          "ثلاثون عاماً"
        ],
        correct_answer: "أربعون عاماً",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 52,
        question: "ما هي الرياضة التي تُعرف بـ'رياضة الملوك' نسبة لركوب الخيل والسباقات؟",
        options: [
          "التنس",
          "سباقات الخيل (الفروسية)",
          "الغولف",
          "الإبحار"
        ],
        correct_answer: "سباقات الخيل (الفروسية)",
        correct_index: 1,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 53,
        question: "من هو النبي الذي أرسل إلى أهل مدين؟",
        options: [
          "هود عليه السلام",
          "لوط عليه السلام",
          "صالح عليه السلام",
          "شعيب عليه السلام"
        ],
        correct_answer: "شعيب عليه السلام",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 54,
        question: "ما اسم الرياضة الشتوية التي يتزلج فيها اللاعب على منحدر ثلجي بلوح واحد؟",
        options: [
          "التزلج على الجليد بلوح (السنوبورد)",
          "الهوكي على الجليد",
          "التزلج على الجليد بزلاجتين (السكي)",
          "التزحلق السريع"
        ],
        correct_answer: "التزلج على الجليد بلوح (السنوبورد)",
        correct_index: 0,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 55,
        question: "ما هو أعمق محيط أو بحر في العالم؟",
        options: [
          "المحيط الهادئ (خندق ماريانا)",
          "البحر الأبيض المتوسط",
          "المحيط الأطلسي",
          "البحر الأحمر"
        ],
        correct_answer: "المحيط الهادئ (خندق ماريانا)",
        correct_index: 0,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 56,
        question: "ما اسم الدولة الاسكندنافية التي تشترك في حدود برية مع روسيا والسويد؟",
        options: [
          "النرويج",
          "الدنمارك",
          "فنلندا",
          "آيسلندا"
        ],
        correct_answer: "النرويج",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 57,
        question: "ما اسم الجدار الذي قسم مدينة برلين خلال الحرب الباردة؟",
        options: [
          "الخط الأخضر",
          "الستار الحديدي كمصطلح لا جدار",
          "جدار برلين",
          "خط ماجينو"
        ],
        correct_answer: "جدار برلين",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 58,
        question: "من هو الفرعون الذي بنى الهرم الأكبر في الجيزة؟",
        options: [
          "تحتمس الثالث",
          "رمسيس الثاني",
          "توت عنخ آمون",
          "خوفو"
        ],
        correct_answer: "خوفو",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 59,
        question: "ما هي عاصمة أستراليا؟",
        options: [
          "ملبورن",
          "سيدني",
          "بيرث",
          "كانبيرا"
        ],
        correct_answer: "كانبيرا",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 60,
        question: "ما هو أكبر حقل نفطي في العالم ويقع في المملكة العربية السعودية؟",
        options: [
          "حقل قطيف",
          "حقل الغوار",
          "حقل السفانية",
          "حقل الشيبة"
        ],
        correct_answer: "حقل الغوار",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 61,
        question: "ما هي عملة المكسيك؟",
        options: [
          "الدولار",
          "البيزو المكسيكي",
          "السول",
          "الريال"
        ],
        correct_answer: "البيزو المكسيكي",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 62,
        question: "من هو الملك البابلي الذي بنى حدائق بابل المعلقة (بحسب الروايات القديمة)؟",
        options: [
          "حمورابي",
          "قورش",
          "نبوخذ نصر الثاني",
          "سرجون الأكبر"
        ],
        correct_answer: "نبوخذ نصر الثاني",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 63,
        question: "ما هي عاصمة الدولة الأموية؟",
        options: [
          "دمشق",
          "بغداد",
          "القيروان",
          "القاهرة"
        ],
        correct_answer: "دمشق",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 64,
        question: "من أين انتشرت الأبجدية الفينيقية لتؤثر في أبجديات أخرى مثل اليونانية؟",
        options: [
          "من بلاد الشام (لبنان الحالي)",
          "من فارس",
          "من مصر",
          "من اليونان"
        ],
        correct_answer: "من بلاد الشام (لبنان الحالي)",
        correct_index: 0,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 65,
        question: "ما هي عملة تونس؟",
        options: [
          "الريال",
          "الدرهم",
          "الجنيه",
          "الدينار التونسي"
        ],
        correct_answer: "الدينار التونسي",
        correct_index: 3,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 66,
        question: "من هو لاعب كرة السلة الذي تُوفي في حادث تحطم طائرة عام 2020؟",
        options: [
          "مايكل جوردان",
          "شاكيل أونيل",
          "كوبي براينت",
          "ليبرون جيمس"
        ],
        correct_answer: "كوبي براينت",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 67,
        question: "ما اسم المدينة الصناعية السعودية الكبرى المطلة على الخليج العربي وتشتهر بالصناعات البتروكيماوية؟",
        options: [
          "الدمام",
          "رابغ",
          "الجبيل",
          "ينبع"
        ],
        correct_answer: "الجبيل",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 68,
        question: "ما هو اللقب الذي يُطلق على 'الخوارزمي' في تاريخ الرياضيات؟",
        options: [
          "أبو الفلك",
          "أبو الطب",
          "أبو الكيمياء",
          "أبو الجبر"
        ],
        correct_answer: "أبو الجبر",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 69,
        question: "ما اسم الركلة التي تُحتسب عندما تخرج الكرة من خط المرمى بعد لمسة من المدافع؟",
        options: [
          "رمية تماس",
          "ركلة جزاء",
          "ركلة مرمى",
          "ركلة ركنية (كورنر)"
        ],
        correct_answer: "ركلة ركنية (كورنر)",
        correct_index: 3,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 70,
        question: "ما هو أكبر محيط مائي يغطي معظم سطح الأرض تقريباً بنسبة كم؟",
        options: [
          "90%",
          "30%",
          "50%",
          "حوالي 71% من سطح الأرض"
        ],
        correct_answer: "حوالي 71% من سطح الأرض",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 71,
        question: "من هو أول رئيس للولايات المتحدة الأمريكية؟",
        options: [
          "بنجامين فرانكلين",
          "توماس جيفرسون",
          "أبراهام لينكولن",
          "جورج واشنطن"
        ],
        correct_answer: "جورج واشنطن",
        correct_index: 3,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 72,
        question: "ما هي عاصمة الدنمارك؟",
        options: [
          "ألبورغ",
          "أودنسه",
          "أورهوس",
          "كوبنهاغن"
        ],
        correct_answer: "كوبنهاغن",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 73,
        question: "ما اسم الفعل الذي يُطلب به وقوع حدث في الحاضر أو المستقبل مثل 'اكتبْ'؟",
        options: [
          "المصدر",
          "الفعل المضارع",
          "فعل الأمر",
          "الفعل الماضي"
        ],
        correct_answer: "فعل الأمر",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 74,
        question: "من هو الرئيس الأمريكي الذي ألغى الرق وقُتل باغتيال؟",
        options: [
          "أبراهام لينكولن",
          "توماس جيفرسون",
          "جورج واشنطن",
          "جون كينيدي"
        ],
        correct_answer: "أبراهام لينكولن",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 75,
        question: "ما اسم السور الطويل الذي بُني في الصين للدفاع عن حدودها؟",
        options: [
          "سور القدس",
          "سور الصين العظيم",
          "سور القسطنطينية",
          "سور برلين"
        ],
        correct_answer: "سور الصين العظيم",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 76,
        question: "في أي عام تأسست جامعة الدول العربية؟",
        options: [
          "1940",
          "1948",
          "1945",
          "1950"
        ],
        correct_answer: "1945",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 77,
        question: "من هو الموسيقار الألماني الشهير الذي أصبح أصم وواصل التلحين؟",
        options: [
          "باخ",
          "موزارت",
          "لودفيغ فان بيتهوفن",
          "تشايكوفسكي"
        ],
        correct_answer: "لودفيغ فان بيتهوفن",
        correct_index: 2,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 78,
        question: "في أي عام اندلعت الثورة العربية الكبرى؟",
        options: [
          "1916",
          "1918",
          "1914",
          "1920"
        ],
        correct_answer: "1916",
        correct_index: 0,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 79,
        question: "ما هي عاصمة البحرين؟",
        options: [
          "المحرق",
          "الرفاع",
          "المنامة",
          "مدينة عيسى"
        ],
        correct_answer: "المنامة",
        correct_index: 2,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 80,
        question: "من هو عالم اللغة الفرنسي الذي فك رموز حجر رشيد؟",
        options: [
          "هوارد كارتر",
          "جان فرانسوا شامبليون",
          "فلندرز بيتري",
          "نابليون بونابرت"
        ],
        correct_answer: "جان فرانسوا شامبليون",
        correct_index: 1,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 81,
        question: "من هو أول شهيد في الإسلام؟",
        options: [
          "مصعب بن عمير",
          "حمزة بن عبد المطلب",
          "عبد الله بن جحش",
          "ياسر بن عامر أو سمية بنت خياط (أول شهيدة)"
        ],
        correct_answer: "ياسر بن عامر أو سمية بنت خياط (أول شهيدة)",
        correct_index: 3,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 82,
        question: "ما هي الدولة التي يخترقها خط الاستواء وتحمل اسم هذا الخط تقريباً؟",
        options: [
          "كولومبيا",
          "البرازيل",
          "الإكوادور",
          "بيرو"
        ],
        correct_answer: "الإكوادور",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 83,
        question: "ما اسم شبه الجزيرة التي تضم تركيا؟",
        options: [
          "القرم",
          "الأناضول",
          "سيناء",
          "البلقان"
        ],
        correct_answer: "الأناضول",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 84,
        question: "ما هي اللغة الأكثر انتشاراً في العالم من حيث عدد المتحدثين الأصليين؟",
        options: [
          "الإنجليزية",
          "الإسبانية",
          "الصينية الماندرين",
          "العربية"
        ],
        correct_answer: "الصينية الماندرين",
        correct_index: 2,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 85,
        question: "ما هو غاز التنفس النبيل الذي يُستخدم لملء البالونات لأنه أخف من الهواء؟",
        options: [
          "الهيليوم",
          "الهيدروجين",
          "النيتروجين",
          "الأكسجين"
        ],
        correct_answer: "الهيليوم",
        correct_index: 0,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 86,
        question: "من هو الموسيقار البولندي الملقب بشاعر البيانو؟",
        options: [
          "تشايكوفسكي",
          "بيتهوفن",
          "فريدريك شوبان",
          "موزارت"
        ],
        correct_answer: "فريدريك شوبان",
        correct_index: 2,
        difficulty: "hard",
        category: "شخصيات"
      },
      {
        id: 87,
        question: "ما هي عاصمة إسبانيا؟",
        options: [
          "برشلونة",
          "فالنسيا",
          "إشبيلية",
          "مدريد"
        ],
        correct_answer: "مدريد",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 88,
        question: "ما هي أكبر شركة لصناعة السيارات الكهربائية من حيث الشهرة العالمية؟",
        options: [
          "فورد",
          "بي إم دبليو",
          "تسلا",
          "تويوتا"
        ],
        correct_answer: "تسلا",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 89,
        question: "ما هو الجمع الذي تتغير فيه بنية الكلمة المفردة مثل 'رجال' من 'رجل'؟",
        options: [
          "جمع التكسير",
          "جمع المؤنث السالم",
          "الجمع القياسي",
          "جمع المذكر السالم"
        ],
        correct_answer: "جمع التكسير",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 90,
        question: "ما هي المدينة التي تُلقب بـ'مدينة النور'؟",
        options: [
          "باريس",
          "لندن",
          "نيويورك",
          "روما"
        ],
        correct_answer: "باريس",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 91,
        question: "ما اسم ابن النبي محمد الذي توفي رضيعاً وأمه مارية القبطية؟",
        options: [
          "عبد الله",
          "إبراهيم",
          "الطيب",
          "القاسم"
        ],
        correct_answer: "إبراهيم",
        correct_index: 1,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 92,
        question: "ما اسم اللباس التقليدي الذي يرتديه الرجل السعودي فوق الرأس ويُثبت بعقال؟",
        options: [
          "العمامة",
          "الكوفية الفلسطينية",
          "الطاقية فقط",
          "الغترة (أو الشماغ) مع العقال"
        ],
        correct_answer: "الغترة (أو الشماغ) مع العقال",
        correct_index: 3,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 93,
        question: "كم عدد الكتب السماوية المذكورة في القرآن؟",
        options: [
          "اثنان",
          "ثلاثة",
          "أربعة",
          "خمسة"
        ],
        correct_answer: "أربعة",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 94,
        question: "ما اسم الدولة الإسلامية التي حكمت الأندلس لقرون طويلة؟",
        options: [
          "الدولة الفاطمية",
          "الدولة الأموية في الأندلس (ثم ممالك الطوائف)",
          "الدولة العباسية",
          "الدولة العثمانية"
        ],
        correct_answer: "الدولة الأموية في الأندلس (ثم ممالك الطوائف)",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 95,
        question: "ما هي المدرسة النحوية التي اشتهرت بالسماع وتوسعت في الرواية عن العرب؟",
        options: [
          "المدرسة المصرية",
          "المدرسة الأندلسية",
          "المدرسة البصرية",
          "المدرسة الكوفية"
        ],
        correct_answer: "المدرسة الكوفية",
        correct_index: 3,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 96,
        question: "ما هي عاصمة البرازيل؟",
        options: [
          "سلفادور",
          "ساو باولو",
          "ريو دي جانيرو",
          "برازيليا"
        ],
        correct_answer: "برازيليا",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 97,
        question: "من هو واضع علم العروض؟",
        options: [
          "الخليل بن أحمد الفراهيدي",
          "ابن مالك",
          "سيبويه",
          "الأصمعي"
        ],
        correct_answer: "الخليل بن أحمد الفراهيدي",
        correct_index: 0,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 98,
        question: "كم عدد اللاعبين في فريق الكرة الطائرة داخل الملعب؟",
        options: [
          "تسعة لاعبين",
          "خمسة لاعبين",
          "سبعة لاعبين",
          "ستة لاعبين"
        ],
        correct_answer: "ستة لاعبين",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 99,
        question: "من هو مترجم كتاب 'كليلة ودمنة' إلى العربية؟",
        options: [
          "عبد الله بن المقفع",
          "الحريري",
          "الجاحظ",
          "ابن خلدون"
        ],
        correct_answer: "عبد الله بن المقفع",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 100,
        question: "ما اسم الرياضة التي يُستخدم فيها مضرب وكرة صغيرة وشباك على طاولة؟",
        options: [
          "التنس الأرضي",
          "كرة الريشة",
          "الاسكواش",
          "تنس الطاولة"
        ],
        correct_answer: "تنس الطاولة",
        correct_index: 3,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 101,
        question: "ما اسم سلسلة الجبال التي تمتد عبر شمال غرب أفريقيا (المغرب والجزائر وتونس)؟",
        options: [
          "جبال الأطلس",
          "جبال الأورال",
          "جبال الألب",
          "جبال الأنديز"
        ],
        correct_answer: "جبال الأطلس",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 102,
        question: "من الخليفة العباسي الذي أسس بيت الحكمة؟",
        options: [
          "هارون الرشيد فقط بلا خلاف",
          "المعتصم",
          "المتوكل",
          "المأمون (أسسه أبوه هارون الرشيد ووسّعه المأمون)"
        ],
        correct_answer: "المأمون (أسسه أبوه هارون الرشيد ووسّعه المأمون)",
        correct_index: 3,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 103,
        question: "ما هي الدولة التي تُلقب بـ'بلاد الرافدين'؟",
        options: [
          "العراق",
          "إيران",
          "مصر",
          "سوريا"
        ],
        correct_answer: "العراق",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 104,
        question: "ما اسم المدينة اليونانية التي أُقيمت فيها أول دورة أولمبية حديثة عام 1896؟",
        options: [
          "أثينا",
          "روما",
          "لندن",
          "باريس"
        ],
        correct_answer: "أثينا",
        correct_index: 0,
        difficulty: "hard",
        category: "ثقافة عامة"
      },
      {
        id: 105,
        question: "ما اسم المنطقة التاريخية التي تضم مكة والمدينة وجدة؟",
        options: [
          "نجد",
          "عسير",
          "الحجاز",
          "تهامة العليا فقط"
        ],
        correct_answer: "الحجاز",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 106,
        question: "ما هي عاصمة الصومال؟",
        options: [
          "بوصاصو",
          "مقديشو",
          "كسمايو",
          "هرجيسا"
        ],
        correct_answer: "مقديشو",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 107,
        question: "كم عدد الأنبياء المذكورين في القرآن الكريم؟",
        options: [
          "15 نبياً",
          "20 نبياً",
          "30 نبياً",
          "25 نبياً"
        ],
        correct_answer: "25 نبياً",
        correct_index: 3,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 108,
        question: "من هو أول لاعب عربي يفوز بالكرة الذهبية العالمية؟",
        options: [
          "كريم بنزيما وهو فرنسي الأصل",
          "لا يوجد لاعب عربي فاز بها حتى الآن",
          "محمد صلاح",
          "رياض محرز"
        ],
        correct_answer: "لا يوجد لاعب عربي فاز بها حتى الآن",
        correct_index: 1,
        difficulty: "hard",
        category: "رياضة"
      },
      {
        id: 109,
        question: "في أي مدينة سعودية تقع الكعبة المشرفة؟",
        options: [
          "مكة المكرمة",
          "المدينة المنورة",
          "الطائف",
          "جدة"
        ],
        correct_answer: "مكة المكرمة",
        correct_index: 0,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 110,
        question: "ما اسم الملكين اللذين يسألان الميت في القبر؟",
        options: [
          "رضوان ومالك",
          "هاروت وماروت",
          "منكر ونكير",
          "جبريل وميكائيل"
        ],
        correct_answer: "منكر ونكير",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 111,
        question: "بين أي دولتين يقع البحر الميت؟",
        options: [
          "الأردن وفلسطين",
          "سوريا ولبنان",
          "العراق وإيران",
          "مصر والسعودية"
        ],
        correct_answer: "الأردن وفلسطين",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 112,
        question: "ما اسم الحضارة الإغريقية التي ازدهرت فيها الفلسفة والديمقراطية في أثينا؟",
        options: [
          "الحضارة الرومانية",
          "الحضارة اليونانية القديمة",
          "الحضارة الفينيقية",
          "الحضارة الفارسية"
        ],
        correct_answer: "الحضارة اليونانية القديمة",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 113,
        question: "ما هي عاصمة بلجيكا؟",
        options: [
          "أنتويرب",
          "بروج",
          "غنت",
          "بروكسل"
        ],
        correct_answer: "بروكسل",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 114,
        question: "كم مرة فاز نادي ريال مدريد بدوري أبطال أوروبا (حتى موسم 2023-2024)؟",
        options: [
          "20 مرة",
          "15 مرة",
          "10 مرات",
          "5 مرات"
        ],
        correct_answer: "15 مرة",
        correct_index: 1,
        difficulty: "hard",
        category: "رياضة"
      },
      {
        id: 115,
        question: "ما هي الأنهار الدائمة الجريان في المملكة العربية السعودية؟",
        options: [
          "لا توجد أنهار دائمة الجريان في السعودية",
          "نهران في الجنوب",
          "نهر واحد فقط في عسير",
          "النيل يمر بحدودها"
        ],
        correct_answer: "لا توجد أنهار دائمة الجريان في السعودية",
        correct_index: 0,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 116,
        question: "من هو مؤسس المذهب الحنفي؟",
        options: [
          "الإمام الشافعي",
          "الإمام مالك",
          "الإمام أحمد بن حنبل",
          "الإمام أبو حنيفة النعمان"
        ],
        correct_answer: "الإمام أبو حنيفة النعمان",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 117,
        question: "ما اسم أعلى شلال في العالم ويقع في فنزويلا؟",
        options: [
          "شلالات نياغرا",
          "شلالات أنجل",
          "شلالات إغوازو",
          "شلالات فيكتوريا"
        ],
        correct_answer: "شلالات أنجل",
        correct_index: 1,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 118,
        question: "ما هو الحدث الذي حدث في السنة الثامنة للهجرة وفُتحت فيه مكة؟",
        options: [
          "غزوة تبوك",
          "صلح الحديبية",
          "غزوة بدر",
          "فتح مكة"
        ],
        correct_answer: "فتح مكة",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 119,
        question: "من هو اللاعب المصري الملقب بـ'الفرعون' ويلعب في الدوري الإنجليزي؟",
        options: [
          "أحمد حسن",
          "رياض محرز",
          "محمد صلاح",
          "مصطفى محمد"
        ],
        correct_answer: "محمد صلاح",
        correct_index: 2,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 120,
        question: "ما هي ثاني أكبر مدينة سعودية من حيث عدد السكان؟",
        options: [
          "الدمام",
          "المدينة المنورة",
          "جدة",
          "مكة المكرمة"
        ],
        correct_answer: "جدة",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 121,
        question: "كم عدد أبواب النحو الأساسية المتعلقة بالإعراب (رفع ونصب وجر وجزم)؟",
        options: [
          "خمسة",
          "اثنان",
          "ثلاثة",
          "أربعة"
        ],
        correct_answer: "أربعة",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 122,
        question: "من هو المؤرخ المسلم صاحب كتاب 'تاريخ الرسل والملوك' الشهير؟",
        options: [
          "ابن كثير",
          "ابن خلدون",
          "الإمام الطبري",
          "المسعودي"
        ],
        correct_answer: "الإمام الطبري",
        correct_index: 2,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 123,
        question: "ما اسم الصحراء الرملية التي تربط بين النفود الكبير والربع الخالي؟",
        options: [
          "صحراء النفود الصغير",
          "صحراء جازان",
          "صحراء الدهناء",
          "الربع الخالي مباشرة"
        ],
        correct_answer: "صحراء الدهناء",
        correct_index: 2,
        difficulty: "hard",
        category: "السعودية"
      },
      {
        id: 124,
        question: "كم عدد حجرات معدة الجمل؟",
        options: [
          "ثلاث حجرات",
          "حجرة واحدة",
          "أربع حجرات",
          "حجرتان"
        ],
        correct_answer: "ثلاث حجرات",
        correct_index: 0,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 125,
        question: "ما هو الأسلوب الذي يُستخدم فيه 'ليت' للتعبير عن أمر مستحيل أو بعيد التحقق؟",
        options: [
          "أسلوب الشرط",
          "أسلوب الترجي",
          "أسلوب التمني",
          "أسلوب الاستفهام"
        ],
        correct_answer: "أسلوب التمني",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 126,
        question: "ما اسم الجائحة التي انتشرت عالمياً عام 1918 وأودت بملايين الأرواح؟",
        options: [
          "جائحة كورونا",
          "الإنفلونزا الإسبانية",
          "الموت الأسود",
          "الكوليرا"
        ],
        correct_answer: "الإنفلونزا الإسبانية",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 127,
        question: "من هو الصحابي الذي لُقّب بسيف الله المسلول؟",
        options: [
          "سعد بن أبي وقاص",
          "عمرو بن العاص",
          "خالد بن الوليد",
          "حمزة بن عبد المطلب"
        ],
        correct_answer: "خالد بن الوليد",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 128,
        question: "ما اسم علم الكتابة الصحيحة للكلمات بحروفها الصحيحة؟",
        options: [
          "الخط",
          "الإملاء",
          "النحو",
          "الصرف"
        ],
        correct_answer: "الإملاء",
        correct_index: 1,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 129,
        question: "من هو الرحالة العربي الشهير الذي طاف العالم الإسلامي ودوّن رحلاته في كتاب 'تحفة النظار'؟",
        options: [
          "ابن بطوطة",
          "ابن جبير",
          "المسعودي",
          "ابن خلدون"
        ],
        correct_answer: "ابن بطوطة",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 130,
        question: "ما اسم الرياضة التي تُلعب على الجليد بمضارب ويُسجل فيها بإدخال قرص صغير في المرمى؟",
        options: [
          "كرة اليد",
          "الهوكي على الجليد",
          "كرة القدم",
          "الرغبي"
        ],
        correct_answer: "الهوكي على الجليد",
        correct_index: 1,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 131,
        question: "ما اسم رياضة القفز من طائرة مع مظلة؟",
        options: [
          "تسلق الجبال",
          "الطيران الشراعي",
          "الغوص",
          "القفز بالمظلات (السكاي دايفينغ)"
        ],
        correct_answer: "القفز بالمظلات (السكاي دايفينغ)",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 132,
        question: "ما اسم الإمبراطورية التي حكمت من روما وامتدت حول البحر المتوسط لقرون؟",
        options: [
          "الإمبراطورية اليونانية",
          "الإمبراطورية الفارسية",
          "الإمبراطورية الرومانية",
          "الإمبراطورية البيزنطية"
        ],
        correct_answer: "الإمبراطورية الرومانية",
        correct_index: 2,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 133,
        question: "ما اسم الحرف الذي يدخل على الجملة الاسمية فينصب المبتدأ ويرفع الخبر؟",
        options: [
          "إن وأخواتها",
          "كان وأخواتها",
          "ظن وأخواتها",
          "لا النافية للجنس"
        ],
        correct_answer: "إن وأخواتها",
        correct_index: 0,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 134,
        question: "من هو مخترع المصباح الكهربائي؟",
        options: [
          "توماس إديسون",
          "جيمس واط",
          "نيكولا تسلا",
          "ألكسندر بيل"
        ],
        correct_answer: "توماس إديسون",
        correct_index: 0,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 135,
        question: "ما هي عاصمة زامبيا؟",
        options: [
          "لواندا",
          "هراري",
          "لوساكا",
          "مابوتو"
        ],
        correct_answer: "لوساكا",
        correct_index: 2,
        difficulty: "hard",
        category: "عملات ودول"
      },
      {
        id: 136,
        question: "في أي عام أُعلن استقلال الولايات المتحدة الأمريكية؟",
        options: [
          "1776",
          "1750",
          "1800",
          "1789"
        ],
        correct_answer: "1776",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 137,
        question: "من هو الفيلسوف الألماني صاحب نظرية 'إرادة القوة'؟",
        options: [
          "إيمانويل كانط",
          "فريدريك نيتشه",
          "هيغل",
          "كارل ماركس"
        ],
        correct_answer: "فريدريك نيتشه",
        correct_index: 1,
        difficulty: "hard",
        category: "شخصيات"
      },
      {
        id: 138,
        question: "ما اسم السد الشهير الذي بنته مملكة سبأ في اليمن وانهار لاحقاً؟",
        options: [
          "سد الفرات",
          "سد أسوان",
          "سد النهضة",
          "سد مأرب"
        ],
        correct_answer: "سد مأرب",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 139,
        question: "ما هي عملة اليابان؟",
        options: [
          "الين الياباني",
          "اليوان",
          "الدولار",
          "الوون"
        ],
        correct_answer: "الين الياباني",
        correct_index: 0,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 140,
        question: "كم عدد أبناء النبي محمد صلى الله عليه وسلم الذكور الذين ماتوا صغاراً؟",
        options: [
          "ثلاثة",
          "واحد",
          "أربعة",
          "اثنان"
        ],
        correct_answer: "ثلاثة",
        correct_index: 0,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 141,
        question: "ما هي حروف الجر الأصلية الأكثر شيوعاً مثل 'من' و'إلى' و'عن'؟",
        options: [
          "حروف العطف",
          "حروف النصب",
          "حروف الجزم",
          "حروف الجر"
        ],
        correct_answer: "حروف الجر",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 142,
        question: "كم عدد الألوان الأساسية في قوس قزح؟",
        options: [
          "ستة ألوان",
          "ثمانية ألوان",
          "سبعة ألوان",
          "خمسة ألوان"
        ],
        correct_answer: "سبعة ألوان",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 143,
        question: "ما اسم الوادي السعودي الشهير الذي يمر بمنطقة الرياض ويُعد من أشهر الأودية؟",
        options: [
          "وادي الدواسر",
          "وادي نجران",
          "وادي حنيفة",
          "وادي فاطمة"
        ],
        correct_answer: "وادي حنيفة",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 144,
        question: "ما اسم أول من استُشهدت في الإسلام؟",
        options: [
          "خديجة بنت خويلد",
          "سمية بنت خياط",
          "أسماء بنت أبي بكر",
          "أم عمارة"
        ],
        correct_answer: "سمية بنت خياط",
        correct_index: 1,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 145,
        question: "ما اسم المكان الذي يبيت فيه الحجاج بين عرفة ومنى؟",
        options: [
          "الأبطح",
          "مزدلفة",
          "التنعيم",
          "منى"
        ],
        correct_answer: "مزدلفة",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 146,
        question: "ما اسم البطولة الخليجية لمنتخبات كرة القدم؟",
        options: [
          "خليجي (كأس الخليج العربي)",
          "كأس الاتحاد الآسيوي",
          "كأس العرب",
          "كأس آسيا"
        ],
        correct_answer: "خليجي (كأس الخليج العربي)",
        correct_index: 0,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 147,
        question: "ما هي عاصمة السنغال؟",
        options: [
          "نواكشوط",
          "داكار",
          "باماكو",
          "كوناكري"
        ],
        correct_answer: "داكار",
        correct_index: 1,
        difficulty: "hard",
        category: "عملات ودول"
      },
      {
        id: 148,
        question: "أي الأنبياء لُقّب بـ'الذبيح' في الرواية الراجحة عند جمهور المفسرين؟",
        options: [
          "يعقوب عليه السلام",
          "إسماعيل عليه السلام",
          "إسحاق عليه السلام",
          "يوسف عليه السلام"
        ],
        correct_answer: "إسماعيل عليه السلام",
        correct_index: 1,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 149,
        question: "كم عدد المصاحف التي أرسلها عثمان بن عفان إلى الأمصار؟",
        options: [
          "خمسة أو ستة (حسب الروايات)",
          "عشرة",
          "اثنان",
          "واحد فقط"
        ],
        correct_answer: "خمسة أو ستة (حسب الروايات)",
        correct_index: 0,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 150,
        question: "ما هو أطول عظمة في جسم الإنسان؟",
        options: [
          "عظمة الذراع",
          "عظمة الفخذ",
          "عظمة الساق",
          "عظمة الترقوة"
        ],
        correct_answer: "عظمة الفخذ",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 151,
        question: "كم عدد الدول التي تعتمد اللغة العربية كلغة رسمية تقريباً؟",
        options: [
          "10 دول",
          "22 دولة",
          "15 دولة",
          "30 دولة"
        ],
        correct_answer: "22 دولة",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 152,
        question: "من هو الفيلسوف المسلم الملقب بالمعلم الثاني بعد أرسطو؟",
        options: [
          "الفارابي",
          "ابن سينا",
          "الكندي",
          "ابن رشد"
        ],
        correct_answer: "الفارابي",
        correct_index: 0,
        difficulty: "hard",
        category: "شخصيات"
      },
      {
        id: 153,
        question: "ما هو جمع كلمة 'طالب'؟",
        options: [
          "طلبات",
          "طلاب أو طلبة",
          "أطلاب",
          "طوالب"
        ],
        correct_answer: "طلاب أو طلبة",
        correct_index: 1,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 154,
        question: "ما اسم مدينة الملك عبدالله الاقتصادية الواقعة على ساحل البحر الأحمر؟",
        options: [
          "مدينة نجم",
          "مدينة نيوم",
          "مدينة الملك عبدالله الاقتصادية",
          "مدينة الملك عبدالعزيز"
        ],
        correct_answer: "مدينة الملك عبدالله الاقتصادية",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 155,
        question: "ما هو مؤنث كلمة 'أسد'؟",
        options: [
          "أسودة",
          "سبعة",
          "أسدة",
          "لبؤة"
        ],
        correct_answer: "لبؤة",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 156,
        question: "في أي مدينة تقع الكعبة المشرفة؟",
        options: [
          "المدينة المنورة",
          "القدس",
          "الطائف",
          "مكة المكرمة"
        ],
        correct_answer: "مكة المكرمة",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 157,
        question: "ما اسم الرياضة المائية التي تعتمد على ركوب الأمواج بلوح خاص؟",
        options: [
          "ركوب الأمواج (السيرفينغ)",
          "التجديف",
          "الغطس",
          "الإبحار الشراعي"
        ],
        correct_answer: "ركوب الأمواج (السيرفينغ)",
        correct_index: 0,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 158,
        question: "ما اسم الأسلوب البلاغي الذي يُعبَّر فيه عن معنى بلفظ غير مباشر يدل عليه؟",
        options: [
          "التشبيه",
          "الاستعارة",
          "الطباق",
          "الكناية"
        ],
        correct_answer: "الكناية",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 159,
        question: "ما هي المدينة السعودية الأثرية التي تضم موقع مدائن صالح (الحِجر) المسجل في اليونسكو؟",
        options: [
          "حائل",
          "الجوف",
          "العلا",
          "تيماء"
        ],
        correct_answer: "العلا",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 160,
        question: "من هو مخترع المحرك البخاري الذي ساهم في انطلاق الثورة الصناعية؟",
        options: [
          "هنري فورد",
          "جيمس واط",
          "ألكسندر بيل",
          "توماس إديسون"
        ],
        correct_answer: "جيمس واط",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 161,
        question: "كم يبلغ عدد عظام جسم الإنسان البالغ تقريباً؟",
        options: [
          "150 عظمة",
          "206 عظمة",
          "300 عظمة",
          "100 عظمة"
        ],
        correct_answer: "206 عظمة",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 162,
        question: "ما اسم الأداة التي تدخل على المبتدأ والخبر فتنصبهما معاً بمعنى 'ظننت'؟",
        options: [
          "كاد وأخواتها",
          "إن وأخواتها",
          "ظن وأخواتها (أفعال الظن واليقين)",
          "كان وأخواتها"
        ],
        correct_answer: "ظن وأخواتها (أفعال الظن واليقين)",
        correct_index: 2,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 163,
        question: "من هو أول عربي يفوز بجائزة نوبل؟",
        options: [
          "أحمد زويل",
          "أنور السادات (السلام)",
          "توكل كرمان",
          "نجيب محفوظ (في الأدب)"
        ],
        correct_answer: "نجيب محفوظ (في الأدب)",
        correct_index: 3,
        difficulty: "hard",
        category: "شخصيات"
      },
      {
        id: 164,
        question: "من هو مؤسس المذهب المالكي؟",
        options: [
          "الإمام أبو حنيفة",
          "الإمام أحمد بن حنبل",
          "الإمام مالك بن أنس",
          "الإمام الشافعي"
        ],
        correct_answer: "الإمام مالك بن أنس",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 165,
        question: "ما هي عملة المملكة المتحدة (بريطانيا)؟",
        options: [
          "اليورو",
          "الفرنك",
          "الدولار",
          "الجنيه الإسترليني"
        ],
        correct_answer: "الجنيه الإسترليني",
        correct_index: 3,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 166,
        question: "من هو النبي الذي أُلقي في النار فلم تحرقه؟",
        options: [
          "لوط عليه السلام",
          "إبراهيم عليه السلام",
          "إسحاق عليه السلام",
          "إسماعيل عليه السلام"
        ],
        correct_answer: "إبراهيم عليه السلام",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 167,
        question: "من هو الخليفة الراشد الملقب بالفاروق؟",
        options: [
          "أبو بكر الصديق",
          "علي بن أبي طالب",
          "عمر بن الخطاب",
          "عثمان بن عفان"
        ],
        correct_answer: "عمر بن الخطاب",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 168,
        question: "من هو أبو الأنبياء؟",
        options: [
          "موسى عليه السلام",
          "آدم عليه السلام",
          "إبراهيم عليه السلام",
          "نوح عليه السلام"
        ],
        correct_answer: "إبراهيم عليه السلام",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 169,
        question: "من هو عالم الرياضيات المسلم الذي يُنسب إليه علم الجبر (Algebra)؟",
        options: [
          "الخوارزمي",
          "ابن الهيثم",
          "جابر بن حيان",
          "الكندي"
        ],
        correct_answer: "الخوارزمي",
        correct_index: 0,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 170,
        question: "ما اسم ركن الحج الذي يدور فيه الحاج حول الكعبة سبعة أشواط؟",
        options: [
          "الوقوف بعرفة",
          "الرمي",
          "السعي",
          "الطواف"
        ],
        correct_answer: "الطواف",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 171,
        question: "ما هو الاسم النكرة المنصوب الذي يوضح المقصود من عدد مبهم؟",
        options: [
          "التمييز",
          "المفعول لأجله",
          "المفعول المطلق",
          "الحال"
        ],
        correct_answer: "التمييز",
        correct_index: 0,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 172,
        question: "في أي قارة تقع غابات الأمازون بشكل رئيسي؟",
        options: [
          "آسيا",
          "أفريقيا",
          "أمريكا الشمالية",
          "أمريكا الجنوبية"
        ],
        correct_answer: "أمريكا الجنوبية",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 173,
        question: "ما هي عملة البرازيل؟",
        options: [
          "السول",
          "الريال البرازيلي",
          "الدولار",
          "البيزو"
        ],
        correct_answer: "الريال البرازيلي",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 174,
        question: "ما اسم الركلة التي تُحتسب عند ارتكاب خطأ داخل منطقة جزاء الفريق المدافع؟",
        options: [
          "رمية تماس",
          "ركلة جزاء (البنالتي)",
          "ركلة حرة مباشرة",
          "ركلة ركنية"
        ],
        correct_answer: "ركلة جزاء (البنالتي)",
        correct_index: 1,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 175,
        question: "من هو اللاعب الإسباني الملقب بـ'ملك الملاعب الترابية' في التنس؟",
        options: [
          "نوفاك ديوكوفيتش",
          "روجيه فيدرر",
          "بيت سامبراس",
          "رافائيل نادال"
        ],
        correct_answer: "رافائيل نادال",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 176,
        question: "ما اسم أكبر غابة استوائية مطيرة في العالم؟",
        options: [
          "غابة بورنيو",
          "غابة تايغا",
          "غابات الأمازون",
          "غابة الكونغو"
        ],
        correct_answer: "غابات الأمازون",
        correct_index: 2,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 177,
        question: "ما اسم كل شطر من شطري البيت الشعري؟",
        options: [
          "الوزن والبحر",
          "الصدر والعجز",
          "المطلع والختام",
          "الروي والقافية"
        ],
        correct_answer: "الصدر والعجز",
        correct_index: 1,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 178,
        question: "ما هي عاصمة فيتنام؟",
        options: [
          "هوي",
          "دا نانغ",
          "هانوي",
          "هو تشي منه"
        ],
        correct_answer: "هانوي",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 179,
        question: "ما هو مصطلح النون التي تلحق آخر الاسم أو الفعل للدلالة على التوكيد؟",
        options: [
          "نون الجمع",
          "نون التوكيد",
          "نون النسوة",
          "نون الوقاية"
        ],
        correct_answer: "نون التوكيد",
        correct_index: 1,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 180,
        question: "ما اسم الجامعة السعودية الأولى التي تأسست في الرياض؟",
        options: [
          "جامعة أم القرى",
          "جامعة الإمام محمد بن سعود",
          "جامعة الملك عبدالعزيز",
          "جامعة الملك سعود"
        ],
        correct_answer: "جامعة الملك سعود",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 181,
        question: "ما هي عاصمة مالي؟",
        options: [
          "نيامي",
          "باماكو",
          "واغادوغو",
          "داكار"
        ],
        correct_answer: "باماكو",
        correct_index: 1,
        difficulty: "hard",
        category: "عملات ودول"
      },
      {
        id: 182,
        question: "ما هو الكوكب الذي يُلقب بـ'كوكب الصباح' أو 'نجمة الصباح'؟",
        options: [
          "المشتري",
          "عطارد",
          "المريخ",
          "الزهرة"
        ],
        correct_answer: "الزهرة",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 183,
        question: "ما هو الاسم الذي يدل على اثنين فقط؟",
        options: [
          "الجمع",
          "اسم الجنس",
          "المفرد",
          "المثنى"
        ],
        correct_answer: "المثنى",
        correct_index: 3,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 184,
        question: "ما هي عملة سويسرا؟",
        options: [
          "الدولار",
          "الفرنك السويسري",
          "اليورو",
          "الجنيه"
        ],
        correct_answer: "الفرنك السويسري",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 185,
        question: "ما اسم بطولة كرة القدم التي تجمع المنتخبات العربية معاً كل عدة سنوات؟",
        options: [
          "كأس العرب",
          "كأس الخليج",
          "دوري أبطال أفريقيا",
          "كأس آسيا"
        ],
        correct_answer: "كأس العرب",
        correct_index: 0,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 186,
        question: "ما اسم الحجر الأسود المكرّم الموجود في ركن الكعبة؟",
        options: [
          "مقام إبراهيم",
          "حجر إسماعيل",
          "حجر زمزم",
          "الحجر الأسود"
        ],
        correct_answer: "الحجر الأسود",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 187,
        question: "من هو مؤسس المملكة العربية السعودية؟",
        options: [
          "الملك عبد العزيز بن عبد الرحمن آل سعود",
          "الملك سعود",
          "الملك خالد",
          "الملك فيصل"
        ],
        correct_answer: "الملك عبد العزيز بن عبد الرحمن آل سعود",
        correct_index: 0,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 188,
        question: "ما هو أسلوب 'ما أجمل السماء'؟",
        options: [
          "أسلوب النداء",
          "أسلوب التعجب",
          "أسلوب الاستفهام",
          "أسلوب الشرط"
        ],
        correct_answer: "أسلوب التعجب",
        correct_index: 1,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 189,
        question: "ما هي الدولة التي تُلقب بـ'بلاد الأهرامات'؟",
        options: [
          "الأردن",
          "العراق",
          "السودان",
          "مصر"
        ],
        correct_answer: "مصر",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 190,
        question: "ما هي الجزر السعودية المرجانية التي تُطوَّر ضمن مشروع سياحي فاخر في البحر الأحمر؟",
        options: [
          "مشروع البحر الأحمر (جزر مثل شرمة والوقاد)",
          "جزر فرسان فقط دون مشروع",
          "جزر أملج فقط بلا مشروع مسمى",
          "جزر تاروت"
        ],
        correct_answer: "مشروع البحر الأحمر (جزر مثل شرمة والوقاد)",
        correct_index: 0,
        difficulty: "hard",
        category: "السعودية"
      },
      {
        id: 191,
        question: "ما هي عملة نيجيريا؟",
        options: [
          "الفرنك",
          "النايرا النيجيرية",
          "الجنيه",
          "الراند"
        ],
        correct_answer: "النايرا النيجيرية",
        correct_index: 1,
        difficulty: "hard",
        category: "عملات ودول"
      },
      {
        id: 192,
        question: "من هو القائد الفارسي الذي حرر بني إسرائيل من السبي البابلي؟",
        options: [
          "خشايارشا",
          "قورش الكبير",
          "دارا الأول",
          "حمورابي"
        ],
        correct_answer: "قورش الكبير",
        correct_index: 1,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 193,
        question: "ما هو الاسم المشتق الذي يدل على من قام بالفعل مثل 'كاتب'؟",
        options: [
          "الصفة المشبهة",
          "اسم الآلة",
          "اسم الفاعل",
          "اسم المفعول"
        ],
        correct_answer: "اسم الفاعل",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 194,
        question: "من هو الرئيس الأمريكي الذي قاد الولايات المتحدة في معظم سنوات الحرب العالمية الثانية؟",
        options: [
          "هاري ترومان",
          "فرانكلين روزفلت",
          "ونستون تشرشل",
          "دوايت أيزنهاور"
        ],
        correct_answer: "فرانكلين روزفلت",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 195,
        question: "ما هي التحولات الاقتصادية الكبرى التي بدأت في بريطانيا في القرن الثامن عشر واعتمدت على الآلات؟",
        options: [
          "الثورة الفرنسية",
          "الثورة الصناعية",
          "الثورة الزراعية",
          "ثورة المعلومات"
        ],
        correct_answer: "الثورة الصناعية",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 196,
        question: "ما هو الحرف الذي ينفي الفعل الماضي ويجزم الفعل المضارع بمعنى الماضي؟",
        options: [
          "ما",
          "لا",
          "لم",
          "لن"
        ],
        correct_answer: "لم",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 197,
        question: "ما هو القمر الطبيعي الوحيد لكوكب الأرض؟",
        options: [
          "يوروبا",
          "فوبوس",
          "القمر",
          "تيتان"
        ],
        correct_answer: "القمر",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 198,
        question: "ما اسم الاتفاقية التي وقعتها الدول الأوروبية الكبرى لتقسيم النفوذ في الشرق الأوسط بعد الحرب العالمية الأولى؟",
        options: [
          "اتفاقية سايكس بيكو",
          "وعد بلفور",
          "معاهدة لوزان",
          "معاهدة فرساي"
        ],
        correct_answer: "اتفاقية سايكس بيكو",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 199,
        question: "ما هي عملة الأردن؟",
        options: [
          "الجنيه",
          "الدينار الأردني",
          "الريال",
          "الدرهم"
        ],
        correct_answer: "الدينار الأردني",
        correct_index: 1,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 200,
        question: "ما اسم القارة التي تُعد الأبرد على وجه الأرض؟",
        options: [
          "سيبيريا كجزء من آسيا",
          "غرينلاند",
          "كندا الشمالية",
          "القارة القطبية الجنوبية (أنتاركتيكا)"
        ],
        correct_answer: "القارة القطبية الجنوبية (أنتاركتيكا)",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 201,
        question: "ما هو اسم السنة التي توفيت فيها خديجة وأبو طالب فحزن لها النبي؟",
        options: [
          "عام الفيل",
          "عام الوفود",
          "عام الحزن",
          "عام الحديبية"
        ],
        correct_answer: "عام الحزن",
        correct_index: 2,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 202,
        question: "من هو القائد المقدوني الذي فتح إمبراطورية شاسعة ولُقّب بالأكبر؟",
        options: [
          "هانيبال",
          "الإسكندر الأكبر",
          "يوليوس قيصر",
          "داريوس"
        ],
        correct_answer: "الإسكندر الأكبر",
        correct_index: 1,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 203,
        question: "على من نزل الزبور؟",
        options: [
          "موسى عليه السلام",
          "سليمان عليه السلام",
          "عيسى عليه السلام",
          "داود عليه السلام"
        ],
        correct_answer: "داود عليه السلام",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 204,
        question: "في أي سورة توجد آية الكرسي؟",
        options: [
          "سورة النساء",
          "سورة البقرة",
          "سورة الإسراء",
          "سورة آل عمران"
        ],
        correct_answer: "سورة البقرة",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 205,
        question: "في أي قارة تقع صحراء أتاكاما؟",
        options: [
          "أستراليا",
          "آسيا",
          "أفريقيا",
          "أمريكا الجنوبية"
        ],
        correct_answer: "أمريكا الجنوبية",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 206,
        question: "من هو العالم الذي طوّر نظرية الانتخاب الطبيعي بشكل مستقل موازٍ لداروين؟",
        options: [
          "غريغور مندل",
          "تشارلز داروين نفسه",
          "ألفريد رَسِل والاس",
          "لويس باستور"
        ],
        correct_answer: "ألفريد رَسِل والاس",
        correct_index: 2,
        difficulty: "hard",
        category: "شخصيات"
      },
      {
        id: 207,
        question: "من هو العالم الذي وضع نظرية الجاذبية بعد سقوط التفاحة (بحسب القصة الشهيرة)؟",
        options: [
          "نيكولا تسلا",
          "جاليليو جاليلي",
          "ألبرت أينشتاين",
          "إسحاق نيوتن"
        ],
        correct_answer: "إسحاق نيوتن",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 208,
        question: "في أي مدينة يقع تمثال المسيح الفادي الشهير؟",
        options: [
          "بوينس آيرس",
          "مكسيكو سيتي",
          "ريو دي جانيرو",
          "ساو باولو"
        ],
        correct_answer: "ريو دي جانيرو",
        correct_index: 2,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 209,
        question: "ما هو أول موقع سعودي أُدرج في قائمة اليونسكو للتراث العالمي؟",
        options: [
          "الدرعية التاريخية",
          "مدائن صالح (الحِجر) في العلا",
          "نقوش حائل",
          "جدة التاريخية"
        ],
        correct_answer: "مدائن صالح (الحِجر) في العلا",
        correct_index: 1,
        difficulty: "hard",
        category: "السعودية"
      },
      {
        id: 210,
        question: "من هو أول هداف تاريخي لبطولات كأس العالم لكرة القدم (حتى نهاية 2022)؟",
        options: [
          "رونالدو نازاريو",
          "ميروسلاف كلوزه",
          "غيرد مولر",
          "بيليه"
        ],
        correct_answer: "ميروسلاف كلوزه",
        correct_index: 1,
        difficulty: "hard",
        category: "رياضة"
      },
      {
        id: 211,
        question: "ما هي البطولة الأشهر في رياضة التنس التي تُقام في لندن على العشب؟",
        options: [
          "بطولة أستراليا المفتوحة",
          "بطولة أمريكا المفتوحة",
          "بطولة ويمبلدون",
          "بطولة رولان غاروس"
        ],
        correct_answer: "بطولة ويمبلدون",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 212,
        question: "من هو الكاتب الفرنسي رائد أدب الخيال العلمي صاحب 'رحلة إلى مركز الأرض'؟",
        options: [
          "جول فيرن",
          "إتش جي ويلز",
          "ألكسندر دوما",
          "فيكتور هوغو"
        ],
        correct_answer: "جول فيرن",
        correct_index: 0,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 213,
        question: "ما هي أكثر دول العالم سكاناً؟",
        options: [
          "الهند",
          "الولايات المتحدة",
          "الصين",
          "إندونيسيا"
        ],
        correct_answer: "الهند",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 214,
        question: "من هو مؤسس الدولة السعودية الثانية؟",
        options: [
          "الإمام تركي بن عبدالله",
          "الإمام فيصل بن تركي",
          "الملك عبد العزيز",
          "الإمام محمد بن سعود"
        ],
        correct_answer: "الإمام تركي بن عبدالله",
        correct_index: 0,
        difficulty: "hard",
        category: "السعودية"
      },
      {
        id: 215,
        question: "كم عدد دقائق الساعة؟",
        options: [
          "100 دقيقة",
          "60 دقيقة",
          "30 دقيقة",
          "120 دقيقة"
        ],
        correct_answer: "60 دقيقة",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 216,
        question: "كم تبلغ درجة غليان الماء عند مستوى سطح البحر بالمئوية؟",
        options: [
          "120 درجة مئوية",
          "90 درجة مئوية",
          "80 درجة مئوية",
          "100 درجة مئوية"
        ],
        correct_answer: "100 درجة مئوية",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 217,
        question: "ما اسم الصلح الذي وقعه النبي محمد مع قريش سنة 6 هـ؟",
        options: [
          "صلح المدينة",
          "صلح مكة",
          "صلح خيبر",
          "صلح الحديبية"
        ],
        correct_answer: "صلح الحديبية",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 218,
        question: "ما هي عاصمة إثيوبيا؟",
        options: [
          "أديس أبابا",
          "مكيلي",
          "غوندار",
          "باهر دار"
        ],
        correct_answer: "أديس أبابا",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 219,
        question: "في أي قارة تقع صحراء الربع الخالي؟",
        options: [
          "أفريقيا",
          "آسيا",
          "أوروبا",
          "أستراليا"
        ],
        correct_answer: "آسيا",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 220,
        question: "ما اسم البرج الحديدي الشهير في باريس؟",
        options: [
          "برج بيغ بن",
          "برج خليفة",
          "برج إيفل",
          "الكوليزيوم"
        ],
        correct_answer: "برج إيفل",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 221,
        question: "ما هي أكبر دولة في قارة أفريقيا من حيث المساحة؟",
        options: [
          "الجزائر",
          "ليبيا",
          "مصر",
          "السودان"
        ],
        correct_answer: "الجزائر",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 222,
        question: "من هو مؤذن الحرم المكي الأول؟",
        options: [
          "عبد الله بن أم مكتوم",
          "بلال بن رباح",
          "سعد القرظ",
          "أبو محذورة"
        ],
        correct_answer: "بلال بن رباح",
        correct_index: 1,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 223,
        question: "ما اسم الجامعة السعودية المتخصصة في البترول والمعادن وتقع في الظهران؟",
        options: [
          "جامعة كاوست",
          "جامعة الملك فهد للبترول والمعادن",
          "جامعة الملك سعود",
          "جامعة الإمام عبدالرحمن بن فيصل"
        ],
        correct_answer: "جامعة الملك فهد للبترول والمعادن",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 224,
        question: "من هو الكاتب المسرحي الإنجليزي صاحب 'روميو وجولييت' و'هاملت'؟",
        options: [
          "جورج أورويل",
          "تشارلز ديكنز",
          "أوسكار وايلد",
          "ويليام شكسبير"
        ],
        correct_answer: "ويليام شكسبير",
        correct_index: 3,
        difficulty: "easy",
        category: "شخصيات"
      },
      {
        id: 225,
        question: "ما هي سرعة الضوء تقريباً بالكيلومتر في الثانية؟",
        options: [
          "150 ألف كم/ثانية",
          "30 ألف كم/ثانية",
          "3 آلاف كم/ثانية",
          "300 ألف كم/ثانية"
        ],
        correct_answer: "300 ألف كم/ثانية",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 226,
        question: "ما هو أول بيت وضع للناس للعبادة بحسب القرآن الكريم؟",
        options: [
          "مسجد قباء",
          "الكعبة المشرفة (المسجد الحرام)",
          "المسجد الأقصى",
          "المسجد النبوي"
        ],
        correct_answer: "الكعبة المشرفة (المسجد الحرام)",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 227,
        question: "ما هي عملة قطر؟",
        options: [
          "الجنيه",
          "الدينار",
          "الريال القطري",
          "الدرهم"
        ],
        correct_answer: "الريال القطري",
        correct_index: 2,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 228,
        question: "ما اسم المحسن البديعي الذي يجمع بين كلمتين متضادتين في المعنى مثل 'الليل والنهار'؟",
        options: [
          "المقابلة",
          "الطباق",
          "الجناس",
          "السجع"
        ],
        correct_answer: "الطباق",
        correct_index: 1,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 229,
        question: "ما هي القارة التي تُعرف بالقارة القطبية الجنوبية المتجمدة؟",
        options: [
          "سيبيريا",
          "غرينلاند",
          "القطب الشمالي",
          "أنتاركتيكا"
        ],
        correct_answer: "أنتاركتيكا",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 230,
        question: "ما اسم أول قطار كهربائي سريع يربط بين مكة والمدينة عبر جدة وينبع؟",
        options: [
          "مترو الرياض",
          "قطار الشمال",
          "قطار الدرعية",
          "قطار الحرمين السريع"
        ],
        correct_answer: "قطار الحرمين السريع",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 231,
        question: "ما هي الرؤية الاستراتيجية التي أطلقتها السعودية لتنويع اقتصادها بحلول عام 2030؟",
        options: [
          "خطة التنمية الخمسية",
          "استراتيجية الطاقة المتجددة",
          "رؤية السعودية 2030",
          "برنامج التحول الوطني فقط بلا رؤية شاملة"
        ],
        correct_answer: "رؤية السعودية 2030",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 232,
        question: "ما هو الطائر الذي يشتهر باستخدامه في رياضة الصيد التقليدية السعودية؟",
        options: [
          "البازي وهو اسم آخر للصقر",
          "الحمام",
          "النسر",
          "الصقر"
        ],
        correct_answer: "الصقر",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 233,
        question: "من هو الفرعون الذي عاصر النبي موسى عليه السلام بحسب الرأي الشائع؟",
        options: [
          "خوفو",
          "توت عنخ آمون",
          "أخناتون",
          "رمسيس الثاني"
        ],
        correct_answer: "رمسيس الثاني",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 234,
        question: "ما اسم عاصمة الإمبراطورية البيزنطية التي فتحها العثمانيون عام 1453؟",
        options: [
          "القسطنطينية",
          "الإسكندرية",
          "دمشق",
          "أنطاكية"
        ],
        correct_answer: "القسطنطينية",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 235,
        question: "من هو الزعيم الهندي الذي قاد حركة استقلال الهند بطرق سلمية؟",
        options: [
          "نيلسون مانديلا",
          "جواهر لال نهرو",
          "محمد علي جناح",
          "المهاتما غاندي"
        ],
        correct_answer: "المهاتما غاندي",
        correct_index: 3,
        difficulty: "easy",
        category: "شخصيات"
      },
      {
        id: 236,
        question: "ما هي الغازات المسؤولة أساساً عن ظاهرة الاحتباس الحراري؟",
        options: [
          "ثاني أكسيد الكربون والغازات الدفيئة",
          "الأرجون والنيون",
          "الهيدروجين والهيليوم",
          "الأكسجين والنيتروجين"
        ],
        correct_answer: "ثاني أكسيد الكربون والغازات الدفيئة",
        correct_index: 0,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 237,
        question: "من هو عالم الفيزياء الذي وضع نظرية النسبية؟",
        options: [
          "ألبرت أينشتاين",
          "ستيفن هوكينغ",
          "إسحاق نيوتن",
          "نيلز بور"
        ],
        correct_answer: "ألبرت أينشتاين",
        correct_index: 0,
        difficulty: "easy",
        category: "شخصيات"
      },
      {
        id: 238,
        question: "ما هو النهر الذي يمر عبر عدة عواصم أوروبية مثل فيينا وبودابست وبلغراد؟",
        options: [
          "نهر الراين",
          "نهر الدانوب",
          "نهر السين",
          "نهر الفولغا"
        ],
        correct_answer: "نهر الدانوب",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 239,
        question: "ما هو جمع كلمة 'قلم'؟",
        options: [
          "قلوم",
          "أقالم",
          "أقلام",
          "قلمات"
        ],
        correct_answer: "أقلام",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 240,
        question: "كم عدد أسنان الإنسان البالغ الطبيعية؟",
        options: [
          "24 سناً",
          "28 سناً",
          "36 سناً",
          "32 سناً"
        ],
        correct_answer: "32 سناً",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 241,
        question: "من هو الملك الموكل بقبض الأرواح؟",
        options: [
          "عزرائيل عليه السلام (ملك الموت)",
          "إسرافيل عليه السلام",
          "جبريل عليه السلام",
          "مالك"
        ],
        correct_answer: "عزرائيل عليه السلام (ملك الموت)",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 242,
        question: "ما اسم الحرف الذي تُبنى عليه القافية في آخر البيت الشعري؟",
        options: [
          "الروي",
          "الوزن",
          "العروض",
          "البحر"
        ],
        correct_answer: "الروي",
        correct_index: 0,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 243,
        question: "ما هو الطائر الذي لا يستطيع الطيران ويعيش في القارة القطبية الجنوبية؟",
        options: [
          "النعامة",
          "طائر البطريق",
          "البجع",
          "الدجاج"
        ],
        correct_answer: "طائر البطريق",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 244,
        question: "ما هو اسم المسجد الثالث في الإسلام من حيث الفضل؟",
        options: [
          "المسجد النبوي",
          "مسجد الخيف",
          "المسجد الأقصى",
          "مسجد قباء"
        ],
        correct_answer: "المسجد الأقصى",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 245,
        question: "من هو القائد الذي هزم المغول في معركة عين جالوت؟",
        options: [
          "نور الدين زنكي",
          "الظاهر بيبرس وحده",
          "صلاح الدين الأيوبي",
          "سيف الدين قطز"
        ],
        correct_answer: "سيف الدين قطز",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 246,
        question: "ما هو المعدن الأكثر قيمة والذي يُستخدم غالباً في صناعة المجوهرات؟",
        options: [
          "الحديد",
          "النحاس",
          "الذهب",
          "الفضة"
        ],
        correct_answer: "الذهب",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 247,
        question: "ما هي المنطقة السعودية التي تشتهر بمنتجع 'أبها' الجبلي؟",
        options: [
          "منطقة عسير",
          "منطقة تبوك",
          "المنطقة الشرقية",
          "منطقة الجوف"
        ],
        correct_answer: "منطقة عسير",
        correct_index: 0,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 248,
        question: "كم عدد أركان الإسلام؟",
        options: [
          "أربعة",
          "ستة",
          "سبعة",
          "خمسة"
        ],
        correct_answer: "خمسة",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 249,
        question: "من هو عالم الآثار الذي اكتشف مقبرة توت عنخ آمون؟",
        options: [
          "بيتري",
          "نابليون",
          "شامبليون",
          "هوارد كارتر"
        ],
        correct_answer: "هوارد كارتر",
        correct_index: 3,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 250,
        question: "ما اسم أغلى سباق خيل في العالم من حيث الجوائز ويُقام في دبي؟",
        options: [
          "رويال أسكوت",
          "كأس دبي العالمي",
          "الدربي الأمريكي",
          "كأس ملبورن"
        ],
        correct_answer: "كأس دبي العالمي",
        correct_index: 1,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 251,
        question: "على من نزلت التوراة؟",
        options: [
          "داود عليه السلام",
          "موسى عليه السلام",
          "عيسى عليه السلام",
          "محمد صلى الله عليه وسلم"
        ],
        correct_answer: "موسى عليه السلام",
        correct_index: 1,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 252,
        question: "ما اسم خازن الجنة من الملائكة بحسب المأثور؟",
        options: [
          "مالك",
          "رضوان",
          "منكر",
          "نكير"
        ],
        correct_answer: "رضوان",
        correct_index: 1,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 253,
        question: "من هو آخر الخلفاء الراشدين؟",
        options: [
          "عمر بن الخطاب",
          "عثمان بن عفان",
          "معاوية بن أبي سفيان",
          "علي بن أبي طالب"
        ],
        correct_answer: "علي بن أبي طالب",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 254,
        question: "كم عدد أشواط مباراة كرة القدم؟",
        options: [
          "ثلاثة أشواط",
          "أربعة أشواط",
          "شوطان",
          "شوط واحد"
        ],
        correct_answer: "شوطان",
        correct_index: 2,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 255,
        question: "ما هي الدولة التي تحتوي على أكبر عدد من الجزر في العالم؟",
        options: [
          "اليابان",
          "إندونيسيا",
          "الفلبين",
          "السويد"
        ],
        correct_answer: "السويد",
        correct_index: 3,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 256,
        question: "ما هي إحدى عجائب الدنيا السبع القديمة الموجودة في العراق حالياً حسب الروايات؟",
        options: [
          "أهرامات الجيزة",
          "معبد أرتميس",
          "حدائق بابل المعلقة",
          "تمثال زيوس"
        ],
        correct_answer: "حدائق بابل المعلقة",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 257,
        question: "ما اسم علامة الترقيم التي توضع في نهاية الجملة الخبرية التامة؟",
        options: [
          "علامة التعجب",
          "علامة الاستفهام",
          "النقطة",
          "الفاصلة"
        ],
        correct_answer: "النقطة",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 258,
        question: "ما اسم الزكاة الواجبة عند الفطر من رمضان؟",
        options: [
          "زكاة الأنعام",
          "زكاة الزروع",
          "زكاة الفطر",
          "زكاة المال"
        ],
        correct_answer: "زكاة الفطر",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 259,
        question: "ما هي عاصمة الإمارات العربية المتحدة؟",
        options: [
          "العين",
          "أبوظبي",
          "دبي",
          "الشارقة"
        ],
        correct_answer: "أبوظبي",
        correct_index: 1,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 260,
        question: "ما اسم رياضة القفز بعصا مرنة فوق عارضة مرتفعة؟",
        options: [
          "القفز بالزانة",
          "رمي الرمح",
          "الوثب العالي",
          "الوثب الطويل"
        ],
        correct_answer: "القفز بالزانة",
        correct_index: 0,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 261,
        question: "في أي دولة نشأت رياضة الكريكيت وتُعد من أشهر رياضاتها؟",
        options: [
          "أستراليا",
          "باكستان",
          "الهند",
          "إنجلترا"
        ],
        correct_answer: "إنجلترا",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 262,
        question: "ما هي عاصمة بريطانيا؟",
        options: [
          "لندن",
          "ليفربول",
          "مانشستر",
          "إدنبرة"
        ],
        correct_answer: "لندن",
        correct_index: 0,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 263,
        question: "ما اسم الحرب العالمية التي اندلعت عام 1939؟",
        options: [
          "الحرب الباردة",
          "الحرب العالمية الأولى",
          "الحرب العالمية الثانية",
          "حرب فيتنام"
        ],
        correct_answer: "الحرب العالمية الثانية",
        correct_index: 2,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 264,
        question: "ما هي أكبر المناطق الإدارية السعودية من حيث المساحة؟",
        options: [
          "منطقة تبوك",
          "منطقة الرياض",
          "منطقة مكة المكرمة",
          "المنطقة الشرقية"
        ],
        correct_answer: "المنطقة الشرقية",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 265,
        question: "من هو الرئيس المصري الحائز على جائزة نوبل للسلام مع مناحيم بيغن؟",
        options: [
          "جمال عبد الناصر",
          "حسني مبارك",
          "نجيب محفوظ",
          "أنور السادات"
        ],
        correct_answer: "أنور السادات",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 266,
        question: "ما هو الحيوان الذي يُعرف بأنه سفينة الصحراء؟",
        options: [
          "الحصان",
          "الثعلب",
          "الجمل",
          "الحمار"
        ],
        correct_answer: "الجمل",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 267,
        question: "من هو النادي السعودي الملقب بـ'الأخضر' نسبة للونه في جدة؟",
        options: [
          "نادي الهلال",
          "نادي النصر",
          "نادي الأهلي السعودي",
          "نادي الاتحاد"
        ],
        correct_answer: "نادي الأهلي السعودي",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 268,
        question: "أي المحيطات يحيط بالقارة القطبية الجنوبية؟",
        options: [
          "المحيط الهادئ فقط",
          "المحيط الأطلسي فقط",
          "المحيط المتجمد الجنوبي",
          "المحيط الهندي فقط"
        ],
        correct_answer: "المحيط المتجمد الجنوبي",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 269,
        question: "ما هو اسم البطولة القارية لكرة القدم في أوروبا؟",
        options: [
          "كأس آسيا",
          "دوري أبطال أوروبا",
          "كوبا أمريكا",
          "بطولة أمم أوروبا (اليورو)"
        ],
        correct_answer: "بطولة أمم أوروبا (اليورو)",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 270,
        question: "ما هي المدينة السعودية التي تُعد مركز صناعة النفط الرئيسي في المنطقة الشرقية؟",
        options: [
          "الدمام",
          "الخبر",
          "الظهران",
          "الجبيل"
        ],
        correct_answer: "الظهران",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 271,
        question: "من هو كاتب وحي النبي محمد الأشهر؟",
        options: [
          "زيد بن ثابت",
          "أبي بن كعب",
          "عبد الله بن مسعود",
          "معاذ بن جبل"
        ],
        correct_answer: "زيد بن ثابت",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 272,
        question: "ما هو مضاد كلمة 'بداية'؟",
        options: [
          "وسط",
          "توقف",
          "استمرار",
          "نهاية"
        ],
        correct_answer: "نهاية",
        correct_index: 3,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 273,
        question: "ما هو الاسم الذي يأتي بعد 'كان' وأخواتها ويكون مرفوعاً؟",
        options: [
          "خبر كان",
          "فاعل",
          "اسم كان",
          "مفعول به"
        ],
        correct_answer: "اسم كان",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 274,
        question: "في أي شهر هجري يؤدى فريضة الحج؟",
        options: [
          "ذو الحجة",
          "شوال",
          "رمضان",
          "محرم"
        ],
        correct_answer: "ذو الحجة",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 275,
        question: "من هو الخليفة العباسي الذي شهد عصره أوج ازدهار بيت الحكمة والترجمة؟",
        options: [
          "هارون الرشيد",
          "المعتصم",
          "المأمون",
          "المتوكل"
        ],
        correct_answer: "المأمون",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 276,
        question: "ما هي عاصمة كوريا الشمالية؟",
        options: [
          "هامهونغ",
          "سيول",
          "تشونغجين",
          "بيونغ يانغ"
        ],
        correct_answer: "بيونغ يانغ",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 277,
        question: "ما هي عاصمة إيطاليا؟",
        options: [
          "ميلانو",
          "روما",
          "فينيسيا",
          "نابولي"
        ],
        correct_answer: "روما",
        correct_index: 1,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 278,
        question: "في أي معركة أوقف المسلمون زحف المغول بقيادة سيف الدين قطز؟",
        options: [
          "معركة اليرموك",
          "معركة عين جالوت",
          "معركة بدر",
          "معركة حطين"
        ],
        correct_answer: "معركة عين جالوت",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 279,
        question: "ما اسم الرقصة الشعبية السعودية التقليدية التي تُؤدى بالسيوف في المناسبات؟",
        options: [
          "الزار",
          "العرضة السعودية (العرضة النجدية)",
          "الخبيتي فقط دون تسمية أخرى",
          "الدبكة"
        ],
        correct_answer: "العرضة السعودية (العرضة النجدية)",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 280,
        question: "كم عدد الحكام الأساسيين داخل ملعب كرة القدم؟",
        options: [
          "ثلاثة حكام",
          "أربعة حكام",
          "حكمان",
          "حكم واحد رئيسي (مع مساعدين خارج الملعب)"
        ],
        correct_answer: "حكم واحد رئيسي (مع مساعدين خارج الملعب)",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 281,
        question: "ما اسم اللاعب الذي يحمل الرقم القياسي في عدد الأهداف الدولية لمنتخب بلاده مع البرتغال؟",
        options: [
          "ليونيل ميسي",
          "كريستيانو رونالدو",
          "مارادونا",
          "بيليه"
        ],
        correct_answer: "كريستيانو رونالدو",
        correct_index: 1,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 282,
        question: "من هو مؤلف 'ألفية ابن مالك' في النحو؟",
        options: [
          "ابن مالك",
          "ابن عقيل",
          "سيبويه",
          "الخليل بن أحمد"
        ],
        correct_answer: "ابن مالك",
        correct_index: 0,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 283,
        question: "من هو الصحابي الذي أشرف على جمع القرآن في مصحف واحد موحّد زمن عثمان؟",
        options: [
          "ابن مسعود",
          "معاذ بن جبل",
          "زيد بن ثابت",
          "أبي بن كعب"
        ],
        correct_answer: "زيد بن ثابت",
        correct_index: 2,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 284,
        question: "ما هو الغاز الذي يتنفسه الإنسان ويحتاجه للحياة؟",
        options: [
          "الهيدروجين",
          "النيتروجين",
          "الأكسجين",
          "ثاني أكسيد الكربون"
        ],
        correct_answer: "الأكسجين",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 285,
        question: "ما اسم أكبر جزيرة يمنية تقع في بحر العرب وتشتهر بتنوعها الأحيائي الفريد؟",
        options: [
          "سقطرى",
          "كمران",
          "فرسان",
          "جزيرة زقر"
        ],
        correct_answer: "سقطرى",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 286,
        question: "ما هي عاصمة المملكة العربية السعودية؟",
        options: [
          "الرياض",
          "جدة",
          "الدمام",
          "مكة المكرمة"
        ],
        correct_answer: "الرياض",
        correct_index: 0,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 287,
        question: "ما اسم شبكة النقل العام الجديدة التي افتُتحت في مدينة الرياض؟",
        options: [
          "مترو الرياض",
          "الخط الأزرق العام لمدينة أخرى",
          "مونوريل جدة فقط",
          "قطار الحرمين"
        ],
        correct_answer: "مترو الرياض",
        correct_index: 0,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 288,
        question: "ما هي عاصمة الفلبين؟",
        options: [
          "كيزون",
          "سيبو",
          "دافاو",
          "مانيلا"
        ],
        correct_answer: "مانيلا",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 289,
        question: "ما هي عاصمة نيجيريا؟",
        options: [
          "إبادان",
          "أبوجا",
          "لاغوس",
          "كانو"
        ],
        correct_answer: "أبوجا",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 290,
        question: "من هي الملكة الإنجليزية التي حكمت بريطانيا لأطول فترة قبل إليزابيث الثانية؟",
        options: [
          "إليزابيث الأولى",
          "الملكة فيكتوريا",
          "آن",
          "ماري الأولى"
        ],
        correct_answer: "الملكة فيكتوريا",
        correct_index: 1,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 291,
        question: "ما هو جمع كلمة 'مهندس'؟",
        options: [
          "مهندسات فقط للمذكر",
          "مهاندس",
          "مهندسون",
          "هنادسة"
        ],
        correct_answer: "مهندسون",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 292,
        question: "ما اسم الوادي السعودي الذي سميت باسمه محافظة جنوبية في منطقة الرياض؟",
        options: [
          "وادي حنيفة",
          "وادي نجران",
          "وادي بيشة",
          "وادي الدواسر"
        ],
        correct_answer: "وادي الدواسر",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 293,
        question: "ما هو خط الطول الذي يُحدد بداية التوقيت العالمي (غرينتش)؟",
        options: [
          "خط الاستواء",
          "مدار الجدي",
          "خط غرينتش",
          "مدار السرطان"
        ],
        correct_answer: "خط غرينتش",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 294,
        question: "ما اسم رياضة رمي القرص المعدني الذي تعود جذوره للألعاب الأولمبية القديمة؟",
        options: [
          "رمي المطرقة",
          "رمي القرص",
          "رمي الرمح",
          "دفع الجلة"
        ],
        correct_answer: "رمي القرص",
        correct_index: 1,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 295,
        question: "من هو الفيلسوف اليوناني الذي حُكم عليه بالإعدام بشرب السم لأفكاره؟",
        options: [
          "أرسطو",
          "أفلاطون",
          "فيثاغورس",
          "سقراط"
        ],
        correct_answer: "سقراط",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 296,
        question: "من هو مكتشف اللقاح المضاد لداء الكلَب وأحد رواد علم الجراثيم؟",
        options: [
          "لويس باستور",
          "روبرت كوخ",
          "ألكسندر فلمنغ",
          "إدوارد جينر"
        ],
        correct_answer: "لويس باستور",
        correct_index: 0,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 297,
        question: "من هو قائد الثورة البلشفية الروسية عام 1917؟",
        options: [
          "جوزيف ستالين",
          "نيكولاي الثاني",
          "فلاديمير لينين",
          "ليون تروتسكي"
        ],
        correct_answer: "فلاديمير لينين",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 298,
        question: "من الذي بنى الكعبة بأمر الله مع ابنه؟",
        options: [
          "آدم وحده",
          "موسى وهارون عليهما السلام",
          "نوح وسام عليهما السلام",
          "إبراهيم وإسماعيل عليهما السلام"
        ],
        correct_answer: "إبراهيم وإسماعيل عليهما السلام",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 299,
        question: "من هو العداء الجامايكي الملقب بأسرع رجل في العالم؟",
        options: [
          "كارل لويس",
          "أسافا باول",
          "تايسون غاي",
          "يوسين بولت"
        ],
        correct_answer: "يوسين بولت",
        correct_index: 3,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 300,
        question: "من هو عالم الرياضيات اليوناني صاحب النظرية الشهيرة في المثلث القائم الزاوية؟",
        options: [
          "أرخميدس",
          "أفلاطون",
          "فيثاغورس",
          "إقليدس"
        ],
        correct_answer: "فيثاغورس",
        correct_index: 2,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 301,
        question: "ما هي عاصمة عُمان؟",
        options: [
          "صحار",
          "صلالة",
          "نزوى",
          "مسقط"
        ],
        correct_answer: "مسقط",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 302,
        question: "ما هو الاسم المشتق الذي يدل على أداة يُستعان بها لفعل شيء مثل 'مفتاح'؟",
        options: [
          "اسم الآلة",
          "اسم المفعول",
          "اسم المكان",
          "اسم الفاعل"
        ],
        correct_answer: "اسم الآلة",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 303,
        question: "ما هو الاسم المشتق الذي يدل على مكان وقوع الفعل مثل 'مكتب'؟",
        options: [
          "اسم المكان",
          "اسم الآلة",
          "المصدر الميمي",
          "اسم الزمان"
        ],
        correct_answer: "اسم المكان",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 304,
        question: "من هو ملك المملكة العربية السعودية الحالي؟",
        options: [
          "الملك سلمان بن عبدالعزيز",
          "الملك عبدالله",
          "الملك فهد",
          "الأمير محمد بن سلمان"
        ],
        correct_answer: "الملك سلمان بن عبدالعزيز",
        correct_index: 0,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 305,
        question: "ما اسم الجملة التي تبدأ باسم؟",
        options: [
          "الجملة الاسمية",
          "جملة الصلة",
          "الجملة الفعلية",
          "الجملة الشرطية"
        ],
        correct_answer: "الجملة الاسمية",
        correct_index: 0,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 306,
        question: "من هو الصحابي الملقب بأسد الله وأسد رسوله؟",
        options: [
          "حمزة بن عبد المطلب",
          "خالد بن الوليد",
          "علي بن أبي طالب",
          "سعد بن أبي وقاص"
        ],
        correct_answer: "حمزة بن عبد المطلب",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 307,
        question: "من هو الملك السعودي الذي عُرف بمشاريع التنمية والتعليم الكبرى وتأسيس الجامعات؟",
        options: [
          "الملك عبد العزيز",
          "الملك خالد",
          "الملك سعود",
          "الملك فيصل بن عبد العزيز"
        ],
        correct_answer: "الملك فيصل بن عبد العزيز",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 308,
        question: "ما اسم الوزن الأثقل في تصنيفات الملاكمة؟",
        options: [
          "الوزن الريشة",
          "الوزن الخفيف",
          "الوزن المتوسط",
          "الوزن الثقيل"
        ],
        correct_answer: "الوزن الثقيل",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 309,
        question: "ما هي الدول المستضيفة المشتركة لكأس العالم لكرة القدم لعام 2026؟",
        options: [
          "إسبانيا والبرتغال والمغرب",
          "فرنسا وألمانيا وإيطاليا",
          "الولايات المتحدة وكندا والمكسيك",
          "السعودية ومصر والمغرب"
        ],
        correct_answer: "الولايات المتحدة وكندا والمكسيك",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 310,
        question: "ما هو الكوكب الذي يُلقب بالكوكب الأحمر؟",
        options: [
          "زحل",
          "عطارد",
          "الزهرة",
          "المريخ"
        ],
        correct_answer: "المريخ",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 311,
        question: "ما هو آخر حرف في الأبجدية العربية؟",
        options: [
          "الهاء",
          "الواو",
          "الياء",
          "النون"
        ],
        correct_answer: "الياء",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 312,
        question: "ما هي أكبر دولة في أمريكا الشمالية من حيث المساحة؟",
        options: [
          "كندا",
          "غرينلاند",
          "المكسيك",
          "الولايات المتحدة"
        ],
        correct_answer: "كندا",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 313,
        question: "من هو جد النبي محمد الذي كفله بعد وفاة أمه؟",
        options: [
          "أبو لهب",
          "العباس بن عبد المطلب",
          "أبو طالب",
          "عبد المطلب"
        ],
        correct_answer: "عبد المطلب",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 314,
        question: "ما هو الاسم الذي يدل على أكثر من اثنين في اللغة العربية؟",
        options: [
          "الجمع الملحق",
          "المثنى",
          "الجمع",
          "المفرد"
        ],
        correct_answer: "الجمع",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 315,
        question: "ما هي عاصمة أوغندا؟",
        options: [
          "نيروبي",
          "كمبالا",
          "كيغالي",
          "دار السلام"
        ],
        correct_answer: "كمبالا",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 316,
        question: "ما هي عاصمة كوريا الجنوبية؟",
        options: [
          "دايغو",
          "إنتشون",
          "بوسان",
          "سيول"
        ],
        correct_answer: "سيول",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 317,
        question: "من هو المؤرخ والفيلسوف العربي صاحب كتاب 'المقدمة' الشهير في علم الاجتماع؟",
        options: [
          "المسعودي",
          "ابن خلدون",
          "ابن بطوطة",
          "الطبري"
        ],
        correct_answer: "ابن خلدون",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 318,
        question: "ما هي عاصمة الهند؟",
        options: [
          "بنغالور",
          "كلكتا",
          "مومباي",
          "نيودلهي"
        ],
        correct_answer: "نيودلهي",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 319,
        question: "ما اسم الحجرة التي دفن فيها النبي محمد صلى الله عليه وسلم؟",
        options: [
          "الروضة الشريفة فقط",
          "بيت أبي بكر",
          "حجرة فاطمة",
          "الحجرة النبوية (حجرة عائشة)"
        ],
        correct_answer: "الحجرة النبوية (حجرة عائشة)",
        correct_index: 3,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 320,
        question: "من هو الزعيم النازي الذي قاد ألمانيا في الحرب العالمية الثانية؟",
        options: [
          "فرانكلين روزفلت",
          "أدولف هتلر",
          "جوزيف ستالين",
          "ونستون تشرشل"
        ],
        correct_answer: "أدولف هتلر",
        correct_index: 1,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 321,
        question: "ما اسم أول حرب عالمية تندرج تحتها معارك في عدة قارات وانتهت بمعاهدة فرساي؟",
        options: [
          "الحرب الباردة",
          "الحرب العالمية الثانية",
          "الحرب العالمية الأولى",
          "حرب الخليج"
        ],
        correct_answer: "الحرب العالمية الأولى",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 322,
        question: "ما هي الدولة المستضيفة لكأس العالم لكرة القدم لعام 2018؟",
        options: [
          "البرازيل",
          "روسيا",
          "ألمانيا",
          "قطر"
        ],
        correct_answer: "روسيا",
        correct_index: 1,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 323,
        question: "ما اسم المنظمة الدولية التي تأسست بعد الحرب العالمية الثانية للحفاظ على السلم العالمي؟",
        options: [
          "الاتحاد الأوروبي",
          "عصبة الأمم",
          "الأمم المتحدة",
          "الناتو"
        ],
        correct_answer: "الأمم المتحدة",
        correct_index: 2,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 324,
        question: "من هو العالم المسلم الذي يُعد أباً لعلم الجراحة الحديث؟",
        options: [
          "الزهراوي",
          "ابن النفيس",
          "الرازي",
          "ابن سينا"
        ],
        correct_answer: "الزهراوي",
        correct_index: 0,
        difficulty: "hard",
        category: "ثقافة عامة"
      },
      {
        id: 325,
        question: "ما هي عجيبة الدنيا القديمة الوحيدة التي ما زالت قائمة حتى اليوم؟",
        options: [
          "منارة الإسكندرية",
          "تمثال رودس",
          "حدائق بابل المعلقة",
          "أهرامات الجيزة"
        ],
        correct_answer: "أهرامات الجيزة",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 326,
        question: "من هي ملكة تدمر السورية التي تحدت الإمبراطورية الرومانية؟",
        options: [
          "حتشبسوت",
          "كليوباترا",
          "زنوبيا",
          "بلقيس"
        ],
        correct_answer: "زنوبيا",
        correct_index: 2,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 327,
        question: "ما اسم مملكة سبأ القديمة التي اشتهرت بسد مأرب في اليمن؟",
        options: [
          "مملكة سبأ",
          "مملكة الأنباط",
          "مملكة حمير",
          "مملكة معين"
        ],
        correct_answer: "مملكة سبأ",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 328,
        question: "ما هي عملة لبنان؟",
        options: [
          "الدينار",
          "الليرة اللبنانية",
          "الريال",
          "الجنيه"
        ],
        correct_answer: "الليرة اللبنانية",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 329,
        question: "ما هي عاصمة النرويج؟",
        options: [
          "تروندهايم",
          "ستافانغر",
          "أوسلو",
          "بيرغن"
        ],
        correct_answer: "أوسلو",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 330,
        question: "من هو اللاعب الذي يُلقب بـ'الأسطورة' وفاز بكأس العالم ثلاث مرات مع البرازيل؟",
        options: [
          "بيكنباور",
          "بيليه",
          "رونالدو",
          "مارادونا"
        ],
        correct_answer: "بيليه",
        correct_index: 1,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 331,
        question: "ما اسم الجملة التي تبدأ بفعل؟",
        options: [
          "الجملة الفعلية",
          "الجملة الاسمية",
          "جملة الحال",
          "جملة الصفة"
        ],
        correct_answer: "الجملة الفعلية",
        correct_index: 0,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 332,
        question: "من هو الفيلسوف الأندلسي المسلم الذي شرح فلسفة أرسطو وأثّر في أوروبا؟",
        options: [
          "ابن خلدون",
          "الفارابي",
          "ابن سينا",
          "ابن رشد"
        ],
        correct_answer: "ابن رشد",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 333,
        question: "من هو أديب نوبل المصري الوحيد في الأدب؟",
        options: [
          "طه حسين",
          "نجيب محفوظ",
          "عباس العقاد",
          "توفيق الحكيم"
        ],
        correct_answer: "نجيب محفوظ",
        correct_index: 1,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 334,
        question: "من هو أول من أسلم من الصبيان؟",
        options: [
          "أبو بكر الصديق",
          "عثمان بن عفان",
          "علي بن أبي طالب",
          "زيد بن حارثة"
        ],
        correct_answer: "علي بن أبي طالب",
        correct_index: 2,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 335,
        question: "من هو القائد القرطاجي الذي عبر جبال الألب بالفيلة لمحاربة روما؟",
        options: [
          "هانيبال",
          "سكيبيو",
          "الإسكندر الأكبر",
          "يوليوس قيصر"
        ],
        correct_answer: "هانيبال",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 336,
        question: "في أي دولة تقع قناة بنما؟",
        options: [
          "نيكاراغوا",
          "بنما",
          "كوستاريكا",
          "كولومبيا"
        ],
        correct_answer: "بنما",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 337,
        question: "ما اسم القنبلة التي أُلقيت على مدينتي هيروشيما وناغازاكي اليابانيتين؟",
        options: [
          "القنبلة الهيدروجينية",
          "قنبلة عنقودية",
          "قنبلة نابالم",
          "القنبلة الذرية (النووية)"
        ],
        correct_answer: "القنبلة الذرية (النووية)",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 338,
        question: "من هو صاحب معلقة 'قفا نبك من ذكرى حبيب ومنزل'؟",
        options: [
          "عنترة بن شداد",
          "زهير بن أبي سلمى",
          "طرفة بن العبد",
          "امرؤ القيس"
        ],
        correct_answer: "امرؤ القيس",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 339,
        question: "ما اسم رياضة المصارعة اليابانية التقليدية التي يتنافس فيها مصارعون ضخام الحجم؟",
        options: [
          "الكيندو",
          "الأيكيدو",
          "السومو",
          "الجودو"
        ],
        correct_answer: "السومو",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 340,
        question: "ما هي عاصمة جنوب أفريقيا (التشريعية)؟",
        options: [
          "بريتوريا",
          "كيب تاون",
          "جوهانسبرغ",
          "بلومفونتين"
        ],
        correct_answer: "كيب تاون",
        correct_index: 1,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 341,
        question: "من هو المستكشف الذي اكتشف طريق رأس الرجاء الصالح إلى الهند؟",
        options: [
          "ماجلان",
          "كولومبوس",
          "فاسكو دا جاما",
          "كوك"
        ],
        correct_answer: "فاسكو دا جاما",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 342,
        question: "ما اسم الاسم الجديد الذي أُطلق على القسطنطينية بعد الفتح العثماني؟",
        options: [
          "أنقرة",
          "إسطنبول",
          "بورصة",
          "إزمير"
        ],
        correct_answer: "إسطنبول",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 343,
        question: "ما اسم الحرب التي قامت إثرها دولة إسرائيل عام 1948؟",
        options: [
          "حرب أكتوبر",
          "حرب النكبة (حرب 1948)",
          "حرب النكسة",
          "حرب السويس"
        ],
        correct_answer: "حرب النكبة (حرب 1948)",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 344,
        question: "ما هو العضو المسؤول عن تنقية الدم من السموم في الجسم؟",
        options: [
          "القلب",
          "الكبد",
          "الطحال",
          "المعدة"
        ],
        correct_answer: "الكبد",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 345,
        question: "ما هو الاسم الذي يقع بعد الفعل ويدل على من وقع عليه الفعل؟",
        options: [
          "نائب الفاعل",
          "المفعول به",
          "الفاعل",
          "التمييز"
        ],
        correct_answer: "المفعول به",
        correct_index: 1,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 346,
        question: "ما اسم الخط العربي الشائع في الطباعة والصحف؟",
        options: [
          "خط الفارسي",
          "خط الديواني",
          "الخط الكوفي",
          "خط النسخ"
        ],
        correct_answer: "خط النسخ",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 347,
        question: "كم عدد ركعات صلاة الظهر؟",
        options: [
          "ركعتان",
          "أربع ركعات",
          "خمس ركعات",
          "ثلاث ركعات"
        ],
        correct_answer: "أربع ركعات",
        correct_index: 1,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 348,
        question: "ما هي السورة التي ذُكرت فيها البسملة مرتين؟",
        options: [
          "سورة يوسف",
          "سورة النمل",
          "سورة الفاتحة",
          "سورة التوبة"
        ],
        correct_answer: "سورة النمل",
        correct_index: 1,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 349,
        question: "كم عدد الدول التي يمر بها خط الاستواء تقريباً؟",
        options: [
          "5 دول",
          "13 دولة",
          "30 دولة",
          "20 دولة"
        ],
        correct_answer: "13 دولة",
        correct_index: 1,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 350,
        question: "من هو مؤسس شركة مايكروسوفت؟",
        options: [
          "ستيف جوبز",
          "مارك زوكربيرغ",
          "إيلون ماسك",
          "بيل غيتس"
        ],
        correct_answer: "بيل غيتس",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 351,
        question: "من هو سائق الفورمولا 1 البريطاني الذي تعادل مع شوماخر في عدد البطولات؟",
        options: [
          "نيكو روزبرغ",
          "فرناندو ألونسو",
          "لويس هاميلتون",
          "ماكس فيرستابن"
        ],
        correct_answer: "لويس هاميلتون",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 352,
        question: "ما هو الحرف الذي يزاد في آخر الاسم النكرة المنصوب للدلالة على التنوين بالفتح؟",
        options: [
          "الهمزة",
          "الياء",
          "الواو",
          "الألف"
        ],
        correct_answer: "الألف",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 353,
        question: "من هو الإمبراطور الروماني الذي اعتنق المسيحية وجعلها ديناً رسمياً تقريباً؟",
        options: [
          "قسطنطين الأول",
          "يوليوس قيصر",
          "أغسطس",
          "نيرون"
        ],
        correct_answer: "قسطنطين الأول",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 354,
        question: "ما هو أصلب معدن طبيعي معروف على وجه الأرض؟",
        options: [
          "الذهب",
          "الألماس",
          "الحديد",
          "الكوارتز"
        ],
        correct_answer: "الألماس",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 355,
        question: "ما اسم طبقة الغلاف الجوي التي تحمي الأرض من الأشعة فوق البنفسجية؟",
        options: [
          "الغلاف المغناطيسي",
          "طبقة الأوزون",
          "الأيونوسفير",
          "طبقة التروبوسفير فقط"
        ],
        correct_answer: "طبقة الأوزون",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 356,
        question: "كم عدد لاعبي فريق كرة القدم في الملعب لكل فريق؟",
        options: [
          "10 لاعبين",
          "12 لاعباً",
          "11 لاعباً",
          "9 لاعبين"
        ],
        correct_answer: "11 لاعباً",
        correct_index: 2,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 357,
        question: "من هو مؤسس المذهب الحنبلي؟",
        options: [
          "الإمام أبو حنيفة",
          "الإمام أحمد بن حنبل",
          "الإمام الشافعي",
          "الإمام مالك"
        ],
        correct_answer: "الإمام أحمد بن حنبل",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 358,
        question: "ما هو نوع الأدب الذي يُكتب فيه الكلام موزوناً مقفى؟",
        options: [
          "الخطابة",
          "النثر",
          "الشعر",
          "المقالة"
        ],
        correct_answer: "الشعر",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 359,
        question: "ما هي عاصمة روسيا؟",
        options: [
          "قازان",
          "موسكو",
          "نوفوسيبيرسك",
          "سانت بطرسبرغ"
        ],
        correct_answer: "موسكو",
        correct_index: 1,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 360,
        question: "ما هي عملة الصين؟",
        options: [
          "الروبية",
          "الوون",
          "الين",
          "اليوان الصيني"
        ],
        correct_answer: "اليوان الصيني",
        correct_index: 3,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 361,
        question: "ما هي عاصمة كوبا؟",
        options: [
          "بوغوتا",
          "كاراكاس",
          "سانتياغو",
          "هافانا"
        ],
        correct_answer: "هافانا",
        correct_index: 3,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 362,
        question: "من هي المطربة اللبنانية الملقبة بـ'سفيرة الأغنية اللبنانية للعالم'؟",
        options: [
          "وردة الجزائرية",
          "نجاة الصغيرة",
          "أم كلثوم",
          "فيروز"
        ],
        correct_answer: "فيروز",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 363,
        question: "ما هو العلم الذي يبحث في شرح معاني آيات القرآن؟",
        options: [
          "علم أصول الفقه",
          "علم التجويد",
          "علم الحديث",
          "علم التفسير"
        ],
        correct_answer: "علم التفسير",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 364,
        question: "ما اسم أشهر بحر شعري يُلقب بـ'بحر الشعراء'؟",
        options: [
          "بحر الوافر",
          "بحر الطويل",
          "بحر الكامل",
          "بحر البسيط"
        ],
        correct_answer: "بحر الطويل",
        correct_index: 1,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 365,
        question: "ما هو المفعول الذي يدل على سبب وقوع الفعل؟",
        options: [
          "المفعول فيه",
          "المفعول معه",
          "المفعول المطلق",
          "المفعول لأجله"
        ],
        correct_answer: "المفعول لأجله",
        correct_index: 3,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 366,
        question: "ما هو المضيق الذي يقع بين إيران وعُمان ويُعد ممراً مهماً للنفط؟",
        options: [
          "مضيق جبل طارق",
          "مضيق هرمز",
          "مضيق باب المندب",
          "مضيق ملقا"
        ],
        correct_answer: "مضيق هرمز",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 367,
        question: "ما اسم النثر الفني الذي يحمل حكماً ومواعظ ويُنسب فيه الحيوان بطولة القصة؟",
        options: [
          "مقامات الحريري",
          "المعلقات",
          "كليلة ودمنة",
          "ألف ليلة وليلة"
        ],
        correct_answer: "كليلة ودمنة",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 368,
        question: "ما اسم الحرب التي غزا فيها العراق الكويت عام 1990؟",
        options: [
          "حرب أكتوبر",
          "حرب الخليج الثانية (غزو الكويت)",
          "الحرب العراقية الإيرانية",
          "حرب الخليج الأولى"
        ],
        correct_answer: "حرب الخليج الثانية (غزو الكويت)",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 369,
        question: "ما هي عملة تركيا؟",
        options: [
          "اليورو",
          "الدينار",
          "الدرهم",
          "الليرة التركية"
        ],
        correct_answer: "الليرة التركية",
        correct_index: 3,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 370,
        question: "كم عدد الصلوات المفروضة في اليوم والليلة؟",
        options: [
          "ست صلوات",
          "أربع صلوات",
          "خمس صلوات",
          "ثلاث صلوات"
        ],
        correct_answer: "خمس صلوات",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 371,
        question: "ما هي عملة الهند؟",
        options: [
          "الروبية الهندية",
          "الين",
          "الوون",
          "اليوان"
        ],
        correct_answer: "الروبية الهندية",
        correct_index: 0,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 372,
        question: "ما اسم العملية التي تحول فيها النباتات ضوء الشمس إلى غذاء؟",
        options: [
          "التخمر",
          "التنفس الخلوي",
          "التمثيل الضوئي (البناء الضوئي)",
          "التبخر"
        ],
        correct_answer: "التمثيل الضوئي (البناء الضوئي)",
        correct_index: 2,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 373,
        question: "ما اسم رياضة الدفاع عن النفس الكورية المعروفة بالركلات العالية؟",
        options: [
          "التايكوندو",
          "الجودو",
          "الكاراتيه",
          "الأيكيدو"
        ],
        correct_answer: "التايكوندو",
        correct_index: 0,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 374,
        question: "ما هو الحيوان الذي يُلقب بملك الغابة؟",
        options: [
          "الأسد",
          "الفيل",
          "الفهد",
          "النمر"
        ],
        correct_answer: "الأسد",
        correct_index: 0,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 375,
        question: "في أي عام تم تحرير الكويت من الاحتلال العراقي؟",
        options: [
          "1995",
          "1990",
          "1993",
          "1991"
        ],
        correct_answer: "1991",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 376,
        question: "ما هي أكبر قارة في العالم من حيث المساحة؟",
        options: [
          "آسيا",
          "أوروبا",
          "أفريقيا",
          "أمريكا الشمالية"
        ],
        correct_answer: "آسيا",
        correct_index: 0,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 377,
        question: "من هو الملاكم الأمريكي الأسطوري الملقب بـ'الأعظم' محمد علي كلاي؟",
        options: [
          "فلويد مايويذر",
          "مانو باكياو",
          "مايك تايسون",
          "محمد علي"
        ],
        correct_answer: "محمد علي",
        correct_index: 3,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 378,
        question: "من هو الملك البابلي الذي وضع أشهر مجموعة قوانين في التاريخ القديم؟",
        options: [
          "نبوخذ نصر",
          "حمورابي",
          "آشور بانيبال",
          "سرجون الأكبر"
        ],
        correct_answer: "حمورابي",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 379,
        question: "ما هي عاصمة غانا؟",
        options: [
          "أكرا",
          "سيكوندي",
          "كوماسي",
          "تامالي"
        ],
        correct_answer: "أكرا",
        correct_index: 0,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 380,
        question: "من هو القائد الذي هزم الصليبيين واسترد بيت المقدس؟",
        options: [
          "صلاح الدين الأيوبي",
          "نور الدين زنكي",
          "سيف الدين قطز",
          "الظاهر بيبرس"
        ],
        correct_answer: "صلاح الدين الأيوبي",
        correct_index: 0,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 381,
        question: "ما هي عاصمة ماليزيا؟",
        options: [
          "ملقا",
          "بينانغ",
          "كوالالمبور",
          "جوهور بارو"
        ],
        correct_answer: "كوالالمبور",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 382,
        question: "من هو مؤسس الدولة الأموية؟",
        options: [
          "عبد الملك بن مروان",
          "عمر بن عبد العزيز",
          "الوليد بن عبد الملك",
          "معاوية بن أبي سفيان"
        ],
        correct_answer: "معاوية بن أبي سفيان",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 383,
        question: "ما هو التقويم الذي يبدأ بالهجرة النبوية؟",
        options: [
          "التقويم القمري الصيني",
          "التقويم الميلادي",
          "التقويم الفارسي",
          "التقويم الهجري"
        ],
        correct_answer: "التقويم الهجري",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 384,
        question: "ما هو الأسلوب الذي يُستخدم لطلب الفعل مباشرة مثل 'اجلس'؟",
        options: [
          "أسلوب التمني",
          "أسلوب النهي",
          "أسلوب الاستفهام",
          "أسلوب الأمر"
        ],
        correct_answer: "أسلوب الأمر",
        correct_index: 3,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 385,
        question: "ما هي أصغر قارة في العالم؟",
        options: [
          "أوروبا",
          "أنتاركتيكا",
          "أمريكا الجنوبية",
          "أستراليا"
        ],
        correct_answer: "أستراليا",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 386,
        question: "ما هي الدولة المستضيفة لكأس العالم لكرة القدم لعام 2022؟",
        options: [
          "الإمارات",
          "قطر",
          "روسيا",
          "السعودية"
        ],
        correct_answer: "قطر",
        correct_index: 1,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 387,
        question: "ما اسم الجزر اليونانية الشهيرة بالمنازل البيضاء والزرقاء؟",
        options: [
          "سانتوريني",
          "رودس",
          "ميكونوس",
          "كريت"
        ],
        correct_answer: "سانتوريني",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 388,
        question: "ما هي الحروف التي تجزم الفعل المضارع في جملة واحدة (فعل الشرط وجوابه)؟",
        options: [
          "سوف والسين",
          "أن ولن وكي",
          "إذن وربما",
          "إن ومن وما وأينما وحروف الشرط الجازمة"
        ],
        correct_answer: "إن ومن وما وأينما وحروف الشرط الجازمة",
        correct_index: 3,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 389,
        question: "ما هو الشطر الشرقي من الإمبراطورية الرومانية الذي استمر بعد سقوط روما الغربية؟",
        options: [
          "الإمبراطورية البيزنطية",
          "الإمبراطورية الفارسية",
          "الإمبراطورية المغولية",
          "الإمبراطورية الأموية"
        ],
        correct_answer: "الإمبراطورية البيزنطية",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 390,
        question: "ما هي عاصمة تركيا؟",
        options: [
          "إزمير",
          "أنقرة",
          "إسطنبول",
          "أنطاليا"
        ],
        correct_answer: "أنقرة",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 391,
        question: "ما هي عملة البحرين؟",
        options: [
          "الريال",
          "الجنيه",
          "الدينار البحريني",
          "الدرهم"
        ],
        correct_answer: "الدينار البحريني",
        correct_index: 2,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 392,
        question: "ما اسم المسجد الذي بناه النبي محمد أول ما وصل المدينة؟",
        options: [
          "المسجد الأقصى",
          "مسجد قباء",
          "المسجد الحرام",
          "المسجد النبوي"
        ],
        correct_answer: "مسجد قباء",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 393,
        question: "ما هي التقنية الحديثة المستخدمة لمراجعة القرارات الحكمية في كرة القدم؟",
        options: [
          "تقنية خط المرمى فقط",
          "الحكم الرابع",
          "تقنية الفيديو المساعد (VAR)",
          "الراية الإلكترونية"
        ],
        correct_answer: "تقنية الفيديو المساعد (VAR)",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 394,
        question: "من هو مؤسس المذهب الشافعي؟",
        options: [
          "الإمام أحمد بن حنبل",
          "الإمام مالك",
          "الإمام محمد بن إدريس الشافعي",
          "الإمام أبو حنيفة"
        ],
        correct_answer: "الإمام محمد بن إدريس الشافعي",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 395,
        question: "ما هو أسرع حيوان بري في العالم؟",
        options: [
          "الفهد المرقط",
          "الفهد الصياد (الشيتا)",
          "الحصان",
          "الأسد"
        ],
        correct_answer: "الفهد الصياد (الشيتا)",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 396,
        question: "ما اسم الحرب التي دارت بين إيران والعراق في ثمانينيات القرن الماضي؟",
        options: [
          "حرب أكتوبر",
          "الحرب الأهلية اللبنانية",
          "الحرب العراقية الإيرانية",
          "حرب الخليج الثانية"
        ],
        correct_answer: "الحرب العراقية الإيرانية",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 397,
        question: "ما اسم الاتحاد الذي انهار عام 1991 وضم عدة جمهوريات شيوعية؟",
        options: [
          "يوغوسلافيا",
          "الاتحاد السوفيتي",
          "الاتحاد الأوروبي",
          "حلف وارسو فقط كتحالف عسكري"
        ],
        correct_answer: "الاتحاد السوفيتي",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 398,
        question: "ما اسم اليوم الذي يسبق يوم النحر ويقف فيه الحجاج بعرفة؟",
        options: [
          "يوم النحر",
          "يوم الجمعة",
          "يوم عرفة",
          "يوم التروية"
        ],
        correct_answer: "يوم عرفة",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 399,
        question: "ما هي عاصمة الجزائر؟",
        options: [
          "الجزائر",
          "وهران",
          "قسنطينة",
          "عنابة"
        ],
        correct_answer: "الجزائر",
        correct_index: 0,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 400,
        question: "ما هي عاصمة سويسرا؟",
        options: [
          "جنيف",
          "برن",
          "زيورخ",
          "بازل"
        ],
        correct_answer: "برن",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 401,
        question: "ما هي عاصمة أيرلندا؟",
        options: [
          "كورك",
          "ليمريك",
          "غالواي",
          "دبلن"
        ],
        correct_answer: "دبلن",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 402,
        question: "ما اسم علامة الترقيم التي تفصل بين أجزاء الجملة المتشابهة؟",
        options: [
          "الشرطة",
          "علامة التعجب",
          "النقطة",
          "الفاصلة"
        ],
        correct_answer: "الفاصلة",
        correct_index: 3,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 403,
        question: "من هو النبي الذي رمي في الجب من إخوته؟",
        options: [
          "بنيامين",
          "يعقوب عليه السلام",
          "إسحاق عليه السلام",
          "يوسف عليه السلام"
        ],
        correct_answer: "يوسف عليه السلام",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 404,
        question: "ما اسم الوثيقة التي أعلنت استقلال الولايات المتحدة الأمريكية عن بريطانيا؟",
        options: [
          "معاهدة باريس",
          "الدستور الأمريكي",
          "إعلان الاستقلال الأمريكي",
          "ميثاق الحقوق"
        ],
        correct_answer: "إعلان الاستقلال الأمريكي",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 405,
        question: "كم عدد غرف القلب البشري؟",
        options: [
          "غرفتان",
          "ثلاث غرف",
          "أربع غرف",
          "خمس غرف"
        ],
        correct_answer: "أربع غرف",
        correct_index: 2,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 406,
        question: "ما هي وحدة قياس درجة الحرارة الأكثر شيوعاً عالمياً؟",
        options: [
          "فهرنهايت فقط عالمياً",
          "كلفن فقط للاستخدام اليومي",
          "بار",
          "درجة مئوية (سلسيوس)"
        ],
        correct_answer: "درجة مئوية (سلسيوس)",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 407,
        question: "ما هو الجزء من النبات المسؤول عن عملية التمثيل الضوئي بشكل رئيسي؟",
        options: [
          "الجذور",
          "الثمار",
          "الأوراق",
          "الساق"
        ],
        correct_answer: "الأوراق",
        correct_index: 2,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 408,
        question: "ما اسم أول فيلم سعودي طويل حقق شهرة عالمية وعُرض في مهرجانات دولية عام 2012؟",
        options: [
          "الطريق إلى الرياض",
          "وجدة",
          "بركة يقابل بركة",
          "شمس"
        ],
        correct_answer: "وجدة",
        correct_index: 1,
        difficulty: "hard",
        category: "السعودية"
      },
      {
        id: 409,
        question: "من هو الملك الموكل بالمطر والرزق؟",
        options: [
          "إسرافيل عليه السلام",
          "ميكائيل عليه السلام",
          "مالك",
          "جبريل عليه السلام"
        ],
        correct_answer: "ميكائيل عليه السلام",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 410,
        question: "على من نزلت صحف إبراهيم؟",
        options: [
          "إبراهيم عليه السلام",
          "إسماعيل عليه السلام",
          "آدم عليه السلام",
          "موسى عليه السلام"
        ],
        correct_answer: "إبراهيم عليه السلام",
        correct_index: 0,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 411,
        question: "ما هو مضاد كلمة 'سريع'؟",
        options: [
          "بطيء",
          "ساكن",
          "متأخر",
          "ثقيل"
        ],
        correct_answer: "بطيء",
        correct_index: 0,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 412,
        question: "من هو رئيس وزراء بريطانيا الذي قاد الحلفاء خلال الحرب العالمية الثانية؟",
        options: [
          "ونستون تشرشل",
          "فرانكلين روزفلت",
          "نيفيل تشامبرلين",
          "أدولف هتلر"
        ],
        correct_answer: "ونستون تشرشل",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 413,
        question: "ما هي عاصمة هولندا؟",
        options: [
          "روتردام",
          "أوتريخت",
          "لاهاي",
          "أمستردام"
        ],
        correct_answer: "أمستردام",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 414,
        question: "على من نزل الإنجيل؟",
        options: [
          "يحيى عليه السلام",
          "داود عليه السلام",
          "عيسى عليه السلام",
          "موسى عليه السلام"
        ],
        correct_answer: "عيسى عليه السلام",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 415,
        question: "من هو الشاعر الملقب بأمير الشعراء في العصر الحديث؟",
        options: [
          "حافظ إبراهيم",
          "أحمد شوقي",
          "البحتري",
          "المتنبي"
        ],
        correct_answer: "أحمد شوقي",
        correct_index: 1,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 416,
        question: "من هي أول من أسلم من النساء؟",
        options: [
          "فاطمة بنت محمد",
          "عائشة بنت أبي بكر",
          "أم سلمة",
          "خديجة بنت خويلد"
        ],
        correct_answer: "خديجة بنت خويلد",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 417,
        question: "من هو العالم المسلم الذي اكتشف الدورة الدموية الصغرى (الرئوية)؟",
        options: [
          "ابن سينا",
          "ابن النفيس",
          "جابر بن حيان",
          "الرازي"
        ],
        correct_answer: "ابن النفيس",
        correct_index: 1,
        difficulty: "hard",
        category: "ثقافة عامة"
      },
      {
        id: 418,
        question: "ما هو الكوكب الأقرب إلى الشمس؟",
        options: [
          "الزهرة",
          "المريخ",
          "الأرض",
          "عطارد"
        ],
        correct_answer: "عطارد",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 419,
        question: "ما اسم الأسرة الحاكمة التي أسست دولة المماليك في مصر والشام؟",
        options: [
          "الفاطميون",
          "الأيوبيون",
          "العباسيون",
          "المماليك"
        ],
        correct_answer: "المماليك",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 420,
        question: "ما هو المفعول الذي يدل على زمان أو مكان وقوع الفعل ويُسمى أيضاً ظرفاً؟",
        options: [
          "المفعول المطلق",
          "المفعول معه",
          "المفعول لأجله",
          "المفعول فيه (الظرف)"
        ],
        correct_answer: "المفعول فيه (الظرف)",
        correct_index: 3,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 421,
        question: "من هو القائد الذي أسس إمبراطورية تيمورية واجتاح أجزاء واسعة من آسيا؟",
        options: [
          "جنكيز خان",
          "هولاكو",
          "بابر",
          "تيمورلنك"
        ],
        correct_answer: "تيمورلنك",
        correct_index: 3,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 422,
        question: "كم النسبة المئوية لزكاة المال (الفضة/الذهب) بشكل عام؟",
        options: [
          "5%",
          "2.5%",
          "1%",
          "10%"
        ],
        correct_answer: "2.5%",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 423,
        question: "ما هي عاصمة تشيلي؟",
        options: [
          "بوينس آيرس",
          "ليما",
          "كيتو",
          "سانتياغو"
        ],
        correct_answer: "سانتياغو",
        correct_index: 3,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 424,
        question: "ما هي المدينة التي تُلقب بـ'مدينة الضوء والحب'؟",
        options: [
          "براغ",
          "باريس",
          "روما",
          "فيينا"
        ],
        correct_answer: "باريس",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 425,
        question: "ما هي أكبر دولة في العالم من حيث المساحة؟",
        options: [
          "الصين",
          "الولايات المتحدة",
          "كندا",
          "روسيا"
        ],
        correct_answer: "روسيا",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 426,
        question: "ما هو الخط الذي يقسم الكرة الأرضية إلى نصفين شمالي وجنوبي؟",
        options: [
          "خط الاستواء",
          "مدار الجدي",
          "خط غرينتش",
          "مدار السرطان"
        ],
        correct_answer: "خط الاستواء",
        correct_index: 0,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 427,
        question: "ما هي أكبر دولة في قارة أوروبا من حيث المساحة (باستثناء روسيا)؟",
        options: [
          "إسبانيا",
          "السويد",
          "فرنسا",
          "أوكرانيا"
        ],
        correct_answer: "أوكرانيا",
        correct_index: 3,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 428,
        question: "في أي مدينة أُقيمت الألعاب الأولمبية الصيفية لعام 2020 (أُجّلت لـ2021)؟",
        options: [
          "ريو دي جانيرو",
          "طوكيو",
          "باريس",
          "لندن"
        ],
        correct_answer: "طوكيو",
        correct_index: 1,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 429,
        question: "ما اسم أول محمية طبيعية ملكية كبرى أُعلنت في المملكة وتحمل اسم الملك سلمان؟",
        options: [
          "محمية الإمام تركي بن عبدالله",
          "محمية نجد الملكية",
          "محمية الأمير محمد بن سلمان",
          "محمية الملك سلمان بن عبدالعزيز الملكية"
        ],
        correct_answer: "محمية الملك سلمان بن عبدالعزيز الملكية",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 430,
        question: "من هو الإمبراطور الروماني الذي اغتيل على يد مجلس الشيوخ ومن بينهم بروتوس؟",
        options: [
          "قسطنطين",
          "أغسطس",
          "نيرون",
          "يوليوس قيصر"
        ],
        correct_answer: "يوليوس قيصر",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 431,
        question: "ما هو الضمير الذي يعود على من نتحدث إليه مثل 'أنتَ'؟",
        options: [
          "ضمير المتكلم",
          "ضمير الغائب",
          "ضمير المخاطب",
          "اسم الموصول"
        ],
        correct_answer: "ضمير المخاطب",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 432,
        question: "من هو العالم المصري الحائز على جائزة نوبل في الكيمياء؟",
        options: [
          "نجيب محفوظ",
          "أحمد زويل",
          "توكل كرمان",
          "أنور السادات"
        ],
        correct_answer: "أحمد زويل",
        correct_index: 1,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 433,
        question: "ما اسم الظاهرة التي يختفي فيها القمر خلف ظل الأرض؟",
        options: [
          "خسوف القمر",
          "المد والجزر",
          "كسوف الشمس",
          "الشفق القطبي"
        ],
        correct_answer: "خسوف القمر",
        correct_index: 0,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 434,
        question: "ما هو الحرف الذي ينفي الفعل المضارع ويدل على المستقبل؟",
        options: [
          "لم",
          "لا",
          "ما",
          "لن"
        ],
        correct_answer: "لن",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 435,
        question: "ما هو جمع كلمة 'أب'؟",
        options: [
          "أبات",
          "أبون",
          "آباء",
          "أبوات"
        ],
        correct_answer: "آباء",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 436,
        question: "من هو مؤلف رواية 'البؤساء' الفرنسية الشهيرة؟",
        options: [
          "إميل زولا",
          "ألكسندر دوما",
          "جول فيرن",
          "فيكتور هوغو"
        ],
        correct_answer: "فيكتور هوغو",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 437,
        question: "ما هو مضاد كلمة 'شجاعة'؟",
        options: [
          "كسل",
          "غباء",
          "جبن",
          "بخل"
        ],
        correct_answer: "جبن",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 438,
        question: "ما اسم النهر الذي يمر عبر بغداد؟",
        options: [
          "نهر الفرات",
          "نهر الأردن",
          "نهر النيل",
          "نهر دجلة"
        ],
        correct_answer: "نهر دجلة",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 439,
        question: "ما اسم الثورة التي أطاحت بالنظام الملكي في فرنسا عام 1789؟",
        options: [
          "الثورة الفرنسية",
          "الثورة الروسية",
          "ثورة أمريكا",
          "الثورة الصناعية"
        ],
        correct_answer: "الثورة الفرنسية",
        correct_index: 0,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 440,
        question: "من هو رسام لوحة 'الصرخة' النرويجي الشهير؟",
        options: [
          "دالي",
          "فان جوخ",
          "بيكاسو",
          "إدفارد مونك"
        ],
        correct_answer: "إدفارد مونك",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 441,
        question: "ما هي عملة باكستان؟",
        options: [
          "الدينار",
          "الروبية الباكستانية",
          "الين",
          "الوون"
        ],
        correct_answer: "الروبية الباكستانية",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 442,
        question: "ما اسم الشعيرة التي يرمي فيها الحجاج الجمرات؟",
        options: [
          "التحلل",
          "الطواف",
          "السعي",
          "رمي الجمار"
        ],
        correct_answer: "رمي الجمار",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 443,
        question: "من هو صاحب كتاب 'البخلاء' في الأدب العربي؟",
        options: [
          "ابن المقفع",
          "الحريري",
          "الجاحظ",
          "التوحيدي"
        ],
        correct_answer: "الجاحظ",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 444,
        question: "ما هو مرادف كلمة 'جميل'؟",
        options: [
          "حسن",
          "قبيح",
          "عادي",
          "بسيط"
        ],
        correct_answer: "حسن",
        correct_index: 0,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 445,
        question: "من هو اللاعب السويسري الأسطوري في التنس الحائز على ألقاب غراند سلام عديدة؟",
        options: [
          "أندي موراي",
          "نوفاك ديوكوفيتش",
          "رافائيل نادال",
          "روجيه فيدرر"
        ],
        correct_answer: "روجيه فيدرر",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 446,
        question: "ما اسم شبه الجزيرة التي تصل بين آسيا وأفريقيا وتقع فيها مصر؟",
        options: [
          "شبه جزيرة القرم",
          "شبه جزيرة سيناء",
          "شبه جزيرة الأناضول",
          "شبه الجزيرة العربية"
        ],
        correct_answer: "شبه جزيرة سيناء",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 447,
        question: "من هو الرئيس الأمريكي الأسود الأول في تاريخ الولايات المتحدة؟",
        options: [
          "باراك أوباما",
          "جورج بوش",
          "بيل كلينتون",
          "دونالد ترامب"
        ],
        correct_answer: "باراك أوباما",
        correct_index: 0,
        difficulty: "easy",
        category: "شخصيات"
      },
      {
        id: 448,
        question: "ما اسم الدولة التي تُعرف بأرض النار والجليد لكثرة براكينها وأنهارها الجليدية؟",
        options: [
          "فنلندا",
          "النرويج",
          "آيسلندا",
          "غرينلاند"
        ],
        correct_answer: "آيسلندا",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 449,
        question: "ما اسم الحروب التي خاضها الأوروبيون لاسترداد بيت المقدس من المسلمين؟",
        options: [
          "الحروب الصليبية",
          "الحروب البونية",
          "حروب الاسترداد",
          "الحروب النابليونية"
        ],
        correct_answer: "الحروب الصليبية",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 450,
        question: "ما اسم فصيلة الدم التي تُعد المستقبل العام (تستقبل من جميع الفصائل)؟",
        options: [
          "B سالب",
          "AB موجب",
          "A موجب",
          "O سالب"
        ],
        correct_answer: "AB موجب",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 451,
        question: "ما هو الاسم الذي يأتي بعد 'إن' وأخواتها ويكون منصوباً؟",
        options: [
          "فاعل",
          "خبر إن",
          "نائب فاعل",
          "اسم إن"
        ],
        correct_answer: "اسم إن",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 452,
        question: "في أي عام اندلعت حرب أكتوبر (تشرين) بين العرب وإسرائيل؟",
        options: [
          "1967",
          "1973",
          "1948",
          "1956"
        ],
        correct_answer: "1973",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 453,
        question: "من هو المستكشف الإيطالي الذي وصل إلى أمريكا عام 1492؟",
        options: [
          "فاسكو دا جاما",
          "أمريكو فسبوتشي",
          "كريستوفر كولومبوس",
          "ماجلان"
        ],
        correct_answer: "كريستوفر كولومبوس",
        correct_index: 2,
        difficulty: "easy",
        category: "شخصيات"
      },
      {
        id: 454,
        question: "ما اسم العملة الرسمية للمملكة العربية السعودية؟",
        options: [
          "الريال السعودي",
          "الدينار",
          "الدرهم",
          "الجنيه"
        ],
        correct_answer: "الريال السعودي",
        correct_index: 0,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 455,
        question: "ما اسم المبتدأ وخبره مجتمعين في الجملة الاسمية؟",
        options: [
          "الحال وصاحب الحال",
          "الفعل والفاعل",
          "المسند والمسند إليه (المبتدأ والخبر)",
          "الفاعل والمفعول"
        ],
        correct_answer: "المسند والمسند إليه (المبتدأ والخبر)",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 456,
        question: "ما اسم أكبر حقل نفطي بحري في العالم ويقع في المياه السعودية؟",
        options: [
          "حقل الشيبة",
          "حقل الخرسانية",
          "حقل الغوار",
          "حقل السفانية"
        ],
        correct_answer: "حقل السفانية",
        correct_index: 3,
        difficulty: "hard",
        category: "السعودية"
      },
      {
        id: 457,
        question: "ما هي الدولة التي تضم مدينة البندقية (فينيسيا) ذات القنوات المائية؟",
        options: [
          "إسبانيا",
          "اليونان",
          "فرنسا",
          "إيطاليا"
        ],
        correct_answer: "إيطاليا",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 458,
        question: "ما هو الحيوان الذي يُعد الرمز الوطني للمملكة العربية السعودية ويظهر في الشعار؟",
        options: [
          "المها العربي",
          "النسر العربي",
          "الصقر",
          "الجمل"
        ],
        correct_answer: "النسر العربي",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 459,
        question: "ما هو علم قراءة القرآن بأحكام التجويد الصحيحة يُسمى؟",
        options: [
          "علم التجويد",
          "علم الفقه",
          "علم الحديث",
          "علم التفسير"
        ],
        correct_answer: "علم التجويد",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 460,
        question: "ما هي المدينة السعودية التي تُلقب بـ'عروس البحر الأحمر'؟",
        options: [
          "جدة",
          "الطائف",
          "جازان",
          "ينبع"
        ],
        correct_answer: "جدة",
        correct_index: 0,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 461,
        question: "ما اسم القصر الشهير الذي بناه المسلمون في غرناطة بإسبانيا؟",
        options: [
          "قصر قرطبة",
          "قصر الخلافة",
          "قصر الحمراء",
          "قصر الزهراء"
        ],
        correct_answer: "قصر الحمراء",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 462,
        question: "ما اسم المحيط الذي يقع بين أفريقيا وأستراليا وآسيا؟",
        options: [
          "المحيط الهندي",
          "المحيط الأطلسي",
          "المحيط المتجمد الشمالي",
          "المحيط الهادئ"
        ],
        correct_answer: "المحيط الهندي",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 463,
        question: "ما هي عاصمة كندا؟",
        options: [
          "فانكوفر",
          "مونتريال",
          "أوتاوا",
          "تورنتو"
        ],
        correct_answer: "أوتاوا",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 464,
        question: "أين توجد أهرامات الجيزة الشهيرة؟",
        options: [
          "الأردن",
          "السودان",
          "العراق",
          "مصر"
        ],
        correct_answer: "مصر",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 465,
        question: "ما هو أكبر عضو حسي مسؤول عن حاسة اللمس في جسم الإنسان؟",
        options: [
          "الجلد",
          "الأنف",
          "اللسان",
          "الأذن"
        ],
        correct_answer: "الجلد",
        correct_index: 0,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 466,
        question: "من هو الرسام الإسباني رائد المدرسة التكعيبية؟",
        options: [
          "بابلو بيكاسو",
          "سلفادور دالي",
          "ليوناردو دافنشي",
          "فان جوخ"
        ],
        correct_answer: "بابلو بيكاسو",
        correct_index: 0,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 467,
        question: "من هو أب علم الوراثة الحديث بفضل تجاربه على نبات البازلاء؟",
        options: [
          "تشارلز داروين",
          "ألفريد والاس",
          "غريغور مندل",
          "لويس باستور"
        ],
        correct_answer: "غريغور مندل",
        correct_index: 2,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 468,
        question: "ما هو الاسم الذي يقع بعد الفعل المبني للمجهول ويحل محل الفاعل؟",
        options: [
          "نائب الفاعل",
          "المفعول به",
          "الحال",
          "التمييز"
        ],
        correct_answer: "نائب الفاعل",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 469,
        question: "ما اسم رياضة السباحة تحت الماء بمعدات تنفس خاصة لاستكشاف الأعماق؟",
        options: [
          "الغطس (الغوص)",
          "السباحة الحرة فقط",
          "ركوب الأمواج",
          "التجديف"
        ],
        correct_answer: "الغطس (الغوص)",
        correct_index: 0,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 470,
        question: "من هو خاتم الأنبياء والمرسلين؟",
        options: [
          "إبراهيم عليه السلام",
          "عيسى عليه السلام",
          "محمد صلى الله عليه وسلم",
          "موسى عليه السلام"
        ],
        correct_answer: "محمد صلى الله عليه وسلم",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 471,
        question: "ما هي أكبر دولة آسيوية بالكامل من حيث المساحة (باستثناء روسيا العابرة للقارتين)؟",
        options: [
          "الصين",
          "كازاخستان",
          "السعودية",
          "الهند"
        ],
        correct_answer: "الصين",
        correct_index: 0,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 472,
        question: "ما هو أكبر حيوان بري في العالم؟",
        options: [
          "وحيد القرن",
          "الفيل الأفريقي",
          "الزرافة",
          "فرس النهر"
        ],
        correct_answer: "الفيل الأفريقي",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 473,
        question: "ما هو الدعاء الذي يقوله الحاج عند الإحرام؟",
        options: [
          "سبحان الله وبحمده",
          "لا إله إلا الله",
          "لبيك اللهم لبيك",
          "الله أكبر كبيراً"
        ],
        correct_answer: "لبيك اللهم لبيك",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 474,
        question: "ما اسم الرياضة الإنجليزية الشهيرة التي تُلعب بمضرب خشبي وكرة صلبة بين فريقين من 11 لاعباً؟",
        options: [
          "البيسبول",
          "الهوكي",
          "الكريكيت",
          "الرغبي"
        ],
        correct_answer: "الكريكيت",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 475,
        question: "في أي دولة ينبع نهر النيل بشكل رئيسي (المنبع الرئيسي)؟",
        options: [
          "مصر",
          "السودان",
          "بحيرة فيكتوريا/أوغندا وإثيوبيا (النيل الأزرق)",
          "كينيا فقط"
        ],
        correct_answer: "بحيرة فيكتوريا/أوغندا وإثيوبيا (النيل الأزرق)",
        correct_index: 2,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 476,
        question: "ما هي عاصمة كينيا؟",
        options: [
          "كيسومو",
          "ناكورو",
          "نيروبي",
          "مومباسا"
        ],
        correct_answer: "نيروبي",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 477,
        question: "من هو اللاعب الذي يُعد الهداف التاريخي لمنتخب البرازيل؟",
        options: [
          "رونالدو نازاريو",
          "رونالدينيو",
          "نيمار",
          "بيليه"
        ],
        correct_answer: "بيليه",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 478,
        question: "ما هي عملة كندا؟",
        options: [
          "الدولار الكندي",
          "الجنيه",
          "اليورو",
          "البيزو"
        ],
        correct_answer: "الدولار الكندي",
        correct_index: 0,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 479,
        question: "ما هو اسم الوادي الذي يبيت فيه الحجاج ليالي التشريق؟",
        options: [
          "عرفة",
          "الأبطح",
          "مزدلفة",
          "منى"
        ],
        correct_answer: "منى",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 480,
        question: "من هو العالم الذي أثبت دوران الأرض حول الشمس ودافع عن نظام كوبرنيكوس؟",
        options: [
          "إسحاق نيوتن",
          "جاليليو جاليلي",
          "كوبرنيكوس نفسه لكنه الأول",
          "كبلر"
        ],
        correct_answer: "جاليليو جاليلي",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 481,
        question: "ما هي عملة الدنمارك؟",
        options: [
          "الفرنك",
          "اليورو",
          "الين",
          "الكرونة الدنماركية"
        ],
        correct_answer: "الكرونة الدنماركية",
        correct_index: 3,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 482,
        question: "ما هي عاصمة لبنان؟",
        options: [
          "صيدا",
          "بيروت",
          "طرابلس",
          "زحلة"
        ],
        correct_answer: "بيروت",
        correct_index: 1,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 483,
        question: "كم عدد ساعات اليوم؟",
        options: [
          "20 ساعة",
          "24 ساعة",
          "36 ساعة",
          "12 ساعة"
        ],
        correct_answer: "24 ساعة",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 484,
        question: "من هو الفيلسوف الألماني مؤسس الفكر الشيوعي وصاحب كتاب 'رأس المال'؟",
        options: [
          "فريدريك إنجلز وحده",
          "فريدريك نيتشه",
          "كارل ماركس",
          "إيمانويل كانط"
        ],
        correct_answer: "كارل ماركس",
        correct_index: 2,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 485,
        question: "ما اسم الاسم الذي يُذكر توضيحاً أو تأكيداً لاسم سابق له نفس المعنى؟",
        options: [
          "البدل",
          "التوكيد",
          "التمييز",
          "الحال"
        ],
        correct_answer: "البدل",
        correct_index: 0,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 486,
        question: "من هو النبي الذي بنى السفينة الشهيرة؟",
        options: [
          "صالح عليه السلام",
          "نوح عليه السلام",
          "إبراهيم عليه السلام",
          "لوط عليه السلام"
        ],
        correct_answer: "نوح عليه السلام",
        correct_index: 1,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 487,
        question: "ما هي عملة ليبيا؟",
        options: [
          "الريال",
          "الدينار الليبي",
          "الدرهم",
          "الجنيه"
        ],
        correct_answer: "الدينار الليبي",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 488,
        question: "في أي دولة يقع جبل كليمنجارو؟",
        options: [
          "إثيوبيا",
          "أوغندا",
          "كينيا",
          "تنزانيا"
        ],
        correct_answer: "تنزانيا",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 489,
        question: "ما هو الاسم الذي يُشار به إلى شيء قريب مثل 'هذا'؟",
        options: [
          "اسم الاستفهام",
          "الضمير المنفصل",
          "اسم الإشارة",
          "الاسم الموصول"
        ],
        correct_answer: "اسم الإشارة",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 490,
        question: "كم عدد الحملات الصليبية الرئيسية التي شُنت على المنطقة العربية تقريباً؟",
        options: [
          "ثلاث حملات",
          "خمس حملات",
          "تسع حملات رئيسية",
          "اثنتا عشرة حملة"
        ],
        correct_answer: "تسع حملات رئيسية",
        correct_index: 2,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 491,
        question: "ما هو أعظم أركان الحج الذي من فاته فاته الحج؟",
        options: [
          "الطواف",
          "السعي",
          "الوقوف بعرفة",
          "المبيت بمنى"
        ],
        correct_answer: "الوقوف بعرفة",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 492,
        question: "ما هو الغاز الذي يزفره الإنسان بعد التنفس؟",
        options: [
          "الأكسجين",
          "النيتروجين",
          "ثاني أكسيد الكربون",
          "الهيليوم"
        ],
        correct_answer: "ثاني أكسيد الكربون",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 493,
        question: "ما هي عملة كينيا؟",
        options: [
          "الراند",
          "الجنيه",
          "النايرا",
          "الشلن الكيني"
        ],
        correct_answer: "الشلن الكيني",
        correct_index: 3,
        difficulty: "hard",
        category: "عملات ودول"
      },
      {
        id: 494,
        question: "من هو مؤلف كتاب 'الأغاني' الموسوعي في الأدب والموسيقى العربية؟",
        options: [
          "الجاحظ",
          "ابن قتيبة",
          "ابن النديم",
          "أبو الفرج الأصفهاني"
        ],
        correct_answer: "أبو الفرج الأصفهاني",
        correct_index: 3,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 495,
        question: "من هو الزعيم المصري الذي أمم قناة السويس عام 1956؟",
        options: [
          "حسني مبارك",
          "جمال عبد الناصر",
          "الملك فاروق",
          "أنور السادات"
        ],
        correct_answer: "جمال عبد الناصر",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 496,
        question: "ما هي عاصمة بولندا؟",
        options: [
          "وارسو",
          "لودج",
          "كراكوف",
          "فروتسواف"
        ],
        correct_answer: "وارسو",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 497,
        question: "ما هو الأسلوب اللغوي الذي يُطلب فيه حصول أمر لم يحدث بعد؟",
        options: [
          "أسلوب الخبر",
          "أسلوب التعجب",
          "أسلوب النداء",
          "أسلوب الطلب"
        ],
        correct_answer: "أسلوب الطلب",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 498,
        question: "ما هي أكبر شبه جزيرة في العالم؟",
        options: [
          "شبه جزيرة الهند",
          "شبه الجزيرة العربية",
          "شبه جزيرة سيناء",
          "شبه جزيرة كوريا"
        ],
        correct_answer: "شبه الجزيرة العربية",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 499,
        question: "ما هي علامة رفع الاسم المفرد الأصلية؟",
        options: [
          "الضمة",
          "الفتحة",
          "الكسرة",
          "السكون"
        ],
        correct_answer: "الضمة",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 500,
        question: "ما اسم المدينة التي دفن فيها النبي محمد صلى الله عليه وسلم؟",
        options: [
          "المدينة المنورة",
          "مكة المكرمة",
          "الطائف",
          "القدس"
        ],
        correct_answer: "المدينة المنورة",
        correct_index: 0,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 501,
        question: "كم تبلغ المسافة الرسمية لسباق الماراثون بالكيلومتر تقريباً؟",
        options: [
          "50 كم",
          "21 كم",
          "42.195 كم",
          "10 كم"
        ],
        correct_answer: "42.195 كم",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 502,
        question: "ما هي عملة ماليزيا؟",
        options: [
          "الدونغ",
          "الروبية",
          "الرينغيت الماليزي",
          "الباهت"
        ],
        correct_answer: "الرينغيت الماليزي",
        correct_index: 2,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 503,
        question: "ما اسم الجبل الذي يُعد أعلى قمة في المملكة العربية السعودية؟",
        options: [
          "جبل شمر",
          "جبل فرواع (السودة) في عسير",
          "جبل أبو مغير",
          "جبل طويق"
        ],
        correct_answer: "جبل فرواع (السودة) في عسير",
        correct_index: 1,
        difficulty: "hard",
        category: "السعودية"
      },
      {
        id: 504,
        question: "من هو أشهر مفسري القرآن صاحب 'تفسير الطبري'؟",
        options: [
          "الإمام الرازي",
          "الإمام القرطبي",
          "الإمام ابن كثير",
          "الإمام الطبري"
        ],
        correct_answer: "الإمام الطبري",
        correct_index: 3,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 505,
        question: "كم عدد الدول المؤسسة لجامعة الدول العربية؟",
        options: [
          "خمس دول",
          "ثلاث دول",
          "عشر دول",
          "سبع دول"
        ],
        correct_answer: "سبع دول",
        correct_index: 3,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 506,
        question: "ما هي عاصمة رواندا؟",
        options: [
          "كيغالي",
          "بوجومبورا",
          "نيروبي",
          "كمبالا"
        ],
        correct_answer: "كيغالي",
        correct_index: 0,
        difficulty: "hard",
        category: "عملات ودول"
      },
      {
        id: 507,
        question: "ما هي عملة سوريا؟",
        options: [
          "الريال",
          "الليرة السورية",
          "الجنيه",
          "الدينار"
        ],
        correct_answer: "الليرة السورية",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 508,
        question: "ما اسم أعلى برج في الرياض وأحد رموزها المعمارية بفتحته المثلثية العلوية؟",
        options: [
          "برج الفيصلية",
          "برج المملكة",
          "برج ساعة مكة",
          "برج الاتصالات"
        ],
        correct_answer: "برج المملكة",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 509,
        question: "ما اسم رياضة الدفاع عن النفس اليابانية التي تعتمد على الرمي والخنق؟",
        options: [
          "الكونغ فو",
          "التايكوندو",
          "الجودو",
          "الكاراتيه"
        ],
        correct_answer: "الجودو",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 510,
        question: "ما اسم الساعة الشهيرة في لندن التي يُطلق اسمها أحياناً على البرج نفسه؟",
        options: [
          "ساعة سويسرية",
          "بيغ بن",
          "برج إيفل",
          "ساعة غرينتش"
        ],
        correct_answer: "بيغ بن",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 511,
        question: "ما هو جمع كلمة 'يد'؟",
        options: [
          "يديات",
          "أيداء",
          "أيدٍ (أيادٍ)",
          "يدود"
        ],
        correct_answer: "أيدٍ (أيادٍ)",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 512,
        question: "ما هو فن البلاغة الذي يهتم بالمحسنات اللفظية والمعنوية كالجناس والطباق؟",
        options: [
          "علم العروض",
          "علم البيان",
          "علم البديع",
          "علم المعاني"
        ],
        correct_answer: "علم البديع",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 513,
        question: "ما اسم المحسن البديعي الذي يجمع بين كلمتين متشابهتين في اللفظ مختلفتين في المعنى؟",
        options: [
          "الجناس",
          "الطباق",
          "الترادف",
          "السجع"
        ],
        correct_answer: "الجناس",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 514,
        question: "من هو الأمير الذي أطلق رؤية السعودية 2030؟",
        options: [
          "الملك سلمان",
          "الأمير محمد بن سلمان",
          "الأمير محمد بن نايف",
          "الملك عبدالله"
        ],
        correct_answer: "الأمير محمد بن سلمان",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 515,
        question: "ما هو فن البلاغة الذي يهتم بمطابقة الكلام لمقتضى الحال؟",
        options: [
          "علم البديع",
          "علم المعاني",
          "علم البيان",
          "علم العروض"
        ],
        correct_answer: "علم المعاني",
        correct_index: 1,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 516,
        question: "ما هو الضمير الذي يعود على المتكلم مثل 'أنا'؟",
        options: [
          "ضمير المخاطب",
          "ضمير الغائب",
          "اسم الإشارة",
          "ضمير المتكلم"
        ],
        correct_answer: "ضمير المتكلم",
        correct_index: 3,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 517,
        question: "ما اسم الدولة التي كانت تُعرف سابقاً باسم 'بورما'؟",
        options: [
          "لاوس",
          "ميانمار",
          "كمبوديا",
          "سريلانكا"
        ],
        correct_answer: "ميانمار",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 518,
        question: "ما هو الاسم الذي يربط جملة الصلة بما قبله مثل 'الذي'؟",
        options: [
          "اسم الإشارة",
          "اسم الاستفهام",
          "اسم الشرط",
          "الاسم الموصول"
        ],
        correct_answer: "الاسم الموصول",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 519,
        question: "ما اسم نوع الشعر الذي ظهر في الأندلس وله أشطر متعددة القوافي؟",
        options: [
          "القصيدة العمودية",
          "الشعر الحر",
          "الموشحات",
          "المقامة"
        ],
        correct_answer: "الموشحات",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 520,
        question: "ما اسم الوحدة المستخدمة لقياس المسافات الفلكية الكبيرة جداً؟",
        options: [
          "الفرسخ",
          "السنة الضوئية",
          "الميل البحري",
          "الكيلومتر فقط للفلك"
        ],
        correct_answer: "السنة الضوئية",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 521,
        question: "من هو الشاعر العباسي الملقب بأبي الطيب والمعروف بشعر الحكمة والفخر؟",
        options: [
          "أبو تمام",
          "البحتري",
          "المتنبي",
          "أبو نواس"
        ],
        correct_answer: "المتنبي",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 522,
        question: "ما هي عاصمة أنغولا؟",
        options: [
          "هراري",
          "لواندا",
          "لوساكا",
          "مابوتو"
        ],
        correct_answer: "لواندا",
        correct_index: 1,
        difficulty: "hard",
        category: "عملات ودول"
      },
      {
        id: 523,
        question: "ما اسم منطقة نجد التاريخية التي تضم الرياض والقصيم وحائل تقريباً؟",
        options: [
          "تهامة",
          "الحجاز",
          "عسير",
          "نجد"
        ],
        correct_answer: "نجد",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 524,
        question: "كم عدد الحواس الأساسية المعروفة تقليدياً للإنسان؟",
        options: [
          "ست حواس",
          "أربع حواس",
          "خمس حواس",
          "ثلاث حواس"
        ],
        correct_answer: "خمس حواس",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 525,
        question: "في أي غار نزل الوحي على النبي محمد لأول مرة؟",
        options: [
          "غار الأربعين",
          "غار الطور",
          "غار حراء",
          "غار ثور"
        ],
        correct_answer: "غار حراء",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 526,
        question: "من هو رسام لوحة 'الليلة المرصعة بالنجوم' الشهيرة؟",
        options: [
          "سلفادور دالي",
          "كلود مونيه",
          "فنسنت فان جوخ",
          "بابلو بيكاسو"
        ],
        correct_answer: "فنسنت فان جوخ",
        correct_index: 2,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 527,
        question: "ما هي أقصر سورة في القرآن الكريم؟",
        options: [
          "سورة العصر",
          "سورة الكوثر",
          "سورة الإخلاص",
          "سورة الناس"
        ],
        correct_answer: "سورة الكوثر",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 528,
        question: "ما هي عملة السودان؟",
        options: [
          "الدرهم",
          "الدينار",
          "الريال",
          "الجنيه السوداني"
        ],
        correct_answer: "الجنيه السوداني",
        correct_index: 3,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 529,
        question: "ما هي الدولة التي يُنسب إليها اختراع الشاي وتشتهر باستهلاكه بكثرة؟",
        options: [
          "بريطانيا",
          "الهند",
          "الصين",
          "اليابان"
        ],
        correct_answer: "الصين",
        correct_index: 2,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 530,
        question: "من هو الشاعر الجاهلي الملقب بـ'الفارس الشاعر' صاحب قصة عبلة؟",
        options: [
          "لبيد بن ربيعة",
          "عنترة بن شداد",
          "امرؤ القيس",
          "زهير بن أبي سلمى"
        ],
        correct_answer: "عنترة بن شداد",
        correct_index: 1,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 531,
        question: "ما هو العضو المسؤول عن حاسة الشم؟",
        options: [
          "الأنف",
          "اللسان",
          "الجلد",
          "الأذن"
        ],
        correct_answer: "الأنف",
        correct_index: 0,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 532,
        question: "في أي معركة هُزم نابليون بونابرت هزيمته النهائية؟",
        options: [
          "معركة تراسلفانيا",
          "معركة واترلو",
          "معركة أوسترليتز",
          "معركة موسكو"
        ],
        correct_answer: "معركة واترلو",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 533,
        question: "ماذا ترمز الحلقات الخمس في الشعار الأولمبي؟",
        options: [
          "الألعاب الخمس الأساسية",
          "الدول الخمس المؤسسة فقط",
          "الميداليات الخمس",
          "القارات الخمس المشاركة"
        ],
        correct_answer: "القارات الخمس المشاركة",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 534,
        question: "من هو أول فيلسوف عربي مسلم يُلقب بفيلسوف العرب؟",
        options: [
          "ابن سينا",
          "الكندي",
          "الفارابي",
          "ابن رشد"
        ],
        correct_answer: "الكندي",
        correct_index: 1,
        difficulty: "hard",
        category: "شخصيات"
      },
      {
        id: 535,
        question: "ما اسم العيد الذي يوافق أيام الحج؟",
        options: [
          "المولد النبوي",
          "يوم عاشوراء",
          "عيد الأضحى",
          "عيد الفطر"
        ],
        correct_answer: "عيد الأضحى",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 536,
        question: "ما هي عملة جنوب أفريقيا؟",
        options: [
          "الجنيه",
          "الدولار",
          "الراند الجنوب أفريقي",
          "الفرنك"
        ],
        correct_answer: "الراند الجنوب أفريقي",
        correct_index: 2,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 537,
        question: "أي الدول تحتضن أكبر عدد من البراكين النشطة تقريباً؟",
        options: [
          "إندونيسيا",
          "الفلبين",
          "اليابان",
          "إيطاليا"
        ],
        correct_answer: "إندونيسيا",
        correct_index: 0,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 538,
        question: "من هو مؤسس إمبراطورية المغول الذي اجتاح آسيا في القرن الثالث عشر؟",
        options: [
          "جنكيز خان",
          "قوبلاي خان",
          "تيمورلنك",
          "هولاكو"
        ],
        correct_answer: "جنكيز خان",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 539,
        question: "من هو مؤسس شركة فيسبوك (ميتا)؟",
        options: [
          "ستيف جوبز",
          "إيلون ماسك",
          "بيل غيتس",
          "مارك زوكربيرغ"
        ],
        correct_answer: "مارك زوكربيرغ",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 540,
        question: "من هو الشاعر والكاتب اللبناني صاحب كتاب 'النبي' المترجم لعشرات اللغات؟",
        options: [
          "جبران خليل جبران",
          "ميخائيل نعيمة",
          "أمين الريحاني",
          "إيليا أبو ماضي"
        ],
        correct_answer: "جبران خليل جبران",
        correct_index: 0,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 541,
        question: "ما هو الركن الخامس من أركان الإسلام؟",
        options: [
          "الشهادتان",
          "الزكاة",
          "الحج",
          "الصوم"
        ],
        correct_answer: "الحج",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 542,
        question: "من هو اللاعب الأرجنتيني الذي قاد بلاده للفوز بكأس العالم 2022؟",
        options: [
          "أنخيل دي ماريا",
          "سيرجيو أغويرو",
          "ليونيل ميسي",
          "دييغو مارادونا"
        ],
        correct_answer: "ليونيل ميسي",
        correct_index: 2,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 543,
        question: "ما هي عاصمة المغرب؟",
        options: [
          "الرباط",
          "مراكش",
          "فاس",
          "الدار البيضاء"
        ],
        correct_answer: "الرباط",
        correct_index: 0,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 544,
        question: "ما اسم المطار الدولي الرئيسي في الرياض؟",
        options: [
          "مطار الملك خالد الدولي",
          "مطار الملك فهد الدولي",
          "مطار الملك عبدالعزيز الدولي",
          "مطار الأمير محمد بن عبدالعزيز"
        ],
        correct_answer: "مطار الملك خالد الدولي",
        correct_index: 0,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 545,
        question: "من هو الملك الموكل بالنفخ في الصور يوم القيامة؟",
        options: [
          "جبريل عليه السلام",
          "إسرافيل عليه السلام",
          "ميكائيل عليه السلام",
          "عزرائيل عليه السلام"
        ],
        correct_answer: "إسرافيل عليه السلام",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 546,
        question: "في أي عام سقط جدار برلين؟",
        options: [
          "1985",
          "1989",
          "1991",
          "1995"
        ],
        correct_answer: "1989",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 547,
        question: "ما هي عملة عُمان؟",
        options: [
          "الدرهم",
          "الدينار",
          "الجنيه",
          "الريال العُماني"
        ],
        correct_answer: "الريال العُماني",
        correct_index: 3,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 548,
        question: "ما هي الظاهرة الضوئية الملونة التي تظهر في السماء قرب القطبين؟",
        options: [
          "الوميض النجمي",
          "قوس قزح",
          "الشفق القطبي",
          "كسوف الشمس"
        ],
        correct_answer: "الشفق القطبي",
        correct_index: 2,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 549,
        question: "ما اسم السورة التي تتحدث عن قصة أصحاب الفيل؟",
        options: [
          "سورة قريش",
          "سورة الفيل",
          "سورة الهمزة",
          "سورة الفجر"
        ],
        correct_answer: "سورة الفيل",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 550,
        question: "من هو الكاتب الكولومبي صاحب رواية 'مئة عام من العزلة'؟",
        options: [
          "بابلو نيرودا",
          "خورخي بورخيس",
          "ماريو فارغاس يوسا",
          "غابرييل غارسيا ماركيز"
        ],
        correct_answer: "غابرييل غارسيا ماركيز",
        correct_index: 3,
        difficulty: "hard",
        category: "شخصيات"
      },
      {
        id: 551,
        question: "في أي معركة هزم المسلمون الفرس في عهد عمر بن الخطاب؟",
        options: [
          "معركة القادسية",
          "معركة حطين",
          "معركة بدر",
          "معركة اليرموك"
        ],
        correct_answer: "معركة القادسية",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 552,
        question: "ما هو الجزء من النبات المسؤول عن امتصاص الماء والمعادن من التربة؟",
        options: [
          "الجذور",
          "الساق",
          "الأزهار",
          "الأوراق"
        ],
        correct_answer: "الجذور",
        correct_index: 0,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 553,
        question: "في أي عام تأسست المملكة العربية السعودية الثالثة (الحديثة) باسمها الحالي؟",
        options: [
          "1932",
          "1902",
          "1953",
          "1926"
        ],
        correct_answer: "1932",
        correct_index: 0,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 554,
        question: "ما هو الركن الأول من أركان الإسلام؟",
        options: [
          "الصلاة",
          "الشهادتان",
          "الصوم",
          "الزكاة"
        ],
        correct_answer: "الشهادتان",
        correct_index: 1,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 555,
        question: "من هو ولي عهد المملكة العربية السعودية الحالي؟",
        options: [
          "الأمير محمد بن سلمان",
          "الأمير سلطان بن عبدالعزيز",
          "الأمير محمد بن نايف",
          "الأمير نايف بن عبدالعزيز"
        ],
        correct_answer: "الأمير محمد بن سلمان",
        correct_index: 0,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 556,
        question: "في أي عام سقطت غرناطة آخر معاقل المسلمين في الأندلس؟",
        options: [
          "1500",
          "1492",
          "1450",
          "1400"
        ],
        correct_answer: "1492",
        correct_index: 1,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 557,
        question: "ما هو العنصر الكيميائي الذي يحمل الرمز 'O' في الجدول الدوري؟",
        options: [
          "الأوزون",
          "الأكسجين",
          "الذهب",
          "الحديد"
        ],
        correct_answer: "الأكسجين",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 558,
        question: "ما اسم الحرب العالمية التي اندلعت عام 1914؟",
        options: [
          "الحرب العالمية الثانية",
          "حرب الاستقلال",
          "الحرب العالمية الأولى",
          "الحرب الباردة"
        ],
        correct_answer: "الحرب العالمية الأولى",
        correct_index: 2,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 559,
        question: "ما هو اسم كتاب الحديث الذي يُعد أصح كتاب بعد القرآن الكريم؟",
        options: [
          "صحيح مسلم",
          "صحيح البخاري",
          "سنن أبي داود",
          "سنن الترمذي"
        ],
        correct_answer: "صحيح البخاري",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 560,
        question: "من هو الصحابي الأعمى الذي أذّن للنبي محمد أيضاً؟",
        options: [
          "سعد القرظ",
          "عبد الله بن أم مكتوم",
          "أبو محذورة",
          "بلال بن رباح"
        ],
        correct_answer: "عبد الله بن أم مكتوم",
        correct_index: 1,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 561,
        question: "ما اسم شهر الصوم عند المسلمين؟",
        options: [
          "شعبان",
          "رمضان",
          "رجب",
          "شوال"
        ],
        correct_answer: "رمضان",
        correct_index: 1,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 562,
        question: "ما اسم رياضة السباحة التي تُعد من أقدم الرياضات الأولمبية؟",
        options: [
          "التجديف",
          "الإبحار",
          "السباحة",
          "الغوص"
        ],
        correct_answer: "السباحة",
        correct_index: 2,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 563,
        question: "ما اسم رياضة السيارات السريعة على حلبات مخصصة وتُعد الأشهر عالمياً؟",
        options: [
          "رالي داكار",
          "موتو جي بي",
          "الفورمولا 1",
          "ناسكار"
        ],
        correct_answer: "الفورمولا 1",
        correct_index: 2,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 564,
        question: "من هو الكاتب الروسي صاحب رواية 'الحرب والسلام'؟",
        options: [
          "أنطون تشيخوف",
          "ألكسندر بوشكين",
          "فيودور دوستويفسكي",
          "ليو تولستوي"
        ],
        correct_answer: "ليو تولستوي",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 565,
        question: "ما هو اسم ابنة النبي محمد التي تزوجها علي بن أبي طالب؟",
        options: [
          "فاطمة الزهراء",
          "أم كلثوم",
          "زينب",
          "رقية"
        ],
        correct_answer: "فاطمة الزهراء",
        correct_index: 0,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 566,
        question: "ما اسم علامة الترقيم التي توضع بعد الجملة الاستفهامية؟",
        options: [
          "النقطة",
          "النقطتان",
          "علامة الاستفهام",
          "الفاصلة"
        ],
        correct_answer: "علامة الاستفهام",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 567,
        question: "ما هي أكبر صحراء حارة في العالم؟",
        options: [
          "صحراء غوبي",
          "صحراء الربع الخالي",
          "الصحراء الكبرى",
          "صحراء كالاهاري"
        ],
        correct_answer: "الصحراء الكبرى",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 568,
        question: "من هو المستكشف الذي أول من أبحر حول العالم بالكامل (أو قادت بعثته الدوران الأول)؟",
        options: [
          "كريستوفر كولومبوس",
          "فرديناند ماجلان",
          "جيمس كوك",
          "فاسكو دا جاما"
        ],
        correct_answer: "فرديناند ماجلان",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 569,
        question: "ما اسم المدينة الصناعية السعودية الكبرى المطلة على البحر الأحمر؟",
        options: [
          "رابغ",
          "ينبع الصناعية",
          "جازان",
          "الجبيل"
        ],
        correct_answer: "ينبع الصناعية",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 570,
        question: "من هو مؤذن النبي محمد صلى الله عليه وسلم؟",
        options: [
          "بلال بن رباح",
          "صهيب الرومي",
          "سلمان الفارسي",
          "عمار بن ياسر"
        ],
        correct_answer: "بلال بن رباح",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 571,
        question: "ما هي الفاكهة التي يُستخرج منها التمر؟",
        options: [
          "النخيل",
          "الرمان",
          "التين",
          "العنب"
        ],
        correct_answer: "النخيل",
        correct_index: 0,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 572,
        question: "ما هي عاصمة سوريا؟",
        options: [
          "اللاذقية",
          "حمص",
          "حلب",
          "دمشق"
        ],
        correct_answer: "دمشق",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 573,
        question: "ما اسم المطار الدولي الرئيسي في جدة؟",
        options: [
          "مطار الملك خالد الدولي",
          "مطار الأمير محمد بن عبدالعزيز",
          "مطار الملك عبدالعزيز الدولي",
          "مطار الملك فهد الدولي"
        ],
        correct_answer: "مطار الملك عبدالعزيز الدولي",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 574,
        question: "من هي زوجة النبي محمد التي تُلقب بأم المؤمنين وابنة أبي بكر؟",
        options: [
          "خديجة رضي الله عنها",
          "صفية رضي الله عنها",
          "عائشة رضي الله عنها",
          "زينب رضي الله عنها"
        ],
        correct_answer: "عائشة رضي الله عنها",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 575,
        question: "من هو أول إنسان يدور حول الأرض في الفضاء؟",
        options: [
          "نيل أرمسترونغ",
          "باز ألدرين",
          "يوري غاغارين",
          "ألان شيبرد"
        ],
        correct_answer: "يوري غاغارين",
        correct_index: 2,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 576,
        question: "ما اسم الإمبراطورية التي أسسها الآشوريون وعاصمتها نينوى؟",
        options: [
          "الإمبراطورية الآشورية",
          "الإمبراطورية الفارسية",
          "الإمبراطورية السومرية",
          "الإمبراطورية البابلية"
        ],
        correct_answer: "الإمبراطورية الآشورية",
        correct_index: 0,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 577,
        question: "ما هو مرادف كلمة 'قوي'؟",
        options: [
          "هادئ",
          "لطيف",
          "ضعيف",
          "شديد"
        ],
        correct_answer: "شديد",
        correct_index: 3,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 578,
        question: "ما هو اسم شركة النفط الوطنية السعودية الأكبر عالمياً؟",
        options: [
          "الشركة السعودية للكهرباء",
          "أرامكو السعودية",
          "سابك",
          "معادن"
        ],
        correct_answer: "أرامكو السعودية",
        correct_index: 1,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 579,
        question: "ما اسم مشروع ترفيهي ضخم يقع جنوب غرب الرياض ضمن رؤية 2030؟",
        options: [
          "البحر الأحمر",
          "دياموند",
          "نيوم",
          "القدية"
        ],
        correct_answer: "القدية",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 580,
        question: "كم عدد بحور الشعر العربي التي وضعها الخليل بن أحمد؟",
        options: [
          "عشرة بحور",
          "خمسة عشر بحراً (ثم أضيف بحر السادس عشر لاحقاً)",
          "اثنا عشر بحراً",
          "عشرون بحراً"
        ],
        correct_answer: "خمسة عشر بحراً (ثم أضيف بحر السادس عشر لاحقاً)",
        correct_index: 1,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 581,
        question: "ما اسم الحجر الذي ساعد على فك رموز الكتابة الهيروغليفية؟",
        options: [
          "حجر السماء",
          "حجر رشيد",
          "حجر الأساس",
          "حجر الكعبة"
        ],
        correct_answer: "حجر رشيد",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 582,
        question: "ما اسم السلسلة الجبلية التي تمتد موازية لساحل البحر الأحمر في السعودية؟",
        options: [
          "جبال السروات (الحجاز وعسير)",
          "جبال طويق",
          "جبال شمر",
          "جبال الحجر"
        ],
        correct_answer: "جبال السروات (الحجاز وعسير)",
        correct_index: 0,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 583,
        question: "من هو عم النبي محمد الذي كفله بعد وفاة جده؟",
        options: [
          "أبو لهب",
          "حمزة",
          "العباس",
          "أبو طالب"
        ],
        correct_answer: "أبو طالب",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 584,
        question: "ما هي الأفعال الخمسة في النحو العربي؟",
        options: [
          "الأفعال الناقصة فقط",
          "أفعال الشروع",
          "أفعال المقاربة",
          "كل فعل مضارع اتصل بألف اثنين أو واو جماعة أو ياء مخاطبة"
        ],
        correct_answer: "كل فعل مضارع اتصل بألف اثنين أو واو جماعة أو ياء مخاطبة",
        correct_index: 3,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 585,
        question: "ما اسم الحضارة التي بنت مدينة ماتشو بيتشو في جبال الأنديز؟",
        options: [
          "حضارة الأولمك",
          "حضارة الإنكا",
          "حضارة المايا",
          "حضارة الأزتك"
        ],
        correct_answer: "حضارة الإنكا",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 586,
        question: "ما هو المشروب الذي يُستخرج من حبوب البن المحمصة؟",
        options: [
          "عصير القصب",
          "الكاكاو",
          "الشاي",
          "القهوة"
        ],
        correct_answer: "القهوة",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 587,
        question: "ما اسم الصحراء الواقعة في الجزء الشمالي من المملكة العربية السعودية؟",
        options: [
          "الربع الخالي",
          "صحراء سيناء",
          "صحراء الدهناء",
          "صحراء النفود الكبير"
        ],
        correct_answer: "صحراء النفود الكبير",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 588,
        question: "من هو الخليفة الذي فُتحت في عهده بلاد فارس ومعظم الشام؟",
        options: [
          "عثمان بن عفان",
          "أبو بكر الصديق",
          "عمر بن الخطاب",
          "علي بن أبي طالب"
        ],
        correct_answer: "عمر بن الخطاب",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 589,
        question: "ما هو الجهاز الذي يُستخدم لرؤية الأجرام السماوية البعيدة؟",
        options: [
          "المنظار العادي فقط",
          "التلسكوب",
          "الرادار",
          "الميكروسكوب"
        ],
        correct_answer: "التلسكوب",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 590,
        question: "كم عدد ركعات صلاة الفجر؟",
        options: [
          "ركعة واحدة",
          "ثلاث ركعات",
          "أربع ركعات",
          "ركعتان"
        ],
        correct_answer: "ركعتان",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 591,
        question: "ما اسم الطائر الذي أرسله الله لإهلاك جيش الفيل؟",
        options: [
          "الحمام",
          "الغربان",
          "الصقور",
          "الأبابيل"
        ],
        correct_answer: "الأبابيل",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 592,
        question: "ما هي عملة أستراليا؟",
        options: [
          "اليورو",
          "الجنيه",
          "الين",
          "الدولار الأسترالي"
        ],
        correct_answer: "الدولار الأسترالي",
        correct_index: 3,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 593,
        question: "ما اسم الصحراء التي تقع في قارة آسيا وتشتهر بالبرد الشديد شتاءً؟",
        options: [
          "صحراء أتاكاما",
          "صحراء غوبي",
          "صحراء الربع الخالي",
          "صحراء كالاهاري"
        ],
        correct_answer: "صحراء غوبي",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 594,
        question: "ما هي عاصمة الدولة العباسية؟",
        options: [
          "بغداد",
          "القاهرة",
          "سامراء فقط",
          "دمشق"
        ],
        correct_answer: "بغداد",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 595,
        question: "ما هو الاسم المشتق الذي يدل على من وقع عليه الفعل مثل 'مكتوب'؟",
        options: [
          "اسم التفضيل",
          "اسم المفعول",
          "المصدر",
          "اسم الفاعل"
        ],
        correct_answer: "اسم المفعول",
        correct_index: 1,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 596,
        question: "من هو النادي السعودي الملقب بـ'العالمي'؟",
        options: [
          "نادي الاتحاد",
          "نادي الأهلي",
          "نادي النصر",
          "نادي الهلال"
        ],
        correct_answer: "نادي النصر",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 597,
        question: "ما هي أشهر مدرسة نحوية اشتهر أصحابها بالقياس والتحليل المنطقي؟",
        options: [
          "المدرسة الكوفية",
          "المدرسة البصرية",
          "المدرسة البغدادية",
          "المدرسة الأندلسية"
        ],
        correct_answer: "المدرسة البصرية",
        correct_index: 1,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 598,
        question: "في أي غزوة استشهد حمزة بن عبد المطلب؟",
        options: [
          "غزوة تبوك",
          "غزوة أحد",
          "غزوة الخندق",
          "غزوة بدر"
        ],
        correct_answer: "غزوة أحد",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 599,
        question: "من هو الكاتب الإنجليزي صاحب رواية 'أوليفر تويست' و'قصة مدينتين'؟",
        options: [
          "إتش جي ويلز",
          "ويليام شكسبير",
          "جين أوستن",
          "تشارلز ديكنز"
        ],
        correct_answer: "تشارلز ديكنز",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 600,
        question: "ما هي عاصمة اليمن؟",
        options: [
          "تعز",
          "صنعاء",
          "عدن",
          "الحديدة"
        ],
        correct_answer: "صنعاء",
        correct_index: 1,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 601,
        question: "ما هي القبلة الأولى التي صلى إليها المسلمون قبل تحويلها إلى الكعبة؟",
        options: [
          "المسجد النبوي",
          "جبل عرفات",
          "الكعبة المشرفة مباشرة",
          "بيت المقدس"
        ],
        correct_answer: "بيت المقدس",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 602,
        question: "من هي رائدة الفضاء أو بالأحرى أول إنسان يمشي على سطح القمر؟",
        options: [
          "باز ألدرين",
          "نيل أرمسترونغ",
          "جون غلين",
          "يوري غاغارين"
        ],
        correct_answer: "نيل أرمسترونغ",
        correct_index: 1,
        difficulty: "easy",
        category: "شخصيات"
      },
      {
        id: 603,
        question: "ما هو الحشرة التي تنتج العسل؟",
        options: [
          "الدبور",
          "النملة",
          "النحلة",
          "الفراشة"
        ],
        correct_answer: "النحلة",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 604,
        question: "ما اسم الحرف الذي يربط بين اسمين أو جملتين مثل 'الواو' و'الفاء'؟",
        options: [
          "حرف الاستفهام",
          "حرف العطف",
          "حرف الجر",
          "حرف النداء"
        ],
        correct_answer: "حرف العطف",
        correct_index: 1,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 605,
        question: "ما هو أول حرف في الأبجدية العربية؟",
        options: [
          "الجيم",
          "الألف",
          "الهاء",
          "الباء"
        ],
        correct_answer: "الألف",
        correct_index: 1,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 606,
        question: "من هو مؤسس شركة أمازون؟",
        options: [
          "جيف بيزوس",
          "مارك زوكربيرغ",
          "بيل غيتس",
          "ستيف جوبز"
        ],
        correct_answer: "جيف بيزوس",
        correct_index: 0,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 607,
        question: "ما اسم أطول سلسلة جبال في العالم فوق سطح الماء؟",
        options: [
          "جبال الأورال",
          "جبال الهيمالايا",
          "جبال الألب",
          "جبال الأنديز"
        ],
        correct_answer: "جبال الأنديز",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 608,
        question: "ما اسم البطولة الآسيوية الكبرى لكرة القدم على مستوى المنتخبات؟",
        options: [
          "كأس آسيا",
          "كأس العرب",
          "كأس الخليج",
          "دوري أبطال آسيا"
        ],
        correct_answer: "كأس آسيا",
        correct_index: 0,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 609,
        question: "في أي شهر يفرض صيام رمضان؟",
        options: [
          "شوال",
          "رمضان",
          "شعبان",
          "ذو القعدة"
        ],
        correct_answer: "رمضان",
        correct_index: 1,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 610,
        question: "من هو مؤلف روايات 'الفرسان الثلاثة' و'كونت مونت كريستو'؟",
        options: [
          "فيكتور هوغو",
          "جول فيرن",
          "ألكسندر دوما",
          "غوستاف فلوبير"
        ],
        correct_answer: "ألكسندر دوما",
        correct_index: 2,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 611,
        question: "ما هي السورة التي لا تبدأ بالبسملة؟",
        options: [
          "سورة يوسف",
          "سورة الكهف",
          "سورة مريم",
          "سورة التوبة"
        ],
        correct_answer: "سورة التوبة",
        correct_index: 3,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 612,
        question: "من هو لاعب كرة السلة الأمريكي الأسطوري الملقب بـ'الطيران' والحائز على 6 بطولات مع شيكاغو بولز؟",
        options: [
          "مايكل جوردان",
          "كوبي براينت",
          "ماجيك جونسون",
          "ليبرون جيمس"
        ],
        correct_answer: "مايكل جوردان",
        correct_index: 0,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 613,
        question: "ما هي الدولة الإفريقية التي لا يوجد لها منفذ بحري ومحاطة بجنوب أفريقيا بالكامل؟",
        options: [
          "ليسوتو",
          "بوتسوانا",
          "سوازيلاند (إسواتيني)",
          "زيمبابوي"
        ],
        correct_answer: "ليسوتو",
        correct_index: 0,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 614,
        question: "ما اسم الكأس السعودي الذي يُقام سنوياً بنظام خروج المغلوب؟",
        options: [
          "كأس السوبر",
          "كأس النخبة",
          "كأس خادم الحرمين الشريفين (كأس الملك)",
          "الدوري السعودي"
        ],
        correct_answer: "كأس خادم الحرمين الشريفين (كأس الملك)",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 615,
        question: "ما هو أطول نهر في قارة أوروبا؟",
        options: [
          "نهر الراين",
          "نهر الفولغا",
          "نهر السين",
          "نهر الدانوب"
        ],
        correct_answer: "نهر الفولغا",
        correct_index: 1,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 616,
        question: "من هو تلميذ سقراط الذي أسس الأكاديمية في أثينا؟",
        options: [
          "هوميروس",
          "أفلاطون",
          "أرسطو",
          "سقراط نفسه"
        ],
        correct_answer: "أفلاطون",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 617,
        question: "ما هي بطولة التنس الفرنسية الكبرى التي تُلعب على الملاعب الترابية؟",
        options: [
          "بطولة أستراليا المفتوحة",
          "ويمبلدون",
          "بطولة أمريكا المفتوحة",
          "رولان غاروس"
        ],
        correct_answer: "رولان غاروس",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 618,
        question: "من هي ملكة مصر الشهيرة التي ارتبطت علاقتها بيوليوس قيصر ومارك أنطونيو؟",
        options: [
          "كليوباترا",
          "نفرتيتي",
          "بلقيس",
          "حتشبسوت"
        ],
        correct_answer: "كليوباترا",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 619,
        question: "من هي المطربة المصرية الملقبة بـ'كوكب الشرق'؟",
        options: [
          "شادية",
          "أم كلثوم",
          "فيروز",
          "وردة الجزائرية"
        ],
        correct_answer: "أم كلثوم",
        correct_index: 1,
        difficulty: "easy",
        category: "شخصيات"
      },
      {
        id: 620,
        question: "ما هو أول لون في قوس قزح من الأعلى؟",
        options: [
          "الأخضر",
          "البنفسجي",
          "الأحمر",
          "الأزرق"
        ],
        correct_answer: "الأحمر",
        correct_index: 2,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 621,
        question: "ما هي أجف صحراء في العالم؟",
        options: [
          "الصحراء الكبرى",
          "صحراء غوبي",
          "صحراء كالاهاري",
          "صحراء أتاكاما"
        ],
        correct_answer: "صحراء أتاكاما",
        correct_index: 3,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 622,
        question: "ما هي الدولة التي تُلقب بـ'أرض الشمس المشرقة'؟",
        options: [
          "كوريا الجنوبية",
          "تايلاند",
          "اليابان",
          "الصين"
        ],
        correct_answer: "اليابان",
        correct_index: 2,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 623,
        question: "ما اسم فن تحسين الخط العربي وتجميله؟",
        options: [
          "البلاغة",
          "الإملاء",
          "الخط العربي",
          "النحو"
        ],
        correct_answer: "الخط العربي",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 624,
        question: "ما هو جمع كلمة 'رجل'؟",
        options: [
          "رجالات",
          "أرجل",
          "رجال",
          "رجول"
        ],
        correct_answer: "رجال",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 625,
        question: "ما هي عاصمة الأردن؟",
        options: [
          "عمّان",
          "الزرقاء",
          "إربد",
          "العقبة"
        ],
        correct_answer: "عمّان",
        correct_index: 0,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 626,
        question: "من هو الملحن النمساوي الملقب بـ'ملك الفالس'؟",
        options: [
          "شوبان",
          "بيتهوفن",
          "موزارت",
          "يوهان شتراوس الابن"
        ],
        correct_answer: "يوهان شتراوس الابن",
        correct_index: 3,
        difficulty: "hard",
        category: "شخصيات"
      },
      {
        id: 627,
        question: "في أي قارة تقع قمة إفرست؟",
        options: [
          "أوروبا",
          "آسيا",
          "أمريكا الجنوبية",
          "أفريقيا"
        ],
        correct_answer: "آسيا",
        correct_index: 1,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 628,
        question: "كم عدد الحلقات في شعار الألعاب الأولمبية؟",
        options: [
          "أربع حلقات",
          "ست حلقات",
          "سبع حلقات",
          "خمس حلقات"
        ],
        correct_answer: "خمس حلقات",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 629,
        question: "ما هو الاسم الذي يدل على مبالغة في وصف صاحبه مثل 'أكرم من' في المفاضلة؟",
        options: [
          "اسم الفاعل",
          "الصفة المشبهة",
          "اسم المفعول",
          "اسم التفضيل"
        ],
        correct_answer: "اسم التفضيل",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 630,
        question: "من هو صاحب رواية '1984' الشهيرة عن المراقبة الشمولية؟",
        options: [
          "إرنست همنغواي",
          "جورج أورويل",
          "فرانز كافكا",
          "ألدوس هكسلي"
        ],
        correct_answer: "جورج أورويل",
        correct_index: 1,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 631,
        question: "من هو عالم الرياضيات اليوناني الملقب بأب الهندسة؟",
        options: [
          "فيثاغورس",
          "أرخميدس",
          "إقليدس",
          "أرسطو"
        ],
        correct_answer: "إقليدس",
        correct_index: 2,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 632,
        question: "ما هو أكبر محيط يحد قارة أفريقيا من الغرب؟",
        options: [
          "المحيط الهندي",
          "المحيط الأطلسي",
          "المحيط الهادئ",
          "المحيط المتجمد الجنوبي"
        ],
        correct_answer: "المحيط الأطلسي",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 633,
        question: "ما هي الناقة التي خرجت من الصخرة معجزة لنبي الله صالح؟",
        options: [
          "ناقة الله",
          "لا شيء",
          "ناقة صالح فقط اسم آخر",
          "ناقة السلام"
        ],
        correct_answer: "ناقة الله",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 634,
        question: "ما هي عاصمة أفغانستان؟",
        options: [
          "قندهار",
          "كابل",
          "هرات",
          "مزار شريف"
        ],
        correct_answer: "كابل",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 635,
        question: "ما هو الاسم الذي يصف هيئة صاحبه وقت وقوع الفعل؟",
        options: [
          "التمييز",
          "المفعول المطلق",
          "المفعول فيه",
          "الحال"
        ],
        correct_answer: "الحال",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 636,
        question: "من هو الشاعر الملقب بشاعر النيل؟",
        options: [
          "حافظ إبراهيم",
          "أحمد شوقي",
          "إيليا أبو ماضي",
          "نزار قباني"
        ],
        correct_answer: "حافظ إبراهيم",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 637,
        question: "ما هو المصدر الذي يؤكد الفعل أو يبين نوعه أو عدده؟",
        options: [
          "المفعول المطلق",
          "المفعول فيه",
          "المفعول به",
          "المفعول لأجله"
        ],
        correct_answer: "المفعول المطلق",
        correct_index: 0,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 638,
        question: "ما اسم البطولة النهائية السنوية لدوري كرة القدم الأمريكية؟",
        options: [
          "النهائيات الوطنية",
          "كأس العالم",
          "كأس ستانلي",
          "السوبر بول"
        ],
        correct_answer: "السوبر بول",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 639,
        question: "ما هي الشجرة التي يُستخرج منها زيت الزيتون؟",
        options: [
          "شجرة الأركان",
          "شجرة اللوز",
          "شجرة النخيل",
          "شجرة الزيتون"
        ],
        correct_answer: "شجرة الزيتون",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 640,
        question: "ما اسم الرياضة الأمريكية الشهيرة التي تعتمد على حمل كرة بيضاوية الشكل عبر الملعب؟",
        options: [
          "كرة السلة",
          "البيسبول",
          "كرة القدم الأمريكية",
          "الرغبي"
        ],
        correct_answer: "كرة القدم الأمريكية",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 641,
        question: "ما هو الاسم الآخر لكرة القدم المستخدم في بعض الدول مثل بريطانيا؟",
        options: [
          "الرغبي",
          "الهوكي",
          "ساكر فقط أمريكياً بلا استخدام آخر",
          "فوتبول (Football)"
        ],
        correct_answer: "فوتبول (Football)",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 642,
        question: "من هو صاحب 'مقامات الحريري' الشهيرة؟",
        options: [
          "بديع الزمان الهمذاني",
          "ابن خلدون",
          "الجاحظ",
          "القاسم الحريري"
        ],
        correct_answer: "القاسم الحريري",
        correct_index: 3,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 643,
        question: "من هو مؤسس الدولة السعودية الأولى؟",
        options: [
          "الملك عبد العزيز",
          "الإمام تركي بن عبدالله",
          "الإمام فيصل بن تركي",
          "الإمام محمد بن سعود"
        ],
        correct_answer: "الإمام محمد بن سعود",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 644,
        question: "ما اسم الحركة التي يسجل فيها اللاعب هدفاً بضربة رأس؟",
        options: [
          "ركلة جزاء",
          "ركلة حرة",
          "تسديدة أرضية",
          "ضربة رأسية"
        ],
        correct_answer: "ضربة رأسية",
        correct_index: 3,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 645,
        question: "ما اسم المدينة التي كانت تُعرف بـ'يثرب' قبل الإسلام؟",
        options: [
          "الطائف",
          "مكة المكرمة",
          "المدينة المنورة",
          "خيبر"
        ],
        correct_answer: "المدينة المنورة",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 646,
        question: "من هو النادي السعودي الذي يلعب بالطاقم الأصفر ولُقّب بـ'العميد' في جدة؟",
        options: [
          "نادي الأهلي",
          "نادي الشباب",
          "نادي الاتحاد",
          "نادي الفتح"
        ],
        correct_answer: "نادي الاتحاد",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 647,
        question: "ما هو جمع كلمة 'كتاب'؟",
        options: [
          "كتابات",
          "كتيبات",
          "كتب متعددة",
          "كتب"
        ],
        correct_answer: "كتب",
        correct_index: 3,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 648,
        question: "ما هو النادي الإنجليزي الملقب بـ'الشياطين الحمر'؟",
        options: [
          "تشيلسي",
          "ليفربول",
          "آرسنال",
          "مانشستر يونايتد"
        ],
        correct_answer: "مانشستر يونايتد",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 649,
        question: "من هو الملك الفرعوني الذي اشتهر قبره بكنوزه في وادي الملوك؟",
        options: [
          "خوفو",
          "رمسيس الثاني",
          "توت عنخ آمون",
          "أخناتون"
        ],
        correct_answer: "توت عنخ آمون",
        correct_index: 2,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 650,
        question: "ما اسم الأسلوب البلاغي الذي يُحذف فيه المشبه أو المشبه به ويُذكر أحدهما فقط؟",
        options: [
          "الاستعارة",
          "الكناية",
          "الطباق",
          "التشبيه"
        ],
        correct_answer: "الاستعارة",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 651,
        question: "من هو اللاعب البرتغالي المعروف بلقب 'سي آر سفن'؟",
        options: [
          "كريم بنزيما",
          "نيمار",
          "كريستيانو رونالدو",
          "ليونيل ميسي"
        ],
        correct_answer: "كريستيانو رونالدو",
        correct_index: 2,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 652,
        question: "ما هي عاصمة تونس؟",
        options: [
          "سوسة",
          "القيروان",
          "تونس",
          "صفاقس"
        ],
        correct_answer: "تونس",
        correct_index: 2,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 653,
        question: "من هو أول رئيس لجمهورية جنوب أفريقيا بعد نهاية نظام الفصل العنصري؟",
        options: [
          "نيلسون مانديلا",
          "إف دبليو دي كليرك",
          "جاكوب زوما",
          "ديزموند توتو"
        ],
        correct_answer: "نيلسون مانديلا",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 654,
        question: "ما هو جمع كلمة 'أم'؟",
        options: [
          "أموم",
          "أمهة",
          "أمات فقط",
          "أمهات"
        ],
        correct_answer: "أمهات",
        correct_index: 3,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 655,
        question: "ما هو المضيق الذي يفصل بين آسيا وأوروبا في إسطنبول؟",
        options: [
          "مضيق البوسفور",
          "مضيق هرمز",
          "مضيق جبل طارق",
          "مضيق باب المندب"
        ],
        correct_answer: "مضيق البوسفور",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 656,
        question: "كم عدد الأسماء الخمسة في النحو العربي؟",
        options: [
          "ستة",
          "أربعة",
          "خمسة (أب، أخ، حم، فو، ذو)",
          "سبعة"
        ],
        correct_answer: "خمسة (أب، أخ، حم، فو، ذو)",
        correct_index: 2,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 657,
        question: "من هو النبي الذي أرسل إلى قوم ثمود؟",
        options: [
          "هود عليه السلام",
          "صالح عليه السلام",
          "شعيب عليه السلام",
          "لوط عليه السلام"
        ],
        correct_answer: "صالح عليه السلام",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 658,
        question: "من هو مؤسس الدولة الأموية في الأندلس الملقب بصقر قريش؟",
        options: [
          "عبد الرحمن الداخل",
          "طارق بن زياد",
          "موسى بن نصير",
          "عبد الرحمن الناصر"
        ],
        correct_answer: "عبد الرحمن الداخل",
        correct_index: 0,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 659,
        question: "كم عدد الجمرات التي يرميها الحاج في منى؟",
        options: [
          "أربع جمرات",
          "جمرتان",
          "ثلاث جمرات",
          "جمرة واحدة"
        ],
        correct_answer: "ثلاث جمرات",
        correct_index: 2,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 660,
        question: "ما هي عاصمة باكستان؟",
        options: [
          "كراتشي",
          "بيشاور",
          "لاهور",
          "إسلام آباد"
        ],
        correct_answer: "إسلام آباد",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 661,
        question: "في أي معركة هزم المسلمون الروم البيزنطيين في عهد أبي بكر وعمر؟",
        options: [
          "معركة القادسية",
          "معركة حطين",
          "معركة بدر",
          "معركة اليرموك"
        ],
        correct_answer: "معركة اليرموك",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 662,
        question: "ما هو الأسلوب الذي يُستخدم فيه 'يا' لمناداة شخص؟",
        options: [
          "أسلوب الأمر",
          "أسلوب التمني",
          "أسلوب النداء",
          "أسلوب الاستفهام"
        ],
        correct_answer: "أسلوب النداء",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 663,
        question: "من هو العالم صاحب نظرية النسبية؟",
        options: [
          "إسحاق نيوتن",
          "ألبرت أينشتاين",
          "ماكس بلانك",
          "نيلز بور"
        ],
        correct_answer: "ألبرت أينشتاين",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 664,
        question: "ما هو أكبر خليج في العالم؟",
        options: [
          "الخليج العربي",
          "خليج عدن",
          "خليج المكسيك",
          "خليج البنغال"
        ],
        correct_answer: "خليج المكسيك",
        correct_index: 2,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 665,
        question: "ما هي عملة كوريا الجنوبية؟",
        options: [
          "اليوان",
          "الوون الكوري",
          "الروبية",
          "الين"
        ],
        correct_answer: "الوون الكوري",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 666,
        question: "كل كم عام تُقام بطولة كأس العالم لكرة القدم؟",
        options: [
          "كل ثماني سنوات",
          "كل سنتين",
          "كل أربع سنوات",
          "كل ست سنوات"
        ],
        correct_answer: "كل أربع سنوات",
        correct_index: 2,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 667,
        question: "ما هي عاصمة الكويت؟",
        options: [
          "الجهراء",
          "الأحمدي",
          "مدينة الكويت",
          "حولي"
        ],
        correct_answer: "مدينة الكويت",
        correct_index: 2,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 668,
        question: "ما هو اسم أكبر مسجد في المملكة العربية السعودية من حيث السعة؟",
        options: [
          "المسجد الحرام",
          "المسجد النبوي",
          "جامع الإمام تركي بن عبدالله",
          "جامع الملك خالد"
        ],
        correct_answer: "المسجد الحرام",
        correct_index: 0,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 669,
        question: "ما اسم الحرب التي فقد فيها العرب أراضٍ واسعة عام 1967؟",
        options: [
          "حرب الخليج",
          "حرب النكبة 1948",
          "حرب النكسة (حرب الأيام الستة)",
          "حرب أكتوبر"
        ],
        correct_answer: "حرب النكسة (حرب الأيام الستة)",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 670,
        question: "ما هي عاصمة دولة الكونغو الديمقراطية؟",
        options: [
          "برازافيل",
          "لوساكا",
          "لواندا",
          "كينشاسا"
        ],
        correct_answer: "كينشاسا",
        correct_index: 3,
        difficulty: "hard",
        category: "عملات ودول"
      },
      {
        id: 671,
        question: "كم عدد المذاهب الفقهية السنية الأربعة المشهورة؟",
        options: [
          "ثلاثة",
          "خمسة",
          "اثنان",
          "أربعة"
        ],
        correct_answer: "أربعة",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 672,
        question: "من هو القائد المسلم الذي فتح مصر؟",
        options: [
          "سعد بن أبي وقاص",
          "عمرو بن العاص",
          "خالد بن الوليد",
          "طارق بن زياد"
        ],
        correct_answer: "عمرو بن العاص",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 673,
        question: "من هي أول امرأة عربية تفوز بجائزة نوبل؟",
        options: [
          "أم كلثوم",
          "نوال السعداوي",
          "توكل كرمان (اليمنية)",
          "فيروز"
        ],
        correct_answer: "توكل كرمان (اليمنية)",
        correct_index: 2,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 674,
        question: "ما اسم أول امرأة سعودية شاركت في الألعاب الأولمبية؟",
        options: [
          "دلما مالكي",
          "سارة عطار (شاركت في أولمبياد لندن 2012)",
          "وجدان شاهين",
          "هدى الشعلان"
        ],
        correct_answer: "سارة عطار (شاركت في أولمبياد لندن 2012)",
        correct_index: 1,
        difficulty: "hard",
        category: "السعودية"
      },
      {
        id: 675,
        question: "ما هو اسم أعرق بطولة أندية أوروبية لكرة القدم؟",
        options: [
          "الدوري الأوروبي",
          "كأس الاتحاد الأوروبي",
          "دوري أبطال أوروبا",
          "كأس السوبر الأوروبي"
        ],
        correct_answer: "دوري أبطال أوروبا",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 676,
        question: "من هو مؤسس فن المقامة في الأدب العربي؟",
        options: [
          "بديع الزمان الهمذاني",
          "الحريري",
          "ابن المقفع",
          "الجاحظ"
        ],
        correct_answer: "بديع الزمان الهمذاني",
        correct_index: 0,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 677,
        question: "ما هو أطول نهر في العالم؟",
        options: [
          "نهر النيل",
          "نهر المسيسيبي",
          "نهر اليانغتسي",
          "نهر الأمازون"
        ],
        correct_answer: "نهر النيل",
        correct_index: 0,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 678,
        question: "ما هو أكبر طائر في العالم من حيث الحجم ولا يطير؟",
        options: [
          "النسر",
          "النعامة",
          "البطريق",
          "الحبارى"
        ],
        correct_answer: "النعامة",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 679,
        question: "ما هي المدينة السعودية التي تُعد أقرب المدن الكبرى لمضيق باب المندب؟",
        options: [
          "العلا",
          "ينبع",
          "جازان",
          "تبوك"
        ],
        correct_answer: "جازان",
        correct_index: 2,
        difficulty: "hard",
        category: "السعودية"
      },
      {
        id: 680,
        question: "ما هي عملة العراق؟",
        options: [
          "الجنيه",
          "الدرهم",
          "الدينار العراقي",
          "الريال"
        ],
        correct_answer: "الدينار العراقي",
        correct_index: 2,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 681,
        question: "ما هو الحيوان الأسطوري نصف إنسان نصف حصان في الأساطير اليونانية؟",
        options: [
          "المينوتور",
          "بيغاسوس",
          "القنطور",
          "الكيوبيد"
        ],
        correct_answer: "القنطور",
        correct_index: 2,
        difficulty: "hard",
        category: "ثقافة عامة"
      },
      {
        id: 682,
        question: "من هو أول من أسلم من الرجال؟",
        options: [
          "علي بن أبي طالب",
          "عثمان بن عفان",
          "عمر بن الخطاب",
          "أبو بكر الصديق"
        ],
        correct_answer: "أبو بكر الصديق",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 683,
        question: "ما هي عاصمة تنزانيا (العاصمة الرسمية)؟",
        options: [
          "دار السلام",
          "كمبالا",
          "دودوما",
          "نيروبي"
        ],
        correct_answer: "دودوما",
        correct_index: 2,
        difficulty: "hard",
        category: "عملات ودول"
      },
      {
        id: 684,
        question: "من هو حفيد جنكيز خان الذي دمّر بغداد وأسقط الخلافة العباسية؟",
        options: [
          "جنكيز خان",
          "هولاكو خان",
          "تيمورلنك",
          "قوبلاي خان"
        ],
        correct_answer: "هولاكو خان",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 685,
        question: "ما هي أطول سورة في القرآن الكريم؟",
        options: [
          "سورة آل عمران",
          "سورة الأعراف",
          "سورة النساء",
          "سورة البقرة"
        ],
        correct_answer: "سورة البقرة",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 686,
        question: "ما هي الهيئة السعودية المسؤولة عن تطوير قطاع السياحة في المملكة؟",
        options: [
          "هيئة الترفيه",
          "الهيئة الملكية لمحمية العلا",
          "وزارة السياحة فقط باسم مختلف",
          "الهيئة السعودية للسياحة"
        ],
        correct_answer: "الهيئة السعودية للسياحة",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 687,
        question: "كم سنة استمرت الدعوة الإسلامية السرية في مكة؟",
        options: [
          "خمس سنوات",
          "عشر سنوات",
          "سنة واحدة",
          "ثلاث سنوات"
        ],
        correct_answer: "ثلاث سنوات",
        correct_index: 3,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 688,
        question: "ما هو النهر الذي يمر عبر مدينتي القاهرة والأقصر؟",
        options: [
          "نهر دجلة",
          "نهر الأردن",
          "نهر الفرات",
          "نهر النيل"
        ],
        correct_answer: "نهر النيل",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 689,
        question: "كم عدد اللاعبين في فريق كرة السلة داخل الملعب؟",
        options: [
          "أربعة لاعبين",
          "ستة لاعبين",
          "سبعة لاعبين",
          "خمسة لاعبين"
        ],
        correct_answer: "خمسة لاعبين",
        correct_index: 3,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 690,
        question: "من هو السلطان المملوكي الذي طرد الصليبيين نهائياً من الشام؟",
        options: [
          "الأشرف خليل بن قلاوون",
          "الظاهر بيبرس",
          "صلاح الدين",
          "قطز"
        ],
        correct_answer: "الأشرف خليل بن قلاوون",
        correct_index: 0,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 691,
        question: "ما هو اسم البطولة القارية لكرة القدم في أفريقيا؟",
        options: [
          "كوبا أمريكا",
          "كأس آسيا",
          "كأس الأمم الأفريقية",
          "اليورو"
        ],
        correct_answer: "كأس الأمم الأفريقية",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 692,
        question: "أين تقع شلالات فيكتوريا الشهيرة؟",
        options: [
          "في البرازيل",
          "بين كندا وأمريكا",
          "في جنوب أفريقيا",
          "بين زامبيا وزيمبابوي"
        ],
        correct_answer: "بين زامبيا وزيمبابوي",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 693,
        question: "في أي عام سقطت بغداد على يد المغول وانتهت الخلافة العباسية؟",
        options: [
          "1258",
          "1453",
          "1099",
          "1258 صحيح فعلاً"
        ],
        correct_answer: "1258",
        correct_index: 0,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 694,
        question: "من هو عالم الاجتماع والمؤرخ المسلم صاحب نظرية 'العصبية' في كتاب المقدمة؟",
        options: [
          "الفارابي",
          "ابن خلدون",
          "ابن سينا",
          "الكندي"
        ],
        correct_answer: "ابن خلدون",
        correct_index: 1,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 695,
        question: "من هو الملك الذي وحّد المملكة العربية السعودية وأسسها؟",
        options: [
          "الملك سعود",
          "الملك فهد",
          "الملك فيصل",
          "الملك عبد العزيز بن عبد الرحمن آل سعود"
        ],
        correct_answer: "الملك عبد العزيز بن عبد الرحمن آل سعود",
        correct_index: 3,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 696,
        question: "ما اسم المبنى الدائري القديم في روما المستخدم للمصارعات؟",
        options: [
          "قوس النصر",
          "البارثينون",
          "البانثيون",
          "الكولوسيوم"
        ],
        correct_answer: "الكولوسيوم",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 697,
        question: "ما اسم الجبل الأعلى في قارة أفريقيا؟",
        options: [
          "جبل كينيا",
          "جبل كليمنجارو",
          "جبل إلبروس",
          "جبل أطلس"
        ],
        correct_answer: "جبل كليمنجارو",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 698,
        question: "ما اسم أعلى برج في العالم حالياً؟",
        options: [
          "برج إيفل",
          "إمباير ستيت",
          "برج طوكيو",
          "برج خليفة"
        ],
        correct_answer: "برج خليفة",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 699,
        question: "ما هي عملة إيران؟",
        options: [
          "الريال الإيراني",
          "الدينار",
          "الدرهم",
          "التومان فقط رسمياً دون الريال"
        ],
        correct_answer: "الريال الإيراني",
        correct_index: 0,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 700,
        question: "من هو تلميذ أفلاطون ومعلم الإسكندر الأكبر؟",
        options: [
          "سقراط",
          "أرسطو",
          "أفلاطون",
          "فيثاغورس"
        ],
        correct_answer: "أرسطو",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 701,
        question: "ما هي عاصمة فنزويلا؟",
        options: [
          "بوغوتا",
          "ليما",
          "كيتو",
          "كاراكاس"
        ],
        correct_answer: "كاراكاس",
        correct_index: 3,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 702,
        question: "من هو عالم المسلم الذي وضع أسس علم البصريات الحديث؟",
        options: [
          "ابن الهيثم",
          "الكندي",
          "البيروني",
          "الخوارزمي"
        ],
        correct_answer: "ابن الهيثم",
        correct_index: 0,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 703,
        question: "ما هي أعلى قمة جبلية في العالم؟",
        options: [
          "دينالي",
          "إلبروس",
          "إفرست",
          "كيليمنجارو"
        ],
        correct_answer: "إفرست",
        correct_index: 2,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 704,
        question: "ما هو مؤنث كلمة 'ثور'؟",
        options: [
          "ثائرة",
          "ثورة",
          "بقرية",
          "بقرة"
        ],
        correct_answer: "بقرة",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 705,
        question: "كم مرة تأتي السنة الكبيسة عادة؟",
        options: [
          "كل عشر سنوات",
          "كل خمس سنوات",
          "كل سنتين",
          "كل أربع سنوات"
        ],
        correct_answer: "كل أربع سنوات",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 706,
        question: "ما هو أخف عنصر في الجدول الدوري؟",
        options: [
          "الهيدروجين",
          "الهيليوم",
          "الأكسجين",
          "النيتروجين"
        ],
        correct_answer: "الهيدروجين",
        correct_index: 0,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 707,
        question: "ما اسم رياضة الأولمبياد التي تعود جذورها إلى اليونان القديمة؟",
        options: [
          "كأس العالم",
          "بطولة ويمبلدون",
          "سباق الفورمولا",
          "الألعاب الأولمبية"
        ],
        correct_answer: "الألعاب الأولمبية",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 708,
        question: "كم عدد ركعات صلاة المغرب؟",
        options: [
          "ركعة واحدة",
          "ركعتان",
          "ثلاث ركعات",
          "أربع ركعات"
        ],
        correct_answer: "ثلاث ركعات",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 709,
        question: "ما اسم الثورة العربية الكبرى التي قادها الشريف حسين بن علي ضد العثمانيين؟",
        options: [
          "ثورة الزنج",
          "الثورة الفلسطينية",
          "ثورة العشرين",
          "الثورة العربية الكبرى"
        ],
        correct_answer: "الثورة العربية الكبرى",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 710,
        question: "ما هي عملة الفلبين؟",
        options: [
          "الروبية",
          "الدونغ",
          "الرينغيت",
          "البيزو الفلبيني"
        ],
        correct_answer: "البيزو الفلبيني",
        correct_index: 3,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 711,
        question: "ما هو أصغر عظم في جسم الإنسان ويوجد في الأذن؟",
        options: [
          "الترقوة",
          "الفخذ",
          "الركاب (في الأذن الوسطى)",
          "الضلع"
        ],
        correct_answer: "الركاب (في الأذن الوسطى)",
        correct_index: 2,
        difficulty: "hard",
        category: "ثقافة عامة"
      },
      {
        id: 712,
        question: "ما هي عملة تايلاند؟",
        options: [
          "الدونغ",
          "البيزو",
          "الرينغيت",
          "الباهت التايلاندي"
        ],
        correct_answer: "الباهت التايلاندي",
        correct_index: 3,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 713,
        question: "من هو مؤلف كتاب 'الكتاب' الشهير في النحو العربي؟",
        options: [
          "ابن مالك",
          "الخليل بن أحمد",
          "سيبويه",
          "ابن هشام"
        ],
        correct_answer: "سيبويه",
        correct_index: 2,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 714,
        question: "ما هو الاسم الذي يدل على السؤال مثل 'من' و'ماذا'؟",
        options: [
          "اسم الإشارة",
          "اسم الاستفهام",
          "الاسم الموصول",
          "اسم الشرط"
        ],
        correct_answer: "اسم الاستفهام",
        correct_index: 1,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 715,
        question: "ما هو جمع المذكر السالم في حالة الرفع؟",
        options: [
          "بزيادة الياء والنون فقط",
          "بزيادة الواو والنون",
          "بزيادة الألف والتاء",
          "بزيادة الألف والنون"
        ],
        correct_answer: "بزيادة الواو والنون",
        correct_index: 1,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 716,
        question: "ما هو الفعل الذي يحتاج إلى مفعول به ليكتمل معناه؟",
        options: [
          "الفعل الناقص",
          "الفعل الجامد",
          "الفعل المتعدي",
          "الفعل اللازم"
        ],
        correct_answer: "الفعل المتعدي",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 717,
        question: "ما اسم أطول آية في القرآن الكريم؟",
        options: [
          "آية النور",
          "آية الحجاب",
          "آية الدَّيْن",
          "آية الكرسي"
        ],
        correct_answer: "آية الدَّيْن",
        correct_index: 2,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 718,
        question: "ما اسم الطاعون الذي أباد جزءاً كبيراً من سكان أوروبا في القرن الرابع عشر؟",
        options: [
          "الكوليرا الكبرى",
          "الموت الأسود",
          "الإنفلونزا الإسبانية",
          "الطاعون الأنطوني"
        ],
        correct_answer: "الموت الأسود",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 719,
        question: "ما اسم أول جامعة/مدرسة إسلامية عريقة أسستها فاطمة الفهرية بالمغرب؟",
        options: [
          "جامعة الزيتونة",
          "الأزهر الشريف",
          "جامعة القرويين",
          "جامع النظامية"
        ],
        correct_answer: "جامعة القرويين",
        correct_index: 2,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 720,
        question: "ما هي عاصمة مصر؟",
        options: [
          "القاهرة",
          "الأقصر",
          "الإسكندرية",
          "الجيزة"
        ],
        correct_answer: "القاهرة",
        correct_index: 0,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 721,
        question: "ما هو اتجاه الصلاة عند المسلمين؟",
        options: [
          "بيت المقدس",
          "الشرق مطلقاً",
          "القبلة (الكعبة المشرفة)",
          "الشمال"
        ],
        correct_answer: "القبلة (الكعبة المشرفة)",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 722,
        question: "من هو النبي الذي كان نجاراً؟",
        options: [
          "إدريس عليه السلام",
          "داود عليه السلام",
          "زكريا عليه السلام",
          "نوح عليه السلام"
        ],
        correct_answer: "نوح عليه السلام",
        correct_index: 3,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 723,
        question: "في أي مدينة وُلد النبي محمد صلى الله عليه وسلم؟",
        options: [
          "الطائف",
          "القدس",
          "مكة المكرمة",
          "المدينة المنورة"
        ],
        correct_answer: "مكة المكرمة",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 724,
        question: "ما اسم النداء الذي يُعلن به عن دخول وقت الصلاة؟",
        options: [
          "الأذان",
          "التلبية",
          "الإقامة",
          "التكبير"
        ],
        correct_answer: "الأذان",
        correct_index: 0,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 725,
        question: "ما هي عملة الإمارات العربية المتحدة؟",
        options: [
          "الجنيه",
          "الدرهم الإماراتي",
          "الريال",
          "الدينار"
        ],
        correct_answer: "الدرهم الإماراتي",
        correct_index: 1,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 726,
        question: "من هو العالم المسلم الذي يُعد أبا الطب الحديث وصاحب كتاب 'القانون في الطب'؟",
        options: [
          "الزهراوي",
          "ابن سينا",
          "الرازي",
          "ابن النفيس"
        ],
        correct_answer: "ابن سينا",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 727,
        question: "ما هي الحروف التي تنصب الفعل المضارع؟",
        options: [
          "لم ولما ولام الأمر",
          "أن ولن وكي وإذن",
          "إن ولو ولولا",
          "هل والهمزة"
        ],
        correct_answer: "أن ولن وكي وإذن",
        correct_index: 1,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 728,
        question: "ما اسم البئر المقدسة الموجودة في مكة المكرمة؟",
        options: [
          "بئر زمزم",
          "بئر رومة",
          "بئر بضاعة",
          "بئر أريس"
        ],
        correct_answer: "بئر زمزم",
        correct_index: 0,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 729,
        question: "في أي محيط تقع جزر المالديف السياحية الشهيرة؟",
        options: [
          "البحر المتوسط",
          "المحيط الأطلسي",
          "المحيط الهندي",
          "المحيط الهادئ"
        ],
        correct_answer: "المحيط الهندي",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 730,
        question: "ما اسم التمثال الشهير الذي يقف عند مدخل ميناء نيويورك؟",
        options: [
          "تمثال المسيح الفادي",
          "تمثال ديفيد",
          "تمثال الحرية",
          "أبو الهول"
        ],
        correct_answer: "تمثال الحرية",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 731,
        question: "ما اسم الحضارة التي اشتهرت بالتجارة البحرية واخترعت أول أبجدية صوتية؟",
        options: [
          "السومريون",
          "الفينيقيون",
          "الآشوريون",
          "الأنباط"
        ],
        correct_answer: "الفينيقيون",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 732,
        question: "ما اسم الدولة التي كانت تُعرف سابقاً باسم 'سيلان'؟",
        options: [
          "سريلانكا",
          "نيبال",
          "ميانمار",
          "بنغلاديش"
        ],
        correct_answer: "سريلانكا",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 733,
        question: "ما اسم السورة التي سميت باسم أم النبي عيسى عليه السلام؟",
        options: [
          "سورة مريم",
          "سورة آل عمران",
          "سورة المائدة",
          "سورة النساء"
        ],
        correct_answer: "سورة مريم",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 734,
        question: "من هو أول الأنبياء وأول البشر؟",
        options: [
          "نوح عليه السلام",
          "إبراهيم عليه السلام",
          "آدم عليه السلام",
          "إدريس عليه السلام"
        ],
        correct_answer: "آدم عليه السلام",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 735,
        question: "ما اسم الكتابة الرمزية التي استخدمها المصريون القدماء؟",
        options: [
          "اللاتينية",
          "المسمارية",
          "الفينيقية",
          "الهيروغليفية"
        ],
        correct_answer: "الهيروغليفية",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 736,
        question: "ما هو المنتخب الذي فاز بكأس العالم لكرة القدم لعام 1990 وكان مستضيفاً سابقاً؟",
        options: [
          "إيطاليا",
          "البرازيل",
          "ألمانيا الغربية",
          "الأرجنتين"
        ],
        correct_answer: "ألمانيا الغربية",
        correct_index: 2,
        difficulty: "hard",
        category: "رياضة"
      },
      {
        id: 737,
        question: "ما اسم أشهر سباق خيل سنوي يُقام في إنجلترا؟",
        options: [
          "سباق الدربي الأمريكي",
          "كأس ملبورن",
          "سباق رويال أسكوت",
          "سباق دبي العالمي"
        ],
        correct_answer: "سباق رويال أسكوت",
        correct_index: 2,
        difficulty: "hard",
        category: "رياضة"
      },
      {
        id: 738,
        question: "كم تبلغ درجة تجمد الماء بالمئوية؟",
        options: [
          "-10 درجات",
          "5 درجات",
          "10 درجات",
          "صفر درجة مئوية"
        ],
        correct_answer: "صفر درجة مئوية",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 739,
        question: "في أي عام ألقيت القنبلة الذرية على هيروشيما؟",
        options: [
          "1943",
          "1944",
          "1945",
          "1946"
        ],
        correct_answer: "1945",
        correct_index: 2,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 740,
        question: "ما هي عملة روسيا؟",
        options: [
          "اليورو",
          "الروبل الروسي",
          "الدولار",
          "الفرنك"
        ],
        correct_answer: "الروبل الروسي",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 741,
        question: "من هو مكتشف البنسلين؟",
        options: [
          "ألكسندر فلمنغ",
          "لويس باستور",
          "إدوارد جينر",
          "روبرت كوخ"
        ],
        correct_answer: "ألكسندر فلمنغ",
        correct_index: 0,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 742,
        question: "كم عدد مناطق المملكة العربية السعودية الإدارية؟",
        options: [
          "10 مناطق",
          "15 منطقة",
          "13 منطقة",
          "20 منطقة"
        ],
        correct_answer: "13 منطقة",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 743,
        question: "كم مرة تكررت كلمة 'الله' تقريباً في القرآن الكريم؟",
        options: [
          "ألف مرة",
          "عشرة آلاف مرة",
          "أكثر من 2600 مرة",
          "خمسمئة مرة"
        ],
        correct_answer: "أكثر من 2600 مرة",
        correct_index: 2,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 744,
        question: "من هو عالم الفلك الذي أثبت أن الأرض تدور حول الشمس وليس العكس (النظام المركزي الشمسي)؟",
        options: [
          "نيكولاس كوبرنيكوس",
          "توليموس",
          "يوهانس كبلر",
          "غاليليو غاليلي"
        ],
        correct_answer: "نيكولاس كوبرنيكوس",
        correct_index: 0,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 745,
        question: "ما هو الاسم الذي يُطلق على الحرف الذي يدخل على الفعل المضارع ولا يغير إعرابه؟",
        options: [
          "حرف غير عامل (مهمل)",
          "حرف نداء",
          "حرف جازم",
          "حرف ناصب"
        ],
        correct_answer: "حرف غير عامل (مهمل)",
        correct_index: 0,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 746,
        question: "ما اسم رياضة الدراجات النارية السريعة على الحلبات؟",
        options: [
          "موتو جي بي",
          "ناسكار",
          "الفورمولا 1",
          "رالي داكار"
        ],
        correct_answer: "موتو جي بي",
        correct_index: 0,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 747,
        question: "ما هي عاصمة الأرجنتين؟",
        options: [
          "كوردوبا",
          "مندوزا",
          "روزاريو",
          "بوينس آيرس"
        ],
        correct_answer: "بوينس آيرس",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 748,
        question: "ما اسم أكبر المهرجانات الترفيهية الموسمية في الرياض والتي تنظمها هيئة الترفيه سنوياً؟",
        options: [
          "موسم جدة",
          "مهرجان الجنادرية",
          "مهرجان القرية التراثية",
          "موسم الرياض"
        ],
        correct_answer: "موسم الرياض",
        correct_index: 3,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 749,
        question: "ما هي عملة الولايات المتحدة الأمريكية؟",
        options: [
          "الين",
          "اليورو",
          "الدولار الأمريكي",
          "الجنيه الإسترليني"
        ],
        correct_answer: "الدولار الأمريكي",
        correct_index: 2,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 750,
        question: "من هما مخترعا الطائرة؟",
        options: [
          "نيكولا تسلا",
          "هنري فورد",
          "الأخوان رايت",
          "توماس إديسون"
        ],
        correct_answer: "الأخوان رايت",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 751,
        question: "ما اسم القهوة التقليدية السعودية التي تُقدّم عادة مع التمر في الضيافة؟",
        options: [
          "الإسبريسو",
          "القهوة التركية",
          "القهوة العربية (السعودية)",
          "القهوة الأمريكية"
        ],
        correct_answer: "القهوة العربية (السعودية)",
        correct_index: 2,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 752,
        question: "من هو مؤسس الجمهورية التركية الحديثة بعد سقوط الخلافة العثمانية؟",
        options: [
          "عصمت إينونو",
          "مصطفى كمال أتاتورك",
          "سليمان القانوني",
          "عبد الحميد الثاني"
        ],
        correct_answer: "مصطفى كمال أتاتورك",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 753,
        question: "ما هو أطول برج في العالم قبل بناء برج خليفة؟",
        options: [
          "إمباير ستيت بيلدنغ",
          "برج تايبيه 101",
          "برج إيفل",
          "برج بيتروناس"
        ],
        correct_answer: "برج تايبيه 101",
        correct_index: 1,
        difficulty: "hard",
        category: "ثقافة عامة"
      },
      {
        id: 754,
        question: "من هو النبي الذي دعا قومه 950 عاماً؟",
        options: [
          "نوح عليه السلام",
          "هود عليه السلام",
          "صالح عليه السلام",
          "شعيب عليه السلام"
        ],
        correct_answer: "نوح عليه السلام",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 755,
        question: "ما هو جمع كلمة 'بيت'؟",
        options: [
          "بياتات",
          "بيوتات",
          "بيوت",
          "أبيات"
        ],
        correct_answer: "بيوت",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 756,
        question: "كم عدد الحروف الشمسية في اللغة العربية؟",
        options: [
          "10 أحرف",
          "12 حرفاً",
          "14 حرفاً",
          "20 حرفاً"
        ],
        correct_answer: "14 حرفاً",
        correct_index: 2,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 757,
        question: "ما هي عاصمة ليبيا؟",
        options: [
          "سرت",
          "بنغازي",
          "مصراتة",
          "طرابلس"
        ],
        correct_answer: "طرابلس",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 758,
        question: "من هو النبي الذي أرسل إلى قوم عاد؟",
        options: [
          "شعيب عليه السلام",
          "صالح عليه السلام",
          "لوط عليه السلام",
          "هود عليه السلام"
        ],
        correct_answer: "هود عليه السلام",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 759,
        question: "ما اسم الشعار الوطني السعودي الذي يظهر فيه سيفان ونخلة؟",
        options: [
          "شعار الحرس الوطني فقط",
          "شعار أرامكو",
          "الشعار الوطني السعودي (السيفان والنخلة)",
          "شعار وزارة الداخلية فقط"
        ],
        correct_answer: "الشعار الوطني السعودي (السيفان والنخلة)",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 760,
        question: "ما هي أكبر شركة تقنية تمتلك محرك البحث الأشهر عالمياً؟",
        options: [
          "أمازون",
          "غوغل",
          "مايكروسوفت",
          "آبل"
        ],
        correct_answer: "غوغل",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 761,
        question: "من هو النبي الذي كلمه الله تكليماً؟",
        options: [
          "موسى عليه السلام",
          "عيسى عليه السلام",
          "محمد صلى الله عليه وسلم",
          "إبراهيم عليه السلام"
        ],
        correct_answer: "موسى عليه السلام",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 762,
        question: "من هو مؤسس شركة آبل؟",
        options: [
          "بيل غيتس",
          "ستيف جوبز",
          "إيلون ماسك",
          "جيف بيزوس"
        ],
        correct_answer: "ستيف جوبز",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 763,
        question: "ما اسم المؤتمر الذي اجتمع فيه الحلفاء لتقسيم النفوذ بعد الحرب العالمية الثانية؟",
        options: [
          "مؤتمر فيينا",
          "مؤتمر يالطا",
          "مؤتمر باندونغ",
          "مؤتمر برلين"
        ],
        correct_answer: "مؤتمر يالطا",
        correct_index: 1,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 764,
        question: "ما هو أطول نهر في الصين؟",
        options: [
          "نهر اليانغتسي",
          "نهر ميكونغ",
          "نهر بيرل",
          "النهر الأصفر"
        ],
        correct_answer: "نهر اليانغتسي",
        correct_index: 0,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 765,
        question: "ما هي عاصمة فنلندا؟",
        options: [
          "إسبو",
          "توركو",
          "تامبيري",
          "هلسنكي"
        ],
        correct_answer: "هلسنكي",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 766,
        question: "ما اسم الكتاب المقدس عند المسلمين؟",
        options: [
          "الإنجيل",
          "الزبور",
          "القرآن الكريم",
          "التوراة"
        ],
        correct_answer: "القرآن الكريم",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 767,
        question: "ما اسم المضيق الذي سُمي باسم القائد طارق بن زياد؟",
        options: [
          "مضيق البوسفور",
          "مضيق هرمز",
          "مضيق باب المندب",
          "مضيق جبل طارق"
        ],
        correct_answer: "مضيق جبل طارق",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 768,
        question: "ما اسم الرياضة التي تعتمد على ركوب الدراجات لمسافات طويلة وتشتهر بها بطولة تور دو فرانس؟",
        options: [
          "السباحة",
          "الجري",
          "التزلج",
          "ركوب الدراجات"
        ],
        correct_answer: "ركوب الدراجات",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 769,
        question: "في أي عام سُمح للمرأة السعودية بقيادة السيارة رسمياً؟",
        options: [
          "2020",
          "2018",
          "2010",
          "2015"
        ],
        correct_answer: "2018",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 770,
        question: "كم عدد أشهر السنة الميلادية؟",
        options: [
          "أحد عشر شهراً",
          "ثلاثة عشر شهراً",
          "عشرة أشهر",
          "اثنا عشر شهراً"
        ],
        correct_answer: "اثنا عشر شهراً",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 771,
        question: "ما هي المدينة السعودية التي تشتهر بمناخها المعتدل وتُلقب بمصيف المملكة؟",
        options: [
          "تبوك",
          "الطائف",
          "الباحة",
          "أبها"
        ],
        correct_answer: "الطائف",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 772,
        question: "ما اسم أرخبيل الجزر السعودي الواقع في البحر الأحمر جنوب جازان؟",
        options: [
          "جزر أملج",
          "جزر تاروت",
          "جزر الوقاد",
          "جزر فرسان"
        ],
        correct_answer: "جزر فرسان",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 773,
        question: "في أي عام كانت غزوة بدر الكبرى؟",
        options: [
          "السنة الثانية للهجرة",
          "السنة الثالثة للهجرة",
          "السنة الأولى للهجرة",
          "السنة الخامسة للهجرة"
        ],
        correct_answer: "السنة الثانية للهجرة",
        correct_index: 0,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 774,
        question: "ما هو العنصر الكيميائي الذي يحمل الرمز 'Fe'؟",
        options: [
          "النحاس",
          "الذهب",
          "الفضة",
          "الحديد"
        ],
        correct_answer: "الحديد",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 775,
        question: "ما اسم المكان بين منبر النبي وبيته الذي يُعد من رياض الجنة؟",
        options: [
          "المسجد الحرام",
          "الروضة الشريفة",
          "منى",
          "الحجرة النبوية"
        ],
        correct_answer: "الروضة الشريفة",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 776,
        question: "ما اسم الشعيرة التي يؤديها الحجاج سبعة أشواط بين الصفا والمروة؟",
        options: [
          "السعي",
          "الطواف",
          "الوقوف بعرفة",
          "الرمي"
        ],
        correct_answer: "السعي",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 777,
        question: "من هو النادي السعودي الملقب بـ'العميد'؟",
        options: [
          "نادي الأهلي",
          "نادي النصر",
          "نادي الاتحاد",
          "نادي الهلال"
        ],
        correct_answer: "نادي الهلال",
        correct_index: 3,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 778,
        question: "ما هي أكبر دولة عربية من حيث عدد السكان؟",
        options: [
          "العراق",
          "الجزائر",
          "مصر",
          "السعودية"
        ],
        correct_answer: "مصر",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 779,
        question: "ما هي عاصمة إندونيسيا؟",
        options: [
          "جاكرتا",
          "باندونغ",
          "سورابايا",
          "بالي"
        ],
        correct_answer: "جاكرتا",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 780,
        question: "من هو القائد المقدوني الذي فتح إمبراطورية شاسعة قبل الميلاد ولُقّب بـ'الأكبر'؟",
        options: [
          "داريوس",
          "يوليوس قيصر",
          "الإسكندر الأكبر",
          "هانيبال"
        ],
        correct_answer: "الإسكندر الأكبر",
        correct_index: 2,
        difficulty: "easy",
        category: "شخصيات"
      },
      {
        id: 781,
        question: "في أي مدينة يقع برج خليفة؟",
        options: [
          "الدوحة",
          "أبوظبي",
          "الرياض",
          "دبي"
        ],
        correct_answer: "دبي",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 782,
        question: "ما هي عملة النرويج؟",
        options: [
          "الفرنك",
          "الين",
          "الكرونة النرويجية",
          "اليورو"
        ],
        correct_answer: "الكرونة النرويجية",
        correct_index: 2,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 783,
        question: "ما هي المدينة التي تُلقب بـ'مدينة الضباب'؟",
        options: [
          "نيويورك",
          "برلين",
          "باريس",
          "لندن"
        ],
        correct_answer: "لندن",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 784,
        question: "ما هو الغاز الأكثر وفرة في الغلاف الجوي للأرض؟",
        options: [
          "الأكسجين",
          "الأرجون",
          "ثاني أكسيد الكربون",
          "النيتروجين"
        ],
        correct_answer: "النيتروجين",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 785,
        question: "ما هي عاصمة العراق؟",
        options: [
          "البصرة",
          "الموصل",
          "بغداد",
          "أربيل"
        ],
        correct_answer: "بغداد",
        correct_index: 2,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 786,
        question: "ما هو مضاد كلمة 'يقظة'؟",
        options: [
          "تعب",
          "راحة",
          "سكون",
          "نوم"
        ],
        correct_answer: "نوم",
        correct_index: 3,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 787,
        question: "ما اسم فن النثر الفني القصصي الذي اشتهر به بديع الزمان الهمذاني؟",
        options: [
          "القصيدة",
          "الخطبة",
          "الرسالة",
          "المقامة"
        ],
        correct_answer: "المقامة",
        correct_index: 3,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 788,
        question: "ما اسم الغزوة التي حفر فيها المسلمون خندقاً حول المدينة؟",
        options: [
          "غزوة الخندق",
          "غزوة بدر",
          "غزوة أحد",
          "غزوة حنين"
        ],
        correct_answer: "غزوة الخندق",
        correct_index: 0,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 789,
        question: "ما هي عاصمة جيبوتي؟",
        options: [
          "دخيل",
          "تاجورة",
          "علي صبيح",
          "جيبوتي"
        ],
        correct_answer: "جيبوتي",
        correct_index: 3,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 790,
        question: "من هو النبي الذي أوتي علم تسخير الرياح والجن؟",
        options: [
          "سليمان عليه السلام",
          "يوسف عليه السلام",
          "داود عليه السلام",
          "موسى عليه السلام"
        ],
        correct_answer: "سليمان عليه السلام",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 791,
        question: "ما اسم المهرجان الثقافي التراثي السنوي الذي كان يُقام في الرياض قبل تحوله لبرامج أخرى؟",
        options: [
          "موسم الرياض",
          "مهرجان الجنادرية",
          "مهرجان العلا",
          "موسم جدة"
        ],
        correct_answer: "مهرجان الجنادرية",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 792,
        question: "ما هو أكبر بحيرة في العالم من حيث المساحة؟",
        options: [
          "بحيرة بايكال",
          "بحيرة فيكتوريا",
          "البحيرات العظمى",
          "بحر قزوين"
        ],
        correct_answer: "بحر قزوين",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 793,
        question: "ما هو النهر الذي يمر عبر مدينة باريس؟",
        options: [
          "نهر الراين",
          "نهر السين",
          "نهر الدانوب",
          "نهر التايمز"
        ],
        correct_answer: "نهر السين",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 794,
        question: "ما هو أكبر حيوان في العالم (يعيش في البحر)؟",
        options: [
          "الفيل الأفريقي",
          "الحوت الأزرق",
          "سمك القرش الأبيض",
          "قرش الحوت"
        ],
        correct_answer: "الحوت الأزرق",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 795,
        question: "ما هي عاصمة فرنسا؟",
        options: [
          "روما",
          "لندن",
          "باريس",
          "مدريد"
        ],
        correct_answer: "باريس",
        correct_index: 2,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 796,
        question: "ما اسم البطولة الشهيرة لألعاب القوى التي تضم الجري والقفز والرمي؟",
        options: [
          "بطولة السباحة",
          "الأولمبياد فقط دون بطولة مستقلة",
          "بطولة العالم لألعاب القوى",
          "كأس العالم لكرة القدم"
        ],
        correct_answer: "بطولة العالم لألعاب القوى",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 797,
        question: "من هو أبو يوسف عليه السلام؟",
        options: [
          "إسماعيل عليه السلام",
          "يعقوب عليه السلام",
          "إبراهيم عليه السلام",
          "إسحاق عليه السلام"
        ],
        correct_answer: "يعقوب عليه السلام",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 798,
        question: "من هو الرئيس المصري الذي وقّع معاهدة السلام مع إسرائيل عام 1979؟",
        options: [
          "عبد الفتاح السيسي",
          "جمال عبد الناصر",
          "حسني مبارك",
          "أنور السادات"
        ],
        correct_answer: "أنور السادات",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 799,
        question: "ما هي أكبر واحة في السعودية؟",
        options: [
          "واحة القطيف",
          "واحة الأحساء",
          "واحة الخرج",
          "واحة تيماء"
        ],
        correct_answer: "واحة الأحساء",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 800,
        question: "ما اسم شلالات مشهورة تقع بين كندا والولايات المتحدة؟",
        options: [
          "شلالات نياغرا",
          "شلالات إغوازو",
          "شلالات أنجل",
          "شلالات فيكتوريا"
        ],
        correct_answer: "شلالات نياغرا",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 801,
        question: "ما هي عاصمة المكسيك؟",
        options: [
          "مكسيكو سيتي",
          "تيخوانا",
          "كانكون",
          "غوادالاخارا"
        ],
        correct_answer: "مكسيكو سيتي",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 802,
        question: "كم عدد حروف اللغة العربية؟",
        options: [
          "30 حرفاً",
          "29 حرفاً",
          "28 حرفاً",
          "26 حرفاً"
        ],
        correct_answer: "28 حرفاً",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 803,
        question: "من هو أطول السلاطين العثمانيين حكماً وأشهرهم ولُقّب بـ'القانوني'؟",
        options: [
          "عبد الحميد الثاني",
          "سليمان القانوني",
          "سليم الأول",
          "محمد الفاتح"
        ],
        correct_answer: "سليمان القانوني",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 804,
        question: "ما اسم العيد الذي يلي شهر رمضان مباشرة؟",
        options: [
          "عيد الأضحى",
          "عيد الفطر",
          "رأس السنة الهجرية",
          "المولد النبوي"
        ],
        correct_answer: "عيد الفطر",
        correct_index: 1,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 805,
        question: "ما اسم الرياضة التي تُلعب فيها كرة صغيرة بيضاء بعصا على ملعب عشبي واسع فيه حفر (ثقوب)؟",
        options: [
          "الرماية",
          "البولينغ",
          "الكريكيت",
          "الغولف"
        ],
        correct_answer: "الغولف",
        correct_index: 3,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 806,
        question: "ما اسم الخط العربي المستخدم غالباً في الكتابة اليدوية السريعة اليومية؟",
        options: [
          "خط الثلث",
          "الخط الكوفي",
          "خط الرقعة",
          "الخط الديواني"
        ],
        correct_answer: "خط الرقعة",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 807,
        question: "ما هي عملة إثيوبيا؟",
        options: [
          "الشلن",
          "النايرا",
          "البر الإثيوبي",
          "الراند"
        ],
        correct_answer: "البر الإثيوبي",
        correct_index: 2,
        difficulty: "hard",
        category: "عملات ودول"
      },
      {
        id: 808,
        question: "كم عدد أشواط مباراة الملاكمة الاحترافية القياسية عادة؟",
        options: [
          "12 شوطاً",
          "10 أشواط",
          "15 شوطاً",
          "8 أشواط"
        ],
        correct_answer: "12 شوطاً",
        correct_index: 0,
        difficulty: "hard",
        category: "رياضة"
      },
      {
        id: 809,
        question: "من هو مؤسس الحركة السريالية في الرسم صاحب لوحة 'ثبات الذاكرة' بالساعات الذائبة؟",
        options: [
          "سلفادور دالي",
          "رينيه ماغريت",
          "بابلو بيكاسو",
          "فان جوخ"
        ],
        correct_answer: "سلفادور دالي",
        correct_index: 0,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 810,
        question: "من هو مؤلف الموسيقى الألماني صاحب مقطوعات 'البراندنبورغ' الشهيرة؟",
        options: [
          "هاندل",
          "يوهان سيباستيان باخ",
          "موزارت",
          "بيتهوفن"
        ],
        correct_answer: "يوهان سيباستيان باخ",
        correct_index: 1,
        difficulty: "hard",
        category: "شخصيات"
      },
      {
        id: 811,
        question: "كم عدد الحروف الناسخة (إن وأخواتها)؟",
        options: [
          "سبعة",
          "خمسة",
          "ستة",
          "أربعة"
        ],
        correct_answer: "ستة",
        correct_index: 2,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 812,
        question: "ما هو أكبر كوكب في المجموعة الشمسية؟",
        options: [
          "زحل",
          "المشتري",
          "الأرض",
          "نبتون"
        ],
        correct_answer: "المشتري",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 813,
        question: "ما اسم أكبر ساعة في العالم وتقع في برج ساعة مكة الملكي؟",
        options: [
          "برج خليفة",
          "ساعة مكة الملكية (أبراج البيت)",
          "برج الفيصلية",
          "برج المملكة"
        ],
        correct_answer: "ساعة مكة الملكية (أبراج البيت)",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 814,
        question: "ما هي عاصمة اليونان؟",
        options: [
          "سالونيك",
          "كريت",
          "أثينا",
          "بيرايوس"
        ],
        correct_answer: "أثينا",
        correct_index: 2,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 815,
        question: "ما هي عملة مصر؟",
        options: [
          "الدينار",
          "الريال",
          "الدرهم",
          "الجنيه المصري"
        ],
        correct_answer: "الجنيه المصري",
        correct_index: 3,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 816,
        question: "ما اسم خازن جهنم من الملائكة؟",
        options: [
          "رضوان",
          "نكير",
          "منكر",
          "مالك"
        ],
        correct_answer: "مالك",
        correct_index: 3,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 817,
        question: "ما هو الكوكب المعروف بحلقاته المميزة؟",
        options: [
          "أورانوس",
          "نبتون",
          "المشتري",
          "زحل"
        ],
        correct_answer: "زحل",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 818,
        question: "ما هي عاصمة البرتغال؟",
        options: [
          "لشبونة",
          "فارو",
          "بورتو",
          "براغا"
        ],
        correct_answer: "لشبونة",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 819,
        question: "ما هي عاصمة بيرو؟",
        options: [
          "بوغوتا",
          "كيتو",
          "ليما",
          "سانتياغو"
        ],
        correct_answer: "ليما",
        correct_index: 2,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 820,
        question: "ما اسم العلم الذي يبحث في قواعد الإعراب والبناء في اللغة العربية؟",
        options: [
          "الصرف",
          "النحو",
          "البلاغة",
          "العروض"
        ],
        correct_answer: "النحو",
        correct_index: 1,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 821,
        question: "كل كم عام تُقام الألعاب الأولمبية الصيفية عادة؟",
        options: [
          "كل سنتين",
          "كل عشر سنوات",
          "كل أربع سنوات",
          "كل ست سنوات"
        ],
        correct_answer: "كل أربع سنوات",
        correct_index: 2,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 822,
        question: "في أي عام استرد الملك عبد العزيز مدينة الرياض وبدأ توحيد المملكة؟",
        options: [
          "1902",
          "1926",
          "1932",
          "1913"
        ],
        correct_answer: "1902",
        correct_index: 0,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 823,
        question: "من هو الرسام الإيطالي صاحب لوحة الموناليزا؟",
        options: [
          "مايكل أنجلو",
          "ليوناردو دافنشي",
          "رافاييل",
          "بيكاسو"
        ],
        correct_answer: "ليوناردو دافنشي",
        correct_index: 1,
        difficulty: "easy",
        category: "شخصيات"
      },
      {
        id: 824,
        question: "من هو عالم الرياضيات والفيزياء الذي وضع قوانين الحركة والجاذبية؟",
        options: [
          "ألبرت أينشتاين",
          "إسحاق نيوتن",
          "غاليليو غاليلي",
          "يوهانس كبلر"
        ],
        correct_answer: "إسحاق نيوتن",
        correct_index: 1,
        difficulty: "easy",
        category: "شخصيات"
      },
      {
        id: 825,
        question: "ما هو البحر الذي يشتهر بأنه أكثر مسطحات المياه ملوحة على سطح الأرض تقريباً؟",
        options: [
          "البحر الأسود",
          "البحر الأحمر",
          "بحر قزوين",
          "البحر الميت"
        ],
        correct_answer: "البحر الميت",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 826,
        question: "ما هي الدولة التي تقع بين قارتي آسيا وأوروبا وتضم مدينة إسطنبول؟",
        options: [
          "مصر",
          "روسيا",
          "اليونان",
          "تركيا"
        ],
        correct_answer: "تركيا",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 827,
        question: "ما اسم أشهر سباق دراجات هوائية سنوي يُقام في فرنسا؟",
        options: [
          "جيرو إيطاليا",
          "بطولة العالم للدراجات",
          "تور دو فرانس",
          "فويلتا إسبانيا"
        ],
        correct_answer: "تور دو فرانس",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 828,
        question: "ما اسم الدولة الواقعة بين فرنسا وإسبانيا وتُعد من أصغر دول أوروبا؟",
        options: [
          "ليختنشتاين",
          "موناكو",
          "أندورا",
          "سان مارينو"
        ],
        correct_answer: "أندورا",
        correct_index: 2,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 829,
        question: "من هو مؤسس شركة فورد للسيارات وصاحب خط الإنتاج المتحرك؟",
        options: [
          "هنري فورد",
          "توماس إديسون",
          "ألفريد سلون",
          "نيكولا تسلا"
        ],
        correct_answer: "هنري فورد",
        correct_index: 0,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 830,
        question: "ما هي الليلة التي تعتبر خيراً من ألف شهر؟",
        options: [
          "ليلة القدر",
          "ليلة الإسراء والمعراج",
          "ليلة عرفة",
          "ليلة النصف من شعبان"
        ],
        correct_answer: "ليلة القدر",
        correct_index: 0,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 831,
        question: "ما هو النجم الذي تدور حوله الأرض؟",
        options: [
          "المريخ",
          "الزهرة",
          "القمر",
          "الشمس"
        ],
        correct_answer: "الشمس",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 832,
        question: "ما هي عاصمة اليابان؟",
        options: [
          "كيوتو",
          "طوكيو",
          "يوكوهاما",
          "أوساكا"
        ],
        correct_answer: "طوكيو",
        correct_index: 1,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 833,
        question: "ما هي الدولة الأوروبية المحاطة بالكامل بإيطاليا؟",
        options: [
          "أندورا",
          "ليختنشتاين",
          "سان مارينو (وأيضاً الفاتيكان)",
          "موناكو"
        ],
        correct_answer: "سان مارينو (وأيضاً الفاتيكان)",
        correct_index: 2,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 834,
        question: "ما اسم الرياضة التي تعتمد على تسلق الجبال والصخور؟",
        options: [
          "تسلق الجبال (التسلق الصخري)",
          "التزلج",
          "الغطس",
          "الإبحار"
        ],
        correct_answer: "تسلق الجبال (التسلق الصخري)",
        correct_index: 0,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 835,
        question: "ما هي عملة إندونيسيا؟",
        options: [
          "الباهت",
          "الرينغيت",
          "البيزو",
          "الروبية الإندونيسية"
        ],
        correct_answer: "الروبية الإندونيسية",
        correct_index: 3,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 836,
        question: "من هو أول من وضع علم العروض وبحور الشعر العربي؟",
        options: [
          "الخليل بن أحمد الفراهيدي",
          "ابن جني",
          "سيبويه",
          "الأصمعي"
        ],
        correct_answer: "الخليل بن أحمد الفراهيدي",
        correct_index: 0,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 837,
        question: "ما هو مرادف كلمة 'عزيز'؟",
        options: [
          "رخيص",
          "بسيط",
          "تافه",
          "غالٍ"
        ],
        correct_answer: "غالٍ",
        correct_index: 3,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 838,
        question: "ما اسم أشهر مجموعة قصصية شعبية عربية تضم حكايات شهرزاد؟",
        options: [
          "مقامات الحريري",
          "كليلة ودمنة",
          "سيرة عنترة",
          "ألف ليلة وليلة"
        ],
        correct_answer: "ألف ليلة وليلة",
        correct_index: 3,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 839,
        question: "ما اسم الاسم الذي يُذكر بعد اسم النكرة لتوضيح المقصود من العدد مثل 'خمسة كتبٍ'؟",
        options: [
          "المفعول المطلق",
          "البدل",
          "التمييز",
          "الحال"
        ],
        correct_answer: "التمييز",
        correct_index: 2,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 840,
        question: "ما هو النشيد الوطني السعودي؟",
        options: [
          "السلام الملكي",
          "نشيد الاتحاد فقط لدولة أخرى",
          "نشيد الوطن الأم",
          "نشيد يا حارس العهد"
        ],
        correct_answer: "السلام الملكي",
        correct_index: 0,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 841,
        question: "ما هي أول سورة نزلت من القرآن الكريم؟",
        options: [
          "سورة المدثر",
          "سورة العلق",
          "سورة البقرة",
          "سورة الفاتحة"
        ],
        correct_answer: "سورة العلق",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 842,
        question: "ما هي عاصمة قطر؟",
        options: [
          "الخور",
          "الوكرة",
          "الريان",
          "الدوحة"
        ],
        correct_answer: "الدوحة",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 843,
        question: "من هو القائد المسلم الذي فتح الأندلس؟",
        options: [
          "عمرو بن العاص",
          "عقبة بن نافع",
          "موسى بن نصير وحده",
          "طارق بن زياد"
        ],
        correct_answer: "طارق بن زياد",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 844,
        question: "ما هي عملة الأرجنتين؟",
        options: [
          "البيزو الأرجنتيني",
          "البوليفار",
          "السول",
          "الريال"
        ],
        correct_answer: "البيزو الأرجنتيني",
        correct_index: 0,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 845,
        question: "ما هي علامة جر الاسم المفرد الأصلية؟",
        options: [
          "الفتحة",
          "الكسرة",
          "السكون",
          "الضمة"
        ],
        correct_answer: "الكسرة",
        correct_index: 1,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 846,
        question: "ما هي أصغر دولة في العالم من حيث المساحة؟",
        options: [
          "سان مارينو",
          "الفاتيكان",
          "موناكو",
          "ليختنشتاين"
        ],
        correct_answer: "الفاتيكان",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 847,
        question: "ما اسم أول عاصمة للدولة السعودية الأولى؟",
        options: [
          "الأحساء",
          "حائل",
          "الدرعية",
          "الرياض"
        ],
        correct_answer: "الدرعية",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 848,
        question: "ما هو المضيق الذي يفصل بين اليمن وجيبوتي؟",
        options: [
          "مضيق البوسفور",
          "مضيق هرمز",
          "مضيق ملقا",
          "مضيق باب المندب"
        ],
        correct_answer: "مضيق باب المندب",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 849,
        question: "ما هو الحرف الذي يُستخدم للترجي في أمر ممكن الحدوث؟",
        options: [
          "لعلّ",
          "ليت",
          "لو",
          "إن"
        ],
        correct_answer: "لعلّ",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 850,
        question: "من هو المستكشف الذي وصل إلى القارة الأمريكية عام 1492؟",
        options: [
          "كريستوفر كولومبوس",
          "ماجلان",
          "فاسكو دا جاما",
          "أمريكو فسبوتشي"
        ],
        correct_answer: "كريستوفر كولومبوس",
        correct_index: 0,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 851,
        question: "من هو السلطان العثماني الذي فتح القسطنطينية؟",
        options: [
          "محمد الفاتح",
          "سليم الأول",
          "بايزيد الأول",
          "سليمان القانوني"
        ],
        correct_answer: "محمد الفاتح",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 852,
        question: "ما اسم رياضة إسقاط قوارير خشبية أو بلاستيكية بكرة ثقيلة على ممر خاص؟",
        options: [
          "الغولف",
          "الرماية",
          "الدارتس",
          "البولينغ"
        ],
        correct_answer: "البولينغ",
        correct_index: 3,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 853,
        question: "كم عدد الحروف القمرية في اللغة العربية؟",
        options: [
          "16 حرفاً",
          "10 أحرف",
          "20 حرفاً",
          "14 حرفاً"
        ],
        correct_answer: "14 حرفاً",
        correct_index: 3,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 854,
        question: "من هو المخترع الصربي الأمريكي الذي طور التيار الكهربائي المتردد؟",
        options: [
          "توماس إديسون",
          "هنري فورد",
          "ألكسندر بيل",
          "نيكولا تسلا"
        ],
        correct_answer: "نيكولا تسلا",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 855,
        question: "ما هو مرادف كلمة 'سعيد'؟",
        options: [
          "حزين",
          "غاضب",
          "متعب",
          "فرح"
        ],
        correct_answer: "فرح",
        correct_index: 3,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 856,
        question: "ما اسم الرياضة التي تُلعب بمضرب وكرة على ملعب كبير مستطيل وشبكة؟",
        options: [
          "كرة الريشة",
          "تنس الطاولة",
          "التنس",
          "الاسكواش"
        ],
        correct_answer: "التنس",
        correct_index: 2,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 857,
        question: "ما هو اليوم الذي يُطلق عليه 'يوم النحر'؟",
        options: [
          "يوم التروية",
          "اليوم العاشر من ذي الحجة",
          "يوم عرفة",
          "يوم عاشوراء"
        ],
        correct_answer: "اليوم العاشر من ذي الحجة",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 858,
        question: "ما هو مضاد كلمة 'نور'؟",
        options: [
          "سواد",
          "عتمة فقط بمعنى مختلف",
          "ظلام",
          "ضياء"
        ],
        correct_answer: "ظلام",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 859,
        question: "ما اسم القصائد السبع أو العشر التي كانت تُعلَّق على الكعبة في الجاهلية؟",
        options: [
          "الحوليات",
          "المعلقات",
          "المقامات",
          "الموشحات"
        ],
        correct_answer: "المعلقات",
        correct_index: 1,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 860,
        question: "من هو السباح الأمريكي الحائز على أكبر عدد ميداليات أولمبية في التاريخ؟",
        options: [
          "مارك سبيتز",
          "مايكل فيلبس",
          "كايتلين ليديكي",
          "إيان ثورب"
        ],
        correct_answer: "مايكل فيلبس",
        correct_index: 1,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 861,
        question: "في أي عام تأسست المملكة العربية السعودية الحديثة رسمياً باسمها الحالي؟",
        options: [
          "1950",
          "1932",
          "1902",
          "1926"
        ],
        correct_answer: "1932",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 862,
        question: "ما هي علامة جزم الفعل المضارع الأصلية؟",
        options: [
          "الكسرة",
          "الفتحة",
          "الضمة",
          "السكون"
        ],
        correct_answer: "السكون",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 863,
        question: "ما هي القناة التي تربط البحر الأحمر بالبحر المتوسط؟",
        options: [
          "قناة بنما",
          "قناة كورنث",
          "قناة كيل",
          "قناة السويس"
        ],
        correct_answer: "قناة السويس",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 864,
        question: "ما اسم العملة الرسمية للاتحاد الأوروبي؟",
        options: [
          "الدولار",
          "اليورو",
          "الجنيه الإسترليني",
          "الفرنك"
        ],
        correct_answer: "اليورو",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 865,
        question: "ما اسم الثورة التي أطاحت بالقيصر الروسي عام 1917؟",
        options: [
          "ثورة أكتوبر الإسلامية",
          "الثورة الفرنسية",
          "الثورة الروسية (البلشفية)",
          "الثورة الصناعية"
        ],
        correct_answer: "الثورة الروسية (البلشفية)",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 866,
        question: "ما اسم البرنامج الوطني السعودي لتوظيف المواطنين بدلاً من العمالة الوافدة؟",
        options: [
          "برنامج نطاقات فقط دون تسمية أخرى للسعودة نفسها",
          "برنامج طاقات",
          "برنامج السعودة (التوطين)",
          "برنامج حافز"
        ],
        correct_answer: "برنامج السعودة (التوطين)",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 867,
        question: "ما هو النادي الإسباني الذي يُلقب بـ'البارسا'؟",
        options: [
          "ريال مدريد",
          "نادي برشلونة",
          "إشبيلية",
          "أتلتيكو مدريد"
        ],
        correct_answer: "نادي برشلونة",
        correct_index: 1,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 868,
        question: "ما اسم العلم الذي يبحث في بنية الكلمة وتصريفها؟",
        options: [
          "النحو",
          "العروض",
          "البلاغة",
          "الصرف"
        ],
        correct_answer: "الصرف",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 869,
        question: "ما اسم البطولة الأمريكية لكرة السلة الاحترافية الأشهر عالمياً؟",
        options: [
          "دوري NFL",
          "دوري NHL",
          "دوري MLB",
          "دوري NBA"
        ],
        correct_answer: "دوري NBA",
        correct_index: 3,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 870,
        question: "ما اسم الخليج الذي تطل عليه دول الكويت والسعودية والبحرين وقطر والإمارات وعُمان وإيران؟",
        options: [
          "الخليج العربي",
          "المحيط الهندي",
          "البحر الأحمر",
          "بحر العرب"
        ],
        correct_answer: "الخليج العربي",
        correct_index: 0,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 871,
        question: "ما هو الركن الثالث من أركان الإسلام؟",
        options: [
          "الحج",
          "الصوم",
          "الصلاة",
          "الزكاة"
        ],
        correct_answer: "الزكاة",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 872,
        question: "ما اسم فصيلة الدم التي تُعد المعطي العام (تُعطى لجميع الفصائل)؟",
        options: [
          "A سالب",
          "O سالب",
          "AB موجب",
          "B موجب"
        ],
        correct_answer: "O سالب",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 873,
        question: "من هو الخليفة العباسي الملقب بـ'أمير المؤمنين' المشهور في حكايات ألف ليلة وليلة؟",
        options: [
          "المعتصم",
          "المنصور",
          "المأمون",
          "هارون الرشيد"
        ],
        correct_answer: "هارون الرشيد",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 874,
        question: "في أي مدينة سعودية استرد الملك عبد العزيز الحكم عام 1902؟",
        options: [
          "الأحساء",
          "حائل",
          "الرياض",
          "مكة المكرمة"
        ],
        correct_answer: "الرياض",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 875,
        question: "ما هي أعمق بحيرة في العالم؟",
        options: [
          "بحر قزوين",
          "بحيرة فيكتوريا",
          "بحيرة بايكال",
          "بحيرة تنجانيقا"
        ],
        correct_answer: "بحيرة بايكال",
        correct_index: 2,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 876,
        question: "ما هو الاسم الذي كان يُطلق على السعودية قبل توحيدها باسمها الحالي عام 1932؟",
        options: [
          "سلطنة نجد",
          "الدولة السعودية الأولى فقط",
          "مملكة الحجاز ونجد وملحقاتها",
          "إمارة الرياض"
        ],
        correct_answer: "مملكة الحجاز ونجد وملحقاتها",
        correct_index: 2,
        difficulty: "hard",
        category: "السعودية"
      },
      {
        id: 877,
        question: "ما هو يوم اليوم الوطني السعودي؟",
        options: [
          "1 مايو",
          "23 سبتمبر",
          "25 ديسمبر",
          "14 فبراير"
        ],
        correct_answer: "23 سبتمبر",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 878,
        question: "ما هي الدولة التي تُلقب بـ'أرض الفراعنة'؟",
        options: [
          "المغرب",
          "تونس",
          "مصر",
          "السودان"
        ],
        correct_answer: "مصر",
        correct_index: 2,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 879,
        question: "في أي مدينة سعودية يوجد المسجد النبوي؟",
        options: [
          "جدة",
          "الطائف",
          "المدينة المنورة",
          "مكة المكرمة"
        ],
        correct_answer: "المدينة المنورة",
        correct_index: 2,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 880,
        question: "ما هو جمع المؤنث السالم؟",
        options: [
          "بزيادة الياء والنون",
          "تغيير بنية الكلمة",
          "بزيادة الألف والتاء",
          "بزيادة الواو والنون"
        ],
        correct_answer: "بزيادة الألف والتاء",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 881,
        question: "كم كان عمر النبي محمد عند وفاته؟",
        options: [
          "خمسون عاماً",
          "سبعون عاماً",
          "ستون عاماً",
          "ثلاثة وستون عاماً"
        ],
        correct_answer: "ثلاثة وستون عاماً",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 882,
        question: "ما هو أطول نهر يمر في قارة أفريقيا وسبق ذكره في الجغرافيا كأطول نهر بالعالم؟",
        options: [
          "نهر النيل",
          "نهر الكونغو",
          "نهر الزمبيزي",
          "نهر النيجر"
        ],
        correct_answer: "نهر النيل",
        correct_index: 0,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 883,
        question: "ما اسم المدينة الأثرية السورية التي اشتهرت زنوبيا بحكمها؟",
        options: [
          "جرش",
          "حلب",
          "البتراء",
          "تدمر"
        ],
        correct_answer: "تدمر",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 884,
        question: "ما هو الحيوان الذي يُعد أذكى الثدييات البحرية ويشتهر بذكائه العالي؟",
        options: [
          "القرش",
          "الحوت",
          "الأخطبوط",
          "الدلفين"
        ],
        correct_answer: "الدلفين",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 885,
        question: "ما اسم أقدم أنواع الخط العربي المستخدم في كتابة المصاحف الأولى؟",
        options: [
          "خط الثلث",
          "خط النسخ",
          "خط الرقعة",
          "الخط الكوفي"
        ],
        correct_answer: "الخط الكوفي",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 886,
        question: "ما اسم القارب الذي يُستخدم في رياضة التجديف التنافسي؟",
        options: [
          "قارب التجديف",
          "القارب الآلي",
          "اليخت",
          "الزورق الشراعي"
        ],
        correct_answer: "قارب التجديف",
        correct_index: 0,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 887,
        question: "ما هي عاصمة إيران؟",
        options: [
          "طهران",
          "شيراز",
          "مشهد",
          "أصفهان"
        ],
        correct_answer: "طهران",
        correct_index: 0,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 888,
        question: "من هي المرضعة التي أرضعت النبي محمد صلى الله عليه وسلم؟",
        options: [
          "فاطمة بنت أسد",
          "حليمة السعدية",
          "بركة (أم أيمن)",
          "آمنة بنت وهب"
        ],
        correct_answer: "حليمة السعدية",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 889,
        question: "ما اسم رياضة الوثب التي يقفز فيها اللاعب لأعلى ارتفاع ممكن فوق عارضة؟",
        options: [
          "القفز الثلاثي",
          "الوثب العالي",
          "الوثب الطويل",
          "القفز بالزانة"
        ],
        correct_answer: "الوثب العالي",
        correct_index: 1,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 890,
        question: "ما اسم أول جامعة أو مدرسة علمية عريقة أسسها العرب في الأندلس اشتهرت بمكتبتها الضخمة؟",
        options: [
          "المدرسة النظامية",
          "جامعة القرويين فقط بالمغرب",
          "جامع قرطبة الكبير (ومدارسها)",
          "الأزهر الشريف"
        ],
        correct_answer: "جامع قرطبة الكبير (ومدارسها)",
        correct_index: 2,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 891,
        question: "من هو أول الخلفاء الراشدين؟",
        options: [
          "عمر بن الخطاب",
          "عثمان بن عفان",
          "أبو بكر الصديق",
          "علي بن أبي طالب"
        ],
        correct_answer: "أبو بكر الصديق",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 892,
        question: "ما هو اسم البطولة القارية لكرة القدم في أمريكا الجنوبية؟",
        options: [
          "كأس آسيا",
          "كوبا أمريكا",
          "كأس الأمم الأفريقية",
          "اليورو"
        ],
        correct_answer: "كوبا أمريكا",
        correct_index: 1,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 893,
        question: "من هو مؤسس الدولة العباسية؟",
        options: [
          "أبو العباس السفاح",
          "المأمون",
          "أبو جعفر المنصور",
          "هارون الرشيد"
        ],
        correct_answer: "أبو العباس السفاح",
        correct_index: 0,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 894,
        question: "كم عدد كواكب المجموعة الشمسية حالياً بعد استبعاد بلوتو؟",
        options: [
          "ثمانية كواكب",
          "تسعة كواكب",
          "عشرة كواكب",
          "سبعة كواكب"
        ],
        correct_answer: "ثمانية كواكب",
        correct_index: 0,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 895,
        question: "ما هي عملة المملكة العربية السعودية؟",
        options: [
          "الدينار",
          "الجنيه",
          "الريال السعودي",
          "الدرهم"
        ],
        correct_answer: "الريال السعودي",
        correct_index: 2,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 896,
        question: "كم عدد أيام السنة الكبيسة؟",
        options: [
          "367 يوماً",
          "366 يوماً",
          "364 يوماً",
          "365 يوماً"
        ],
        correct_answer: "366 يوماً",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 897,
        question: "من هي الملكة التي ورد ذكرها في القرآن الكريم مرتبطة بمملكة سبأ؟",
        options: [
          "ملكة سبأ (بلقيس)",
          "نفرتيتي",
          "كليوباترا",
          "زنوبيا"
        ],
        correct_answer: "ملكة سبأ (بلقيس)",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 898,
        question: "ما هو الفعل الذي لا يحتاج إلى فاعل ظاهر لأنه مبني للمجهول؟",
        options: [
          "الفعل المتعدي",
          "الفعل اللازم",
          "الفعل المبني للمجهول",
          "الفعل الناقص"
        ],
        correct_answer: "الفعل المبني للمجهول",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 899,
        question: "ما هي أصغر قارة من حيث عدد السكان بعد أنتاركتيكا؟",
        options: [
          "أمريكا الجنوبية",
          "أستراليا",
          "أوروبا",
          "أفريقيا"
        ],
        correct_answer: "أستراليا",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 900,
        question: "في أي عام استقلت الهند عن بريطانيا؟",
        options: [
          "1947",
          "1945",
          "1950",
          "1930"
        ],
        correct_answer: "1947",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 901,
        question: "كم عدد الصلوات التي فُرضت في رحلة المعراج؟",
        options: [
          "خمسون صلاة ثم خففت إلى خمس",
          "خمس صلوات",
          "سبع صلوات",
          "ثلاث صلوات"
        ],
        correct_answer: "خمس صلوات",
        correct_index: 1,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 902,
        question: "من هو الشاعر الفلسطيني الملقب بشاعر المقاومة والقضية؟",
        options: [
          "محمود درويش",
          "أحمد شوقي",
          "نزار قباني",
          "سميح القاسم فقط دون درويش"
        ],
        correct_answer: "محمود درويش",
        correct_index: 0,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 903,
        question: "ما هو فن البلاغة الذي يشمل التشبيه والاستعارة والكناية؟",
        options: [
          "علم البديع",
          "علم النحو",
          "علم البيان",
          "علم المعاني"
        ],
        correct_answer: "علم البيان",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 904,
        question: "ما اسم النهرين اللذين تشتهر بهما بلاد الرافدين؟",
        options: [
          "النيل والأردن",
          "الفولغا والدون",
          "دجلة والفرات",
          "الجانج والسند"
        ],
        correct_answer: "دجلة والفرات",
        correct_index: 2,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 905,
        question: "ما هي عملة فيتنام؟",
        options: [
          "الرينغيت",
          "الروبية",
          "البات",
          "الدونغ الفيتنامي"
        ],
        correct_answer: "الدونغ الفيتنامي",
        correct_index: 3,
        difficulty: "hard",
        category: "عملات ودول"
      },
      {
        id: 906,
        question: "ما اسم الظاهرة التي يحجب فيها القمر ضوء الشمس عن الأرض؟",
        options: [
          "المد والجزر",
          "كسوف الشمس",
          "الشفق القطبي",
          "خسوف القمر"
        ],
        correct_answer: "كسوف الشمس",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 907,
        question: "من هو الكاتب الإنجليزي صاحب رواية 'آلة الزمن' و'حرب العوالم'؟",
        options: [
          "تشارلز ديكنز",
          "إتش جي ويلز",
          "جول فيرن",
          "جورج أورويل"
        ],
        correct_answer: "إتش جي ويلز",
        correct_index: 1,
        difficulty: "hard",
        category: "شخصيات"
      },
      {
        id: 908,
        question: "في أي معركة هزم صلاح الدين الأيوبي الصليبيين واسترد القدس؟",
        options: [
          "معركة عين جالوت",
          "معركة حطين",
          "معركة القادسية",
          "معركة اليرموك"
        ],
        correct_answer: "معركة حطين",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 909,
        question: "ما هو الحيوان الذي يغير لون جلده للتمويه؟",
        options: [
          "الثعبان",
          "الحرباء",
          "الضفدع",
          "السلحفاة"
        ],
        correct_answer: "الحرباء",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 910,
        question: "ما هي أولى غزوات النبي محمد الكبرى؟",
        options: [
          "غزوة بدر",
          "غزوة أحد",
          "غزوة حنين",
          "غزوة الخندق"
        ],
        correct_answer: "غزوة بدر",
        correct_index: 0,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 911,
        question: "من هو مخترع الهاتف؟",
        options: [
          "توماس إديسون",
          "ألكسندر غراهام بيل",
          "نيكولا تسلا",
          "غولييلمو ماركوني"
        ],
        correct_answer: "ألكسندر غراهام بيل",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 912,
        question: "من هو عالم النفس النمساوي مؤسس التحليل النفسي؟",
        options: [
          "كارل يونغ",
          "إيفان بافلوف",
          "ألفريد أدلر",
          "سيغموند فرويد"
        ],
        correct_answer: "سيغموند فرويد",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 913,
        question: "ما اسم الحضارة التي بنت الأهرامات في مصر القديمة؟",
        options: [
          "الحضارة الرومانية",
          "الحضارة الفرعونية (المصرية القديمة)",
          "الحضارة الفينيقية",
          "الحضارة الإغريقية"
        ],
        correct_answer: "الحضارة الفرعونية (المصرية القديمة)",
        correct_index: 1,
        difficulty: "easy",
        category: "تاريخ"
      },
      {
        id: 914,
        question: "ما اسم الجبال التي تفصل بين أوروبا وآسيا في روسيا؟",
        options: [
          "جبال الألب",
          "جبال الأنديز",
          "جبال الهيمالايا",
          "جبال الأورال"
        ],
        correct_answer: "جبال الأورال",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 915,
        question: "من هو النبي المعروف بصوته الجميل في قراءة الزبور؟",
        options: [
          "سليمان عليه السلام",
          "داود عليه السلام",
          "يحيى عليه السلام",
          "زكريا عليه السلام"
        ],
        correct_answer: "داود عليه السلام",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 916,
        question: "كم عدد قارات العالم؟",
        options: [
          "ست قارات",
          "خمس قارات",
          "ثماني قارات",
          "سبع قارات"
        ],
        correct_answer: "سبع قارات",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 917,
        question: "ما هو مضاد كلمة 'صدق'؟",
        options: [
          "نفاق",
          "كذب",
          "غش",
          "خداع"
        ],
        correct_answer: "كذب",
        correct_index: 1,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 918,
        question: "ما هي عملة السويد؟",
        options: [
          "الجنيه",
          "الكرونة السويدية",
          "اليورو",
          "الفرنك"
        ],
        correct_answer: "الكرونة السويدية",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 919,
        question: "ما هو أصغر كوكب في المجموعة الشمسية؟",
        options: [
          "الزهرة",
          "المريخ",
          "بلوتو",
          "عطارد"
        ],
        correct_answer: "عطارد",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 920,
        question: "ما هو مضاد كلمة 'كبير'؟",
        options: [
          "صغير",
          "ضئيل",
          "قليل",
          "متوسط"
        ],
        correct_answer: "صغير",
        correct_index: 0,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 921,
        question: "كم عدد سور القرآن الكريم؟",
        options: [
          "100 سورة",
          "99 سورة",
          "120 سورة",
          "114 سورة"
        ],
        correct_answer: "114 سورة",
        correct_index: 3,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 922,
        question: "ما اسم الجزر الإسبانية الواقعة قبالة سواحل المغرب في المحيط الأطلسي؟",
        options: [
          "جزر الأزور",
          "جزر الكناري",
          "جزر البليار",
          "جزر مادير"
        ],
        correct_answer: "جزر الكناري",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 923,
        question: "كم عدد الأفعال الناسخة (كان وأخواتها)؟",
        options: [
          "عشرة",
          "ثمانية",
          "ثلاثة عشر تقريباً",
          "خمسة"
        ],
        correct_answer: "ثلاثة عشر تقريباً",
        correct_index: 2,
        difficulty: "hard",
        category: "لغة عربية"
      },
      {
        id: 924,
        question: "ما اسم الأسلوب البلاغي الذي يُشبَّه فيه شيء بشيء آخر بأداة تشبيه صريحة؟",
        options: [
          "التشبيه",
          "المجاز",
          "الكناية",
          "الاستعارة"
        ],
        correct_answer: "التشبيه",
        correct_index: 0,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 925,
        question: "ما اسم أول مجموعة قوانين مكتوبة معروفة في التاريخ؟",
        options: [
          "شريعة حمورابي",
          "الألواح الاثنا عشر",
          "شريعة موسى",
          "قانون العقوبات الروماني"
        ],
        correct_answer: "شريعة حمورابي",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 926,
        question: "كم عدد أيام الأسبوع؟",
        options: [
          "خمسة أيام",
          "ستة أيام",
          "ثمانية أيام",
          "سبعة أيام"
        ],
        correct_answer: "سبعة أيام",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 927,
        question: "ما هو مضاد كلمة 'كريم'؟",
        options: [
          "طويل",
          "جميل",
          "بخيل",
          "شجاع"
        ],
        correct_answer: "بخيل",
        correct_index: 2,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 928,
        question: "ما اسم الحضارة التي اخترعت الكتابة المسمارية في بلاد الرافدين؟",
        options: [
          "الفينيقية",
          "الإغريقية",
          "الفرعونية",
          "السومرية"
        ],
        correct_answer: "السومرية",
        correct_index: 3,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 929,
        question: "كم عدد اللاعبين الأساسيين في فريق كرة اليد داخل الملعب؟",
        options: [
          "ستة لاعبين",
          "سبعة لاعبين",
          "خمسة لاعبين",
          "ثمانية لاعبين"
        ],
        correct_answer: "سبعة لاعبين",
        correct_index: 1,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 930,
        question: "ما هي عملة الكويت؟",
        options: [
          "الجنيه",
          "الدينار الكويتي",
          "الريال",
          "الدرهم"
        ],
        correct_answer: "الدينار الكويتي",
        correct_index: 1,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 931,
        question: "ما اسم جامعة العلوم والتقنية السعودية المتخصصة الشهيرة قرب ثول على البحر الأحمر؟",
        options: [
          "جامعة الملك فهد للبترول والمعادن",
          "جامعة الملك سعود",
          "جامعة الأميرة نورة",
          "جامعة الملك عبدالله للعلوم والتقنية (كاوست)"
        ],
        correct_answer: "جامعة الملك عبدالله للعلوم والتقنية (كاوست)",
        correct_index: 3,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 932,
        question: "ما هي عاصمة الصين؟",
        options: [
          "غوانزو",
          "شنغهاي",
          "هونغ كونغ",
          "بكين"
        ],
        correct_answer: "بكين",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 933,
        question: "ما هي عاصمة السودان؟",
        options: [
          "بورتسودان",
          "كسلا",
          "أم درمان",
          "الخرطوم"
        ],
        correct_answer: "الخرطوم",
        correct_index: 3,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 934,
        question: "إلى أي مدينة هاجر النبي محمد صلى الله عليه وسلم؟",
        options: [
          "المدينة المنورة",
          "الطائف",
          "القدس",
          "مكة المكرمة"
        ],
        correct_answer: "المدينة المنورة",
        correct_index: 0,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 935,
        question: "ما هو أطول حيوان في العالم (بالارتفاع)؟",
        options: [
          "الفهد",
          "الزرافة",
          "الفيل",
          "الأسد"
        ],
        correct_answer: "الزرافة",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 936,
        question: "ما هو العضو المسؤول عن ضخ الدم في جسم الإنسان؟",
        options: [
          "الكلية",
          "الرئة",
          "الكبد",
          "القلب"
        ],
        correct_answer: "القلب",
        correct_index: 3,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 937,
        question: "ما هو أول مسجد بُني على وجه الأرض بحسب الحديث النبوي؟",
        options: [
          "المسجد الأقصى",
          "مسجد قباء",
          "المسجد الحرام",
          "المسجد النبوي"
        ],
        correct_answer: "المسجد الحرام",
        correct_index: 2,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 938,
        question: "من هو العالم اليوناني الذي صاح 'يوريكا' عند اكتشافه لقانون الطفو؟",
        options: [
          "بطليموس",
          "إقليدس",
          "فيثاغورس",
          "أرخميدس"
        ],
        correct_answer: "أرخميدس",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 939,
        question: "ما اسم أعلى جبل في قارة أوروبا؟",
        options: [
          "المون بلانك ذاته اسم مكرر",
          "جبل الأورال",
          "جبل إلبروس",
          "مونت بلانك"
        ],
        correct_answer: "جبل إلبروس",
        correct_index: 2,
        difficulty: "hard",
        category: "جغرافيا"
      },
      {
        id: 940,
        question: "ما هي عاصمة موريتانيا؟",
        options: [
          "روصو",
          "نواذيبو",
          "كيفة",
          "نواكشوط"
        ],
        correct_answer: "نواكشوط",
        correct_index: 3,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 941,
        question: "من هو الخليفة الأموي الذي بنى مدينة الزهراء قرب قرطبة؟",
        options: [
          "الحكم المستنصر",
          "عبد الرحمن الثالث الناصر",
          "المعتمد بن عباد",
          "عبد الرحمن الداخل"
        ],
        correct_answer: "عبد الرحمن الثالث الناصر",
        correct_index: 1,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 942,
        question: "ما هو مؤنث كلمة 'حصان'؟",
        options: [
          "فرس",
          "حصانة",
          "حصينة",
          "مهرة فقط"
        ],
        correct_answer: "فرس",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 943,
        question: "كيف يُجمع المثنى في حالة الرفع عادة؟",
        options: [
          "بزيادة الألف والنون",
          "بزيادة التاء المربوطة",
          "بزيادة الواو والنون",
          "بزيادة الياء والنون فقط دون تمييز"
        ],
        correct_answer: "بزيادة الألف والنون",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 944,
        question: "من هو الملك الموكل بالوحي؟",
        options: [
          "إسرافيل عليه السلام",
          "ميكائيل عليه السلام",
          "عزرائيل عليه السلام",
          "جبريل عليه السلام"
        ],
        correct_answer: "جبريل عليه السلام",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 945,
        question: "ما اسم الحرب الأهلية التي وقعت بين شمال وجنوب الولايات المتحدة؟",
        options: [
          "حرب فيتنام",
          "الحرب الأهلية الأمريكية",
          "الحرب العالمية الأولى",
          "حرب الاستقلال"
        ],
        correct_answer: "الحرب الأهلية الأمريكية",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 946,
        question: "من هو مخترع الطباعة بالحروف المتحركة في أوروبا؟",
        options: [
          "يوهانس غوتنبرغ",
          "نيكولا تسلا",
          "ليوناردو دافنشي",
          "توماس إديسون"
        ],
        correct_answer: "يوهانس غوتنبرغ",
        correct_index: 0,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 947,
        question: "من هو أول رئيس لجنوب أفريقيا بعد نهاية الفصل العنصري؟",
        options: [
          "إف دبليو دي كليرك",
          "نيلسون مانديلا",
          "تابو مبيكي",
          "ديزموند توتو"
        ],
        correct_answer: "نيلسون مانديلا",
        correct_index: 1,
        difficulty: "easy",
        category: "شخصيات"
      },
      {
        id: 948,
        question: "ما هو أكبر محيط في العالم من حيث المساحة؟",
        options: [
          "المحيط الهندي",
          "المحيط الهادئ",
          "المحيط الأطلسي",
          "المحيط المتجمد الشمالي"
        ],
        correct_answer: "المحيط الهادئ",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 949,
        question: "ما اسم الوحدة الأساسية في القصيدة العربية التقليدية المكونة من شطرين؟",
        options: [
          "المقطوعة",
          "الدوبيت",
          "البيت الشعري",
          "الموشحة"
        ],
        correct_answer: "البيت الشعري",
        correct_index: 2,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 950,
        question: "ما اسم الفعل الذي يدل على حدث مستقبل مثل 'سيكتب'؟",
        options: [
          "المصدر",
          "الفعل المضارع المقترن بالسين أو سوف",
          "فعل الأمر",
          "الفعل الماضي"
        ],
        correct_answer: "الفعل المضارع المقترن بالسين أو سوف",
        correct_index: 1,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 951,
        question: "ما اسم هيئة الترفيه السعودية المسؤولة عن الفعاليات والحفلات الكبرى؟",
        options: [
          "وزارة الثقافة فقط",
          "الهيئة العامة للترفيه",
          "هيئة السياحة",
          "هيئة تطوير محمية الملك سلمان"
        ],
        correct_answer: "الهيئة العامة للترفيه",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 952,
        question: "من هي أكثر الدول فوزاً بكأس العالم لكرة القدم؟",
        options: [
          "الأرجنتين",
          "ألمانيا",
          "البرازيل",
          "إيطاليا"
        ],
        correct_answer: "البرازيل",
        correct_index: 2,
        difficulty: "medium",
        category: "رياضة"
      },
      {
        id: 953,
        question: "ما اسم الثوب الذي يلبسه الرجل عند الإحرام للحج أو العمرة؟",
        options: [
          "العباءة",
          "ثوب الإحرام",
          "القفطان",
          "الجبة"
        ],
        correct_answer: "ثوب الإحرام",
        correct_index: 1,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 954,
        question: "من هو الفيلسوف اليوناني الذي حكم عليه بشرب السم؟",
        options: [
          "فيثاغورس",
          "أفلاطون",
          "سقراط",
          "أرسطو"
        ],
        correct_answer: "سقراط",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 955,
        question: "في أي عام أُعيد افتتاح دور السينما في المملكة العربية السعودية رسمياً؟",
        options: [
          "2015",
          "2020",
          "2018",
          "2010"
        ],
        correct_answer: "2018",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 956,
        question: "ما هو نوع الأدب الذي يُكتب بلا وزن ولا قافية؟",
        options: [
          "الموشح",
          "النثر",
          "الشعر",
          "القصيدة"
        ],
        correct_answer: "النثر",
        correct_index: 1,
        difficulty: "easy",
        category: "لغة عربية"
      },
      {
        id: 957,
        question: "ما هو العنصر الكيميائي الذي يحمل الرمز 'Au' في الجدول الدوري؟",
        options: [
          "الألمنيوم",
          "الزئبق",
          "الفضة",
          "الذهب"
        ],
        correct_answer: "الذهب",
        correct_index: 3,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 958,
        question: "ما هو العضو المسؤول عن حاسة التذوق؟",
        options: [
          "العين",
          "الأنف",
          "اللسان",
          "الأذن"
        ],
        correct_answer: "اللسان",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 959,
        question: "من هو مؤسس شركة تيسلا وسبيس إكس؟",
        options: [
          "جيف بيزوس",
          "بيل غيتس",
          "إيلون ماسك",
          "ستيف جوبز"
        ],
        correct_answer: "إيلون ماسك",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 960,
        question: "ما اسم الجامعة السعودية التي تأسست في مكة المكرمة وسميت باسم مؤسس الدولة السعودية الثالثة؟",
        options: [
          "جامعة أم القرى",
          "جامعة الملك سعود",
          "جامعة طيبة",
          "جامعة الملك خالد"
        ],
        correct_answer: "جامعة أم القرى",
        correct_index: 0,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 961,
        question: "كم عدد الأرقام التي نستخدمها في النظام العشري (0-9)؟",
        options: [
          "اثنا عشر رقماً",
          "عشرة أرقام",
          "تسعة أرقام",
          "ثمانية أرقام"
        ],
        correct_answer: "عشرة أرقام",
        correct_index: 1,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 962,
        question: "ما هي عاصمة النمسا؟",
        options: [
          "فيينا",
          "سالزبورغ",
          "غراتس",
          "إنسبروك"
        ],
        correct_answer: "فيينا",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 963,
        question: "ما هو أول أركان الإيمان؟",
        options: [
          "الإيمان بالملائكة",
          "الإيمان باليوم الآخر",
          "الإيمان بالله",
          "الإيمان بالكتب"
        ],
        correct_answer: "الإيمان بالله",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 964,
        question: "من هو الخليفة الراشد الثالث؟",
        options: [
          "عثمان بن عفان",
          "عمر بن الخطاب",
          "أبو بكر الصديق",
          "علي بن أبي طالب"
        ],
        correct_answer: "عثمان بن عفان",
        correct_index: 0,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 965,
        question: "ما هو الطبق اليمني السعودي الشعبي المشوي في حفرة تحت الأرض تقليدياً؟",
        options: [
          "المفوّح",
          "المندي",
          "الكبسة",
          "المضغوط"
        ],
        correct_answer: "المندي",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 966,
        question: "ما هي عاصمة كولومبيا؟",
        options: [
          "كيتو",
          "بوغوتا",
          "كاراكاس",
          "ليما"
        ],
        correct_answer: "بوغوتا",
        correct_index: 1,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 967,
        question: "ما اسم زوجة النبي محمد صلى الله عليه وسلم الأولى؟",
        options: [
          "سودة بنت زمعة",
          "عائشة بنت أبي بكر",
          "خديجة بنت خويلد",
          "حفصة بنت عمر"
        ],
        correct_answer: "خديجة بنت خويلد",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 968,
        question: "ما هي عاصمة زيمبابوي؟",
        options: [
          "غابورون",
          "لوساكا",
          "هراري",
          "مابوتو"
        ],
        correct_answer: "هراري",
        correct_index: 2,
        difficulty: "hard",
        category: "عملات ودول"
      },
      {
        id: 969,
        question: "من هو مؤسس الدولة العثمانية؟",
        options: [
          "عثمان الأول (عثمان بن أرطغرل)",
          "سليمان القانوني",
          "مصطفى كمال أتاتورك",
          "محمد الفاتح"
        ],
        correct_answer: "عثمان الأول (عثمان بن أرطغرل)",
        correct_index: 0,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 970,
        question: "ما اسم الحضارة القديمة التي شيدت أهرامات في المكسيك مثل تيوتيهواكان؟",
        options: [
          "الحضارة الرومانية",
          "حضارة الأزتك (والمايا)",
          "الحضارة الفينيقية",
          "حضارة الإنكا"
        ],
        correct_answer: "حضارة الأزتك (والمايا)",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 971,
        question: "في أي عام سقطت الخلافة العثمانية رسمياً؟",
        options: [
          "1914",
          "1930",
          "1924",
          "1918"
        ],
        correct_answer: "1924",
        correct_index: 2,
        difficulty: "hard",
        category: "تاريخ"
      },
      {
        id: 972,
        question: "ما اسم الصلاة الجماعية الأسبوعية التي يخطب فيها الإمام؟",
        options: [
          "صلاة العيد",
          "صلاة الكسوف",
          "صلاة الجمعة",
          "صلاة الاستسقاء"
        ],
        correct_answer: "صلاة الجمعة",
        correct_index: 2,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 973,
        question: "ما اسم العلم الذي يبحث في أوزان الشعر وبحوره؟",
        options: [
          "العروض",
          "النحو",
          "الصرف",
          "البلاغة"
        ],
        correct_answer: "العروض",
        correct_index: 0,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 974,
        question: "من هي أم النبي عيسى عليه السلام؟",
        options: [
          "حواء",
          "آسية",
          "خديجة",
          "مريم عليها السلام"
        ],
        correct_answer: "مريم عليها السلام",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 975,
        question: "من هو النبي الذي ابتلعه الحوت؟",
        options: [
          "يوسف عليه السلام",
          "صالح عليه السلام",
          "يعقوب عليه السلام",
          "يونس عليه السلام"
        ],
        correct_answer: "يونس عليه السلام",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 976,
        question: "ما هو جمع كلمة 'قاضٍ'؟",
        options: [
          "قاضون",
          "قاضيات فقط",
          "أقضية بمعنى مختلف",
          "قضاة"
        ],
        correct_answer: "قضاة",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 977,
        question: "ما هي العملة الرسمية المشتركة لمعظم دول الاتحاد الأوروبي؟",
        options: [
          "الجنيه الإسترليني",
          "اليورو",
          "الدولار",
          "الفرنك"
        ],
        correct_answer: "اليورو",
        correct_index: 1,
        difficulty: "easy",
        category: "عملات ودول"
      },
      {
        id: 978,
        question: "ما هو النهر الذي يمر عبر مدينة لندن؟",
        options: [
          "نهر الدانوب",
          "نهر التايمز",
          "نهر السين",
          "نهر الراين"
        ],
        correct_answer: "نهر التايمز",
        correct_index: 1,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 979,
        question: "ما اسم الحي التاريخي في الرياض الذي يُعد مهد الدولة السعودية الأولى؟",
        options: [
          "حي المربع",
          "الدرعية (حي الطريف)",
          "حي العود",
          "حي البطحاء"
        ],
        correct_answer: "الدرعية (حي الطريف)",
        correct_index: 1,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 980,
        question: "ما اسم الرياضة التي تُلعب بمضرب وريشة صغيرة (الشتلكوك) فوق شبكة؟",
        options: [
          "تنس الطاولة",
          "كرة الريشة (البادمينتون)",
          "التنس",
          "الاسكواش"
        ],
        correct_answer: "كرة الريشة (البادمينتون)",
        correct_index: 1,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 981,
        question: "كم تبلغ مدة الشوط الواحد في كرة القدم بالدقائق؟",
        options: [
          "45 دقيقة",
          "30 دقيقة",
          "60 دقيقة",
          "40 دقيقة"
        ],
        correct_answer: "45 دقيقة",
        correct_index: 0,
        difficulty: "easy",
        category: "رياضة"
      },
      {
        id: 982,
        question: "ما اسم المنظمة الدولية التي كانت سابقة للأمم المتحدة بعد الحرب العالمية الأولى؟",
        options: [
          "الأمم المتحدة",
          "الناتو",
          "عصبة الأمم",
          "حلف وارسو"
        ],
        correct_answer: "عصبة الأمم",
        correct_index: 2,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 983,
        question: "أين تقع جبال الهيمالايا بشكل رئيسي؟",
        options: [
          "بين الهند والصين ونيبال",
          "في أفريقيا",
          "في أمريكا الجنوبية",
          "بين أوروبا وآسيا"
        ],
        correct_answer: "بين الهند والصين ونيبال",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 984,
        question: "من هو مخترع النظرية التطورية 'أصل الأنواع'؟",
        options: [
          "لويس باستور",
          "غريغور مندل",
          "ألفريد والاس",
          "تشارلز داروين"
        ],
        correct_answer: "تشارلز داروين",
        correct_index: 3,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 985,
        question: "ما هو أكبر عضو في جسم الإنسان؟",
        options: [
          "الكبد",
          "الجلد",
          "الدماغ",
          "الرئة"
        ],
        correct_answer: "الجلد",
        correct_index: 1,
        difficulty: "medium",
        category: "ثقافة عامة"
      },
      {
        id: 986,
        question: "من هو مؤسس الجامع الأزهر؟",
        options: [
          "محمد علي باشا",
          "صلاح الدين الأيوبي",
          "الظاهر بيبرس",
          "الدولة الفاطمية (جوهر الصقلي)"
        ],
        correct_answer: "الدولة الفاطمية (جوهر الصقلي)",
        correct_index: 3,
        difficulty: "hard",
        category: "ديني"
      },
      {
        id: 987,
        question: "ما هو الطبق السعودي الشعبي الأشهر المكوّن من الأرز واللحم أو الدجاج؟",
        options: [
          "المضغوط",
          "المندي",
          "الكبسة",
          "المطبق"
        ],
        correct_answer: "الكبسة",
        correct_index: 2,
        difficulty: "easy",
        category: "السعودية"
      },
      {
        id: 988,
        question: "ما هي أداة النهي الأكثر شيوعاً في اللغة العربية؟",
        options: [
          "لن",
          "ما النافية",
          "لم",
          "لا الناهية"
        ],
        correct_answer: "لا الناهية",
        correct_index: 3,
        difficulty: "medium",
        category: "لغة عربية"
      },
      {
        id: 989,
        question: "ما هو الجهاز الذي يُستخدم لرؤية الكائنات الدقيقة جداً؟",
        options: [
          "التلسكوب",
          "النظارة المكبرة فقط",
          "المجهر (الميكروسكوب)",
          "الرادار"
        ],
        correct_answer: "المجهر (الميكروسكوب)",
        correct_index: 2,
        difficulty: "easy",
        category: "ثقافة عامة"
      },
      {
        id: 990,
        question: "من هو الرئيس الأمريكي الذي أُغتيل عام 1963؟",
        options: [
          "جون كينيدي",
          "أبراهام لينكولن",
          "ريتشارد نيكسون",
          "رونالد ريغان"
        ],
        correct_answer: "جون كينيدي",
        correct_index: 0,
        difficulty: "medium",
        category: "شخصيات"
      },
      {
        id: 991,
        question: "ما هي أكبر دولة في قارة أمريكا الجنوبية؟",
        options: [
          "بيرو",
          "الأرجنتين",
          "البرازيل",
          "كولومبيا"
        ],
        correct_answer: "البرازيل",
        correct_index: 2,
        difficulty: "easy",
        category: "جغرافيا"
      },
      {
        id: 992,
        question: "ما هي عملة الجزائر؟",
        options: [
          "الدينار الجزائري",
          "الجنيه",
          "الريال",
          "الدرهم"
        ],
        correct_answer: "الدينار الجزائري",
        correct_index: 0,
        difficulty: "medium",
        category: "عملات ودول"
      },
      {
        id: 993,
        question: "ما اسم الوعد الذي أصدرته بريطانيا عام 1917 لدعم إقامة وطن قومي لليهود في فلسطين؟",
        options: [
          "معاهدة فرساي",
          "وعد بلفور",
          "اتفاقية كامب ديفيد",
          "اتفاقية سايكس بيكو"
        ],
        correct_answer: "وعد بلفور",
        correct_index: 1,
        difficulty: "medium",
        category: "تاريخ"
      },
      {
        id: 994,
        question: "ما هي أول ليلة من ليالي الأسبوع فضّلها الإسلام للاجتماع للصلاة الجامعة؟",
        options: [
          "يوم الاثنين",
          "يوم السبت",
          "يوم الأحد",
          "يوم الجمعة"
        ],
        correct_answer: "يوم الجمعة",
        correct_index: 3,
        difficulty: "easy",
        category: "ديني"
      },
      {
        id: 995,
        question: "ما هي عاصمة السويد؟",
        options: [
          "ستوكهولم",
          "أوبسالا",
          "غوتنبرغ",
          "مالمو"
        ],
        correct_answer: "ستوكهولم",
        correct_index: 0,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 996,
        question: "ما اسم أكبر صحراء رملية في العالم وتقع جنوب شرق السعودية؟",
        options: [
          "صحراء الدهناء",
          "صحراء سيناء",
          "الربع الخالي",
          "صحراء النفود"
        ],
        correct_answer: "الربع الخالي",
        correct_index: 2,
        difficulty: "medium",
        category: "جغرافيا"
      },
      {
        id: 997,
        question: "ما اسم أكبر مشروع نيوم في المملكة العربية السعودية معروف عالمياً بمدينته الخطية؟",
        options: [
          "القدية",
          "البحر الأحمر",
          "ذا لاين (The Line)",
          "روشن"
        ],
        correct_answer: "ذا لاين (The Line)",
        correct_index: 2,
        difficulty: "medium",
        category: "السعودية"
      },
      {
        id: 998,
        question: "كم عدد أركان الإيمان؟",
        options: [
          "ستة",
          "خمسة",
          "سبعة",
          "أربعة"
        ],
        correct_answer: "ستة",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      },
      {
        id: 999,
        question: "ما اسم السنة التي حاول فيها أبرهة هدم الكعبة بالفيل؟",
        options: [
          "عام الفيل",
          "عام الرمادة",
          "عام الوفود",
          "عام الحزن"
        ],
        correct_answer: "عام الفيل",
        correct_index: 0,
        difficulty: "medium",
        category: "ديني"
      }
    ]
  };

  // src/random.ts
  var systemRandom = () => Math.random();
  function seededRandom(seed) {
    let a = seed >>> 0;
    return function next() {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(items, rand) {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  // src/config.ts
  var DIFFICULTY_PRESETS = {
    easy: { id: "easy", label: "سهل", lavaRise: (r) => Math.floor(r / 2) + 1 },
    normal: { id: "normal", label: "عادي", lavaRise: (r) => r + 1 },
    hell: { id: "hell", label: "جحيم", lavaRise: (r) => r + 2 }
  };
  var VOLCANIC_LANDS_CONFIG = {
    roundSeconds: 20,
    startHeight: 5,
    // بلوكات هدية لكل لاعب
    maxRounds: 12,
    // العتبات بالثواني من لحظة ظهور السؤال
    tiers: [
      { maxTime: 10, points: 10, blocks: 4, label: "سريع" },
      { maxTime: 15, points: 8, blocks: 3, label: "جيد" },
      { maxTime: Infinity, points: 5, blocks: 2, label: "متأخر" }
    ],
    wrongAnswer: { points: 0, blocks: 0 },
    /** الافتراضي هو المتوازن — §5. */
    difficulty: "normal",
    joinKeyword: "بركان",
    // يضبطه الستريمر
    answerAliases: {
      // ما يُقبل كإجابة
      1: ["1", "١", "a", "A", "أ", "ا"],
      2: ["2", "٢", "b", "B", "ب"],
      3: ["3", "٣", "c", "C", "ج"],
      4: ["4", "٤", "d", "D", "د"]
    },
    allowLateJoin: true,
    // الانضمام أثناء اللعب: يبدأ بارتفاع اللافا الحالي + 2
    lateJoinLavaMargin: 2,
    maxPlayers: 60,
    /** الإنعاش بهدايا تيك توك — يُفعّله الستريمر من الخيارات الإضافية. */
    revive: {
      /** أقل عدد عملات (diamonds) تقبله اللعبة كهدية إنعاش. */
      minDiamonds: 1,
      /** يعود اللاعب فوق سطح اللافا الحالي بهذا العدد من البلوكات. */
      heightAboveLava: 2,
      /** أقصى عدد مرات إنعاش لكل لاعب في المباراة الواحدة. */
      maxPerPlayer: 1
    },
    // ---- مدد الحالات بالملّي ثانية — §4 ----
    timings: {
      COUNTDOWN: 3e3,
      ROUND_INTRO: 2e3,
      REVEAL: 3e3,
      BUILD: 2500,
      LAVA_RISE: 3e3,
      BURN: 2e3
    },
    // ---- حماية الشات — §6 ----
    chat: {
      /** أقصى عدد رسائل من نفس المستخدم في الثانية قبل التجاهل. */
      floodMaxPerSecond: 5,
      floodWindowMs: 1e3,
      /** أقصى طول اسم يُعرض قبل القص بـ«…» — §7. */
      nicknameMaxChars: 12
    },
    // ---- ربط الصعوبة بالجولات — §9 ----
    /** جولات 1-2 سهل، 3-4 متوسط، 5+ صعب (easy/medium/hard في الملف). */
    difficultyByRound: [
      { untilRound: 2, difficulty: 1 },
      { untilRound: 4, difficulty: 2 },
      { untilRound: Infinity, difficulty: 3 }
    ],
    /** لا فئة (رياضيات/عام) تتكرر أكثر من هذا العدد من الجولات متتالية. */
    maxSameCategoryStreak: 2,
    // ---- مرحلة الحسم بعد maxRounds — §12 ----
    suddenDeath: {
      /** اللافا ترتفع مضاعفة كل جولة حتى يبقى واحد. */
      multiplier: 2
    },
    // ---- الأداء — §12 ----
    perf: {
      /** يُفعَّل وضع 2D الاحتياطي إذا نزلت الإطارات تحت هذا الحد هذه المدة. */
      fallbackFpsThreshold: 30,
      fallbackFpsDurationMs: 5e3,
      /** تتابع بين اللاعبين عند بناء البلوكات — §8. */
      buildStaggerMs: 60
    }
  };
  function defaultStreamerSettings() {
    return {
      roundSeconds: VOLCANIC_LANDS_CONFIG.roundSeconds,
      joinKeyword: VOLCANIC_LANDS_CONFIG.joinKeyword,
      difficulty: VOLCANIC_LANDS_CONFIG.difficulty,
      maxPlayers: VOLCANIC_LANDS_CONFIG.maxPlayers,
      allowLateJoin: VOLCANIC_LANDS_CONFIG.allowLateJoin,
      reviveOnGift: false
    };
  }
  function difficultyForRound(round) {
    for (const band of VOLCANIC_LANDS_CONFIG.difficultyByRound) {
      if (round <= band.untilRound) return band.difficulty;
    }
    return 3;
  }
  function lavaRiseForRound(round, mode) {
    const base = DIFFICULTY_PRESETS[mode].lavaRise(round);
    if (round <= VOLCANIC_LANDS_CONFIG.maxRounds) return base;
    const extra = round - VOLCANIC_LANDS_CONFIG.maxRounds;
    return base * Math.pow(VOLCANIC_LANDS_CONFIG.suddenDeath.multiplier, extra);
  }

  // src/question-bank.ts
  var STORAGE_PREFIX = "volcanicLands";
  var LEVEL_OF = {
    easy: 1,
    medium: 2,
    hard: 3
  };
  function newSessionId(rand) {
    const stamp = Date.now().toString(36);
    const noise = Math.floor(rand() * 16777215).toString(36);
    return `${stamp}-${noise}`;
  }
  function difficultiesByProximity(target) {
    const all = [1, 2, 3];
    return all.filter((d) => d !== target).sort((a, b) => {
      const da = Math.abs(a - target);
      const db = Math.abs(b - target);
      if (da !== db) return da - db;
      return a - b;
    });
  }
  var QuestionBank = class {
    constructor(questions, storage, streamerId, randFactory = () => systemRandom) {
      this.all = questions;
      this.byId = new Map(questions.map((q) => [String(q.id), q]));
      this.storage = storage;
      this.streamerId = streamerId;
      this.randFactory = randFactory;
      this.session = this.load();
    }
    get storageKey() {
      return `${STORAGE_PREFIX}:session:${this.streamerId}`;
    }
    /**
     * يستأنف الجلسة المخزّنة إن وُجدت، وإلا ينشئ واحدة جديدة. الاستئناف هو
     * السلوك الافتراضي عند فتح لوحة التحكم — زر «جلسة جديدة» وحده يصفّر.
     */
    load() {
      const raw = this.storage.getItem(this.storageKey);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (typeof parsed.sessionId === "string" && Array.isArray(parsed.usedQuestionIds)) {
            return {
              sessionId: parsed.sessionId,
              // تجاهل أي معرّف لم يعد موجوداً في الملف (تغيّر بنك الأسئلة).
              usedQuestionIds: parsed.usedQuestionIds.filter((id) => this.byId.has(id)),
              recentCategories: Array.isArray(parsed.recentCategories) ? parsed.recentCategories : [],
              recycleCount: typeof parsed.recycleCount === "number" ? parsed.recycleCount : 0
            };
          }
        } catch {
        }
      }
      return this.freshSession();
    }
    freshSession() {
      return {
        sessionId: newSessionId(this.randFactory()),
        usedQuestionIds: [],
        recentCategories: [],
        recycleCount: 0
      };
    }
    /** يُحفظ فوراً بعد كل تغيير حتى يصمد أمام إعادة التحميل وانقطاع الاتصال. */
    persist() {
      try {
        this.storage.setItem(this.storageKey, JSON.stringify(this.session));
      } catch {
      }
    }
    get sessionId() {
      return this.session.sessionId;
    }
    get usedCount() {
      return this.session.usedQuestionIds.length;
    }
    get totalCount() {
      return this.all.length;
    }
    get recycleCount() {
      return this.session.recycleCount;
    }
    usedIds() {
      return this.session.usedQuestionIds;
    }
    /** زر «بدء بث/جلسة جديدة» — الوحيد الذي يصفّر منع التكرار (§9). */
    startNewSession() {
      this.session = this.freshSession();
      this.persist();
      return this.session.sessionId;
    }
    /** هل تجاوزت الفئة الحد المسموح من الجولات المتتالية؟ */
    categoryIsOverused(category) {
      const limit = VOLCANIC_LANDS_CONFIG.maxSameCategoryStreak;
      const recent = this.session.recentCategories;
      if (recent.length < limit) return false;
      return recent.slice(-limit).every((c) => c === category);
    }
    unusedAtDifficulty(difficulty) {
      const used = new Set(this.session.usedQuestionIds);
      return this.all.filter((q) => LEVEL_OF[q.difficulty] === difficulty && !used.has(String(q.id)));
    }
    /**
     * يبني مجموعة الأسئلة المؤهلة للجولة: الصعوبة المطلوبة أولاً، ثم الأقرب
     * فالأقرب عند النفاد — بدل تكرار سؤال سبق عرضه.
     */
    eligiblePool(round) {
      const target = difficultyForRound(round);
      const ladder = [target, ...difficultiesByProximity(target)];
      for (const difficulty of ladder) {
        const pool = this.unusedAtDifficulty(difficulty);
        if (pool.length === 0) continue;
        const balanced = pool.filter((q) => !this.categoryIsOverused(q.category));
        return balanced.length > 0 ? balanced : pool;
      }
      return [];
    }
    /**
     * السؤال التالي للجولة r. يُعلَّم مستخدَماً ويُحفظ *بمجرد العرض*، لا بعد
     * الإجابة — فحتى لو أُوقفت الجولة في منتصف السؤال لن يعود.
     */
    next(round) {
      let pool = this.eligiblePool(round);
      if (pool.length === 0) {
        this.session.usedQuestionIds = [];
        this.session.recentCategories = [];
        this.session.recycleCount += 1;
        this.persist();
        pool = this.eligiblePool(round);
      }
      const picked = shuffle(pool, this.randFactory())[0];
      this.session.usedQuestionIds.push(String(picked.id));
      this.session.recentCategories.push(picked.category);
      const keep = VOLCANIC_LANDS_CONFIG.maxSameCategoryStreak + 1;
      if (this.session.recentCategories.length > keep) {
        this.session.recentCategories = this.session.recentCategories.slice(-keep);
      }
      this.persist();
      return presentQuestion(picked, this.randFactory());
    }
  };
  function presentQuestion(question, rand) {
    const indexed = question.options.map((text, index) => ({ text, index }));
    const shuffled = shuffle(indexed, rand);
    const correctIndex = shuffled.findIndex((o) => o.index === question.correct_index);
    return {
      id: String(question.id),
      category: question.category,
      difficulty: LEVEL_OF[question.difficulty],
      difficultyName: question.difficulty,
      text: question.question,
      options: shuffled.map((o) => o.text),
      correctIndex,
      answer: question.correct_answer
    };
  }

  // src/state-machine.ts
  var ALLOWED = {
    IDLE: ["LOBBY"],
    LOBBY: ["COUNTDOWN", "IDLE"],
    COUNTDOWN: ["ROUND_INTRO", "LOBBY", "IDLE"],
    ROUND_INTRO: ["QUESTION", "LOBBY", "IDLE"],
    QUESTION: ["REVEAL", "LOBBY", "IDLE"],
    REVEAL: ["BUILD", "LOBBY", "IDLE"],
    BUILD: ["LAVA_RISE", "LOBBY", "IDLE"],
    LAVA_RISE: ["BURN", "LOBBY", "IDLE"],
    // بعد الحرق: جولة جديدة (ROUND_INTRO) أو نهاية المباراة.
    BURN: ["ROUND_INTRO", "GAME_OVER", "LOBBY", "IDLE"],
    GAME_OVER: ["LOBBY", "IDLE"]
  };
  var systemClock = {
    now: () => Date.now(),
    setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
    clearTimeout: (handle) => globalThis.clearTimeout(handle)
  };
  var StateMachine = class {
    constructor(clock = systemClock) {
      this.phase = "IDLE";
      this.listeners = [];
      /** المؤقّتات الحيّة للحالة الحالية — تُلغى كلها عند أي انتقال. */
      this.timers = [];
      /** يمنع أي تداخل بين الجولات: انتقال أثناء انتقال يُرفض. */
      this.transitioning = false;
      this.clock = clock;
      this.enteredAt = clock.now();
    }
    get current() {
      return this.phase;
    }
    /** ملّي ثانية منذ دخول الحالة الحالية. */
    get elapsed() {
      return this.clock.now() - this.enteredAt;
    }
    onChange(listener) {
      this.listeners.push(listener);
      return () => {
        const i = this.listeners.indexOf(listener);
        if (i > -1) this.listeners.splice(i, 1);
      };
    }
    canGo(to) {
      return ALLOWED[this.phase].includes(to);
    }
    /**
     * ينتقل للحالة المطلوبة. يُرجع false إذا كان الانتقال غير مسموح أو كان
     * انتقال آخر جارياً — لا استثناءات، فاللعبة يجب ألا تتوقف أثناء بث حي.
     */
    go(to) {
      if (this.transitioning) return false;
      if (!this.canGo(to)) return false;
      this.transitioning = true;
      const from = this.phase;
      this.clearTimers();
      this.phase = to;
      this.enteredAt = this.clock.now();
      this.transitioning = false;
      for (const listener of this.listeners.slice()) {
        listener(to, from);
      }
      return true;
    }
    /**
     * مؤقّت مملوك للحالة الحالية: يُلغى تلقائياً عند أي انتقال، ولا ينفّذ
     * إن كانت الحالة قد تغيّرت قبل موعده.
     */
    after(ms, fn) {
      const phaseAtSchedule = this.phase;
      const handle = this.clock.setTimeout(() => {
        if (this.phase !== phaseAtSchedule) return;
        fn();
      }, ms);
      this.timers.push(handle);
    }
    clearTimers() {
      for (const handle of this.timers) this.clock.clearTimeout(handle);
      this.timers = [];
    }
    /** تنظيف كامل عند مغادرة المكوّن — §13. */
    dispose() {
      this.clearTimers();
      this.listeners.length = 0;
    }
  };

  // src/scoring.ts
  function tierForAnswerTime(answerSeconds) {
    const tiers = VOLCANIC_LANDS_CONFIG.tiers;
    for (const tier of tiers) {
      if (answerSeconds <= tier.maxTime) return tier;
    }
    return tiers[tiers.length - 1];
  }
  function rewardFor(choice, correctIndexZeroBased, answerSeconds) {
    const answeredCorrectly = choice !== null && choice - 1 === correctIndexZeroBased;
    if (!answeredCorrectly || answerSeconds === null) {
      return {
        points: VOLCANIC_LANDS_CONFIG.wrongAnswer.points,
        blocks: VOLCANIC_LANDS_CONFIG.wrongAnswer.blocks,
        label: "",
        correct: false
      };
    }
    const tier = tierForAnswerTime(answerSeconds);
    return { points: tier.points, blocks: tier.blocks, label: tier.label, correct: true };
  }
  function cumulativeLavaLevel(round, mode) {
    let level = 0;
    for (let r = 1; r <= round; r++) level += lavaRiseForRound(r, mode);
    return level;
  }
  function isDrowned(player, lavaLevel) {
    return player.height <= lavaLevel;
  }
  function lateJoinHeight(lavaLevel) {
    return lavaLevel + VOLCANIC_LANDS_CONFIG.lateJoinLavaMargin;
  }
  function averageAnswerTime(player) {
    if (player.correctAnswers === 0) return Infinity;
    return player.totalAnswerTime / player.correctAnswers;
  }
  function rankPlayers(players) {
    const survivalOf = (p) => {
      var _a;
      return p.alive ? Number.POSITIVE_INFINITY : (_a = p.burnedAtRound) != null ? _a : 0;
    };
    const sorted = players.slice().sort((a, b) => {
      const sa = survivalOf(a);
      const sb = survivalOf(b);
      if (sa !== sb) return sb - sa;
      if (a.points !== b.points) return b.points - a.points;
      const ta = averageAnswerTime(a);
      const tb = averageAnswerTime(b);
      if (ta !== tb) return ta - tb;
      return a.userId.localeCompare(b.userId);
    });
    return sorted.map((p, i) => ({
      userId: p.userId,
      nickname: p.nickname,
      avatarUrl: p.avatarUrl,
      points: p.points,
      height: p.height,
      alive: p.alive,
      rank: i + 1
    }));
  }
  function topPlayers(players, count) {
    return rankPlayers(players).slice(0, count);
  }

  // src/normalize.ts
  var ARABIC_DIACRITICS = /[ؐ-ًؚ-ٰٟۖ-ۜ۟-۪ۨ-ۭـ]/g;
  var INVISIBLES = /[​-‏‪-‮⁦-⁩﻿]/g;
  var ARABIC_INDIC_START = 1632;
  var EXTENDED_ARABIC_INDIC_START = 1776;
  function foldDigits(input) {
    let out = "";
    for (const ch of input) {
      const code = ch.codePointAt(0);
      if (code === void 0) continue;
      if (code >= ARABIC_INDIC_START && code <= ARABIC_INDIC_START + 9) {
        out += String(code - ARABIC_INDIC_START);
      } else if (code >= EXTENDED_ARABIC_INDIC_START && code <= EXTENDED_ARABIC_INDIC_START + 9) {
        out += String(code - EXTENDED_ARABIC_INDIC_START);
      } else {
        out += ch;
      }
    }
    return out;
  }
  function foldArabicLetters(input) {
    return input.replace(/[آأإٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
  }
  function normalize(input) {
    if (typeof input !== "string") return "";
    let s = input.normalize("NFKC");
    s = s.replace(INVISIBLES, "");
    s = s.replace(ARABIC_DIACRITICS, "");
    s = foldDigits(s);
    s = foldArabicLetters(s);
    s = s.toLowerCase();
    s = s.replace(/[^\p{L}\p{N}]/gu, "");
    return s;
  }
  function buildAliasTable() {
    const table = /* @__PURE__ */ new Map();
    const choices = [1, 2, 3, 4];
    for (const choice of choices) {
      for (const alias of VOLCANIC_LANDS_CONFIG.answerAliases[choice]) {
        const key = normalize(alias);
        if (key) table.set(key, choice);
      }
    }
    return table;
  }
  var ALIAS_TABLE = buildAliasTable();
  function matchAlias(text) {
    var _a;
    const key = normalize(text);
    if (!key) return null;
    return (_a = ALIAS_TABLE.get(key)) != null ? _a : null;
  }
  function matchesJoinKeyword(text, joinKeyword) {
    const key = normalize(text);
    if (!key) return false;
    return key === normalize(joinKeyword);
  }
  function truncateNickname(nickname, maxChars = VOLCANIC_LANDS_CONFIG.chat.nicknameMaxChars) {
    const cleaned = (nickname || "").replace(INVISIBLES, "").trim();
    if (!cleaned) return "؟";
    const chars = Array.from(cleaned);
    if (chars.length <= maxChars) return cleaned;
    return chars.slice(0, maxChars).join("") + "…";
  }
  function colorForUserId(userId) {
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      hash = hash * 31 + userId.charCodeAt(i) >>> 0;
    }
    const hue = hash % 360;
    return `hsl(${hue}, 62%, 52%)`;
  }
  function initialsForNickname(nickname) {
    const chars = Array.from((nickname || "").trim());
    if (chars.length === 0) return "؟";
    return chars.slice(0, 2).join("");
  }

  // src/engine.ts
  var VolcanicLandsEngine = class {
    constructor(bank, events = {}, settings = defaultStreamerSettings(), clock = systemClock) {
      this.players = /* @__PURE__ */ new Map();
      /** طابور أحداث الشات — يُفرَّغ مرة كل إطار، لا داخل حلقة الرسم (§6). */
      this.queue = [];
      this.flood = /* @__PURE__ */ new Map();
      this.round = 0;
      this.lavaLevel = 0;
      this.currentQuestion = null;
      this.questionStartAt = 0;
      this.answeredCount = 0;
      this.lastResults = [];
      this.lastBurned = [];
      this.paused = false;
      this.bank = bank;
      this.events = events;
      this.settings = settings;
      this.clock = clock;
      this.machine = new StateMachine(clock);
      this.machine.onChange((to, from) => {
        var _a, _b;
        return (_b = (_a = this.events).onPhaseChange) == null ? void 0 : _b.call(_a, to, from);
      });
    }
    // ------------------------------------------------------------ قراءة الحالة
    get phase() {
      return this.machine.current;
    }
    get currentRound() {
      return this.round;
    }
    get lava() {
      return this.lavaLevel;
    }
    get question() {
      return this.currentQuestion;
    }
    get answered() {
      return this.answeredCount;
    }
    get isPaused() {
      return this.paused;
    }
    get sessionId() {
      return this.bank.sessionId;
    }
    get usedQuestionCount() {
      return this.bank.usedCount;
    }
    allPlayers() {
      return Array.from(this.players.values());
    }
    alivePlayers() {
      return this.allPlayers().filter((p) => p.alive);
    }
    leaderboard() {
      return rankPlayers(this.allPlayers());
    }
    top(count) {
      return topPlayers(this.allPlayers(), count);
    }
    /** ثوانٍ متبقية في السؤال الحالي — للعدّاد (§10). */
    remainingSeconds() {
      if (this.machine.current !== "QUESTION") return 0;
      const elapsed = (this.clock.now() - this.questionStartAt) / 1e3;
      return Math.max(0, Math.ceil(this.settings.roundSeconds - elapsed));
    }
    /**
     * ارتفاع اللافا القادم — تحذير «اللافا سترتفع N بلوكات» (§10).
     * اللافا الخاصة بالجولة الحالية لم تُطبَّق بعد في ROUND_INTRO..BUILD، فالتحذير
     * يخصّ هذه الجولة نفسها؛ أما بعد تطبيقها (LAVA_RISE فما بعد) فيخصّ التالية.
     */
    nextLavaRise() {
      const applied = this.machine.current === "LAVA_RISE" || this.machine.current === "BURN" || this.machine.current === "GAME_OVER";
      const round = Math.max(1, applied ? this.round + 1 : this.round);
      return lavaRiseForRound(round, this.settings.difficulty);
    }
    updateSettings(patch) {
      this.settings = { ...this.settings, ...patch };
    }
    getSettings() {
      return this.settings;
    }
    // ------------------------------------------------------------ تحكّم الستريمر
    openLobby() {
      if (this.machine.current === "LOBBY") return true;
      return this.machine.go("LOBBY");
    }
    /** «ابدأ» — لا تبدأ بلاعب واحد فقط (§12). */
    start() {
      if (this.machine.current !== "LOBBY") return false;
      if (this.players.size < 2) return false;
      if (!this.machine.go("COUNTDOWN")) return false;
      this.machine.after(VOLCANIC_LANDS_CONFIG.timings.COUNTDOWN, () => this.beginRound());
      return true;
    }
    /** «إيقاف مؤقت» — يجمّد المؤقّتات ويوقف احتساب الإجابات. */
    pause() {
      this.paused = true;
    }
    resume() {
      this.paused = false;
    }
    /** «تخطّي السؤال» — ينهي السؤال الحالي فوراً بلا احتساب إضافي. */
    skipQuestion() {
      if (this.machine.current !== "QUESTION") return false;
      this.finishQuestion();
      return true;
    }
    /** «إنهاء الجولة مبكراً» — يقفز مباشرة لصعود اللافا. */
    endRoundEarly() {
      const phase = this.machine.current;
      if (phase === "QUESTION") {
        this.finishQuestion();
        return true;
      }
      if (phase === "REVEAL") {
        this.machine.go("BUILD");
        this.applyBuild();
        return true;
      }
      return false;
    }
    /**
     * «إعادة تشغيل» — يرجع للوبي بنفس اللاعبين وبنفس الجلسة، فلا تتكرر الأسئلة
     * التي سبق عرضها (§9). زر «جلسة جديدة» وحده يصفّر ذلك.
     */
    restart() {
      this.round = 0;
      this.lavaLevel = 0;
      this.currentQuestion = null;
      this.answeredCount = 0;
      this.lastResults = [];
      this.lastBurned = [];
      this.paused = false;
      for (const p of this.players.values()) {
        p.height = VOLCANIC_LANDS_CONFIG.startHeight;
        p.points = 0;
        p.alive = true;
        p.burnedAtRound = null;
        p.joinedAtRound = 0;
        p.correctAnswers = 0;
        p.totalAnswerTime = 0;
        p.revivedCount = 0;
        this.resetRoundState(p);
      }
      this.machine.go("LOBBY");
    }
    /** زر «بدء بث/جلسة جديدة» — يصفّر منع التكرار وينشئ sessionId جديداً (§9). */
    startNewSession() {
      this.players.clear();
      this.restart();
      return this.bank.startNewSession();
    }
    // ------------------------------------------------------------ الشات
    /** يُستدعى من مستمع الشات المشترك — يدفع للطابور فقط، لا معالجة هنا (§6). */
    enqueueChat(event) {
      this.queue.push(event);
    }
    notifyChatDisconnect() {
      var _a, _b;
      (_b = (_a = this.events).onChatDisconnect) == null ? void 0 : _b.call(_a);
    }
    /** يُستدعى مرة كل إطار — يفرّغ الطابور كاملاً. */
    drainChat() {
      if (this.queue.length === 0) return [];
      const batch = this.queue;
      this.queue = [];
      const outcomes = [];
      for (const event of batch) outcomes.push(this.handleChat(event));
      return outcomes;
    }
    /** حماية من الإغراق: أكثر من N رسالة من نفس المستخدم في الثانية تُتجاهل. */
    isFlooding(userId, now) {
      const window2 = VOLCANIC_LANDS_CONFIG.chat.floodWindowMs;
      const record = this.flood.get(userId);
      if (!record || now - record.windowStart >= window2) {
        this.flood.set(userId, { windowStart: now, count: 1 });
        return false;
      }
      record.count += 1;
      return record.count > VOLCANIC_LANDS_CONFIG.chat.floodMaxPerSecond;
    }
    handleChat(event) {
      var _a, _b, _c, _d, _e, _f;
      const now = event.timestamp || this.clock.now();
      if (!event.userId) return { kind: "ignored", reason: "no-user" };
      if (this.isFlooding(event.userId, now)) return { kind: "ignored", reason: "flood" };
      if (this.paused) return { kind: "ignored", reason: "paused" };
      const phase = this.machine.current;
      const text = (_a = event.comment) != null ? _a : "";
      const lateJoinPhase = phase === "QUESTION" || phase === "ROUND_INTRO";
      const canJoin = phase === "LOBBY" || this.settings.allowLateJoin && lateJoinPhase;
      if (canJoin && matchesJoinKeyword(text, this.settings.joinKeyword)) {
        if (this.players.has(event.userId)) return { kind: "ignored", reason: "already-joined" };
        if (this.players.size >= this.settings.maxPlayers) {
          return { kind: "ignored", reason: "full" };
        }
        const player2 = this.addPlayer(event);
        (_c = (_b = this.events).onPlayerJoin) == null ? void 0 : _c.call(_b, player2);
        return { kind: "joined", player: player2 };
      }
      if (phase !== "QUESTION") return { kind: "ignored", reason: "not-question-phase" };
      const player = this.players.get(event.userId);
      if (!player || !player.alive) return { kind: "ignored", reason: "not-playing" };
      if (player.answeredThisRound) return { kind: "ignored", reason: "already-answered" };
      const choice = matchAlias(text);
      if (choice === null) return { kind: "ignored", reason: "not-an-answer" };
      const arrivedAt = now - ((_d = event.chatLatencyMs) != null ? _d : 0);
      const seconds = Math.max(0, (arrivedAt - this.questionStartAt) / 1e3);
      player.answeredThisRound = true;
      player.answerTime = seconds;
      player.choice = choice;
      this.answeredCount += 1;
      (_f = (_e = this.events).onPlayerAnswer) == null ? void 0 : _f.call(_e, player);
      return { kind: "answered", player, choice };
    }
    addPlayer(event) {
      const height = this.machine.current === "LOBBY" ? VOLCANIC_LANDS_CONFIG.startHeight : lateJoinHeight(this.lavaLevel);
      const player = {
        userId: event.userId,
        nickname: truncateNickname(event.nickname || event.userId),
        avatarUrl: event.avatarUrl || "",
        height,
        points: 0,
        alive: true,
        burnedAtRound: null,
        joinedAtRound: this.round,
        answeredThisRound: false,
        answerTime: null,
        choice: null,
        totalAnswerTime: 0,
        correctAnswers: 0,
        revivedCount: 0
      };
      this.players.set(player.userId, player);
      return player;
    }
    /**
     * إنعاش لاعب محترق بهدية تيك توك — §11.
     * يعود فوق سطح اللافا الحالي مباشرة فلا يحترق فوراً في نفس الجولة، ويُقيَّد
     * بعدد مرات ثابت لكل لاعب حتى لا تتحول المباراة إلى بقاء بالدفع بلا نهاية.
     */
    reviveByGift(gift) {
      var _a, _b;
      if (!this.settings.reviveOnGift) return { kind: "rejected", reason: "disabled" };
      const phase = this.machine.current;
      if (phase === "GAME_OVER" || phase === "IDLE" || phase === "LOBBY") {
        return { kind: "rejected", reason: "match-over" };
      }
      const player = this.players.get(gift.userId);
      if (!player) return { kind: "rejected", reason: "not-playing" };
      if (player.alive) return { kind: "rejected", reason: "still-alive" };
      if (gift.diamonds < VOLCANIC_LANDS_CONFIG.revive.minDiamonds) {
        return { kind: "rejected", reason: "too-few-diamonds" };
      }
      if (player.revivedCount >= VOLCANIC_LANDS_CONFIG.revive.maxPerPlayer) {
        return { kind: "rejected", reason: "limit-reached" };
      }
      player.alive = true;
      player.burnedAtRound = null;
      player.revivedCount += 1;
      player.height = this.lavaLevel + VOLCANIC_LANDS_CONFIG.revive.heightAboveLava;
      this.resetRoundState(player);
      if (gift.avatarUrl && !player.avatarUrl) player.avatarUrl = gift.avatarUrl;
      (_b = (_a = this.events).onRevive) == null ? void 0 : _b.call(_a, player, gift);
      return { kind: "revived", player };
    }
    /** «اطرد لاعب» — نفس نمط بقية الألعاب في الموقع. */
    removePlayer(userId) {
      return this.players.delete(userId);
    }
    // ------------------------------------------------------------ دورة الجولة
    resetRoundState(player) {
      player.answeredThisRound = false;
      player.answerTime = null;
      player.choice = null;
    }
    beginRound() {
      if (!this.machine.go("ROUND_INTRO")) return;
      this.round += 1;
      this.answeredCount = 0;
      for (const p of this.players.values()) this.resetRoundState(p);
      this.machine.after(VOLCANIC_LANDS_CONFIG.timings.ROUND_INTRO, () => this.askQuestion());
    }
    askQuestion() {
      var _a, _b;
      const question = this.bank.next(this.round);
      this.currentQuestion = question;
      if (!this.machine.go("QUESTION")) return;
      this.questionStartAt = this.clock.now();
      (_b = (_a = this.events).onQuestion) == null ? void 0 : _b.call(_a, question, this.round);
      this.machine.after(this.settings.roundSeconds * 1e3, () => this.finishQuestion());
    }
    finishQuestion() {
      var _a, _b;
      const question = this.currentQuestion;
      if (!question) return;
      if (!this.machine.go("REVEAL")) return;
      this.lastResults = this.alivePlayers().map((player) => {
        const reward = rewardFor(player.choice, question.correctIndex, player.answerTime);
        if (reward.correct && player.answerTime !== null) {
          player.correctAnswers += 1;
          player.totalAnswerTime += player.answerTime;
        }
        return {
          userId: player.userId,
          nickname: player.nickname,
          correct: reward.correct,
          blocks: reward.blocks,
          points: reward.points,
          label: reward.label
        };
      });
      (_b = (_a = this.events).onReveal) == null ? void 0 : _b.call(_a, question, this.lastResults);
      this.machine.after(VOLCANIC_LANDS_CONFIG.timings.REVEAL, () => {
        if (this.machine.go("BUILD")) this.applyBuild();
      });
    }
    applyBuild() {
      var _a, _b;
      for (const result of this.lastResults) {
        const player = this.players.get(result.userId);
        if (!player || !player.alive) continue;
        player.height += result.blocks;
        player.points += result.points;
      }
      (_b = (_a = this.events).onBuild) == null ? void 0 : _b.call(_a, this.lastResults);
      this.machine.after(VOLCANIC_LANDS_CONFIG.timings.BUILD, () => this.raiseLava());
    }
    raiseLava() {
      var _a, _b;
      if (!this.machine.go("LAVA_RISE")) return;
      const rise = lavaRiseForRound(this.round, this.settings.difficulty);
      this.lavaLevel += rise;
      (_b = (_a = this.events).onLavaRise) == null ? void 0 : _b.call(_a, this.lavaLevel, rise);
      this.machine.after(VOLCANIC_LANDS_CONFIG.timings.LAVA_RISE, () => this.burn());
    }
    burn() {
      var _a, _b;
      if (!this.machine.go("BURN")) return;
      this.lastBurned = [];
      for (const player of this.players.values()) {
        if (!player.alive) continue;
        if (isDrowned(player, this.lavaLevel)) {
          player.alive = false;
          player.burnedAtRound = this.round;
          this.lastBurned.push(player);
        }
      }
      (_b = (_a = this.events).onBurn) == null ? void 0 : _b.call(_a, this.lastBurned);
      this.machine.after(VOLCANIC_LANDS_CONFIG.timings.BURN, () => this.afterBurn());
    }
    afterBurn() {
      const alive = this.alivePlayers();
      if (alive.length <= 1) {
        this.endGame();
        return;
      }
      this.beginNextRoundFromBurn();
    }
    beginNextRoundFromBurn() {
      if (!this.machine.go("ROUND_INTRO")) return;
      this.round += 1;
      this.answeredCount = 0;
      for (const p of this.players.values()) this.resetRoundState(p);
      this.machine.after(VOLCANIC_LANDS_CONFIG.timings.ROUND_INTRO, () => this.askQuestion());
    }
    endGame() {
      var _a, _b;
      this.machine.go("GAME_OVER");
      (_b = (_a = this.events).onGameOver) == null ? void 0 : _b.call(_a, this.leaderboard());
    }
    /**
     * هل انتهت المباراة بتعادل (احترق الجميع في نفس الجولة)؟ — بانر
     * «تعادل — حسمتها النقاط» (§12).
     */
    endedInTie() {
      if (this.machine.current !== "GAME_OVER") return false;
      if (this.alivePlayers().length > 0) return false;
      return this.lastBurned.length > 1;
    }
    winner() {
      const board = this.leaderboard();
      return board.length > 0 ? board[0] : null;
    }
    burnedThisRound() {
      return this.lastBurned;
    }
    /** تنظيف كامل — §13. */
    dispose() {
      this.machine.dispose();
      this.queue = [];
      this.flood.clear();
    }
  };

  // src/storage.ts
  var MemoryStorage = class {
    constructor() {
      this.map = /* @__PURE__ */ new Map();
    }
    getItem(key) {
      return this.map.has(key) ? this.map.get(key) : null;
    }
    setItem(key, value) {
      this.map.set(key, value);
    }
    removeItem(key) {
      this.map.delete(key);
    }
  };
  function resolveStorage() {
    try {
      const ls = globalThis.localStorage;
      if (!ls) return new MemoryStorage();
      const probe = "__vl_probe__";
      ls.setItem(probe, "1");
      ls.removeItem(probe);
      return ls;
    } catch {
      return new MemoryStorage();
    }
  }

  // src/index.ts
  var BANK = questions_ar_default;
  function createBank(streamerId) {
    return new QuestionBank(BANK.questions, resolveStorage(), streamerId, () => systemRandom);
  }
  function createEngine(streamerId, events = {}) {
    return new VolcanicLandsEngine(createBank(streamerId), events);
  }
  var VolcanicLands = {
    // بيانات
    questions: BANK,
    // إعدادات
    CONFIG: VOLCANIC_LANDS_CONFIG,
    DIFFICULTY_PRESETS,
    defaultStreamerSettings,
    difficultyForRound,
    lavaRiseForRound,
    cumulativeLavaLevel,
    // أصناف
    QuestionBank,
    Engine: VolcanicLandsEngine,
    StateMachine,
    MemoryStorage,
    // مصانع
    createBank,
    createEngine,
    resolveStorage,
    systemClock,
    systemRandom,
    seededRandom,
    // أدوات نصّية
    normalize,
    matchAlias,
    matchesJoinKeyword,
    truncateNickname,
    colorForUserId,
    initialsForNickname,
    // نقاط وترتيب
    tierForAnswerTime,
    rewardFor,
    rankPlayers,
    topPlayers,
    averageAnswerTime
  };
  if (typeof window !== "undefined") {
    window.VolcanicLands = VolcanicLands;
  }
  var index_default = VolcanicLands;
})();

