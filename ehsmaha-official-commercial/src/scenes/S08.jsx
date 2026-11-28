import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Stage, Grain } from '../ui/Bg.jsx';
import { Screen, Chip } from '../ui/Screen.jsx';
import { Words } from '../ui/Text.jsx';
import { C, FONT } from '../lib/theme.js';
import { P, E, lerp } from '../lib/anim.js';
import { useLayout } from '../lib/layout.js';
import { useSceneFrame } from '../lib/scene.js';
// SCENE 08 (43–50 s): game library montage (real captures) → platform features typographic stack over real pages.
const CUTS = [ // [still (real capture), label, focus]
  ['img/games/tug_b.png', 'شد الحبل', '70% 30%'], ['img/games/colorrush_b.png', 'ركز باللون', '50% 60%'], ['img/games/findball_a.png', 'اعثر على الكورة', '25% 50%'], ['win/game3d.jpg', 'القنبلة المتحركة', '50% 60%'] ];
const FEATURES = ['ألعاب فردية', 'ألعاب جمعات', 'المستويات', 'لوحة المتصدرين', 'فعاليات الستريمرز', 'الإطارات الشخصية', 'تطبيق ويندوز'];
export const S08 = () => { const f = useSceneFrame(); const { u, w, h, isH, pick } = useLayout();
  const mont = f < 230; const seg = Math.min(3, Math.floor(f / 58)); const sf = f - seg * 58;
  const side = (i) => ['win/streamer.jpg', 'win/game3d.jpg', 'win/win.jpg'][i % 3];
  return (<AbsoluteFill><Stage intensity={0.6} />
    {mont && <AbsoluteFill>
      {CUTS.map(([src, label, focus], i) => { const on = seg === i; const t = P(sf, 0, 14, E.out); if (!on) return null;
        return <React.Fragment key={i}>
          <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: `translateX(${(1 - t) * pick(w * 0.12, w * 0.2, w * 0.2)}px)`, opacity: Math.min(1, t * 2) }}>
            <Screen still={src} pos={focus} w={pick(w * 0.6, w * 0.92, w * 0.9)} h={pick(h * 0.78, h * 0.46, h * 0.6)} radius={22} scale={lerp(1, 1.08, P(sf, 0, 58, E.io))} startFrom={0} style={{ transform: `perspective(${u(2400)}px) rotateY(${lerp(isH ? 7 : 0, 0, t)}deg)` }} /></AbsoluteFill>
          {isH && <div style={{ position: 'absolute', left: w * 0.035, top: h * 0.13, display: 'flex', flexDirection: 'column', gap: u(24) }}>
            {[1, 2].map((k) => <Screen key={k} still={side(i + k)} w={w * 0.19} h={h * 0.26} radius={16} pos="50% 0%" style={{ opacity: 0.55 * t, transform: `translateY(${(1 - t) * u(60)}px)` }} />)}</div>}
          <div dir="rtl" style={{ position: 'absolute', right: pick(w * 0.05, 0, 0), left: pick('auto', 0, 0), textAlign: pick('right', 'center', 'center'), bottom: pick(h * 0.07, h * 0.19, h * 0.05), opacity: t, transform: `translateY(${(1 - t) * u(30)}px)` }}>
            <Chip size={pick(40, 44, 36)} color={C.lavender}>{label}</Chip></div></React.Fragment>; })}
    </AbsoluteFill>}
    {!mont && <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', inset: 0, opacity: 0.28 }}><Screen still="win/streamer.jpg" w={w} h={h} radius={0} /></div>
      <div dir="rtl" style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: u(20), maxWidth: pick(w * 0.8, w * 0.9, w * 0.9), padding: u(20) }}>
        {FEATURES.map((t, i) => { const a = 236 + i * 9; const p = P(f, a, a + 18, E.back); const big = i === 6;
          return <div key={t} style={{ opacity: p, transform: `translateY(${(1 - p) * u(50)}px)` }}><Chip size={pick(big ? 58 : 50, 48, 44)} color={big ? C.signature : C.lavender}>{t}</Chip></div>; })}</div>
    </AbsoluteFill>}
    <Grain /></AbsoluteFill>); };
