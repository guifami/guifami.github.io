import { Path, Shape, Vector2 } from 'three';
import { letters, simple } from './sculpt/shapes.ts';

/** Drawn with a pen: a line is a row of dots, each one as fat as it needs. The names on some instruments are made like this. */
type Dot = readonly [x: number, y: number, r: number];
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

/** A line that rolls up at its end around (x, y). */
function curl(x: number, y: number, r: number, from: number, turns: number, ink = 0.036, end = 0.062): Dot[] {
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

function solid(rings: Vector2[][]): Shape[] {
  if (!rings.length) return [];
  const way = Math.sign(size(rings.reduce((a, b) => (Math.abs(size(b)) > Math.abs(size(a)) ? b : a))));
  const outer = rings.filter((r) => size(r) * way > 0).map((points) => ({ points, shape: new Shape(points) }));
  for (const hole of rings.filter((r) => size(r) * way < 0)) outer.find((o) => inside(hole[0], o.points))?.shape.holes.push(new Path(hole));
  return outer.map((o) => o.shape);
}
/** What a pen draws, as shapes with holes. */
export function ink(strokes: readonly (readonly Dot[])[], step = 0.03, least = 0.006): Shape[] {
  return solid(edges(strokes, 0, step).map((ring) => { const half = Math.floor(ring.length / 2); return [...simple(ring.slice(0, half + 1), least).slice(0, -1), ...simple([...ring.slice(half), ring[0]], least).slice(0, -1)]; }));
}
export { curl, flow, type Dot };

/**
 * The name, set in two lines like the sign in front of an office: wide letters, one height, one weight. A beam goes between
 * the lines, and the room after the second one stays open. The unit is the height of the letters of the first line.
 */
export interface Letter { readonly shapes: Shape[]; readonly x: number; readonly y: number; readonly row: 0 | 1 }
const ROWS = [{ text: 'GUILHERME', size: 1, y: 1.72, gap: 0.075 }, { text: 'RUIZ', size: 1.2, y: 0, gap: 0.09 }] as const;
/** To be seen from very near, each letter is only one piece, with round curves. */
const draw = (near: boolean): readonly Letter[] => ROWS.flatMap(({ text, size, y, gap }, row) => {
  const line = letters(text, size, 580, 124, gap, near ? { curve: 28, join: true } : {});
  const start = Math.min(...line[0].shapes.flatMap((s) => s.getPoints(4)).map((p) => p.x));
  return line.map(({ shapes, x }): Letter => ({ shapes, x: x - start, y, row: row as 0 | 1 }));
});
export const LETTERS = draw(false);
export const NEAR_LETTERS = draw(true);
const reach = (row: number): number => Math.max(...LETTERS.filter((l) => l.row === row).flatMap((l) => l.shapes.flatMap((s) => s.getPoints(4)).map((p) => p.x + l.x)));
/** Where each line ends, and how tall the whole name is. */
export const NAME = { width: reach(0), second: reach(1), height: ROWS[0].y + 1, beam: { y: 1.46, h: 0.075 } } as const;
/** For the page: the letters and the beam, in hundredths, with the top at zero. */
export function namePath(): { box: string; line: string; beam: string } {
  const n = (v: number) => String(Math.round(v * 1000) / 10);
  const { width, height, beam } = NAME;
  const line = LETTERS.flatMap(({ shapes, x, y }) => shapes.flatMap((s) => [s, ...s.holes].map((path) => {
    const dots = simple(path.getPoints(8), 0.0025);
    return `M${dots.map((p) => `${n(p.x + x)} ${n(height - y - p.y)}`).join('L')}z`;
  }))).join('');
  return { box: `0 0 ${n(width)} ${n(height)}`, line, beam: `M0 ${n(height - beam.y - beam.h)}H${n(width)}V${n(height - beam.y)}H0z` };
}
