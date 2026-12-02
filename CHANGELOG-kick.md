# CHANGELOG — ربط كيك من المتصفح عبر kichat.js

## ما تغيّر

| الملف | التغيير |
|---|---|
| `kick-chat-adapter.js` (جديد) | المحوّل: يعرّف `window.kickChatOpenWS(user, onEvent, onOpen, onClose)` و`window.kickChatDiag()` وخطاف الاختبار `window.__KICK_CHAT_CLASS_FOR_TEST`. |
| `vendor/kichat.browser.min.js` (جديد) | مكتبة kichat.js **1.0.4** مثبّتة بلا تعديل (نسخة browser-global)، تُحمَّل كسولاً عند أول اتصال كيك فقط. |
| `kick-live-test.html` (جديد) | أداة اختبار مستقلة تُفتح كملف (بلا سيرفر) أو من الموقع. |
| `index.html` | (1) وسم تحميل المحوّل متزامن في أعلى `<head>` (سطر 4) قبل أي كود يستدعيه. (2) 26 استدعاء `kickBridgeOpenWS(` ← `kickChatOpenWS(`: 25 دالة لعبة + `platformConnect`. (3) حذف تعريف `kickBridgeOpenWS` بالكامل. (4) تعديل ثلاثة تعليقات لتعكس أن كيك صار مباشراً (قسم «YOUTUBE» أصبح ليوتيوب فقط، و`otherPlatformBridgeWsUrl/OpenWS` باقيتان لأن يوتيوب يستخدمهما). لا تغيير آخر: كل الفرق 63 سطراً (راجع `diff`). |
| `404.html` | نسخة مطابقة لـ`index.html` (`cmp` ناجح). ملاحظة: الـworkflow يولّدها أصلاً عند النشر (`cp index.html _site/404.html`)، فوجودها بالـZIP للتوافق مع طلبك فقط. |
| `.github/workflows/pages.yml` | إضافة `kick-chat-adapter.js` و`kick-live-test.html` و`vendor/**` لمسارات التشغيل ولخطوة التجميع (`cp` + `cp -r vendor _site/vendor`). **بدون هذا لا تُنشر الملفات الجديدة وتتعطل كيك.** |
| `desktop/scripts/site-files.js` | نفس الإضافات لقائمة تطبيق سطح المكتب (`ROOT_FILES` و`DIRS`) كي تبقى مطابقة للـworkflow. |

### ما لم يتغيّر عمداً
- مسارات تيك توك وتويتش ويوتيوب وديسكورد (الفرق لا يحوي سطراً واحداً منها).
- سيرفر Render كاملاً (`tiktok-server/`, `tiktok-relay/`): ما زال يحوي دعم `platform=kick` لأن النسخ القديمة المخزّنة عند المستخدمين قد تستعمله؛ يمكن إزالته لاحقاً بعد استقرار الإصدار. لذلك فحص «صفر نتائج» يعطي صفراً **في ملفات الموقع** وتبقى مطابقات في `tiktok-server/KICK.md` و`test_kick_contract.js` و`test_kichat_contract.js` فقط.
- حقول إدخال اليوزر ونصوص التلميحات: لا شيء منها يذكر السيرفر/الجسر (فُحصت الأسطر 12159 و12382 و25977 و26282) فلم تُعدَّل.

## بصمة المكتبة
```
kichat.js@1.0.4  (MIT)  dist/kichat.js.browser-global.min.js
sha256 = 073816814469571715fe8bef394d9c22fab9c29bdfba0220168b977cd4c8f554
```
الملف المسلَّم = تعليق ترويسة (3 أسطر) + الملف الأصلي حرفياً؛ إن أزلت الأسطر الثلاثة الأولى أعطى `sha256sum` نفس البصمة. الاسم العام الذي تعرّفه المكتبة: `kichat.KiChatjs` (فعليّاً من الكود، لا افتراض).

## إجابات أسئلة المكتبة (من قراءة كود 1.0.4 الفعلي)

- **(أ) من أين تجلب الـchatroom id؟** من `GET https://kick.com/api/v2/channels/{slug}/info` (الحقل `chatroom.id`). الدالتان `fetchUserInfo` و`fetchChatRoom` تطلبان **نفس العنوان مرتين** عند كل `join`. الاسم يُصغَّر ويُحذف منه `#` فقط (لا معالجة لـ`_`/`-`).
- **(ب) هل تستخدم `fetch` من المتصفح؟** نعم: `fetch(url, {cache:'no-cache'})` العام، والسوكت `window.WebSocket` إلى `wss://ws-us2.pusher.com/app/32cbd69e4b950bf97679?protocol=7&client=js&version=7.4.0&flash=false`.
- **(ج) ماذا يحدث عند 403 أو CORS؟** أي ردّ غير ناجح (403 أو 404 أو 500) يرجع `undefined` فيرمي `join` الخطأ نفسه: `Failed to fetch channel info for <name>` — **لا فرق بين 403 و404**. أما فشل CORS/الشبكة فيرمي `TypeError: Failed to fetch` الخام. المكتبة تنشر الخطأ عبر الحدث `socketError` (لا `error`) وتعيد رميه. ولهذا لا يمكن الاعتماد عليها للتمييز؛ المحوّل يجلب المعلومات بنفسه (طلب واحد) ويصنّف: `not_found` (404) / `blocked_403` / `blocked_challenge` (HTML بحالة 200) / `network_or_cors` / `rate_limited` / `server_error` / `timeout` / `bad_response`، ثم يمرّر النتيجة للمكتبة جاهزة.
- **(د) هل `join()` يرفض عند قناة غير موجودة؟** نعم، بنفس الرسالة العامة أعلاه (لا تمييز). وقد يرفض أيضاً بعد 10 ثوانٍ بـ`Timed out waiting for event: join` إن لم يُؤكَّد الاشتراك. المحوّل يعرّف الحالتين بوضوح.
- **(هـ) كيف تعمل إعادة الاتصال الداخلية؟** عند إغلاق غير مقصود: انتظار `min(1000 × 1.23^n, 60000)`ms، محاولات بلا حد افتراضياً، وتصدر `reconnecting`. **عيوب وُجدت بالقراءة** (سبب تعطيلنا لها `reconnect:false` وبناء حلقتنا): (1) `reconnect()` يغلق السوكت الحالي فيُطلق `onSocketClose` إعادة اتصال ثانية (وكذلك `pusher:error` رمز 4200)، فتتكاثر حلقات إعادة الاتصال ويتولّد اتصال «زومبي»؛ (2) بعد إعادة الاتصال لا يصدر `join` ثانيةً (`channel.notified` تبقى true) فلا يُعرف متى اكتمل الاشتراك؛ (3) `connect()` يرمي إن كان متصلاً؛ (4) تُصفَّر العدّادات عند فتح السوكت قبل تأكيد الاشتراك.
- **(و) هل ترسل نبضات Pusher؟** نعم `pusher:ping` كل `activity_timeout` (120ث من `connection_established`)، لكن لا تتحقق من `pong` ولا تكشف الاتصال الميت. المحوّل يضيف نبضاً كل 30ث وحارس صمت 75ث (أي إطار واردٍ يكفي) فيُعيد الاتصال إن مات بصمت.
- **اشتراكات مكرّرة:** تشترك بقناتَي شات معاً (`chatrooms.{id}.v2` و`chatroom_{id}`) فتصل كل رسالة **مرتين** → المحوّل يسقط التكرار بالـid (آخر 500 معرّف). ويعطّل اشتراكات `channel` و`predictions` فلا تُستلم أحداث غير الشات.
- **شكل الرد (reply):** `type:'reply'` و`content` = نص الرد فقط، والمرجع في `metadata.original_sender/original_message` (لا يُستخدم). الأنواع غير `message`/`reply` (مثل `celebration`) تُتجاهل.

## الافتراضات والقرارات (راجعها)

1. **uniqueId بحالة الأحرف الأصلية** (وليس lowercase كما اقترحت التعليمات). السبب: الجسر القديم (`buildKickComment` بـ`tiktok-server/server.js`) كان يرسل `sender.username` بحالته الأصلية، والتعليمات نفسها تقول «طابق القديم قدر الإمكان». يضمن هذا بقاء نقاط/حصانات/هويات لاعبي كيك المحفوظة كما هي. سطر واحد يغيّره إن رغبت: `kick-chat-adapter.js` داخل `toGameEvent` (`uniqueId: username`).
2. **التراجع عند الفشل:** 2ث، 4ث، 8ث، 16ث، 30ث، 30ث (محاولة أولى + 6 إعادات = 7 إخفاقات) ثم `bridge_status:error` (غير قاتل) و`onClose({code:1006})` ليأخذ دور منطق إعادة المحاولة بالموقع. 403 وCORS وفشل الشبكة تُعامل كإخفاق مؤقت بنفس الحد (قد تختلف النتيجة بين الشبكات). فقط 404 (أو اسم غير صالح) يعطي `user_not_found` قاتلاً و`onClose(4404)` بلا إعادة.
3. **إعادة الاتصال بعد النجاح** يتولاها المحوّل لا المكتبة (انظر (هـ))، بلا `onOpen` ثانٍ وبلا جلب جديد لمعلومات القناة، مع إعلان `bridge_status:reconnecting` ثم `connected`.
4. **الإغلاق المقصود صامت:** `close()` ينظّف كل شيء ولا يستدعي `onClose`. فحصتُ دوال الإيقاف (`disconnectWS` والمشابهات وـ`platformDisconnect`): كلها تُلغي مؤقت إعادة الاتصال بنفسها ولا تعتمد على `onClose` لإطفاء المؤشر في المسار الحقيقي (الموحّد، الذي تُدار حالته من `homeConnState`). السلوك القديم كان يُطلق `onClose` بعد الإغلاق المقصود فيجدول بعض الألعاب `reconnectTimer` جديداً بعد الإيقاف؛ الصمت يلغي هذا. **استثناء موثّق:** دوال الألعاب الـ25 المنفردة كانت تُطفئ مؤشرها داخل `onClose`؛ أي مؤشر لعبة منفردة يبقى كما هو بعد إيقاف مقصود (لا أثر عملي لأن هذه الدوال غير مستدعاة، انظر التالي).
5. **اكتشاف مهم:** دوال الاتصال الـ25 المنفردة (`connectCWTikTok` وأخواتها) **غير مستدعاة من أي مكان** سوى مؤقتات إعادة المحاولة الذاتية؛ كل الألعاب تتصل فعلياً عبر الربط الموحّد `platformConnect` + `homeRegisterGameListener`. استُبدلت كلها كما طلبت واختُبرت باستدعاء مباشر، لكن المسار الحقيقي هو `platformConnect`.
6. **الأحداث الإضافية:** مراحل الاتصال (`bridge_status` بحالة `progress`) لا تُرسل للألعاب إلا إذا فُعِّل `kickChatOpenWS.config.emitProgress` (تفعله صفحة `kick-live-test.html` فقط).
7. **الصورة الشخصية:** `profilePictureUrl:''` كما كان القديم (الشات لا يحملها).
8. **سجل التشخيص:** لا `console.log` بلا تفعيل: `localStorage.ehsKickDebug='1'`.
9. **ثغرة معروفة بلوحة المالك:** `owner-studio/ops-health.js` يعرض بطاقة «Kick» من صحة الجسر (`data.platforms.kick`) — صارت لا تعكس مسار كيك الجديد. لم أغيّرها (لا ميزات جديدة)؛ اقتراح لاحق: بطاقة تقرأ `kickChatDiag()`.

## كيف تتراجع
أعد هذه الملفات للنسخة الأصلية: `index.html` و`404.html` و`.github/workflows/pages.yml` و`desktop/scripts/site-files.js`، واحذف `kick-chat-adapter.js` و`kick-live-test.html` و`vendor/kichat.browser.min.js`. لا يتأثر السيرفر لأنه لم يُمسّ (ما زال يدعم `platform=kick`). إن رُفع `index.html` الجديد قبل الملفات الجديدة تتعطل كيك فقط (يظهر `kickChatOpenWS is not defined`)، فارفع الكل معاً.

## ملف خارج الـZIP (للمستودع)
`tests/bridge/platforms-smoke.test.js` يستبدل `window.kickBridgeOpenWS` بمحاكٍ؛ يلزم تغيير الاسم إلى `kickChatOpenWS` (تم في نسخة العمل، والاختبارات الجديدة بمجلد `tests/kick/` ضمن `ehsmaha-kick-tests.zip` المنفصل، وهي أدوات اختبار لا تُرفع للموقع).
