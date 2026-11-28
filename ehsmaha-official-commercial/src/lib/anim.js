import { interpolate, Easing } from 'remotion';
export const E = {
  out: Easing.bezier(0.16, 1, 0.3, 1), // expo-ish out
  io: Easing.bezier(0.65, 0, 0.35, 1),
  back: Easing.bezier(0.34, 1.45, 0.64, 1), // controlled overshoot
  in: Easing.bezier(0.7, 0, 0.84, 0),
};
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// progress 0..1 of frame between [a,b] with easing
export const P = (frame, a, b, ease = E.out) => interpolate(frame, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (n) => Array.from({ length: n }, (_, i) => i);
// deterministic pseudo-random (no Math.random in video code)
export const rnd = (seed) => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
