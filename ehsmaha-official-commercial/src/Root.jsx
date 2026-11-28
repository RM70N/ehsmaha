import React from 'react';
import { Composition, staticFile } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { Commercial } from './Commercial.jsx';
import { FPS, TOTAL } from './lib/timeline.js';
// One font family only (Tajawal) — weights 500–900, Arabic + Latin subsets.
[['400', 'arabic'], ['500', 'arabic'], ['700', 'arabic'], ['800', 'arabic'], ['900', 'arabic'], ['500', 'latin'], ['700', 'latin'], ['800', 'latin'], ['900', 'latin']].forEach(([w, s]) => {
  const file = `fonts/tajawal-${s}-${w}-normal.woff2`;
  loadFont({ family: 'Tajawal', url: staticFile(file), weight: w, unicodeRange: s === 'latin' ? 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' : 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC' }).catch(() => {});
});
export const RemotionRoot = () => (<>
  <Composition id="Master" component={Commercial} durationInFrames={TOTAL} fps={FPS} width={3840} height={2160} />
  <Composition id="Vertical" component={Commercial} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
  <Composition id="Square" component={Commercial} durationInFrames={TOTAL} fps={FPS} width={1080} height={1080} />
</>);
