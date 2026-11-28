import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Stage, Grain } from '../ui/Bg.jsx';
import { ChatBubble, PlayerCard, PEOPLE } from '../ui/Chat.jsx';
import { Screen } from '../ui/Screen.jsx';
import { Words } from '../ui/Text.jsx';
import { C, FONT } from '../lib/theme.js';
import { P, E, lerp, range } from '../lib/anim.js';
import { useLayout } from '../lib/layout.js';
// SCENE 01 (0–4 s): macro of a live chat → one message becomes a real player card → many → the line.
const MSGS = [{ p: 4, t: 'يلا نلعب' }, { p: 6, t: 'أنا داخل' }, { p: 1, t: 'الجولة الجاية لي' }, { p: 2, t: 'أنا داخل' }, { p: 7, t: 'يلا نلعب' }, { p: 8, t: 'أنا داخل' }];
export const S01 = () => { const f = useCurrentFrame(); const L = useLayout(); const { u, w, h, isH } = L;
  const bw = isH ? u(760) : u(900); const gap = u(22); const rowH = u(118);
  const morph = P(f, 78, 120, E.io); const cardsT = P(f, 118, 170); const toGame = P(f, 150, 200, E.io); const title = f > 168;
  const cam = lerp(1.35, 1, P(f, 0, 175, E.io));
  return (<AbsoluteFill>
    <Stage intensity={0.8} />
    {/* game scene (real capture) the cards land in */}
    <AbsoluteFill style={{ opacity: toGame * 0.9 }}><Screen src="clips/countrywar.mp4" w={w} h={h} radius={0} startFrom={30} playbackRate={1} style={{ filter: 'blur(0px) brightness(.55)' }} /></AbsoluteFill>
    <AbsoluteFill style={{ background: `rgba(11,6,24,${0.35 * toGame})` }} />
    {/* chat column */}
    <AbsoluteFill style={{ transform: `scale(${cam})`, transformOrigin: `${isH ? 62 : 50}% 42%` }}>
      <div style={{ position: 'absolute', left: '50%', top: isH ? h * 0.13 : h * 0.2, width: bw, marginLeft: isH ? u(-120) : -bw / 2, display: 'flex', flexDirection: 'column', gap, opacity: 1 - morph * 0.0 }}>
        <div dir="rtl" style={{ font: `700 ${u(26)}px ${FONT}`, color: C.lavender, opacity: P(f, 0, 14), display: 'flex', gap: u(10), alignItems: 'center' }}><i style={{ width: u(12), height: u(12), borderRadius: 9, background: C.signature }} /> شات البث — تجريبي</div>
        {MSGS.map((m, i) => { const a = 8 + i * 11; const t = P(f, a, a + 16, E.back); const hot = i === 1; const out = hot ? morph : P(f, 100 + i * 4, 130 + i * 4, E.io);
          return <div key={i} style={{ height: rowH, opacity: t * (1 - out), transform: `translateY(${(1 - t) * 50}px) scale(${hot ? 1 + P(f, 66, 80) * 0.06 : 1})` }}><ChatBubble p={PEOPLE[m.p]} text={m.t} width={bw} size={isH ? 34 : 36} hot={hot && f > 66 ? 1 : 0} /></div>; })}
      </div>
      {/* the message that turned into a player card */}
      <div style={{ position: 'absolute', left: '50%', top: isH ? h * 0.42 : h * 0.4, transform: `translate(-50%,-50%) scale(${lerp(0.6, 1.5, morph)})`, opacity: P(f, 100, 118), marginLeft: isH ? u(-120) : 0 }}>
        <PlayerCard p={PEOPLE[6]} size={150} tag="انضم للجولة" /></div>
      {/* the others follow */}
      {range(5).map((i) => { const p = [1, 2, 7, 8, 4][i]; const t = P(f, 112 + i * 5, 146 + i * 5, E.back);
        const col = i % (isH ? 5 : 2), row = isH ? 0 : Math.floor(i / 2); const x = isH ? (col - 2) * u(300) : (col - 0.5) * u(480); const y = isH ? h * 0.66 : h * 0.55 + row * u(150);
        return <div key={i} style={{ position: 'absolute', left: '50%', top: y, transform: `translate(calc(-50% + ${x}px), ${(1 - t) * u(80)}px) scale(${lerp(0.7, 1, t)})`, opacity: t, marginLeft: isH ? u(-120) : 0 }}><PlayerCard p={PEOPLE[p]} size={105} /></div>; })}
    </AbsoluteFill>
    {/* title */}
    {title && <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', background: `rgba(11,6,24,${P(f, 168, 190) * 0.55})` }}>
      <Words text="بثّك مو مجرد مشاهدة." start={170} size={isH ? u(150) : u(124)} stagger={8} dur={26} style={{ maxWidth: w * 0.88 }} /></AbsoluteFill>}
    <Grain />
  </AbsoluteFill>); };
