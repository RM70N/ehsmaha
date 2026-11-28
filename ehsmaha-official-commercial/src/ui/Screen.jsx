import React from 'react';
import { OffthreadVideo, Img, staticFile, useCurrentFrame, AbsoluteFill } from 'remotion';
import { C, FONT } from '../lib/theme.js';
import { CLIPS } from '../lib/clips.js';
import { useLayout } from '../lib/layout.js';
// A window onto REAL captured footage (video or still). Contact shadow + hairline rim instead of glow/glass.
export const Screen = ({ src, still, w, h, radius = 22, chrome = false, url = 'ehsmaha.com', fit = 'cover', pos = '50% 50%', startFrom = 0, playbackRate = 1, style = {}, children, scale = 1 }) => {
  const { u } = useLayout(); const frame = useCurrentFrame(); const bar = chrome ? u(46) : 0;
  return (<div style={{ width: w, height: h, borderRadius: u(radius), overflow: 'hidden', background: '#07030f', position: 'relative', boxShadow: `0 ${u(40)}px ${u(90)}px rgba(2,0,8,.65), 0 0 0 ${Math.max(1, u(2))}px ${C.line}`, ...style }}>
    {chrome && <div style={{ height: bar, background: '#120a26', display: 'flex', alignItems: 'center', gap: u(10), padding: `0 ${u(18)}px`, borderBottom: `1px solid ${C.line}`, direction: 'ltr' }}>
      {[0, 1, 2].map((i) => <i key={i} style={{ width: u(11), height: u(11), borderRadius: 99, background: 'rgba(196,162,255,.35)' }} />)}
      <div style={{ marginLeft: u(14), flex: 1, maxWidth: u(420), height: u(26), borderRadius: u(13), background: 'rgba(196,162,255,.10)', color: C.ink, font: `600 ${u(14)}px ${FONT}`, display: 'flex', alignItems: 'center', padding: `0 ${u(14)}px` }}>{url}</div></div>}
    <div style={{ position: 'absolute', left: 0, right: 0, top: bar, bottom: 0, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale})`, transformOrigin: pos }}>
        {src && (() => { const name = src.split('/').pop().replace('.mp4', ''); const n = CLIPS[name]; const i = Math.min(n, Math.max(1, Math.floor((frame + startFrom) * playbackRate) + 1)); return <Img src={staticFile(`frames/${name}/${String(i).padStart(5, '0')}.jpg`)} style={{ width: '100%', height: '100%', objectFit: fit, objectPosition: pos }} />; })()}
        {still && <Img src={staticFile(still)} style={{ width: '100%', height: '100%', objectFit: fit, objectPosition: pos }} />}
      </div>
      {children}
    </div></div>);
};
export const Chip = ({ children, color = C.signature, size = 26, style = {} }) => { const { u } = useLayout();
  return <div dir="rtl" style={{ display: 'inline-flex', alignItems: 'center', gap: u(10), padding: `${u(size * 0.3)}px ${u(size * 0.8)}px`, borderRadius: 999, background: C.deep, border: `${Math.max(1, u(2))}px solid ${color}`, color: C.white, font: `800 ${u(size)}px ${FONT}`, ...style }}>{children}</div>; };
