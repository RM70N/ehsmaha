import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C } from '../lib/theme.js';
import { useLayout } from '../lib/layout.js';
// Dark studio floor: perspective grid (reads as a stage, not decoration) + soft vignette. No particles.
export const Stage = ({ tilt = 62, speed = 0.4, intensity = 1, floorY = 0.62 }) => {
  const f = useCurrentFrame(); const { w, h, u } = useLayout(); const cell = u(120);
  return (<AbsoluteFill style={{ background: C.midnight, overflow: 'hidden' }}>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 55% at 50% 38%, ${C.deep} 0%, ${C.midnight} 78%)` }} />
    <div style={{ position: 'absolute', left: -w * 0.5, width: w * 2, top: h * floorY, height: h * 1.4, perspective: u(900), perspectiveOrigin: '50% 0%' }}>
      <div style={{ width: '100%', height: '100%', transform: `rotateX(${tilt}deg)`, transformOrigin: '50% 0%', opacity: 0.5 * intensity,
        backgroundImage: `linear-gradient(${C.line} 2px, transparent 2px), linear-gradient(90deg, ${C.line} 2px, transparent 2px)`, backgroundSize: `${cell}px ${cell}px`, backgroundPosition: `0 ${(f * speed * cell / 60) % cell}px`,
        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 40%, black 100%)', maskImage: 'linear-gradient(to bottom, transparent 0%, black 40%, black 100%)' }} />
    </div>
    <AbsoluteFill style={{ boxShadow: `inset 0 0 ${u(260)}px ${u(40)}px rgba(5,2,12,0.85)` }} />
  </AbsoluteFill>);
};
export const Grain = ({ opacity = 0.05 }) => { const f = useCurrentFrame(); const { u } = useLayout(); const o = (f * 37) % 256;
  return <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity, mixBlendMode: 'overlay', backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' seed='${f % 8}'/></filter><rect width='256' height='256' filter='url(%23n)'/></svg>")`, backgroundSize: `${u(256)}px`, backgroundPosition: `${o}px ${o / 2}px` }} />; };
