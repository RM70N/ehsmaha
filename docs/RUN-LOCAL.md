# تشغيل الموقع محلياً (من الحزمة المفكوكة)

الحزمة مجلد موقع ثابت جاهز للرفع كما هو (نفس جذر GitHub Pages). لا خادم ولا بناء مطلوب للتشغيل.

```bash
cd ehsmaha-site            # المجلد المفكوك
python3 -m http.server 8080   # أو أي خادم ملفات ثابتة
# افتح: http://localhost:8080/profile/   و   http://localhost:8080/country/
```

ملاحظات:
- الروابط تعمل بدون وبـ `/` النهائية؛ GitHub Pages يحوّل `/profile` إلى `/profile/` تلقائياً.
- الدخول والبيانات يتصلان بخدمات احسمها الحقيقية (Firebase). **لا تجرّب كتابة** من نسخة محلية على بيانات الإنتاج؛ للاختبار الآمن استخدم المحاكي في `tests/routes` (مستودع المصدر فقط، غير مضمَّن بالحزمة).
- للتطوير (من المستودع لا من الحزمة): عدّل ملف الميزة في مجلدها ثم `node tools/split.js build` و`node tools/build-routes.js` ثم `node tools/gen-site-map.js`.
- فحوص قبل أي نشر: `node tools/split.js check && node tools/build-routes.js --check` (يشغّلها سير العمل تلقائياً قبل التجميع).
