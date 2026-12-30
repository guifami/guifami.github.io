import { type BufferGeometry, Color, type Group, type Mesh, PlaneGeometry } from 'three';
import type { Look } from '../src/world/look.ts';
import { pelt } from './cast/pelt.ts';
import { plain, roll } from './cast/people.ts';
import { type Bounds, type P3, type Sdf, ellipsoid, melt, mesh } from './sculpt/sdf.ts';
import { dice, group, hoop, painted, piece } from './sculpt/shapes.ts';

/** What a room and a garden have and a box does not: leaves, folds, links and boards. */
const { abs, floor, max, min, sin } = Math;
const ink = (hex: string) => new Color().setStyle(hex, '');
const clamp = (v: number): number => max(0, min(1, v));

/** Soft waves without a pattern that repeats, between -1 and 1. */
export const waves = (x: number, y: number): number => (sin(x * 2.1 + sin(y * 1.7) * 1.3) + sin(y * 2.9 + x * 1.1 + 2) + sin(x * 5.3 - y * 3.1 + 4) * 0.5) / 2.5;

/** A sheet made of points: `at` says where each one is, with both sides if the back can be seen too. */
export function sheet(look: Look, columns: number, rows: number, at: (u: number, v: number) => P3, both = false): Mesh[] {
  const make = (flip: boolean): Mesh => {
    const g = new PlaneGeometry(1, 1, columns, rows);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5; p.setXYZ(i, ...at(flip ? 1 - u : u, p.getY(i) + 0.5)); }
    g.computeVertexNormals();
    return piece(g, look);
  };
  return both ? [make(false), make(true)] : [make(false)];
}

/** Leaves all over a shape: dark inside and below, and light where the sun gets. */
export function leaves(skin: Sdf, area: Bounds, count: number, seed: number, { size = 0.15, wide = 0.042, tones = ['#2F6F47', '#5FA864', '#A9D27C'] }: { size?: number; wide?: number; tones?: [string, string, string] } = {}): Mesh {
  const [dark, mid, light] = tones.map(ink);
  const rnd = dice(seed + 100);
  const { from, to } = area;
  return piece(pelt(skin, area, count, seed, {
    long: (_p, n) => (n.z < -0.45 ? 0 : size), way: () => [rnd() - 0.5, rnd() - 0.65, rnd() - 0.5], lift: 0.75, fall: 0.35, wide,
    tone: (p, t, luck, out) => {
      const high = clamp((p[1] - from[1]) / (to[1] - from[1]));
      return out.copy(dark).lerp(mid, clamp(high * 0.9 + (luck - 0.5) * 0.7 + t * 0.35)).lerp(light, clamp(high * 0.75 - 0.42 + luck * luck * 0.55 + t * 0.12));
    },
  }), plain('#FFFFFF', 0.72, { soft: 0.5 }));
}

export function tree(at: P3, k: number, seed: number, count = 3800): Group {
  const rnd = dice(seed);
  const it = group(at);
  const bark = { kind: 'wood', color: '#8C6E50', color2: '#5E4631', rough: 0.9, scale: 5, axis: 'y' } as const;
  const lobes: Sdf[] = [ellipsoid([0, 2.65, 0], [0.92, 0.85, 0.85])];
  const limbs: Sdf[] = [roll([[0.03, -0.1, 0], [-0.03, 0.7, 0.02], [0.04, 1.4, 0], [0, 2.3, 0]], [0.19, 0.125, 0.105, 0.07], 0.06)];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + rnd() * 0.7;
    const [out, y] = [0.62 + rnd() * 0.32, 2.05 + rnd() * 1.15];
    const end: P3 = [Math.cos(a) * out, y, sin(a) * out * 0.85];
    lobes.push(ellipsoid(end, [0.46 + rnd() * 0.2, 0.36 + rnd() * 0.16, 0.44 + rnd() * 0.16]));
    limbs.push(roll([[0, 1.25 + i * 0.09, 0], [end[0] * 0.5, (y + 1.3) / 2 + 0.1, end[2] * 0.5], end], [0.06, 0.045, 0.02], 0.02));
  }
  lobes.push(ellipsoid([0.12, 3.35, 0], [0.5, 0.42, 0.5]));
  const crown = melt(0.12, ...lobes);
  const lumpy: Sdf = (x, y, z) => (crown(x, y, z) + 0.06 * waves(x * 2.2 + z, y * 2.2 - z)) * 0.7;
  const area: Bounds = { from: [-1.8, 1.2, -1.5], to: [1.8, 4.1, 1.5] };
  // A tree that stands far has fewer leaves, and each one covers more of it.
  const big = Math.sqrt(3800 / count) ** 0.95 / Math.sqrt(k);
  it.add(piece(mesh(melt(0.05, ...limbs), { from: [-1.2, -0.15, -1.1], to: [1.2, 3.4, 1.1] }, 0.05), bark), piece(mesh((x, y, z) => lumpy(x, y, z) + 0.045, area, 0.14), plain('#3A7A4C', 0.95)), leaves(lumpy, area, count, seed, { size: 0.17 * big, wide: 0.056 * big }));
  it.scale.setScalar(k);
  return it;
}

/** Links of steel, one across the other. */
export function chain(from: P3, to: P3, look: Look, r = 0.026): Group {
  const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const long = Math.hypot(dx, dy, dz);
  const n = floor(long / (r * 2.5));
  const it = group(from);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    it.add(piece(hoop(r, r * 0.24, 10), look, [dx * t, dy * t, dz * t], [0, i % 2 ? Math.PI / 2 : 0, 0], [0.68, 1.35, 1]));
  }
  return it;
}

/** Boards side by side, each one with its own shade of the same wood. `along` is how long they are. */
export function plank(color: string, luck: number, more: Partial<Look> = {}): Look {
  const shade = (hex: string, k: number) => `#${ink(hex).multiplyScalar(k).getHexString('')}`;
  const k = 0.93 + luck * 0.12;
  return { kind: 'wood', color: shade(color, min(1, k)), color2: shade(color, k * 0.84), rough: 0.5, scale: 2.2 + luck, axis: 'x', ...more };
}

/** Grass seen from far, earth and hills: the same colour, never flat. */
export const mottled = (g: BufferGeometry, tones: [string, string, string], size: number, look: Partial<Look> = {}): Mesh => {
  const [a, b, c] = tones.map(ink);
  return piece(painted(g, (x, y, z, _i, out) => { const n = waves(x / size + y * 0.4, z / size + y * 0.7) * 0.5 + 0.5; return out.copy(a).lerp(b, n).lerp(c, clamp(abs(waves(z / size * 2.3, x / size * 2.1)) * 1.2 - 0.35)); }), plain('#FFFFFF', 0.95, look));
};
