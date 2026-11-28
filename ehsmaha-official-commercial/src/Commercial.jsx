import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { SCENES, S, OVERLAP } from './lib/timeline.js';
import { P, E, lerp } from './lib/anim.js';
import { C } from './lib/theme.js';
import { S01 } from './scenes/S01.jsx'; import { S02 } from './scenes/S02.jsx'; import { S03 } from './scenes/S03.jsx'; import { S04 } from './scenes/S04.jsx'; import { S05 } from './scenes/S05.jsx';
import { S06 } from './scenes/S06.jsx'; import { S07 } from './scenes/S07.jsx'; import { S08 } from './scenes/S08.jsx'; import { S09 } from './scenes/S09.jsx'; import { S10 } from './scenes/S10.jsx';
// Custom entrance transitions (each scene arrives its own way; fades/zooms are not reused back-to-back).
const Enter = ({ kind, children }) => { const f = useCurrentFrame(); const t = P(f, 0, OVERLAP + 6, E.io); let style = {};
  if (kind === 'slab') { const x = lerp(125, -25, t); style = { clipPath: `polygon(${x + 22}% 0, 100% 0, 100% 100%, ${x}% 100%)` }; }           // logo-slant sweep, right→left (RTL)
  if (kind === 'iris') style = { clipPath: `circle(${lerp(0, 85, t)}% at 50% 50%)` };
  if (kind === 'rise') style = { clipPath: `inset(${lerp(100, 0, t)}% 0 0 0)` };
  if (kind === 'dip') style = { opacity: P(f, 6, OVERLAP + 10) };
  if (kind === 'barn') style = { clipPath: `inset(0 ${lerp(50, 0, t)}% 0 ${lerp(50, 0, t)}%)` };
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>; };
const LIST = [['s01', S01, null], ['s02', S02, 'slab'], ['s03', S03, 'barn'], ['s04', S04, 'rise'], ['s05', S05, 'iris'], ['s06', S06, 'dip'], ['s07', S07, 'slab'], ['s08', S08, 'rise'], ['s09', S09, 'barn'], ['s10', S10, 'iris']];
export const Commercial = () => (
  <AbsoluteFill style={{ background: C.midnight }}>
    {LIST.map(([id, Comp, kind], i) => { const [a, b] = SCENES[id]; const from = i === 0 ? 0 : S(a) - OVERLAP; const dur = S(b) - from; 
      return <Sequence key={id} from={from} durationInFrames={dur} name={id}>{kind ? <Enter kind={kind}><Comp /></Enter> : <Comp />}</Sequence>; })}
  </AbsoluteFill>);
