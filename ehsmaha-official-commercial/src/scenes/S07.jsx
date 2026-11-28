import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Stage, Grain } from '../ui/Bg.jsx';
import { Screen, Chip } from '../ui/Screen.jsx';
import { Words, Fade } from '../ui/Text.jsx';
import { C, FONT } from '../lib/theme.js';
import { P, E, lerp } from '../lib/anim.js';
import { useLayout } from '../lib/layout.js';
import { useSceneFrame } from '../lib/scene.js';
// SCENE 07 (36–43 s): حرف النجاة — REAL match from harf-alnajat3d.html (letter, category, timer, chat answer, accepted).
export const S07 = () => { const f = useSceneFrame(); const { u, w, h, isH, pick } = useLayout();
  return (<AbsoluteFill><Stage intensity={0.5} />
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Screen src="clips/harf.mp4" w={pick(w * 0.9, w * 0.96, w * 0.94)} h={pick(h * 0.84, h * 0.6, h * 0.8)} radius={18} playbackRate={1.25} scale={lerp(1.0, 1.12, P(f, 40, 380, E.io))} style={{ opacity: P(f, 0, 20) }} /></AbsoluteFill>
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: pick(h * 0.055, h * 0.15, h * 0.04), gap: u(10), background: 'linear-gradient(to top, rgba(11,6,24,.78), rgba(11,6,24,0) 38%)' }}>
      <Words text="حرف النجاة" start={8} size={pick(u(100), u(100), u(84))} style={{ textShadow: '0 4px 30px rgba(0,0,0,.7)' }} />
      <Fade start={40} dur={18}><Chip size={pick(36, 38, 30)} color={C.lavender}>فكّر بسرعة</Chip></Fade></AbsoluteFill>
    <Grain /></AbsoluteFill>); };
