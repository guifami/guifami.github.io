import { readFileSync } from 'node:fs';
import { type BufferGeometry, CircleGeometry, type Group, Path, Shape, ShapeGeometry, ShapeUtils, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BASS_SOCKET as SOCKET } from '../../src/app/domain/journey.ts';
import type { Look } from '../../src/world/look.ts';
import { type P3 } from '../sculpt/sdf.ts';
import { ball, block, group, hoop, hose, letters, piece, pill, rod, simple, slab } from '../sculpt/shapes.ts';
import { plain } from './people.ts';

const Q = Math.PI / 2;
const steel: Look = { kind: 'metal', color: '#C9CCD2', rough: 0.22, metal: 1 };
const brass: Look = { kind: 'metal', color: '#D8B36A', rough: 0.3, metal: 1 };
const plastic = plain('#0E0F11', 0.42);
const PIPING = plain('#F1F0EA', 0.45);
const YELLOW = plain('#FFC02B', 0.45);
const INK = plain('#15130F', 0.6);

/** The marks of the makers, drawn over the photos of their pages: one `path` for each shape, with its holes. */
export function mark(name: 'marshall' | 'markbass' | 'fender', w: number, least = 0): { plate?: Shape[]; ink: Shape[]; h: number } {
  const text = readFileSync(new URL(`../amps/${name}.svg`, import.meta.url), 'utf8');
  const [, , W, H] = /viewBox="([^"]+)"/.exec(text)![1].split(' ').map(Number);
  const k = w / W;
  const all = [...text.matchAll(/<path([^>]*?) d="([^"]+)"/g)].map(([, how, d]) => {
    const rings = d.split('M').slice(1).map((ring) => ring.replace('Z', '').split('L').map((p) => { const [x, y] = p.split(' ').map(Number); return new Vector2((x - W / 2) * k, (H / 2 - y) * k); })).map((ring) => (least ? simple(ring, least) : ring));
    const shape = new Shape(rings[0]);
    shape.holes.push(...rings.slice(1).map((ring) => new Path(ring)));
    return { shape, plate: how.includes('plate') };
  });
  const pick = (plate: boolean) => all.filter((p) => p.plate === plate).map((p) => p.shape);
  return { plate: pick(true), ink: pick(false), h: H * k };
}

/** Takes a little out of the border of a shape, so that what is around it breathes when it is small on the screen. */
function thinner(shape: Shape, by: number): Shape {
  const inset = (points: Vector2[], outer: boolean) => {
    const way = (ShapeUtils.area(points) > 0) === outer ? 1 : -1;
    return points.map((p, i) => {
      const along = points[(i + 1) % points.length].clone().sub(points.at(i - 1)!).normalize();
      return new Vector2(p.x - along.y * by * way, p.y + along.x * by * way);
    });
  };
  const it = new Shape(inset(shape.getPoints(), true));
  it.holes.push(...shape.holes.map((hole) => new Path(inset(hole.getPoints(), false))));
  return it;
}

/** Small letters printed on a panel, flat, centred in `at`, with a slant for the ones that lean. */
function print(it: Group, text: string, size: number, at: P3, look: Look, { wght = 800, wdth = 100, slant = 0 } = {}): void {
  const row = letters(text, size, wght, wdth, size * 0.06);
  const w = row.at(-1)!.x + row.at(-1)!.width;
  const up = at[2] + size * 0.03;
  for (const { shapes, x } of row) {
    if (!shapes.length) continue;
    const cut = (path: Path) => { const points = simple(path.getPoints(), size * 0.012); return new Path(points[0].distanceTo(points.at(-1)!) < 1e-6 ? points.slice(0, -1) : points); };
    const g = new ShapeGeometry(shapes.map((shape) => { const flat = new Shape(cut(shape).getPoints()); flat.holes.push(...shape.holes.map(cut)); return flat; }));
    const p = g.attributes['position'];
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + p.getY(i) * slant);
    it.add(piece(g, look, [at[0] + x - w / 2, at[1] - size / 2, up]));
  }
}

/** A knob that looks to the front: a skirt, a cap, and the line that shows where it is. */
function knob(it: Group, r: number, [x, y, z]: P3, skirt: Look, cap: Look, turn: number): void {
  it.add(piece(pill(r, r * 0.9, 0.25, 22, r * 0.86), skirt, [x, y, z], [Q, 0, 0]), piece(pill(r * 0.62, r * 0.2, 0.4, 18), cap, [x, y, z + r * 0.82], [Q, 0, 0]));
  it.add(piece(block(r * 0.14, r * 0.42, r * 0.08, 0.001, 1), PIPING, [x + Math.sin(turn) * r * 0.72, y + Math.cos(turn) * r * 0.72, z + r * 0.88], [0, 0, -turn]));
}
/** A socket: a nut, a ring and a hole. */
function jack(it: Group, r: number, [x, y, z]: P3, ring: Look = steel): void {
  it.add(piece(rod(r * 1.5, r * 0.5, 6), ring, [x, y, z + r * 0.2], [Q, 0, 0]), piece(hoop(r * 1.12, r * 0.24, 24), ring, [x, y, z + r * 0.5]), piece(rod(r, r * 0.1, 20), plain('#050506', 0.9), [x, y, z + r * 0.48], [Q, 0, 0]));
}
function rocker(it: Group, w: number, [x, y, z]: P3, look: Look): void {
  it.add(piece(block(w * 1.25, w * 1.55, w * 0.2, w * 0.08, 2), plastic, [x, y, z]), piece(block(w, w * 1.25, w * 0.34, w * 0.06, 2), look, [x, y, z + w * 0.05], [0.16, 0, 0]));
}
const LIT: Look = { kind: 'lamp', color: '#FF2A1A', glow: 3.4, rough: 0.25, react: 'kick' };

/** A black corner of a Marshall, with its brass screw when it is in front. `x`, `y` and `z` are the sides to where it points. */
function corner(it: Group, r: number, at: P3, [x, y]: readonly [number, number], front: boolean): void {
  it.add(piece(block(r * 2, r * 2, r * 2, r * 0.55, 4), plastic, [at[0] - x * r * 0.93, at[1] - y * r * 0.93, at[2] - (front ? 1 : -1) * r * 0.93]));
  if (front) it.add(piece(pill(r * 0.16, r * 0.1, 0.6, 12), brass, [at[0] - x * r * 0.8, at[1] - y * r * 0.8, at[2] + r * 0.07], [Q, 0, 0]));
}
function corners(it: Group, w: number, h: number, d: number, r: number): void {
  for (const x of [-1, 1]) for (const y of [0, 1]) for (const z of [-1, 1]) corner(it, r, [(x * w) / 2, y * h, (z * d) / 2], [x, y || -1], z > 0);
}
/** The white cord around the cloth: straight, with round joints. */
function piping(it: Group, r: number, points: P3[]): void {
  points.forEach((b, i) => {
    it.add(piece(ball(r, 10), PIPING, b));
    if (!i) return;
    const [from, to] = [new Vector3(...points[i - 1]), new Vector3(...b)];
    const bar = piece(rod(r, from.distanceTo(to), 10), PIPING, from.clone().add(to).multiplyScalar(0.5).toArray());
    bar.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.sub(from).normalize());
    it.add(bar);
  });
}
function handle(it: Group, w: number, y: number): void {
  it.add(piece(hose([[-w * 0.18, y + w * 0.012, 0], [-w * 0.09, y + w * 0.045, 0], [w * 0.09, y + w * 0.045, 0], [w * 0.18, y + w * 0.012, 0]], w * 0.016, 28, 10), plastic));
  for (const s of [-1, 1]) it.add(piece(block(w * 0.06, w * 0.024, w * 0.05, w * 0.008, 3), brass, [s * w * 0.185, y + w * 0.01, 0]));
}
const tolex = (w: number): Look => ({ kind: 'tolex', color: '#1C1D20', rough: 0.55, scale: 60 / Math.max(w, 1) });
const weave = (w: number): Look => ({ kind: 'grille', color: '#1E1F22', color2: '#08080A', rough: 0.8, scale: 90 / w });

/** The gold panel of a JCM 800: `from` says at which side are the sockets, because the combo has them on the left and the head on the right. */
function panel(it: Group, w: number, ph: number, [x, y, z]: P3, from: 1 | -1, far = false): void {
  it.add(piece(block(w, ph, ph * 0.12, ph * 0.03, 2), { kind: 'metal', color: '#D2B06C', rough: 0.42, metal: 0.75 }, [x, y, z]));
  const f = z + ph * 0.06;
  const at = (k: number) => x + k * w * from;
  for (const s of [-1, 1]) jack(it, ph * 0.12, [at(-0.4), y + s * ph * 0.2, f], plastic);
  for (let i = 0; i < 6; i++) {
    knob(it, ph * 0.19, [at(-0.315 + i * 0.085), y, f], plastic, brass, -1.2 + ((i * 7) % 5) * 0.5);
    if (!far) print(it, ['PRE-AMP', 'MASTER', 'TREBLE', 'MIDDLE', 'BASS', 'PRESENCE'][i], ph * 0.07, [at(-0.315 + i * 0.085), y + ph * 0.36, f], INK, { wght: 600, wdth: 80 });
  }
  print(it, 'JCM 800', ph * 0.25, [at(0.245), y + ph * 0.14, f], INK, { wght: 600, wdth: 100, slant: 0.2 });
  if (!far) print(it, 'LEAD SERIES', ph * 0.15, [at(0.24), y - ph * 0.18, f], INK, { wght: 600, wdth: 92, slant: 0.2 });
  rocker(it, ph * 0.32, [at(0.37), y, f], plain('#1A1B1E', 0.35));
  rocker(it, ph * 0.32, [at(0.445), y, f], LIT);
}
function signature(it: Group, w: number, at: P3, far: boolean): void {
  it.add(piece(slab(mark('marshall', w, far ? w * 0.0025 : 0).ink, w * 0.045, 0, 1, 1), plain('#F4F3EE', 0.4), at));
}

/** Half a stack: a JCM 800 head on a 1960 cabinet, whose upper half leans back. As tall as 1.36 times its width. */
export function stack(w: number, far = false): Group {
  const it = group();
  const [H, d] = [w, w * 0.48];
  const f = d / 2;
  const back = w * 0.1;
  const bend = H * 0.5;
  // The cabinet, cut from the side.
  const side = new Shape([new Vector2(-f, 0), new Vector2(f, 0), new Vector2(f, bend), new Vector2(f - back, H), new Vector2(-f, H)]);
  const body = slab(side, w, w * 0.02, 4);
  body.rotateY(-Q);
  it.add(piece(body, tolex(w)));
  const tilt = -Math.atan2(back, H - bend);
  const gw = w * 0.88;
  const lower = [H * 0.06, bend] as const;
  const length = Math.hypot(back, H - bend);
  it.add(piece(block(gw, lower[1] - lower[0], w * 0.02, w * 0.004, 2), weave(w), [0, (lower[0] + lower[1]) / 2, f]));
  const lid = group([0, bend, f]);
  lid.rotation.x = tilt;
  const reach = length - H * 0.06;
  lid.add(piece(block(gw, reach, w * 0.02, w * 0.004, 2), weave(w), [0, reach / 2, 0]));
  signature(lid, w * 0.42, [0, reach * 0.42, w * 0.018], far);
  const r = w * 0.0055;
  piping(lid, r, [[-gw / 2, 0, r], [-gw / 2, reach, r], [gw / 2, reach, r], [gw / 2, 0, r]]);
  it.add(lid);
  piping(it, r, [[-gw / 2, bend, f + r], [-gw / 2, lower[0], f + r], [gw / 2, lower[0], f + r], [gw / 2, bend, f + r]]);
  it.add(piece(block(w * 0.105, w * 0.045, w * 0.01, w * 0.002, 1), { kind: 'metal', color: '#D2B06C', rough: 0.42, metal: 0.75 }, [-gw / 2 + w * 0.062, lower[0] + w * 0.034, f + w * 0.013]));
  if (!far) print(it, '1960', w * 0.022, [-gw / 2 + w * 0.062, lower[0] + w * 0.034, f + w * 0.02], INK, { wght: 900, wdth: 100, slant: 0.2 });
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const front of [true, false]) corner(it, w * 0.03, [(x * w) / 2, y > 0 ? H : 0, front ? (y > 0 ? f - back : f) : -f], [x, y], front);
  // The head, a little narrower.
  const [hw, hh, hd] = [w * 0.97, w * 0.36, w * 0.3];
  const head = group([0, H, -f + hd / 2 + w * 0.03]);
  head.add(piece(block(hw, hh, hd, w * 0.025, 5), tolex(w), [0, hh / 2, 0]));
  const [ph, g0, g1] = [hh * 0.17, hh * 0.09, hh * 0.76];
  head.add(piece(block(hw * 0.905, g1 - g0, w * 0.02, w * 0.004, 2), weave(w), [0, (g0 + g1) / 2, hd / 2]));
  panel(head, hw * 0.905, ph, [0, g0 + ph / 2, hd / 2 + w * 0.012], -1, far);
  const [a, b] = [hw * 0.4525, hd / 2 + r];
  piping(head, r, [[-a, g0 + ph, b], [-a, g1, b], [a, g1, b], [a, g0 + ph, b]]);
  signature(head, w * 0.375, [0, g0 + ph + (g1 - g0 - ph) * 0.48, hd / 2 + w * 0.018], far);
  corners(head, hw, hh, hd, w * 0.028);
  handle(head, w * 0.9, hh);
  it.add(head);
  return it;
}

/**
 * A bass combo by Markbass, with two speakers of yellow cone behind a steel plate full of holes, and the yellow panel of
 * a Little Mark. Whoever looks sees only what is behind each hole, so each hole is a dot of the colour that is there.
 */
export function markbass(w: number, h: number, d: number, far = false): Group {
  const it = group();
  const f = d / 2;
  const carpet: Look = { kind: 'cloth', color: '#2B2C2F', color2: '#1D1E21', rough: 0.96 };
  it.add(piece(block(w, h, d, w * 0.03, 6), carpet, [0, h / 2, 0]));
  // The plate, and what is behind it.
  const [gw, y0, y1] = [w * 0.914, h * 0.19, h * 0.745];
  it.add(piece(block(gw + w * 0.014, y1 - y0 + w * 0.014, w * 0.016, w * 0.004, 2), plain('#0A0A0B', 0.9), [0, (y0 + y1) / 2, f - w * 0.004]));
  it.add(piece(block(gw, y1 - y0, w * 0.012, w * 0.002, 1), plain('#1B1C1F', 0.35, { coat: 0.3 }), [0, (y0 + y1) / 2, f + w * 0.002]));
  const pitch = w * 0.0212;
  const sign = mark('markbass', w * 0.362);
  const border = sign.plate![0].getPoints();
  // Around the mark the plate stays dark, or its yellow line would melt into the yellow of the cones.
  const near = (x: number, y: number) => border.some((p) => Math.hypot(p.x - x, p.y + h * 0.328 - y) < pitch * 0.72);
  const holes: Record<'cone' | 'cap' | 'dark', BufferGeometry[]> = { cone: [], cap: [], dark: [] };
  const rows = Math.floor((y1 - y0) / (pitch * 0.866));
  for (let j = 1; j < rows; j++) for (let i = -22; i <= 22; i++) {
    const x = (i + (j % 2) / 2) * pitch;
    const y = y0 + ((y1 - y0) * j) / rows;
    if (Math.abs(x) > gw / 2 - pitch * 0.6) continue;
    const away = Math.min(...[-1, 1].map((s) => Math.hypot(x - s * w * 0.228, y - h * 0.473)));
    const behind = near(x, y) ? 'dark' : away < w * 0.09 ? 'cap' : away < w * 0.168 ? 'cone' : 'dark';
    if (!far || behind === 'cone') holes[behind].push(new CircleGeometry(pitch * 0.4, far ? 6 : 8).translate(x, y, f + w * 0.0086));
  }
  it.add(piece(mergeGeometries(holes.cone), plain('#FFB521', 0.6)));
  if (!far) it.add(piece(mergeGeometries(holes.cap), plain('#2E2F31', 0.7)), piece(mergeGeometries(holes.dark), plain('#060607', 0.95)));
  for (const s of [-1, 1]) for (const y of [y0 + h * 0.05, y1 - h * 0.05]) it.add(piece(pill(w * 0.0095, w * 0.006, 0.5, 14), steel, [s * w * 0.42, y, f + w * 0.011], [Q, 0, 0]));
  // The mark, over the plate.
  it.add(piece(slab(sign.plate!, w * 0.012, 0, 1, 1), plastic, [0, h * 0.328, f + w * 0.014]), piece(slab(sign.ink.map((shape) => thinner(shape, w * 0.0014)), w * 0.008, 0, 1, 1), YELLOW, [0, h * 0.328, f + w * 0.021]));
  // The mouths at the bottom, from where the air comes out.
  for (const x of [-0.366, -0.122, 0.122, 0.366]) it.add(piece(block(w * 0.196, h * 0.078, w * 0.01, w * 0.004, 2), plain('#040405', 0.98), [x * w, h * 0.1, f]));
  for (const s of [-1, 1]) for (const z of [-1, 1]) it.add(piece(block(w * 0.085, w * 0.075, w * 0.085, w * 0.012, 3), plain('#17181A', 0.55), [s * (w / 2 - w * 0.038), w * 0.032, z * (f - w * 0.038)]));

  // The Little Mark: black on top, yellow below, and the sockets on the left.
  const [pw, ph, py] = [w * 0.62, h * 0.168, h * 0.866];
  const p = f + w * 0.006;
  it.add(piece(block(pw + w * 0.02, ph + w * 0.02, w * 0.008, w * 0.003, 2), plastic, [0, py, f]), piece(block(pw, ph, w * 0.012, w * 0.002, 1), plain('#121214', 0.4), [0, py, f + w * 0.002]));
  const strip = (x0: number, x1: number, a: number, b: number) => it.add(piece(block((x1 - x0) * w, (b - a) * ph, w * 0.003, 0, 1), YELLOW, [((x0 + x1) / 2) * w, py + ((a + b) / 2) * ph, p + w * 0.002]));
  const z = p + w * 0.0035;
  strip(-0.305, -0.232, -0.46, 0.46);
  strip(-0.215, -0.135, -0.46, 0.46);
  strip(-0.128, 0.305, -0.46, 0.02);
  const hole = 0.0215 * w;
  jack(it, hole, [SOCKET.x * w, SOCKET.y * h, z]);
  jack(it, hole * 0.62, [SOCKET.x * w, py + ph * 0.3, z]);
  jack(it, hole * 0.62, [-0.268 * w, py + ph * 0.3, z]);
  it.add(piece(rod(hole * 1.15, w * 0.006, 28), plastic, [-0.268 * w, SOCKET.y * h, z], [Q, 0, 0]));
  for (let i = 0; i < 3; i++) { const a = Q + (i * 2 * Math.PI) / 3; it.add(piece(rod(hole * 0.17, w * 0.003, 8), steel, [-0.268 * w + Math.cos(a) * hole * 0.55, SOCKET.y * h + Math.sin(a) * hole * 0.55, z + w * 0.004], [Q, 0, 0])); }
  for (let i = 0; i < 7; i++) knob(it, w * 0.0185, [(-0.098 + i * 0.0585) * w, py - ph * 0.22, z], i % 6 ? plain('#17181B', 0.35) : YELLOW, i % 6 ? steel : YELLOW, -1 + ((i * 5) % 7) * 0.32);
  for (const x of [-0.098, 0.194]) knob(it, w * 0.0185, [x * w, py + ph * 0.25, z], plain('#17181B', 0.35), steel, x * 5);
  const small = mark('markbass', w * 0.125, w * 0.0004);
  it.add(piece(slab(small.ink.slice(1), w * 0.003, 0, 1, 1), YELLOW, [0.05 * w, py + ph * 0.31, z]));
  if (!far) print(it, 'LITTLE MARK', w * 0.0125, [0.05 * w, py + ph * 0.1, z], YELLOW, { wght: 900, wdth: 130, slant: 0.15 });
  rocker(it, w * 0.032, [0.262 * w, py + ph * 0.25, z], plain('#26282C', 0.3));
  return it;
}
