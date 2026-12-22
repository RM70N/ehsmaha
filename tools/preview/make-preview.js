#!/usr/bin/env node
'use strict';
/*
 * يبني نسخة معاينة معزولة من شجرة موقع مبنية.
 *   node tools/preview/make-preview.js <deploy_dir(_site)> <out_dir> <before|after>
 * ما يفعله: نسخ الموقع ← استبدال وحدات Firebase بوحدات وهمية محلية ← حقن طبقة العزل + سياسة CSP + noindex في كل صفحة HTML
 * ← إزالة CNAME/sitemap ← robots: Disallow. لا يعدّل الموقع الأصلي.
 */
const fs = require('fs'); const path = require('path');
const [src, out, variant] = process.argv.slice(2);
if (!src || !out || !/^(before|after)$/.test(variant || '')) { console.error('usage: make-preview.js <deploy_dir> <out_dir> <before|after>'); process.exit(1); }
const { moduleSource, importedNames } = require('../../tests/routes/fake-firebase');
const S = path.resolve(src), O = path.resolve(out);
fs.rmSync(O, { recursive: true, force: true }); fs.cpSync(S, O, { recursive: true });
for (const f of ['CNAME', 'sitemap.xml']) fs.rmSync(path.join(O, f), { force: true });
fs.writeFileSync(path.join(O, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(O).filter((f) => /\.(html|js)$/.test(f));
const RE = /https:\/\/www\.gstatic\.com\/firebasejs\/[\d.]+\/(firebase-[a-z-]+)\.js/g;
const names = {};
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8'); if (!s.includes('gstatic.com/firebasejs')) continue;
  for (const m of s.matchAll(RE)) { const mod = m[1] + '.js'; names[mod] = names[mod] || new Set(); importedNames(s, mod).forEach((n) => names[mod].add(n));
    // أسماء تُستورد ديناميكياً (const [{a,b}, mod] = await Promise.all([import(...)])) تُغطّى بقائمة ثابتة
  }
  fs.writeFileSync(f, s.replace(RE, '/__preview/$1.js'));
}
const EXTRA = { 'firebase-app.js': ['initializeApp', 'getApps', 'getApp'], 'firebase-auth.js': ['getAuth', 'onAuthStateChanged', 'signInWithCredential', 'signInWithCustomToken', 'GoogleAuthProvider', 'signInWithEmailAndPassword', 'createUserWithEmailAndPassword', 'signOut', 'getIdToken', 'sendPasswordResetEmail', 'signInWithPopup', 'signInWithRedirect', 'getRedirectResult', 'setPersistence', 'browserLocalPersistence', 'indexedDBLocalPersistence', 'updateProfile', 'deleteUser', 'fetchSignInMethodsForEmail', 'reauthenticateWithCredential', 'EmailAuthProvider', 'updatePassword', 'updateEmail', 'verifyBeforeUpdateEmail', 'linkWithCredential', 'reauthenticateWithPopup', 'sendEmailVerification', 'linkWithPopup', 'unlink', 'OAuthProvider', 'inMemoryPersistence', 'initializeAuth'], 'firebase-firestore.js': ['getFirestore', 'initializeFirestore', 'doc', 'collection', 'getDoc', 'getDocs', 'setDoc', 'updateDoc', 'deleteDoc', 'addDoc', 'onSnapshot', 'query', 'where', 'orderBy', 'limit', 'serverTimestamp', 'increment', 'arrayUnion', 'arrayRemove', 'writeBatch', 'runTransaction', 'getCountFromServer', 'Timestamp', 'startAfter', 'deleteField', 'documentId', 'collectionGroup', 'limitToLast', 'endBefore', 'startAt', 'endAt', 'memoryLocalCache', 'persistentLocalCache', 'persistentMultipleTabManager', 'enableIndexedDbPersistence', 'getDocFromServer', 'getDocsFromServer'], 'firebase-database.js': ['getDatabase', 'ref', 'set', 'get', 'update', 'remove', 'push', 'onValue', 'off', 'onDisconnect', 'child', 'query', 'orderByChild', 'limitToLast', 'startAt', 'serverTimestamp', 'runTransaction', 'increment', 'onChildAdded', 'onChildChanged', 'onChildRemoved', 'equalTo', 'orderByKey', 'endAt', 'limitToFirst', 'goOffline', 'goOnline', 'connectDatabaseEmulator'], 'firebase-functions.js': ['getFunctions', 'httpsCallable'], 'firebase-storage.js': ['getStorage', 'ref', 'uploadBytes', 'getDownloadURL'], 'firebase-analytics.js': ['getAnalytics', 'logEvent'] };
fs.mkdirSync(path.join(O, '__preview'), { recursive: true });
for (const mod of new Set([...Object.keys(names), ...Object.keys(EXTRA)])) {
  const all = [...new Set([...(names[mod] || []), ...(EXTRA[mod] || [])])];
  fs.writeFileSync(path.join(O, '__preview', mod), moduleSource(all, mod === 'firebase-auth.js'));
}
fs.copyFileSync(path.join(__dirname, 'shim.js'), path.join(O, '__preview', 'shim.js'));
fs.copyFileSync(path.join(__dirname, 'ui.js'), path.join(O, '__preview', 'ui.js'));
const CSP = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://unpkg.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src * data: blob:; media-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; frame-src 'self' data: blob:; form-action 'self'";
const HEAD = `<meta http-equiv="Content-Security-Policy" content="${CSP}"><meta name="robots" content="noindex,nofollow"><script>window.__EHS_VARIANT='${variant}';</script><script src="/__preview/shim.js"></script><script src="/__preview/ui.js" defer></script>`;
let n = 0;
for (const f of walk(O).filter((x) => x.endsWith('.html'))) {
  let s = fs.readFileSync(f, 'utf8');
  const m = s.match(/<head[^>]*>/i);
  s = m ? s.slice(0, m.index + m[0].length) + HEAD + s.slice(m.index + m[0].length) : HEAD + s;
  fs.writeFileSync(f, s); n++;
}
console.log('preview built:', O, 'variant', variant, 'html pages', n, 'firebase modules', Object.keys(names).join(','));
