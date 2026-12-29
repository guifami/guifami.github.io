import { type Build, PART, run, surf, walk } from './puppet';

const build: Build = { leg: 0.7, thigh: 0.34, hipW: 0.1, torso: 0.5, shoulder: 0.215, depth: 0.135, arm: 0.255, fore: 0.235, limb: 0.057, head: 0.262, neck: 0.05, belly: 0, hand: 0.07, foot: 0.112 };
const flat = (): number => 0;

describe('who carries an instrument on the back', () => {
  const phases = Array.from({ length: 24 }, (_, i) => i / 24);
  const moves = { walk: (b: Build, t: number) => walk(b, t, flat), run: (b: Build, t: number) => run(b, t, flat), surf: (b: Build, t: number) => surf(b, t - 0.5, 0.3) };
  const long = build.arm + build.fore;

  for (const [name, move] of Object.entries(moves)) {
    it(`keeps the hands away from it: ${name}`, () => {
      for (const t of phases) {
        const [free, loaded] = [move(build, t), move({ ...build, pack: 1 }, t)];
        for (const [part, s] of [[PART.ARM0, 1], [PART.ARM1, -1]] as const) {
          expect(loaded[part * 3 + 2]).toBeGreaterThan(-0.4 * long);
          expect(loaded[part * 3] * s).toBeGreaterThan(free[part * 3] * s);
        }
      }
    });
  }

  it('does not change the steps', () => {
    for (const t of phases) expect(walk({ ...build, pack: 1 }, t, flat).slice(PART.LEG0 * 3)).toEqual(walk(build, t, flat).slice(PART.LEG0 * 3));
  });
});
