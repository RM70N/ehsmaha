'use strict';

// عند جاهزية البوت: نسجّل معلومات الاتصال، نفحص صلاحيات البوت بكل سيرفر،
// نضبط الحالة (Presence)، ونتأكد إن طبقة الـAPI تستجيب.

const { Events, ActivityType } = require('discord.js');
const logger = require('../utils/logger');
const api = require('../utils/apiClient');
const { auditGuildPermissions, inviteUrl } = require('../utils/permissions');
const liveStreams = require('../services/liveStreams');
const tickets = require('../services/tickets');

const PRESENCE_REFRESH_MS = 30 * 60 * 1000;
// Render المجاني "ينوّم" خدمة الويب بعد 15 دقيقة بلا طلبات، وأول طلب بعدها
// ياخذ ثواني طويلة (أطول من مهلة الـ5 ثوانٍ). نبضة كل 10 دقائق تبقيها صاحية.
const API_KEEPALIVE_MS = 10 * 60 * 1000;

function setPresence(client) {
  try {
    client.user.setPresence({
      activities: [{ name: 'ehsmaha.com | /مساعدة', type: ActivityType.Playing }],
      status: 'online'
    });
  } catch (err) {
    logger.warn('تعذّر ضبط حالة البوت', { error: err });
  }
}

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(ctx, client) {
    logger.info(`✅ البوت جاهز باسم ${client.user.tag}`, {
      guilds: client.guilds.cache.size,
      commands: ctx.commands.size
    });
    logger.info('رابط دعوة البوت', { url: inviteUrl(ctx.config.clientId) });

    // تسجيل أوامر Slash تلقائياً (بديل تشغيل npm run deploy-commands يدوياً).
    // التسجيل يستبدل القائمة كاملة: أي أمر محذوف من /commands ينشال من ديسكورد.
    if (ctx.config.autoRegisterCommands) {
      try {
        if (ctx.config.guildId) {
          const guild = await client.guilds.fetch(ctx.config.guildId);
          await guild.commands.set(ctx.definitions);
          logger.info('✅ تم تسجيل الأوامر بسيرفر التطوير تلقائياً', { guildId: ctx.config.guildId, count: ctx.definitions.length });
        } else {
          await client.application.commands.set(ctx.definitions);
          logger.info('✅ تم تسجيل الأوامر عالمياً تلقائياً', { count: ctx.definitions.length });
        }
      } catch (err) {
        logger.error('تعذّر تسجيل الأوامر تلقائياً — جرّب npm run deploy-commands', { code: err.code, reason: err.message });
      }
    }

    setPresence(client);
    // Discord أحياناً يمسح الحالة بعد إعادة الاتصال — نعيد ضبطها دورياً
    setInterval(() => setPresence(client), PRESENCE_REFRESH_MS).unref();

    await auditGuildPermissions(client);

    setInterval(() => {
      api.health().catch((err) => logger.warn('نبضة الـAPI فشلت', { code: err.code }));
    }, API_KEEPALIVE_MS).unref();

    // /بث: نفس مصدر قسم البثوث بلوحة المالك، **لحظياً**:
    //   • الـAPI مدمجة بنفس العملية (الافتراضي) ← نربط مستمعي Firestore/RTDB مباشرة بالمزامنة: الستريمر يظهر
    //     بـ/بث لحظة ربط يوزره (قبل أي لعبة) ويختفي لحظة انقطاعه، ومزامنة احتياطية كل STREAM_POLL_SECONDS.
    //   • API منفصلة (API_BASE_URL) ← ما فيه دفع لحظي، فنكتفي بمزامنة دورية (تعوّض أي webhook متأخر/فاشل).
    if (ctx.config.embeddedApi) {
      try {
        liveStreams.startRealtime(require('../api/services/activeStreams'), { safetyPollMs: ctx.config.streamPollSeconds * 1000 });
        logger.info('📡 /بث: تحديث لحظي من بيانات الموقع (قسم البثوث بلوحة المالك)');
      } catch (err) {
        logger.warn('تعذّر تشغيل التحديث اللحظي لـ/بث — رجعنا للمزامنة الدورية', { error: err });
        liveStreams.startPolling(() => api.getActiveStreams(), ctx.config.streamPollSeconds * 1000);
      }
    } else {
      liveStreams.startPolling(() => api.getActiveStreams(), ctx.config.streamPollSeconds * 1000);
    }

    // ربط ديسكورد بألعاب الموقع يقرأ نص رسائل الروم
    if (ctx.messageContentIntent === false) {
      logger.warn('⚠️ Message Content Intent غير مفعّل — ربط روم ديسكورد بألعاب الموقع ما يقدر يقرأ الرسائل. فعّله من Developer Portal → Bot');
    }

    // تكتات انقفلت بوضع "حذف" والبوت انطفى قبل ما تنحذف قناتها — نكمل الحذف
    Promise.resolve(ctx.dbReady)
      .then((ok) => ok !== false && tickets.sweepPendingDeletions(client))
      .catch((err) => logger.warn('تعذّر تنظيف قنوات التكتات المغلقة', { error: err }));

    // معرفة الموقع الحية: يسحب صفحات الموقع ويتابع تحديثاتها تلقائياً ويجاوب منها (services/siteKnowledge.js)
    Promise.resolve(ctx.dbReady)
      .then((ok) => require('../services/siteKnowledge').init({ store: ok === false ? null : require('../database/botStore'), gemini: require('../services/gemini') }))
      .catch((err) => logger.warn('📚 تعذّر تشغيل معرفة الموقع', { error: err && err.message }));

    // راوندات الألعاب (/دول /روليت /قناص): المدير + استعادة الراوندات الحية بعد إعادة التشغيل
    Promise.resolve(ctx.dbReady)
      .then((ok) => require('../services/discordRounds').init({
        getClient: () => ctx.client,
        config: ctx.config,
        db: ok === false ? null : require('../database/botDb')
      }))
      .catch((err) => logger.error('تعذّر تشغيل نظام راوندات الألعاب', { error: err }));

    // خدمات لوحة الإدارة: ضوابط الأوامر، حدود الحماية، أسباب التكتات، وإحصاءات الأوامر الدائمة (تحمّلها من القاعدة)
    Promise.resolve(ctx.dbReady)
      .then((ok) => {
        if (ok === false) return undefined;
        return Promise.all([
          require('../services/commandControl').init(),
          require('../services/autoModLimits').init(),
          require('../services/tickets').loadReasons().catch((err) => logger.warn('تعذّر تحميل أسباب التكتات من القاعدة (ملف الإعدادات)', { error: err && err.message })),
          require('../utils/usageStats').start()
        ]);
      })
      .catch((err) => logger.error('تعذّر تشغيل خدمات لوحة الإدارة', { error: err }));

    // الإعلان التلقائي عن بثوث الستريمرز المسجلين (يشتغل تلقائياً بعد جاهزية قاعدة البيانات؛ يعتمد على onChange بتاع /بث)
    if (ctx.config.streamAnnouncerEnabled) {
      Promise.resolve(ctx.dbReady)
        .then((ok) => {
          if (ok === false) return logger.error('إعلانات الستريمرز: قاعدة البيانات غير جاهزة — النظام موقوف');
          const announcer = require('../services/streamerAnnouncer').init({
            liveStreams,
            store: require('../database/streamerAnnouncements'),
            getClient: () => ctx.client,
            channelId: ctx.config.streamAnnounceChannelId
          });
          return announcer.start();
        })
        .catch((err) => logger.error('تعذّر تشغيل إعلانات الستريمرز', { error: err }));
    }

    // الكتم الكتابي (الحماية التلقائية): فك اللي انتهى وقته (حتى لو انتهى والبوت مطفي) ومتابعة دورية
    Promise.resolve(ctx.dbReady)
      .then((ok) => ok !== false && require('../services/textMute').start(client))
      .catch((err) => logger.warn('تعذّر تشغيل متابعة الكتم الكتابي', { error: err }));

    // صورة البوت بديسكورد = الشعار الحالي دائماً (تتحدّث تلقائياً لو تغيّر ملف assets/bot-avatar.png)
    require('../services/botAvatar').sync(client).catch(() => null);

    // رتبة الدعم تشوف وترد على التكتات المفتوحة أصلاً (مو بس الجديدة)
    Promise.resolve(ctx.dbReady)
      .then((ok) => ok !== false && require('../services/tickets').syncOpenTicketAccess(client))
      .catch((err) => logger.warn('تعذّر تحديث صلاحيات التكتات المفتوحة لرتبة الدعم', { error: err }));

    // تنبيه الإدارة بالتكتات المفتوحة من زمان (روم أخبار الأدمن)
    Promise.resolve(ctx.dbReady)
      .then((ok) => ok !== false && require('../services/ticketWatch').start(client))
      .catch((err) => logger.warn('تعذّر تشغيل مراقبة التكتات القديمة', { error: err }));

    // مهام المالك (services/ownerAI) اللي انقطعت بإعادة التشغيل: نعلّمها ونبلّغ المالك بالنتيجة الجزئية
    Promise.resolve(ctx.dbReady)
      .then((ok) => ok !== false && require('../services/ownerAI').recoverInterrupted(client))
      .catch((err) => logger.warn('تعذّر فحص مهام المالك المنقطعة', { error: err }));

    try {
      await api.health();
      logger.info('طبقة الـAPI تستجيب ✅', { baseUrl: ctx.config.apiBaseUrl });
    } catch (err) {
      logger.warn('⚠️ طبقة الـAPI لا تستجيب حالياً — الأوامر بتعرض رسالة خطأ ودّية لين ترجع', {
        baseUrl: ctx.config.apiBaseUrl,
        code: err.code
      });
    }
  }
};
