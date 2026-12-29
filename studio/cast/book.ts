import { type BufferGeometry, Color, type Group, Shape, Vector2 } from 'three';
import type { Look } from '../../src/world/look.ts';
import { ARCH, BOOK, sink } from '../../src/app/domain/journey.ts';
import { type Dot, curl, flow, ink } from '../lettering.ts';
import { Q, lamp, metal } from '../kit.ts';
import { ball, block, crease, fine, group, painted, piece, rod, slab } from '../sculpt/shapes.ts';
import { plain } from './people.ts';

const { PI, cos, sin } = Math;
const GOLD: Look = { kind: 'metal', color: '#E6B450', rough: 0.3, metal: 0.65 };
const PAPER = '#F8E9C8';

/** The line of the opening on one half, from the floor to the gutter, `out` metres away from it. */
const arc = (out: number): Vector2[] => {
  const it = [new Vector2(ARCH.half + out, 0)];
  for (let i = 0; i <= 26; i++) { const a = (i / 26) * (PI / 2); it.push(new Vector2(cos(a) * (ARCH.half + out), ARCH.spring + sin(a) * (ARCH.rise + out))); }
  return it;
};
/** A right half of a page with the way in cut out of it. */
export const leaf = (w: number, h: number, out: number, low = 0): Shape => {
  const way = arc(out);
  way[0].y = low;
  return new Shape([new Vector2(w - 0.1, low), new Vector2(w, low + 0.1), new Vector2(w, h - 0.14), new Vector2(w - 0.14, h), new Vector2(0, h), ...way.reverse()]);
};
const band = (out: number, inner: number, low = 0): Shape => { const [a, b] = [arc(out), arc(inner)]; a[0].y = b[0].y = low; return new Shape([...a, ...b.reverse()]); };

/** Leans a flat thing on the open page: it goes back at the gutter, as paper does. `side` is -1 for the page on the left. */
export function onPage(g: BufferGeometry, side: number, k = 1, up = 0): BufferGeometry {
  const it = g.index ? g.toNonIndexed() : g;
  const p = it.attributes['position'];
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * side, p.getY(i), p.getZ(i) + sink(Math.abs(p.getX(i)), k) + up);
  if (side < 0) for (let i = 0; i < p.count; i += 3) { const [a, b] = [[p.getX(i), p.getY(i), p.getZ(i)], [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]]; p.setXYZ(i, b[0], b[1], b[2]); p.setXYZ(i + 1, a[0], a[1], a[2]); }
  return crease(it, 0.7);
}

/** A plant of ink, that goes up along the side of a page. */
export const vine = (): Dot[][] => {
  const line = flow([[0, 0, 0.012], [0.16, 0.55, 0.034], [-0.1, 1.15, 0.036], [0.12, 1.8, 0.034], [-0.06, 2.45, 0.032], [0.06, 3.0, 0.02]], 9);
  const twigs: Dot[][] = [[0.34, 0.62, 0.2, 1.05, 1], [-0.34, 1.12, 0.2, -0.05, -1], [0.36, 1.86, 0.19, 1.05, 1], [-0.28, 2.42, 0.17, -0.05, -1], [0.26, 2.98, 0.17, 1.0, 1]].map(([x, y, r, a, s]) => curl(x, y, r, a * PI, 0.85 * -s, 0.026, 0.058));
  const leaves: Dot[][] = [[0.14, 0.3, 0.42], [-0.02, 0.86, -0.5], [0.0, 1.5, 0.46], [0.05, 2.14, -0.42], [0.0, 2.72, 0.4]].map(([x, y, s]) => flow([[x, y, 0.012], [x + s * 0.4, y + 0.02, 0.066], [x + s * 0.85, y + 0.13, 0.008]], 7));
  return [line, ...twigs, ...leaves];
};

/** A book as tall as a house, open, and the way into the story cut through its pages. It looks to +Z. */
export function book(): Group {
  const it = group();
  const { w, h } = BOOK;
  const leather: Look = { kind: 'tolex', color: '#7A1431', color2: '#4E0A20', rough: 0.45, coat: 0.3, scale: 26 };
  for (const s of [-1, 1]) {
    // The cover, with corners of gold.
    it.add(piece(fine(onPage(slab(leaf(w + 0.3, h + 0.26, 0.34), 0.18, 0.05, 3), s, 0.25, -0.62), 0.4), leather));
    for (const top of [true, false]) {
      const c = new Shape([[0, 0], [-1.15, 0], [-0.9, -0.24], [-0.52, -0.3], [-0.3, -0.52], [-0.24, -0.9], [0, -1.15]].map(([x, y]) => new Vector2(w + 0.36 + x, top ? h + 0.32 + y : -y)));
      it.add(piece(onPage(slab(c, 0.27, 0.05, 3), s, 0.25, -0.62), GOLD));
      it.add(piece(ball(0.09, 18), GOLD, [s * (w - 0.02), top ? h - 0.06 : 0.36, sink(w, 0.25) - 0.47], [0, 0, 0], [1, 1, 0.6]));
    }
    // The paper: many sheets, each one a little shorter than the one under it.
    const N = 9;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const tone = i % 2 ? '#E2C890' : '#F3E0B4';
      it.add(piece(fine(onPage(slab(leaf(w - 0.02 - t * 0.1 - (i % 2) * 0.02, h - t * 0.05, 0.03), 0.052, 0.012, 1), s, 0.3 + t * 0.62, -0.46 + t * 0.4), i === 0 ? 0.6 : 0.45), { ...plain(tone, 0.85, { soft: 0.4 }), glow: 0.06 }));
    }
    // The page on top, and what is drawn on it.
    const lies = (g: BufferGeometry, look: Look, up: number, cell = 0.4) => it.add(piece(fine(onPage(g, s, 1, up), cell), look));
    lies(slab(leaf(w - 0.14, h - 0.06, 0), 0.03, 0.01, 1), { ...plain(PAPER, 0.8, { soft: 0.5 }), glow: 0.12 }, 0, 0.2);
    const strip = (x0: number, x1: number, y0: number, y1: number) => new Shape([new Vector2(x0, y0), new Vector2(x1, y0), new Vector2(x1, y1), new Vector2(x0, y1)]);
    for (const [d, t] of [[0.32, 0.055], [0.43, 0.02]] as const) for (const it of [strip(w - d - t, w - d, d - 0.12, h - d), strip(0.05, w - d, h - d, h - d + t), strip(ARCH.half + 0.44 + d - 0.32, w - d, d - 0.12, d - 0.12 + t)]) lies(slab(it, 0.02, 0.006, 1), GOLD, 0.024, 0.3);
    lies(slab(band(0.47, 0.42, 0.2), 0.02, 0.006, 1), GOLD, 0.024, 0.3);
    lies(slab(band(0.3, 0.13), 0.05, 0.014, 2), GOLD, 0.03, 0.3);
    lies(slab(band(0.1, 0.0), 0.05, 0.01, 1), lamp('#FFD582', 2.4), 0.03, 0.3);
    const plant = slab(ink(vine(), 0.025, 0.006), 0.024, 0.008, 1);
    plant.scale(1.12, 1.18, 1); plant.translate(w - 0.92, 0.62, 0);
    lies(plant, plain('#1F6E63', 0.5, { coat: 0.3 }), 0.026, 0.4);
    for (const [x, y, r, c] of [[0.16, 1.18, 0.075, '#E8452C'], [-0.55, 1.98, 0.07, '#F39A1F'], [0.2, 2.86, 0.075, '#E8452C'], [-0.5, 3.52, 0.065, '#F39A1F'], [0.1, 4.2, 0.07, '#E8452C']] as const) lies(slab(new Shape().absarc(w - 0.92 + x + 0.24, 0.62 + y - 0.44, r, 0, PI * 2, false) as Shape, 0.03, 0.01, 1), plain(c, 0.4, { coat: 0.5 }), 0.03, 1);
    // Lines that nobody can read from here: what they say is inside.
    for (let i = 0; i < 3; i++) {
      const y = h - 0.62 - i * 0.26;
      const [a, b] = [0.42 + (i ? 0 : 0.5), w - 0.75 - (i === 2 ? 1.05 : i * 0.12)];
      let x = a;
      for (let n = 0; x < b - 0.15; n++) { const l = Math.min(b - x, 0.2 + 0.32 * Math.abs(sin(n * 12.9 + i * 7.3 + s * 3))); lies(slab(new Shape([[x, y], [x + l, y], [x + l, y + 0.075], [x, y + 0.075]].map(([u, v]) => new Vector2(u, v))), 0.014, 0.004, 1), plain('#7A5A3A', 0.8), 0.018, 0.4); x += l + 0.08; }
    }
  }
  // The gutter over the way in, and what holds the sheets together.
  it.add(piece(fine(block(0.09, h - ARCH.spring - ARCH.rise - 0.06, 0.05, 0.02, 1), 0.4), plain('#D9BE8A', 0.9), [0, (h + ARCH.spring + ARCH.rise) / 2, -0.02]));
  it.add(piece(rod(0.09, 0.5, 14), plain('#D3190F', 0.5), [0, h + 0.04, -0.42], [Q, 0, 0]));
  // The edge of the way in: layers of paper, each one smaller and further in, with light between them.
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const rim: Vector2[] = [];
    for (const s of [1, -1]) {
      const half = arc(0.4).map((p, n) => {
        const cut = -0.06 - t * 0.34 + 0.05 * sin(n * 1.7 + i * 2.1 + s) + 0.03 * sin(n * 3.9 + i);
        const q = arc(cut)[n];
        return new Vector2(q.x * s, q.y);
      });
      rim.push(...(s > 0 ? half : half.reverse().slice(1)));
    }
    const wall = new Shape([...arc(0.5), ...arc(0.5).reverse().map((p) => new Vector2(-p.x, p.y)).slice(1), ...rim.reverse()]);
    const tone = ['#FFE9BE', '#FFD48A', '#FFB65A', '#FF9440', '#F0703A'][i];
    it.add(piece(fine(slab(wall, 0.05, 0.012, 1), 0.3), { ...plain(tone, 0.8, { soft: 0.5 }), glow: 0.1 + t * 0.12 }, [0, 0, -0.16 - i * 0.24]));
  }
  // The lock of the cover, and the socket on it.
  const lock = group([BOOK.lock.x, BOOK.lock.y, sink(-BOOK.lock.x) + 0.04]);
  lock.rotation.y = Math.atan(0.26);
  const plate = new Shape(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * PI * 2; const r = 0.4 + 0.045 * cos(a * 8); return new Vector2(cos(a) * r, sin(a) * r * 1.12); }));
  lock.add(piece(slab(plate, 0.09, 0.03, 3), GOLD), piece(rod(0.2, 0.09, 30), metal('#D7DADF', 0.22), [0, 0, 0.06], [Q, 0, 0]), piece(rod(0.12, 0.02, 24), plain('#0D0A0C', 0.4), [0, 0, 0.112], [Q, 0, 0]));
  for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; lock.add(piece(ball(0.036, 12), metal('#F2D27C', 0.25), [cos(a) * 0.3, sin(a) * 0.33, 0.05], [0, 0, 0], [1, 1, 0.5])); }
  it.add(lock);
  return it;
}

const HOT = [new Color('#FFF6CF'), new Color('#FFD04A'), new Color('#FFA035')];
/** Gold with fire at the bottom. */
export const burning = (g: BufferGeometry, low: number, high: number): BufferGeometry => painted(g, (_x, y, _z, _i, out) => {
  const t = Math.min(1, Math.max(0, (high - y) / (high - low)));
  return t < 0.5 ? out.copy(HOT[0]).lerp(HOT[1], t * 2) : out.copy(HOT[1]).lerp(HOT[2], t * 2 - 1);
});
