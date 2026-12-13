/* محرك المشاهد الكرتونية 2D (SVG): شخصيات أصلية، تعابير، أماكن، أدوات، وكاميرا. */
window.SpotScene = (function () {
'use strict';
var INK = '#2a0f4a';
function r(x, y, w, h, f, rx) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + f + '"/>'; }
function c(x, y, rad, f) { return '<circle cx="' + x + '" cy="' + y + '" r="' + rad + '" fill="' + f + '"/>'; }
function p(d, f, s, w) { return '<path d="' + d + '" fill="' + (f || 'none') + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (w || 4) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + '/>'; }
function many(n, fn) { var s = ''; for (var i = 0; i < n; i++) s += fn(i); return s; }
function room(wall, floor) { return r(0, 0, 800, 360, wall) + r(0, 360, 800, 140, floor) + r(0, 356, 800, 8, 'rgba(0,0,0,.18)'); }
function win(x, y, sky) { return r(x, y, 130, 120, '#fff', 8) + r(x + 8, y + 8, 114, 104, sky) + r(x + 62, y + 8, 6, 104, '#fff') + c(x + 100, y + 34, 14, '#ffd166'); }
var ENV = {
  office: function () { return room('#cfe3f5', '#8d7a68') + win(60, 60, '#8ecae6') + r(330, 90, 150, 90, '#fff', 6) + p('M345 160 L375 130 L405 145 L465 105', null, '#e76f51', 6) + r(620, 200, 90, 160, '#b08968') + r(630, 215, 70, 40, '#ddb892') + r(630, 265, 70, 40, '#ddb892') + c(560, 320, 30, '#52b788') + r(545, 335, 30, 28, '#9c6644'); },
  food: function () { return room('#ffe8cc', '#a44a3f') + many(10, function (i) { return p('M' + i * 80 + ' 0 h80 v50 a40 30 0 0 1 -80 0z', i % 2 ? '#e63946' : '#fff'); }) + r(270, 110, 260, 90, '#3a2a20', 10) + many(3, function (i) { return r(295, 128 + i * 24, 140, 8, '#fff8e7', 4) + r(470, 128 + i * 24, 40, 8, '#ffb02e', 4); }) + r(580, 270, 160, 14, '#6f4e37', 6) + r(652, 284, 16, 76, '#6f4e37') + c(660, 255, 18, '#f4a261'); },
  airport: function () { return room('#dff1ff', '#9aa5b1') + r(40, 60, 420, 200, '#8ecae6', 12) + p('M110 180 h190 l50-60 h25 l-20 60 h40 q35 5 0 28 h-285 z', '#fff', INK, 3) + many(4, function (i) { return r(40 + i * 140, 60, 6, 200, '#fff'); }) + r(520, 80, 230, 110, '#14213d', 8) + many(4, function (i) { return r(535, 95 + i * 22, 120, 9, '#ffd166') + r(680, 95 + i * 22, 50, 9, i === 2 ? '#e63946' : '#52b788'); }); },
  school: function () { return room('#f6ecd2', '#c19a6b') + r(180, 60, 440, 190, '#8b5e34', 8) + r(195, 75, 410, 160, '#2d6a4f') + p('M230 120 h120 M230 155 h200 M230 190 h90', null, '#fff', 5) + p('M470 110 l60 90 h-110 z', null, '#fff', 4) + c(700, 100, 32, '#fff') + p('M700 100 v-20 M700 100 h14', null, INK, 4) + r(40, 300, 120, 14, '#8b5e34') + r(60, 314, 10, 60, '#6b4423') + r(130, 314, 10, 60, '#6b4423'); },
  shop: function () { return room('#fde2e4', '#b5838d') + many(3, function (i) { return r(40, 80 + i * 80, 300, 10, '#6d6875') + many(6, function (j) { return r(55 + j * 46, 40 + i * 80 + (j % 2) * 10, 34, 40 - (j % 2) * 10, ['#ffb703', '#219ebc', '#8ac926', '#ff006e'][(i + j) % 4], 5); }); }) + r(520, 90, 220, 60, '#fff', 30) + p('M550 120 h40 M610 105 v30 M645 120 h60', null, '#e63946', 8) + r(580, 280, 170, 80, '#6d6875', 8); },
  tech: function () { return room('#1b1f3b', '#3d405b') + r(230, 60, 340, 200, '#0b0e1f', 14) + r(245, 75, 310, 170, '#4361ee') + many(6, function (i) { return r(265, 95 + i * 24, 80 + (i * 67) % 180, 9, i % 2 ? '#4cc9f0' : '#f72585', 4); }) + r(370, 260, 60, 40, '#0b0e1f') + r(330, 300, 140, 10, '#0b0e1f') + c(80, 90, 24, '#f72585') + c(720, 130, 36, '#4cc9f0'); },
  majlis: function () { return room('#e9d8c4', '#7f1d1d') + many(8, function (i) { return p('M' + (40 + i * 100) + ' 40 l24 30 l-24 30 l-24 -30 z', '#a47148'); }) + r(30, 270, 740, 90, '#9b2226', 22) + many(7, function (i) { return r(55 + i * 105, 245, 70, 55, '#bb3e03', 14); }) + many(12, function (i) { return p('M' + i * 70 + ' 420 l35 24 l35 -24', null, '#f4a261', 5); }) + p('M360 450 q0 -60 30 -60 q30 0 30 40 l26 -30 l-8 40 q0 22 -48 10 z', '#d4a017', INK, 3); },
  city: function () { return r(0, 0, 800, 360, '#8ecae6') + many(8, function (i) { var h = 100 + (i * 83) % 170; return r(i * 100 + 5, 360 - h, 88, h, ['#457b9d', '#6d597a', '#b56576', '#355070'][i % 4]) + many(3, function (j) { return r(i * 100 + 18 + j * 24, 375 - h, 12, 18, '#ffe8a3'); }); }) + r(0, 360, 800, 140, '#6c757d') + many(6, function (i) { return r(i * 150 + 20, 450, 70, 10, '#fff'); }); },
  street: function () { return r(0, 0, 800, 360, '#ffd6a5') + c(690, 80, 45, '#fff3b0') + r(60, 140, 230, 220, '#e5c29f') + r(140, 260, 70, 100, '#6f4e37', 35) + r(85, 170, 55, 50, '#457b9d') + r(210, 170, 55, 50, '#457b9d') + p('M560 360 q10 -120 -5 -190', null, '#7f5539', 16) + many(5, function (i) { var a = [[-90, 30], [-60, -40], [0, -60], [65, -35], [90, 35]][i]; return p('M555 170 q' + a[0] / 2 + ' ' + (a[1] - 30) + ' ' + a[0] + ' ' + a[1], null, '#2d6a4f', 14); }) + r(0, 360, 800, 140, '#d4a373'); },
  phone: function () { return room('#3c096c', '#240046') + r(260, 30, 280, 420, '#10002b', 34) + r(275, 55, 250, 370, '#e0aaff', 14) + many(5, function (i) { return r(i % 2 ? 300 : 370, 80 + i * 62, 130, 40, i % 2 ? '#fff' : '#9d4edd', 18); }); }
};
var CAST = {
  hero: { skin: '#e0a877', robe: '#f8f9fa', head: 'cap', cap: '#ff7b00' },
  boss: { skin: '#c68a63', robe: '#e9ecef', head: 'shmagh', mustache: true },
  lady: { skin: '#eab893', robe: '#33214f', head: 'hijab', cap: '#1f1433' },
  kid: { skin: '#dca273', robe: '#2a9d8f', head: 'hair', cap: '#3a2618' }
};
var FACE = {
  calm: ['M-22 -12 h14 M8 -12 h14', 'M-10 20 q10 7 20 0'],
  happy: ['M-22 -14 q7 -6 14 0 M8 -14 q7 -6 14 0', 'M-16 14 q16 24 32 0 z'],
  shock: ['M-22 -22 q7 -8 14 -2 M8 -24 q7 -6 14 2', 'M-8 18 a8 11 0 1 0 16 0 a8 11 0 1 0 -16 0'],
  angry: ['M-23 -18 l15 8 M23 -18 l-15 8', 'M-12 24 q12 -10 24 0'],
  smug: ['M-22 -12 h14 M8 -18 q7 -6 14 0', 'M-12 20 q14 8 24 -6']
};
function face(name) { var f = FACE[name]; return p(f[0], null, INK, 4) + p(f[1], name === 'happy' || name === 'shock' ? '#7a1426' : null, INK, 4); }
function character(id, who, x) {
  var k = CAST[who], head = c(0, 0, 44, k.skin);
  var hat = k.head === 'cap' ? p('M-44 -14 q4 -44 44 -40 q40 -2 44 40 z', k.cap, INK, 3) + r(10, -22, 52, 10, k.cap, 5)
    : k.head === 'shmagh' ? p('M-48 40 q-12 -100 48 -94 q60 -6 48 94 l-12 -50 q-36 -26 -72 0 z', '#fff', INK, 3) + p('M-36 -34 q36 -18 72 0 M-34 -42 q34 -14 68 0', null, '#d62828', 5) + p('M-38 -28 q38 -14 76 0', null, INK, 7)
    : k.head === 'hijab' ? p('M-52 56 q-14 -118 52 -112 q66 -6 52 112 q-18 -10 -14 -52 q2 -38 -38 -38 q-40 0 -38 38 q4 42 -14 52 z', k.cap)
    : p('M-44 -8 q-6 -52 44 -48 q52 -4 44 46 q-16 -28 -36 -22 q-24 10 -52 24 z', k.cap);
  return '<g class="ch" id="' + id + '" style="transform:translate(' + x + 'px,0)"><ellipse cx="0" cy="446" rx="62" ry="10" fill="rgba(0,0,0,.2)"/>' +
    '<g class="leg">' + r(-30, 376, 20, 66, INK, 8) + r(-36, 432, 30, 14, '#111', 7) + '</g><g class="leg">' + r(10, 376, 20, 66, INK, 8) + r(6, 432, 30, 14, '#111', 7) + '</g>' +
    '<g class="up"><g class="arm b">' + r(-62, 262, 22, 90, k.robe, 11) + c(-51, 352, 13, k.skin) + '</g>' +
    p('M-44 270 q44 -34 88 0 l10 122 q-54 16 -108 0 z', k.robe, INK, 3) +
    '<g class="arm a">' + r(40, 262, 22, 90, k.robe, 11) + c(51, 352, 13, k.skin) + '</g>' +
    '<g class="head" transform="translate(0 208)">' + head + hat + c(-15, 0, 6, INK) + c(15, 0, 6, INK) +
    (k.mustache ? p('M-18 12 q18 -10 36 0', null, INK, 7) : '') + '<g class="face">' + face('calm') + '</g>' +
    '<ellipse class="mouth-open" cx="0" cy="22" rx="9" ry="7" fill="#7a1426" opacity="0"/></g></g></g>';
}
/* أدوات تظهر حسب كلمات الموقف */
var PROPS = [
  [/جمل|إبل/, '<g transform="translate(60 250)">' + p('M20 190 v-80 q0 -30 30 -30 q20 -50 55 -10 q25 -40 55 5 q20 5 25 -15 l10 -55 q35 -20 45 5 l-25 8 l-8 70 q-10 30 -35 30 v72 h-16 v-65 h-90 v65 z', '#c99b66', INK, 4) + c(212, 4, 4, INK) + '</g>'],
  [/خروف|ذبيحة/, '<g transform="translate(90 370)">' + c(30, 30, 30, '#fff') + c(62, 22, 34, '#fff') + c(95, 34, 28, '#fff') + c(120, 14, 18, INK) + r(30, 55, 9, 28, INK) + r(90, 55, 9, 28, INK) + '</g>'],
  [/قط|أرنب/, '<g transform="translate(130 380)">' + c(30, 40, 30, '#f4a261') + c(62, 18, 22, '#f4a261') + p('M46 6 l4 -24 l16 18 M66 0 l18 -18 l0 26', '#f4a261') + c(56, 16, 3, INK) + c(70, 16, 3, INK) + p('M2 44 q-30 -10 -16 -40', null, '#f4a261', 9) + '</g>'],
  [/كيك|حلا|حلوى/, '<g transform="translate(350 360)">' + r(0, 30, 100, 55, '#f7a8b8', 8) + r(10, 8, 80, 28, '#fff1e6', 8) + r(47, -16, 6, 24, '#457b9d') + c(50, -22, 7, '#ffb703') + '</g>'],
  [/شنطة|عفش|مطار|رحلة/, '<g transform="translate(110 350)">' + r(0, 20, 80, 90, '#e63946', 12) + p('M24 20 v-20 h32 v20', null, INK, 7) + r(8, 50, 64, 8, '#fff') + c(14, 112, 7, INK) + c(66, 112, 7, INK) + '</g>'],
  [/جوال|مكالم|رسال|مايك/, '<g transform="translate(360 290) rotate(-12)">' + r(0, 0, 54, 96, INK, 10) + r(5, 8, 44, 76, '#4cc9f0', 5) + '</g>'],
  [/قهوة|دلة|كاس|موية|شاي/, '<g transform="translate(370 370)">' + r(0, 20, 46, 46, '#fff', 8) + p('M46 30 q24 6 0 24', null, '#fff', 7) + p('M14 10 q-8 -12 0 -22 M32 10 q-8 -12 0 -22', null, '#fff', 4) + '</g>'],
  [/تنين|ديناصور/, '<g transform="translate(40 190)">' + p('M20 260 q-20 -110 60 -130 l20 -70 q50 -30 80 10 l-45 10 l-5 40 q50 20 40 90 l40 30 l-60 -5 v25 h-25 v-35 h-55 v35 z', '#52b788', INK, 4) + c(128, 62, 5, INK) + '</g>'],
  [/بطيخ/, '<g transform="translate(370 370)">' + c(35, 40, 42, '#2d6a4f') + p('M35 -2 q-20 42 0 84 M35 -2 q20 42 0 84 M10 8 q-18 32 0 64', null, '#95d5b2', 5) + '</g>']
];
var SIZE = 800;
function mount(host, env, text, second) {
  var prop = PROPS.filter(function (x) { return x[0].test(text); })[0];
  host.innerHTML = '<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="مشهد كرتوني"><g class="ps-cam">' +
    (ENV[env] || ENV.street)() + (prop ? prop[1] : '') + character('ps-other', second, 190) + character('ps-hero', 'hero', 1000) + '</g></svg>';
}
function q(id) { return document.getElementById(id); }
function set(id, mood, act) {
  var g = q(id); if (!g) return;
  ['walk', 'talk', 'shock', 'laugh', 'sit'].forEach(function (a) { g.classList.remove(a); });
  if (mood) g.querySelector('.face').innerHTML = face(mood);
  if (act) { void g.getBoundingClientRect(); g.classList.add(act); }
}
function move(id, x) { var g = q(id); if (g) g.style.transform = 'translate(' + x + 'px,0)'; }
function camera(zoom, x, y) {
  var cam = document.querySelector('#ps-view .ps-cam'); if (!cam) return;
  cam.style.transform = 'translate(' + (400 - x * zoom) + 'px,' + (250 - y * zoom) + 'px) scale(' + zoom + ')';
}
return { mount: mount, set: set, move: move, camera: camera, envs: Object.keys(ENV), SIZE: SIZE };
})();
