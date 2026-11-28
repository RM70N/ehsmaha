import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Stage, Grain } from '../ui/Bg.jsx';
import { PlayerCard, PEOPLE } from '../ui/Chat.jsx';
import { Screen } from '../ui/Screen.jsx';
import { Words } from '../ui/Text.jsx';
import { C, FONT } from '../lib/theme.js';
import { P, E, lerp, range, rnd } from '../lib/anim.js';
import { useLayout } from '../lib/layout.js';
import { useSceneFrame } from '../lib/scene.js';
import { NUMBERS } from '../lib/timeline.js';
// SCENE 03 (9–14 s): three environments, one camera. Each figure is built inside the thing it counts.
const BIG = ({ n, label, f, a, size, color = C.white }) => { const t = P(f, a, a + 38, E.out); const v = Math.round(n * t);
  return <div dir="rtl" style={{ display: 'flex', alignItems: 'baseline', gap: size * 0.2, justifyContent: 'center' }}>
    <span style={{ font: `900 ${size}px ${FONT}`, color, fontVariantNumeric: 'tabular-nums', lineHeight: 1, letterSpacing: -size * 0.02 }}>{v}</span>
    <span style={{ font: `800 ${size * 0.34}px ${FONT}`, color: C.lavender }}>{label}</span></div>; };
const GAMES = ['countrywar', 'roulette', 'harf', 'tug', 'colorrush', 'findball', 'space', 'chairs', 'bomb', 'wordrace', 'tt10', 'balance'];
export const S03 = () => { const f = useSceneFrame(); const { u, w, h, isH, pick } = useLayout();
  const a = f < 100 ? 0 : f < 200 ? 1 : 2; const local = f - [0, 100, 200][a]; const fade = P(local, 0, 14) * (1 - P(local, 92, 102));
  const cam = (rx, ry, z) => `perspective(${u(1800)}px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(${z}px)`;
  const numSize = pick(u(300), u(250), u(230));
  return (<AbsoluteFill><Stage />
    <AbsoluteFill style={{ opacity: fade, perspective: u(2000), alignItems: 'center', justifyContent: 'center' }}>
      {a === 0 && <div style={{ position: 'absolute', transformStyle: 'preserve-3d', transform: `rotateX(${lerp(34, 18, P(local, 0, 100, E.io))}deg) rotateY(${lerp(-14, 6, P(local, 0, 100, E.io))}deg) translateZ(${lerp(-200, 120, P(local, 0, 100, E.io))}px)`, display: 'grid', gridTemplateColumns: `repeat(${pick(5, 3, 4)}, ${u(pick(300, 300, 230))}px)`, gap: u(26), opacity: 0.9 }}>
        {range(pick(15, 15, 12)).map((i) => { const p = PEOPLE[i % 12]; const t = P(local, i * 2, i * 2 + 18, E.back);
          return <div key={i} style={{ height: u(pick(180, 180, 140)), borderRadius: u(16), background: '#12082a', border: `${u(2)}px solid ${C.line}`, position: 'relative', overflow: 'hidden', opacity: t, transform: `translateZ(${(1 - t) * u(-300)}px)` }}>
            <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(135deg, ${[C.royal, C.deep, '#2a1257'][i % 3]}, #0f0720)` }} />
            <div style={{ position: 'absolute', top: u(12), right: u(14), padding: `${u(3)}px ${u(10)}px`, borderRadius: 6, background: C.signature, color: C.white, font: `800 ${u(15)}px ${FONT}` }}>LIVE</div>
            <div style={{ position: 'absolute', bottom: u(12), left: u(14), color: C.white, font: `700 ${u(18)}px ${FONT}`, direction: 'ltr' }}>{p.handle}</div></div>; })}</div>}
      {a === 1 && <div style={{ position: 'absolute', display: 'grid', gridTemplateColumns: `repeat(${pick(5, 2, 3)}, auto)`, gap: u(20), transform: cam(lerp(24, 10, P(local, 0, 100)), lerp(10, -6, P(local, 0, 100)), 0), opacity: 0.92 }}>
        {range(pick(15, 12, 12)).map((i) => <div key={i} style={{ opacity: P(local, i * 2, i * 2 + 16, E.back), transform: `translateY(${(1 - P(local, i * 2, i * 2 + 16, E.back)) * u(60)}px)` }}><PlayerCard p={PEOPLE[(i * 5) % 12]} size={pick(105, 100, 92)} /></div>)}</div>}
      {a === 2 && <div style={{ position: 'absolute', display: 'flex', gap: u(34), transformStyle: 'preserve-3d', transform: `translateX(${lerp(pick(u(900), u(500), u(500)), -pick(u(900), u(500), u(500)), P(local, 0, 100, E.io))}px) rotateY(${lerp(-26, -10, P(local, 0, 100))}deg)` }}>
        {range(8).map((i) => <Screen key={i} src={['clips/countrywar.mp4', 'clips/roulette.mp4', 'clips/harf.mp4', 'clips/home.mp4', 'clips/connect.mp4'][i % 5]} w={pick(u(430), u(330), u(330))} h={pick(u(300), u(420), u(420))} radius={20} startFrom={i * 7} style={{ opacity: 0.9, transform: `translateZ(${Math.sin(i) * u(60)}px)` }} />)}</div>}
    </AbsoluteFill>
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: fade, background: 'radial-gradient(ellipse 60% 40% at 50% 50%, rgba(11,6,24,.85), rgba(11,6,24,0) 70%)' }}>
      {a === 0 && <BIG n={NUMBERS.streamers} label="ستريمر" f={local} a={4} size={numSize} />}
      {a === 1 && <BIG n={NUMBERS.players} label="لاعب" f={local} a={4} size={numSize} />}
      {a === 2 && <div><BIG n={NUMBERS.games} label="لعبة" f={local} a={4} size={numSize} />
        <div dir="rtl" style={{ textAlign: 'center', font: `800 ${pick(u(64), u(60), u(54))}px ${FONT}`, color: C.white, marginTop: u(10), opacity: P(local, 30, 44) }}>تفاعلية</div></div>}
    </AbsoluteFill><Grain /></AbsoluteFill>); };
