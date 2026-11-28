import { useCurrentFrame } from 'remotion';
import { OVERLAP } from './timeline.js';
// Scene-local frame: 0 = the scene's nominal start second (scenes are mounted OVERLAP frames early to carry their entrance transition).
export const useSceneFrame = () => useCurrentFrame() - OVERLAP;
