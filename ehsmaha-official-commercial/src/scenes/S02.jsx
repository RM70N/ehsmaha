import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Stage, Grain } from '../ui/Bg.jsx';
import { Logo, Shards, KSAOutline } from '../ui/Logo.jsx';
import { Screen, Chip } from '../ui/Screen.jsx';
import { Words, Fade } from '../ui/Text.jsx';
import { C, FONT } from '../lib/theme.js';
import { P, E, lerp } from '../lib/anim.js';
import { useLayout } from '../lib/layout.js';
import { useSceneFrame } from '../lib/scene.js';
// SCENE 02 (4–9 s): shards lock into the real logo over a traced Kingdom contour → push into the real home page.
export const S02 = () => { const f = useSceneFrame(); const { u, w, h, isH, pick } = useLayout();
  const logoSize = pick(u(560), u(560), u(500)); const shard = P(f, 0, 62, E.io); const rev = P(f, 40, 86); const toHome = P(f, 118, 162, E.io);
  const logoY = lerp(0, pick(-h * 0.22, -h * 0.34, -h * 0.28), toHome); const logoS = lerp(1, pick(0.34, 0.4, 0.34), toHome);
  const ksaW = pick(u(900), u(900), u(760));
  return (<AbsoluteFill>
    <Stage intensity={1 - toHome * 0.5} />
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: 1 - toHome * 0.35 }}>
      <div style={{ position: 'absolute', transform: `translateY(${lerp(0, u(40), toHome)}px)`, opacity: 0.55 * (1 - toHome) }}><KSAOutline progress={P(f, 10, 90, E.io)} w={ksaW} sw={u(3)} /></div>
    </AbsoluteFill>
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: logoSize, height: logoSize, transform: `translateY(${logoY}px) scale(${logoS})` }}>
        <Shards progress={shard} radius={logoSize * 0.64} />
        <Logo size={logoSize} reveal={rev} sweepAt={96} /></div></AbsoluteFill>
    {/* real home page push-in */}
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: toHome, transform: `translateY(${(1 - toHome) * u(120)}px) scale(${lerp(0.92, 1, toHome)})`, top: pick(h * 0.06, h * 0.1, h * 0.06) }}>
      <Screen src="clips/home.mp4" chrome w={pick(w * 0.8, w * 0.92, w * 0.9)} h={pick(h * 0.66, h * 0.44, h * 0.52)} radius={26} url="ehsmaha.com" pos="50% 0%" startFrom={0} /></AbsoluteFill>
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: pick(h * 0.07, h * 0.17, h * 0.06), gap: u(16), flexDirection: 'column', opacity: P(f, 128, 142) }}>
      <Words text="احسمها" start={128} size={pick(u(120), u(150), u(104))} />
      <Fade start={140} dur={16}><div dir="rtl" style={{ font: `700 ${pick(u(46), u(48), u(40))}px ${FONT}`, color: C.lavender }}>منصة ألعاب تفاعلية للبثوث</div></Fade>
      <Fade start={156} dur={16}><Chip size={pick(34, 38, 32)} color={C.lavender}><span>سعودية 100%</span></Chip></Fade></AbsoluteFill>
    <Grain />
  </AbsoluteFill>); };
