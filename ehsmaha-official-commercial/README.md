# ehsmaha-official-commercial — إعلان احسمها الرسمي (60 ث)

مشروع Remotion مستقل. **لا يعدّل أي ملف من ملفات الموقع الأصلي** (الالتقاط يشغّل الموقع من مجلد الجذر للقراءة فقط عبر خادم محلي معزول بلا إنترنت).

## الهيكل
| مجلد | المحتوى |
|---|---|
| `src/scenes/S01..S10.jsx` | كل مشهد مكوّن مستقل |
| `src/lib/timeline.js` | **الجدول الزمني الموحد** (بدايات/نهايات المشاهد، الأرقام المعتمدة 400/850/60) |
| `src/ui`, `src/lib` | نظام الحركة: نص عربي بالكلمات (RTL، لا يفصل الحروف)، شاشات اللقطات، الشعار الحقيقي، الأشكال الهندسية |
| `public/clips` | لقطات اللعب/الموقع الحقيقية المعالجة (mp4 60fps) |
| `gameplay-captures/` | الإطارات الخام للألعاب ثلاثية الأبعاد + `states.json` (حالات الجولة الفعلية) |
| `tools/` | سكربتات الالتقاط (Playwright) والصوت والتصدير |
| `audio/`, `voiceover/` | تصميم الصوت (مولّد برمجيًا) والتعليق (مؤقت — انظر التقرير) |
| `exports/` | الملفات النهائية |

## التشغيل
```bash
npm install
npm run studio                     # معاينة Remotion
node tools/stills.mjs Master 0.5 100 900 2000   # إطارات اختبار
bash tools/build.sh all            # ريندر Master(4K) + Vertical + Square ثم دمج الصوت/الترجمة
```
* تعديل الأرقام: `src/lib/timeline.js` (`NUMBERS`) ثم أعد الريندر.
* تغيير لقطة: استبدل الملف في `public/clips` (أو أعد الالتقاط) بنفس الاسم.
* الصوت: `python3 tools/make_audio.py` ثم حوّل الناتج بـ `loudnorm` (انظر `tools/build.sh`). **استبدل `voiceover/ehsmaha-voiceover.wav` بتسجيل مؤدٍّ سعودي حقيقي** ثم أعد `mux`.

## إعادة الالتقاط (اختياري)
```bash
node tools/cap_connect.mjs   # مركز ربط البث (جسر محلي تجريبي عبر routeWebSocket)
node tools/cap_cw.mjs        # حرب الدول (منطق index.html الحقيقي)
node tools/cap_roulette.mjs  # الغرفة المظلمة roulette3d.html (إطار بإطار بالزمن الافتراضي)
node tools/cap_harf.mjs      # حرف النجاة harf-alnajat3d.html?manual (واجهة advance الحتمية الموجودة باللعبة)
node tools/cap_home.mjs; node tools/cap_stills.mjs; node tools/cap_games2.mjs
```
يتطلب `tools/vendor` (`npm i` داخله) لخدمة three.js r128 وأعلام الدول محليًا بدل CDN.
