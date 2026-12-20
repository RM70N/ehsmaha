/* محرك تسجيل الإنجازات (يُحمَّل كسولاً بعد راوند المستخدم أو عند فتح صفحة الإنجازات). لا واجهة هنا.
   يقرأ تعريفات achievementDefs + إنجازاتك + بيانات levels/playerStats/users، ثم يسجّل كل إنجاز تحقق شرطه بمستند create-only.
   القواعد هي المرجع النهائي: لو حاول العميل تسجيل ما لا يستحق ترفضه (انظر firestore.rules → achSelfOk). */
(function () {
  'use strict';
  var Ach = window.EhsAchievements;
  if (!Ach || window.EhsAchClaim) return;
  var fb = function () { return window.__fb; };
  var uidNow = function () { try { return fb().auth.currentUser.uid; } catch (e) { return null; } };
  var running = null;

  function keys() { try { return (typeof framesSelfKeys === 'function' ? framesSelfKeys() : []).filter(Boolean); } catch (e) { return []; } }
  function get(ref) { return fb().getDoc(ref).then(function (s) { return s && s.exists && s.exists() ? (s.data() || {}) : null; }).catch(function () { return null; }); }

  /* كل البيانات اللازمة: لكل مفتاح (الموقع/تيك توك المربوط) دمج levels + playerStats + soloWinCount من حساب المستخدم */
  function load() {
    var f = fb(), uid = uidNow(); if (!f || !uid) return Promise.resolve(null);
    var ks = keys();
    return Promise.all([
      f.getDocs(f.collection(f.db, 'achievementDefs')).then(function (sn) { var o = {}; sn.forEach(function (d) { o[d.id] = d.data(); }); return o; }).catch(function () { return {}; }),
      f.getDocs(f.collection(f.db, 'userAchievements', uid, 'earned')).then(function (sn) { var o = {}; sn.forEach(function (d) { o[d.id] = d.data(); }); return o; }).catch(function () { return {}; }),
      get(f.doc(f.db, 'users', uid)),
      Promise.all(ks.map(function (k) { return Promise.all([get(f.doc(f.db, 'levels', k)), get(f.doc(f.db, 'playerStats', k))]); }))
    ]).then(function (r) {
      var byKey = {};
      ks.forEach(function (k, i) { var L = r[3][i][0] || {}, S = r[3][i][1] || {}; byKey[k] = { level: L.level, roundsPlayed: L.roundsPlayed, gamesPlayCount: L.gamesPlayCount, ownedFrames: L.ownedFrames, wins: S.wins, soloWinCount: (r[2] || {}).soloWinCount, activityLog: L.activityLog }; });
      return { defsRaw: r[0], earned: r[1], user: r[2] || {}, byKey: byKey, keys: ks };
    });
  }
  /* أفضل مفتاح لإنجاز: الأعلى تقدماً (القاعدة تتحقق من المفتاح المرسل وحده) */
  function bestKey(def, S) {
    var best = null, bp = -1;
    S.keys.forEach(function (k) { var p = Ach.progress(def, S.byKey[k]); var v = p.cur == null ? 0 : p.cur; if (v > bp) { bp = v; best = k; } });
    return best;
  }
  function claimKeyFor(def, S) {
    for (var i = 0; i < S.keys.length; i++) if (Ach.eligible(def, S.byKey[S.keys[i]])) return S.keys[i];
    return null;
  }
  /* يسجّل المستحق؛ يرجع الإنجازات الجديدة فعلاً */
  function run(opts) {
    opts = opts || {};
    if (running) return running;
    running = load().then(function (S) {
      if (!S) return { S: null, fresh: [] };
      var defs = Ach.effective(S.defsRaw), fresh = [], f = fb(), uid = uidNow();
      var jobs = defs.filter(function (d) { return d.seeded && d.active !== false && d.cond.type !== 'admin' && !S.earned[d.id]; }).map(function (d) {
        var k = claimKeyFor(d, S); if (!k) return null;
        return f.setDoc(f.doc(f.db, 'userAchievements', uid, 'earned', d.id), { id: d.id, at: f.serverTimestamp(), v: d.ver, src: 'auto', key: k })
          .then(function () { S.earned[d.id] = { id: d.id, at: { toMillis: function () { return Date.now(); } }, v: d.ver, src: 'auto', key: k }; fresh.push(d); })
          .catch(function () { /* القواعد رفضت أو شبكة: نعيد المحاولة لاحقاً */ });
      }).filter(Boolean);
      return Promise.all(jobs).then(function () { return { S: S, fresh: fresh, defs: defs }; });
    }).then(function (r) {
      running = null;
      if (r.fresh.length && !opts.silent) r.fresh.forEach(function (d) { try { if (typeof toast === 'function') toast('🏆 إنجاز جديد: ' + d.name); } catch (e) {} });
      if (r.fresh.length) { try { window.dispatchEvent(new CustomEvent('ehs-ach-earned', { detail: r.fresh.map(function (d) { return d.id; }) })); } catch (e) {} }
      return r;
    }).catch(function (e) { running = null; return { S: null, fresh: [], err: e }; });
    return running;
  }
  window.EhsAchClaim = { load: load, run: run, bestKey: bestKey, keys: keys };
})();
