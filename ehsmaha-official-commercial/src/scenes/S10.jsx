import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Stage, Grain } from '../ui/Bg.jsx';
import { Logo, Shards } from '../ui/Logo.jsx';
import { Chip } from '../ui/Screen.jsx';
import { Words, Fade } from '../ui/Text.jsx';
import { C, FONT } from '../lib/theme.js';
import { P, E, lerp } from '../lib/anim.js';
import { useLayout } from '../lib/layout.js';
import { useSceneFrame } from '../lib/scene.js';
// SCENE 10 (55–60 s): geometry gathers into the real logo → احسمها / tagline / ehsmaha.com / CTA. Holds clean to the last frame.
export const S10 = () => { const f = useSceneFrame(); const { u, w, h, isH, pick } = useLayout();
  const gather = P(f, 0, 44, E.io); const size = pick(u(430), u(420), u(360));
  return (<AbsoluteFill><Stage intensity={1.0} />
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: u(18), paddingBottom: pick(h * 0.02, h * 0.06, h * 0.02) }}>
      <div style={{ position: 'relative', width: size, height: size, marginBottom: u(12) }}><Shards progress={gather} radius={size * 0.64} count={18} seed={11} /><Logo size={size} reveal={P(f, 24, 56)} sweepAt={72} /></div>
      <Words text="احسمها" start={44} size={pick(u(170), u(170), u(140))} />
      <Fade start={70} dur={18}><div dir="rtl" style={{ font: `800 ${pick(u(62), u(58), u(50))}px ${FONT}`, color: C.lavender, textAlign: 'center' }}>خل جمهورك جزء من اللعبة.</div></Fade>
      <Fade start={96} dur={18} style={{ marginTop: u(14) }}><div style={{ font: `900 ${pick(u(84), u(80), u(70))}px ${FONT}`, color: C.white, direction: 'ltr', letterSpacing: u(2) }}>ehsmaha.com</div></Fade>
      <Fade start={118} dur={18} style={{ marginTop: u(10) }}><Chip size={pick(44, 46, 40)} color={C.signature} style={{ background: C.royal }}>ابدأ اللعب مجانًا</Chip></Fade></AbsoluteFill>
    <Grain /></AbsoluteFill>); };
