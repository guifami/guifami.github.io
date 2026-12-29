import { Path, Shape, Vector2 } from 'three';

type P2 = [number, number];
/** The outlines of the badges from the Itaú, in the 600 pixels of their pictures: what is cut out to hang on the stage. */
export interface Cutout { shapes: (inset: number) => Shape[]; /** Where the two cables hold it, from the middle: to the sides and up, in parts of its size. */ hold: [number, number] }

const line = (points: P2[]) => new Shape(points.map(([x, y]) => new Vector2(x, y)));
const disc = (x: number, y: number, r: number) => { const it = new Shape(); it.absarc(x, y, r, 0, Math.PI * 2, false); return it; };
/** A rectangle with round corners, turned around its middle. */
function plate(cx: number, cy: number, w: number, h: number, r: number, turn = 0): Shape {
  const points: P2[] = [];
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  for (const [sx, sy, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) {
    for (let i = 0; i <= 8; i++) {
      const a = (from + i / 8) * (Math.PI / 2);
      const [x, y] = [sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r];
      points.push([cx + x * c - y * s, cy + x * s + y * c]);
    }
  }
  return line(points);
}
/** A line with a width, with its corners closed. */
function track(points: P2[], w: number): Shape {
  const side = (s: number): P2[] => points.map(([x, y], i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
    const unit = (p: P2, q: P2): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
    const [u, v] = [unit(i ? a : points[i], i ? points[i] : b), unit(i < points.length - 1 ? points[i] : a, i < points.length - 1 ? b : points[i])];
    const n: P2 = [-(u[1] + v[1]), u[0] + v[0]];
    const k = (s * w) / 2 / ((n[0] * -u[1] + n[1] * u[0]) || 1);
    return [x + n[0] * k, y + n[1] * k];
  });
  return line([...side(1), ...side(-1).reverse()]);
}

const CIRCUITS: { at: P2; path: P2[] }[] = [
  { at: [148.8, 37.2], path: [[156, 43.2], [185.5, 66.2], [188, 96.7], [206, 111]] },
  { at: [185, 31.8], path: [[191.8, 37.5], [225, 67.3], [246, 66]] },
  { at: [155, 81.3], path: [[155.5, 89.7], [158, 132.5], [170, 143.5]] },
  { at: [95.3, 141], path: [[103.8, 141.2], [147.5, 141.7], [160, 154.5]] },
  { at: [51.2, 136.8], path: [[57, 143.4], [82, 172], [112.5, 173.3], [127, 189]] },
  { at: [47.2, 173.3], path: [[53.6, 179.7], [84.5, 211.3], [84.5, 226]] },
  { at: [552, 397.2], path: [[545.9, 390.8], [515, 356.5]] },
  { at: [547, 433.5], path: [[541.5, 426.6], [517, 397.3], [488, 395.4]] },
  { at: [502.8, 427.8], path: [[494.4, 427.5], [452, 425.6]] },
  { at: [441.7, 485.7], path: [[441.2, 477.7], [440.4, 436]] },
  { at: [446.3, 530], path: [[440.1, 524.8], [410.7, 499.2], [409.7, 470]] },
  { at: [409.8, 534.2], path: [[403.5, 527.8], [374, 500.3]] },
];
/** The hand that points at the medals, as the page of the badges draws it. */
const HAND: P2[] = [[549.2, 526.6], [550, 520.9], [554.9, 518.6], [558.8, 520.2], [580.2, 549.2], [583, 542.6], [591.4, 539], [594.6, 543.4], [589.9, 553.4], [589.7, 562], [590.9, 570.3], [590.4, 578.5], [585.2, 585.2], [577.5, 590.6], [570.7, 592.9], [562.6, 591.2], [555, 585.4], [547.4, 576.6], [539.6, 566], [537.9, 561.2], [540.2, 557.4], [544.2, 556.4], [544.2, 550.6], [548.5, 548], [550.8, 547.8], [550.4, 541.8], [555, 538.6]];

const medal = (dx: number): Cutout => ({
  shapes: (inset) => [disc(300.35 + dx, 299.5, 299.2 - inset), disc(550.7 + dx, 518.5, 17.9 - inset / 2), line(HAND.map(([x, y]) => [x + dx, y]))],
  hold: [0.3, 0.33],
});
export const CUTOUTS: Record<string, Cutout> = {
  'images/itau-arquitetura-de-solucoes-expert.webp': medal(0),
  'images/itau-rpa-automation-anywhere-expert.webp': medal(0.67),
  'images/itau-hacka-pro.webp': {
    shapes: (inset) => [
      plate(300, 295.7, (290 - inset) * Math.SQRT2, (290 - inset) * Math.SQRT2, 45, Math.PI / 4),
      plate(301, 301.3, 560 - 2 * inset, 100 - 2 * inset, 8),
      ...CIRCUITS.flatMap(({ at, path }) => [disc(...at, 12.6 - inset / 2), track(path, 7.2 - inset / 2)]),
    ],
    hold: [0.12, 0.3],
  },
};
/** From the pixels of a picture `size` wide to metres, with the middle of the picture at 0. */
export const inMetres = (shapes: Shape[], size: number): Shape[] => shapes.map((it) => {
  const { shape, holes } = it.extractPoints(56);
  const move = (p: Vector2) => new Vector2((p.x / 600 - 0.5) * size, (0.5 - p.y / 600) * size);
  const own = new Shape(shape.map(move).reverse());
  own.holes.push(...holes.map((hole) => new Path(hole.map(move))));
  return own;
});
