/* ===== LIA ON TOP — الأصول الفنية (SVG مخصصة، تُولَّد مرة واحدة وتُعاد باستخدام <use>) ===== */
function liaSprite() {
  var f1 = function (n) { return Math.round(n * 10) / 10; };

  /* ---- وردة منتصف الليل: بتلات حلقية متراكبة + أوراق ---- */
  function petal(r, w) {
    var a = r * 0.62 * w, b = r * 0.98;
    return 'M0 0C' + f1(-a * .9) + ' ' + f1(-r * .18) + ' ' + f1(-a * 1.35) + ' ' + f1(-r * .7) + ' ' + f1(-a * .55) + ' ' + f1(-b) +
      'Q0 ' + f1(-r * 1.12) + ' ' + f1(a * .55) + ' ' + f1(-b) + 'C' + f1(a * 1.35) + ' ' + f1(-r * .7) + ' ' + f1(a * .9) + ' ' + f1(-r * .18) + ' 0 0Z';
  }
  function roseG() {
    var s = '', i, leafA = [-38, 24, 152, 206, 270, 330];
    for (i = 0; i < leafA.length; i++) {
      s += '<g transform="rotate(' + leafA[i] + ')"><path d="M0 0C22-24 70-24 100 0C70 24 22 24 0 0Z" fill="url(#lfG)" stroke="#ADA7BB" stroke-opacity=".38" stroke-width=".9"/><path d="M10 0H90M40 0l16-9M40 0l16 9M62 0l12-7M62 0l12 7" fill="none" stroke="#ADA7BB" stroke-opacity=".34" stroke-width=".8"/></g>';
    }
    var rings = [[6, 88, 1.0, 0, 'rpA'], [6, 72, .95, 30, 'rpB'], [5, 56, .9, 14, 'rpB'], [4, 41, .86, 40, 'rpC'], [3, 27, .8, 6, 'rpC']];
    rings.forEach(function (g) {
      for (var k = 0; k < g[0]; k++) {
        var ang = k * 360 / g[0] + g[3], r = g[1];
        s += '<g transform="rotate(' + f1(ang) + ')"><path d="' + petal(r, g[2]) + '" fill="url(#' + g[4] + ')" stroke="#B58BD6" stroke-opacity=".42" stroke-width=".9"/>' +
          '<path d="M' + f1(-r * .32) + ' ' + f1(-r * .9) + 'Q0 ' + f1(-r * 1.02) + ' ' + f1(r * .32) + ' ' + f1(-r * .9) + '" fill="none" stroke="#E0DCE7" stroke-opacity=".4" stroke-width="1.1" stroke-linecap="round"/>' +
          '<path d="M0 ' + f1(-r * .2) + 'Q' + f1(-r * .22) + ' ' + f1(-r * .5) + ' ' + f1(-r * .12) + ' ' + f1(-r * .8) + '" fill="none" stroke="#0E0915" stroke-opacity=".5" stroke-width="1.2"/></g>';
      }
    });
    s += '<circle r="10" fill="#0E0915" stroke="#9963BB" stroke-opacity=".55"/><path d="M-6.5 0a6.5 6.5 0 0 1 13 0a4 4 0 0 1-8 0a2 2 0 0 1 4 0" fill="none" stroke="#D2B8EA" stroke-opacity=".7" stroke-width="1.1" stroke-linecap="round"/>';
    return s;
  }

  /* ---- كريستالات أميثيست: شظايا متعددة الأوجه ---- */
  function shard(cx, by, w, h, tilt) {
    var L = cx - w / 2, R = cx + w / 2, sh = by - h * .7, tip = [cx + tilt, by - h],
      sl = [L + tilt * .55, sh], sr = [R + tilt * .55, sh], mid = [cx + tilt * .18, by], sm = [cx + tilt * .55, sh];
    var P = function (a) { return a.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' '); };
    return '<polygon points="' + P([[L, by], mid, sm, sl]) + '" fill="url(#fcL)"/>' +
      '<polygon points="' + P([mid, [R, by], sr, sm]) + '" fill="url(#fcR)"/>' +
      '<polygon points="' + P([sl, sm, tip]) + '" fill="url(#fcT)"/>' +
      '<polygon points="' + P([sm, sr, tip]) + '" fill="url(#fcU)"/>' +
      '<path d="M' + P([[L, by], sl, tip, sr, [R, by]]).replace(/ /g, 'L') + 'M' + P([sl]) + 'L' + P([sm]) + 'L' + P([sr]) + 'M' + P([sm]) + 'L' + P([mid]) + '" fill="none" stroke="#E0DCE7" stroke-opacity=".55" stroke-width=".9" stroke-linejoin="round"/>' +
      '<path d="M' + P([[L + 2, by - 4]]) + 'L' + P([[sl[0] + 1.5, sl[1] + 3]]) + '" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/>';
  }
  function crystalsG() {
    var sh = [[30, 210, 24, 92, -10], [172, 212, 26, 84, 16], [136, 206, 34, 128, 12], [64, 206, 36, 150, -8], [102, 214, 50, 196, 6], [14, 214, 18, 54, -8], [188, 214, 14, 44, 8]];
    return '<ellipse cx="100" cy="212" rx="96" ry="9" fill="#08060C" opacity=".55"/>' + sh.map(function (a) { return shard(a[0], a[1], a[2], a[3], a[4]); }).join('');
  }

  /* ---- جوهرة مفردة للأيقونات الكبيرة ---- */
  var gem = '<polygon points="30,8 70,8 94,38 50,94 6,38" fill="url(#fcL)"/><polygon points="30,8 70,8 50,38" fill="url(#fcT)"/><polygon points="6,38 30,8 50,38" fill="url(#fcL)"/><polygon points="94,38 70,8 50,38" fill="url(#fcU)"/><polygon points="6,38 50,38 50,94" fill="url(#fcU)"/><polygon points="94,38 50,38 50,94" fill="url(#fcR)"/>' +
    '<path d="M30 8H70L94 38 50 94 6 38ZM6 38H94M30 8L50 38 70 8M50 38V94" fill="none" stroke="#E0DCE7" stroke-opacity=".6" stroke-width="1.2" stroke-linejoin="round"/>';

  /* ---- ترس هندسي ---- */
  function gearPath(cx, cy, n, ro, ri) {
    var st = Math.PI * 2 / n, d = '', i, pt = function (r, a) { return f1(cx + r * Math.cos(a)) + ' ' + f1(cy + r * Math.sin(a)); };
    for (i = 0; i < n; i++) {
      var a = i * st;
      d += (i ? 'L' : 'M') + pt(ri, a - st * .3) + 'L' + pt(ro, a - st * .17) + 'L' + pt(ro, a + st * .17) + 'L' + pt(ri, a + st * .3);
    }
    return d + 'Z';
  }

  var grad = '<defs>' +
    '<linearGradient id="gSil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6F0FA"/><stop offset=".3" stop-color="#ADA7BB"/><stop offset=".52" stop-color="#E0DCE7"/><stop offset=".78" stop-color="#8E879D"/><stop offset="1" stop-color="#D5CFE0"/></linearGradient>' +
    '<linearGradient id="gSilV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6F0FA"/><stop offset=".4" stop-color="#ADA7BB"/><stop offset=".6" stop-color="#E0DCE7"/><stop offset="1" stop-color="#7F788E"/></linearGradient>' +
    '<linearGradient id="gAme" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9963BB"/><stop offset=".55" stop-color="#70428E"/><stop offset="1" stop-color="#261332"/></linearGradient>' +
    '<radialGradient id="gGlow"><stop offset="0" stop-color="#9963BB" stop-opacity=".7"/><stop offset=".55" stop-color="#70428E" stop-opacity=".22"/><stop offset="1" stop-color="#70428E" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="fcL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D2B8EA"/><stop offset="1" stop-color="#70428E"/></linearGradient>' +
    '<linearGradient id="fcR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#70428E"/><stop offset="1" stop-color="#1c0f28"/></linearGradient>' +
    '<linearGradient id="fcT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6F0FA"/><stop offset="1" stop-color="#9963BB"/></linearGradient>' +
    '<linearGradient id="fcU" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9963BB"/><stop offset="1" stop-color="#462361"/></linearGradient>' +
    '<radialGradient id="rpA" cx=".5" cy="1" r="1.05"><stop offset="0" stop-color="#0E0915"/><stop offset=".55" stop-color="#261332"/><stop offset="1" stop-color="#5a3378"/></radialGradient>' +
    '<radialGradient id="rpB" cx=".5" cy="1" r="1.05"><stop offset="0" stop-color="#180D23"/><stop offset=".55" stop-color="#462361"/><stop offset="1" stop-color="#70428E"/></radialGradient>' +
    '<radialGradient id="rpC" cx=".5" cy="1" r="1.05"><stop offset="0" stop-color="#261332"/><stop offset=".55" stop-color="#70428E"/><stop offset="1" stop-color="#9963BB"/></radialGradient>' +
    '<linearGradient id="lfG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0E0915"/><stop offset="1" stop-color="#261332"/></linearGradient>' +
    '<linearGradient id="gDivS" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="0"><stop offset="0" stop-color="#ADA7BB" stop-opacity="0"/><stop offset=".22" stop-color="#ADA7BB" stop-opacity=".9"/><stop offset=".5" stop-color="#F6F0FA"/><stop offset=".78" stop-color="#ADA7BB" stop-opacity=".9"/><stop offset="1" stop-color="#ADA7BB" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="gCorS" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="120" y2="120"><stop offset="0" stop-color="#F6F0FA"/><stop offset=".5" stop-color="#ADA7BB"/><stop offset="1" stop-color="#ADA7BB" stop-opacity=".2"/></linearGradient>' +
    '</defs>';

  var sym = '';
  sym += '<symbol id="rose" viewBox="-105 -105 210 210">' + roseG() + '</symbol>';
  sym += '<symbol id="crystals" viewBox="0 0 200 216">' + crystalsG() + '</symbol>';
  sym += '<symbol id="gem" viewBox="0 0 100 100">' + gem + '</symbol>';
  sym += '<symbol id="moon" viewBox="0 0 64 64"><path d="M44 5A29 29 0 1 0 59 46A23 23 0 1 1 44 5Z" fill="url(#gSil)" stroke="#fff" stroke-opacity=".5" stroke-width=".7"/><path d="M40 12A24 24 0 0 0 16 40" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" stroke-linecap="round"/></symbol>';
  sym += '<symbol id="star" viewBox="-8 -8 16 16"><path d="M0-7L1.7-1.7 7 0 1.7 1.7 0 7-1.7 1.7-7 0-1.7-1.7Z" fill="#F6F0FA"/></symbol>';
  sym += '<symbol id="emblem" viewBox="0 0 64 64"><path d="M14 6h13v38h22l-7 14H14Z" fill="url(#gSilV)" stroke="#fff" stroke-opacity=".5" stroke-width=".8" stroke-linejoin="round"/><path d="M19 11h3v38h24l-2 4H19Z" fill="#180D23" fill-opacity=".55"/><path d="M45 4l8 9-8 13-8-13Z" fill="url(#fcL)" stroke="#E0DCE7" stroke-width=".9" stroke-linejoin="round"/><path d="M37 13H53M45 4V26" stroke="#F6F0FA" stroke-opacity=".6" stroke-width=".7"/></symbol>';
  sym += '<symbol id="fil-div" viewBox="0 0 400 24"><g fill="none" stroke="url(#gDivS)" stroke-width="1.4" stroke-linecap="round"><path d="M186 12H44C30 12 24 5 30 3S40 9 32 12"/><path d="M214 12H356C370 12 376 5 370 3S360 9 368 12"/><path d="M150 12C140 4 128 4 124 9"/><path d="M250 12C260 4 272 4 276 9"/></g><path d="M200 2l8 10-8 10-8-10Z" fill="url(#gSil)" stroke="#fff" stroke-opacity=".6" stroke-width=".7"/><path d="M178 12l5-4 5 4-5 4ZM212 12l5-4 5 4-5 4Z" fill="#9963BB" stroke="#E0DCE7" stroke-width=".6"/></symbol>';
  sym += '<symbol id="fil-corner" viewBox="0 0 120 120"><g fill="none" stroke="url(#gCorS)" stroke-linecap="round" stroke-linejoin="round"><path d="M2 118V32C2 15 15 2 32 2H118" stroke-width="2"/><path d="M12 108V36C12 23 23 12 36 12H108" stroke-width="1" stroke-opacity=".7"/><path d="M34 34C34 54 56 54 56 40C56 30 42 28 40 38C39 44 46 46 48 42" stroke-width="1.5"/><path d="M2 76C16 72 20 60 14 50C9 58 5 66 2 76Z M76 2C72 16 60 20 50 14C58 9 66 5 76 2Z" fill="#9963BB" fill-opacity=".35" stroke-width="1"/></g><path d="M28 28l5 6-5 6-5-6Z" fill="url(#fcL)" stroke="#E0DCE7" stroke-width=".7"/><circle cx="2" cy="118" r="2.4" fill="#E0DCE7"/><circle cx="118" cy="2" r="2.4" fill="#E0DCE7"/></symbol>';
  sym += '<symbol id="x2m" viewBox="0 0 64 40"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8L26 32M26 8L6 32" stroke="#2a1640" stroke-width="9"/><path d="M36 14C36 5 52 4 56 12C59 19 50 24 38 33H58" stroke="#2a1640" stroke-width="8"/><path d="M6 8L26 32M26 8L6 32" stroke="url(#gSilV)" stroke-width="6.4"/><path d="M36 14C36 5 52 4 56 12C59 19 50 24 38 33H58" stroke="url(#gSilV)" stroke-width="5.6"/></g></symbol>';

  /* أيقونات التنقل والأدوات (24px، currentColor) */
  var ic = {
    over: '<path d="M5 21V10.4C5 6.5 8.2 3 12 3s7 3.5 7 7.4V21z"/><path d="M3 21h18"/><path d="M14.4 9.6a3.5 3.5 0 1 1-4.5 4.5 2.8 2.8 0 0 0 4.5-4.5z" fill="currentColor" fill-opacity=".4"/>',
    stats: '<path d="M4.5 20.5V13l2-3 2 3v7.5z" fill="currentColor" fill-opacity=".25"/><path d="M10 20.5V7l2-4 2 4v13.5z" fill="currentColor" fill-opacity=".25"/><path d="M15.5 20.5v-9l2-3 2 3v9z" fill="currentColor" fill-opacity=".25"/><path d="M3 21.5h18"/>',
    hist: '<path d="M7 3h10M7 21h10M8 3v3c0 3.2 4 4.6 4 6s-4 2.8-4 6v3M16 3v3c0 3.2-4 4.6-4 6s4 2.8 4 6v3"/><path d="M9.6 19.4c.6-1.5 2.4-2.1 2.4-2.1s1.8.6 2.4 2.1z" fill="currentColor"/>',
    x2: '<path d="M2.8 7.5l7.6 9.5M10.4 7.5L2.8 17" stroke-width="2.2"/><path d="M13.6 10c0-2.4 1.5-3.5 3.5-3.5s3.4 1.2 3.4 3c0 1.6-1.3 2.6-3.2 4.3l-3.7 3.2h7"/>',
    gear: '<path d="' + gearPath(12, 12, 8, 9.6, 7.2) + '"/><circle cx="12" cy="12" r="3.1"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.2"/><path d="M15.2 15.2L21 21"/>',
    csv: '<path d="M12 3v12M7.4 10.6L12 15.2l4.6-4.6M4 17.5V21h16v-3.5"/>',
    back: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    menu: '<path d="M4 7h16M4 12h10M4 17h16"/>',
    spark: '<path d="M12 2.5l2.3 7.2L21.5 12l-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3z" fill="currentColor" fill-opacity=".3"/>',
    stop: '<path d="M6.5 6.5h11v11h-11z" fill="currentColor" fill-opacity=".3"/><path d="M4 12h2.5M17.5 12H20"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    crown: '<path d="M3 8l4.2 4L12 4.5 16.8 12 21 8l-2 11H5z" fill="currentColor" fill-opacity=".25"/>',
    orbit: '<ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-28 12 12)"/><circle cx="12" cy="12" r="2.6" fill="currentColor" fill-opacity=".4"/>',
    check: '<path d="M5 12.5l4.6 4.6L19 7.4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    user: '<circle cx="12" cy="8.5" r="3.6"/><path d="M4.5 20c.8-4 3.9-6 7.5-6s6.7 2 7.5 6"/>',
    gemi: '<path d="M6.5 4h11l4 5.5L12 21 2.5 9.5z" fill="currentColor" fill-opacity=".2"/><path d="M2.5 9.5h19M9.5 4L8 9.5 12 21l4-11.5L14.5 4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    live: '<circle cx="12" cy="12" r="2.4" fill="currentColor" fill-opacity=".4"/><path d="M7.6 7.6a6.2 6.2 0 0 0 0 8.8M16.4 7.6a6.2 6.2 0 0 1 0 8.8M4.6 4.6a10.4 10.4 0 0 0 0 14.8M19.4 4.6a10.4 10.4 0 0 1 0 14.8"/>',
    rules: '<path d="M4 6.5h9M4 12h16M4 17.5h6"/><circle cx="16.5" cy="6.5" r="2.2" fill="currentColor" fill-opacity=".3"/><circle cx="14" cy="17.5" r="2.2" fill="currentColor" fill-opacity=".3"/>',
    bolt: '<path d="M13.5 2.5L5 13.5h6l-1.5 8L19 9.8h-6.3z" fill="currentColor" fill-opacity=".25"/>',
    flag: '<path d="M5.5 21V3.5M5.5 4.5h12l-2.6 4 2.6 4h-12" fill="currentColor" fill-opacity=".22"/>',
    trophy: '<path d="M8 3.5h8v5.5a4 4 0 0 1-8 0z" fill="currentColor" fill-opacity=".25"/><path d="M8 5H4.5v2a3.5 3.5 0 0 0 3.7 3.5M16 5h3.5v2a3.5 3.5 0 0 1-3.7 3.5M12 13v4.5M8.5 20.5h7M9.5 17.5h5"/>',
    users: '<circle cx="9" cy="8.5" r="3.4"/><path d="M2.8 20c.7-3.7 3.2-5.6 6.2-5.6s5.5 1.9 6.2 5.6"/><path d="M16 5.4a3.2 3.2 0 0 1 0 6.2M18 14.8c2 .6 3.3 2.3 3.7 5.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7M10 10.5v6M14 10.5v6"/>',
    pause: '<path d="M8.5 5v14M15.5 5v14" stroke-width="2.4"/>',
    play: '<path d="M7 4.5l12 7.5-12 7.5z" fill="currentColor" fill-opacity=".25"/>',
    gift: '<path d="M4.5 10h15v10h-15zM3.5 7h17v3h-17zM12 7v13"/><path d="M12 7c-1-3-4.5-3.6-4.5-1.6S10 7 12 7zM12 7c1-3 4.5-3.6 4.5-1.6S14 7 12 7z"/>',
    chev: '<path d="M6 9l6 6 6-6"/>'
  };
  Object.keys(ic).forEach(function (k) {
    sym += '<symbol id="i-' + k + '" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + ic[k] + '</g></symbol>';
  });
  return grad + sym;
}

