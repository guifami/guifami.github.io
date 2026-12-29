/** The ground of the game, seen from the side. Distances are in metres of the miniature. */
export type Move = 'walk' | 'run' | 'leap' | 'slide' | 'climb' | 'ride' | 'play';

export interface Leg {
  /** Where the leg ends. It starts where the one before ends. */
  to: number;
  /** Height at the end. Without it, the ground stays flat. */
  y?: number;
  move?: Move;
  /** How high a leap goes above the straight line. */
  arc?: number;
  /** Number of steps, when the leg is a stair. */
  steps?: number;
  /** A ground that is neither a line nor a stair. It wins over `y` in the middle of the leg. */
  shape?: (x: number) => number;
}

export interface Stand {
  /** Height of the figure. */
  y: number;
  move: Move;
  /** From 0 to 1 along the leg. */
  t: number;
  /** How steep the ground is. */
  tilt: number;
  leg: number;
}

export interface Track {
  readonly length: number;
  at(x: number): Stand;
  /** Height of what the feet touch, which is not the height of the figure on a stair. */
  floor(x: number): number;
  /** How many strides the figure has taken until here. Always the same for the same place. */
  strides(x: number, size: Record<'walk' | 'run', number>): number;
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** A stretch of a longer track, with its own zero. The steps go on from one stretch to the next. */
export function slice(track: Track, from: number, to: number): Track {
  return { length: to - from, at: (x) => track.at(x + from), floor: (x) => track.floor(x + from), strides: (x, size) => track.strides(x + from, size) };
}

export function makeTrack(start: number, legs: readonly Leg[]): Track {
  let [x0, y0] = [0, start];
  const rows = legs.map((leg) => {
    const y1 = leg.y ?? (leg.shape ? leg.shape(leg.to) : y0);
    const row = { ...leg, x0, x1: leg.to, y0, y1, move: leg.move ?? 'walk' };
    [x0, y0] = [leg.to, y1];
    return row;
  });
  const length = x0;
  const find = (x: number): number => {
    const i = rows.findIndex((r) => x < r.x1);
    return i < 0 ? rows.length - 1 : i;
  };
  const height = (x: number, bare = false): number => {
    const r = rows[find(x)];
    const t = clamp((x - r.x0) / (r.x1 - r.x0), 0, 1);
    if (r.shape) return r.shape(clamp(x, r.x0, r.x1));
    return r.y0 + (r.y1 - r.y0) * t + (bare ? 0 : (r.arc ?? 0) * 4 * t * (1 - t));
  };
  return {
    length,
    at(x) {
      const leg = find(x);
      const r = rows[leg];
      const h = 0.05;
      return {
        y: height(x),
        move: r.move,
        t: clamp((x - r.x0) / (r.x1 - r.x0), 0, 1),
        tilt: (height(x + h) - height(x - h)) / (2 * h),
        leg,
      };
    },
    floor(x) {
      const r = rows[find(x)];
      if (!r.steps) return height(x, true);
      const t = clamp((x - r.x0) / (r.x1 - r.x0), 0, 1);
      const n = r.y1 > r.y0 ? Math.floor(t * r.steps) + 1 : Math.ceil(t * r.steps);
      return r.y0 + ((r.y1 - r.y0) * clamp(n, 0, r.steps)) / r.steps;
    },
    strides(x, size) {
      let sum = 0;
      for (const r of rows) {
        if (x <= r.x0) break;
        sum += (Math.min(x, r.x1) - r.x0) / (r.move === 'run' ? size.run : size.walk);
      }
      return x < 0 ? x / size.walk : sum;
    },
  };
}
