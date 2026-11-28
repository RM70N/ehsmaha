import React from 'react';
import { Img, staticFile, useCurrentFrame } from 'remotion';
import { C } from '../lib/theme.js';
import { P, E, range, rnd, lerp } from '../lib/anim.js';
import { useLayout } from '../lib/layout.js';
// The REAL logo asset, never redrawn or distorted — only revealed (mask), lit (one sweep) and scaled.
export const Logo = ({ size, reveal = 1, sweepAt = null, style = {} }) => { const f = useCurrentFrame(); const { u } = useLayout();
  const t = E.out(reveal); const sw = sweepAt == null ? -1 : P(f, sweepAt, sweepAt + 34, E.io);
  return (<div style={{ width: size, height: size, borderRadius: '50%', position: 'relative', overflow: 'hidden', transform: `scale(${lerp(0.86, 1, t)})`, clipPath: `circle(${t * 72}% at 50% 50%)`, boxShadow: `0 ${u(30)}px ${u(80)}px rgba(0,0,0,.55)`, ...style }}>
    <Img src={staticFile('img/logo.png')} style={{ width: '100%', height: '100%', display: 'block' }} />
    {sw >= 0 && sw < 1 && <div style={{ position: 'absolute', top: '-10%', bottom: '-10%', width: '16%', left: `${lerp(-30, 120, sw)}%`, transform: 'skewX(-14deg)', background: 'rgba(248,246,255,.38)', mixBlendMode: 'soft-light' }} />}
  </div>); };
// Geometry derived from the logo's slab (parallelograms + the cube's quad window). Shards fly in and lock to a ring around the logo.
export const Shards = ({ progress, radius, count = 14, seed = 3, color = C.signature }) => { const { u } = useLayout();
  return <>{range(count).map((i) => { const a = (i / count) * Math.PI * 2 + rnd(i + seed) * 0.4; const far = radius * (2.2 + rnd(i * 3 + seed) * 2.2);
    const e = E.out(Math.min(1, Math.max(0, progress * 1.25 - rnd(i + 9) * 0.25))); const r = lerp(far, radius, e); const rot = lerp((rnd(i + 5) - 0.5) * 220, (a * 180) / Math.PI + 90, e);
    const wdt = u(lerp(20, 80, rnd(i + 2))); const hgt = u(lerp(8, 20, rnd(i + 4)));
    return <div key={i} style={{ position: 'absolute', left: '50%', top: '50%', width: wdt, height: hgt, marginLeft: -wdt / 2, marginTop: -hgt / 2, background: i % 3 === 0 ? C.lavender : i % 3 === 1 ? color : C.royal, opacity: Math.min(1, e * 2) * (e > 0.98 ? 0.55 : 1), transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) rotate(${rot}deg) skewX(-18deg)` }} />; })}</>; };
// Stylised contour of the Kingdom (abstract line art — not survey-accurate), drawn as a single stroke that traces itself.
const KSA = [[34.95,29.4],[36.07,29.19],[37.5,30.0],[38.0,30.5],[38.65,31.85],[39.2,32.15],[40.0,31.9],[42.0,31.1],[44.7,29.2],[46.55,29.1],[47.45,28.55],[48.4,28.5],[49.0,27.5],[49.7,27.1],[50.1,26.4],[50.8,24.75],[51.6,24.25],[52.6,22.9],[55.2,22.7],[55.67,22.0],[55.0,20.9],[52.0,19.0],[48.2,18.2],[47.0,16.95],[43.8,17.4],[43.2,16.7],[42.7,16.4],[41.5,19.5],[39.2,21.5],[38.0,24.1],[35.7,27.4]];
export const KSAOutline = ({ progress, w, color = C.lavender, sw = 3 }) => { const minX = 34, maxX = 56, minY = 16, maxY = 32.5; const k = w / (maxX - minX); const h = (maxY - minY) * k;
  const pts = KSA.map(([x, y]) => [(x - minX) * k, (maxY - y) * k * 1.0]); const d = 'M' + pts.map((p) => p.join(',')).join(' L') + ' Z';
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}><path d={d} fill="none" stroke={color} strokeWidth={sw} strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - progress} opacity={0.9} />
    {[[46.7,24.7],[39.2,21.5],[50.1,26.4]].map(([x, y], i) => <circle key={i} cx={(x - minX) * k} cy={(maxY - y) * k} r={sw * 1.8} fill={C.signature} opacity={progress > 0.6 ? 1 : 0} />)}</svg>; };
