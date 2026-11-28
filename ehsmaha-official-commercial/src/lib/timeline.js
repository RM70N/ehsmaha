// Unified timeline — everything keys off this table (frames @ 60fps, 3600 total = 60.000 s).
export const FPS = 60;
export const S = (sec) => Math.round(sec * FPS);
// [start s, end s]
export const SCENES = {
  s01: [0, 4], s02: [4, 9], s03: [9, 14], s04: [14, 22], s05: [22, 29],
  s06: [29, 36], s07: [36, 43], s08: [43, 50], s09: [50, 55], s10: [55, 60],
};
export const TOTAL = 3600;
export const OVERLAP = 18; // frames a scene starts early so its entrance transition covers the previous scene
export const NUMBERS = { streamers: 400, players: 850, games: 60, platforms: 4 }; // approved marketing figures (brief §04)
