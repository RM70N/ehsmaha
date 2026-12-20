
/* الصفحة الرئيسية — منطق اللوبي (Vanilla). يرسم الشبكة من سجل البطاقات أعلاه. */
(function () {
'use strict';
/* ---------- رسوم الألعاب (SVG) وبيانات الأوامر ---------- */
const C = { k:'#05020c', s1:'#1c1234', s2:'#2a1b4d', s3:'#3b2870', V:'#7C3AED', A:'#A78BFF', L:'#C4B0FF', T:'#EDE9FF', D:'#4C1D95',
  green:'#34D399', orange:'#F59E0B', gray:'#4b5563', red:'#ef4444' };
const CATEGORIES = [
  { id:'chat',  name:'شات جماعي', hue:'#22D3EE' },
  { id:'teams', name:'فرق',        hue:'#EC4899' },
  { id:'luck',  name:'حظ وإقصاء',  hue:'#F59E0B' },
  { id:'guess', name:'تخمين',      hue:'#A78BFF' },
  { id:'3d',    name:'ثلاثية الأبعاد', hue:'#FF5A1F' },
];
const HUE = Object.fromEntries(CATEGORIES.map(c => [c.id, c.hue]));

const mv = (dx = 0, dy = 0, rot = 0, sc = 0, origin) =>
  `style="transform:translate(calc(var(--hv,0)*${dx}px),calc(var(--hv,0)*${dy}px)) rotate(calc(var(--hv,0)*${rot}deg)) scale(calc(1 + var(--hv,0)*${sc}));` +
  (origin ? `transform-box:view-box;transform-origin:${origin};` : 'transform-box:fill-box;transform-origin:center;') +
  `transition:transform .6s cubic-bezier(.2,.8,.2,1)"`;
const sh = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${Math.max(4, rx * .11)}" fill="${C.k}" opacity=".6"/>`;
const tx = (x, y, s, size = 14, fill = C.T, w = 800) =>
  `<text x="${x}" y="${y}" font-family="Cairo,Tajawal,sans-serif" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="middle" dominant-baseline="central" direction="rtl">${s}</text>`;
const bubble = (x, y, w, s, fill = C.s2, col = C.T) =>
  `<g><rect x="${x}" y="${y}" width="${w}" height="24" rx="12" fill="${fill}" stroke="${C.s3}"/>${tx(x + w / 2, y + 12.5, s, 12, col, 700)}</g>`;
const wrap = inner => `<svg viewBox="0 0 320 200" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;

function wheel(cx, cy, r, n, fills) {
  let p = '';
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    p += `<path d="M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${fills[i % fills.length]}" stroke="${C.s1}" stroke-width="2"/>`;
    const am = (a0 + a1) / 2;
    p += `<circle cx="${(cx + r * .68 * Math.cos(am)).toFixed(1)}" cy="${(cy + r * .68 * Math.sin(am)).toFixed(1)}" r="4" fill="${C.T}" opacity=".55"/>`;
  }
  return p;
}
const car = (x, y, col, extra = '') => `<g transform="translate(${x} ${y})" ${extra}><rect x="-24" y="-8" width="48" height="16" rx="7" fill="${col}"/><rect x="-10" y="-17" width="24" height="11" rx="5" fill="${col}" opacity=".8"/><rect x="-7" y="-15" width="9" height="7" rx="2" fill="${C.s1}" opacity=".7"/><circle cx="-13" cy="8" r="5.5" fill="${C.s1}" stroke="${C.L}" stroke-width="1.5"/><circle cx="13" cy="8" r="5.5" fill="${C.s1}" stroke="${C.L}" stroke-width="1.5"/></g>`;
const avatar = (x, y, r, fill = C.L) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/><circle cx="${x}" cy="${y - r * .25}" r="${r * .38}" fill="${C.s1}" opacity=".55"/><path d="M${x - r * .62} ${y + r * .62} a${r * .62} ${r * .5} 0 0 1 ${r * 1.24} 0" fill="${C.s1}" opacity=".55"/></g>`;

const ART = {
  cannon: () => `<svg viewBox="0 0 320 200" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-label="مدفع سيرك يطلق شخصية في السماء">
      <defs>
        <linearGradient id="hcn-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b0f3d"/><stop offset=".55" stop-color="#5b1f6e"/><stop offset=".85" stop-color="#d4435a"/><stop offset="1" stop-color="#ff8a3d"/></linearGradient>
        <radialGradient id="hcn-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFD23F" stop-opacity=".55"/><stop offset="1" stop-color="#FFD23F" stop-opacity="0"/></radialGradient>
        <linearGradient id="hcn-cb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4d3d"/><stop offset="1" stop-color="#a3141f"/></linearGradient>
        <linearGradient id="hcn-gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#d98a0b"/></linearGradient>
        <clipPath id="hcn-hd"><circle cx="0" cy="0" r="9"/></clipPath>
      </defs>
      <rect width="320" height="200" fill="url(#hcn-sky)"/>
      <g fill="#fff" opacity=".7"><circle cx="30" cy="22" r="1"/><circle cx="92" cy="12" r="1.2"/><circle cx="150" cy="30" r=".8"/><circle cx="212" cy="16" r="1"/><circle cx="288" cy="34" r="1.2"/><circle cx="262" cy="10" r=".8"/></g>
      <circle cx="244" cy="120" r="62" fill="url(#hcn-glow)"/>
      <circle class="hcn-sun" cx="244" cy="124" r="26" fill="#FFD23F"/>
      <g class="hcn-cloud" opacity=".35" fill="#ffb3a0"><ellipse cx="40" cy="60" rx="26" ry="5"/><ellipse cx="58" cy="56" rx="16" ry="4"/></g>
      <path d="M0 150 L36 112 L52 112 L74 138 L104 124 L120 150Z" fill="#3b1250" opacity=".9"/>
      <path d="M170 150 L196 108 L224 108 L246 134 L276 118 L320 150Z" fill="#46163f"/>
      <path d="M0 168 Q80 156 160 164 T320 160 V200 H0Z" fill="#7a2338"/>
      <rect y="170" width="320" height="30" fill="#4a1630"/>
      <g stroke="#ffb98a" stroke-opacity=".35" stroke-width="1"><path d="M0 172H320"/></g>
      <!-- مسطرة المسافة -->
      <g font-family="Cairo" font-size="8" font-weight="800" fill="#ffd9b8" text-anchor="middle" opacity=".85">
        <g stroke="#ffb98a" stroke-width="1.5"><path d="M140 170v8M190 170v8M240 170v8M290 170v8"/></g>
        <text x="140" y="190">٤٠</text><text x="190" y="190">٨٠</text><text x="240" y="190">١٢٠</text><text x="290" y="190">١٦٠</text>
      </g>
      <!-- المسار -->
      <path id="hcn-arc" class="hcn-trail" d="M82 140 Q168 -6 262 164" fill="none" stroke="#FFD23F" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>
      <!-- المدفع -->
      <g class="hcn-recoil">
        <g class="hcn-barrel">
          <rect x="62" y="132" width="52" height="24" rx="6" fill="url(#hcn-cb)" transform="rotate(-34 78 150)"/>
          <rect x="98" y="116" width="10" height="30" rx="3" fill="url(#hcn-gd)" transform="rotate(-34 78 150)" opacity="0"/>
          <g transform="rotate(-34 78 150)"><rect x="104" y="130" width="9" height="28" rx="3" fill="url(#hcn-gd)"/><rect x="74" y="134" width="5" height="20" fill="#ffd23f" opacity=".8"/><rect x="88" y="134" width="5" height="20" fill="#ffd23f" opacity=".8"/></g>
        </g>
        <circle cx="76" cy="156" r="17" fill="#2a1233"/><circle cx="76" cy="156" r="14" fill="url(#hcn-gd)"/>
        <g stroke="#7a4a05" stroke-width="1.6"><path d="M76 143v26M63 156h26M67 147l18 18M85 147l-18 18"/></g><circle cx="76" cy="156" r="3.5" fill="#2a1233"/>
        <path d="M52 170 L100 170 L92 158 L60 158Z" fill="#a3141f"/>
      </g>
      <g class="hcn-puff"><circle cx="112" cy="116" r="11" fill="#ffe9c9"/><circle cx="124" cy="108" r="7" fill="#ffb98a"/><circle cx="104" cy="106" r="6" fill="#fff"/></g>
      <!-- المقذوف -->
      <g class="hcn-fly">
        <g>
          <animateMotion dur="5s" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;.42;.88;1" calcMode="linear" path="M82 140 Q168 -6 262 164"/>
          <g>
            <animateTransform attributeName="transform" type="rotate" values="0;0;720;720" keyTimes="0;.42;.88;1" dur="5s" repeatCount="indefinite"/>
            <rect x="-6" y="2" width="12" height="13" rx="4" fill="#34E0A1"/>
            <rect x="-5" y="12" width="4" height="7" rx="2" fill="#0D1229"/><rect x="1" y="12" width="4" height="7" rx="2" fill="#0D1229"/>
            <circle cx="0" cy="-5" r="10" fill="#FFD23F"/><circle cx="0" cy="-5" r="8" fill="#6f3bd6"/>
            <circle cx="0" cy="-8" r="3" fill="#f3d3b5"/><path d="M-6 0 q6-7 12 0 v3 h-12z" fill="#f3d3b5"/>
          </g>
        </g>
      </g>
      <g class="hcn-mark"><path d="M262 166 l0 -26" stroke="#FFD23F" stroke-width="2"/><path d="M262 140 l16 5 -16 6z" fill="#FF3B4E"/></g>
    </svg>`,
  cr: h => {
    let chk = ''; for (let i = 0; i < 14; i++) chk += `<rect x="${36 + (i % 2) * 8}" y="${40 + Math.floor(i / 2) * 8 * 2 / 2 + (i % 2 ? 0 : 0)}" width="8" height="8" fill="${(Math.floor(i / 2) + i) % 2 ? C.T : C.s2}"/>`;
    let col = ''; for (let r = 0; r < 15; r++) for (let c = 0; c < 2; c++) col += `<rect x="${36 + c * 8}" y="${38 + r * 8}" width="8" height="8" fill="${(r + c) % 2 ? C.T : C.s2}"/>`;
    return wrap(`${[62, 102, 142].map(y => `<line x1="56" y1="${y + 14}" x2="300" y2="${y + 14}" stroke="${C.s3}" stroke-width="2" stroke-dasharray="7 9"/>`).join('')}${col}
    ${sh(214, 80, 30)}${car(214, 66, C.s3)}${sh(178, 158, 30)}${car(178, 144, C.A)}
    <g ${mv(-22, 0)}>${sh(120, 120, 32)}<line x1="150" y1="98" x2="178" y2="98" stroke="${C.L}" stroke-width="2" stroke-linecap="round" opacity=".6"/><line x1="154" y1="110" x2="190" y2="110" stroke="${C.L}" stroke-width="2" stroke-linecap="round" opacity=".4"/>${car(120, 104, h)}</g>`);
  },
  ev: h => {
    const bars = [[232, 92, C.s3], [180, 60, C.s3], [128, 112, C.V], [76, 30, C.s2]];
    return wrap(`<line x1="44" y1="168" x2="280" y2="168" stroke="${C.s3}" stroke-width="2"/>${bars.map(([x, hh, f], i) => {
      const g = `<rect x="${x - 18}" y="${168 - hh}" width="36" height="${hh}" rx="6" fill="${f}" ${i === 3 ? 'opacity=".55"' : ''}/><rect x="${x - 18}" y="${168 - hh}" width="36" height="5" rx="2.5" fill="${C.L}" opacity="${i === 3 ? .2 : .55}"/>${avatar(x, 168 - hh - 18, 13, i === 3 ? C.s3 : C.L)}`;
      return i === 2 ? `<g ${mv(0, -8)}>${g}</g>` : g;
    }).join('')}<g stroke="${h}" stroke-width="4" stroke-linecap="round"><line x1="66" y1="96" x2="86" y2="116"/><line x1="86" y1="96" x2="66" y2="116"/></g>`);
  },
  main: () => {
    const word = ['م', 'د', 'ر', 'س', 'ة'], st = [C.green, C.gray, C.orange, C.green, C.gray];
    let r1 = '', r2 = '', r3 = '';
    for (let i = 0; i < 5; i++) {
      const x = 254 - i * 46;
      r1 += `<rect x="${x - 20}" y="34" width="40" height="40" rx="8" fill="${st[i]}"/>${tx(x, 55, word[i], 20, '#0b0518', 900)}`;
      r2 += `<rect x="${x - 20}" y="84" width="40" height="40" rx="8" fill="${C.s1}" stroke="${i === 0 ? C.A : C.s3}" stroke-width="2"/>${i === 0 ? tx(x, 105, 'م', 20, C.T, 900) : ''}`;
      r3 += `<rect x="${x - 20}" y="134" width="40" height="40" rx="8" fill="none" stroke="${C.s2}" stroke-width="2"/>`;
    }
    return wrap(`<g ${mv(0, -6)}>${r1}</g>${r2}${r3}`);
  },
  guessword: () => wrap(`${sh(160, 156, 86)}<rect x="84" y="46" width="152" height="96" rx="12" fill="${C.s2}" stroke="${C.s3}" stroke-width="2"/>
    <rect x="84" y="46" width="152" height="6" rx="3" fill="${C.L}" opacity=".35"/>
    ${[0, 1, 2, 3].map(i => `<rect x="${196 - i * 30}" y="86" width="22" height="22" rx="5" fill="${C.s3}"/>`).join('')}
    ${tx(160, 68, 'الكلمة السرية', 11, C.L, 700)}
    ${bubble(240, 30, 62, 'شجرة؟')}${bubble(16, 120, 56, 'بحر؟')}${bubble(16, 34, 66, 'جمل ✓', C.V)}
    <g ${mv(-34, -14)}><circle cx="214" cy="120" r="20" fill="${C.A}" fill-opacity=".14" stroke="${C.L}" stroke-width="5"/><line x1="228" y1="134" x2="246" y2="152" stroke="${C.L}" stroke-width="7" stroke-linecap="round"/></g>`),
  sniper: h => {
    let g = '';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
      const x = 52 + c * 28, y = 34 + r * 34, n = r * 8 + c + 1, out = [3, 9, 14, 20, 27].includes(n), tgt = n === 13;
      g += `<rect x="${x}" y="${y}" width="24" height="28" rx="5" fill="${tgt ? C.V : out ? C.k : C.s2}" stroke="${out ? C.s2 : C.s3}"/>`;
      g += out ? `<g stroke="${C.s3}" stroke-width="2"><line x1="${x + 7}" y1="${y + 9}" x2="${x + 17}" y2="${y + 19}"/><line x1="${x + 17}" y1="${y + 9}" x2="${x + 7}" y2="${y + 19}"/></g>` : tx(x + 12, y + 14.5, n.toLocaleString('ar-EG'), 10, tgt ? C.T : C.L, 700);
    }
    return wrap(`${g}<g ${mv(-28, 0)}><circle cx="192" cy="82" r="22" fill="none" stroke="${h}" stroke-width="2.5"/><circle cx="192" cy="82" r="3" fill="${h}"/><g stroke="${h}" stroke-width="2.5" stroke-linecap="round"><line x1="192" y1="52" x2="192" y2="66"/><line x1="192" y1="98" x2="192" y2="112"/><line x1="162" y1="82" x2="176" y2="82"/><line x1="208" y1="82" x2="222" y2="82"/></g></g>`);
  },
  battery: h => wrap(`${sh(158, 160, 100)}<rect x="40" y="82" width="16" height="34" rx="5" fill="${C.L}"/><rect x="56" y="58" width="200" height="82" rx="16" fill="${C.s1}" stroke="${C.L}" stroke-width="3"/>
    ${[0, 1, 2, 3].map(i => `<rect x="${222 - i * 44}" y="68" width="38" height="62" rx="8" fill="${i === 3 ? h : C.V}" ${i === 3 ? 'opacity=".9"' : ''}/>`).join('')}
    <rect x="90" y="68" width="38" height="62" rx="8" fill="${h}" style="opacity:calc(var(--hv,0));transition:opacity .5s"/>
    <path d="M168 70 l-22 32 h16 l-8 26 26 -36 h-16 z" fill="${C.T}"/>
    ${bubble(214, 22, 58, 'اشحن')}${bubble(20, 150, 58, 'اشحن', C.V)}`),
  rou: h => wrap(`${sh(160, 184, 70)}<g ${mv(0, 0, 50, 0, '160px 106px')}>${wheel(160, 106, 74, 8, [C.s2, C.s3, C.s2, C.D, C.s2, C.s3, h, C.D])}</g><circle cx="160" cy="106" r="74" fill="none" stroke="${C.L}" stroke-width="3"/><circle cx="160" cy="106" r="12" fill="${C.T}"/><path d="M160 44 l-11 -20 h22 z" fill="${C.T}"/>`),
  tmr: () => wrap(`${sh(160, 180, 64)}<rect x="150" y="30" width="20" height="12" rx="4" fill="${C.L}"/><circle cx="160" cy="108" r="64" fill="${C.s1}" stroke="${C.s3}" stroke-width="7"/>
    <path d="M160 52 A56 56 0 1 1 110 133" fill="none" stroke="${C.V}" stroke-width="7" stroke-linecap="round"/>
    <line x1="212" y1="78" x2="222" y2="72" stroke="${C.T}" stroke-width="4" stroke-linecap="round"/>
    <g ${mv(0, 0, 38, 0, '160px 108px')}><line x1="160" y1="108" x2="186" y2="70" stroke="${C.T}" stroke-width="4" stroke-linecap="round"/></g><circle cx="160" cy="108" r="6" fill="${C.T}"/>
    ${bubble(240, 120, 54, 'وقف', C.V)}${bubble(26, 60, 54, 'وقف')}`),
  bomb: h => {
    const ch = (x, y, n, hot, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
      <ellipse cx="0" cy="30" rx="20" ry="5" fill="${C.k}" opacity=".65"/>
      ${hot ? `<ellipse cx="0" cy="30" rx="26" ry="7" fill="none" stroke="#F5B53C" stroke-width="2" opacity=".9"/>` : ''}
      <rect x="-11" y="2" width="22" height="28" rx="9" fill="url(#bb3Body)"/>
      <circle cx="0" cy="-8" r="13" fill="url(#bb3Head)"/>
      <ellipse cx="-4" cy="-13" rx="4" ry="2.6" fill="#fff" opacity=".28"/>
      <rect x="-11" y="-41" width="22" height="17" rx="6" fill="${hot ? '#F5B53C' : C.s1}" stroke="${hot ? '#FFE3A1' : C.A}" stroke-width="1.6"/>
      ${tx(0, -28.5, n, 12, hot ? '#1a0f00' : C.T, 900)}
    </g>`;
    return wrap(`<defs>
      <radialGradient id="bb3Head" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#E4D8FF"/><stop offset=".55" stop-color="#9D7BFF"/><stop offset="1" stop-color="#4C1D95"/></radialGradient>
      <linearGradient id="bb3Body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2870"/><stop offset="1" stop-color="#150d2c"/></linearGradient>
      <radialGradient id="bb3Bomb" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#6a6580"/><stop offset=".45" stop-color="#24202f"/><stop offset="1" stop-color="#07050c"/></radialGradient>
      <radialGradient id="bb3Glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFB347" stop-opacity=".95"/><stop offset="1" stop-color="#FF5A1F" stop-opacity="0"/></radialGradient>
      <radialGradient id="bb3Floor" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7C3AED" stop-opacity=".5"/><stop offset="1" stop-color="#7C3AED" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="160" cy="150" rx="150" ry="40" fill="url(#bb3Floor)"/>
    <ellipse cx="160" cy="150" rx="104" ry="24" fill="none" stroke="${C.A}" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="4 6"/>
    ${ch(56, 128, '3', false, .86)}${ch(104, 104, '1', false, .8)}${ch(216, 104, '4', false, .8)}${ch(264, 128, '2', true, .92)}
    <path d="M176 84 Q232 46 258 84" fill="none" stroke="#F5B53C" stroke-width="2.4" stroke-dasharray="5 6" stroke-linecap="round" opacity=".95"/>
    <path d="M250 80 l9 6 -3 -11" fill="none" stroke="#F5B53C" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <g ${mv(0, -6, 6, 0, '160px 120px')}>
      <circle cx="160" cy="86" r="34" fill="url(#bb3Glow)" opacity=".55"/>
      <circle cx="160" cy="112" r="25" fill="url(#bb3Bomb)" stroke="#000" stroke-width="1.5"/>
      <ellipse cx="152" cy="103" rx="8" ry="5" fill="#fff" opacity=".2"/>
      <rect x="152" y="84" width="16" height="9" rx="2.5" fill="#5b5670"/>
      <path d="M164 84 q6 -13 18 -11" fill="none" stroke="#C9B08A" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="184" cy="73" r="5" fill="#FFD27A"/><circle cx="184" cy="73" r="10" fill="#FF8A2B" opacity=".4"/>
    </g>
    <rect x="132" y="146" width="56" height="13" rx="6.5" fill="${C.s1}" stroke="${C.A}" stroke-width="1.4"/>${tx(160, 156, '٤', 11, C.L, 900)}`);
  },
  ll: () => {
    const w = [['قلم', 250], ['مطر', 160], ['رمل', 70]];
    return wrap(`${w.map(([s, x], i) => `<g ${i ? mv(-8 * i, 0) : ''}><rect x="${x - 38}" y="96" width="76" height="44" rx="12" fill="${i === 0 ? C.V : C.s2}" stroke="${C.s3}"/>${tx(x, 119, s, 19, C.T, 800)}</g>`).join('')}
    <path d="M226 94 Q205 58 184 94" fill="none" stroke="${C.A}" stroke-width="2.5"/><circle cx="205" cy="66" r="14" fill="${C.T}"/>${tx(205, 67, 'م', 14, '#0b0518', 900)}
    <path d="M136 94 Q115 58 94 94" fill="none" stroke="${C.A}" stroke-width="2.5"/><circle cx="115" cy="66" r="14" fill="${C.T}"/>${tx(115, 67, 'ر', 14, '#0b0518', 900)}
    <circle cx="70" cy="168" r="13" fill="none" stroke="${C.s3}" stroke-width="4"/><path d="M70 155 a13 13 0 0 1 12 18" fill="none" stroke="${C.L}" stroke-width="4" stroke-linecap="round"/>${tx(100, 168, '١٠ ث', 11, C.L, 700)}`);
  },
  wai: () => wrap(`<rect x="34" y="52" width="60" height="40" rx="8" transform="rotate(-8 64 72)" fill="${C.s2}" stroke="${C.s3}"/><rect x="44" y="64" width="38" height="4" rx="2" transform="rotate(-8 64 72)" fill="${C.L}" opacity=".6"/><rect x="44" y="74" width="26" height="4" rx="2" transform="rotate(-8 64 72)" fill="${C.L}" opacity=".4"/>
    <rect x="226" y="96" width="62" height="40" rx="8" transform="rotate(7 257 116)" fill="${C.s2}" stroke="${C.s3}"/><rect x="236" y="108" width="40" height="4" rx="2" transform="rotate(7 257 116)" fill="${C.L}" opacity=".6"/><rect x="236" y="118" width="22" height="4" rx="2" transform="rotate(7 257 116)" fill="${C.L}" opacity=".4"/>
    ${sh(160, 182, 70)}<path d="M96 184 q0 -58 64 -58 q64 0 64 58 z" fill="${C.s3}"/><circle cx="160" cy="88" r="36" fill="${C.s3}"/><path d="M134 70 a30 30 0 0 1 40 -10" fill="none" stroke="${C.L}" stroke-width="4" stroke-linecap="round" opacity=".5"/>
    <g ${mv(0, -8, 0, .08)}>${tx(160, 92, '؟', 46, C.T, 900)}</g>`),
  rw: () => wrap(`<rect x="88" y="34" width="144" height="48" rx="14" fill="${C.s2}" stroke="${C.s3}"/>${tx(160, 59, 'سلام', 22, C.T, 800)}
    <g ${mv(-8, 0)}><rect x="88" y="120" width="144" height="48" rx="14" fill="${C.V}"/>${tx(160, 145, 'مالس', 22, C.T, 800)}</g>
    <path d="M240 58 C286 64 286 138 242 144" fill="none" stroke="${C.A}" stroke-width="3"/><path d="M250 136 l-9 8 11 5" fill="none" stroke="${C.A}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M80 144 C34 138 34 64 78 58" fill="none" stroke="${C.s3}" stroke-width="3" stroke-dasharray="5 6"/>`),
  pgs: () => wrap(`${sh(150, 124, 80)}<g transform="rotate(-7 150 74)"><path d="M70 44 h130 l34 30 -34 30 h-130 z" fill="${C.s2}" stroke="${C.L}" stroke-width="2.5"/><circle cx="212" cy="74" r="6" fill="${C.s1}" stroke="${C.L}" stroke-width="2"/>${tx(134, 75, '؟؟؟ ر.س', 22, C.T, 900)}</g>
    <line x1="40" y1="164" x2="280" y2="164" stroke="${C.s3}" stroke-width="3" stroke-linecap="round"/>${[60, 100, 140, 180, 220, 260].map(x => `<line x1="${x}" y1="158" x2="${x}" y2="170" stroke="${C.s3}" stroke-width="2"/>`).join('')}
    <path d="M150 164 l-6 -12 h12 z" fill="${C.T}"/><circle cx="150" cy="146" r="3.5" fill="${C.T}"/>
    <g><path d="M228 164 l-7 -14 h14 z" fill="${C.A}"/>${tx(228, 140, '١', 12, C.L)}</g><g ${mv(-30, 0)}><path d="M196 164 l-7 -14 h14 z" fill="${C.V}"/>${tx(196, 140, '٢', 12, C.L)}</g>`),
  cs: h => wrap(`<circle cx="160" cy="104" r="62" fill="none" stroke="${C.s2}" stroke-width="8"/>${[0, 1, 2, 3, 4].map(i => { const a0 = -90 + i * 72 + 4, a1 = a0 + 64, r = 62, p = a => [160 + r * Math.cos(a * Math.PI / 180), 104 + r * Math.sin(a * Math.PI / 180)].map(n => n.toFixed(1)).join(' '); return `<path d="M${p(a0)} A62 62 0 0 1 ${p(a1)}" fill="none" stroke="${i < 3 ? C.V : C.s3}" stroke-width="8" stroke-linecap="round"/>`; }).join('')}
    ${sh(160, 140, 38)}<g ${mv(0, -12, -8)}><path d="M126 130 L122 82 L142 100 L160 72 L178 100 L198 82 L194 130 Z" fill="${C.L}" stroke="${C.T}" stroke-width="2" stroke-linejoin="round"/><rect x="124" y="130" width="72" height="10" rx="5" fill="${C.T}"/><circle cx="160" cy="112" r="6" fill="${h}"/></g>
    ${bubble(240, 34, 60, 'اسرق', C.V)}${bubble(22, 150, 50, 'تاج')}`),
  lsc: () => {
    const sc = [['ن', 70, 40, -14], ['م', 118, 58, 10], ['ي', 168, 36, -6], ['ة', 214, 60, 16], ['د', 254, 38, -10]];
    return wrap(`<g ${mv(0, 4, 0)}>${sc.map(([l, x, y, r]) => `<g transform="rotate(${r} ${x} ${y + 18})"><rect x="${x - 18}" y="${y}" width="36" height="36" rx="8" fill="${C.s2}" stroke="${C.s3}"/>${tx(x, y + 19, l, 18, C.T, 900)}</g>`).join('')}</g>
    <path d="M160 102 v18" stroke="${C.A}" stroke-width="3" stroke-linecap="round"/><path d="M152 114 l8 8 8 -8" fill="none" stroke="${C.A}" stroke-width="3"/>
    ${['م', 'د', '', '', ''].map((l, i) => { const x = 252 - i * 46; return `<rect x="${x - 19}" y="134" width="38" height="38" rx="8" fill="${l ? C.V : 'none'}" stroke="${l ? C.V : C.s3}" stroke-width="2" ${l ? '' : 'stroke-dasharray="4 4"'}/>${l ? tx(x, 154, l, 18, C.T, 900) : ''}`; }).join('')}`);
  },
  cw: h => {
    const fl = [[64, 44], [138, 44], [212, 44], [64, 114], [138, 114], [212, 114]], tones = [[C.V, C.L], [C.s3, C.A], [C.D, C.T], [C.A, C.s3], [C.L, C.V], [C.s3, C.L]];
    return wrap(fl.map(([x, y], i) => `<g ${i === 4 ? 'opacity=".4"' : ''}><line x1="${x}" y1="${y}" x2="${x}" y2="${y + 58}" stroke="${C.L}" stroke-width="3" stroke-linecap="round"/><rect x="${x + 2}" y="${y}" width="50" height="16" fill="${tones[i][0]}"/><rect x="${x + 2}" y="${y + 16}" width="50" height="16" fill="${tones[i][1]}"/>${i === 2 ? `<circle cx="${x + 27}" cy="${y + 16}" r="6" fill="${C.s1}"/>` : ''}</g>`).join('') +
      `<g stroke="${h}" stroke-width="5" stroke-linecap="round"><line x1="146" y1="118" x2="184" y2="142"/><line x1="184" y1="118" x2="146" y2="142"/></g><g ${mv(0, 0, -30, 0, '290px 40px')}><circle cx="290" cy="40" r="5" fill="${C.T}"/><line x1="290" y1="40" x2="264" y2="78" stroke="${C.T}" stroke-width="3" stroke-linecap="round"/></g>`);
  },
  box: h => wrap(`${[[240, '١'], [160, '٢'], [80, '٣']].map(([x, n], i) => `${sh(x, 170, 38)}<rect x="${x - 32}" y="104" width="64" height="60" rx="8" fill="${C.s2}" stroke="${C.s3}" stroke-width="2"/>${tx(x, 136, n, 22, C.L, 900)}${i === 1
      ? `<g ${mv(0, -12, -6)}><rect x="${x - 36}" y="70" width="72" height="16" rx="5" fill="${C.A}"/></g><path d="M${x} 82 l18 7 v12 c0 9 -8 15 -18 18 c-10 -3 -18 -9 -18 -18 v-12 z" fill="${C.T}" transform="translate(0 -6)"/>`
      : `<rect x="${x - 36}" y="94" width="72" height="16" rx="5" fill="${C.s3}"/>`}`).join('')}<g stroke="${h}" stroke-width="3" stroke-linecap="round" opacity=".85"><line x1="66" y1="54" x2="94" y2="80"/><line x1="94" y1="54" x2="66" y2="80"/></g>`),
  chairs: () => {
    let av = ''; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; av += avatar(160 + 82 * Math.cos(a), 104 + 70 * Math.sin(a), 11, i % 3 ? C.s3 : C.L); }
    const chair = (x, y, n) => `<g><rect x="${x - 14}" y="${y - 22}" width="28" height="18" rx="4" fill="${C.V}"/><rect x="${x - 16}" y="${y - 4}" width="32" height="8" rx="3" fill="${C.A}"/><rect x="${x - 13}" y="${y + 4}" width="4" height="12" fill="${C.A}"/><rect x="${x + 9}" y="${y + 4}" width="4" height="12" fill="${C.A}"/>${tx(x, y - 13, n, 12, C.T, 900)}</g>`;
    return wrap(`${av}<g ${mv(0, 0, 40, 0, '160px 104px')}>${chair(160, 82, '٧')}${chair(134, 124, '٢')}${chair(186, 124, '٩')}</g>`);
  },
  findball: () => {
    const cup = (x, lift = 0) => `<path d="M${x - 30} ${150 - lift} L${x - 20} ${90 - lift} Q${x} ${82 - lift} ${x + 20} ${90 - lift} L${x + 30} ${150 - lift} Z" fill="${C.s3}" stroke="${C.L}" stroke-width="2"/><rect x="${x - 32}" y="${146 - lift}" width="64" height="8" rx="4" fill="${C.A}"/>`;
    return wrap(`${sh(90, 160, 34)}${sh(160, 160, 34)}${sh(230, 160, 34)}<circle cx="160" cy="141" r="12" fill="${C.T}"/><path d="M152 136 a9 9 0 0 1 10 -5" fill="none" stroke="${C.A}" stroke-width="2.5" stroke-linecap="round"/>
    ${cup(230)}${cup(90)}<g ${mv(0, -14)}>${cup(160, 26)}</g>
    <path d="M100 66 Q160 26 220 66" fill="none" stroke="${C.A}" stroke-width="2" stroke-dasharray="4 6"/>
    ${tx(230, 178, '١', 13, C.L)}${tx(160, 178, '٢', 13, C.L)}${tx(90, 178, '٣', 13, C.L)}`);
  },
  wr: () => wrap(`<rect x="40" y="52" width="240" height="46" rx="12" fill="${C.s2}" stroke="${C.s3}"/>${tx(176, 76, 'أسرع واحد', 18, C.T, 800)}<rect x="96" y="64" width="3" height="24" fill="${C.A}"/>
    <g ${mv(-14, 0)}><line x1="20" y1="122" x2="70" y2="122" stroke="${C.L}" stroke-width="3" stroke-linecap="round" opacity=".5"/><line x1="34" y1="138" x2="90" y2="138" stroke="${C.L}" stroke-width="3" stroke-linecap="round" opacity=".3"/></g>
    <rect x="110" y="116" width="170" height="40" rx="20" fill="${C.V}"/>${tx(210, 136, 'أسرع واحد', 15, C.T, 800)}<circle cx="132" cy="136" r="10" fill="${C.T}"/><path d="M127 136 l4 4 7 -8" fill="none" stroke="${C.V}" stroke-width="2.5"/>`),
  draw: () => wrap(`<line x1="104" y1="150" x2="88" y2="190" stroke="${C.s3}" stroke-width="5"/><line x1="216" y1="150" x2="232" y2="190" stroke="${C.s3}" stroke-width="5"/>
    <rect x="76" y="30" width="168" height="120" rx="8" fill="${C.T}"/><rect x="76" y="30" width="168" height="120" rx="8" fill="none" stroke="${C.s3}" stroke-width="5"/>
    <path d="M110 128 V96 L150 70 L190 96 V128 Z M140 128 V108 H160 V128" fill="none" stroke="${C.V}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="210" cy="58" r="10" fill="none" stroke="${C.A}" stroke-width="4"/>
    <g ${mv(-16, 8, -6)}><g transform="rotate(38 236 118)"><rect x="226" y="80" width="16" height="60" rx="3" fill="${C.A}"/><path d="M226 140 l8 16 8 -16 z" fill="${C.L}"/><rect x="226" y="80" width="16" height="10" fill="${C.D}"/></g></g>`),
  tug: h => wrap(`<line x1="160" y1="44" x2="160" y2="176" stroke="${C.s3}" stroke-width="2" stroke-dasharray="4 6"/><line x1="52" y1="150" x2="52" y2="176" stroke="${h}" stroke-width="3"/><line x1="268" y1="150" x2="268" y2="176" stroke="${C.A}" stroke-width="3"/>
    <g ${mv(18, 0)}><path d="M28 112 Q160 120 292 112" fill="none" stroke="${C.L}" stroke-width="6" stroke-linecap="round"/><path d="M28 112 Q160 120 292 112" fill="none" stroke="${C.s1}" stroke-width="6" stroke-dasharray="3 7"/>
    <path d="M160 116 v-34 l22 10 -22 10" fill="${C.T}"/>
    ${[66, 96, 126].map(x => `${sh(x, 156, 14)}${avatar(x, 136, 14, h)}`).join('')}${[194, 224, 254].map(x => `${sh(x, 156, 14)}${avatar(x, 136, 14, C.A)}`).join('')}</g>`),
  rlgl: () => wrap(`<rect x="250" y="26" width="46" height="112" rx="14" fill="${C.s1}" stroke="${C.s3}" stroke-width="2"/><circle cx="273" cy="56" r="15" fill="${C.red}" opacity=".22"/><circle cx="273" cy="104" r="15" fill="${C.green}"/><circle cx="273" cy="104" r="24" fill="${C.green}" opacity=".18"/><rect x="268" y="138" width="10" height="40" fill="${C.s3}"/>
    ${[...Array(10)].map((_, i) => `<rect x="${40 + (i % 2) * 8}" y="${60 + Math.floor(i / 2) * 0}" width="0" height="0"/>`).join('')}
    ${(() => { let c = ''; for (let r = 0; r < 14; r++) for (let k = 0; k < 2; k++) c += `<rect x="${30 + k * 7}" y="${70 + r * 7}" width="7" height="7" fill="${(r + k) % 2 ? C.T : C.s2}"/>`; return c; })()}
    <g ${mv(-16, 0)}>${[[200, 88], [160, 118], [214, 148], [122, 150]].map(([x, y], i) => `${sh(x, y + 16, 12)}${avatar(x, y, 12, i === 3 ? C.L : C.s3)}`).join('')}</g>`),
  maze: h => wrap(`<g fill="none" stroke="${C.s3}" stroke-width="6" stroke-linecap="round"><rect x="60" y="30" width="200" height="144" rx="6"/><path d="M60 78 H140 M180 30 V100 M100 78 V140 M140 120 H220 M220 78 V120 M260 140 H180"/></g>
    <path d="M240 158 H200 V140 M200 140 V130 H160 V100 H120 V58 H82" fill="none" stroke="${C.A}" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>
    <path d="M70 62 l-2 -16 8 6 6 -10 6 10 8 -6 -2 16 z" fill="${C.L}"/>
    <g ${mv(-22, 0)}><circle cx="240" cy="158" r="10" fill="${h}"/></g>${bubble(262, 4, 52, 'يسار')}`),
  tt10: () => {
    const rev = { 0: 170, 2: 140, 3: 128, 6: 96 };
    return wrap([...Array(10)].map((_, i) => { const y = 22 + i * 16; const len = rev[i]; return `${tx(258, y + 6, (i + 1).toLocaleString('ar-EG'), 10, C.L, 700)}<rect x="${len ? 240 - len : 60}" y="${y}" width="${len || 180}" height="12" rx="6" fill="${len ? (i === 0 ? C.V : C.A) : C.s2}" ${len && i !== 0 ? 'opacity=".75"' : ''}/>`; }).join('') +
      `<g ${mv(-10, 0)} style="opacity:calc(var(--hv,0));transition:opacity .5s"><rect x="128" y="102" width="112" height="12" rx="6" fill="${C.L}"/></g>`);
  },
  glz: () => {
    const rows = [[164, 84, 34], [126, 66, 28], [94, 52, 22], [68, 40, 17], [48, 30, 13]];
    let p = ''; rows.forEach(([y, w, hh], i) => { [-1, 1].forEach(s => { const x = 160 + s * (w / 2 + 4) - w / 2; const cracked = i === 1 && s === -1; p += `<rect x="${x}" y="${y - hh}" width="${w}" height="${hh}" rx="3" fill="${cracked ? C.k : C.L}" fill-opacity="${cracked ? 1 : .16}" stroke="${C.L}" stroke-opacity=".7"/>${cracked ? `<path d="M${x + 8} ${y - hh + 4} l14 10 -6 6 16 8" fill="none" stroke="${C.L}" stroke-width="1.5"/>` : ''}`; }); });
    return wrap(`<path d="M20 186 L120 40 M300 186 L200 40" stroke="${C.s3}" stroke-width="2"/>${p}<g ${mv(0, -10, 0, .1)}>${sh(203, 120, 12)}${avatar(203, 106, 11, C.T)}</g>`);
  },
  'volcanic-lands': () => wrap(`<rect x="110" y="16" width="100" height="34" rx="8" fill="${C.s2}" stroke="${C.s3}"/>${tx(160, 33, '؟', 18, C.T, 900)}${['١', '٢', '٣', '٤'].map((n, i) => tx(240 - i * 53, 66, n, 12, C.L)).join('')}
    ${[[240, 70], [187, 96], [134, 58], [81, 84]].map(([x, hh], i) => `<rect x="${x - 18}" y="${176 - hh - 4}" width="36" height="${hh}" rx="4" fill="${C.s3}"/><rect x="${x - 18}" y="${176 - hh - 4}" width="36" height="7" rx="3" fill="${i === 1 ? C.L : C.V}"/>`).join('')}
    <g ${mv(0, -10)}><path d="M0 170 Q40 160 80 170 T160 170 T240 170 T320 170 V210 H0 Z" fill="#f2620f"/><path d="M0 176 Q40 168 80 176 T160 176 T240 176 T320 176 V210 H0 Z" fill="#c4290b"/></g>`),
  hz: h => {
    let g = ''; for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const x = 58 + c * 54, y = 74 + r * 52, hit = r === 0 && c === 1; g += `<rect x="${x}" y="${y}" width="44" height="42" rx="8" fill="${hit ? C.V : C.s2}" stroke="${hit ? C.L : C.s3}" stroke-width="2"/>${tx(x + 22, y + 22, '؟', 18, hit ? C.T : C.A, 900)}`; }
    return wrap(`${g}<g ${mv(0, 10)}><path d="M140 14 l-16 34 h14 l-10 26 30 -38 h-15 l10 -22 z" fill="${h}"/></g>`);
  },
  roulette3d: h => wrap(`<defs><radialGradient id="rr3dL" cx="50%" cy="0%" r="90%"><stop offset="0" stop-color="#E5B77A" stop-opacity=".55"/><stop offset="1" stop-color="#E5B77A" stop-opacity="0"/></radialGradient></defs>
    <line x1="160" y1="0" x2="160" y2="34" stroke="${C.s3}" stroke-width="2"/><g ${mv(4, 0, 4, 0, '160px 0px')}><path d="M146 34 h28 l12 18 h-52 z" fill="${C.s3}"/><path d="M134 52 L60 168 H260 L186 52 Z" fill="url(#rr3dL)"/><circle cx="160" cy="53" r="4" fill="#FFE6B8"/></g>
    ${sh(160, 176, 120)}<ellipse cx="160" cy="146" rx="118" ry="30" fill="#5a3a24"/><ellipse cx="160" cy="142" rx="118" ry="30" fill="#7a4f31"/>
    ${[[52,122],[104,104],[216,104],[268,122]].map(([x,y],i)=>avatar(x,y,13,i===2?C.L:C.s3)).join('')}
    <ellipse cx="160" cy="140" rx="24" ry="7" fill="${C.s1}" stroke="${h}" stroke-width="2"/><g ${mv(0, 0, 160, 0, '160px 138px')}><path d="M160 138 L196 130 L160 134 Z" fill="${C.T}"/></g><circle cx="160" cy="137" r="3" fill="${h}"/>`),
  xo: h => {
    const X = '#C9B4FF', O = '#F2C66D', x0 = 108, y0 = 46, cs = 34;
    const ctr = (c, r) => [x0 + c * cs + cs / 2, y0 + r * cs + cs / 2];
    const mx = (c, r) => { const [a, b] = ctr(c, r); return `<path d="M${a - 8} ${b - 8}L${a + 8} ${b + 8}M${a + 8} ${b - 8}L${a - 8} ${b + 8}" stroke="${X}" stroke-width="4.2" stroke-linecap="round" fill="none"/>`; };
    const mo = (c, r) => { const [a, b] = ctr(c, r); return `<circle cx="${a}" cy="${b}" r="9.5" stroke="${O}" stroke-width="4.2" fill="none"/>`; };
    const [wa, wb] = ctr(0, 0), [wc, wd] = ctr(2, 2);
    return wrap(`<style>.xoa-w{stroke-dasharray:140;stroke-dashoffset:140;animation:xoaw 3.6s ease-in-out infinite}@keyframes xoaw{0%,30%{stroke-dashoffset:140}55%,85%{stroke-dashoffset:0}100%{stroke-dashoffset:-140}}@media (prefers-reduced-motion:reduce){.xoa-w{animation:none;stroke-dashoffset:0}}</style>
      <rect x="${x0 - 12}" y="${y0 - 12}" width="${cs * 3 + 24}" height="${cs * 3 + 24}" rx="22" fill="#0a0616" fill-opacity=".62" stroke="${X}" stroke-opacity=".32" stroke-width="1.5"/>
      <path d="M${x0 + cs} ${y0 + 6}V${y0 + cs * 3 - 6}M${x0 + cs * 2} ${y0 + 6}V${y0 + cs * 3 - 6}M${x0 + 6} ${y0 + cs}H${x0 + cs * 3 - 6}M${x0 + 6} ${y0 + cs * 2}H${x0 + cs * 3 - 6}" stroke="${X}" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/>
      ${mx(0, 0)}${mo(1, 0)}${mx(2, 0)}${mo(0, 1)}${mx(1, 1)}${mo(2, 1)}${mo(0, 2)}${mx(2, 2)}
      <line class="xoa-w" x1="${wa}" y1="${wb}" x2="${wc}" y2="${wd}" stroke="#fff" stroke-width="4" stroke-linecap="round" style="filter:drop-shadow(0 0 5px ${X})"/>
      <g ${mv(0, 5, -10, .08)}><g transform="translate(${x0 - 20} ${y0 - 22}) rotate(-14)"><path d="M0 8l5.5 5L12 4l6.5 9L24 8l-2.4 14H2.4z" fill="${O}"/><rect x="2.4" y="24" width="19.2" height="2.6" rx="1.3" fill="${O}"/></g></g>
      <g ${mv(-6, 0, 0, .08)}>${sh(52, 134, 20)}${avatar(52, 102, 20, X)}${tx(52, 146, 'X', 15, X, 900)}</g>
      <g ${mv(6, 0, 0, .08)}>${sh(268, 134, 20)}${avatar(268, 102, 20, O)}${tx(268, 146, 'O', 15, O, 900)}</g>`);
  },
  fg: () => wrap(`${sh(160,170,96)}<rect x="40" y="46" width="76" height="52" rx="8" fill="${C.s2}" stroke="${C.s3}"/><rect x="40" y="46" width="76" height="17" rx="8" fill="${C.V}"/><rect x="40" y="80" width="76" height="18" rx="8" fill="${C.A}"/>
    <rect x="122" y="46" width="76" height="52" rx="8" fill="${C.s2}" stroke="${C.s3}"/><rect x="122" y="46" width="25" height="52" rx="8" fill="${C.L}"/><circle cx="172" cy="72" r="13" fill="${C.V}"/>
    <rect x="204" y="46" width="76" height="52" rx="8" fill="${C.s2}" stroke="${C.s3}"/><path d="M204 54 L280 98 M280 54 L204 98" stroke="${C.A}" stroke-width="9" opacity=".85"/>
    <text x="160" y="140" text-anchor="middle" font-family="Cairo" font-size="30" font-weight="900" fill="${C.T}">؟</text>`),
  ig: () => wrap(`<rect x="30" y="50" width="56" height="56" rx="12" fill="${C.s2}" stroke="${C.s3}"/><circle cx="58" cy="78" r="13" fill="${C.L}"/>
    <rect x="96" y="50" width="56" height="56" rx="12" fill="${C.s2}" stroke="${C.s3}"/><path d="M104 92 l18 -26 18 26 z" fill="${C.A}"/><path d="M120 92 l12 -16 12 16 z" fill="${C.V}"/>
    <rect x="162" y="50" width="56" height="56" rx="12" fill="${C.s2}" stroke="${C.s3}"/><path d="M170 84 q8 -10 16 0 t16 0 t8 0" fill="none" stroke="${C.L}" stroke-width="4" stroke-linecap="round"/>
    ${tx(240, 78, '=', 26, C.L)}<g ${mv(0, 0, 0, .12)}><rect x="256" y="50" width="56" height="56" rx="12" fill="${C.V}"/>${tx(284, 79, '؟', 28, C.T, 900)}</g>
    ${bubble(96, 138, 128, 'نخلة؟ جبل؟ بحر؟')}`),
};

// إجراء الشات الموثّق من وصف كل لعبة
const META = {"cannon":["اكتب","45 80"],"cr":["الشات يحرّك","كل رسالة خطوة"],"ev":["الشات يكتب","اسم اللاعب"],"main":["الشات يكتب","تخمين الكلمة"],"guessword":["الشات يكتب","الكلمة السرية"],"sniper":["الشات يكتب","رقم المربع"],"battery":["الشات يكتب","«اشحن»"],"rou":["الحسم","بالحظ"],"tmr":["الشات يكتب","«وقف»"],"bomb":["الشات يكتب","رقم لاعب"],"ll":["الشات يكتب","كلمة من آخر حرف"],"wai":["الشات يكتب","اسم الشخصية"],"rw":["الشات يكتب","الكلمة معكوسة"],"pgs":["الشات يكتب","السعر · محاولتين"],"cs":["الشات يكتب","«تاج» «اسرق»"],"lsc":["الشات يكتب","الكلمة مرتبة"],"cw":["الحسم","الدائرة تختار"],"box":["الشات يكتب","١ أو ٢ أو ٣"],"chairs":["الشات يكتب","رقم الكرسي"],"findball":["الشات يكتب","رقم الكوب"],"wr":["الشات يكتب","الجملة بلا خطأ"],"draw":["الشات يكتب","اسم الرسمة"],"tug":["الشات يكتب","رسالة فريقه"],"rlgl":["الشات يكتب","كلمة الحركة"],"maze":["الشات يكتب","يمين · يسار · فوق · تحت"],"tt10":["الشات يكتب","إجابة من العشر"],"glz":["الشات يكتب","الخيار الصحيح"],"volcanic-lands":["الشات يكتب","رقم الإجابة"],"hz":["الشات يكتب","الكلمة المفتاحية"],"ig":["الشات يكتب","اسم الشي"]};
META["roulette3d"]=["الشات يكتب","١ أطلق · ٢ لا تطلق"];
META["xo"]=["الشات يكتب","رقم المربع"];

ART.ek = h => wrap(`${[0,1,2].map(i => `<g ${i===1 ? mv(0,-8) : ''}><rect x="${48+i*82}" y="34" width="68" height="104" rx="12" fill="${i===1 ? C.V : C.s2}" stroke="${i===1 ? C.L : C.s3}" stroke-width="2"/><rect x="${60+i*82}" y="50" width="44" height="6" rx="3" fill="${i===1 ? C.T : C.s3}" opacity=".9"/><rect x="${60+i*82}" y="64" width="34" height="6" rx="3" fill="${i===1 ? C.T : C.s3}" opacity=".6"/><rect x="${60+i*82}" y="78" width="40" height="6" rx="3" fill="${i===1 ? C.T : C.s3}" opacity=".6"/>${tx(82+i*82, 122, i===1 ? '؟' : String(i ? 3 : 1), 28, i===1 ? C.T : C.L, 900)}</g>`).join('')}<circle cx="212" cy="20" r="11" fill="${C.A}"/>${tx(212, 25, '!', 15, C.T, 900)}`);
ART.almeezan = h => wrap(`<line x1="160" y1="40" x2="160" y2="172" stroke="${C.s3}" stroke-width="4" stroke-linecap="round"/><rect x="118" y="168" width="84" height="10" rx="5" fill="${C.s2}"/><g ${mv(0,0,-6,0,'160px 56px')}><line x1="60" y1="56" x2="260" y2="56" stroke="${C.A}" stroke-width="5" stroke-linecap="round"/><path d="M60 56 L38 112 H82 Z" fill="none" stroke="${C.L}" stroke-width="2"/><ellipse cx="60" cy="116" rx="30" ry="7" fill="${C.V}"/><path d="M260 56 L238 112 H282 Z" fill="none" stroke="${C.L}" stroke-width="2"/><ellipse cx="260" cy="116" rx="30" ry="7" fill="${C.s3}"/></g><circle cx="160" cy="40" r="8" fill="${C.T}"/>`);
ART.wesh = h => wrap(`<rect x="22" y="26" width="122" height="112" rx="10" fill="${C.s2}" stroke="${C.s3}" stroke-width="2"/><rect x="176" y="26" width="122" height="112" rx="10" fill="${C.s2}" stroke="${C.s3}" stroke-width="2"/><rect x="40" y="100" width="30" height="26" rx="4" fill="${C.V}"/><circle cx="102" cy="62" r="14" fill="${C.A}"/><path d="M52 84 L66 58 L80 84 Z" fill="${C.L}"/><rect x="194" y="100" width="30" height="26" rx="4" fill="${C.V}"/><circle cx="256" cy="62" r="14" fill="${C.A}" opacity=".15"/><circle cx="256" cy="62" r="21" fill="none" stroke="${C.T}" stroke-width="3" stroke-dasharray="5 4"/><path d="M206 84 L220 58 L234 84 Z" fill="${C.L}"/>${tx(160, 92, '≠', 34, C.T, 900)}`);
META["ek"]=["الشات يصوّت","رقم القصة"];
META["almeezan"]=["الشات يختار","يمين · يسار"];
META["wesh"]=["الشات يكتب","رقم + نوع التغيير"];
ART.hq = h => wrap(`<rect x="62" y="22" width="196" height="150" rx="18" fill="${C.s2}" stroke="${C.s3}" stroke-width="3"/><rect x="76" y="36" width="168" height="122" rx="11" fill="none" stroke="${C.s3}" stroke-width="2"/>${[0,1,2].map(i => `<rect x="${88+i*38}" y="58" width="32" height="46" rx="6" fill="#0b0815" stroke="${i===1 ? C.T : C.A}" stroke-width="2"/>${tx(104+i*38, 92, i===1 ? '٧' : '؟', 28, i===1 ? C.T : C.A, 900)}`).join('')}<circle cx="212" cy="124" r="22" fill="none" stroke="${C.L}" stroke-width="5"/><circle cx="212" cy="124" r="6" fill="${C.V}"/>${[0,60,120,180,240,300].map(a => `<line x1="212" y1="124" x2="${(212+16*Math.cos(a*Math.PI/180)).toFixed(1)}" y2="${(124+16*Math.sin(a*Math.PI/180)).toFixed(1)}" stroke="${C.L}" stroke-width="3" stroke-linecap="round"/>`).join('')}<rect x="88" y="120" width="86" height="16" rx="5" fill="#0b0815" stroke="${C.s3}"/><rect x="94" y="125" width="14" height="6" rx="2" fill="${C.A}"/><rect x="112" y="125" width="14" height="6" rx="2" fill="${C.A}" opacity=".5"/><rect x="258" y="52" width="14" height="22" rx="4" fill="${C.L}"/><rect x="258" y="112" width="14" height="22" rx="4" fill="${C.L}"/>`);
META["hq"]=["الشات يكتب","رمز الخزنة"];
ART.latatayeh = h => { const W = '#E8B87A', W2 = '#B9814A', WD = '#6E4520', num = (x, y, t) => tx(x, y, t, 9, '#5a3a1a', 900); const layer = i => { const y = 165 - i * 17, a = i % 2 === 0; if (a) return [0, 1, 2].map(k => (i === 4 && k === 1) ? '' : `<rect x="${118 + k * 29}" y="${y}" width="26" height="15" rx="3" fill="url(#hlt-w)" stroke="${WD}" stroke-width="1.2"/>`).join(''); return `<rect x="118" y="${y}" width="84" height="15" rx="3" fill="${W2}" stroke="${WD}" stroke-width="1.2"/><path d="M146 ${y+1.5}v12M174 ${y+1.5}v12" stroke="${WD}" stroke-width="1" opacity=".55"/><rect x="119.5" y="${y+1.5}" width="81" height="3" rx="1.5" fill="${W}" opacity=".35"/>`; }; return wrap(`<defs><radialGradient id="hlt-g" cx="50%" cy="46%" r="55%"><stop offset="0" stop-color="${h}" stop-opacity=".3"/><stop offset="1" stop-color="${h}" stop-opacity="0"/></radialGradient><linearGradient id="hlt-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${W}"/><stop offset="1" stop-color="${W2}"/></linearGradient></defs><ellipse cx="160" cy="100" rx="150" ry="96" fill="url(#hlt-g)"/>${sh(160, 186, 78)}<rect x="104" y="180" width="112" height="7" rx="3.5" fill="${C.s2}" stroke="${C.s3}" stroke-width="1.5"/>${[0,1,2,3,4,5,6].map(layer).join('')}<g ${mv(4, -3, -3.5)}>${[0,1,2].map(k => `<rect x="${118 + k * 29}" y="${165 - 7 * 17}" width="26" height="15" rx="3" fill="url(#hlt-w)" stroke="${WD}" stroke-width="1.2"/>`).join('')}</g>${num(131, 163, '٣')}${num(160, 146, '٢٤')}${num(189, 112, '٣٤')}${num(131, 78, '٤١')}<g ${mv(14, -2, 3)}><rect x="209" y="${165 - 4 * 17 - 3}" width="30" height="19" rx="4" fill="${h}" opacity=".28"/><rect x="211" y="${165 - 4 * 17}" width="26" height="15" rx="3" fill="url(#hlt-w)" stroke="${C.T}" stroke-width="2"/>${tx(224, 165 - 4 * 17 + 11.5, '١٢', 11, '#4a2c10', 900)}</g><path d="M205 ${165 - 4 * 17 + 7}h-9m-3-4h-6m6 8h-6" stroke="${h}" stroke-width="2" stroke-linecap="round" opacity=".7"/><g><rect x="16" y="34" width="84" height="26" rx="13" fill="${C.s2}" stroke="${h}" stroke-width="2"/>${tx(58, 52, 'اسحب ١٢', 13, C.T, 900)}<path d="M72 60l6 9 4-9z" fill="${C.s2}" stroke="${h}" stroke-width="1.5"/></g>${avatar(40, 98, 13, h)}${avatar(68, 126, 11, C.L)}${avatar(40, 154, 11, C.A)}<circle cx="40" cy="98" r="17" fill="none" stroke="${C.T}" stroke-width="2" stroke-dasharray="3 3"/><g><circle cx="278" cy="44" r="19" fill="${C.s1}" stroke="${C.s3}" stroke-width="3"/><circle cx="278" cy="44" r="19" fill="none" stroke="${h}" stroke-width="4" stroke-linecap="round" stroke-dasharray="84 120" transform="rotate(-90 278 44)"/>${tx(278, 50, '٢٥', 16, C.T, 900)}</g><g opacity=".85"><rect x="236" y="168" width="20" height="9" rx="2" fill="${W2}" stroke="${WD}" transform="rotate(24 246 172)"/><rect x="262" y="176" width="16" height="8" rx="2" fill="${W}" stroke="${WD}" transform="rotate(-18 270 180)"/></g>`); };
META["latatayeh"]=["الشات يكتب","رقم القطعة ١–٥٤"];
ART.harfnajat = h => wrap(`<defs><linearGradient id="hhn-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b0f3d"/><stop offset=".62" stop-color="#4a1850"/><stop offset="1" stop-color="#b33a1e"/></linearGradient><radialGradient id="hhn-l" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#FFD27A"/><stop offset=".5" stop-color="#FF7A2E"/><stop offset="1" stop-color="#C0301A"/></radialGradient></defs><rect width="320" height="200" fill="url(#hhn-s)"/><path d="M0 150L56 100 98 130 150 74 196 122 244 88 320 150V200H0Z" fill="${C.s1}" opacity=".95"/><path d="M72 178L132 90H188L248 178Z" fill="#2a1630" stroke="${C.s3}" stroke-width="2"/><ellipse cx="160" cy="90" rx="29" ry="7" fill="url(#hhn-l)"/><path d="M151 94Q147 124 139 154M169 94Q177 122 189 156" stroke="#FF8A3D" stroke-width="4.5" fill="none" stroke-linecap="round" opacity=".92"/><path d="M0 178Q60 166 120 178T240 178T320 174V200H0Z" fill="url(#hhn-l)"/><path d="M18 188q22-5 44 0M120 190q26-6 52 0M222 188q22-5 44 0" stroke="#FFE3A0" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/><ellipse cx="92" cy="168" rx="47" ry="12" fill="#2d1b36" stroke="${C.s3}" stroke-width="2"/><ellipse cx="92" cy="163" rx="41" ry="9" fill="#4a3050"/>${avatar(92, 142, 15, h)}<circle cx="92" cy="142" r="19" fill="none" stroke="${C.T}" stroke-width="2" stroke-dasharray="3 3"/><g ${mv(0, -6, -3)}><rect x="128" y="18" width="64" height="64" rx="15" fill="${C.s2}" stroke="${C.L}" stroke-width="3"/><rect x="128" y="18" width="64" height="64" rx="15" fill="${h}" opacity=".14"/>${tx(160, 67, 'ح', 48, C.T, 900)}</g><g>${['حيوان', 'نبات', 'بلاد'].map((t, i) => `<rect x="16" y="${22 + i * 24}" width="60" height="19" rx="9.5" fill="${C.s2}" stroke="${i === 0 ? h : C.s3}" stroke-width="${i === 0 ? 2 : 1.5}"/>${tx(46, 35.5 + i * 24, t, 11, i === 0 ? C.T : C.L, 800)}`).join('')}</g><g><circle cx="278" cy="44" r="19" fill="${C.s1}" stroke="${C.s3}" stroke-width="3"/><circle cx="278" cy="44" r="19" fill="none" stroke="${h}" stroke-width="4" stroke-linecap="round" stroke-dasharray="86 120" transform="rotate(-90 278 44)"/>${tx(278, 50, '٣٠', 16, C.T, 900)}</g><g ${mv(0, -3, 0, .06)}><circle cx="262" cy="150" r="14" fill="#16a34a" stroke="#bbf7d0" stroke-width="2"/><path d="M255 150l5 5 9-10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="294" cy="150" r="14" fill="#b91c1c" stroke="#fecaca" stroke-width="2"/><path d="M288 144l12 12M300 144l-12 12" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g><g fill="#FFC27A">${[[208,112,2.4],[226,96,1.8],[110,104,2],[246,126,1.6],[72,118,1.8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity=".85"/>`).join('')}</g>`);
META["harfnajat"]=["الشات يكتب","إجابة تبدأ بالحرف"];
ART.spaceodyssey = h => wrap(`<defs><radialGradient id="hso-n" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#2a1a6e"/><stop offset=".6" stop-color="#120a33"/><stop offset="1" stop-color="#07040D"/></radialGradient><radialGradient id="hso-p" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#FFD27A"/><stop offset=".55" stop-color="#FF8A3D"/><stop offset="1" stop-color="#8a2e12"/></radialGradient></defs><rect width="320" height="200" fill="url(#hso-n)"/><g fill="#fff" opacity=".8"><circle cx="30" cy="28" r="1.4"/><circle cx="88" cy="150" r="1.2"/><circle cx="140" cy="22" r="1.6"/><circle cx="214" cy="40" r="1.2"/><circle cx="284" cy="120" r="1.5"/><circle cx="58" cy="96" r="1"/><circle cx="252" cy="176" r="1.3"/></g><circle cx="242" cy="72" r="40" fill="url(#hso-p)"/><ellipse cx="242" cy="72" rx="64" ry="11" fill="none" stroke="#FFD9A0" stroke-width="3" opacity=".75" transform="rotate(-18 242 72)"/><path d="M0 160Q90 128 170 142T320 118" stroke="${h}" stroke-width="2" fill="none" stroke-dasharray="5 6" opacity=".7"/><g transform="translate(92 112) rotate(-28)"><path d="M0-34c14 11 21 25 21 42v12H-21V8c0-17 7-31 21-42z" fill="#E8E6FF" stroke="#A78BFF" stroke-width="2"/><circle cx="0" cy="-8" r="7" fill="#22D3EE" stroke="#0e5f70" stroke-width="2"/><path d="M-21 14L-35 30V42L-21 34zM21 14L35 30V42L21 34z" fill="#EC4899"/><path d="M-9 20c1 13 4 22 9 31 5-9 8-18 9-31z" fill="#FFB347"/></g>`);
META["spaceodyssey"]=["الشات يصوّت","اكتب ١ أو ٢ أو ٣ أو ٤"];
ART.colorrush = h => wrap(`<defs><linearGradient id="hcr-f" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#0B0618" stop-opacity=".88"/><stop offset=".5" stop-color="#0B0618" stop-opacity="0"/></linearGradient><style>@keyframes hcrB{0%,6%{opacity:0;transform:translateY(7px)}12%,34%{opacity:1;transform:none}40%,100%{opacity:0;transform:none}}.hcr-b{transform-box:fill-box;animation:hcrB 7.2s ease-in-out infinite;animation-play-state:var(--ps,running)}.hcr-b2{animation-delay:1.5s}.hcr-b3{animation-delay:3s}@media (prefers-reduced-motion:reduce){.hcr-b{animation:none;opacity:1}}</style></defs><image href="/color-rush3d-cover.webp" x="0" y="0" width="320" height="200" preserveAspectRatio="xMidYMid slice"/><rect width="320" height="200" fill="url(#hcr-f)"/><g class="hcr-b">${bubble(10, 66, 80, 'انضم', '#1c1234', '#F5C542')}</g><g class="hcr-b hcr-b2">${bubble(10, 94, 88, 'أزرق', '#1c1234', '#5EA8FF')}</g><g class="hcr-b hcr-b3">${bubble(10, 122, 66, '٧', '#1c1234', '#fff')}</g>`);
META["colorrush"]=["الشات يكتب","اسم اللون أو رقم المنصة"];
window.__hlobArt = ART;
window.ehsGameArt = ART; // يبقى مُصدَّراً: تستعمله صفحات إعداد الألعاب بعد استبدال تصميم الرئيسية

/* ---------- المتحكّم (Vanilla) ---------- */
const root = document.getElementById('pg-home');
const lb = root && root.querySelector('.hlob');
if (!lb) return;
const $ = (sel, from) => (from || lb).querySelector(sel);
const registry = root.querySelector('.games-grid.hlob-registry');
const gridEl = $('#hlob-grid');
const dlgOv = $('#hlob-dlg-ov');
const sceneEl = $('#hlob-scene');

const st = { q: '', cat: 'all', anim: 'a', paused: false, offscreen: false, hidden: false, reduce: false, detail: null };
let games = [];
let lastSig = '';
let lastOpener = null;

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n).toLocaleString('ar-EG');
const norm = s => (s || '').toLowerCase().replace(/[ً-ٰٟ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
const shortOf = d => d.split(/ — |!|\./)[0].trim();
const catById = id => categories.find(c => c.id === id);
let categories = CATEGORIES.slice();

// ---- قراءة سجل البطاقات الحقيقي (الاسم/الوصف/الترتيب/الشارات/الصيانة/التثبيت) ----
function readRegistry() {
  if (!registry) return [];
  const out = [];
  registry.querySelectorAll('.gcard[data-tag]').forEach(card => {
    const tag = card.getAttribute('data-tag');
    const nameEl = card.querySelector('.gcard-name');
    const descEl = card.querySelector('.gcard-desc');
    const slot = card.querySelector('[data-badge-slot]');
    const pin = card.querySelector('.gcard-pin-btn');
    const icon = card.querySelector('.gcard-icon');
    const rawDesc = (descEl ? descEl.textContent : '').replace(/\s+/g, ' ').trim();
    const category = card.getAttribute('data-category') || 'chat';
    const extra = (card.getAttribute('data-extra-cats') || '').split(/\s+/).filter(Boolean);
    const meta = META[tag] || [];
    const badge = slot ? (slot.classList.contains('maintenance') ? 'maintenance' : slot.classList.contains('new') ? 'new' : slot.classList.contains('update') ? 'update' : '') : '';
    out.push({
      tag, category, extra,
      name: (nameEl ? nameEl.textContent : tag).trim(),
      desc: rawDesc.replace(/ — /g, '، '),
      short: card.getAttribute('data-short') || shortOf(rawDesc),
      cmdLabel: meta[0] || '', cmd: meta[1] || '',
      off: card.classList.contains('disabled') || badge === 'maintenance',
      badge, pinned: !!(pin && pin.classList.contains('pinned')),
      icon: icon ? icon.innerHTML : ''
    });
  });
  categories = CATEGORIES.slice();
  out.forEach(g => { if (!catById(g.category)) categories.push({ id: g.category, name: g.category, hue: '#A78BFF' }); });
  out.forEach(g => { g.extra = (g.extra || []).map(x => { const c = categories.find(c => c.id === x || (x === '3d' && /3d|ثلاثي/i.test(c.id + ' ' + c.name))); return c && c.id !== g.category ? c.id : null; }).filter(Boolean); });
  out.forEach(g => {
    const c = catById(g.category);
    g.catName = c.name; g.hue = c.hue;
    g.art = ART[g.tag] ? ART[g.tag](g.hue) : '';
  });
  return out;
}

const BADGE_TXT = { new: 'جديد', update: 'تحديث جديد', maintenance: '🚧 صيانة' };
const HEART = '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19.8S4.5 15.4 4.5 10.2A3.9 3.9 0 0 1 12 8.1a3.9 3.9 0 0 1 7.5 2.1c0 5.2-7.5 9.6-7.5 9.6z"/></svg>';

function artHtml(g) {
  if (g.art) return '<div class="hlob-art-in">' + g.art + '</div>';
  return '<div class="hlob-art-in hlob-art-fallback">' + g.icon + '</div>';
}

function matches(g) {
  if (st.cat !== 'all' && g.category !== st.cat && !(g.extra || []).includes(st.cat)) return false;
  const nq = norm(st.q);
  return !nq || norm(g.name + ' ' + g.desc + ' ' + g.cmd).includes(nq);
}

function cardHtml(g, i) {
  const hid = 'hlob-g-' + g.tag;
  return '<article class="hlob-card' + (g.off ? ' is-off' : '') + '" data-tag="' + esc(g.tag) + '" aria-labelledby="' + esc(hid) + '" style="animation-delay:' + Math.min(i, 12) * 28 + 'ms">' +
    '<div class="hlob-art">' + artHtml(g) +
    (g.badge ? '<span class="hlob-tag ' + g.badge + '">' + BADGE_TXT[g.badge] + '</span>' : '') +
    '<button type="button" class="hlob-pin' + (g.pinned ? ' pinned' : '') + '" data-hlob="pin" data-tag="' + esc(g.tag) + '" aria-pressed="' + (g.pinned ? 'true' : 'false') + '" aria-label="تثبيت ' + esc(g.name) + '" title="تثبيت باللعبة">' + HEART + '</button>' +
    (g.cmd ? '<div class="hlob-cmd"><i>' + esc(g.cmdLabel) + '</i><b>' + esc(g.cmd) + '</b></div>' : '') +
    '</div><div class="hlob-card-body">' +
    '<div class="hlob-cat"><span class="hlob-diamond" style="background:' + g.hue + '" aria-hidden="true"></span>' + esc(g.catName) + '</div>' +
    '<h3 id="' + esc(hid) + '">' + esc(g.name) + '</h3><p>' + esc(g.short) + '</p>' +
    '<div class="hlob-card-acts">' +
    '<button type="button" class="hlob-btn" data-hlob="start" data-tag="' + esc(g.tag) + '" aria-label="' + (g.off ? 'تحت الصيانة: ' : 'ابدأ لعبة ') + esc(g.name) + '">' + (g.off ? 'تحت الصيانة' : 'ابدأ اللعبة') + '</button>' +
    '<button type="button" class="hlob-btn-ghost" data-hlob="open" data-tag="' + esc(g.tag) + '" aria-haspopup="dialog" aria-label="تفاصيل لعبة ' + esc(g.name) + '">التفاصيل</button>' +
    '</div></div></article>';
}

function render(force) {
  games = readRegistry();
  if (st.cat !== 'all' && !catById(st.cat)) st.cat = 'all';
  const shown = games.filter(matches);
  const sig = JSON.stringify([st.q, st.cat, games.map(g => [g.tag, g.name, g.short, g.off, g.badge, g.pinned, g.category])]);
  const cnt = id => games.filter(g => g.category === id || (g.extra || []).includes(id)).length;
  // الملخّص + شرائح الفئات (بطاقة ستريمر)
  const sum = $('#hlob-summary');
  if (sum) sum.textContent = games.length ? '+60 لعبة — ' + num(categories.length) + ' فئات' : '';
  const chips = $('#hlob-catchips');
  if (chips) chips.innerHTML = categories.map(c => '<button type="button" class="hlob-catchip" data-hlob="cat" data-cat="' + esc(c.id) + '"><span class="hlob-diamond" style="background:' + c.hue + '" aria-hidden="true"></span>' + esc(c.name) + '<small>' + num(cnt(c.id)) + '</small></button>').join('');
  // الفلاتر
  const fl = $('#home-lib-filters');
  if (fl) fl.innerHTML = [{ id: 'all', name: 'الكل', hue: '#EDE9FF', n: '+60' }].concat(categories.map(c => ({ id: c.id, name: c.name, hue: c.hue, n: cnt(c.id) }))).map(f =>
    '<button type="button" class="home-lib-filter' + (st.cat === f.id ? ' active' : '') + '" data-filter="' + esc(f.id) + '" data-hlob="filter" aria-pressed="' + (st.cat === f.id ? 'true' : 'false') + '"><span class="hlob-diamond" style="background:' + f.hue + '" aria-hidden="true"></span>' + esc(f.name) + '<small>' + (typeof f.n === 'number' ? num(f.n) : f.n) + '</small></button>'
  ).join('');
  const rb = $('#hlob-reset'); if (rb) rb.classList.toggle('on', st.cat !== 'all' || !!st.q);
  const cl = $('.hlob-search'); if (cl) cl.classList.toggle('has-q', !!st.q);
  const lbl = $('#home-lib-count');
  if (lbl) lbl.textContent = !games.length ? '' : shown.length === games.length ? '+60 لعبة' : num(shown.length) + ' لعبة';
  const empty = $('#hlob-empty'); if (empty) empty.classList.toggle('on', !!games.length && !shown.length);
  if (force || sig !== lastSig) {
    lastSig = sig;
    gridEl.setAttribute('data-anim', st.anim);
    gridEl.innerHTML = shown.map(cardHtml).join('');
  }
  if (st.detail) fillDetail();
}

function bump() { st.anim = st.anim === 'a' ? 'b' : 'a'; }
function setCat(cat) { st.cat = cat; bump(); render(true); }
function resetAll() { st.q = ''; st.cat = 'all'; const i = $('#hlob-q'); if (i) i.value = ''; bump(); render(true); }

// ---- تشغيل اللعبة عبر بطاقة السجل الحقيقية (فتصلها حراسة الصيانة وكل منطق اللعبة كما هو) ----
function launch(tag) {
  const card = registry && registry.querySelector('.gcard[data-tag="' + (window.CSS && CSS.escape ? CSS.escape(tag) : tag) + '"]');
  if (card) card.click();
}
function togglePin(tag) {
  const card = registry && registry.querySelector('.gcard[data-tag="' + (window.CSS && CSS.escape ? CSS.escape(tag) : tag) + '"]');
  const btn = card && card.querySelector('.gcard-pin-btn');
  if (btn) btn.click();
}

// ---- التمرير ----
function scrollToId(id) {
  const el = document.getElementById(id); if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 72;
  window.scrollTo({ top, behavior: st.reduce ? 'auto' : 'smooth' });
}

// ---- نافذة التفاصيل ----
// ---- تفاصيل ألعاب الستريمر: فكرة اللعبة وطريقة لعبها (مأخوذة من منطق كل لعبة) ----
const GAME_DETAILS = {"colorrush":{"idea":"على الشاشة العملاقة يظهر لون مطلوب، والملعب منصات ملونة مرقّمة. كل لاعب يختار المنصة الصحيحة من الشات قبل انتهاء المؤقت. من يختار منصة بلون خاطئ أو لا يختار شيئاً يسقط وتهبط المنصات الخاطئة، وتستمر الجولات حتى يبقى لاعب واحد هو الفائز.","how":["ينضم المتابعون بكلمة الانضمام (الافتراضية «انضم») فتظهر شخصياتهم بأسمائهم وصورهم في منطقة الانتظار (حتى 200 لاعب افتراضياً، قابل للرفع حتى 400).","يبدأ الستريمر المباراة بعد اختيار وضع اللعب: الكلاسيكي (اسم اللون أو رقم المنصة)، خداع الألوان (لون الخط لا معنى الكلمة)، ذاكرة الألوان (رقم المنصة بعد اختفاء الألوان)، التركيز الاحترافي (درجات متقاربة من لون واحد).","في كل جولة يكتب اللاعب اسم اللون أو رقم المنصة قبل انتهاء المؤقت، وله أن يغيّر اختياره ما دام الوقت مفتوحاً. أرقام المنصات تتغير بين الجولات ولا ترتبط بلون ثابت.","أوقات الجولات الافتراضية بالثواني: 10 ثم 6 ثم 4 ثم 2 ثم 3، ثم 3 للجولات التالية، وتُعدَّل من إعدادات اللعبة.","من اختار المنصة الصحيحة يتأهل، ومن اختار خطأً أو لم يختر يُقصى مع هبوط المنصات الخاطئة. إن أصاب الجميع يتأهل الجميع، وإن أخطأ الجميع أو لم يختر أحد تُعاد الجولة بنفس اللاعبين.","آخر لاعب متبقٍ يفوز ويُتوَّج على منصة الفوز. أزرار الهيدر: الرئيسية، طرد لاعب، لاعب متأخر، ريست."]},"main":{"idea":"يختار الستريمر كلمة سرية، والمتابعون المنضمّون يخمنونها من شات البث، وبعد كل تخمين تتلوّن حروفه لتدلّهم على الاتجاه الصحيح.","how":["يكتب الستريمر الكلمة السرية ويفتح باب الانضمام.","ينضم المتابعون بكلمة الدخول.","يبدأ الراوند ويظهر عدد حروف الكلمة.","أي تخمين بنفس عدد حروف الكلمة يظهر ملوّناً: أخضر = حرف صحيح بمكانه، برتقالي = موجود لكن بمكان آخر، رمادي = غير موجود.","أول من يكتب الكلمة كاملة يفوز بالراوند."]},"guessword":{"idea":"النظام (أو الستريمر) يحدد كلمة سرية، ويظهر للمتابعين تلميح مرتبط بها. أول متابع يكتب الكلمة بالضبط يفوز.","how":["يختار الستريمر طريقة تحديد الكلمة: إدخال يدوي (مع تلميح اختياري) أو موضوع عشوائي من بنك كلمات جاهز بتلميح مرتبط بالإجابة.","ينضم المتابعون بكلمة مفتاحية.","يبدأ الراوند ويظهر التلميح وعدد الحروف.","المتابعون يخمنون في الشات.","الكلمة لا تظهر لأحد حتى تُحَل."]},"wai":{"idea":"يكتب الستريمر وصفاً لشخصية أو شيء سري (يظهر على الشاشة) والمتابعون يخمنون من هو من الشات.","how":["يكتب الستريمر اسم الشخصية سراً ثم وصفها (دون ذكر الاسم) ويظهر الوصف للجميع.","ينضم المتابعون بكلمة الدخول.","يخمنون من الشات؛ لكل متابع عدد محاولات محدد في الإعدادات.","اختيارياً: تلميح إضافي يظهر بعد أول محاولة خاطئة."]},"rw":{"idea":"يكتب الستريمر كلمة تظهر على الشاشة، وأول متابع يكتب عكسها حرفاً بحرف يفوز.","how":["يكتب الستريمر الكلمة ويبدأ الراوند.","ينضم المتابعون بكلمة الدخول.","يكتب المتابعون الكلمة معكوسة الترتيب.","التحقق يكون بمطابقة العكس بالضبط."]},"lsc":{"idea":"يكتب الستريمر كلمة سرية فتُبعثَر حروفها تلقائياً ويظهر للمتابعين، وأول من يرتبها ويكتب الكلمة الصحيحة يفوز.","how":["يكتب الستريمر كلمة من 3 إلى 10 حروف (سرية).","يبعثر النظام الحروف ويعرضها للجميع.","ينضم المتابعون ثم يحاولون ترتيبها.","اختيارياً: تلميح لموضع حرف بعد وقت معين."]},"wr":{"idea":"تظهر جملة أو كلمة سرية للجميع، وأول متابع يكتبها بالضبط بلا أي خطأ يفوز.","how":["يكتب الستريمر جملة أو كلمة ويبدأ الراوند.","تظهر لكل المتابعين على الشاشة.","ينضم المتابعون ثم يكتبون النص بسرعة.","أي خطأ في الحروف يُبطل المحاولة."]},"ll":{"idea":"سلسلة كلمات: كل لاعب يجيب كلمة تبدأ بآخر حرف من الكلمة السابقة، ومن يخطئ أو يكرر أو ينتهي وقته يُقصى.","how":["يكتب الستريمر الكلمة الأولى للسلسلة.","ينضم المتابعون ثم يأتي دور كل لاعب بالتتابع.","صاحب الدور له مدة محددة (الافتراضي في وصف اللعبة: 10 ثوانٍ) ليكتب كلمة تبدأ بآخر حرف.","الكلمة الخاطئة أو المكررة أو انتهاء الوقت = إقصاء.","تستمر السلسلة حتى يبقى لاعب واحد."]},"ig":{"idea":"تظهر إيموجيات ترمز لكلمة سرية (دولة، أكلة، حيوان، مهنة، رياضة أو شيء) والمتابعون يخمنونها من الشات.","how":["يختار الستريمر فئة أو أكثر ومستوى الصعوبة (سهل 100 / متوسط 200 / صعب 300 نقطة).","ينضم المتابعون بكلمة الدخول.","تُعرض الإيموجيات ويخمّن المتابعون.","اللعبة 10 جولات، وكل جولة بسؤال عشوائي لا يتكرر حتى تنتهي القائمة."]},"draw":{"idea":"يرسم الستريمر بنفسه على لوحة بيضاء، والمتابعون يخمنون ما يرسمه من الشات.","how":["يحدد الستريمر الشيء الذي سيرسمه.","ينضم المتابعون.","يرسم الستريمر على اللوحة ويشاهد الجمهور الخطوط تظهر مباشرة.","المتابعون يكتبون تخميناتهم أثناء الرسم."]},"pgs":{"idea":"يكتب الستريمر اسم منتج وسعره سراً، والمتابعون يخمنون السعر، وأقرب تخمين للسعر الحقيقي يفوز.","how":["يدخل الستريمر اسم المنتج (يظهر للمتابعين) والسعر الحقيقي (مخفي عن الجميع).","ينضم المتابعون.","يكتب كل متابع تخمينه رقماً؛ لكل متابع محاولتان فقط افتراضياً.","عند الكشف يُعرض السعر الحقيقي ويُحسب الأقرب."]},"tmr":{"idea":"يحدد الستريمر وقتاً سرياً (حتى 30 ثانية) والمتابعون يكتبون «وقف» في اللحظة التي يظنونها الأقرب إليه.","how":["يدخل الستريمر الوقت السري بالثواني (من 0.01 إلى 30).","ينضم المتابعون بكلمة الدخول.","يبدأ العدّاد ويكتب كل متابع «وقف» عندما يعتقد أنه وصل للوقت المطلوب.","يُسجَّل وقت كل متابع مرة واحدة فقط.","عند توقف العدّاد يظهر الوقت السري وتُرتَّب المحاولات حسب القرب."]},"hq":{"idea":"خزنة برمز سري من 3 أرقام. الجميع يجرّب من الشات ويقرأ نتائج محاولات بعضهم ليستنتج الرمز ويفتح الخزنة قبل غيره.","how":["ينضم المتابعون بكلمة الدخول.","يرسل كل لاعب رمزاً من 3 أرقام.","يعرض النظام النتيجة: الأرقام الصحيحة بمكانها أولاً، ثم الأرقام الموجودة في أماكن مختلفة دون عدّ رقم مرتين.","يقرأ الجميع نتائج الجميع ويستفيدون منها.","من يفتح الخزنة أولاً يكسب نقاطها."]},"tt10":{"idea":"سؤال له قائمة من 10 إجابات صحيحة، والمتابعون يكتبون إجاباتهم، وكل إجابة صحيحة تكشف مكانها في القائمة وتمنح كاتبها نقاطاً.","how":["3 جولات، في كل جولة سؤال بقائمة من 10 إجابات (من بنك 40 سؤالاً).","أي متابع يكتب إجابة صحيحة يأخذ نقاطها فوراً وتنكشف في القائمة.","تنتهي الجولة بكشف كل الإجابات أو بانتهاء المؤقت أو بضغط المضيف «إنهاء الجولة».","تُجمع النقاط عبر الجولات الثلاث."]},"ek":{"idea":"يكتب الستريمر ثلاث قصص عن نفسه، إحداها كذبة، والمشاهدون يصوّتون من الشات لكشف الكذبة.","how":["ينضم المتابعون بكلمة الدخول.","يعرض الستريمر ثلاث قصص (1، 2، 3) وواحدة منها كذبة.","يصوّت كل مشاهد بكتابة 1 أو 2 أو 3 قبل انتهاء الوقت.","يكشف الستريمر الكذبة ويحصل من كشفها على نقاط.","اختيارياً: وضع «متأكد» لمضاعفة المخاطرة."]},"wesh":{"idea":"مشهد ثلاثي الأبعاد فيه عناصر مرقّمة؛ يتغيّر شيء واحد خلف غطاء قصير، ومن يحدد رقم العنصر ونوع التغيير بالشات قبل الجميع يفوز. لعبة صامتة بالكامل.","how":["ينضم المتابعون بكلمة الدخول.","تظهر العناصر المرقّمة لفترة مراقبة ثم يغطيها ستار قصير.","يتغير شيء واحد خلف الغطاء.","يكتب المتابع رقم العنصر ونوع التغيير بالشات.","تتكرر الجولات (الافتراضي 8 جولات)."]},"cr":{"idea":"كل متسابق ينضم فيحصل على سيارة. كل رسالة شات منه تدفع سيارته خطوة، وكل هدية دفعة أكبر. أول سيارة تصل خط النهاية تفوز.","how":["ينضم المتابعون بكلمة الدخول ويحصل كل واحد على سيارة.","يبدأ السباق على مضمار بطول محدد بعدد الخطوات.","كل رسالة شات عادية من متسابق = خطوة لسيارته.","الهدايا تمنح دفعة أكبر.","أول سيارة تعبر خط النهاية تفوز."]},"battery":{"idea":"بطارية واحدة مشتركة بين كل المشاهدين. كل من يكتب «اشحن» يشحنها نسبة عشوائية، ومن تُوصلها رسالته إلى 100% يفوز.","how":["يبدأ الراوند وتظهر البطارية عند 0%.","كل رسالة «اشحن» تضيف نسبة عشوائية (2% أو 5% أو 10%).","الشحن مشترك: الجميع يشحن البطارية نفسها.","من يُكمل الـ100% بشحنته يفوز."]},"cs":{"idea":"أول متابع يكتب «تاج» يحصل على التاج ويبدأ عدّ تنازلي. أي متابع يقدر يسرقه بكتابة «اسرق». من يصمد المدة كاملة دون سرقة يفوز.","how":["ينضم المتابعون بكلمة الدخول.","أول من يكتب «تاج» يحصل على التاج ويبدأ العدّ (الافتراضي 5 ثوانٍ).","أي متابع آخر يكتب «اسرق» ينقل التاج إليه ويعيد العدّ.","إن مرّت المدة دون سرقة يفوز حامل التاج."]},"maze":{"idea":"متاهة جديدة كل جولة. كل متابع ينضم فيصبح له أفتار داخل المتاهة ويحركه بكلمات الاتجاه من الشات. أول من يصل إلى التاج يفوز.","how":["ينضم المتابعون بكلمة الدخول ويحصل كل واحد على أفتار.","تُرسم متاهة عشوائية بحجم يختاره الستريمر (صغيرة، متوسطة، كبيرة).","يكتب المتابع يمين أو يسار أو فوق أو تحت لتحريك أفتاره خطوة.","الاتجاه نحو جدار لا يحرّك الأفتار.","أول وصول للتاج يفوز."]},"rlgl":{"idea":"تتبدّل إشارة المرور بين أخضر وأحمر. تكتب كلمة الحركة في الأخضر فتتقدّم نحو خط النهاية، وإن كتبتها في الأحمر تُقصى فوراً.","how":["ينضم المتابعون بكلمة الدخول.","عند الأخضر: كل كتابة لكلمة الحركة تقدّمك خطوة نحو خط النهاية.","عند الأحمر: أي كتابة لكلمة الحركة = إقصاء فوري.","هناك مهلة سماح قصيرة بعد تغيّر الإشارة، وفاصل أدنى بين خطوتين للاعب نفسه.","أول من يصل لخط النهاية يفوز."]},"tug":{"idea":"فريقان مجسّمان ثلاثيا الأبعاد يشدّان حبلاً واحداً. كل كلمة سحب في الشات تزيد قوة فريقك، ومن يوصّل العقدة لنهاية الساحة يفوز بالنقاط كاملة.","how":["لكل فريق كلمة انضمام يحددها الستريمر؛ يكتب المتابع كلمة فريقه لينضم إليه.","يبدأ الشد وتكون العقدة في المنتصف.","كل رسالة سحب من لاعب تزيد قوة فريقه فتتحرك العقدة نحوه.","من توصل العقدة إلى طرف الساحة من جهته يفوز فريقه."]},"cannon":{"idea":"يكتب كل لاعب زاوية وقوة ويُطلق من المدفع. الستريمر يرمي عوائق في السماء والهدايا تحميك. الأبعد مسافة يفوز.","how":["ينضم المتابعون ويحصل كل منهم على شخصية.","يكتب اللاعب رقمين: الزاوية ثم القوة (مثال: 45 80).","تنطلق الشخصية بمسار منحنٍ.","الستريمر يرمي عوائق في السماء قد تعترض المسار.","الهدايا تمنح الحماية من العوائق.","تُقاس المسافة ويفوز الأبعد."]},"bomb":{"idea":"لاعبون مجسّمون وقنبلة بفتيل مشتعل. من معه القنبلة يكتب رقم لاعب آخر ليمررها له. من تنفجر عنده يُقصى، وآخر ناجٍ يفوز.","how":["ينضم المتابعون ويحصل كل واحد على رقم.","تبدأ القنبلة عند أحد اللاعبين وفتيلها مشتعل.","حاملها يكتب رقم لاعب آخر حي لتمريرها إليه.","إن انتهى الفتيل وهي معه تنفجر ويُقصى.","تستمر الجولات حتى يبقى ناجٍ واحد."]},"almeezan":{"idea":"ميزان ثلاثي الأبعاد: كل لاعب يختار كفّة يمين أو يسار بالشات، والكفّة الأثقل تخسّر لاعبيها. اختر الجهة الأخف وانجُ.","how":["ينضم المتابعون بكلمة الدخول (الافتراضية «انضم»).","في كل جولة يختار اللاعب يمين أو يسار خلال مهلة الاختيار.","تُحسب أوزان اللاعبين على كل كفّة.","الكفّة الأثقل يخسر لاعبوها قلباً (وفي جولات الخطر أكثر)، ومن تنتهي قلوبه يُقصى.","تتكرر الجولات حتى يبقى ناجٍ."]},"latatayeh":{"idea":"برج خشبي مرقّم بفيزياء حقيقية. صاحب الدور يكتب رقم القطعة في الشات فتُسحب فعلياً من البرج. إمّا يثبت البرج أو يسقط، ومن يُسقطه يخسر.","how":["ينضم المتابعون بكلمة الدخول (الافتراضية «برج»).","يُعلن دور لاعب.","يكتب رقم قطعة صالح فتُسحب من البرج.","يثبت البرج فينتقل الدور، أو يسقط فيخسر آخر من سحب.","الأرقام خارج النطاق تُرفض برسالة."]},"glz":{"idea":"جسر من ألواح الزجاج. تجيب على سؤال بخيارين: الإجابة الصحيحة تعبّرك على الزجاج السليم، والخاطئة ينكسر الزجاج تحتك وتسقط. آخر صامد يفوز.","how":["ينضم المتابعون بكلمة الدخول (الافتراضية «زجاج»).","يبدأ الستريمر الجولة فيظهر سؤال بخيارين ١ و٢.","يكتب المتابع رقم إجابته.","من يجب صحيحاً يتقدّم على الجسر، ومن يخطئ ينكسر تحته ويخرج.","تتكرر الأسئلة حتى يبقى آخر صامد."]},"volcanic-lands":{"idea":"سؤال في المنتصف وأربعة خيارات. اكتب رقم إجابتك لترفع برجك فوق اللافا، واللافا تصعد كل جولة حتى يبقى ناجٍ واحد.","how":["ينضم المتابعون بكلمة الدخول (الافتراضية «بركان»).","يظهر سؤال بأربعة خيارات.","الإجابة الصحيحة ترفع برج اللاعب.","بعد كل جولة ترتفع اللافا، ومن كان برجه عند مستواها أو أدنى منها يغرق ويخرج.","يستمر ذلك حتى يبقى ناجٍ واحد."]},"spaceodyssey":{"idea":"سباق فضائي ثلاثي الأبعاد بين فريقين. الشات يصوّت على إجابة كل سؤال، وتصويت الأغلبية يحدد إجابة الفريق، وكل إجابة صحيحة تقرّب سفينتكم من كوكب الكنز.","how":["ينضم المتابعون بكلمة فريقهم في الشات: الكلمة الأولى للفريق الأزرق والثانية للفريق الأحمر (تُضبط من شاشة الإعداد داخل اللعبة).","الفريقان يتناوبان على الأسئلة: الأزرق الأول، الأحمر الثاني، وهكذا.","يظهر سؤال بأربعة خيارات، ويصوّت أعضاء الفريق صاحب الدور فقط بكتابة رقم الخيار من ١ إلى ٤ في الشات. أصوات الفريق المنتظر تُتجاهل.","عند انتهاء مدة السؤال يُعتمد الخيار الأكثر أصواتاً. إذا كانت الإجابة صحيحة تُضاف النقاط والطاقة وتتحرك سفينة الفريق.","تمرّ السفن بمحطات وأحداث فضائية في الطريق، وتتغيّر الأدوار بعد كل إجابة.","يفوز أول فريق يصل إلى كوكب الكنز، أو الأعلى نقاطاً حسب إعدادات اللعبة، وعند التعادل تأتي أسئلة فاصلة."]},"harfnajat":{"idea":"فوق قمة بركانية يظهر حرف وفئة (حيوان، جماد، نبات، إنسان، بلاد). تجاوب من الشات خلال مدة محددة والستريمر يحكم. الرفض أو ضياع الوقت يرميك في اللافا، وآخر لاعب باقٍ يفوز.","how":["ينضم المتابعون بكلمة الدخول (الافتراضية «أنا»).","يظهر حرف وفئة لصاحب الدور.","يكتب إجابة تبدأ بالحرف وتنتمي للفئة خلال المهلة (الافتراضي 20 ثانية).","يحكم الستريمر بقبول الإجابة أو رفضها.","إجابة مرفوضة أو انتهاء الوقت = سقوط في اللافا.","يستمر الدور حتى يبقى لاعب واحد."]},"ev":{"idea":"الشات يصوّت لمن يتقدّم، وأقل لاعب أصواتاً في كل جولة يُقصى، حتى يبقى فائز واحد.","how":["ينضم المتابعون كلاعبين بكلمة الدخول (حتى أقصى عدد يحدده الستريمر).","في كل جولة يكتب المشاهدون اسم اللاعب الذي يريدونه أن يتقدّم.","عند انتهاء مدة الجولة يُقصى صاحب أقل الأصوات.","عند التعادل على الأقل: قرعة عشوائية، أو تمديد 10 ثوانٍ للتصويت بين المتعادلين فقط (حسب اختيار الستريمر).","تتكرر الجولات حتى يبقى لاعب واحد."]},"sniper":{"idea":"المتابع يختار رقم مربع يختبئ فيه من شبكة قابلة للتعديل (حتى 100 مربع)، والستريمر يحاول إقصاءه بأسلحته المتاحة.","how":["ينضم المتابعون بكلمة الدخول ثم يكتبون رقم المربع الذي يختبئون فيه.","يختار الستريمر سلاحاً ثم يضغط على مربع.","السنايبر يقصي مربعاً واحداً (طلقات افتراضياً 25)، والقنبلة تقصي 4 مربعات متجاورة (6 استعمالات)، والنيوك يقصي 6 مربعات متجاورة (4 استعمالات).","كل لاعب كان مختبئاً في مربع مصاب يُقصى.","يستمر حتى يبقى لاعب واحد."]},"rou":{"idea":"دائرة فيها أسماء المتابعين المنضمّين. تدور وتعتمد على الحظ لاختيار من يُقصى، حتى يبقى فائز واحد.","how":["ينضم المتابعون بكلمة الدخول ويظهرون كقطاعات في الدائرة.","يدور الروليت (مدة اللف تُضبط من الإعدادات).","من يستقر عليه المؤشر يُقصى.","تتكرر الجولات حتى يبقى لاعب واحد."]},"cw":{"idea":"كل متابع يأخذ دولة سرية عشوائية. الدائرة تختار شخصاً يقدر يقصي أي دولة يبيها، وآخر دولة تبقى تفوز.","how":["ينضم المتابعون بكلمة الدخول ويُوزَّع على كل واحد دولة سرية.","تدور الدائرة لتختار صاحب الدور.","صاحب الدور يختار دولة ليقصيها، وصاحبها السري يُقصى معها.","تتكرر الأدوار حتى تبقى دولة واحدة."]},"box":{"idea":"في كل دور يختار متابع صندوقاً من 1 إلى 3: صندوق إقصاء، صندوق حصانة، وصندوق فاضي. ترتيب الصناديق يتغير كل مرة.","how":["ينضم المتابعون بكلمة الدخول.","يأتي دور لاعب فيختار رقم صندوق (1 أو 2 أو 3) خلال المهلة.","يُفتح الصندوق: إقصاء أو حصانة أو لا شيء.","يُعاد خلط أماكن الصناديق في كل دور.","يستمر حتى يبقى لاعب واحد."]},"chairs":{"idea":"تدور دائرة بكل المشاركين ثم تظهر كراسي محدودة بأرقام عشوائية. أول من يكتب رقم الكرسي بالشات يحجزه وينجو، والباقي يُقصى حتى يبقى فائز واحد.","how":["ينضم المتابعون بكلمة الدخول.","تدور دائرة المشاركين.","تظهر كراسي أقل من عدد اللاعبين، لكل كرسي رقم عشوائي.","أول من يكتب رقم كرسي يحجزه وينجو.","من لم يحجز كرسياً يُقصى.","تتكرر الجولات بعدد كراسي أقل حتى يبقى فائز."]},"findball":{"idea":"الكورة تختبئ تحت أحد 3 أكواب ثم تتبادل الأماكن بسرعة تزيد كل جولة. خمّن رقم الكوب بالشات، ومن يخطئ يُقصى. ومن يرسل هدية بعد الإقصاء يرجع للعبة.","how":["ينضم المتابعون بكلمة الدخول.","تظهر الكورة تحت كوب ثم تُغطى.","تتبادل الأكواب أماكنها عدة مرات.","يكتب اللاعبون رقم الكوب (1 أو 2 أو 3).","من يخطئ يُقصى، ومن يصيب يكمل للجولة التالية بخلط أسرع."]},"hz":{"idea":"كل متابع يكتب الكلمة المفتاحية يختبئ تلقائياً بصندوق حظ عشوائي — حتى هو ما يعرف مكانه. الستريمر يضغط «ابدأ الراوند» وتختار اللعبة بنفسها صندوقاً بالحظ البحت. آخر صندوق يفوز.","how":["ينضم المتابعون بكلمة مفتاحية فقط ويُوزَّعون على صناديق عشوائية.","لا أحد يعرف في أي صندوق هو.","يضغط الستريمر «ابدأ الراوند» فيُختار صندوق بالصدفة ويُكشف من فيه ويُقصى.","تتكرر الضربات (عدد الضغطات يضبطه الستريمر).","يفوز صاحب آخر صندوق."]},"roulette3d":{"idea":"غرفة مظلمة ومصباح وطاولة. الأداة تدور وتختار لاعباً، ويكتب قراره بالشات: ١ خاطر أو ٢ لا تخاطر. آخر ناجٍ يفوز.","how":["ينضم المتابعون بكلمة الدخول (الافتراضية «دخول»).","تدور الأداة وتحدد لاعباً.","يكتب اللاعب المختار قراره: ١ أو ٢.","عند اختيار ١ يختار رقم اللاعب الذي يستهدفه فيُقصى رمزياً.","عند اختيار ٢ لا يحدث شيء.","تتكرر الجولات حتى يبقى لاعب واحد."]},"xo":{"idea":"بطولة إقصائية بالشات: يواجه كل متسابق خصماً عشوائياً على لوحة إكس أو، يكتب رقم المربع بدوره، والفائز يتأهل حتى يبقى بطل واحد يتوّج بالتاج.","how":["ينضم المتابعون بكلمة الدخول.","تُرتَّب المواجهات ويُسحب لكل متسابق خصم عشوائي.","يلعب كل طرف بدوره بكتابة رقم المربع (1–9) خلال مهلة الدور.","من يكوّن خطاً من ثلاث علاماته يفوز ويتأهل.","تتكرر المراحل حتى يتبقى بطل واحد."]}};
function fillDetail() {
  const g = games.find(x => x.tag === st.detail);
  if (!g) { closeDetail(true); return; }
  $('#hlob-dlg-art-in').innerHTML = artHtml(g);
  $('#hlob-dlg-cat').innerHTML = '<span class="hlob-diamond" style="background:' + g.hue + '" aria-hidden="true"></span>' + esc(g.catName);
  $('#dlg-title').textContent = g.name;
  $('#hlob-dlg-desc').textContent = g.desc;
  const info = $('#hlob-dlg-info'), gd = GAME_DETAILS[g.tag];
  info.innerHTML = gd ? '<section><h4>💡 فكرة اللعبة</h4><p>' + esc(gd.idea) + '</p></section><section><h4>🎮 طريقة اللعب</h4><ol>' + gd.how.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol></section>' : '';
  info.style.display = gd ? '' : 'none';
  const cmd = $('#hlob-dlg-cmd');
  cmd.style.display = g.cmd ? '' : 'none';
  cmd.innerHTML = '<i>' + esc(g.cmdLabel) + '</i><b>' + esc(g.cmd) + '</b>';
  const sb = $('#hlob-dlg-start');
  sb.textContent = g.off ? 'تحت الصيانة' : 'ابدأ الإعداد';
  sb.setAttribute('data-tag', g.tag);
}
function openDetail(tag, opener) {
  st.detail = tag; lastOpener = opener || null;
  fillDetail();
  if (!st.detail) return;
  dlgOv.classList.add('on');
  document.documentElement.style.overflow = 'hidden';
  setTimeout(() => { const b = $('#dlg-close'); if (b) b.focus(); }, 30);
}
function closeDetail(silent) {
  st.detail = null;
  dlgOv.classList.remove('on');
  document.documentElement.style.overflow = '';
  const opener = lastOpener;
  lastOpener = null;
  if (!silent && opener && document.contains(opener)) setTimeout(() => { try { opener.focus(); } catch (e) {} }, 30);
}

// ---- مشهد البطل ----
function buildScene() {
  const P = '#A78BFF', K = '#EC4899', F = 'font-family="Tajawal,sans-serif"';
  const msgs = [['@reem_x', 'بنفسجي', P, 296], ['@abu_fahad', 'وردي', K, 144], ['@sara.q', 'بنفسجي', P, 266], ['@m7md_99', 'بنفسجي', P, 236], ['@nouf', 'وردي', K, 114]];
  const an = (n, o) => 'style="animation:' + n + ' 10s cubic-bezier(.45,.05,.25,1) infinite;animation-play-state:var(--ps,running);animation-delay:var(--dl,0s);' + (o ? 'transform-box:view-box;transform-origin:' + o + ';' : '') + '"';
  let css = '', chat = '', fly = '', slots = '';
  msgs.forEach(([u, t, c, sx], i) => {
    const y = 84 + i * 62, ti = 4 + i * 5, a = 34 + i, b = a + 10, cy = y + 23, dx = sx - 558, dy = 300 - cy;
    css += '@keyframes hm' + i + '{0%,' + ti + '%{opacity:0;transform:translateX(36px)}' + (ti + 3) + '%{opacity:1;transform:none}' + (32 + i) + '%{opacity:1}' + (36 + i) + '%{opacity:.38}88%{opacity:.38;transform:none}93%,100%{opacity:0;transform:none}}';
    css += '@keyframes ht' + i + '{0%,' + a + '%{opacity:0;transform:translate(0,0)}' + (a + .6) + '%{opacity:1;transform:translate(0,0)}' + ((a + b) / 2) + '%{transform:translate(' + dx / 2 + 'px,' + (dy / 2 - 70) + 'px)}' + b + '%{opacity:1;transform:translate(' + dx + 'px,' + dy + 'px)}' + (b + 1) + '%,100%{opacity:0;transform:translate(' + dx + 'px,' + dy + 'px)}}';
    css += '@keyframes hs' + i + '{0%,' + b + '%{opacity:0}' + (b + .6) + '%{opacity:1}86%{opacity:1}91%,100%{opacity:0}}';
    chat += '<g ' + an('hm' + i) + '><rect x="430" y="' + y + '" width="150" height="46" rx="14" fill="#1c1234" stroke="rgba(167,139,255,.18)"/><circle cx="558" cy="' + cy + '" r="11" fill="' + c + '"/><text x="538" y="' + (y + 17) + '" text-anchor="end" ' + F + ' font-size="11" font-weight="700" fill="#A99BD0">' + u + '</text><text x="538" y="' + (y + 36) + '" text-anchor="end" ' + F + ' font-size="15" font-weight="800" fill="#EDE9FF">' + t + '</text></g>';
    fly += '<circle cx="558" cy="' + cy + '" r="12" fill="' + c + '" stroke="#0b0518" stroke-width="3" ' + an('ht' + i) + '/>';
    slots += '<circle cx="' + sx + '" cy="300" r="13" fill="' + c + '" stroke="#0b0518" stroke-width="3" ' + an('hs' + i) + '/>';
  });
  css += '@keyframes hrope{0%,50%{transform:translateX(0)}54%{transform:translateX(-7px)}58%{transform:translateX(6px)}61%{transform:translateX(2px)}68%,86%{transform:translateX(34px)}96%,100%{transform:translateX(0)}}';
  css += '@keyframes hhalo{0%,67%{opacity:0;transform:scale(.6)}69%{opacity:.9;transform:scale(.7)}80%,100%{opacity:0;transform:scale(1.25)}}';
  css += '@keyframes hbeam{0%,66%{opacity:0}70%,84%{opacity:1}90%,100%{opacity:0}}';
  css += '@keyframes hlab{0%,68%{opacity:0;transform:translateY(8px)}71%,86%{opacity:1;transform:none}90%,100%{opacity:0;transform:none}}';
  const tok = (x, c) => '<circle cx="' + x + '" cy="300" r="13" fill="' + c + '" stroke="#0b0518" stroke-width="3"/><path d="M' + (x - 5) + ' 296 a6 6 0 0 1 8 -4" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>';
  return '<svg viewBox="0 0 600 460" width="100%" height="100%" direction="ltr" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="hbm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C4B0FF" stop-opacity="0"/><stop offset="1" stop-color="#C4B0FF" stop-opacity=".22"/></linearGradient></defs><style>' + css + '</style>' +
    '<rect x="416" y="36" width="178" height="388" rx="20" fill="#110922" stroke="rgba(167,139,255,.12)"/>' +
    '<text x="576" y="62" text-anchor="end" ' + F + ' font-size="13" font-weight="700" fill="#A99BD0">شات البث</text>' + chat +
    '<ellipse cx="205" cy="318" rx="196" ry="44" fill="#130a25"/><ellipse cx="205" cy="318" rx="196" ry="44" fill="none" stroke="rgba(167,139,255,.14)"/>' +
    '<polygon points="296,40 364,40 404,330 256,330" fill="url(#hbm)" ' + an('hbeam') + '/>' +
    '<line x1="205" y1="262" x2="205" y2="352" stroke="#3b2870" stroke-width="2" stroke-dasharray="4 6"/>' +
    '<line x1="236" y1="318" x2="236" y2="350" stroke="' + P + '" stroke-width="3" stroke-linecap="round"/><line x1="174" y1="318" x2="174" y2="350" stroke="' + K + '" stroke-width="3" stroke-linecap="round"/>' +
    '<text x="300" y="384" text-anchor="middle" ' + F + ' font-size="15" font-weight="800" fill="' + P + '">بنفسجي</text><text x="110" y="384" text-anchor="middle" ' + F + ' font-size="15" font-weight="800" fill="#F472B6">وردي</text>' +
    '<circle cx="330" cy="300" r="86" fill="none" stroke="#C4B0FF" stroke-width="3" ' + an('hhalo', '330px 300px') + '/>' +
    '<g ' + an('hrope') + '><path d="M18 300 Q205 309 392 300" fill="none" stroke="#C4B0FF" stroke-width="6" stroke-linecap="round"/><path d="M18 300 Q205 309 392 300" fill="none" stroke="#1c1234" stroke-width="6" stroke-dasharray="3 7"/>' +
    '<path d="M205 304 v-42 l28 12 -28 12" fill="#EDE9FF"/>' + tok(54, K) + tok(84, K) + tok(326, P) + tok(356, P) + slots + '</g>' + fly +
    '<g ' + an('hlab') + '><rect x="262" y="214" width="136" height="36" rx="18" fill="#7C3AED"/><text x="330" y="237" text-anchor="middle" ' + F + ' font-size="15" font-weight="800" fill="#fff">فاز البنفسجي</text></g></svg>';
}

function updateMotion() {
  const running = !st.reduce && !st.paused && !st.offscreen && !st.hidden;
  sceneEl.style.setProperty('--ps', running ? 'running' : 'paused');
  sceneEl.style.setProperty('--dl', st.reduce ? '-7.4s' : '0s');
  const stopped = st.reduce || st.paused;
  const btn = $('#hlob-pause');
  if (btn) {
    btn.setAttribute('aria-pressed', stopped ? 'true' : 'false');
    btn.setAttribute('aria-label', st.reduce ? 'الحركة متوقفة حسب إعداداتك' : st.paused ? 'تشغيل حركة المشهد' : 'إيقاف حركة المشهد');
    $('#hlob-pause-txt').textContent = st.reduce ? 'الحركة متوقفة' : st.paused ? 'شغّل المشهد' : 'أوقف الحركة';
  }
}

// ---- مساحة الكتلة العلوية اليمنى (☰ + اسم اليوزر) داخل الشريط ----
function syncCluster() {
  const cl = document.getElementById('top-right-cluster');
  let px = 0;
  if (cl && document.body.classList.contains('hlob-home')) {
    const r = cl.getBoundingClientRect();
    if (r.width > 0) px = Math.ceil(r.width + (window.innerWidth <= 480 ? 10 : 16) + 12);
  }
  lb.style.setProperty('--hlob-cl', px + 'px');
}

// ---- الأحداث (تفويض) ----
root.addEventListener('click', e => {
  const t = e.target.closest('[data-hlob]');
  if (!t || !root.contains(t)) return;
  const a = t.getAttribute('data-hlob'), tag = t.getAttribute('data-tag');
  switch (a) {
    case 'top': e.preventDefault(); window.scrollTo({ top: 0, behavior: st.reduce ? 'auto' : 'smooth' }); break;
    case 'modes': scrollToId('modes'); break;
    case 'library': scrollToId('library'); break;
    case 'cat': setCat(t.getAttribute('data-cat')); scrollToId('library'); break;
    case 'filter': setCat(t.getAttribute('data-filter')); break;
    case 'reset': resetAll(); break;
    case 'clear': st.q = ''; { const i = $('#hlob-q'); if (i) { i.value = ''; i.focus(); } } bump(); render(true); break;
    case 'open': openDetail(tag, t); break;
    case 'start': launch(tag); break;
    case 'pin': togglePin(tag); break;
    case 'dlg-start': { const g = tag; closeDetail(true); launch(g); break; }
    case 'dlg-close': closeDetail(); break;
    case 'dlg-bg': if (e.target === t) closeDetail(); break;
    case 'pause': if (!st.reduce) { st.paused = !st.paused; updateMotion(); } break;
    case 'tug': if (games.some(g => g.tag === 'tug')) openDetail('tug', t); else scrollToId('library'); break;
  }
});
const qInput = $('#hlob-q');
if (qInput) qInput.addEventListener('input', () => { st.q = qInput.value; bump(); render(true); });
document.addEventListener('keydown', e => {
  if (!st.detail) return;
  if (e.key === 'Escape') { e.preventDefault(); closeDetail(); return; }
  if (e.key === 'Tab') {
    const f = Array.from(dlgOv.querySelectorAll('button')).filter(b => b.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    else if (!dlgOv.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  }
});

// ---- المزامنة مع السجل (شارات المالك/الصيانة/الترتيب/التثبيت) ----
let raf = 0;
const schedule = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; render(false); }); };
if (registry && 'MutationObserver' in window) new MutationObserver(schedule).observe(registry, { subtree: true, childList: true, attributes: true, characterData: true });

// ---- الحركة/الحجم/الرؤية ----
const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
if (mq) { st.reduce = mq.matches; (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(() => { st.reduce = mq.matches; updateMotion(); }); }
document.addEventListener('visibilitychange', () => { st.hidden = document.hidden; updateMotion(); });
if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { st.offscreen = !en.isIntersecting; updateMotion(); }, { threshold: 0.05 }).observe(sceneEl);
window.addEventListener('resize', syncCluster);
const cluster = document.getElementById('top-right-cluster');
if (cluster && 'ResizeObserver' in window) new ResizeObserver(syncCluster).observe(cluster);
if ('MutationObserver' in window) new MutationObserver(syncCluster).observe(document.body, { attributes: true, attributeFilter: ['class'] });

// ---- واجهة عامة تستعملها بقية الموقع ----
window.ehsGameArt = ART;
window.homeApplyFilter = cat => setCat(cat || 'all');
window.lobbyGoLibrary = () => scrollToId('library');
window.lobbyRender = () => render(true);
window.lobbyState = () => ({ q: st.q, cat: st.cat, shown: gridEl.children.length, total: games.length, detail: st.detail });

sceneEl.innerHTML = buildScene();
updateMotion();
render(true);
syncCluster();
})();
