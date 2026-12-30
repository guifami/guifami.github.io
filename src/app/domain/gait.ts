/**
 * How the feet follow the finger of the visitor. Who goes faster takes longer steps, and only a little more of them: the
 * number of steps in a second has a ceiling, lower for longer legs, as in a pendulum.
 */
const ADULT = { leg: 0.7, most: 1.22, running: 1.85 } as const;
/** From a walk, 0, to a run, 1. The speed is in metres per second. */
export const haste = (speed: number): number => {
  const t = Math.max(0, Math.min(1, (Math.abs(speed) - 4.3) / 1.5));
  return t * t * (3 - 2 * t);
};
/** Whole cycles, two steps each, in a second. `short` is the length of a cycle when nobody is in a hurry, in metres. */
export function cadence(speed: number, short: number, leg: number): number {
  const free = Math.abs(speed) / short;
  const most = (ADULT.most + (ADULT.running - ADULT.most) * haste(speed)) * Math.sqrt(ADULT.leg / leg);
  return free / (1 + (free / most) ** 3) ** (1 / 3);
}
/** How much longer than the short one each cycle is at this speed: 1 or more. */
export const stretch = (speed: number, short: number, leg: number): number => {
  const v = Math.abs(speed);
  return v < 1e-3 ? 1 : v / short / cadence(v, short, leg);
};

/** The feet of one figure. They keep their own count, because the length of a step depends on the speed. */
export class Feet {
  phase = NaN;
  private at = NaN;
  /** `strides` is how many short cycles there are until here. Whoever appears in another place starts from there. */
  step(strides: number, long: number): number {
    const gone = strides - this.at;
    this.phase = Math.abs(gone) < 3 ? this.phase + gone / long : strides;
    this.at = strides;
    return this.phase;
  }
}
