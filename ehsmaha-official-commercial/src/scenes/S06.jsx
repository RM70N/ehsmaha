import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Stage, Grain } from '../ui/Bg.jsx';
import { Screen } from '../ui/Screen.jsx';
import { Words, Fade } from '../ui/Text.jsx';
import { C, FONT } from '../lib/theme.js';
import { P, E, lerp } from '../lib/anim.js';
import { useLayout } from '../lib/layout.js';
import { useSceneFrame } from '../lib/scene.js';
// SCENE 06 (29–36 s): الغرفة المظلمة — REAL roulette3d round. Safe, non-violent beats only (table, selection, decision UI, result).
export const S06 = () => { const f = useSceneFrame(); const { u, w, h, isH, pick } = useLayout();
  const reveal = P(f, 0, 40, E.out);
  return (<AbsoluteFill style={{ background: '#05020b' }}>
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Screen src="clips/roulette.mp4" w={pick(w * 0.92, w * 0.96, w * 0.94)} h={pick(h * 0.88, h * 0.62, h * 0.84)} radius={18} playbackRate={1.2} scale={lerp(1.0, 1.1, P(f, 0, 400, E.io))} style={{ opacity: reveal }} /></AbsoluteFill>
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: pick(h * 0.08, h * 0.2, h * 0.08), background: 'linear-gradient(to top, rgba(5,2,11,.8), rgba(5,2,11,0) 40%)' }}>
      <Words text="الغرفة المظلمة" start={14} size={pick(u(120), u(110), u(96))} />
      <Fade start={70} dur={18} style={{ marginTop: u(14) }}><div dir="rtl" style={{ font: `800 ${pick(u(54), u(52), u(44))}px ${FONT}`, color: C.lavender }}>كل قرار يغيّر الجولة</div></Fade></AbsoluteFill>
    <Grain opacity={0.07} /></AbsoluteFill>); };
