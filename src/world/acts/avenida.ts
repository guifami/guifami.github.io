import type { Shot } from '../look.ts';
import { clamp, lerp, mixShots, ramp } from './common.ts';

/** From the sign with the name to the wall of the house at the end of the avenue, in metres. The page gets there in fewer. */
export const AVENUE = 36;
/** The sign: where it starts on the left, how wide it is, and how high its feet are. The avenue passes under its first line, beside the second one. */
export const SIGN = { left: -6.75, width: 9.3, foot: 0.3 } as const;
/** The window of the house, that is also the one of the room behind it. */
export const PANE = { y: 1.62, w: 1.5, h: 1.5, z: 0 } as const;

export const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export interface Tower { readonly x: number; readonly z: number; readonly w: number; readonly d: number; readonly h: number; readonly seed: number; /** Metres from its wall to the bus of light in the middle of the avenue. */ readonly near: boolean }
/** Two rows on each side: the first one makes the avenue, and the second one makes the city. */
export const TOWERS: readonly Tower[] = (() => {
  const roll = dice(11);
  const out: Tower[] = [];
  for (const s of [-1, 1]) {
    for (let x = s < 0 ? 5.5 : 3.2, i = 0; x < AVENUE - 3; i++) {
      const w = 3.1 + roll() * 1.7;
      const d = 3.6 + roll() * 2;
      // They get lower to the house, so that the sky opens behind it.
      const h = (7 + roll() * 9) * lerp(1.15, 0.72, x / AVENUE);
      out.push({ x: x + w / 2, z: s * (5.6 + roll() * 0.9 + d / 2), w, d, h, seed: roll(), near: true });
      x += w + 0.9 + roll() * 0.9;
    }
    for (let x = 0; x < AVENUE + 6;) {
      const w = 4 + roll() * 2.4;
      const h = (15 + roll() * 15) * lerp(1.1, 0.7, x / AVENUE);
      out.push({ x: x + w / 2, z: s * (15.5 + roll() * 5), w, d: 5, h, seed: roll(), near: false });
      x += w + 1.6 + roll() * 2.4;
    }
  }
  return out;
})();

/** Two rows of thin lights, from the sign to the house. */
export const POSTS = { from: 3.4, step: 4.3, count: 8, z: 2.75, h: 2.3 } as const;
/** The trees, between the lights and the towers. */
export const TREES: readonly { readonly x: number; readonly z: number; readonly size: number }[] = (() => {
  const roll = dice(5);
  return Array.from({ length: 5 }, (_, i) => [-1, 1].map((s) => ({ x: 6.2 + i * 5.6 + roll() * 0.4, z: s * (3.75 + roll() * 0.12), size: 1.12 + roll() * 0.24 }))).flat();
})();

/** Wide screens see the sign from near, and a little from the side of the avenue. A phone goes back until the whole name fits. */
const COVER: Shot = { at: [-12.8, 1.12, 0.35], look: [-4.8, 1.12, -0.4], fov: 34, focus: [11, 28, 2.1] };
const COVER_TALL: Shot = { at: [-26.5, 1.25, -1.2], look: [-18.5, 0.72, -1.36], fov: 50, focus: [24, 40, 1.6] };
const curve = (t: number): number => { const s = clamp(t); return s < 1 ? lerp(s, s * s * (3 - 2 * s), 0.75) : 1; };
/**
 * One take: under the name, along the avenue, and in through the window of the house. `x` counts the metres of the page from the
 * window, and `long` is how many of them there are until it. Both sets use it, each one from its own zero.
 */
export function flight(x: number, long: number, tall: number, window = 0): Shot {
  const t = clamp((x + long) / long);
  const from = mixShots(COVER, COVER_TALL, tall);
  const go = curve(t);
  const end = -1.15;
  const start = from.at[0] - AVENUE;
  const at = lerp(start, end, go) + Math.max(0, x) * 1.05;
  // Low under the beam of the sign, then up to see the avenue, and down to the window.
  const y = lerp(from.at[1], PANE.y + 0.12, ramp(at, -AVENUE + 1, -6)) + 1.5 * ramp(at, -AVENUE + 1.5, -AVENUE + 13) * (1 - ramp(at, -17, -4.5)) - (from.at[1] - 1.05) * ramp(at, start + 2, -AVENUE - 2) * (1 - ramp(at, -AVENUE, -AVENUE + 6));
  const z = lerp(from.at[2], 0, ramp(at, start, -AVENUE - 1.5));
  const ahead: Shot = { at: [at, y, z], look: [at + 8, lerp(y, PANE.y, 0.55) , lerp(z, 0, 0.7)], fov: lerp(44, 58, tall), focus: [lerp(12, 7, ramp(at, -10, -2)), 22, lerp(2.2, 0.8, ramp(at, -14, -3))] };
  const first: Shot = { ...from, at: [at, y, z], look: [at + 8, y + from.look[1] - from.at[1], z + from.look[2] - from.at[2]] };
  const shot = mixShots(first, ahead, ramp(at, start + 1, -AVENUE + 3));
  return { ...shot, at: [shot.at[0] + window, shot.at[1], shot.at[2]], look: [shot.look[0] + window, shot.look[1], shot.look[2]] };
}
