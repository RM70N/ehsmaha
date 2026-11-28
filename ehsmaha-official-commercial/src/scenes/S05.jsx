import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Stage, Grain } from '../ui/Bg.jsx';
import { Screen, Chip } from '../ui/Screen.jsx';
import { Words } from '../ui/Text.jsx';
import { C, FONT } from '../lib/theme.js';
import { P, E, lerp } from '../lib/anim.js';
import { useLayout } from '../lib/layout.js';
import { useSceneFrame } from '../lib/scene.js';
// SCENE 05 (22–29 s): حرب الدول — REAL round (index.html logic) with speed-ramped editing.
export const S05 = () => { const f = useSceneFrame(); const { u, w, h, isH, pick } = useLayout();
  const title = P(f, 0, 26, E.back) * (1 - P(f, 56, 72)); const grow = P(f, 28, 70, E.io); const zoom = lerp(1, 1.18, P(f, 300, 420, E.io));
  return (<AbsoluteFill><Stage intensity={0.5} />
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Screen src="clips/countrywar.mp4" w={lerp(pick(w * 0.38, w * 0.7, w * 0.7), pick(w * 0.9, w * 0.96, w * 0.92), grow)} h={lerp(pick(h * 0.42, h * 0.3, h * 0.4), pick(h * 0.9, h * 0.68, h * 0.88), grow)} radius={lerp(40, 14, grow)} scale={zoom} pos="50% 55%" playbackRate={1.35} /></AbsoluteFill>
    {/* title card merges into the real UI */}
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: title }}><div style={{ background: C.midnight, padding: `${u(26)}px ${u(80)}px`, borderRadius: u(30), border: `${u(3)}px solid ${C.signature}` }}><Words text="حرب الدول" start={4} size={pick(u(140), u(120), u(110))} /></div></AbsoluteFill>
    <div dir="rtl" style={{ position: 'absolute', left: 0, right: 0, bottom: pick(h * 0.035, h * 0.12, h * 0.03), display: 'flex', justifyContent: 'center', opacity: P(f, 90, 106) }}><Chip size={pick(32, 36, 30)} color={C.lavender}>حرب الدول</Chip></div>
    <Grain /></AbsoluteFill>); };
