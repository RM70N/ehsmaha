'use strict';
// خدمة احتساب الفوز الموثوقة (إصلاح S1: أي مسجّل يكتب لوحة فائزين أي ستريمر).
// التدفق: متصفح الستريمر يرسل نتيجة الجولة هنا بـ resultId فريد؛ الخادم (Admin SDK) وحده يكتب leaderboards/{streamer}.
//  - يتحقق من توكن Firebase.
//  - ملكية اللوحة: tiktokLinks/{يوزر}.ehsmahaUid إن وُجد (ربط رسمي)، وإلا scoreBoardOwners/{يوزر} (أول مستخدم موثَّق يكتبها يحجزها
//    «ثقة عند أول استخدام»)، والمالك/المشرفون (OWNER_EMAIL) يتجاوزون. لوحة الألعاب الفردية __global__: يكتب اللاعب لنفسه فقط.
//  - تفرّد: scoreResults/{resultId} داخل نفس المعاملة (إعادة الإرسال 10 مرات = احتساب واحد).
//  - سقوف: n ∈ [1..MAX_N]، حدّ معدل لكل مستخدم/لوحة، تنظيف المدخلات، وسجل تدقيق (من كتب ماذا ومتى).
// لا يغيّر سياسة النقاط: العميل يحسب n كما اليوم (مضاعفات الفعاليات…) والخادم يتحقق فقط ويكتب.
import { normalizeTikTokUsername } from './normalize.js';

const ID_RE = /^[A-Za-z0-9._:|@-]{8,160}$/;
const clip = (s, n) => String(s == null ? '' : s).slice(0, n);

export class ScoreService {
  constructor({ db, verifyToken, ownerEmail = '', now = Date.now, log = () => {}, maxN = 50, maxPerMinute = 60 } = {}) {
    if (!db) throw new Error('db مطلوب');
    this.db = db; this.verifyToken = verifyToken; this.ownerEmail = String(ownerEmail).toLowerCase(); this.now = now; this.log = log;
    this.maxN = maxN; this.maxPerMinute = maxPerMinute; this.hits = new Map();
  }

  _rate(uid, board) {
    const t = this.now(), k = uid + '|' + board, a = (this.hits.get(k) || []).filter((x) => t - x < 60000);
    if (a.length >= this.maxPerMinute) { this.hits.set(k, a); return false; }
    a.push(t); this.hits.set(k, a); if (this.hits.size > 5000) this.hits.delete(this.hits.keys().next().value);
    return true;
  }

  /** body: { resultId, streamer, key, nickname, game, n, sid? } → { status, json } */
  async applyWin(token, body) {
    const user = this.verifyToken ? await this.verifyToken(token) : null;
    if (!user || !user.uid) return { status: 401, json: { error: 'unauthenticated' } };
    const b = body || {};
    const resultId = String(b.resultId || ''), n = Math.floor(Number(b.n));
    if (!ID_RE.test(resultId)) return { status: 400, json: { error: 'bad_result_id' } };
    if (!(n >= 1 && n <= this.maxN)) return { status: 400, json: { error: 'bad_n' } };
    const key = clip(b.key, 80).trim(), game = clip(b.game, 60), nickname = clip(b.nickname, 60);
    if (!key || /[/\\]/.test(key)) return { status: 400, json: { error: 'bad_key' } };
    let board;
    if (b.streamer === '__global__') board = '__global__';
    else { try { board = normalizeTikTokUsername(b.streamer); } catch (e) { return { status: 400, json: { error: 'bad_streamer' } }; } }
    const isOwner = this.ownerEmail && String(user.email || '').toLowerCase() === this.ownerEmail;
    if (!isOwner && !this._rate(user.uid, board)) return { status: 429, json: { error: 'rate_limited' } };

    const { db } = this;
    const resRef = db.collection('scoreResults').doc(resultId);
    const boardRef = db.collection('leaderboards').doc(board);
    const ownRef = db.collection('scoreBoardOwners').doc(board);
    const linkRef = db.collection('tiktokLinks').doc(board);
    let outcome;
    try {
      outcome = await db.runTransaction(async (tx) => {
        const res = await tx.get(resRef);
        if (res.exists) return { status: 200, json: { ok: true, duplicate: true } };
        const snap = await tx.get(boardRef);   // كل القراءات قبل أي كتابة (شرط معاملات Firestore)
        let claim = false;
        if (board === '__global__') {
          // اللاعب يسجّل لنفسه فقط: المفتاح = معرّفه أو يوزره
          const me = await tx.get(db.collection('users').doc(user.uid));
          const u = me.exists ? me.data() : {};
          const mine = [user.uid, u.username, u.usernameLower].filter(Boolean).map((x) => String(x).toLowerCase());
          if (!isOwner && !mine.includes(key.toLowerCase())) return { status: 403, json: { error: 'not_your_entry' } };
        } else if (!isOwner) {
          const link = await tx.get(linkRef), own = await tx.get(ownRef);
          const linkedUid = link.exists && link.data().ehsmahaUid, ownedUid = own.exists && own.data().uid;
          const boss = linkedUid || ownedUid;
          if (boss && boss !== user.uid) return { status: 403, json: { error: 'board_owned_by_other' } };
          if (!boss) claim = true;   // ثقة عند أول استخدام
        }
        if (claim) tx.set(ownRef, { uid: user.uid, claimedAt: this.now(), via: 'first_write' });
        const doc = snap.exists ? Object.assign({}, snap.data()) : {};
        const prev = doc[key] && typeof doc[key] === 'object' ? Object.assign({}, doc[key]) : { nickname: nickname || key, wins: 0, games: {} };
        prev.wins = (Number(prev.wins) || 0) + n;
        if (nickname) prev.nickname = nickname;
        if (game) { prev.games = Object.assign({}, prev.games || {}); prev.games[game] = (Number(prev.games[game]) || 0) + n; }
        if (b.sid) prev.sid = clip(b.sid, 80);
        doc[key] = prev;
        tx.set(boardRef, doc);
        tx.set(resRef, { uid: user.uid, board, key, game, n, at: this.now() });   // سجل تدقيق + تفرّد
        return { status: 200, json: { ok: true, wins: prev.wins } };
      });
    } catch (e) {
      this.log('error', 'score_win_failed', { message: e && e.message });
      return { status: 500, json: { error: 'server_error' } };
    }
    if (outcome.status === 200 && !outcome.json.duplicate) this.log('info', 'score_win', { board, uid: user.uid, n });
    return outcome;
  }
}
