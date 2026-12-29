import type { Shot } from '../look.ts';
import { lerp, mixShots, ramp } from './common.ts';

/**
 * From the stage to technology in one take: the camera goes into the last television, and behind the two brothers it jumps
 * with them through the giant socket, along the cable, and out over the waves. `x` is 0 at the socket, for both sets.
 */
export function dive(shot: Shot, x: number, tall: number, floor: (x: number) => number, from = 0): Shot {
  const k = ramp(x, -6.6, -3.7) * (1 - ramp(x, 10.6, 15.2));
  if (k <= 0) return shot;
  const inside = ramp(x, -2.4, 0.6) * (1 - ramp(x, 6, 10));
  const back = lerp(lerp(5.2, 4.1, inside), 5.6, ramp(x, 7, 11)) + tall * 0.7;
  // Above every crest between the camera and them.
  const under = Math.log([0, 0.35, 0.7, 1].reduce((n, i) => n + Math.exp(5 * floor(x - back * i)), 0) / 4) / 5;
  const z = lerp(-0.5, 0.42, ramp(x, -2.6, -0.4));
  const behind: Shot = {
    at: [from + x - back, under + lerp(2.15, 2.05, inside) + 0.6 * ramp(x, 3.6, 8), z],
    look: [from + x + 6, lerp(under, floor(x + 3), 0.5) + lerp(1.75, 1.45, inside) - 0.25 * ramp(x, 6, 10) + tall * 0.3, lerp(-0.1, -0.3, ramp(x, 6, 10))],
    fov: lerp(44, 60, inside) + tall * 14,
    focus: [back + 1.2, 9, 0.55],
  };
  return mixShots(shot, behind, k);
}
/** The light of the jump: once, when they go through. */
export const burst = (x: number): number => Math.exp(-((x / 0.75) ** 2));
