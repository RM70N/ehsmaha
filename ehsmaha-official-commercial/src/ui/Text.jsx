import React from 'react';
import { C, FONT } from '../lib/theme.js';
import { P, E } from '../lib/anim.js';
import { useCurrentFrame } from 'remotion';
// Arabic-safe kinetic text: reveals WORD BY WORD (never splits letters) with a masked slide-up. RTL.
export const Words = ({ text, start = 0, stagger = 5, dur = 22, size, weight = 900, color = C.white, align = 'center', style = {}, lineHeight = 1.15 }) => {
  const f = useCurrentFrame(); const words = text.split(' ');
  return (
    <div dir="rtl" style={{ fontFamily: FONT, fontWeight: weight, fontSize: size, color, textAlign: align, lineHeight, display: 'flex', flexWrap: 'wrap', justifyContent: align === 'center' ? 'center' : 'flex-start', columnGap: size * 0.26, ...style }}>
      {words.map((w, i) => { const t = P(f, start + i * stagger, start + i * stagger + dur, E.back);
        return <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: size * 0.14, marginBottom: -size * 0.14, paddingTop: size * 0.3, marginTop: -size * 0.3 }}>
          <span style={{ display: 'inline-block', transform: `translateY(${(1 - t) * 105}%)`, opacity: Math.min(1, t * 3) }}>{w}</span></span>; })}
    </div>);
};
export const Fade = ({ children, start = 0, dur = 14, y = 24, style = {} }) => { const f = useCurrentFrame(); const t = P(f, start, start + dur);
  return <div style={{ opacity: t, transform: `translateY(${(1 - t) * y}px)`, ...style }}>{children}</div>; };
