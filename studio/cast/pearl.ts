import { Color, type Group } from 'three';
import type { Look } from '../../src/world/look.ts';
import { type Dot, flow, ink } from '../lettering.ts';
import { metal } from '../kit.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { ball, block, dice, fine, group, hoop, painted, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import { plain } from './people.ts';

/** A Pearl kit in white pearl with chrome, and the name of the maker written across the big drum. */
const Q = Math.PI / 2;
const CHROME: Look = { kind: 'metal', color: '#E1E4E8', rough: 0.16, metal: 1 };
const BRASS: Look = { kind: 'metal', color: '#EDC460', rough: 0.36, metal: 0.5, glow: 0.08 };
const SHELL = plain('#F2EFE6', 0.16, { coat: 1 });
const HEAD = plain('#F4F2EA', 0.5);
const BLACK = plain('#101114', 0.25, { coat: 0.8 });

/** The name in the hand of its maker: a wide pen that leans to the right. */
const NAME: Dot[][] = [
  [[0.1, 0, 0.07], [0.13, 0.5, 0.072], [0.16, 1, 0.075]], [[-0.08, 0.84, 0.03], [0.1, 1.02, 0.055], [0.4, 1.06, 0.07], [0.66, 0.86, 0.095], [0.58, 0.6, 0.075], [0.36, 0.49, 0.05], [0.18, 0.52, 0.035]],
  [[0.78, 0.24, 0.035], [0.98, 0.29, 0.04], [1.07, 0.42, 0.055], [0.98, 0.54, 0.055], [0.84, 0.46, 0.065], [0.79, 0.24, 0.078], [0.88, 0.05, 0.06], [1.04, 0.05, 0.045], [1.2, 0.2, 0.034]],
  [[1.58, 0.44, 0.045], [1.44, 0.53, 0.055], [1.28, 0.4, 0.07], [1.24, 0.18, 0.076], [1.34, 0.03, 0.06], [1.48, 0.12, 0.045], [1.6, 0.34, 0.04]], [[1.61, 0.52, 0.066], [1.59, 0.22, 0.068], [1.66, 0.04, 0.055], [1.82, 0.16, 0.034]],
  [[1.9, 0.52, 0.06], [1.91, 0.25, 0.068], [1.9, 0.02, 0.068]], [[1.92, 0.26, 0.04], [2.0, 0.45, 0.05], [2.12, 0.53, 0.058], [2.22, 0.46, 0.045]],
  [[2.3, 0.18, 0.03], [2.46, 0.6, 0.04], [2.53, 0.95, 0.052], [2.45, 1.07, 0.045], [2.36, 0.9, 0.055], [2.34, 0.45, 0.072], [2.39, 0.09, 0.066], [2.52, 0.04, 0.05], [2.7, 0.18, 0.028]],
];
const script = (w: number): ReturnType<typeof slab> => {
  const g = slab(ink(NAME.map((s) => flow(s.map(([x, y, r]): Dot => [x + y * 0.24, y, r]))), 0.02, 0.005), 0.012, 0, 1, 1);
  g.translate(-1.42, -0.52, 0);
  g.scale(w / 2.95, w / 2.95, 1);
  return g;
};
/** Clouds of mother-of-pearl around a shell. */
function pearly(r: number, h: number, seed: number): ReturnType<typeof rod> {
  const roll = dice(seed);
  const [a, b] = [new Color().setStyle('#FBF9F2', ''), new Color().setStyle('#C9C5BA', '')];
  const waves = Array.from({ length: 5 }, () => [6 + roll() * 16, 5 + roll() * 20, roll() * 6]);
  return painted(fine(rod(r, h, 40), 0.022), (x, y, z, _i, out) => { const u = Math.atan2(x, z) * r; const n = waves.reduce((s, [p, q, o]) => s + Math.sin(u * p * 2.4 + Math.sin(y * q * 2 + o) * 1.6 + o), 0) / 5; return out.copy(a).lerp(b, Math.max(0, n) ** 1.3); }) as ReturnType<typeof rod>;
}
/** A drum that stands on its shell: rims, lugs with their rods, and a head on each side. */
function drum(r: number, h: number, at: P3, turn: P3, lugs: number, seed: number): Group {
  const it = group(at);
  it.rotation.set(...turn);
  it.add(piece(pearly(r, h, seed), SHELL));
  for (const s of [-1, 1]) it.add(piece(hoop(r * 1.025, 0.0085, 40), CHROME, [0, s * (h / 2 + 0.004), 0], [Q, 0, 0]), piece(rod(r * 0.99, 0.006, 40), HEAD, [0, s * (h / 2 - 0.001), 0]));
  for (let i = 0; i < lugs; i++) {
    const a = ((i + 0.5) / lugs) * Math.PI * 2;
    const [x, z] = [Math.sin(a) * (r + 0.009), Math.cos(a) * (r + 0.009)];
    it.add(piece(pill(0.0085, Math.min(0.07, h * 0.42), 0.6, 10), CHROME, [x, 0, z]), piece(rod(0.0032, h, 6), CHROME, [x * 1.025, 0, z * 1.025]));
  }
  return it;
}
/** Three legs, a tube, and what it holds at the top. */
function stand(x: number, z: number, h: number): Group {
  const it = group([x, 0, z]);
  it.add(piece(rod(0.0115, h - 0.08, 8), CHROME, [0, h / 2 + 0.03, 0]));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4; it.add(piece(rod(0.0085, 0.34, 6), CHROME, [Math.sin(a) * 0.11, 0.11, Math.cos(a) * 0.11], [Math.cos(a) * 0.86, 0, -Math.sin(a) * 0.86]), piece(ball(0.013, 8), BLACK, [Math.sin(a) * 0.24, 0.012, Math.cos(a) * 0.24])); }
  return it;
}
function cymbal(x: number, z: number, h: number, r: number, tilt: P3): Group {
  const it = stand(x, z, h);
  const plate = group([0, h, 0]);
  plate.rotation.set(...tilt);
  plate.add(piece(rod(r * 0.2, 0.011, 40, r), BRASS, [0, 0, 0], [0, 0, 0]), piece(pill(r * 0.2, 0.026, 0.7, 24, r * 0.12), BRASS, [0, 0.014, 0]), piece(rod(0.006, 0.05, 6), CHROME, [0, 0.03, 0]));
  for (const k of [0.45, 0.65, 0.85]) plate.add(piece(hoop(r * k, 0.0012, 48), { ...BRASS, color: '#B98C35' }, [0, 0.0055 - (k - 0.2) * 0.011 + 0.0015, 0], [Q, 0, 0]));
  it.add(plate);
  return it;
}

/** It looks to +Z, and the drummer sits behind it, `SEAT` away. */
export const SEAT = 0.62;
export function pearl(): Group {
  const it = group();
  // The big drum lies on its side, with wooden rims and claws.
  const big = drum(0.34, 0.4, [0, 0.36, 0.16], [Q, 0, 0], 8, 3);
  for (const s of [-1, 1]) big.add(piece(pearly(0.362, 0.034, 5), SHELL, [0, s * 0.205, 0]), piece(rod(0.33, 0.036, 40), s > 0 ? BLACK : HEAD, [0, s * 0.206, 0]));
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; for (const s of [-1, 1]) big.add(piece(block(0.03, 0.05, 0.024, 0.006, 1), CHROME, [Math.sin(a) * 0.366, s * 0.205, Math.cos(a) * 0.366], [0, a, 0])); }
  it.add(big, piece(script(0.47), plain('#FFFFFF', 0.35, { glow: 0.3 }), [0, 0.365, 0.392]));
  for (const s of [-1, 1]) it.add(piece(rod(0.0095, 0.36, 8), CHROME, [s * 0.36, 0.16, 0.2], [0.5, 0, s * 0.55]));
  // Two in front, on the big one, and one on its three legs.
  it.add(drum(0.165, 0.15, [0.19, 0.93, 0.1], [-0.3, 0, -0.1], 6, 7), drum(0.18, 0.165, [-0.2, 0.92, 0.1], [-0.3, 0, 0.1], 6, 11), drum(0.225, 0.32, [-0.62, 0.45, -0.24], [-0.05, 0, 0.05], 8, 13));
  it.add(piece(rod(0.014, 0.22, 10), CHROME, [0, 0.78, 0.12]), piece(rod(0.011, 0.36, 8), CHROME, [0, 0.86, 0.12], [0, 0, Q]));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; it.add(piece(rod(0.008, 0.52, 8), CHROME, [-0.62 + Math.sin(a) * 0.245, 0.27, -0.24 + Math.cos(a) * 0.245])); }
  const snare = stand(0.32, -0.3, 0.56);
  snare.add(drum(0.18, 0.13, [0, 0.64, 0], [-0.06, 0, -0.04], 8, 17));
  it.add(snare);
  // The hats, two crashes and the ride.
  const hats = cymbal(0.66, -0.2, 0.9, 0.17, [0, 0, 0]);
  const under = group([0, 0.878, 0]); under.rotation.x = Math.PI; under.add(piece(rod(0.034, 0.011, 40, 0.17), BRASS)); hats.add(under, piece(block(0.07, 0.012, 0.2, 0.005, 1), CHROME, [0, 0.03, -0.12], [0.16, 0, 0]));
  it.add(hats, cymbal(0.6, 0.28, 1.3, 0.24, [-0.26, 0, 0.1]), cymbal(-0.56, 0.3, 1.36, 0.25, [-0.26, 0, -0.1]), cymbal(-0.92, 0.06, 1.12, 0.28, [-0.22, 0, -0.2]));
  // The throne, and the pedal.
  it.add(piece(pill(0.17, 0.08, 0.4, 28), plain('#16171B', 0.7), [0, 0.45, -SEAT]), piece(rod(0.016, 0.4, 8), CHROME, [0, 0.22, -SEAT]), piece(block(0.08, 0.014, 0.24, 0.005, 1), metal('#B8BCC4', 0.35), [-0.06, 0.05, -0.2], [0.22, 0, 0]));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; it.add(piece(rod(0.011, 0.3, 6), CHROME, [Math.sin(a) * 0.12, 0.08, -SEAT + Math.cos(a) * 0.12], [Math.cos(a) * 1.15, 0, -Math.sin(a) * 1.15])); }
  return it;
}
