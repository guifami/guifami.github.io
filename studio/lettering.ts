import { Path, Shape, Vector2 } from 'three';
import { simple } from './sculpt/shapes.ts';

/**
 * The name, drawn by hand as on the first page of a storybook. Each letter is a few strokes of a wide pen; the strokes
 * melt into each other, so that the serifs grow out of the stems, and the edge of the ink is what is cut out.
 */
type Dot = readonly [x: number, y: number, r: number];
interface Glyph { readonly wide: number; readonly strokes: readonly (readonly Dot[])[] }

/** Points along a soft line through the given ones. */
function flow(dots: readonly Dot[], steps = 10): Dot[] {
  if (dots.length < 3) return [...dots];
  const out: Dot[] = [];
  const at = (i: number): Dot => dots[Math.min(dots.length - 1, Math.max(0, i))];
  for (let i = 0; i < dots.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push([0, 1, 2].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)) as unknown as Dot);
    }
  }
  out.push(at(dots.length - 1));
  return out;
}

const FAT = 0.105;
const THIN = 0.036;
/** A stem with a waist. */
const stem = (x0: number, y0: number, x1: number, y1: number, r = FAT): Dot[] => flow([[x0, y0, r * 1.12], [x0 + (x1 - x0) * 0.25, y0 + (y1 - y0) * 0.25, r * 0.94], [(x0 + x1) / 2, (y0 + y1) / 2, r * 0.86], [x0 + (x1 - x0) * 0.75, y0 + (y1 - y0) * 0.75, r * 0.94], [x1, y1, r * 1.12]]);
/** The foot or the head of a stem. `up` is to where its tips look. */
const serif = (x: number, y: number, left: number, right: number, up: number): Dot[] => flow([[x - left, y + up * 0.035, 0.012], [x - left * 0.5, y + up * 0.004, 0.026], [x, y, 0.04], [x + right * 0.5, y + up * 0.004, 0.026], [x + right, y + up * 0.035, 0.012]]);
/** A line that rolls up at its end around (x, y). */
function curl(x: number, y: number, r: number, from: number, turns: number, ink = THIN, end = 0.062): Dot[] {
  const out: Dot[] = [];
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = from + turns * Math.PI * 2 * t;
    const R = r * (1 - 0.72 * t);
    out.push([x + Math.cos(a) * R, y + Math.sin(a) * R, ink + (end - ink) * Math.max(0, t - 0.72) / 0.28]);
  }
  return out;
}
const { PI, cos, sin } = Math;
/** A bowl: part of an oval, fat at the side and thin above and below. */
function bowl(x: number, y: number, rx: number, ry: number, from: number, to: number, fat = FAT * 1.15, thin = THIN): Dot[] {
  const out: Dot[] = [];
  for (let i = 0; i <= 36; i++) { const a = from + ((to - from) * i) / 36; out.push([x + cos(a) * rx, y + sin(a) * ry, thin + (fat - thin) * Math.abs(cos(a)) ** 1.7]); }
  return out;
}

const GLYPHS: Record<string, Glyph> = {
  G: { wide: 1.0, strokes: [
    bowl(0.52, 0.5, 0.4, 0.485, 0.3 * PI, 1.72 * PI, FAT * 1.25), curl(0.74, 0.79, 0.1, 0.42 * PI, -0.85, 0.036, 0.066),
    stem(0.79, 0.4, 0.79, 0.1, FAT * 0.92), serif(0.79, 0.425, 0.24, 0.17, 1), flow([[0.655, 0.045, 0.036], [0.74, 0.06, 0.05], [0.79, 0.12, 0.08]]),
  ] },
  U: { wide: 0.97, strokes: [
    flow([[0.19, 0.97, FAT * 1.1], [0.19, 0.7, FAT * 0.92], [0.195, 0.42, FAT * 0.96], [0.25, 0.18, 0.085], [0.4, 0.045, 0.05], [0.56, 0.045, 0.042], [0.71, 0.18, 0.045], [0.765, 0.42, 0.045], [0.77, 0.7, 0.045], [0.77, 0.97, 0.052]]),
    serif(0.19, 0.975, 0.19, 0.19, 1), serif(0.77, 0.975, 0.15, 0.17, 1),
  ] },
  I: { wide: 0.45, strokes: [stem(0.225, 0.03, 0.225, 0.97), serif(0.225, 0.975, 0.19, 0.19, 1), serif(0.225, 0.025, 0.19, 0.19, -1)] },
  L: { wide: 0.78, strokes: [
    stem(0.22, 0.03, 0.22, 0.97), serif(0.22, 0.975, 0.19, 0.19, 1), serif(0.22, 0.025, 0.19, 0.12, -1),
    flow([[0.22, 0.03, 0.036], [0.4, 0.028, 0.036], [0.58, 0.03, 0.045], [0.7, 0.09, 0.05], [0.735, 0.2, 0.034], [0.742, 0.3, 0.014]]),
  ] },
  H: { wide: 0.98, strokes: [
    stem(0.21, 0.03, 0.21, 0.97), serif(0.21, 0.975, 0.18, 0.18, 1), serif(0.21, 0.025, 0.18, 0.18, -1),
    stem(0.77, 0.03, 0.77, 0.97), serif(0.77, 0.975, 0.18, 0.18, 1), serif(0.77, 0.025, 0.18, 0.18, -1),
    flow([[0.21, 0.49, 0.036], [0.36, 0.555, 0.038], [0.49, 0.51, 0.036], [0.62, 0.465, 0.038], [0.77, 0.53, 0.036]]),
  ] },
  E: { wide: 0.8, strokes: [
    stem(0.22, 0.03, 0.22, 0.97), serif(0.22, 0.975, 0.19, 0.1, 1), serif(0.22, 0.025, 0.19, 0.1, -1),
    flow([[0.22, 0.965, 0.034], [0.42, 0.97, 0.034], [0.6, 0.955, 0.046], [0.69, 0.89, 0.046], [0.715, 0.76, 0.014]]),
    flow([[0.22, 0.035, 0.034], [0.42, 0.03, 0.034], [0.61, 0.045, 0.048], [0.71, 0.12, 0.048], [0.75, 0.27, 0.014]]),
    flow([[0.22, 0.51, 0.034], [0.36, 0.53, 0.034], [0.47, 0.5, 0.032]]), [[0.52, 0.505, 0.062], [0.525, 0.505, 0.062]],
  ] },
  R: { wide: 0.96, strokes: [
    stem(0.22, 0.03, 0.22, 0.97), serif(0.22, 0.975, 0.19, 0.1, 1), serif(0.22, 0.025, 0.19, 0.18, -1),
    flow([[0.22, 0.965, 0.034], [0.42, 0.975, 0.036], [0.6, 0.93, 0.066], [0.7, 0.75, 0.112], [0.61, 0.56, 0.07], [0.42, 0.49, 0.036], [0.22, 0.495, 0.034]]),
    flow([[0.44, 0.49, 0.036], [0.56, 0.4, 0.085], [0.68, 0.2, 0.108], [0.82, 0.04, 0.07], [0.95, 0.03, 0.03], [1.03, 0.09, 0.012]]),
  ] },
  M: { wide: 1.22, strokes: [
    flow([[0.17, 0.03, 0.048], [0.185, 0.35, 0.042], [0.2, 0.65, 0.042], [0.215, 0.95, 0.052]]), serif(0.17, 0.025, 0.15, 0.17, -1), serif(0.19, 0.975, 0.19, 0.12, 1),
    stem(0.24, 0.95, 0.6, 0.06, FAT * 0.98), flow([[0.6, 0.05, 0.04], [0.76, 0.42, 0.04], [0.95, 0.94, 0.045]]),
    stem(1.0, 0.03, 0.98, 0.97), serif(1.0, 0.025, 0.19, 0.19, -1), serif(0.99, 0.975, 0.1, 0.19, 1),
  ] },
  Z: { wide: 0.92, strokes: [
    flow([[0.12, 0.72, 0.014], [0.14, 0.86, 0.046], [0.25, 0.955, 0.05], [0.45, 0.965, 0.036], [0.68, 0.955, 0.04], [0.79, 0.95, 0.05]]),
    stem(0.755, 0.93, 0.17, 0.07, FAT * 0.98),
    flow([[0.15, 0.05, 0.05], [0.3, 0.06, 0.038], [0.5, 0.03, 0.038], [0.7, 0.03, 0.052], [0.82, 0.11, 0.046], [0.85, 0.27, 0.014]]),
  ] },
};

/** Two lines. The first letter of each one is bigger, and none stands quite straight. */
interface Put { readonly t: string; readonly x: number; readonly y: number; readonly k: number; readonly tilt: number }
const LINES: readonly { readonly word: string; readonly y: number; readonly first: number }[] = [{ word: 'GUILHERME', y: 1.5, first: 1.36 }, { word: 'RUIZ', y: 0, first: 1.36 }];
const JUMP = [0, 0.02, -0.03, 0.03, -0.015, 0.035, -0.02, 0.02, -0.03];
const LEAN = [-0.05, 0.03, -0.025, 0.035, -0.03, 0.025, -0.03, 0.02, -0.035];
/** How narrow the letters are, and the pairs that need more room, or less. */
const SLIM = 0.87;
const GAP: Record<string, number> = { RM: 0.07, GU: -0.03, RU: 0.02, IL: 0.01, IZ: 0.02 };
export const PUT: readonly Put[] = LINES.flatMap(({ word, y, first }, row) => {
  let pen = row ? 0.06 : 0;
  return [...word].map((t, i) => {
    const k = i ? 1 : first;
    const it = { t, x: pen, y: y + (i ? JUMP[i] : -0.2), k, tilt: LEAN[(i + row * 2) % LEAN.length] };
    pen += (GLYPHS[t].wide * SLIM + (GAP[t + (word[i + 1] ?? '')] ?? 0)) * k + 0.022;
    return it;
  });
});
/** The flourish under the second line, that starts at the foot of the last letter. */
const TAIL: readonly Dot[] = (() => {
  const z = PUT[PUT.length - 1];
  const x = z.x + GLYPHS.Z.wide * SLIM - 0.06;
  const line = flow([[x + 0.12, 0.3, 0.012], [x + 0.62, 0.52, 0.05], [x + 1.3, 0.38, 0.066], [x + 1.95, 0.2, 0.05], [x + 2.5, 0.34, 0.04], [x + 2.86, 0.58, 0.036]], 14);
  return [...line, ...curl(x + 2.68, 0.68, 0.206, -0.16 * PI, 0.95, 0.036, 0.07)];
})();

const near = (px: number, py: number, line: readonly Dot[]): number => {
  let least = Infinity;
  for (let i = 0; i < Math.max(1, line.length - 1); i++) {
    const [a, b] = [line[i], line[Math.min(i + 1, line.length - 1)]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const l = dx * dx + dy * dy;
    const t = l ? Math.min(1, Math.max(0, ((px - a[0]) * dx + (py - a[1]) * dy) / l)) : 0;
    least = Math.min(least, Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t) - a[2] - (b[2] - a[2]) * t);
  }
  return least;
};
const melt = (a: number, b: number, k: number): number => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

/** The edge of the ink, `out` away from it, as closed lines. */
export function edges(strokes: readonly (readonly Dot[])[], out: number, step: number): Vector2[][] {
  const all = strokes.flat();
  const m = 0.26 + Math.max(0, out);
  const [x0, x1] = [Math.min(...all.map((d) => d[0])) - m, Math.max(...all.map((d) => d[0])) + m];
  const [y0, y1] = [Math.min(...all.map((d) => d[1])) - m, Math.max(...all.map((d) => d[1])) + m];
  const [nx, ny] = [Math.ceil((x1 - x0) / step), Math.ceil((y1 - y0) / step)];
  const field = new Float64Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) field[j * (nx + 1) + i] = strokes.reduce((d, s) => melt(d, near(x0 + i * step, y0 + j * step, s), 0.075), 9) - out;
  const f = (i: number, j: number) => field[j * (nx + 1) + i];
  // Marching squares: each cell gives the pieces of line that cross it, with the ink on the left.
  const next = new Map<string, { to: string; at: Vector2 }>();
  const cut = (i: number, j: number, side: number): [string, Vector2] => {
    const [ai, aj, bi, bj] = side === 0 ? [i, j, i + 1, j] : side === 1 ? [i + 1, j, i + 1, j + 1] : side === 2 ? [i, j + 1, i + 1, j + 1] : [i, j, i, j + 1];
    const [a, b] = [f(ai, aj), f(bi, bj)];
    const t = a / (a - b);
    return [`${ai},${aj},${bi},${bj}`, new Vector2(x0 + (ai + (bi - ai) * t) * step, y0 + (aj + (bj - aj) * t) * step)];
  };
  const CASES: Record<number, [number, number][]> = { 1: [[0, 3]], 2: [[1, 0]], 3: [[1, 3]], 4: [[2, 1]], 5: [[0, 3], [2, 1]], 6: [[2, 0]], 7: [[2, 3]], 8: [[3, 2]], 9: [[0, 2]], 10: [[1, 0], [3, 2]], 11: [[1, 2]], 12: [[3, 1]], 13: [[0, 1]], 14: [[3, 0]] };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = (f(i, j) < 0 ? 1 : 0) | (f(i + 1, j) < 0 ? 2 : 0) | (f(i + 1, j + 1) < 0 ? 4 : 0) | (f(i, j + 1) < 0 ? 8 : 0);
    for (const [a, b] of CASES[c] ?? []) { const [k, at] = cut(i, j, a); next.set(k, { to: cut(i, j, b)[0], at }); }
  }
  const rings: Vector2[][] = [];
  while (next.size) {
    const ring: Vector2[] = [];
    let key = next.keys().next().value as string;
    while (next.has(key)) { const { to, at } = next.get(key)!; next.delete(key); ring.push(at); key = to; }
    if (ring.length > 8) rings.push(ring);
  }
  return rings;
}
const size = (ring: readonly Vector2[]): number => ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p.x * q.y - q.x * p.y; }, 0) / 2;
const inside = (p: Vector2, ring: readonly Vector2[]): boolean => ring.reduce((odd, a, i) => { const b = ring[(i + ring.length - 1) % ring.length]; return a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x ? !odd : odd; }, false);

const placed = ({ t, x, y, k, tilt }: Put): Dot[][] => GLYPHS[t].strokes.map((s) => s.map(([a, b, r]): Dot => [x + (a * SLIM * cos(tilt) - b * sin(tilt)) * k, y + (a * SLIM * sin(tilt) + b * cos(tilt)) * k, r * k * (k > 1 ? 0.92 : 1)]));
/** All the lines of the name, letter by letter. `out` makes it fatter, or thinner. */
export function name(out = 0, least = 0.0016, step = 0.0125): Vector2[][][] {
  return [...PUT.map(placed), [TAIL]].map((strokes) => edges(strokes, out, step).map((ring) => {
    const half = Math.floor(ring.length / 2);
    return [...simple(ring.slice(0, half + 1), least).slice(0, -1), ...simple([...ring.slice(half), ring[0]], least).slice(0, -1)];
  }));
}
/** The same, as shapes with holes. */
export function nameShapes(out = 0, least?: number): Shape[][] {
  return name(out, least).map(solid);
}
function solid(rings: Vector2[][]): Shape[] {
  if (!rings.length) return [];
  const way = Math.sign(size(rings.reduce((a, b) => (Math.abs(size(b)) > Math.abs(size(a)) ? b : a))));
  const outer = rings.filter((r) => size(r) * way > 0).map((points) => ({ points, shape: new Shape(points) }));
  for (const hole of rings.filter((r) => size(r) * way < 0)) outer.find((o) => inside(hole[0], o.points))?.shape.holes.push(new Path(hole));
  return outer.map((o) => o.shape);
}
/** From where to where it goes: left, bottom, right, top. */
export const NAME_BOX = (() => { const all = name(0, 0.01, 0.03).flat(2); return [Math.min(...all.map((p) => p.x)), Math.min(...all.map((p) => p.y)), Math.max(...all.map((p) => p.x)), Math.max(...all.map((p) => p.y))] as const; })();
/** For the page: one line of drawing for all of it, in hundredths, with the top at zero. */
export function namePath(): { box: string; line: string } {
  const [l, b, r, t] = NAME_BOX;
  const n = (v: number) => String(Math.round(v * 1000) / 10);
  const tenths = (v: number) => Math.round(v * 1000);
  // Every dot is written as a step from the one before it, which takes half of the letters.
  const pen = (v: number, i: number) => `${v < 0 || !i ? '' : ' '}${v / 10}`.replace(/^( |-|)0\./, '$1.');
  const line = name(0, 0.003).flat().map((ring) => {
    const dots = ring.map((p) => [tenths(p.x - l), tenths(t - p.y)]);
    return `M${dots[0].map((v) => v / 10).join(' ')}l${dots.slice(1).map(([x, y], k) => pen(x - dots[k][0], k) + pen(y - dots[k][1], 1)).join('')}z`;
  }).join('');
  return { box: `0 0 ${n(r - l)} ${n(t - b)}`, line };
}

/** What a pen draws, as shapes with holes. */
export function ink(strokes: readonly (readonly Dot[])[], step = 0.03, least = 0.006): Shape[] {
  return solid(edges(strokes, 0, step).map((ring) => { const half = Math.floor(ring.length / 2); return [...simple(ring.slice(0, half + 1), least).slice(0, -1), ...simple([...ring.slice(half), ring[0]], least).slice(0, -1)]; }));
}
export { curl, flow, type Dot };
