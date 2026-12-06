'use strict';
// =====================================================================================
// kick-chat-adapter.js — ربط شات كيك من المتصفح مباشرةً (بدون سيرفر الجسر).
//
// يعرّف:
//   window.kickChatOpenWS(usernameOrLink, onEvent, onOpen, onClose)  -> كائن شبيه بـWebSocket
//   window.kickChatDiag()                                            -> لقطة تشخيصية
//   window.__KICK_CHAT_CLASS_FOR_TEST  (اختياري: صنف بديل عن المكتبة، للاختبار فقط)
//
// نفس عقد دالة كيك القديمة (التي كانت تمر عبر سيرفر الجسر) تماماً، فالألعاب لا تتغيّر:
//   onEvent({messages:[{type:'WebcastChatMessage', comment, user:{...}, timestamp}]})
//   onEvent({type:'bridge_status', state, message, code, fatal})
//   onOpen()  مرة واحدة فقط (عند أول اشتراك ناجح)
//   onClose({code})  عند الفشل النهائي فقط (4404 قناة غير موجودة / 1006 تعذّر الاتصال)
//   obj.close(1000)  إغلاق مقصود: ينظّف كل شيء ولا يستدعي onClose.
//
// المكتبة: vendor/kichat.browser.min.js (kichat.js@1.0.4 مثبّتة) تُحمَّل عند أول استخدام فقط.
// =====================================================================================
(function () {
  if (window.kickChatOpenWS) return; // حماية من التحميل المزدوج

  // ---------------------------------------------------------------- إعدادات (قابلة للتعديل بالاختبار)
  var cfg = {
    maxFailures: 7,          // محاولة أولى + 6 إعادات متتالية فاشلة ← onClose(1006) ليتولى منطق اللعبة/الموقع
    blockedMaxFailures: 7,   // 403/CORS تُعامل كإخفاق مؤقت (قد تختلف النتيجة بين شبكة وأخرى) — بنفس الحد
    backoffBaseMs: 2000,     // التراجع: 2ث، 4ث، 8ث، 16ث، 30ث… (base * 2^(n-1) حتى backoffMaxMs)
    backoffMaxMs: 30000,
    fetchTimeoutMs: 10000,   // مهلة جلب معلومات القناة
    joinTimeoutMs: 10000,    // مهلة الاشتراك بعد فتح السوكت
    pingMs: 30000,           // نبض خاص بنا (مكتبة kichat تنبض كل 120ث فقط)
    stallMs: 75000,          // صمت تام (حتى من pong) أطول من هذا = اتصال ميت → إعادة اتصال
    dedupeSize: 500,         // عدد معرّفات الرسائل المحفوظة لإسقاط التكرار
    emitProgress: false,     // إرسال أحداث مراحل الاتصال (progress) — لصفحة kick-live-test فقط، الألعاب لا تحتاجها
    libUrl: null             // يُحسب من مسار هذا السكربت
  };

  // مسار المكتبة نسبةً لموقع هذا الملف (يعمل من الجذر ومن file:// ومن مجلد فرعي)
  var selfSrc = '';
  try { selfSrc = (document.currentScript && document.currentScript.src) || ''; } catch (e) {}
  var baseUrl = selfSrc ? selfSrc.replace(/[^\/]*(\?.*)?$/, '') : '/';
  cfg.libUrl = baseUrl + 'vendor/kichat.browser.min.js?v=1';

  // ---------------------------------------------------------------- تنظيف الاسم/النص
  var SLUG_MAX = 25, SLUG_MIN = 3;
  // رموز التحكم وعلامات الاتجاه والأحرف الصفرية (تظهر بلوحات المفاتيح العربية) — نُبقي ZWJ/ZWNJ عمداً.
  var INVISIBLE_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​‎‏‪-‮⁠-⁤⁦-⁩﻿]/g;
  var EMOTE_RE = /\[emote:\d+:[^\]\s]*\]/g; // إيموجي كيك المخصّصة تصل كنص داخل content

  // يقبل: xqc | @XQC | kick.com/xqc | https://www.kick.com/xqc/ | m.kick.com/xqc?x=1
  // الناتج: {ok:true, slug} أو {ok:false, reason}
  function normalizeSlug(raw) {
    var s = String(raw == null ? '' : raw).replace(INVISIBLE_RE, '').trim();
    if (!s) return { ok: false, reason: 'empty' };
    if (/kick\.com/i.test(s)) {
      try {
        var u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s);
        var part = u.pathname.split('/').filter(Boolean)[0];
        s = part ? decodeURIComponent(part) : '';
      } catch (e) {
        s = s.replace(/^.*kick\.com\//i, '').split(/[\/?#]/)[0];
      }
    } else if (/^https?:\/\//i.test(s) || s.indexOf('/') !== -1) {
      return { ok: false, reason: 'invalid' };
    }
    s = s.replace(/^@+/, '').replace(/^kick:/i, '').replace(/^@+/, '').trim().toLowerCase(); // بادئة المنصة kick:name
    if (!s) return { ok: false, reason: 'empty' };
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(s)) return { ok: false, reason: 'invalid' };
    if (s.length < SLUG_MIN) return { ok: false, reason: 'too_short' };
    if (s.length > SLUG_MAX) return { ok: false, reason: 'too_long' };
    return { ok: true, slug: s };
  }
  // كيك يحوّل _ إلى - داخل الـslug بينما اسم العرض يبقى بـ_ — نجرّب الصيغتين.
  function slugVariants(slug) {
    var out = [slug];
    if (slug.indexOf('_') !== -1) out.push(slug.replace(/_/g, '-'));
    else if (slug.indexOf('-') !== -1) out.push(slug.replace(/-/g, '_'));
    return out;
  }
  function cleanText(content) {
    return String(content == null ? '' : content).replace(INVISIBLE_RE, '').replace(EMOTE_RE, ' ').replace(/\s+/g, ' ').trim();
  }

  // ---------------------------------------------------------------- تحويل رسالة كيك لشكل الألعاب
  // نفس شكل buildKickComment القديم حرفياً (uniqueId = اسم المستخدم بحالة أحرفه الأصلية).
  // كيك لا يعطي حالة المتابعة عبر الشات، فنُبقي isFollower:true كما كان القديم (وإلا حجب شرط الفولو كل مشاهدي كيك).
  function toGameEvent(data) {
    if (!data || typeof data !== 'object') return null;
    var type = data.type;
    if (type && type !== 'message' && type !== 'reply') return null;
    var sender = data.sender;
    if (!sender || typeof sender !== 'object') return null;
    var username = String(sender.username || sender.slug || '').trim();
    if (!username) return null;
    var text = cleanText(data.content);
    if (!text) return null; // رسالة كلها إيموجي مخصّصة أو فراغ
    var msg = {
      type: 'WebcastChatMessage',
      comment: text,
      user: { uniqueId: username, nickname: username, profilePictureUrl: '', followRole: 1, isFollower: true, followInfo: { followStatus: 1 } },
      timestamp: Date.now()
    };
    if (data.id != null) msg.id = String(data.id); // يستخدمه platformConnect (cs.seen) لإسقاط التكرار
    return { messages: [msg] };
  }

  // ---------------------------------------------------------------- تحميل المكتبة (كسول)
  var libPromise = null;
  function loadLib() {
    var test = window.__KICK_CHAT_CLASS_FOR_TEST;
    if (test) return Promise.resolve(test);
    if (window.kichat && window.kichat.KiChatjs) return Promise.resolve(window.kichat.KiChatjs);
    if (libPromise) return libPromise;
    libPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.async = true;
      s.src = cfg.libUrl;
      s.onload = function () {
        if (window.kichat && window.kichat.KiChatjs) resolve(window.kichat.KiChatjs);
        else { libPromise = null; reject(makeErr('lib_load', 'تم تحميل ملف المكتبة لكن لم يظهر فيه الصنف المتوقع')); }
      };
      s.onerror = function () { libPromise = null; try { s.remove(); } catch (e) {} reject(makeErr('lib_load', 'تعذّر تحميل ملف المكتبة (vendor/kichat.browser.min.js)')); };
      (document.head || document.documentElement).appendChild(s);
    });
    return libPromise;
  }

  function makeErr(kind, message, extra) {
    var e = new Error(message || kind);
    e.kind = kind;
    if (extra) for (var k in extra) e[k] = extra[k];
    return e;
  }

  // ---------------------------------------------------------------- جلب معلومات القناة (طلب واحد مصنّف الأخطاء)
  function fetchJson(url) {
    var fetchFn = (kickChatOpenWS.fetchImpl || window.fetch);
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = null;
    var timeout = new Promise(function (_, rej) {
      timer = setTimeout(function () { if (ctl) { try { ctl.abort(); } catch (e) {} } rej(makeErr('timeout', 'انتهت مهلة جلب معلومات القناة')); }, cfg.fetchTimeoutMs);
    });
    var req = Promise.resolve().then(function () {
      return fetchFn.call(window, url, { cache: 'no-cache', signal: ctl ? ctl.signal : undefined });
    }).then(function (res) {
      if (res.status === 404) throw makeErr('not_found', 'القناة غير موجودة', { status: 404 });
      if (res.status === 403) throw makeErr('blocked_403', 'كيك رفض الطلب (403 — غالباً حماية Cloudflare)', { status: 403 });
      if (res.status === 429) throw makeErr('rate_limited', 'كيك يحدّ الطلبات مؤقتاً (429)', { status: 429 });
      if (!res.ok) throw makeErr('server_error', 'خطأ من كيك (' + res.status + ')', { status: res.status });
      return res.text().then(function (txt) {
        var j = null;
        try { j = JSON.parse(txt); } catch (e) {}
        if (!j || typeof j !== 'object') {
          // صفحة HTML بحالة 200 = تحدٍّ من Cloudflare غالباً
          throw makeErr(/^\s*</.test(txt) ? 'blocked_challenge' : 'bad_response', /^\s*</.test(txt) ? 'كيك أعاد صفحة تحقق بدل البيانات (Cloudflare)' : 'رد غير مفهوم من كيك');
        }
        return j;
      });
    }, function (err) {
      if (err && err.kind) throw err;
      // TypeError: Failed to fetch — لا يمكن التمييز بين CORS وانقطاع الشبكة من المتصفح
      throw makeErr('network_or_cors', 'تعذّر الوصول لكيك من المتصفح (CORS أو انقطاع شبكة)');
    });
    return Promise.race([req, timeout]).then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); throw e; });
  }

  // يحلّ القناة مع تجربة صيغتي _ و-؛ يرجّع JSON كيك بعد التحقق من الحقول التي تحتاجها المكتبة
  function resolveChannel(slug) {
    var variants = slugVariants(slug);
    var i = 0;
    function next() {
      return fetchJson('https://kick.com/api/v2/channels/' + encodeURIComponent(variants[i]) + '/info').then(function (info) {
        if (!info || !info.slug || !info.chatroom || info.chatroom.id == null || !info.user) throw makeErr('bad_response', 'بيانات القناة ناقصة (تغيّر شكل واجهة كيك؟)');
        return info;
      }, function (err) {
        if (err.kind === 'not_found' && i + 1 < variants.length) { i++; return next(); }
        throw err;
      });
    }
    return next();
  }

  // سجل تشخيصي اختياري (لا طباعة بلا تفعيل): localStorage.ehsKickDebug = '1'
  function dbg() {
    try { if (localStorage.getItem('ehsKickDebug') === '1') console.log.apply(console, ['[kick-chat]'].concat([].slice.call(arguments))); } catch (e) {}
  }

  var ARABIC = {
    not_found: 'القناة غير موجودة على كيك — اكتب اسم قناتك بالضبط (نفس اللي بعد kick.com/)',
    blocked_403: 'كيك رفض الاتصال من المتصفح (403 — حماية Cloudflare)',
    blocked_challenge: 'كيك أعاد صفحة تحقق بدل البيانات (حماية Cloudflare)',
    network_or_cors: 'تعذّر الوصول لكيك من المتصفح (CORS أو انقطاع شبكة)',
    timeout: 'انتهت مهلة الاتصال بكيك',
    rate_limited: 'كيك يحدّ الطلبات مؤقتاً — حاول بعد قليل',
    server_error: 'خطأ مؤقت من خادم كيك',
    bad_response: 'رد غير متوقع من كيك',
    lib_load: 'تعذّر تحميل مكتبة شات كيك',
    join_timeout: 'تم فتح الاتصال لكن لم يكتمل الاشتراك بشات القناة',
    disconnected: 'انقطع الاتصال بشات كيك',
    stalled: 'الاتصال بشات كيك صامت (ميت) — إعادة اتصال',
    socket: 'تعذّر فتح اتصال WebSocket مع كيك',
    invalid: 'اسم القناة غير صالح',
    empty: 'اكتب اسم قناتك على كيك',
    too_short: 'اسم القناة قصير جداً',
    too_long: 'اسم القناة طويل جداً'
  };
  function isBlocked(kind) { return kind === 'blocked_403' || kind === 'blocked_challenge' || kind === 'network_or_cors'; }

  // ---------------------------------------------------------------- التشخيص
  var diagState = { sessions: [], last: null };
  function kickChatDiag() {
    return {
      version: 1,
      libLoaded: !!(window.__KICK_CHAT_CLASS_FOR_TEST || (window.kichat && window.kichat.KiChatjs)),
      libUrl: cfg.libUrl,
      config: JSON.parse(JSON.stringify(cfg)),
      sessions: diagState.sessions.map(function (s) { return s.snapshot(); }),
      last: diagState.last
    };
  }

  // ---------------------------------------------------------------- الدالة الرئيسية
  function kickChatOpenWS(usernameOrLink, onEvent, onOpen, onClose) {
    var norm = normalizeSlug(usernameOrLink);
    var closed = false;      // أُغلق (مقصود أو فشل نهائي)
    var opened = false;      // أُطلق onOpen
    var gen = 0;             // رقم المحاولة — أي ردّ من محاولة قديمة يُهمَل
    var failures = 0;
    var client = null, info = null;
    var timers = { retry: null, ping: null, stall: null };
    var lastFrameAt = 0;
    var seen = new Set(), seenQ = [];
    var timing = { start: Date.now(), lib: null, info: null, socket: null, join: null, firstMessage: null };
    var lastError = null;
    var wrapper = {
      readyState: 0, url: 'kick-chat://' + (norm.ok ? norm.slug : ''), _kick: true,
      send: function () {},
      close: function () { closeIntentional(); }
    };
    var session = {
      snapshot: function () {
        return { slug: norm.ok ? norm.slug : null, readyState: wrapper.readyState, opened: opened, closed: closed, failures: failures, lastError: lastError, timing: JSON.parse(JSON.stringify(timing)) };
      }
    };
    diagState.sessions.push(session);
    if (diagState.sessions.length > 5) diagState.sessions.shift();

    function emit(ev) {
      try { onEvent && onEvent(ev); } catch (e) { try { console.error('[kick-chat] خطأ داخل معالج الحدث:', e); } catch (e2) {} }
    }
    function status(state, extra) {
      if (state === 'progress' && !cfg.emitProgress) return;
      var ev = { type: 'bridge_status', state: state, timestamp: Date.now() };
      if (extra) for (var k in extra) ev[k] = extra[k];
      emit(ev);
    }
    function clearTimers() {
      for (var k in timers) { if (timers[k]) { clearTimeout(timers[k]); clearInterval(timers[k]); timers[k] = null; } }
    }
    // يفصل العميل الحالي ويُبطل ردوده المتأخرة
    function teardownClient() {
      gen++;
      clearTimers();
      var c = client; client = null;
      if (c) {
        try { if (c.pingInterval) clearInterval(c.pingInterval); } catch (e) {}
        try { c.close(); } catch (e) {}
        try { if (c.pingInterval) clearInterval(c.pingInterval); } catch (e) {}
      }
    }
    function closeIntentional() {
      if (closed) return;
      closed = true;
      teardownClient();
      wrapper.readyState = 3;
      removeSession();
    }
    // مراقب التبويب: عند عودة الشبكة/ظهور التبويب نعجّل إعادة الاتصال بدل انتظار مهلة التراجع،
    // ونكشف الاتصال المنتهي بصمت. (homeConnKickAll يعمل على مستوى platformConnect ولا يتعارض: هو يستبدل الكائن كله.)
    function wake() {
      if (closed) return;
      if (wrapper.readyState === 1) { if (client && typeof client.isConnected === 'function' && !client.isConnected()) fail('disconnected'); return; }
      if (timers.retry) { clearTimeout(timers.retry); timers.retry = null; dbg('تعجيل إعادة المحاولة'); attempt(true); }
    }
    var onVis = function () { if (document.visibilityState === 'visible') wake(); };
    function unwatch() { window.removeEventListener('online', wake); document.removeEventListener('visibilitychange', onVis); }
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', onVis);
    function removeSession() {
      unwatch(); var i = diagState.sessions.indexOf(session); if (i >= 0) diagState.sessions.splice(i, 1); }
    function finish(code, kind) {
      if (closed) return;
      closed = true;
      teardownClient();
      wrapper.readyState = 3;
      diagState.last = { slug: norm.ok ? norm.slug : null, code: code, kind: kind, message: ARABIC[kind] || kind, at: Date.now(), timing: JSON.parse(JSON.stringify(timing)) };
      removeSession();
      try { onClose && onClose({ code: code, reason: kind, message: ARABIC[kind] || kind }); } catch (e) { try { console.error('[kick-chat] خطأ داخل onClose:', e); } catch (e2) {} }
    }
    function remember(id) {
      if (seen.has(id)) return false;
      seen.add(id); seenQ.push(id);
      if (seenQ.length > cfg.dedupeSize) seen.delete(seenQ.shift());
      return true;
    }

    // إخفاق محاولة: تراجع أسي ثم إعادة، أو فشل نهائي
    function fail(kind, err) {
      if (closed) return;
      teardownClient();
      wrapper.readyState = 0;
      lastError = { kind: kind, message: (err && err.message) || ARABIC[kind] || kind, at: Date.now() };
      dbg('إخفاق', kind, lastError.message);
      if (kind === 'not_found') {
        status('error', { code: 'user_not_found', fatal: true, message: ARABIC.not_found });
        finish(4404, 'not_found');
        return;
      }
      failures++;
      var limit = isBlocked(kind) ? cfg.blockedMaxFailures : cfg.maxFailures;
      if (failures >= limit) {
        status('error', { code: kind, fatal: false, message: ARABIC[kind] || kind });
        finish(1006, kind);
        return;
      }
      var delay = Math.min(cfg.backoffBaseMs * Math.pow(2, failures - 1), cfg.backoffMaxMs);
      status('reconnecting', { code: kind, message: (ARABIC[kind] || kind) + ' — إعادة المحاولة (' + failures + '/' + (limit - 1) + ')', attempt: failures });
      timers.retry = setTimeout(function () { timers.retry = null; attempt(true); }, delay);
    }

    function attempt(isRetry) {
      if (closed) return;
      teardownClient(); // يضمن عدم وجود عميل سابق
      var my = ++gen;
      var stale = function () { return closed || my !== gen; };
      // عند إعادة المحاولة أعلنّا reconnecting أصلاً داخل fail() — لا نكرّر الحالة
      if (!isRetry) status(opened ? 'reconnecting' : 'connecting', { message: 'جارٍ الاتصال بشات كيك' });
      var tLib = Date.now();
      loadLib().then(function (Base) {
        if (stale()) return;
        timing.lib = Date.now() - tLib;
        status('progress', { stage: 'lib', ms: timing.lib });
        var tInfo = Date.now();
        var infoP = info ? Promise.resolve(info) : resolveChannel(norm.slug);
        return infoP.then(function (inf) {
          if (stale()) return;
          if (!info) { info = inf; timing.info = Date.now() - tInfo; status('progress', { stage: 'info', ms: timing.info }); }
          var tSock = Date.now();
          // صنف فرعي: المكتبة تجلب نفس العنوان مرتين وتدمج الأخطاء — نحن جلبناه مرة واحدة ونمرّره لها.
          var Sub = class extends Base {
            fetchUserInfo() { return Promise.resolve(info); }
            fetchChatRoom() { return Promise.resolve(info); }
          };
          var c = new Sub({ reconnect: false, subscribePusher: { channel: false, chatRoom: true, predictions: false } });
          client = c;
          c.on('raw', function () { lastFrameAt = Date.now(); });
          c.on('connected', function () { if (stale()) return; timing.socket = Date.now() - tSock; status('progress', { stage: 'socket', ms: timing.socket }); });
          c.on('socketError', function (e) { if (stale()) return; lastError = { kind: 'socket', message: (e && e.message) || 'socket error', at: Date.now() }; });
          c.on('disconnected', function () { if (stale()) return; fail('disconnected'); });
          c.on('message', function (data) {
            if (stale()) return;
            var ev = toGameEvent(data);
            if (!ev) return;
            var id = ev.messages[0].id;
            if (id && !remember(id)) return; // نفس الرسالة تصل مرتين (كيك يشترك بقناتَي شات)
            if (timing.firstMessage == null) { timing.firstMessage = Date.now() - timing.start; status('progress', { stage: 'message', ms: timing.firstMessage }); }
            emit(ev);
          });
          lastFrameAt = Date.now();
          var tJoin = Date.now();
          var joinP = c.join(info.slug);
          try { c.connect(); } catch (e) { fail('socket', e); return; }
          var joinTimer;
          var timeoutP = new Promise(function (_, rej) { joinTimer = setTimeout(function () { rej(makeErr('join_timeout')); }, cfg.joinTimeoutMs); });
          return Promise.race([joinP, timeoutP]).then(function () {
            clearTimeout(joinTimer);
            if (stale()) return;
            timing.join = Date.now() - tJoin;
            status('progress', { stage: 'join', ms: timing.join });
            failures = 0;
            lastError = null;
            wrapper.readyState = 1;
            lastFrameAt = Date.now();
            // نبض خاص + حارس صمت (الاتصال الميت بلا حدث close يُكشف خلال stallMs)
            timers.ping = setInterval(function () {
              try { if (c.socket && c.socket.readyState === 1) c.socket.send(JSON.stringify({ event: 'pusher:ping', data: {} })); } catch (e) {}
              if (Date.now() - lastFrameAt > cfg.stallMs && !stale()) fail('stalled');
            }, cfg.pingMs);
            if (!opened) { opened = true; status('connected', { message: 'متصل بشات كيك' }); if (onOpen) { try { onOpen(); } catch (e) { try { console.error('[kick-chat] خطأ داخل onOpen:', e); } catch (e2) {} } } }
            else status('connected', { message: 'عاد الاتصال بشات كيك' });
          }, function (err) {
            clearTimeout(joinTimer);
            if (stale()) return;
            fail(err && err.kind ? err.kind : 'join_timeout', err);
          });
        });
      }).catch(function (err) {
        if (stale()) return;
        fail((err && err.kind) || 'bad_response', err);
      });
    }

    if (!norm.ok) {
      // اسم غير صالح: فشل نهائي فوري (بعد إرجاع الكائن حتى تُسنَد الدالة المتصلة قبل onClose)
      setTimeout(function () {
        if (closed) return;
        lastError = { kind: norm.reason, message: ARABIC[norm.reason] || norm.reason, at: Date.now() };
        status('error', { code: 'user_not_found', fatal: true, message: ARABIC[norm.reason] || ARABIC.invalid });
        finish(4404, norm.reason);
      }, 0);
      return wrapper;
    }
    // ابدأ بعد إرجاع الكائن (نفس توقيت WebSocket الحقيقي: الأحداث لا تصل قبل عودة الدالة)
    setTimeout(attempt, 0);
    return wrapper;
  }

  kickChatOpenWS.config = cfg;
  kickChatOpenWS.normalize = normalizeSlug;
  kickChatOpenWS.toGameEvent = toGameEvent;
  kickChatOpenWS.fetchImpl = null; // للاختبار فقط
  window.kickChatOpenWS = kickChatOpenWS;
  window.kickChatDiag = kickChatDiag;
})();
