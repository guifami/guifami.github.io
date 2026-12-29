import { type Group } from 'three';
import type { Look } from '../src/world/look.ts';
import { chrome } from './cast/instruments.ts';
import { plain } from './cast/people.ts';
import { Q, lamp } from './kit.ts';
import { type P3, ellipsoid, melt, mesh } from './sculpt/sdf.ts';
import { ball, block, fine, group, hoop, piece, pill, rod } from './sculpt/shapes.ts';

/** The cloud of the old site of Gui e Rafa. It comes back in the city, with servers on top. */
export function cloud(servers = false): Group {
  const puffs = melt(0.13,
    ellipsoid([0, 0.05, 0], [0.92, 0.78, 0.66]), ellipsoid([-0.95, -0.08, 0.04], [0.66, 0.58, 0.52]), ellipsoid([0.98, -0.05, 0.02], [0.7, 0.62, 0.54]),
    ellipsoid([-1.62, -0.24, 0], [0.46, 0.38, 0.4]), ellipsoid([1.68, -0.24, 0], [0.48, 0.38, 0.4]), ellipsoid([-0.5, -0.42, 0.24], [0.62, 0.4, 0.46]), ellipsoid([0.5, -0.44, 0.26], [0.66, 0.4, 0.46]), ellipsoid([1.2, -0.4, 0.2], [0.5, 0.32, 0.4]), ellipsoid([-1.2, -0.42, 0.18], [0.46, 0.3, 0.38]));
  const it = group([0, 0, 0], piece(mesh(puffs, { from: [-2.4, -1.1, -1.1], to: [2.5, 1.2, 1.1] }, 0.06), { kind: 'plain', color: '#FFFFFF', rough: 0.95, soft: 0.45 }));
  if (!servers) return it;
  for (const [x, y, h, tilt, tone] of [[-0.86, 0.42, 0.66, 0.13, '#F3EEDF'], [-0.06, 0.74, 0.98, 0.03, '#6AC3FF'], [0.84, 0.5, 0.76, -0.14, '#4D6FD9']] as const) {
    const box = group([x, y, 0.12]);
    box.rotation.set(0, 0.12, tilt);
    box.add(piece(fine(block(0.6, h, 0.5, 0.05, 3), 0.25), plain(tone, 0.42), [0, h / 2 - 0.06, 0]));
    for (let r = 0; r * 0.17 < h - 0.24; r++) {
      const ry = h - 0.2 - r * 0.17;
      box.add(piece(block(0.5, 0.115, 0.03, 0.015, 2), plain('#20242B', 0.35), [0, ry, 0.25]));
      box.add(piece(ball(0.02, 8), lamp('#7CFFB0', 6, { react: 'led', phase: (r * 0.31) % 1 }), [-0.19, ry, 0.27]), piece(ball(0.02, 8), lamp(r % 2 ? '#FFC04D' : '#7CFFB0', 6, { react: 'led', phase: (r * 0.57 + 0.4) % 1 }), [-0.13, ry, 0.27]));
    }
    it.add(box);
  }
  return it;
}

/** A street lamp of this world. */
export function microphone(h: number, at: P3, light = true): Group {
  const it = group(at);
  const dark = plain('#20242B', 0.45);
  it.add(piece(pill(0.3, 0.07, 0.5, 32, 0.26), dark), piece(rod(0.032, h, 14), chrome, [0, h / 2, 0]), piece(rod(0.05, 0.16, 14), dark, [0, h * 0.55, 0]));
  const top = group([0, h, 0]);
  top.rotation.z = -0.9;
  top.add(piece(rod(0.055, 0.42, 20, 0.085), dark, [0, 0.12, 0]), piece(hoop(0.105, 0.02, 24), chrome, [0, 0.35, 0], [Q, 0, 0]));
  top.add(piece(ball(0.14, 20), light ? lamp('#FFD9A0', 2.6, { react: 'kick' }) : { kind: 'grille', color: '#D8DADF', color2: '#6B7078', rough: 0.4, scale: 40 }, [0, 0.44, 0]));
  it.add(top);
  return it;
}

/** Somebody of the audience: a peg of wood with a round head, that hops with the drums. */
export function peg(at: P3, color: string, k: number, phase: number, skin: string, hair: string, back = false): Group {
  const it = group(at);
  const hop = { react: 'hop', phase } as const;
  it.add(piece(pill(0.15, 0.34, 0.45, 12, 0.11), { ...plain(color, 0.6), ...hop }), piece(ball(0.115, 12), { ...plain(skin, 0.6), ...hop }, [0, 0.43, 0]));
  it.add(piece(ball(0.122, 12), { ...plain(hair, 0.7), ...hop }, [0, 0.455, back ? 0.02 : -0.02], [0, 0, 0], [1, 0.9, 1]));
  it.scale.setScalar(k);
  return it;
}
const SKINS = ['#E9AE86', '#C98A62', '#8D5A3C', '#F1C3A0', '#6B432C'];
const HAIRS = ['#2A1A14', '#4A2E1E', '#8A5A30', '#1B1614', '#C9A25C', '#7A7A7A'];
/** Rows of people. More than one hundred when `n` says so. */
export function crowd(from: number, to: number, z: number, rows: number, gap: number, rnd: () => number, { y = 0, rise = 0.16, k = 1, back = false, colors = ['#4D6FD9', '#F3F5F2', '#6AC3FF', '#D98A7A', '#7FA9D6', '#F2C46A', '#8FBF9A'] }: { y?: number; rise?: number; k?: number; back?: boolean; colors?: readonly string[] } = {}): { group: Group; count: number } {
  const it = group();
  let count = 0;
  const pick = <T>(all: readonly T[]): T => all[Math.floor(rnd() * all.length)];
  for (let r = 0; r < rows; r++) for (let x = from + (r % 2) * gap * 0.5; x < to; x += gap) {
    it.add(peg([x + (rnd() - 0.5) * gap * 0.25, y + (back ? -r : r) * rise, z + (back ? r : -r) * gap * 0.9], pick(colors), k * (0.9 + rnd() * 0.25), rnd(), pick(SKINS), pick(HAIRS), back));
    count++;
  }
  return { group: it, count };
}
export const sunsetStripes = (from: number, to: number, z: number, y = 1, k = 1): Group => {
  const it = group();
  const tones = ['#FFD88C', '#FFC261', '#F6A945', '#E98033', '#D9602A'];
  const [mid, w] = [(from + to) / 2, to - from];
  it.add(piece(fine(block(w, 9 * k, 0.05, 0.01, 1), 0.9), lamp('#F09A35', 0.42), [mid, 4.5 * k, z - 0.05]));
  tones.forEach((tone, i) => it.add(piece(fine(block(w, (0.5 + i * 0.18) * k, 0.02, 0.005, 1), 0.9), lamp(tone, 0.45), [mid, (y + i * 1.45) * k, z + 0.02 + i * 0.004])));
  return it;
};
export type { Look };
