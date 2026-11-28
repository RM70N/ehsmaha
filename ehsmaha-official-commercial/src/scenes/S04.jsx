import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Stage, Grain } from '../ui/Bg.jsx';
import { ChatBubble, PlayerCard, PEOPLE } from '../ui/Chat.jsx';
import { Screen, Chip } from '../ui/Screen.jsx';
import { Words, Fade } from '../ui/Text.jsx';
import { C, FONT } from '../lib/theme.js';
import { P, E, lerp } from '../lib/anim.js';
import { useLayout } from '../lib/layout.js';
import { useSceneFrame } from '../lib/scene.js';
// SCENE 04 (14–22 s): real connect flow capture (local test bridge) → split: chat → follower → game.
const PLAT = ['TikTok', 'Twitch', 'Kick', 'YouTube'];
export const S04 = () => { const f = useSceneFrame(); const { u, w, h, isH, pick } = useLayout();
  const A = P(f, 0, 16); const split = P(f, 330, 370, E.io); const label = f < 90 ? 'اربط بثّك' : f < 330 ? 'اختر لعبتك' : 'خل جمهورك يشارك';
  const key = f < 90 ? 0 : f < 330 ? 1 : 2; const lp = P(f, [0, 90, 330][key], [0, 90, 330][key] + 18, E.back);
  const mainW = pick(w * 0.62, w * 0.9, w * 0.88), mainH = pick(h * 0.7, h * 0.5, h * 0.5);
  return (<AbsoluteFill><Stage intensity={0.7} />
    {/* real capture of the connect modal + library */}
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: pick('center', 'flex-start', 'flex-start'), paddingTop: pick(0, h * 0.17, h * 0.1), transform: `translateX(${pick(lerp(0, w * 0.17, split), 0, 0)}px) scale(${lerp(1, pick(0.74, 1, 0.9), split)})`, opacity: A }}>
      <Screen src="clips/connect.mp4" chrome w={mainW} h={mainH} radius={26} url="ehsmaha.com" scale={1.12} pos="50% 50%" /></AbsoluteFill>
    {/* kinetic label (one at a time) */}
    <div dir="rtl" style={{ position: 'absolute', top: pick(h * 0.06, h * 0.08, h * 0.04), left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: lp, transform: `translateY(${(1 - lp) * u(30)}px)` }}>
      <Chip size={pick(40, 42, 34)} color={C.lavender}><span>{label}</span></Chip></div>
    {/* supported platforms */}
    <div dir="ltr" style={{ position: 'absolute', bottom: pick(h * 0.07, h * 0.3, h * 0.08), left: 0, right: pick(0, 0, 0), display: 'flex', justifyContent: 'center', gap: u(18), opacity: P(f, 60, 80) * (1 - split) }}>
      {PLAT.map((p, i) => <Chip key={p} size={pick(30, 34, 28)} color={i === 0 ? C.signature : C.line} style={{ transform: `translateY(${(1 - P(f, 60 + i * 5, 80 + i * 5, E.back)) * u(40)}px)` }}>{p}</Chip>)}</div>
    {f > 200 && <div dir="rtl" style={{ position: 'absolute', bottom: pick(h * 0.18, h * 0.37, h * 0.15), left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: P(f, 200, 220) * (1 - split) }}><div style={{ font: `800 ${pick(u(40), u(42), u(36))}px ${FONT}`, color: C.white }}>بدون مفتاح API</div></div>}
    {/* split: chat → follower → game */}
    <AbsoluteFill style={{ opacity: split, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', right: pick(w * 0.04, w * 0.05, w * 0.05), top: pick(h * 0.14, h * 0.55, h * 0.58), width: pick(w * 0.3, w * 0.9, w * 0.9), display: 'flex', flexDirection: 'column', gap: u(20), alignItems: pick('stretch', 'stretch', 'stretch') }}>
        <div dir="rtl" style={{ font: `700 ${u(26)}px ${FONT}`, color: C.lavender }}>شات البث — تجريبي</div>
        <ChatBubble p={PEOPLE[6]} text="أنا داخل" width="100%" size={pick(32, 34, 30)} hot={f > 380 ? 1 : 0} style={{ transform: `translateX(${(1 - P(f, 342, 362, E.back)) * u(120)}px)`, opacity: P(f, 342, 362) }} />
        <div style={{ opacity: P(f, 386, 406), transform: `translateY(${(1 - P(f, 386, 406, E.back)) * u(40)}px) scale(${lerp(0.8, 1, P(f, 386, 406, E.back))})` }}><PlayerCard p={PEOPLE[6]} size={pick(120, 126, 110)} tag="دخل اللعبة" /></div>
      </div></AbsoluteFill>
    <Grain /></AbsoluteFill>); };
