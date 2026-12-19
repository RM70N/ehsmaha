
(function () {
'use strict';
var ART = {cannon:'data:image/webp;base64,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', roulette:'data:image/webp;base64,UklGRo4EAABXRUJQVlA4IIIEAACwJwCdASq0APwAPp1OoEwlrC2ipRd5GbATiWduul3kQzmKmA0YbK0MO1AxAMTKPAhKnBDLhwqS1lZ2zV8FjjbB9bSSODsemuMTARVhMJpS/IJqPyzOFxRzdETvAxc8Lenm6kCOikXHhF5D/BuppsbCGHa4Xi0BooALz7V5w2axdSVfbSP10M6ONKwr4Z0cmyTg+rUshVwdpIMonGiYkfMAKB/uTrzDZ17BfvbTIBWryVtssqC85Yu6zGP8ROv1ln66TK7oQv9LK8C9mNRARP5yKK6bnAVXnGx2KZhhfbtIRCVPQhvYR+zAsTQ4tk3F79geGGPckYYwwSGSP7KcD5Dn9iiwx9k8pohQWQEDEzyQHF5XhvCu0NMHZyl0r17qamXPhMTqfRGREwstBgoNSZQIwwy4P1ClzHnsHk1fnJ1L08MBCCR2AAD++R0V25SeCrkpG2mqTbarj/DbB8Id1k6UbqP0TGdYoGIej1FMSVeJTgV1SA/QdKPwITCOeImdwKmxZVvnYfFSdusEqtdMfE4pxGzufPIQiptwiiwxY4QGOwuQLCkjYoxvTU570+Cd5rQsq/GMDapMUGJ4EUucBDBmIYXaaF7Zw7cHe82poQFs85ZKgY2WcAq/JTQImBQpfr/rMOEha6fUdYbMJPBkg9Qc1H70f/kdakQU31Pf/WZc2VXloQo/s8O+Humo5PVvxcvqm3Ww6i0B/BR/LkFmWtlJbVfLmXBbVwVaCSJhpReUZO9IMI3mqi+nDoAFyssOSzaIM62rePymvEthDX/4sTrrbBUUYzdJ3c1E/v7GRxxq/swhKje4bv3/+xJY2yqD5w13DyFH3hoWWfP8nF7i1WduO898SU6Re3KcY66OwwoFITxWGvaGEZF8qT4zSTTtMg28/LTTaD8xm6RsLzdoRmSv5/uQu9qVOEf1xxoBsHrWdiwGsokeKFX1kn68LVlnJ0T/Ia5YxEiXBoEsgaGWPbp+eusdlXx1snwWuCjwdTYBg+dtHb50vFLh0JPxyL2APlBz1bF9FhVhcRmaGS7gBYUQAuOnRiwsQWjxT1CWNKDXYtpmRxd1VywoRrhq5QkTZCYVDMDe1MqQ4fyhEFKzb3XX6dEMqCAeMxvNvYsYKoL+swSPzid4hv7T76qrY2/bW7pjPUpN/OfPirnxXXLLtxogiBIKCwwidG+sgZoBFVLlMHURFggDWqFLH4MqqLiYF4N3CBO6aVniYL8Cmzzk5snglAL288J6n7+W5ONYLE3En4oMHheu5km+7xja0Q4lyJFmTR17+WgrBp62ggR/myMPtz9odBWumAp+HfYp/IgL4np6ADt3ZWI3Td2l7h6NYh9ypUbjWoJ/XZd2yxuxq29Ho3e2KpZgAorjF4M3lZtH+4C7G7JzgF1b2/2OpO0HTI7JKdKtI6L4v7Iw+6YJC13tXuGnfNq9JblJUe5z0ssLzdHTbiEQE6dkX4tIfgoXn88GyXOWmNi/NMtcQk1xm3ELTEjqpOc/GfOBlZWTLJKh5+1kOX9jU5gcoZAUX70bSkAAAA==', color:'data:image/webp;base64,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'};
var el = document.getElementById('auth-loader'), cv = el.querySelector('canvas'), g = cv.getContext('2d'),
    logo = el.querySelector('.lg-logo img'), text = document.getElementById('auth-loader-text'), retry = document.getElementById('auth-loader-retry');
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var W, H, DPR, CY, LS, S, TAU = Math.PI * 2, N = 12, HOLD = 5.6, MORPH = 1.2;
var raf = 0, t0 = 0, leaving = 0, timers = [], bg;

function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function inout(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
function out(p) { return 1 - Math.pow(1 - p, 4); }
function lerp(a, b, p) { return a + (b - a) * p; }
function make(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

/* ---------- وجوه العناصر: تُرسم مرة واحدة ---------- */
function face(w, h, r, paint) {
  var c = make(w, h), x = c.getContext('2d');
  x.save(); rr(x, 2, 2, w - 4, h - 4, r); x.clip(); paint(x, w, h);
  var s = x.createLinearGradient(0, 0, w, h); s.addColorStop(0, 'rgba(255,255,255,.28)'); s.addColorStop(.42, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(0,0,0,.34)');
  x.fillStyle = s; x.fillRect(0, 0, w, h); x.restore();
  rr(x, 2, 2, w - 4, h - 4, r); x.strokeStyle = 'rgba(255,255,255,.34)'; x.lineWidth = 2; x.stroke();
  return c;
}
function box(x, c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); }
var FLAGS = [
  function (x, w, h) { box(x, '#14713d', 0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(w * .2, h * .7); x.lineTo(w * .8, h * .7); x.stroke(); x.fillStyle = '#fff'; x.font = '700 ' + h * .28 + 'px system-ui'; x.textAlign = 'center'; x.fillText('لا إله إلا الله', w / 2, h * .46, w * .8); },
  function (x, w, h) { box(x, '#00843d', 0, 0, w, h / 3); box(x, '#fff', 0, h / 3, w, h / 3); box(x, '#111', 0, h * 2 / 3, w, h / 3); box(x, '#e4002b', 0, 0, w * .27, h); },
  function (x, w, h) { box(x, '#8a1538', 0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * .3, 0); for (var i = 0; i < 9; i++) { x.lineTo(w * .42, h * (i + .5) / 9); x.lineTo(w * .3, h * (i + 1) / 9); } x.lineTo(0, h); x.fill(); },
  function (x, w, h) { box(x, '#007a3d', 0, 0, w, h / 3); box(x, '#fff', 0, h / 3, w, h / 3); box(x, '#ce1126', 0, h * 2 / 3, w, h / 3); x.fillStyle = '#111'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * .3, h / 3); x.lineTo(w * .3, h * 2 / 3); x.lineTo(0, h); x.fill(); },
  function (x, w, h) { box(x, '#fff', 0, 0, w, h); box(x, '#c8102e', 0, h / 3, w, h * 2 / 3); box(x, '#009739', 0, h * 2 / 3, w, h / 3); box(x, '#c8102e', 0, 0, w * .27, h); },
  function (x, w, h) { box(x, '#c8102e', 0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * .28, 0); for (var i = 0; i < 5; i++) { x.lineTo(w * .46, h * (i + .5) / 5); x.lineTo(w * .28, h * (i + 1) / 5); } x.lineTo(0, h); x.fill(); }
];
var flagF = FLAGS.map(function (f) { return face(168, 112, 18, f); });
var TILE = ['#ef4d5a', '#f59f2f', '#f5d02f', '#35c46b', '#27c3d9', '#3f7cf0', '#8b5cf6', '#ea5aa8'];
var tileF = TILE.map(function (col, i) { return face(128, 128, 24, function (x, w, h) { box(x, col, 0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.95)'; x.font = '900 56px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText([7, 12, 3, 28, 19, 5, 34, 21][i], w / 2, h / 2 + 4); }); });
var LET = ['ا', 'ح', 'س', 'م', 'ه', 'ا'];
var letF = LET.map(function (ch, i) { return face(120, 136, 22, function (x, w, h) { box(x, i % 3 === 1 ? '#e9b949' : '#f4efe2', 0, 0, w, h); x.fillStyle = '#1b1238'; x.font = '900 76px Tajawal,Cairo,system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, w / 2, h / 2); }); });
var cardBack = face(180, 252, 22, function (x, w, h) { box(x, '#1a1140', 0, 0, w, h); x.strokeStyle = 'rgba(233,185,73,.8)'; x.lineWidth = 4; rr(x, 16, 16, w - 32, h - 32, 12); x.stroke(); x.beginPath(); for (var i = 0; i < 4; i++) { x.rect(w / 2 - 30 + (i % 2) * 32, h / 2 - 30 + (i > 1) * 32, 28, 28); } x.stroke(); });
var artF = [cardBack, cardBack, cardBack];
[['cannon', 'المدفع'], ['roulette', 'الروليت'], ['color', 'ركز باللون']].forEach(function (a, i) {
  var im = new Image(); im.onload = function () { artF[i] = face(180, 252, 22, function (x, w, h) { x.drawImage(im, 0, 0, w, h); var s = x.createLinearGradient(0, h * .6, 0, h); s.addColorStop(0, 'rgba(6,6,14,0)'); s.addColorStop(1, 'rgba(6,6,14,.95)'); x.fillStyle = s; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 26px Tajawal,Cairo,system-ui'; x.textAlign = 'center'; x.fillText(a[1], w / 2, h - 20); }); if (reduce) frame(performance.now()); }; im.src = ART[a[0]];
});
function planet(col, col2, ring) {
  var c = make(192, 192), x = c.getContext('2d');
  function half(a, b) { if (!ring) return; x.save(); x.translate(96, 96); x.rotate(-.34); x.strokeStyle = 'rgba(220,230,255,.75)'; x.lineWidth = 7; x.beginPath(); x.ellipse(0, 0, 90, 24, 0, a, b); x.stroke(); x.restore(); }
  half(Math.PI, TAU);
  var s = x.createRadialGradient(72, 68, 6, 96, 96, 64); s.addColorStop(0, col); s.addColorStop(1, col2);
  x.fillStyle = s; x.beginPath(); x.arc(96, 96, 60, 0, TAU); x.fill();
  x.save(); x.clip(); x.globalAlpha = .16; x.fillStyle = '#fff'; for (var i = 0; i < 4; i++) { x.beginPath(); x.ellipse(96, 58 + i * 27, 80, 6, -.18, 0, TAU); x.fill(); } x.restore();
  half(0, Math.PI); return c;
}
var planF = [planet('#ffd9a0', '#8a3f1c', true), planet('#9fe8ff', '#123a73'), planet('#d9b8ff', '#3d1a78'), planet('#ff9f9f', '#6d1630'), planet('#b9ffd8', '#0f5a52', true)];

/* ---------- العوالم: كل عنصر له مكان وشكل في كل عالم ----------
   [x من نصف العرض, y من الارتفاع, العرض بوحدة S, دوران] */
var POS = {
  flags:  [[-.62,.14,.19,-.10],[0,.09,.21,0],[.62,.15,.19,.10],[-.76,.34,.17,-.06],[.76,.35,.17,.07],[-.55,.83,.18,.07],[0,.90,.20,0],[.56,.82,.18,-.07],[-.34,.21,.10,-.14],[.35,.215,.10,.14],[-.82,.55,.10,.10],[.83,.56,.10,-.10]],
  cards:  [[-.66,.17,.17,-.26],[0,.10,.16,.03],[.66,.17,.17,.26],[-.80,.40,.13,-.14],[.80,.41,.13,.14],[-.34,.85,.20,-.20],[0,.835,.22,0],[.34,.85,.20,.20],[-.68,.88,.14,-.40],[.68,.88,.14,.40],[-.33,.17,.09,-.1],[.33,.17,.09,.1]],
  colors: [[-.58,.14,.14,.20],[-.19,.085,.12,-.14],[.22,.11,.13,.12],[.60,.16,.14,-.22],[-.80,.37,.12,-.18],[.80,.35,.12,.20],[-.52,.825,.17,0],[-.17,.825,.17,0],[.18,.825,.17,0],[.53,.825,.17,0],[-.34,.905,.19,0],[.36,.905,.19,0]],
  words:  [[.70,.15,.15,.10],[.42,.115,.15,.05],[.14,.095,.15,.01],[-.14,.095,.15,-.01],[-.42,.115,.15,-.05],[-.70,.15,.15,-.10],[-.78,.38,.11,-.2],[.78,.39,.11,.2],[-.56,.85,.13,.14],[-.19,.895,.12,-.08],[.20,.875,.13,.10],[.57,.84,.11,-.16]],
  space:  [[-.62,.15,.25,0],[.60,.12,.15,0],[-.80,.40,.10,0],[.76,.34,.21,0],[0,.075,.09,0],[-.50,.85,.14,0],[.52,.855,.25,0],[0,.915,.11,0],[-.30,.19,.06,0],[.28,.185,.07,0],[-.86,.66,.07,0],[.86,.62,.08,0]]
};
function look(world, i) {
  if (world === 0) return flagF[i % 6];
  if (world === 1) return i < 8 ? (i < 5 ? artF[i % 3] : artF[i - 5]) : cardBack;
  if (world === 2) return tileF[i % 8];
  if (world === 3) return i < 6 ? letF[i] : tileF[(i + 4) % 8];
  return planF[i % 5];
}
var NAMES = ['flags', 'cards', 'colors', 'words', 'space'];
var MOOD = ['40,190,160', '232,160,60', '226,70,160', '90,140,255', '70,110,255'];
var lights = MOOD.map(function (m) { var c = make(256, 256), x = c.getContext('2d'), s = x.createRadialGradient(128, 128, 0, 128, 128, 128); s.addColorStop(0, 'rgba(' + m + ',.5)'); s.addColorStop(.45, 'rgba(' + m + ',.14)'); s.addColorStop(1, 'rgba(' + m + ',0)'); x.fillStyle = s; x.fillRect(0, 0, 256, 256); return c; });
var stars = []; for (var i = 0; i < 70; i++) stars.push([(i * .618034) % 1, (i * .754877) % 1, .5 + (i % 4) * .35]);

function resize() {
  W = el.clientWidth || innerWidth; H = el.clientHeight || innerHeight;
  DPR = Math.min(devicePixelRatio || 1, W < 700 ? 1.75 : 1.5);
  cv.width = W * DPR; cv.height = H * DPR;
  S = Math.min(W, H * .72);
  var short = H < 520;
  CY = H * (short ? .30 : .39); LS = Math.min(S * .46, H * (short ? .34 : .25), 270);
  el.style.setProperty('--cy', CY + 'px'); el.style.setProperty('--ls', LS + 'px');
  el.style.setProperty('--ty', CY + LS * (short ? .62 : .80) + 'px');
  /* الطبقة الثابتة: سماء ليلية، أفق، شعاع ضوء، أرضية منظور */
  bg = make(cv.width, cv.height); var x = bg.getContext('2d'); x.scale(DPR, DPR);
  var hz = H * .70, s = x.createLinearGradient(0, 0, 0, H);
  s.addColorStop(0, '#05050c'); s.addColorStop(.55, '#0b0d22'); s.addColorStop(.70, '#151636'); s.addColorStop(.705, '#0a0a1a'); s.addColorStop(1, '#040409');
  x.fillStyle = s; x.fillRect(0, 0, W, H);
  var beam = x.createLinearGradient(0, 0, 0, hz); beam.addColorStop(0, 'rgba(190,205,255,.11)'); beam.addColorStop(1, 'rgba(190,205,255,0)');
  x.fillStyle = beam; x.beginPath(); x.moveTo(W / 2 - S * .08, 0); x.lineTo(W / 2 + S * .08, 0); x.lineTo(W / 2 + S * .44, hz); x.lineTo(W / 2 - S * .44, hz); x.fill();
  x.strokeStyle = 'rgba(150,165,255,.09)'; x.lineWidth = 1;
  for (var k = -9; k <= 9; k++) { x.beginPath(); x.moveTo(W / 2 + k * S * .045, hz); x.lineTo(W / 2 + k * S * .42, H); x.stroke(); }
  for (var j = 1; j < 8; j++) { var y = hz + (H - hz) * Math.pow(j / 7, 2); x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  if (reduce) frame(performance.now());
}

/* لاعبون على الأفق — من مشاهد ألعاب احسمها */
function players(t) {
  var hz = H * .70, xs = [-.88, -.70, -.53, .54, .72, .89];
  for (var i = 0; i < 6; i++) {
    var x = W / 2 + xs[i] * W / 2, u = S * (.022 + (i % 3) * .003), y = hz + Math.sin(t * .9 + i * 1.7) * 1.6;
    g.fillStyle = '#17183a'; g.beginPath(); g.arc(x, y - u * 3.1, u * .8, 0, TAU); g.fill();
    rr(g, x - u, y - u * 2.2, u * 2, u * 2.4, u * .9); g.fill();
    g.strokeStyle = 'rgba(160,180,255,.3)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, hz + u * .4, u * 1.8, u * .45, 0, 0, TAU); g.stroke();
  }
}

/* الطبقة البعيدة: ظلال خاصة بكل عالم */
function far(world, a, t) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = a; g.translate(W / 2 + Math.sin(t * .17) * 6, CY);
  g.strokeStyle = 'rgba(' + MOOD[world] + ',.20)'; g.fillStyle = 'rgba(' + MOOD[world] + ',.10)'; g.lineWidth = 1.2;
  var R = Math.min(W * .48, H * .34), i;
  if (world === 0) { /* كرة أرضية بخطوط طول تدور */
    g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke();
    for (i = 0; i < 6; i++) { g.beginPath(); g.ellipse(0, 0, Math.abs(Math.cos(t * .14 + i * Math.PI / 6)) * R, R, 0, 0, TAU); g.stroke(); }
    for (i = -2; i <= 2; i++) { var y = i * R * .32, w = Math.sqrt(R * R - y * y); g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke(); }
  } else if (world === 1) {
    for (i = -3; i <= 3; i++) { g.save(); g.translate(0, R * 1.1); g.rotate(i * .26 + Math.sin(t * .22) * .05); rr(g, -R * .2, -R * 1.95, R * .4, R * .6, 14); g.fill(); g.stroke(); g.restore(); }
  } else if (world === 2) {
    var u = R * .34; for (i = 0; i < 36; i++) { var cx = (i % 6 - 3) * u, cy = (Math.floor(i / 6) - 3) * u; g.globalAlpha = a * (.25 + .75 * Math.pow(.5 + .5 * Math.sin(t * .8 + i * 1.3), 2)); rr(g, cx + 4, cy + 4, u - 8, u - 8, 10); g.fill(); }
  } else if (world === 3) {
    g.textAlign = 'center'; g.font = '900 ' + R * .34 + 'px Tajawal,Cairo,system-ui'; var ch = 'كلمةحرفسؤال';
    for (i = 0; i < ch.length; i++) g.fillText(ch[i], Math.cos(i * 2.4) * R * (.55 + (i % 3) * .2), Math.sin(i * 2.4) * R * .95 + Math.sin(t * .4 + i) * 7);
  } else {
    for (i = 1; i <= 3; i++) { g.beginPath(); g.ellipse(0, 0, R * (.45 + i * .27), R * (.16 + i * .1), -.3, 0, TAU); g.stroke(); var q = t * (.34 / i) + i * 2; g.beginPath(); var ex = Math.cos(q) * R * (.45 + i * .27), ey = Math.sin(q) * R * (.16 + i * .1); g.arc(ex * Math.cos(-.3) - ey * Math.sin(-.3), ex * Math.sin(-.3) + ey * Math.cos(-.3), 3.5, 0, TAU); g.fillStyle = 'rgba(210,225,255,.7)'; g.fill(); }
  }
  g.restore();
}

function frame(now) {
  /* لا زمن سالب: أول إطار قد يسبق t0 عندما تكون الصفحة مشغولة بالتحميل */
  var t = Math.max(0, (now - t0) / 1000), cycle = HOLD + MORPH, n = Math.floor(t / cycle), lt = t - n * cycle;
  if (reduce) { t = 3; n = 0; lt = 3; }
  var a = n % 5, b = (a + 1) % 5, m = clamp((lt - HOLD) / MORPH), me = inout(m);
  var ex = leaving ? inout(clamp((now - leaving) / 420)) : 0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(DPR, 0, 0, DPR, 0, 0);

  var intro = out(clamp(t / 1.1)), L = S * 2.1;
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = intro * (1 - me) * .8; g.drawImage(lights[a], W / 2 - L / 2, CY - L / 2, L, L);
  g.globalAlpha = intro * me * .8; g.drawImage(lights[b], W / 2 - L / 2, CY - L / 2, L, L);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.fillStyle = '#cdd6ff'; for (var s = 0; s < stars.length; s++) { var st = stars[s]; g.globalAlpha = intro * (.16 + .14 * Math.sin(t * .6 + s)); g.fillRect((st[0] * W + t * st[2] * 3) % W, st[1] * H * .68, st[2] * 1.4, st[2] * 1.4); }
  g.globalAlpha = 1;
  far(a, intro * (1 - me), t); far(b, me, t);
  g.globalAlpha = intro; players(t);

  /* منصة الشعار */
  var py = CY + LS * .55;
  for (var k = 0; k < 3; k++) { g.globalAlpha = intro * (.55 - k * .16); g.strokeStyle = 'rgb(' + MOOD[me > .5 ? b : a] + ')'; g.lineWidth = 2 - k * .5; g.beginPath(); g.ellipse(W / 2, py, LS * (.42 + k * .17), LS * (.075 + k * .03), 0, 0, TAU); g.stroke(); }

  /* مسار الإشارة أسفل النص */
  var wy = Math.min(H * .755, CY + LS * .8 + (H < 520 ? 100 : 150));
  function path(u) { return [u * W, wy + Math.sin(u * Math.PI * 2.2 + t * .55) * H * .012 + Math.sin(u * Math.PI) * H * .014]; }
  var head = 1.25 - ((t / 4.2) % 1) * 1.5, err = el.dataset.state === 'error';
  g.lineWidth = 1.5; g.lineCap = 'round'; g.strokeStyle = 'rgba(180,195,255,.17)'; g.globalAlpha = intro; g.beginPath();
  for (var u = 0; u <= 1.001; u += 1 / 48) { var p = path(u); u ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
  if (!err) {
    for (var q = 0; q < 30; q++) { var u0 = head + q * .007, u1 = u0 + .008; if (u1 < 0 || u0 > 1) continue; var p0 = path(u0), p1 = path(u1); g.globalAlpha = intro * Math.pow(1 - q / 30, 1.6); g.strokeStyle = '#e6ecff'; g.lineWidth = 3.4 * (1 - q / 40); g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); }
  }

  /* العناصر */
  var pos = [], half = Math.min(W / 2, H * .75);
  for (var i = 0; i < N; i++) {
    var A = POS[NAMES[a]][i], B = POS[NAMES[b]][i], mp = inout(clamp((m - i * .028) / .66));
    var x = lerp(A[0], B[0], mp), y = lerp(A[1], B[1], mp), size = lerp(A[2], B[2], mp), rot = lerp(A[3], B[3], mp);
    var arc = Math.sin(Math.PI * mp);
    x = W / 2 + x * half * (1 + arc * .09); y = y * H - arc * H * .025;
    var en = out(clamp((t - .08 - i * .045) / 1.0));            /* دخول من الأطراف */
    var dx = x - W / 2, dy = y - CY, far2 = (1 - en) * 1.1 + ex * .9;
    x += dx * far2; y += dy * far2;
    y += Math.sin(t * .95 + i * 1.9) * 4.5; rot += Math.sin(t * .6 + i) * .035;
    var pulse = err ? 0 : Math.exp(-Math.pow((head - x / W) * 9, 2));
    pos.push({ x: x, y: y - pulse * 7, w: size * S * (1 + pulse * .07), rot: rot, mp: mp, en: en, i: i });
  }
  /* خطوط خريطة بين الأعلام */
  var map = a === 0 ? 1 - me : b === 0 ? me : 0;
  if (map > .01) {
    g.setLineDash([3, 7]); g.lineDashOffset = -t * 9; g.strokeStyle = 'rgba(140,240,215,.34)'; g.lineWidth = 1.2; g.globalAlpha = map * intro;
    [[3, 0], [0, 1], [1, 2], [2, 4], [5, 6], [6, 7]].forEach(function (e) { var P = pos[e[0]], Q = pos[e[1]]; g.beginPath(); g.moveTo(P.x, P.y); g.quadraticCurveTo((P.x + Q.x) / 2, Math.min(P.y, Q.y) - S * .09, Q.x, Q.y); g.stroke(); });
    g.setLineDash([]);
  }
  pos.forEach(function (o) {
    var img = look(o.mp < .5 ? a : b, o.i), sx = Math.max(.04, Math.abs(Math.cos(Math.PI * o.mp)));
    /* قلب بطاقة أثناء مشهد البطاقات */
    if (a === 1 && o.i === 6 && m === 0) { var f = clamp((lt - 2.2) / 1.0), back = f < .5 || lt > 4.4; if (lt > 3.9) f = clamp((lt - 3.9) / 1.0); sx *= Math.max(.04, Math.abs(Math.cos(Math.PI * inout(f)))); if (lt > 2.2 && lt < 4.4) img = cardBack; else if (back && lt <= 2.2) img = artF[1]; }
    var w = o.w, h = w * img.height / img.width;
    g.save(); g.translate(o.x, o.y); g.rotate(o.rot); g.scale(sx, 1); g.globalAlpha = o.en * (1 - ex) * (err && o.y > H * .68 ? .12 : 1);
    var planetNow = (o.mp < .5 ? a : b) === 4;
    if (!planetNow) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 16; g.shadowOffsetY = 10; }
    g.drawImage(img, -w / 2, -h / 2, w, h); g.restore();
  });
  g.globalAlpha = 1;
}
function loop(now) { frame(now); if (leaving && now - leaving > 440) { raf = 0; return; } raf = requestAnimationFrame(loop); }

/* ---------- الحالات ---------- */
var MSG = { checking: 'جارٍ التحقق من الجلسة', account: 'نجهّز حسابك', ui: 'نجهّز واجهة احسمها', slow: 'الاتصال يستغرق وقتاً أطول من المعتاد', error: 'تعذّر تجهيز جلستك' };
function clear() { timers.forEach(clearTimeout); timers = []; }
function set(state) {
  if (!MSG[state]) return;
  el.dataset.state = state;
  if (text.textContent !== MSG[state]) { text.textContent = MSG[state]; text.classList.remove('lg-swap'); void text.offsetWidth; text.classList.add('lg-swap'); }
  if (state === 'error') clear();
  if (reduce && bg) frame(performance.now());   /* قبل أول resize لا توجد طبقة خلفية بعد */
}
function start() {
  clear(); cancelAnimationFrame(raf); leaving = 0;
  el.style.display = 'none'; el.classList.remove('hidden', 'quick'); void el.offsetWidth; el.style.display = '';
  retry.disabled = false; set('checking'); resize(); t0 = performance.now();
  if (reduce) frame(t0); else raf = requestAnimationFrame(loop);
  timers = [setTimeout(function () { set('slow'); }, 6000), setTimeout(function () { set('error'); }, 20000)];
}
function done() { el.classList.add('hidden'); }
/* كود الموقع الحالي يخفي الشاشة بإضافة "hidden" — نراقبها. */
new MutationObserver(function () {
  if (!el.classList.contains('hidden') || leaving) return;
  clear(); leaving = performance.now();
  if (leaving - t0 < 600) el.classList.add('quick');
  /* تنظيف بعد انتهاء حركة الخروج: لا تغطية للصفحة ولا موارد مرسومة */
  setTimeout(function () { if (el.classList.contains('hidden')) { el.style.display = 'none'; cv.width = cv.height = 0; } }, 700);
}).observe(el, { attributes: true, attributeFilter: ['class'] });
addEventListener('resize', function () { if (!el.classList.contains('hidden')) resize(); });
retry.addEventListener('click', function () { retry.disabled = true; location.reload(); });
window.EHSLoader = { set: set, fail: function () { set('error'); }, done: done, start: start };
start();
})();

