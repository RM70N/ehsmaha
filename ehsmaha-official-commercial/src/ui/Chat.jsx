import React from 'react';
import { Img, staticFile, useCurrentFrame } from 'remotion';
import { C, FONT } from '../lib/theme.js';
import { P, E } from '../lib/anim.js';
import { useLayout } from '../lib/layout.js';
// Test participants — fictional handles/avatars generated for the ad (no real accounts).
export const PEOPLE = [
  { id: 0, name: 'سلطان', handle: '@sultan_test', av: 'img/a0.png' }, { id: 1, name: 'نورة', handle: '@noura_test', av: 'img/a1.png' },
  { id: 2, name: 'Shadow_7', handle: '@shadow_7', av: 'img/a2.png' }, { id: 3, name: 'دانة', handle: '@dana_test', av: 'img/a3.png' },
  { id: 4, name: 'ريم', handle: '@reem_test', av: 'img/a4.png' }, { id: 5, name: 'بندر', handle: '@bandar_test', av: 'img/a5.png' },
  { id: 6, name: 'صقر', handle: '@saqr_test', av: 'img/a6.png' }, { id: 7, name: 'غلا', handle: '@ghala_test', av: 'img/a7.png' },
  { id: 8, name: 'تركي', handle: '@turki_test', av: 'img/a8.png' }, { id: 9, name: 'هيفاء', handle: '@haifa_test', av: 'img/a9.png' },
  { id: 10, name: 'ماجد', handle: '@majed_test', av: 'img/a10.png' }, { id: 11, name: 'لجين', handle: '@lujain_test', av: 'img/a11.png' },
];
export const Avatar = ({ p, size, ring = C.signature }) => { const { u } = useLayout();
  return <Img src={staticFile(p.av)} style={{ width: size, height: size, borderRadius: 999, objectFit: 'cover', boxShadow: `0 0 0 ${u(3)}px ${ring}` }} />; };
export const ChatBubble = ({ p, text, width, size = 30, hot = 0, style = {} }) => { const { u } = useLayout();
  return <div dir="rtl" style={{ width, display: 'flex', alignItems: 'center', gap: u(size * 0.5), padding: `${u(size * 0.4)}px ${u(size * 0.6)}px`, borderRadius: u(size * 0.7), background: hot ? C.royal : '#1a0f35', border: `${Math.max(1, u(2))}px solid ${hot ? C.lavender : C.line}`, ...style }}>
    <Avatar p={p} size={u(size * 1.5)} ring="transparent" />
    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      <span style={{ font: `700 ${u(size * 0.62)}px ${FONT}`, color: hot ? C.white : C.lavender, direction: 'ltr', textAlign: 'right' }}>{p.handle}</span>
      <span style={{ font: `800 ${u(size)}px ${FONT}`, color: C.white }}>{text}</span></div></div>; };
// Player card (visual language of the platform's participant chips: avatar + name, violet rim)
export const PlayerCard = ({ p, size = 120, style = {}, tag }) => { const { u } = useLayout();
  return <div dir="rtl" style={{ display: 'flex', alignItems: 'center', gap: u(size * 0.18), padding: `${u(size * 0.12)}px ${u(size * 0.22)}px ${u(size * 0.12)}px ${u(size * 0.3)}px`, borderRadius: u(size * 0.3), background: C.deep, border: `${Math.max(2, u(3))}px solid ${C.signature}`, boxShadow: `0 ${u(size * 0.2)}px ${u(size * 0.5)}px rgba(0,0,0,.5)`, ...style }}>
    <Avatar p={p} size={u(size * 0.72)} ring={C.lavender} />
    <div style={{ display: 'flex', flexDirection: 'column' }}><span style={{ font: `900 ${u(size * 0.3)}px ${FONT}`, color: C.white, whiteSpace: 'nowrap' }}>{p.name}</span>
      {tag && <span style={{ font: `700 ${u(size * 0.18)}px ${FONT}`, color: C.lavender }}>{tag}</span>}</div></div>; };
