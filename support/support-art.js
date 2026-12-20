/* مشاهد الدعم الشبه ثلاثية الأبعاد (SVG مبني بالكود) — من تصميم index_29 المعتمد دون تغيير؛ لا صور مضمّنة. */
(function () {
'use strict';

/* ===== iso helpers: مشاهد شبه ثلاثية الأبعاد مبنية بالكود ===== */
const ISO = (() => {
  const C = .866, S = .5;
  const hex2rgb = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const rgb2hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A.map((v, i) => v + (B[i] - v) * t)); };
  const shades = base => ({ top: mix(base, '#ffffff', .22), left: base, right: mix(base, '#05020d', .42), edge: mix(base, '#ffffff', .6) });
  function ctx(o) {
    const u = o.u, ox = o.x, oy = o.y;
    const P = (x, y, z) => [ox + (x - y) * C * u, oy + (x + y) * S * u - z * u];
    const pts = arr => arr.map(p => p.map(n => +n.toFixed(1)).join(',')).join(' ');
    const poly = (arr, fill, extra = '') => `<polygon points="${pts(arr)}" fill="${fill}" ${extra}/>`;
    /* صندوق: ثلاثة أوجه ظاهرة + حواف مضيئة */
    function box(x, y, z, w, d, h, base, opt = {}) {
      const c = opt.shades || shades(base), cls = opt.cls ? ` class="${opt.cls}"` : '';
      const top = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
      const lf = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)];
      const rt = [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)];
      const sw = opt.edge === false ? '' : `stroke="${c.edge}" stroke-opacity="${opt.eo ?? .35}" stroke-width="1" stroke-linejoin="round"`;
      return `<g${cls}>${poly(lf, opt.gl || c.left, sw)}${poly(rt, opt.gr || c.right, sw)}${poly(top, opt.gt || c.top, sw)}</g>`;
    }
    /* لوحة مسطحة على الوجه الأيسر (+y) أو الأيمن (+x) أو العلوي */
    function face(side, x, y, z, a, b, fill, extra = '') {
      let q;
      if (side === 'L') q = [P(x, y, z), P(x + a, y, z), P(x + a, y, z + b), P(x, y, z + b)];
      else if (side === 'R') q = [P(x, y, z), P(x, y + a, z), P(x, y + a, z + b), P(x, y, z + b)];
      else q = [P(x, y, z), P(x + a, y, z), P(x + a, y + b, z), P(x, y + b, z)];
      return poly(q, fill, extra);
    }
    return { P, pts, poly, box, face, u };
  }
  return { ctx, mix, shades };
})();

/* ===== المشاهد: Hero + مشاهد أنواع الدعم + الحالات الفارغة ===== */
const LOGO = '/assets/branding/icon-96.png';
const COL = { problem: '#FB7185', idea: '#22D3EE', ask: '#F472B6', v: '#7C3AED', v2: '#A78BFF', v3: '#C4B0FF', ok: '#34D399', gold: '#FFC53D' };

/* الشخصية: لاعب أصلي بأسلوب أوجه مسطحة (2.5D) — يواجه اليسار، يمدّ قطعة نحو التركيب */
function playerSVG(opt = {}) {
  const armCls = opt.arm || 'pl-arm';
  return `
  <g class="player" transform="translate(0,0)">
    <ellipse cx="0" cy="4" rx="42" ry="11" fill="#05020d" opacity=".55"/>
    <!-- الساقان -->
    <g>
      <polygon points="-22,-86 -4,-86 -6,-14 -26,-14" fill="#1d1640"/>
      <polygon points="-4,-86 16,-86 20,-14 -6,-14" fill="#2a2058"/>
      <polygon points="-30,-14 -6,-14 -4,0 -38,0" fill="#e9e4ff"/>
      <polygon points="-30,-14 -6,-14 -8,-8 -33,-8" fill="#22D3EE"/>
      <polygon points="-6,-14 20,-14 26,0 -4,0" fill="#cfc6f5"/>
      <polygon points="-6,-14 20,-14 22,-8 -5,-8" fill="#1aa7c0"/>
    </g>
    <!-- الذراع الخلفية -->
    <polygon points="16,-150 30,-146 34,-100 22,-96" fill="#3a1a96"/>
    <!-- الجذع: هودي -->
    <polygon points="-26,-158 22,-160 30,-84 -30,-84" fill="#5b2fd0"/>
    <polygon points="-26,-158 -6,-159 -8,-84 -30,-84" fill="#7a4bf0"/>
    <polygon points="22,-160 30,-84 10,-84 6,-159" fill="#4a22b2"/>
    <polygon points="-30,-96 30,-96 30,-84 -30,-84" fill="#3a1a96"/>
    <polygon points="-8,-134 6,-134 6,-100 -8,-100" fill="#34D399" opacity=".0"/>
    <polygon points="-17,-132 11,-132 11,-124 -17,-124" fill="#3a1a96" opacity=".55"/>
    <!-- خيط الهودي -->
    <polygon points="-12,-158 -9,-158 -9,-132 -12,-132" fill="#e9e4ff" opacity=".7"/>
    <!-- القلنسوة -->
    <polygon points="-24,-160 18,-163 22,-146 -26,-146" fill="#4a22b2"/>
    <!-- الرقبة -->
    <polygon points="-12,-168 8,-168 8,-158 -12,-158" fill="#c88b66"/>
    <!-- الرأس -->
    <g class="pl-head">
      <polygon points="-26,-206 14,-212 22,-196 20,-172 -8,-166 -24,-174" fill="#e0a37b"/>
      <polygon points="-26,-206 -6,-209 -10,-168 -24,-174" fill="#efb893"/>
      <!-- الشعر -->
      <polygon points="-28,-208 16,-216 24,-200 22,-192 8,-200 -12,-196 -26,-190" fill="#1a1240"/>
      <polygon points="-28,-208 -6,-214 -10,-200 -26,-190" fill="#2d1f6b"/>
      <!-- النظارة / عينان -->
      <polygon points="-26,-190 -8,-190 -8,-181 -26,-181" fill="#22D3EE"/>
      <polygon points="-26,-190 -17,-190 -17,-181 -26,-181" fill="#a5f3fc"/>
      <polygon points="-26,-174 -14,-174 -14,-172 -26,-174" fill="#a8603f"/>
      <!-- السماعة -->
      <path d="M-24,-208 Q-4,-230 18,-208" fill="none" stroke="#0d0620" stroke-width="5" stroke-linecap="round"/>
      <path d="M-24,-208 Q-4,-230 18,-208" fill="none" stroke="#A78BFF" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>
      <polygon points="6,-198 20,-200 22,-180 8,-178" fill="#0d0620"/>
      <polygon points="9,-195 17,-196 18,-184 10,-183" fill="#7C3AED"/>
      <path d="M-22,-181 Q-30,-178 -30,-170" fill="none" stroke="#0d0620" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="-30" cy="-169" r="3" fill="#22D3EE"/>
    </g>
    <!-- الذراع الأمامية الممدودة -->
    <g class="${armCls}">
      <polygon points="-24,-152 -12,-156 -66,-130 -70,-118" fill="#7a4bf0"/>
      <polygon points="-12,-156 -6,-148 -62,-112 -70,-118" fill="#5b2fd0"/>
      <polygon points="-70,-118 -62,-112 -76,-106 -80,-114" fill="#e0a37b"/>
    </g>
  </g>`;
}

/* ===== مشهد Hero: ورشة بناء احسمها ===== */
function heroScene() {
  const o = { u: 38, x: 330, y: 168 }, I = ISO.ctx(o), P = I.P;
  const plat = { top: '#1c1038', left: '#150a2c', right: '#0d0620', edge: '#A78BFF' };
  let grid = '';
  for (let i = 1; i < 8; i++) {
    const a = P(i, 0, 0), b = P(i, 8, 0), c = P(0, i, 0), d = P(8, i, 0);
    grid += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/><line x1="${c[0]}" y1="${c[1]}" x2="${d[0]}" y2="${d[1]}"/>`;
  }
  const slot = (x, y, w, d, cls = '') => `<g class="${cls}">${I.face('T', x, y, 0.01, w, d, '#0a0418', 'stroke="#A78BFF" stroke-opacity=".5" stroke-dasharray="4 4"')}</g>`;
  const cubeShades = { top: '#a98aff', left: '#6d34e6', right: '#3f1a8c', edge: '#d8ccff' };
  /* قاعدة + نواة */
  const base = I.box(3, 3, 0, 2.8, 2.8, .55, '#2a1c4c', { shades: { top: '#33235f', left: '#241547', right: '#160b30', edge: '#A78BFF' } });
  const core = I.box(3.5, 3.5, .55, 1.8, 1.8, 1.6, '#7C3AED', { shades: cubeShades, eo: .5 });
  /* نوافذ النواة 2×2 (الوجه الأيسر y=5.3) */
  const win = (i, j) => `<g class="win w${i}${j}">${I.face('L', 3.5 + .22 + i * .72, 5.3, .55 + .2 + j * .68, .56, .5, '#efe9ff')}</g>`;
  const wins = win(0, 1) + win(1, 1) + win(0, 0) + win(1, 0);
  /* لوحات تتجمع على الوجه الأيمن (x=5.3) */
  const rp = (k, y0, z0, w, h, fill) => `<g class="plate p${k}">${I.face('R', 5.3, y0, z0, w, h, fill, 'stroke="#fff" stroke-opacity=".5"')}</g>`;
  const plates = rp(1, 3.62, .72, .7, .62, '#c9b6ff') + rp(2, 4.42, .72, .7, .62, '#a78bff') + rp(3, 3.62, 1.44, .7, .62, '#a78bff');
  /* لوحة طائرة يحملها اللاعب */
  const carried = `<g class="plate carried">${I.face('R', 5.3, 4.42, 1.44, .7, .62, '#fff', 'stroke="#fff"')}</g>`;
  /* شاشة صغيرة (إشارة تواصل) */
  const mx = 0.5, my = 2.5;
  const mon = I.box(mx, my, 0, .7, .7, .3, '#2a1c4c', { shades: { top: '#3a2970', left: '#2a1c4c', right: '#160b30', edge: '#A78BFF' } })
    + I.box(mx + .25, my + .25, .3, .2, .2, .9, '#1d1240', { eo: .2 })
    + I.box(mx - .25, my + .1, 1.2, 1.2, .3, .9, '#2a1c4c', { shades: { top: '#3a2970', left: '#1d1240', right: '#0d0620', edge: '#A78BFF' }, eo: .55 })
    + I.face('L', mx - .17, my + .4, 1.28, 1.04, .74, '#080314', 'stroke="#22D3EE" stroke-opacity=".6"');
  const sp = P(mx + .35, my + .4, 1.65);
  const monIcon = `<g class="sigmon" transform="translate(${sp[0]},${sp[1]}) skewY(30) scale(.9)">
      <circle cx="-9" cy="6" r="3.2" fill="#22D3EE"/>
      <path class="s1" d="M-2,0 a9,9 0 0 1 0,12" fill="none" stroke="#22D3EE" stroke-width="2.4" stroke-linecap="round"/>
      <path class="s2" d="M3,-5 a16,16 0 0 1 0,22" fill="none" stroke="#22D3EE" stroke-width="2.4" stroke-linecap="round"/>
      <path class="s3" d="M8,-10 a22,22 0 0 1 0,32" fill="none" stroke="#22D3EE" stroke-width="2.4" stroke-linecap="round"/></g>`;
  /* لوح متضرر على الأرض (إصلاح) */
  const broken = `<g class="broken">${I.box(1.2, 5.6, 0, 1.5, 1.5, .26, '#FB7185', { shades: { top: '#fda4af', left: '#e11d48', right: '#9f1239', edge: '#fff1f2' }, eo: .4 })}
    <polyline class="crack" points="${[P(1.5, 6.0, .26), P(2.0, 6.3, .26), P(1.9, 6.7, .26), P(2.45, 6.9, .26)].map(p => p.join(',')).join(' ')}" fill="none" stroke="#0b0518" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const brokenSlot = slot(1.2, 5.6, 1.5, 1.5, 'tileslot');
  /* مسارات الإشارة */
  const path = [P(mx + .25, my + .75, .02), P(1.4, 4.2, .02), P(2.6, 5.5, .02), P(3.6, 5.6, .02)];
  const pathD = 'M' + path.map(p => p.join(',')).join(' L');
  /* خلفية: حلقات */
  const ringC = P(4.4, 4.4, 1.4);
  const rings = [250, 330, 410].map((r, i) => `<ellipse cx="${ringC[0]}" cy="${ringC[1] + 40}" rx="${r}" ry="${r * .5}" fill="none" stroke="#A78BFF" stroke-opacity="${.16 - i * .04}" stroke-dasharray="${i ? '2 10' : 'none'}"/>`).join('');
  const orbit = `<ellipse class="orbit" cx="${ringC[0]}" cy="${ringC[1] - 20}" rx="150" ry="58" fill="none" stroke="#C4B0FF" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="3 7"/>`;
  /* مكعبات صغيرة معلقة */
  const mini = (x, y, z, c, cls) => I.box(x, y, z, .42, .42, .42, c, { cls });
  const floaters = mini(7.2, 5.4, 2.6, '#7C3AED', 'fl f1') + mini(.2, 2.6, 3.0, '#22D3EE', 'fl f2') + mini(6.6, 6.6, 1.4, '#C4B0FF', 'fl f3');
  const logoPos = P(4.4, 4.4, 3.9);
  return `
<svg class="hero-svg" viewBox="0 0 660 580" role="img" aria-label="لاعب يبني شعار احسمها بتجميع قطع هندسية" preserveAspectRatio="xMidYMid meet">
  <defs>
    <radialGradient id="hg-floor" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7C3AED" stop-opacity=".55"/><stop offset="1" stop-color="#7C3AED" stop-opacity="0"/></radialGradient>
    <radialGradient id="hg-beam" cx="50%" cy="100%" r="80%"><stop offset="0" stop-color="#C4B0FF" stop-opacity=".5"/><stop offset="1" stop-color="#C4B0FF" stop-opacity="0"/></radialGradient>
    <linearGradient id="hg-path" x1="0" x2="1"><stop offset="0" stop-color="#22D3EE"/><stop offset="1" stop-color="#A78BFF"/></linearGradient>
  </defs>
  <g class="L" data-d=".15">${rings}</g>
  <ellipse cx="330" cy="470" rx="290" ry="86" fill="url(#hg-floor)" class="L" data-d=".3"/>
  <g class="L" data-d=".5">
    ${I.box(0, 0, -.8, 8, 8, .8, '#1c1038', { shades: plat, eo: .55 })}
    <g stroke="#C4B0FF" stroke-opacity=".08" stroke-width="1">${grid}</g>
    ${brokenSlot}
    ${slot(6.2, 5.9, 1.2, 1.2)}
    <path class="trace" d="${pathD}" fill="none" stroke="url(#hg-path)" stroke-width="2" stroke-opacity=".7" stroke-dasharray="3 7" stroke-linecap="round"/>
    <circle class="pkt" r="4" fill="#22D3EE"><animateMotion dur="3.6s" repeatCount="indefinite" path="${pathD}"/></circle>
  </g>
  <g class="L" data-d=".55">${mon}${monIcon}${broken}</g>
  <g class="L" data-d=".7">
    ${base}${core}${wins}${plates}
    <polygon class="beam" points="${[P(3.9, 3.9, 2.1), P(4.9, 3.9, 2.1), P(4.4, 4.4, 4.2)].map(p => p.join(',')).join(' ')}" fill="url(#hg-beam)" opacity="0"/>
  </g>
  <g class="L logo" data-d="1">
    ${orbit}
    <image href="${LOGO}" x="${logoPos[0] - 66}" y="${logoPos[1] - 66}" width="132" height="132" class="logoimg"/>
  </g>
  <g class="L" data-d=".9"><g transform="translate(${P(7.4, 2.6, 0).join(',')})">${playerSVG()}</g></g>
  <g class="L" data-d="1.15">${carried}${floaters}</g>
</svg>`;
}

/* ===== مشاهد الأنواع الثلاثة (بطاقات + جانب النموذج + مشهد النجاح) ===== */
const BIGO = { u: 50, x: 300, y: 70 }, SMALLO = { u: 30, x: 160, y: 38 };
function focalPoint(type) {
  const P = ISO.ctx(BIGO).P;
  return type === 'problem' ? P(3.45, 3.25, .3) : type === 'idea' ? P(2.5, 2.5, 1) : P(4.15, 1.15, 1.9);
}
function typeScene(type, big) {
  const o = big ? BIGO : SMALLO, I = ISO.ctx(o), P = I.P;
  const W = big ? 600 : 320, H = big ? 480 : 230;
  const plat = { top: '#1a0f33', left: '#130a27', right: '#0b0519', edge: '#A78BFF' };
  const n = big ? 6 : 5;
  let grid = '';
  for (let i = 1; i < n; i++) { const a = P(i, 0, 0), b = P(i, n, 0), c = P(0, i, 0), d = P(n, i, 0); grid += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/><line x1="${c[0]}" y1="${c[1]}" x2="${d[0]}" y2="${d[1]}"/>`; }
  const baseP = `${I.box(0, 0, -.6, n, n, .6, '#1a0f33', { shades: plat, eo: .45 })}<g stroke="#C4B0FF" stroke-opacity=".08">${grid}</g>`;
  let inner = '', qvars = '';
  if (type === 'problem') {
    const s = n / 5;
    const tile = (x, y, z, cls) => `<g class="${cls}">${I.box(x, y, z, 1.7, 1.7, .3, '#FB7185', { shades: { top: '#fda4af', left: '#e11d48', right: '#9f1239', edge: '#fff1f2' }, eo: .5 })}</g>`;
    const cr = [[.3, .4], [.7, .9], [.55, 1.25], [1.05, 1.45], [1.3, 1.6]].map(([a, b]) => P(a, b, .3)); /* تشقق نسبي */
    inner = `
      <g class="slotg">${I.face('T', 2.6, 2.4, .01, 1.7, 1.7, '#07030f', 'stroke="#A78BFF" stroke-opacity=".6" stroke-dasharray="4 4"')}</g>
      <g class="rail" stroke="#A78BFF" stroke-opacity=".25" stroke-width="2" fill="none"><path d="M${P(.6, 3.25, .02)} L${P(2.6, 3.25, .02)}" stroke-dasharray="3 6"/></g>
      <g class="tile t-move">
        ${tile(.5, 2.4, .0, 'tile-in')}
        <g class="cracks" transform="translate(${P(.5, 2.4, 0)[0] - P(0, 0, 0)[0]},${P(.5, 2.4, 0)[1] - P(0, 0, 0)[1]})">
          <polyline class="crk" points="${cr.map(p => p.join(',')).join(' ')}" fill="none" stroke="#0b0518" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
        </g>
        <g class="sheen"><polygon points="${[P(.5, 2.4, .3), P(2.2, 2.4, .3), P(2.2, 4.1, .3), P(.5, 4.1, .3)].map(p => p.join(',')).join(' ')}" fill="url(#sh-${big ? 'b' : 's'}-p)"/></g>
      </g>
      <g class="flash"><ellipse cx="${P(3.45, 3.25, .3)[0]}" cy="${P(3.45, 3.25, .3)[1]}" rx="80" ry="40" fill="none" stroke="#34D399" stroke-width="3"/></g>
      <g class="spark">${[0, 1, 2, 3].map(i => `<rect x="${P(3.45, 3.25, .5)[0] - 3}" y="${P(3.45, 3.25, .5)[1] - 3}" width="6" height="6" fill="#34D399" class="sp sp${i}"/>`).join('')}</g>`;
  } else if (type === 'idea') {
    const cb = (x, y, z, c, cls) => `<g class="${cls}">${I.box(x, y, z, 1, 1, 1, c, { eo: .5 })}</g>`;
    inner = `
      <g class="blue">${I.face('T', 2.0, 2.0, .01, 1, 1, 'none', 'stroke="#22D3EE" stroke-opacity=".55" stroke-dasharray="3 4"')}${I.face('T', 3.0, 2.0, .01, 1, 1, 'none', 'stroke="#22D3EE" stroke-opacity=".55" stroke-dasharray="3 4"')}${I.face('T', 2.0, 3.0, .01, 1, 1, 'none', 'stroke="#22D3EE" stroke-opacity=".55" stroke-dasharray="3 4"')}</g>
      ${cb(2.0, 3.0, 0, '#0891b2', 'c c3')}
      ${cb(3.0, 2.0, 0, '#06b6d4', 'c c2')}
      ${cb(2.0, 2.0, 0, '#22D3EE', 'c c1')}
      ${cb(2.0, 2.0, 1, '#7C3AED', 'c c4')}
      <g class="flash"><ellipse cx="${P(2.5, 2.5, 2)[0]}" cy="${P(2.5, 2.5, 2)[1]}" rx="64" ry="32" fill="none" stroke="#22D3EE" stroke-width="3"/></g>`;
  } else {
    const nodeA = I.box(.6, 2.6, 0, 1.1, 1.1, .5, '#be185d', { shades: { top: '#f9a8d4', left: '#db2777', right: '#831843', edge: '#fff' }, eo: .5 })
      + I.box(.85, 2.85, .5, .6, .6, .9, '#f472b6', { shades: { top: '#fbcfe8', left: '#ec4899', right: '#9d174d', edge: '#fff' } });
    const nodeB = I.box(3.6, .6, 0, 1.1, 1.1, .5, '#4c1d95', { shades: { top: '#a78bfa', left: '#6d28d9', right: '#2e1065', edge: '#fff' }, eo: .5 })
      + I.box(3.85, .85, .5, .6, .6, 1.2, '#7C3AED', { shades: { top: '#c4b0ff', left: '#7C3AED', right: '#3f1a8c', edge: '#fff' } });
    const a = P(1.15, 3.15, .02), m1 = P(1.15, 1.15, .02), b = P(4.15, 1.15, .02);
    const dpath = `M${a[0]},${a[1]} L${m1[0]},${m1[1]} L${b[0]},${b[1]}`;
    const top = P(4.15, 1.15, 1.9);
    qvars = `;--ax:${a[0].toFixed(1)};--ay:${a[1].toFixed(1)};--mx:${m1[0].toFixed(1)};--my:${m1[1].toFixed(1)};--bx:${b[0].toFixed(1)};--by:${b[1].toFixed(1)}`;
    inner = `
      <path class="wire" d="${dpath}" fill="none" stroke="#F472B6" stroke-opacity=".5" stroke-width="2" stroke-dasharray="3 7" stroke-linecap="round"/>
      ${nodeA}${nodeB}
      <circle class="lamp" cx="${top[0]}" cy="${top[1]}" r="6" fill="#4c1d95"/>
      <g class="rip"><ellipse cx="${top[0]}" cy="${top[1] + 6}" rx="26" ry="13" fill="none" stroke="#FFC53D" stroke-width="2.4" class="r1"/><ellipse cx="${top[0]}" cy="${top[1] + 6}" rx="26" ry="13" fill="none" stroke="#FFC53D" stroke-width="2.4" class="r2"/></g>
      <g class="packet"><g transform="translate(-9,-9)"><rect width="18" height="14" rx="3" fill="#FFC53D"/><path d="M1,2 L9,9 L17,2" stroke="#7a4b00" stroke-width="1.6" fill="none"/></g></g>`;
  }
  const id = big ? 'b' : 's';
  const u = o.u, vars = `--k:${(u / 34).toFixed(3)};--dx:${(2.1 * .866 * u).toFixed(1)}px;--dy:${(2.1 * .5 * u).toFixed(1)}px` + (type === 'ask' ? qvars : '');
  return `<svg class="ts ts-${type}" style="${vars}" viewBox="0 0 ${W} ${H}" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
    <defs><linearGradient id="sh-${id}-p" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <ellipse cx="${W / 2}" cy="${o.y + n * o.u + 8}" rx="${n * .866 * o.u * 1.08}" ry="${n * .866 * o.u * .3}" fill="${type === 'problem' ? COL.problem : type === 'idea' ? COL.idea : COL.ask}" opacity=".14"/>
    ${baseP}${inner}</svg>`;
}

/* ===== حالات فارغة ===== */
function stateScene(kind) {
  const o = { u: 26, x: 140, y: 44 }, I = ISO.ctx(o), P = I.P;
  const plat = { top: '#1a0f33', left: '#130a27', right: '#0b0519', edge: '#A78BFF' };
  const base = `${I.box(0, 0, -.5, 5, 5, .5, '#1a0f33', { shades: plat, eo: .4 })}`;
  let inner = '';
  if (kind === 'empty') {
    const c = P(2.5, 2.5, .6);
    inner = `${I.box(1.2, 1.2, 0, 2.6, 2.6, .5, '#2a1c4c', { shades: { top: '#33235f', left: '#241547', right: '#160b30', edge: '#A78BFF' } })}
      ${I.face('T', 1.5, 1.5, .5, 2.0, 2.0, '#0a0418', 'stroke="#A78BFF" stroke-opacity=".5" stroke-dasharray="3 4"')}
      <g class="tkn">${I.box(1.9, 1.9, .8, 1.2, 1.2, .16, '#7C3AED', { shades: { top: '#c4b0ff', left: '#7C3AED', right: '#3f1a8c', edge: '#fff' }, eo: .5 })}</g>`;
  } else if (kind === 'wait') {
    const a = P(1, 3.5, .02), b = P(4, 1, .02);
    inner = `${I.box(.4, 3, 0, 1.2, 1.2, .8, '#4c1d95', { shades: { top: '#a78bfa', left: '#6d28d9', right: '#2e1065', edge: '#fff' } })}${I.box(3.4, .4, 0, 1.2, 1.2, .8, '#4c1d95', { shades: { top: '#a78bfa', left: '#6d28d9', right: '#2e1065', edge: '#fff' } })}
      <path d="M${a} L${P(1, 1, .02)} L${b}" fill="none" stroke="#A78BFF" stroke-opacity=".5" stroke-dasharray="3 8" stroke-width="2"/>
      <circle class="bob" r="5" fill="#C4B0FF"><animateMotion dur="4.5s" repeatCount="indefinite" path="M${a} L${P(1, 1, .02)} L${b}"/></circle>`;
  } else if (kind === 'error') {
    const a = P(1, 3.5, .02), m = P(1, 1, .02), b = P(4, 1, .02);
    inner = `${I.box(.4, 3, 0, 1.2, 1.2, .8, '#3b1a2a', { shades: { top: '#fda4af', left: '#9f1239', right: '#4c0519', edge: '#fff' }, eo: .4 })}${I.box(3.4, .4, 0, 1.2, 1.2, .8, '#2e1065', { shades: { top: '#a78bfa', left: '#4c1d95', right: '#1e0a47', edge: '#fff' }, eo: .3 })}
      <path d="M${a} L${P(1, 2.2, .02)}" stroke="#FB7185" stroke-width="2" stroke-dasharray="3 6" fill="none"/>
      <path d="M${P(1, 1.5, .02)} L${m} L${b}" stroke="#A78BFF" stroke-opacity=".4" stroke-width="2" stroke-dasharray="3 6" fill="none"/>
      <g stroke="#FB7185" stroke-width="3" stroke-linecap="round" transform="translate(${P(1, 1.85, .3)})"><line x1="-7" y1="-7" x2="7" y2="7"/><line x1="7" y1="-7" x2="-7" y2="7"/></g>`;
  } else {
    inner = `${I.box(1.2, 1.5, 0, 2.6, 2, .9, '#2a1c4c', { shades: { top: '#33235f', left: '#241547', right: '#160b30', edge: '#A78BFF' } })}
      ${I.box(1.9, 2, .9, 1.2, 1, .1, '#7C3AED', { shades: { top: '#c4b0ff', left: '#7C3AED', right: '#3f1a8c', edge: '#fff' } })}
      <g transform="translate(${P(2.5, 2.5, 1.5)})"><rect x="-11" y="-6" width="22" height="16" rx="3" fill="#C4B0FF"/><path d="M-6,-6 v-5 a6,6 0 0 1 12,0 v5" fill="none" stroke="#C4B0FF" stroke-width="3"/><circle cy="2" r="2.5" fill="#1a0f33"/></g>`;
  }
  return `<svg class="ss ss-${kind}" viewBox="0 0 280 190" aria-hidden="true">${base}${inner}</svg>`;
}


window.EhsSupportArt = { ISO: ISO, heroScene: heroScene, typeScene: typeScene, stateScene: stateScene, focalPoint: focalPoint, LOGO: LOGO };
})();
