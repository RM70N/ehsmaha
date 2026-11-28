import { useVideoConfig } from 'remotion';
// h = 16:9 master, v = 9:16 (TikTok/Reels, re-composed — never a crop), s = 1:1
export const useLayout = () => {
  const { width: w, height: h } = useVideoConfig();
  const mode = w > h * 1.2 ? 'h' : h > w * 1.2 ? 'v' : 's';
  const U = mode === 'h' ? w / 1920 : w / 1080; // design unit
  const pick = (a, b, c) => (mode === 'h' ? a : mode === 'v' ? b : c);
  return { w, h, mode, U, u: (n) => n * U, pick, isH: mode === 'h', isV: mode === 'v' };
};
