import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Stage, Grain } from '../ui/Bg.jsx';
import { Screen } from '../ui/Screen.jsx';
import { Words, Fade } from '../ui/Text.jsx';
import { C, FONT } from '../lib/theme.js';
import { P, E, lerp } from '../lib/anim.js';
import { useLayout } from '../lib/layout.js';
import { useSceneFrame } from '../lib/scene.js';
// SCENE 09 (50–55 s): calmer. Desktop → phone → Windows app (real screens) retreat to reveal the line.
export const S09 = () => { const f = useSceneFrame(); const { u, w, h, isH, pick } = useLayout();
  const dev = P(f, 0, 30, E.out); const out = P(f, 120, 160, E.io); const phoneT = P(f, 36, 76, E.out); const winT = P(f, 70, 110, E.out);
  const dw = pick(w * 0.52, w * 0.9, w * 0.8), dh = pick(h * 0.62, h * 0.3, h * 0.44);
  return (<AbsoluteFill><Stage intensity={0.55} />
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: `scale(${lerp(1, 0.8, out)})`, opacity: 1 - out }}>
      <div style={{ position: 'relative', width: w, height: h }}>
        <div style={{ position: 'absolute', left: pick(w * 0.2, w * 0.05, w * 0.12), top: pick(h * 0.16, h * 0.14, h * 0.1), opacity: dev, transform: `translateY(${(1 - dev) * u(80)}px)` }}>
          <Screen still="img/home_desktop.png" chrome w={dw} h={dh} radius={22} pos="50% 0%" /></div>
        <div style={{ position: 'absolute', left: pick(w * 0.12, w * 0.58, w * 0.62), top: pick(h * 0.42, h * 0.3, h * 0.24), opacity: phoneT, transform: `translateY(${(1 - phoneT) * u(140)}px) rotate(${lerp(6, -3, phoneT)}deg)` }}>
          <Screen still="img/home_mobile.png" w={pick(u(250), u(260), u(220))} h={pick(u(520), u(540), u(460))} radius={44} pos="50% 0%" style={{ boxShadow: `0 ${u(40)}px ${u(90)}px rgba(2,0,8,.7), 0 0 0 ${u(10)}px #0e0820, 0 0 0 ${u(12)}px ${C.line}` }} /></div>
        <div style={{ position: 'absolute', left: pick(w * 0.52, w * 0.1, w * 0.42), top: pick(h * 0.46, h * 0.62, h * 0.52), opacity: winT, transform: `translateY(${(1 - winT) * u(120)}px)` }}>
          <Screen still="win/game3d.jpg" chrome w={pick(u(640), u(620), u(520))} h={pick(u(400), u(390), u(325))} radius={18} url="احسمها لويندوز" /></div>
      </div></AbsoluteFill>
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: u(34), flexDirection: 'column' }}>
      <Words text="مجانية بالكامل" start={128} size={pick(u(190), u(150), u(140))} stagger={9} dur={28} />
      <div dir="rtl" style={{ display: 'flex', gap: u(40), flexWrap: 'wrap', justifyContent: 'center', maxWidth: w * 0.9 }}>
        {['تسجيل مجاني', 'لعب مجاني', 'ربط بث بدون مفتاح API'].map((t, i) => <Fade key={t} start={160 + i * 10} dur={16}><div style={{ font: `800 ${pick(u(56), u(50), u(46))}px ${FONT}`, color: C.lavender }}>{t}</div></Fade>)}</div></AbsoluteFill>
    <Grain /></AbsoluteFill>); };
