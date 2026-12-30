import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Group, Path, Shape, Vector2, Vector3 } from 'three';
import type { Look } from '../../src/world/look.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { block, crease, dice, fine, group, hoop, hose, painted, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import { type At, FACE, bench, mm, over, sticker } from './bench.ts';
import { BIGSBY, BOOK_HEAD, GRETSCH, GRETSCH_GUARD, GRETSCH_HEAD, RIC, RIC_GUARD, RIC_HEAD, RIC_LIFT, RIC_NAME, SINGLE, SINGLE_GUARD, VIOLIN, VIOLIN_GUARD, VIOLIN_HEAD } from './outlines.ts';
import { plain } from './people.ts';
import type { Pins } from './strap.ts';

/**
 * The five instruments of the day at the Raul Gil. Two belong to the children, in the colours of the picture that Gui
 * sent: his Epiphone Viola, and the blue Les Paul of Rafa. Three are of the kind that the Beatles played: a Höfner
 * 500/1 of 1963 for the left hand, a Gretsch Tennessean and a Rickenbacker 325 of 1964.
 */
const Q = Math.PI / 2;
// The stage has little to see in a mirror, so that polished metal would be black there.
const CHROME: Look = { kind: 'metal', color: '#DDE0E4', rough: 0.24, metal: 0.45 };
const NICKEL: Look = { kind: 'metal', color: '#DEDBD3', rough: 0.32, metal: 0.45 };
const GOLD: Look = { kind: 'metal', color: '#DDBB72', rough: 0.32, metal: 0.55 };
const DARK = plain('#121214', 0.45);
const EBONY = plain('#1A1412', 0.5);
const CREAM = plain('#F0E8CF', 0.4);
const IVORY = plain('#F4EEDC', 0.35);
const ROSEWOOD: Look = { kind: 'wood', color: '#3B2419', color2: '#24150F', rough: 0.45, scale: 14, axis: 'y' };

/** The runs of an outline as one closed line, still in millimetres. */
export function line(runs: At[][], step = 7): At[] {
  const out: At[] = [];
  for (const run of runs) {
    const points = run.length < 3 ? run : new CatmullRomCurve3(run.map(([x, y]) => new Vector3(x, y, 0)), false, 'centripetal')
      .getSpacedPoints(Math.ceil(run.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - run[i][0], p[1] - run[i][1]), 0) / step)).map((p): At => [p.x, p.y]);
    for (const p of points) if (!out.length || Math.hypot(p[0] - out.at(-1)![0], p[1] - out.at(-1)![1]) > 0.3) out.push(p);
  }
  if (Math.hypot(out[0][0] - out.at(-1)![0], out[0][1] - out.at(-1)![1]) < 0.3) out.pop();
  return out;
}
/** How far a point is from the edge. */
function away(edge: At[], x: number, y: number): number {
  let least = Infinity;
  edge.forEach(([ax, ay], i) => {
    const [bx, by] = edge[(i + 1) % edge.length];
    const [dx, dy] = [bx - ax, by - ay];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    least = Math.min(least, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  });
  return least;
}
/** The same line, `by` millimetres inside. */
function inset(edge: At[], by: number): At[] {
  const area = edge.reduce((sum, [x, y], i) => { const [u, v] = edge[(i + 1) % edge.length]; return sum + x * v - u * y; }, 0);
  return edge.map(([x, y], i) => {
    const [a, b] = [edge[(i + edge.length - 1) % edge.length], edge[(i + 1) % edge.length]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const k = (by * Math.sign(area)) / Math.hypot(dx, dy);
    return [x - dy * k, y + dx * k];
  });
}

type Stop = readonly [number, string];
/** A colour for each distance from the edge. */
function burst(stops: readonly Stop[], d: number, out: Color): Color {
  const i = stops.findIndex(([at]) => at > d);
  if (i < 0) return out.setStyle(stops.at(-1)![1], '');
  if (!i) return out.setStyle(stops[0][1], '');
  const [[a, low], [b, high]] = [stops[i - 1], stops[i]];
  const t = (d - a) / (b - a);
  return out.setStyle(low, '').lerp(new Color().setStyle(high, ''), t * t * (3 - 2 * t));
}
/** One instrument while it is being built. */
export class Luthier {
  readonly it = group();
  readonly at: ReturnType<typeof bench>;
  readonly nut: number;
  private edge: At[] = [];
  private arch = 0;
  private carved = false;
  /** `nut` is the height of the nut from the middle of the body, in millimetres. */
  constructor(nut: number) {
    this.nut = nut;
    this.at = bench(mm(nut));
    this.it.userData.slack = 0.0005;
  }
  add(...parts: (Group | ReturnType<typeof piece>)[]): void { this.it.add(...parts); }

  /** The body: its front rises from the edge to the middle, and its colour goes from the edge inwards. */
  body(runs: At[][], { thick, soft = 3, arch = 0, stops, coat = 1, binding, flame = 0, carved = false }: { thick: number; /** Cut from thick wood, as a Les Paul: a dip all around the edge, a slope, a level middle, and a flat back. */ carved?: boolean; soft?: number; arch?: number; stops: readonly Stop[]; coat?: number; binding?: Look; flame?: number }): void {
    this.edge = line(runs);
    this.arch = arch;
    this.carved = carved;
    const g = fine(slab(this.at.path(this.edge), mm(thick), mm(soft), 3), flame ? 0.0085 : carved ? 0.012 : 0.026);
    const p = g.attributes['position'];
    for (let i = 0; i < p.count; i++) {
      const front = p.getZ(i) > 0;
      const rise = this.rise(p.getX(i), p.getY(i));
      p.setZ(i, FACE - mm(arch + thick / 2) + p.getZ(i) + mm(arch) * rise * (front ? 1 : carved ? 0 : -0.6));
    }
    const smooth = crease(g, 0.6);
    const [q, n] = [smooth.attributes['position'], smooth.attributes['normal']];
    // The light runs over the curve itself, and not over the triangles that draw it.
    for (let i = 0; i < q.count; i++) {
      const [x, y, e] = [q.getX(i), q.getY(i), mm(3)];
      if (n.getZ(i) < 0.75 || away(this.edge, x / mm(1), y / mm(1) - this.nut) < soft + 1) continue;
      const slant = new Vector3(this.rise(x - e, y) - this.rise(x + e, y), this.rise(x, y - e) - this.rise(x, y + e), (2 * e) / mm(arch || 1)).normalize();
      n.setXYZ(i, slant.x, slant.y, slant.z);
    }
    // Flamed maple has soft waves across the grain, that meet in the middle, where the two halves are glued.
    const wave = (x: number, y: number) => 1 - flame * (0.5 + 0.5 * Math.sin((y / mm(1) - Math.abs(x / mm(1)) * 0.42) * 0.36 + Math.sin(y * 21) * 0.9 + Math.sin(x * 34) * 0.5)) ** 1.6;
    this.add(piece(painted(smooth, (x, y, _z, i, out) => burst(stops, Math.abs(n.getZ(i)) < 0.5 ? 0 : away(this.edge, x / mm(1), y / mm(1) - this.nut), out).multiplyScalar(wave(x, y))), { ...plain(stops.at(-1)![1], 0.16), coat }));
    if (binding) {
      this.add(piece(this.rim(3.2, 5.5), binding, [0, 0, over(-arch + 0.7)]));
    }
  }
  /** A strip that goes all around the front, `w` wide and `h` deep. */
  private rim(w: number, h: number): BufferGeometry {
    const [outer, inner] = [inset(this.edge, -0.5), inset(this.edge, w)];
    const n = outer.length;
    const rows = [[outer, -h], [outer, -0.8], [inset(this.edge, 0.4), 0], [inner, 0], [inner, -h]] as const;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(rows.flatMap(([points, z]) => points.flatMap(([x, y]) => [mm(x), this.at.up(y), mm(z)]))), 3));
    const way = outer.reduce((sum, [x, y], i) => { const [u, v] = outer[(i + 1) % n]; return sum + x * v - u * y; }, 0) > 0;
    g.setIndex(rows.slice(1).flatMap((_, r) => outer.flatMap((_p, i) => { const [a, b] = [r * n + i, r * n + ((i + 1) % n)]; return way ? [a, b, a + n, b, b + n, a + n] : [a, a + n, b, b, a + n, b + n]; })));
    return crease(g, 0.5);
  }
  private rise(x: number, y: number): number {
    if (!this.arch) return 0;
    const d = away(this.edge, x / mm(1), y / mm(1) - this.nut);
    if (!this.carved) return 1 - Math.exp(-((d / 46) ** 1.6));
    const t = Math.min(1, Math.max(0, (d - 7) / 62));
    return t * t * t * (t * (t * 6 - 15) + 10) - 0.1 * Math.exp(-(((d - 13) / 8) ** 2));
  }
  /** Height of the front at some place, over which small things stand. */
  skin(x: number, y: number): number { return over(this.arch * (this.rise(mm(x), this.at.up(y)) - 1)); }
  /** Lays something flat on the curve of the front. */
  lay(g: BufferGeometry, look: Look, high = 0.4): void {
    const p = g.attributes['position'];
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + over(this.arch * (this.rise(p.getX(i), p.getY(i)) - 1) + high));
    this.add(piece(crease(g, 0.6), look));
  }

  /** Neck, board and frets. `top` is the height of the board over the wood, in millimetres. */
  neck({ scale, frets, end, nut, last, top, wood, board = ROSEWOOD, binding, thick = 21, join = end }: { scale: number; frets: number; end: number; nut: number; last: number; top: number; wood: Look; board?: Look; binding?: Look; thick?: number; join?: number }): { top: number; inlay: (n: number) => number; wide: (y: number) => number; dots: (list: number[], twice: number[], look: Look, r?: number, side?: number) => void } {
    const { up } = this.at;
    const wide = (y: number) => nut + (y / end) * (last - nut);
    const fret = (n: number) => -scale * (1 - 2 ** (-n / 12));
    const blade = (from: number, grow: number) => { const s = new Shape(); const [a, b] = [mm(wide(from) / 2 + grow), mm(wide(0) / 2 + grow)]; s.moveTo(-a, up(from)); s.lineTo(a, up(from)); s.lineTo(b, up(0)); s.lineTo(-b, up(0)); s.closePath(); return s; };
    const z = over(top);
    this.add(piece(slab(blade(join, -0.4), mm(thick), mm(9), 4), wood, [0, 0, z - mm(5 + thick / 2)]), piece(slab(blade(end, binding ? -1.4 : 0), mm(6), mm(1.2), 2), board, [0, 0, z - mm(3)]));
    if (binding) this.add(piece(slab(blade(end, 0), mm(4.8), mm(0.6), 1), binding, [0, 0, z - mm(3.2)]));
    for (let n = 1; n <= frets; n++) this.add(piece(rod(mm(1.2), mm(wide(fret(n)) - 1.5), 6), NICKEL, [0, up(fret(n)), z + mm(0.3)], [0, 0, Q]));
    this.add(piece(block(mm(nut), mm(4.4), mm(7), mm(0.8), 1), IVORY, [0, up(2.2), z - mm(1)]));
    const inlay = (n: number) => (fret(n) + fret(n - 1)) / 2;
    const dots = (list: number[], twice: number[], look: Look, r = 3.4, side = 0) => { for (const n of list) for (const x of twice.includes(n) ? [-9.5, 9.5] : [side]) this.add(piece(rod(mm(r), mm(0.5), 14), look, [mm(x), up(inlay(n)), z + mm(0.25)], [Q, 0, 0])); };
    return { top: z, inlay, wide, dots };
  }

  /** The head leans back from the nut. What is added to it has its own numbers from there. */
  head(runs: At[][], look: Look, top: number, { thick = 15, lean = 0.24, back, binding }: { thick?: number; lean?: number; back?: Look; binding?: Look } = {}): Group {
    const own = group([0, this.at.up(0), top - mm(5)]);
    own.rotation.x = -lean;
    const edge = line(runs, 6);
    const cut = (by: number) => new Shape((by ? inset(edge, by) : edge).map(([x, y]) => new Vector2(mm(x), mm(y))));
    if (back) own.add(piece(slab(cut(0), mm(thick), mm(1.4), 2), back, [0, 0, -mm(thick / 2 + 1)]));
    if (binding) own.add(piece(slab(cut(0), mm(4), mm(0.6), 1), binding, [0, 0, -mm(2.2)]));
    own.add(piece(slab(cut(binding ? 1.8 : 0), mm(back ? 2.4 : thick), mm(back ? 0.6 : 1.4), 2), look, [0, 0, -mm(back ? 1.2 : thick / 2)]));
    this.add(own);
    return own;
  }

  /**
   * Strings from the tail, over the bridge and the nut, to their pegs: from the lowest to the highest. `half` is half
   * the width they take in each of the three places.
   */
  strings(own: Group, top: number, { tail, bridge, half, pegs, radii, left = false, look = NICKEL }: { tail: [number, number]; bridge: [number, number]; half: [number, number, number]; pegs: At[]; radii: number[]; left?: boolean; look?: Look }): void {
    const { taut } = this.at;
    const inner = bench(0);
    pegs.forEach(([px, py], i) => {
      const side = ((i / (pegs.length - 1)) * 2 - 1) * (left ? -1 : 1);
      const [a, b, c] = half.map((w) => w * side);
      const [high, low] = [over(bridge[1]), top + mm(2.6)];
      taut(this.it, [a, tail[0], over(tail[1])], [b, bridge[0], high], radii[i], look);
      taut(this.it, [b, bridge[0], high], [c, 2.4, low], radii[i], look);
      inner.taut(own, [c, 2.4, low - own.position.z], [px - Math.sign(px) * 3, py, mm(5)], radii[i], look);
    });
  }

  screws(at: At[], z: number, look: Look = NICKEL, r = 2.4): void { for (const [x, y] of at) this.add(piece(pill(mm(r), mm(r * 0.5), 0.5, 10), look, [mm(x), this.at.up(y), z], [Q, 0, 0])); }

  done(pins: [P3, P3], size: number): Group {
    this.it.userData['pins'] = pins.map(([x, y, z]): P3 => [mm(x), this.at.up(y), z]) as Pins;
    for (const [x, y, z] of pins) this.add(piece(pill(mm(6.5), mm(3), 0.5, 14), CHROME, [mm(x), this.at.up(y), z], [0, 0, y < -500 ? Math.PI : 0.3]));
    this.it.scale.setScalar(size);
    return this.it;
  }
}

/** Pegs on both sides of a head: a post, a shaft, and a button of its own kind. */
export function pegs(own: Group, places: At[], button: (side: number) => ReturnType<typeof piece>[], reach: number, post = 3.2): void {
  for (const [x, y] of places) {
    const side = Math.sign(x);
    own.add(piece(pill(mm(post * 2), mm(2), 0.5, 16), CHROME, [mm(x), mm(y), 0], [Q, 0, 0]), piece(rod(mm(post), mm(9), 12), CHROME, [mm(x), mm(y), mm(4.5)], [Q, 0, 0]));
    own.add(piece(rod(mm(2), mm(reach), 8), CHROME, [mm(x + (side * reach) / 2), mm(y), -mm(9)], [0, 0, Q]));
    const end = group([mm(x + side * reach), mm(y), -mm(9)]);
    end.add(...button(side));
    own.add(end);
  }
}
/** A plate of mother-of-pearl: a pale one, with clouds in it. */
function pearl(shape: Shape, thick: number, seed: number): BufferGeometry {
  const roll = dice(seed);
  const g = fine(slab(shape, mm(thick), mm(0.7), 1), 0.014);
  const [a, b] = [new Color().setStyle('#FBF6E6', ''), new Color().setStyle('#CFC4A2', '')];
  return painted(g, (_x, _y, _z, _i, out) => out.copy(a).lerp(b, roll() ** 1.4));
}
/** One of the pickups of Höfner: a dark frame, a chrome top, four poles and a bar. */
function staple(w: number, h: number, high: number, top: Look): Group {
  const it = group();
  it.add(piece(block(mm(w), mm(h), mm(high), mm(5), 2), DARK, [0, 0, mm(high / 2)]), piece(block(mm(w * 0.82), mm(h * 0.74), mm(3), mm(1.4), 2), top, [0, 0, mm(high + 0.6)]));
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * w * 0.18;
    it.add(piece(pill(mm(3.6), mm(2), 0.5, 14), CHROME, [mm(x), mm(h * 0.17), mm(high + 1.8)], [Q, 0, 0]), piece(block(mm(9), mm(2.6), mm(2), mm(0.6), 1), CHROME, [mm(x), -mm(h * 0.18), mm(high + 2.4)]));
  }
  it.add(piece(block(mm(w * 0.7), mm(1.4), mm(1), mm(0.3), 1), DARK, [0, -mm(h * 0.03), mm(high + 2)]));
  return it;
}
/** The control plate of Höfner: two round knobs at the ends, and three switches between them. */
function panel(it: Luthier, corners: At[], knobs: [At, At], switches: At[], turn: number, knob: Look, seed: number): void {
  const z = it.skin(...corners[0]);
  const plate = pearl(it.at.path(corners), 2.6, seed);
  plate.translate(0, 0, z + mm(3));
  it.add(piece(plate, plain('#EFE8D2', 0.25, { coat: 0.8 })));
  for (const [x, y] of knobs) it.add(piece(pill(mm(10), mm(4), 0.4, 20, mm(8.5)), knob, [mm(x), it.at.up(y), z + mm(4)], [Q, 0, 0]), piece(pill(mm(7), mm(11), 0.35, 18, mm(6)), knob, [mm(x), it.at.up(y), z + mm(4)], [Q, 0, 0]));
  for (const [x, y] of switches) it.add(piece(block(mm(9), mm(14), mm(1), mm(0.3), 1), DARK, [mm(x), it.at.up(y), z + mm(4.4)], [0, 0, turn]), piece(block(mm(7.5), mm(6.5), mm(7), mm(1.2), 1), IVORY, [mm(x), it.at.up(y), z + mm(6.6)], [0, 0, turn]));
}
/** Where the strings of a Höfner end: a bar held by wires, which go to a plate at the bottom. */
function trapeze(it: Luthier, bar: number, foot: number, end: number, w: number, look: Look): void {
  const { up } = it.at;
  it.add(piece(block(mm(w), mm(19), mm(8), mm(2), 2), look, [0, up(bar), over(8)]));
  for (const s of [-1, 1]) for (const k of [0.62, 0.3]) it.add(piece(hose([[mm(s * w * 0.5 * k), up(bar), over(7)], [mm(s * w * 0.42 * k), up((bar + foot) / 2), over(4)], [mm(s * w * 0.34 * k), up(foot), over(0)]], mm(1.5), 12, 6), CHROME));
  it.add(piece(block(mm(w * 0.62), mm(7), mm(5), mm(1), 1), CHROME, [0, up(foot), over(0)]), piece(block(mm(22), mm(Math.abs(end - foot)), mm(3), mm(1), 1), { ...CHROME, color: '#B9BBC0', rough: 0.3 }, [0, up((foot + end) / 2), over(-3.5)], [-0.18, 0, 0]));
}

const HOFNER_PEGS: [At[], number] = [[[-22.5, 61], [-23.5, 104], [11.5, 103], [15.5, 59]], 34];
/** The head of the Höfner: black, with the name and four pegs. */
function basshead(it: Luthier, top: number, flip: 1 | -1): [Group, At[]] {
  const turn = (runs: At[][]) => runs.map((run) => run.map(([x, y]): At => [x * flip, y]));
  const own = it.head(turn(VIOLIN_HEAD), plain('#141214', 0.34, { coat: 0.35 }), top, { back: { kind: 'wood', color: '#5B2E1B', color2: '#3E1D12', rough: 0.35, scale: 11, axis: 'y', coat: 0.6 }, lean: 0.2 });
  const places = HOFNER_PEGS[0].map(([x, y]): At => [x * flip, y]);
  pegs(own, places, () => [piece(block(mm(12), mm(22), mm(10), mm(3.6), 2), CREAM)], HOFNER_PEGS[1], 4);
  const own0 = bench(0);
  own0.sign(own, 'Höfner', 11, 640, 70, [flip > 0 ? -30 : -27, 118], 0.1, 0.25, mm(0.4), plain('#EFE6CB', 0.3));
  // From the lowest string to the highest: up one side and down the other.
  return [own, places];
}

/** The violin outline again, a little bigger than the one of Höfner, as the Epiphone is. */
const VIOLA: At[][] = VIOLIN.map((run) => run.map(([x, y]): At => [x * 1.075, -452 + (y + 441.4) * 1.045]));
const VIOLA_HEAD: At[][] = [
  [[-21, 0], [-22, 11], [-27, 24], [-36, 35], [-39.5, 44]], [[-39.5, 44], [-38, 76], [-40, 110], [-45, 143]],
  [[-45, 143], [-34, 146], [-20, 151], [-8, 154], [0, 152], [8, 154], [20, 151], [34, 146], [45, 143]],
  [[45, 143], [40, 110], [38, 76], [39.5, 44]], [[39.5, 44], [36, 35], [27, 24], [22, 11], [21, 0]],
];
/** The Epiphone Viola of Gui, in the colours of the picture. */
export function viola(size = 1): Group {
  const it = new Luthier(700);
  it.body(VIOLA, { thick: 46, arch: 9, binding: CREAM, flame: 0.2, stops: [[0, '#3A120A'], [8, '#5E1D0E'], [24, '#A84516'], [50, '#DD8420'], [84, '#F0A42C']] });
  const { up } = it.at;
  const { top, dots } = it.neck({ scale: 774.7, frets: 22, end: -563, nut: 42, last: 56, top: 13, wood: { kind: 'wood', color: '#6B2E1A', color2: '#4B1E12', rough: 0.3, scale: 11, axis: 'y', coat: 0.7 }, binding: CREAM });
  dots([3, 5, 7, 9, 12, 15, 17, 19, 21], [12], IVORY);
  const own = it.head(VIOLA_HEAD, plain('#0F0E10', 0.34, { coat: 0.35 }), top, { back: { kind: 'wood', color: '#6B2E1A', color2: '#4B1E12', rough: 0.3, scale: 11, axis: 'y', coat: 0.7 }, binding: CREAM, lean: 0.24 });
  const places: At[] = [[-25, 58], [-27, 108], [27, 108], [25, 58]];
  pegs(own, places, () => [piece(slab(new Shape([[-7, -11], [7, -11], [11, 0], [7, 11], [-7, 11], [-3, 0]].map(([x, y]) => new Vector2(mm(x), mm(y)))), mm(5), mm(2), 2), CHROME)], 34, 4.4);
  bench(0).sign(own, 'Epiphone', 11.5, 600, 74, [-31, 125], 0.02, 0.24, mm(0.4), plain('#EFE6CB', 0.3));
  own.add(piece(slab(new Shape([[-9, 8], [9, 8], [10, 22], [5, 36], [0, 41], [-5, 36], [-10, 22]].map(([x, y]) => new Vector2(mm(x), mm(y)))), mm(1.6), mm(0.4), 1), DARK, [0, 0, mm(0.8)]));
  // Two small humbuckers: a chrome lid with its screws near one edge, in a black frame.
  for (const [y, s] of [[-592, 1], [-727, -1]] as const) {
    it.add(piece(block(mm(88), mm(42), mm(9), mm(4), 2), DARK, [0, up(y), over(1.6)]), piece(block(mm(68), mm(28), mm(9), mm(3.4), 2), CHROME, [0, up(y), over(4.6)]));
    for (let i = 0; i < 4; i++) it.add(piece(pill(mm(3.2), mm(1.4), 0.5, 12), { ...NICKEL, color: '#A9A69E' }, [mm((i - 1.5) * 14.5), up(y + s * 7), over(9)], [Q, 0, 0]));
    it.screws([[-39.5, y], [39.5, y]], over(6), NICKEL, 2);
  }
  it.add(piece(block(mm(100), mm(15), mm(13), mm(3), 2), EBONY, [mm(-1), up(-775), over(5)], [0, 0, -0.03]));
  for (let i = 0; i < 4; i++) it.add(piece(block(mm(12), mm(8), mm(4), mm(1), 1), CHROME, [mm((i - 1.5) * 18), up(-775 + (1.5 - i) * 1.5), over(12.2)]));
  // The tail: a bar with a scroll on each side, on two arms that meet at the bottom.
  it.add(piece(block(mm(84), mm(15), mm(8), mm(3), 2), CHROME, [0, up(-838), over(9)]));
  for (const s of [-1, 1]) {
    it.add(piece(hose([[mm(s * 38), up(-838), over(8)], [mm(s * 30), up(-866), over(6)], [mm(s * 12), up(-900), over(3)], [mm(s * 9), up(-938), over(-2)]], mm(3.6), 20, 8), CHROME));
    it.add(piece(hoop(mm(7), mm(2.2), 18), CHROME, [mm(s * 27), up(-853), over(8)]));
  }
  it.add(piece(block(mm(26), mm(16), mm(4), mm(1.4), 1), CHROME, [0, up(-938), over(-2)]));
  // Three knobs with golden tops, in a row on a cream plate that leans.
  const turn = 0.98;
  const [px, py] = [92, -834] as const;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const z = it.skin(px, py);
  it.add(piece(pearl(it.at.path(([[-52, -17], [52, -17], [52, 17], [-52, 17]] as At[]).map(([x, y]): At => [px + x * c - y * s, py + x * s + y * c])), 2.8, 5).translate(0, 0, z + mm(3)), plain('#EFE8D2', 0.25, { coat: 0.8 })));
  for (const k of [-34, 0, 34]) {
    const at: P3 = [mm(px + k * c), up(py + k * s), z + mm(4)];
    it.add(piece(pill(mm(11.5), mm(4.5), 0.35, 22, mm(10)), DARK, at, [Q, 0, 0]), piece(pill(mm(8.6), mm(12), 0.25, 20, mm(7.6)), DARK, at, [Q, 0, 0]), piece(rod(mm(6.4), mm(0.8), 18), GOLD, [at[0], at[1], at[2] + mm(12)], [Q, 0, 0]));
  }
  it.strings(own, top, { tail: [-834, 13], bridge: [-775, 15], half: [27, 27, 15], pegs: places, radii: [1.25, 1.0, 0.8, 0.6] });
  return it.done([[-3, -451, over(-32)], [0, -951, over(-30)]], size);
}

/** The blue Les Paul that Rafa played then, in the colours of the picture. The name on the head is the one of the model. */
const BLUE: [number, string][] = [[0, '#070C18'], [6, '#0A1730'], [22, '#17497F'], [46, '#2A78BC'], [90, '#3C93D8']];
export function lespaul(size = 1, stops = BLUE): Group {
  const it = new Luthier(585);
  it.body(SINGLE, { thick: 48, arch: 17, carved: true, binding: CREAM, stops });
  const { up, path } = it.at;
  const { top, inlay, wide } = it.neck({ scale: 628, frets: 22, end: -453, nut: 43, last: 56.5, top: 11, wood: plain('#0E1322', 0.25, { coat: 0.8 }), binding: CREAM });
  // Pale trapezoids, wider on the side of the low strings.
  for (const n of [3, 5, 7, 9, 12, 15, 17, 19, 21]) {
    const [y, w, h] = [inlay(n), wide(inlay(n)) * 0.33, Math.max(5.5, 12 - n * 0.32)];
    it.add(piece(pearl(path([[-w, y - h], [w, y - h * 0.72], [w, y + h * 0.72], [-w, y + h]]), 0.8, n).translate(0, 0, top + mm(0.1)), plain('#E9EBE6', 0.2, { coat: 0.8 })));
  }
  const own = it.head(BOOK_HEAD, plain('#0C0D10', 0.34, { coat: 0.35 }), top, { binding: CREAM, back: plain('#0E1322', 0.25, { coat: 0.8 }), lean: 0.27 });
  const places: At[] = [[-27, 58], [-28.5, 97], [-31, 136], [31, 136], [28.5, 97], [27, 58]];
  pegs(own, places, () => [piece(block(mm(9), mm(16), mm(8), mm(3.4), 2), CHROME)], 26);
  own.add(piece(slab(new Shape([[-9, 8], [9, 8], [10, 20], [5, 34], [0, 41], [-5, 34], [-10, 20]].map(([x, y]) => new Vector2(mm(x), mm(y)))), mm(1.6), mm(0.4), 1), DARK, [0, 0, mm(0.8)]));
  bench(0).sign(own, 'Les Paul', 10, 560, 72, [-22, 104], 0.12, 0.3, mm(0.4), plain('#E3C98A', 0.3));
  const lid: Look = { ...CHROME, color: '#C4C8CF', rough: 0.2, metal: 0.7 };
  for (const y of [-476, -590]) {
    it.add(piece(block(mm(90), mm(45), mm(9), mm(4), 2), CREAM, [0, up(y), over(1)]), piece(block(mm(69), mm(37), mm(10), mm(4), 2), lid, [0, up(y), over(4)]));
    for (let i = 0; i < 6; i++) it.add(piece(pill(mm(2.5), mm(1), 0.5, 10), { ...NICKEL, color: '#8E8C86' }, [mm((i - 2.5) * 10), up(y + (y > -500 ? 10 : -10)), over(8.8)], [Q, 0, 0]));
  }
  it.add(piece(block(mm(91), mm(11), mm(10), mm(3), 2), CHROME, [0, up(-628), over(10)], [0, 0, 0.03]), piece(block(mm(98), mm(14), mm(11), mm(5), 2), CHROME, [0, up(-668), over(8)]));
  for (let i = 0; i < 6; i++) it.add(piece(block(mm(6), mm(5), mm(3), mm(0.8), 1), NICKEL, [mm((i - 2.5) * 10.4), up(-628), over(15)]));
  for (const x of [-41, 41]) it.add(piece(pill(mm(6.5), mm(11), 0.3, 16), CHROME, [mm(x), up(-668), over(2.6)], [Q, 0, 0]), piece(pill(mm(5), mm(8), 0.3, 16), CHROME, [mm(x * 0.92), up(-628), over(0)], [Q, 0, 0]));
  it.add(piece(slab(path(line(SINGLE_GUARD)), mm(3), mm(1), 1), plain('#F3EBCF', 0.3, { coat: 0.6 }), [0, 0, over(5.6)]));
  it.screws([[42, -464], [84, -622]], over(7), NICKEL, 2.6);
  // Four pale knobs, and the round plate of the switch.
  for (const [x, y] of [[76, -676], [120, -655], [96, -724], [138, -701]] as At[]) {
    const z = it.skin(x, y);
    it.add(piece(pill(mm(13.5), mm(5), 0.3, 24, mm(11.5)), plain('#DCE4EA', 0.16, { coat: 1 }), [mm(x), up(y), z], [Q, 0, 0]), piece(pill(mm(9.6), mm(14), 0.22, 22, mm(8)), plain('#EEF2F4', 0.14, { coat: 1 }), [mm(x), up(y), z + mm(1)], [Q, 0, 0]), piece(rod(mm(6), mm(0.6), 16), GOLD, [mm(x), up(y), z + mm(15.2)], [Q, 0, 0]));
  }
  const z = it.skin(-76, -412);
  it.add(piece(pill(mm(18), mm(4.6), 0.3, 26), plain('#EEF0EE', 0.3), [mm(-76), up(-412), z - mm(0.6)], [Q, 0, 0]), piece(pill(mm(6), mm(4), 0.4, 14), CHROME, [mm(-76), up(-412), z + mm(3.4)], [Q, 0, 0]), piece(rod(mm(1.8), mm(12), 8), CHROME, [mm(-76), up(-414), z + mm(9)], [Q - 0.3, 0, 0]), piece(pill(mm(3.6), mm(9), 0.45, 12), plain('#EADFB6', 0.35), [mm(-76), up(-415.5), z + mm(13)], [Q - 0.3, 0, 0]));
  it.strings(own, top, { tail: [-666, 13], bridge: [-628, 16.6], half: [26, 26, 17.5], pegs: places, radii: [0.75, 0.62, 0.5, 0.42, 0.34, 0.28] });
  return it.done([[-74, -356, over(-30)], [0, -797, over(-30)]], size);
}

/** Höfner 500/1 of 1963, strung for the left hand. */
export function violin(size = 1): Group {
  const it = new Luthier(690);
  it.body(VIOLIN, { thick: 46, arch: 9, binding: CREAM, stops: [[0, '#260C08'], [10, '#43170C'], [30, '#8E4617'], [56, '#CC8427'], [90, '#E2A038']] });
  const { up, path } = it.at;
  const { top, dots } = it.neck({ scale: 762, frets: 22, end: -544, nut: 42, last: 53, top: 14, wood: { kind: 'wood', color: '#7A4326', color2: '#57301B', rough: 0.35, scale: 11, axis: 'y', coat: 0.6 } });
  dots([3, 5, 7, 9, 12, 15, 17, 19, 21], [12], IVORY);
  const [own, places] = basshead(it, top, 1);
  for (const y of [-566, -729]) { const p = staple(79, 42, 9, CHROME); p.position.set(mm(0.5), up(y), over(-1)); it.add(p); }
  it.add(piece(pearl(path(line(VIOLIN_GUARD, 9)), 3, 11).translate(0, 0, over(5.5)), plain('#F1E9CF', 0.25, { coat: 0.8 })));
  it.add(piece(block(mm(16), mm(7), mm(3), mm(1), 1), CHROME, [mm(-106), up(-632), over(3.4)], [0, 0, -0.35]));
  it.add(piece(block(mm(106), mm(14), mm(13), mm(3), 2), EBONY, [mm(-1.7), up(-761), over(5)]));
  for (let i = 0; i < 4; i++) it.add(piece(block(mm(3), mm(9), mm(2.4), mm(0.6), 1), NICKEL, [mm((i - 1.5) * 15 - 1), up(-761 - (1.5 - i) * 1.5), over(12.4)]));
  trapeze(it, -813.7, -877.5, -916, 84, plain('#2A1B15', 0.35, { coat: 0.6 }));
  panel(it, [[-113.3, -794.2], [-46.4, -879.1], [-69.6, -899.3], [-136.6, -814.7]], [[-114.7, -819.1], [-67.1, -877.7]], [[-101.4, -831.1], [-88.7, -845], [-76.9, -859.4]], 0.67, GOLD, 7);
  it.strings(own, top, { tail: [-808, 12], bridge: [-761, 14.4], half: [23, 22.5, 14.5], pegs: [places[3], places[2], places[1], places[0]], radii: [1.15, 0.95, 0.75, 0.55], left: true });
  return it.done([[-3, -440, over(-32)], [0, -920, over(-30)]], size);
}

/** Gretsch 6119 Tennessean, in dark cherry. */
export function tennessean(size = 1): Group {
  const it = new Luthier(605);
  it.body(GRETSCH, { thick: 48, arch: 9, binding: CREAM, stops: [[0, '#3F0B0A'], [12, '#5E1310'], [45, '#821E16'], [95, '#93281A']] });
  const { up, path } = it.at;
  const { top, inlay } = it.neck({ scale: 625, frets: 22, end: -458, nut: 43, last: 55, top: 13, wood: { kind: 'wood', color: '#6A1E14', color2: '#4B130E', rough: 0.3, scale: 11, axis: 'y', coat: 0.8 }, binding: CREAM, board: plain('#1F1513', 0.45) });
  // Half moons on the edge of the low strings.
  for (const n of [1, 3, 5, 7, 9, 12, 15, 17, 19]) { const s = new Shape(); s.absarc(mm(-20), up(inlay(n)), mm(7), -Q, Q, false); it.add(sticker(s, IVORY, top + mm(0.35))); if (n === 12) { const o = new Shape(); o.absarc(mm(20), up(inlay(n)), mm(7), Q, Q * 3, false); it.add(sticker(o, IVORY, top + mm(0.35))); } }
  const own = it.head(GRETSCH_HEAD, plain('#1A1010', 0.34, { coat: 0.35 }), top, { binding: CREAM, back: { kind: 'wood', color: '#6A1E14', color2: '#4B130E', rough: 0.3, scale: 11, axis: 'y', coat: 0.8 }, lean: 0.2 });
  const places: At[] = [[-29.6, 67.8], [-31.4, 98.4], [-34.7, 129], [28, 129], [27.5, 97.5], [27.5, 66.8]];
  pegs(own, places, () => [piece(block(mm(9), mm(15), mm(7), mm(3), 2), CHROME)], 27);
  // The name, under the long roof of its T.
  bench(0).sign(own, 'GRETSCH', 10, 760, 62, [-26, 141], 0, 0, mm(0.4), GOLD);
  own.add(piece(block(mm(54), mm(2.2), mm(0.6), mm(0.2), 1), GOLD, [mm(-1), mm(153.6), mm(0.5)]));
  // Two pickups in wide silver frames.
  for (const y of [-486.6, -579.6]) {
    it.add(piece(block(mm(86), mm(49), mm(7), mm(3), 2), { kind: 'metal', color: '#D4D7D8', rough: 0.32, metal: 0.45 }, [mm(-4), up(y), over(1.4)]), piece(block(mm(70), mm(33), mm(6), mm(3), 2), CHROME, [mm(-1), up(y), over(5.4)]), piece(block(mm(60), mm(22), mm(3), mm(1.4), 1), plain('#1A1B1E', 0.3), [mm(-1), up(y), over(7.6)]));
    for (let i = 0; i < 6; i++) it.add(piece(pill(mm(2.2), mm(1.6), 0.5, 10), CHROME, [mm((i - 2.5) * 9.4 - 1), up(y - 7), over(9)], [Q, 0, 0]));
  }
  it.add(piece(block(mm(120), mm(15), mm(8), mm(2.4), 2), EBONY, [mm(-8), up(-625), over(3)], [0, 0, 0.05]), piece(rod(mm(5), mm(88), 14), CHROME, [mm(-1), up(-624.6), over(11)], [0, 0, Q + 0.05]));
  for (const s of [-1, 1]) it.add(piece(pill(mm(8), mm(15), 0.3, 18), CHROME, [mm(-1 + s * 40), up(-624.6 + s * 2), over(0)], [Q, 0, 0]));
  it.add(piece(slab(path(line(GRETSCH_GUARD)), mm(3), mm(0.9), 1), { kind: 'metal', color: '#D9DCDC', rough: 0.36, metal: 0.35 }, [0, 0, over(9)]));
  // The holes are painted: black, with a pale edge.
  for (const flip of [1, -1]) {
    const middle: At[] = [[-85, -560], [-97, -570], [-105.5, -588], [-112.5, -610], [-119, -634], [-126, -660], [-133.5, -676], [-144, -681]];
    const width = [2, 4.5, 6.5, 9.5, 8.5, 6, 4, 2];
    const eff = (grow: number): Shape[] => {
      const at = (i: number, s: number): At => { const [a, b] = [middle[Math.max(0, i - 1)], middle[Math.min(middle.length - 1, i + 1)]]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const w = width[i] + grow; return [(middle[i][0] - ((b[1] - a[1]) / d) * w * s) * flip, middle[i][1] + ((b[0] - a[0]) / d) * w * s]; };
      const round = ([x, y]: At, r: number) => path(Array.from({ length: 16 }, (_, i): At => { const a = (i / 8) * Math.PI; return [(x + Math.cos(a) * (r + grow)) * flip, y + Math.sin(a) * (r + grow)]; }));
      return [path([...middle.map((_, i) => at(i, 1)), ...middle.map((_, i) => at(middle.length - 1 - i, -1))]), round([-79, -567], 8.5), round([-140, -672], 9.5)];
    };
    for (const [grow, look, high] of [[1.8, CREAM, 0.5], [0, plain('#0B0707', 0.4), 0.9]] as const) for (const shape of eff(grow)) it.lay(fine(sticker(shape, look, 0).geometry, 0.02), look, high);
  }
  for (const [x, y] of [[-81.2, -402], [-114.3, -443.4]] as At[]) { const z = it.skin(x, y); it.add(piece(pill(mm(7.5), mm(3), 0.5, 16), CHROME, [mm(x), up(y), z], [Q, 0, 0]), piece(rod(mm(1.6), mm(15), 8, mm(2.6)), CHROME, [mm(x), up(y - 2), z + mm(9)], [Q - 0.35, 0, 0])); }
  for (const [x, y] of [[113.1, -444], [161.9, -694.2], [137.3, -739.8]] as At[]) { const z = it.skin(x, y); it.add(piece(pill(mm(11), mm(17), 0.2, 24, mm(10.4)), CHROME, [mm(x), up(y), z], [Q, 0, 0]), piece(rod(mm(7), mm(0.6), 16), plain('#5B5D61', 0.4, { metal: 0.6 }), [mm(x), up(y), z + mm(17)], [Q, 0, 0])); }
  { const z = it.skin(98, -775); it.add(piece(pill(mm(7), mm(3), 0.5, 16), CHROME, [mm(98.2), up(-775.2), z], [Q, 0, 0]), piece(rod(mm(2), mm(13), 8), CHROME, [mm(98.2), up(-775.2), z + mm(8)], [Q, 0, 0])); }
  // The tail that bends: a frame with a hole like a V, the roller, the spring and the arm.
  const frame: Look = { kind: 'metal', color: '#C3C7C6', rough: 0.34, metal: 0.45 };
  const vee = path(line(BIGSBY, 9));
  const gap = new Path(([[-20, -762], [-11, -766], [0, -768.5], [12, -765.5], [21, -760], [0, -797]] as At[]).map(([x, y]) => new Vector2(mm(x), up(y))));
  vee.holes.push(gap);
  it.add(piece(slab(vee, mm(5), mm(1.4), 2), frame, [0, 0, over(4)]), piece(rod(mm(5), mm(82), 14), CHROME, [mm(3), up(-727.8), over(10)], [0, 0, Q]));
  for (const x of [-36, 42]) it.add(piece(block(mm(11), mm(22), mm(16), mm(4), 2), frame, [mm(x), up(-727), over(8)]));
  it.add(piece(pill(mm(9.5), mm(20), 0.3, 18), CHROME, [mm(47), up(-706), over(3)], [Q, 0, 0]));
  it.add(piece(hose(([[47, -706, 24], [60, -697, 25], [78, -685, 26], [96, -664, 27], [109, -640, 28], [121, -614, 29], [134, -590, 29], [142, -578, 29]] as P3[]).map(([x, y, z]): P3 => [mm(x), up(y), over(z)]), mm(4), 30, 8), frame));
  it.strings(own, top, { tail: [-727.8, 15.4], bridge: [-624.6, 16.4], half: [24, 25, 17.5], pegs: places, radii: [0.75, 0.62, 0.5, 0.42, 0.34, 0.28] });
  return it.done([[-72, -354, over(-32)], [-2, -853, over(-32)]], size);
}

/** Rickenbacker 325 of 1964, in black, with a short neck. */
export function rickenbacker(size = 1): Group {
  const it = new Luthier(485);
  it.body(RIC, { thick: 36, soft: 7, stops: [[0, '#0B0B0D'], [60, '#0F0F12']] });
  const { up, path } = it.at;
  const black = plain('#0D0D0F', 0.18, { coat: 1 });
  const { top, dots } = it.neck({ scale: 527, frets: 21, end: -377.6, nut: 42, last: 53, top: 10, wood: black, board: { kind: 'wood', color: '#6E3520', color2: '#4A2014', rough: 0.25, scale: 14, axis: 'y', coat: 0.7 } });
  dots([3, 5, 7, 9, 12, 15, 17, 19], [12], IVORY, 3.6);
  const own = it.head(RIC_HEAD, plain('#0D0D0F', 0.34, { coat: 0.35 }), top, { lean: 0.16 });
  const places: At[] = [[-29.9, 48.8], [-24.9, 79.2], [-26.2, 109.8], [23.6, 122.5], [23.3, 91.7], [27.5, 61.4]];
  own.add(piece(slab(new Shape(line(RIC_NAME, 6).map(([x, y]) => new Vector2(mm(x * 0.8), mm(y)))), mm(2.6), mm(0.6), 1), plain('#F7F7F4', 0.25, { coat: 0.8 }), [0, 0, mm(1.4)]));
  bench(0).sign(own, 'Rickenbacker', 10.5, 800, 78, [7.5, 13], Q, 0.22, mm(3), plain('#101012', 0.4));
  pegs(own, places, () => [piece(pill(mm(8), mm(5), 0.5, 16), CHROME, [0, 0, 0], [0, 0, Q]), piece(block(mm(6), mm(14), mm(6), mm(2.6), 2), CHROME)], 27);
  // Three pickups that look like the top of a toaster.
  for (const y of [-399, -448, -497]) {
    it.add(piece(block(mm(94), mm(42), mm(6), mm(3), 2), CHROME, [mm(1.5), up(y), over(3)]), piece(block(mm(72), mm(30), mm(6), mm(3), 2), { ...CHROME, color: '#BFC2C7' }, [mm(1.5), up(y), over(6.6)]));
    for (const s of [-1, 1]) it.add(piece(block(mm(58), mm(6.5), mm(1.4), mm(0.6), 1), DARK, [mm(1.5), up(y + s * 6.6), over(9.6)]));
  }
  it.add(piece(block(mm(90), mm(26), mm(10), mm(3), 2), CHROME, [mm(2.3), up(-530), over(6)]));
  for (let i = 0; i < 6; i++) it.add(piece(pill(mm(3), mm(3), 0.4, 10), NICKEL, [mm((i - 2.5) * 10 + 2), up(-524), over(10.6)], [Q, 0, 0]));
  const white = plain('#F6F6F3', 0.22, { coat: 1 });
  it.add(piece(slab(path(line(RIC_GUARD)), mm(3), mm(0.9), 1), white, [0, 0, over(2)]), piece(slab(path(line(RIC_LIFT)), mm(3), mm(0.9), 1), white, [0, 0, over(9)]));
  it.screws([[62, -412], [128, -500], [60, -527]], over(10.4), NICKEL, 2.6);
  for (const [x, y, r] of [[84.7, -547.1, 13], [126, -545.8, 13], [82.2, -586.7, 13], [124.7, -586.7, 13], [102.7, -607, 9.5]]) {
    it.add(piece(pill(mm(r), mm(12), 0.35, 22, mm(r * 0.86)), DARK, [mm(x), up(y), over(3.4)], [Q, 0, 0]), piece(block(mm(r * 0.9), mm(1.8), mm(0.6), mm(0.2), 1), white, [mm(x + r * 0.42), up(y + r * 0.12), over(15.5)], [0, 0, 0.25]));
  }
  it.add(piece(pill(mm(6.5), mm(4), 0.4, 14), CHROME, [mm(107.6), up(-512.5), over(9)], [Q, 0, 0]), piece(rod(mm(1.8), mm(13), 8), CHROME, [mm(107.6), up(-514), over(18)], [Q - 0.3, 0, 0]), piece(pill(mm(3.4), mm(8), 0.45, 12), DARK, [mm(107.6), up(-515), over(21)], [Q - 0.3, 0, 0]));
  // The short tail with its arm.
  it.add(piece(slab(path([[-46, -604], [49, -599], [47, -620], [37, -663], [-33, -663], [-44, -622]]), mm(8), mm(2.6), 2), CHROME, [0, 0, over(6)]), piece(rod(mm(5), mm(88), 14), CHROME, [mm(1), up(-600), over(9)], [0, 0, Q]), piece(pill(mm(8.5), mm(9), 0.4, 18), CHROME, [mm(38), up(-592), over(8)], [Q, 0, 0]));
  it.add(piece(hose(([[36.8, -595.6, 18], [60, -585.4, 19], [85.8, -565.7, 21], [98.5, -538.8, 23], [111.4, -511.6, 26], [122.2, -487.6, 27], [128.6, -479.2, 27], [147.2, -468.4, 26]] as P3[]).map(([x, y, z]): P3 => [mm(x), up(y), over(z)]), mm(2.8), 34, 8), CHROME));
  it.strings(own, top, { tail: [-600, 14.4], bridge: [-524, 14.6], half: [26, 26, 17], pegs: places, radii: [0.75, 0.62, 0.5, 0.42, 0.34, 0.28] });
  return it.done([[-112, -286, over(-18)], [0, -674, over(-18)]], size);
}
