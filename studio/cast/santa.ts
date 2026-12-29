import { type Group, Shape, Vector3 } from 'three';
import type { Look } from '../../src/world/look.ts';
import { type P3, type Sdf, above, carve, common, dented, ellipsoid, inflate, melt, mesh, ring, stick } from '../sculpt/sdf.ts';
import { ball, block, fine, group, hoop, hose, piece, pill, rod, slab, turned } from '../sculpt/shapes.ts';
import { type Figure, hold, makePerson, plain, roll, strike } from './people.ts';

const velvet = (color: string, color2: string): Look => ({ kind: 'cloth', color, color2, rough: 0.9 });
const RED = velvet('#B4161F', '#9A0F18');
const FUR = plain('#FBF7EE', 0.95, { soft: 0.5 });
const WHITE = plain('#F6F3EC', 0.85, { soft: 0.4 });
const LEATHER = plain('#17130F', 0.32, { coat: 0.6 });
const GOLD: Look = { kind: 'metal', color: '#E4B653', rough: 0.26, metal: 0.85 };
const { sin, cos, abs, max, hypot, atan2, PI } = Math;
const fluffy = (it: Sdf, k = 0.006, f = 70): Sdf => dented(it, (x, y, z) => k * sin(x * f) * sin(y * f * 1.1 + 1) * sin(z * f * 0.95));

/** Santa Claus: round, with a long white beard, in red velvet and fur. He sits, and listens. */
export function santa(): Figure {
  const it = makePerson({
    age: 'elder', face: 'smile', skin: '#EDB08F', full: 0.7, hair: { cut: 'grey', color: '#F4F1EA', brows: '#F4F1EA' }, moustache: '#FBF8F1', glasses: { color: '#C79A3C', shape: 'round' }, hands: ['open', 'relaxed'],
    build: { torso: 0.55, shoulder: 0.27, depth: 0.215, belly: 0.13, limb: 0.079, hipW: 0.128, hand: 0.082, neck: 0.02, head: 0.275 },
    outfit: { top: RED, sleeves: 'long', bottom: RED, shoes: '#17130F', sole: '#0E0B09', boots: true, hat: { shape: 'santa', look: RED, tilt: -0.16 } },
  });
  it.root.name = 'noel';
  const { spine, shirt, neck, build: b } = it;
  const T = b.torso;
  const area = { from: [-0.42, -0.2, -0.42] as P3, to: [0.42, 0.72, 0.48] as P3 };
  // The coat: fur down the front and around the hem, and a wide belt that goes round the belly.
  const on = (where: Sdf, out: number, look: Look, cell = 0.011, fur = false) => {
    const thick = common(0.012, common(0.012, inflate(shirt, out), where), (x, y, z) => -shirt(x, y, z) - 0.012);
    spine.add(piece(mesh(fur ? fluffy(thick) : thick, area, cell), look));
  };
  on((x, _y, z) => (z < 0 ? 1 : abs(x) - 0.034), 0.022, FUR, 0.01, true);
  on((_x, y) => abs(y + 0.03) - 0.034, 0.034, FUR, 0.011, true);
  on((_x, y, z) => abs(y - T * 0.21 + z * 0.06) - 0.032, 0.026, LEATHER, 0.0095);
  let z = 0.6;
  while (shirt(0, T * 0.18, z) > 0) z -= 0.002;
  const buckle = group([0, T * 0.185, z + 0.03]);
  buckle.rotation.x = 0.06;
  for (const s of [-1, 1]) buckle.add(piece(block(0.018, 0.1, 0.014, 0.005, 2), GOLD, [s * 0.052, 0, 0]), piece(block(0.12, 0.018, 0.014, 0.005, 2), GOLD, [0, s * 0.042, 0]));
  buckle.add(piece(block(0.058, 0.012, 0.012, 0.004, 1), GOLD, [0.018, 0, 0.006]));
  spine.add(buckle);
  for (const arm of it.arms) arm.mid.add(piece(mesh(fluffy(ring([0, -b.fore * 0.88, 0], b.limb * 0.84, 0.03)), { from: [-0.16, -0.34, -0.16], to: [0.16, -0.1, 0.16] }, 0.0095), FUR));
  for (const leg of it.legs) leg.end.add(piece(rod(b.limb * 1.42, 0.17, 26, b.limb * 1.62), LEATHER, [0, 0.1, 0]), piece(mesh(fluffy(ring([0, 0.19, 0], b.limb * 1.42, 0.03)), { from: [-0.2, 0.1, -0.2], to: [0.2, 0.28, 0.2] }, 0.0105), FUR));

  // The beard goes down to the chest, in locks that turn at the end.
  const head = neck.children[0] as Group;
  const locks: Sdf[] = [];
  for (let i = 0; i < 9; i++) {
    const t = (i / 8) * 2 - 1;
    const low = -0.62 + abs(t) ** 1.6 * 0.78;
    const w = 1 - abs(t) * 0.12;
    locks.push(roll([[t * 0.72, 0.62 + abs(t) * 0.18, 0.5 * w + 0.2 * (1 - abs(t))], [t * 0.82, 0.16, 0.74 * w + 0.16 * (1 - abs(t))], [t * 0.6, low * 0.5 + 0.02, 0.86 * w + 0.12 * (1 - abs(t))], [t * 0.34 + sin(i * 2.1) * 0.05, low, 0.82 + sin(i * 1.7) * 0.05]], [0.17, 0.24, 0.2, 0.06], 0.1));
  }
  const strands: Sdf = (x, y, _z) => -0.018 * abs(sin(x * 15 + sin(y * 5 + x * 3) * 0.9)) ** 0.8;
  const mouth = ellipsoid([0, 0.46, 1.0], [0.25, 0.1, 0.4]);
  const beard = carve(0.05, melt(0.12, ellipsoid([0, 0.22, 0.42], [0.76, 0.5, 0.56]), ...locks), mouth, (x, y) => 0.5 + abs(x) * 0.62 - y > 0 ? 1 : (0.5 + abs(x) * 0.62 - y));
  head.add(piece(mesh(dented(beard, strands), { from: [-1.2, -1.05, -0.25], to: [1.2, 1.25, 1.4] }, 0.031), WHITE));
  // A generous moustache, over it.
  const half = (s: number) => roll([[s * 0.03, 0.62, 1.0], [s * 0.24, 0.6, 1.0], [s * 0.46, 0.52, 0.88], [s * 0.62, 0.6, 0.72]], [0.09, 0.12, 0.09, 0.03], 0.07);
  head.add(piece(mesh(dented(melt(0.04, half(1), half(-1)), (x, y) => -0.01 * abs(sin(x * 19 + y * 14))), { from: [-0.85, 0.3, 0.5], to: [0.85, 0.85, 1.3] }, 0.022), FUR));

  // He sits with his knees apart, one hand on the knee and the other open to who asks.
  const y = b.foot * 1.22;
  strike(it, {
    hips: { at: [0, SEAT + 0.19, 0], turn: [0, 0, 0] }, spine: [0.04, 0, 0], neck: [0.12, 0, 0],
    legs: [{ to: [0.23, STOOL + y, 0.5], bend: [0.25, 1, 0.8], turn: [0, 0.3, 0] }, { to: [-0.23, STOOL + y, 0.48], bend: [-0.25, 1, 0.8], turn: [0, -0.3, 0] }],
  });
  hold(it, 0, { at: new Vector3(0.44, 1.0, 0.52), axis: new Vector3(1, 0.1, 0.3), palm: [0, 0.9, 0.5], bend: [1, -0.6, -0.4], flat: true });
  hold(it, 1, { at: new Vector3(-0.25, 0.73, 0.33), axis: new Vector3(1, 0, 0.35), palm: [0, -1, 0.2], bend: [-1, -0.1, -0.5], flat: true });
  return it;
}
/** Heights of the seat and of the stool for his feet. */
const [SEAT, STOOL] = [0.42, 0.2];

/** His throne: red velvet with buttons, in a carved golden frame. It looks to +Z. */
export function throne(): Group {
  const it = group();
  const frame: Look = { kind: 'metal', color: '#D9A441', rough: 0.34, metal: 0.7 };
  const cushion = velvet('#A8121C', '#8E0C15');
  const [w, back] = [0.98, 1.86];
  // The back: an arch that ends in a point, with the velvet inside of it, full and buttoned.
  const arch = (dw: number, dh: number): Shape => {
    const s = new Shape();
    const [hw, h] = [w / 2 + dw, back + dh];
    s.moveTo(-hw, 0.3); s.lineTo(-hw, h * 0.72);
    s.bezierCurveTo(-hw, h * 0.88, -hw * 0.62, h * 0.86, -hw * 0.46, h * 0.93); s.bezierCurveTo(-hw * 0.3, h * 1.0, -0.1, h * 0.99, 0, h * 1.07);
    s.bezierCurveTo(0.1, h * 0.99, hw * 0.3, h * 1.0, hw * 0.46, h * 0.93); s.bezierCurveTo(hw * 0.62, h * 0.86, hw, h * 0.88, hw, h * 0.72);
    s.lineTo(hw, 0.3); s.closePath();
    return s;
  };
  const rim = arch(0.075, 0.05);
  rim.holes.push(new Shape(arch(-0.012, -0.03).getPoints(24)) as never);
  it.add(piece(fine(slab(rim, 0.13, 0.035, 4, 24), 0.2), frame, [0, 0, -0.42]));
  it.add(piece(fine(slab(arch(0.03, 0), 0.05, 0.01, 2, 24), 0.3), plain('#6E0A12', 0.8), [0, 0, -0.46]));
  const tuft = (x: number, y: number): number => { const [u, v] = [x / 0.235, (y - 0.9) / 0.235]; const [p, q] = [u + v, u - v]; const near = hypot(p - Math.round(p), q - Math.round(q)); return Math.exp(-((near / 0.13) ** 2)) * 0.05 + 0.012 * Math.exp(-((Math.min(abs(p - Math.floor(p) - 0.5 + 0.5) , abs(p - Math.round(p)), abs(q - Math.round(q))) / 0.045) ** 2)); };
  const inside: Sdf = (x, y, z) => {
    const top = back * (0.96 - 0.17 * Math.min(1, abs(x) / (w / 2)) ** 2.4) - y;
    const edge = Math.min(w / 2 - 0.02 - abs(x), top, y - 0.36);
    const puff = 0.105 * Math.min(1, max(0, edge) / 0.16) ** 0.5;
    return max(abs(z) - puff - 0.012 + tuft(x, y) * (z > 0 ? 1 : 0), -edge) * 0.7;
  };
  it.add(piece(mesh(inside, { from: [-0.6, 0.3, -0.1], to: [0.6, 1.95, 0.2] }, 0.0165), cushion, [0, 0, -0.4]));
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const [x, y] = [((i + j) / 2) * 0.235, 0.9 + ((i - j) / 2) * 0.235];
    if (abs(x) < 0.4 && y > 0.55 && y < 1.62 - abs(x) * 0.5) it.add(piece(ball(0.017, 10), GOLD, [x, y, -0.335], [0, 0, 0], [1, 1, 0.6]));
  }
  // The seat, over a carved apron, and four turned legs.
  const seat: Sdf = (x, y, z) => { const p = 5; return ((abs(x / 0.5) ** p + abs(y / 0.1) ** p + abs(z / 0.42) ** p) ** (1 / p) - 1) * 0.09; };
  it.add(piece(mesh(seat, { from: [-0.55, -0.14, -0.47], to: [0.55, 0.14, 0.47] }, 0.02), cushion, [0, SEAT - 0.02, 0.02]));
  it.add(piece(fine(block(1.06, 0.13, 0.9, 0.035, 3), 0.25), frame, [0, 0.27, 0.0]));
  for (let i = 0; i < 7; i++) it.add(piece(ball(0.036, 12), frame, [-0.42 + i * 0.14, 0.27, 0.455], [0, 0, 0], [1, 1, 0.5]));
  const leg = turned([[0.03, 0], [0.055, 0.02], [0.06, 0.06], [0.034, 0.1], [0.05, 0.15], [0.062, 0.21]], 18);
  for (const [x, z] of [[-0.46, 0.38], [0.46, 0.38], [-0.46, -0.38], [0.46, -0.38]]) it.add(piece(leg, frame, [x, 0, z]));
  // The arms end in a scroll.
  for (const s of [-1, 1]) {
    const x = s * 0.535;
    it.add(piece(turned([[0.035, 0], [0.05, 0.05], [0.03, 0.12], [0.044, 0.2], [0.036, 0.28]], 16), frame, [x, 0.33, 0.34]));
    it.add(piece(hose([[x, 0.63, -0.4], [x, 0.66, -0.2], [x, 0.62, 0.1], [x, 0.635, 0.34], [x, 0.6, 0.45], [x, 0.545, 0.44], [x, 0.55, 0.38]], 0.043, 50, 12), frame));
    const pad: Sdf = stick([x, 0.68, -0.24], [x, 0.66, 0.2], 0.052, 0.052);
    it.add(piece(mesh(pad, { from: [x - 0.08, 0.58, -0.32], to: [x + 0.08, 0.76, 0.3] }, 0.016), cushion));
    // A post on each side of the back, with a ball on top.
    it.add(piece(rod(0.048, 1.46, 16, 0.04), frame, [s * 0.565, 0.73, -0.42]), piece(ball(0.075, 20), GOLD, [s * 0.565, 1.53, -0.42]), piece(pill(0.062, 0.03, 0.5, 20), GOLD, [s * 0.565, 1.44, -0.42]));
  }
  // And a stool for his boots.
  const pad: Sdf = (x, y, z) => { const p = 5; return ((abs(x / 0.4) ** p + abs(y / 0.055) ** p + abs(z / 0.24) ** p) ** (1 / p) - 1) * 0.05; };
  it.add(piece(mesh(pad, { from: [-0.44, -0.08, -0.28], to: [0.44, 0.08, 0.28] }, 0.015), cushion, [0, STOOL - 0.055, 0.6]), piece(fine(block(0.8, 0.055, 0.48, 0.02, 2), 0.25), frame, [0, 0.085, 0.6]));
  for (const [x, z] of [[-0.35, 0.42], [0.35, 0.42], [-0.35, 0.78], [0.35, 0.78]]) it.add(piece(ball(0.04, 12), frame, [x, 0.035, z]));
  // On top, a star between two leaves.
  const crest = group([0, back * 1.075 + 0.05, -0.41]);
  const sparkle = new Shape();
  for (let i = 0; i < 10; i++) { const a = PI / 2 + (i * PI) / 5; const r = i % 2 ? 0.055 : 0.125; if (i) sparkle.lineTo(cos(a) * r, sin(a) * r); else sparkle.moveTo(cos(a) * r, sin(a) * r); }
  sparkle.closePath();
  crest.add(piece(slab(sparkle, 0.06, 0.02, 3), { ...GOLD, glow: 0.25 }, [0, 0.07, 0]));
  for (const s of [-1, 1]) crest.add(piece(hose([[s * 0.04, -0.02, 0], [s * 0.16, 0.02, 0.01], [s * 0.25, -0.03, 0.01], [s * 0.22, -0.09, 0.01], [s * 0.17, -0.06, 0.01]], 0.021, 30, 8), frame));
  it.add(crest);
  return it;
}

/** His sack, full, with the mouth tied by a rope. */
export function sack(): Group {
  const it = group();
  const body: Sdf = dented(melt(0.12, ellipsoid([0, 0.42, 0], [0.5, 0.46, 0.42]), stick([0, 0.8, 0], [0.03, 1.0, 0], 0.17, 0.13), ellipsoid([0.04, 1.12, 0], [0.24, 0.13, 0.2])), (x, y, z) => 0.016 * cos(atan2(x, z) * 9 + y * 2) * Math.min(1, max(0, y - 0.2) * 1.6));
  it.add(piece(mesh(common(0.04, body, above(0)), { from: [-0.62, -0.05, -0.55], to: [0.62, 1.32, 0.55] }, 0.024), velvet('#9E1620', '#83101A')));
  it.add(piece(hoop(0.155, 0.026, 28), plain('#D8B878', 0.8), [0.02, 0.93, 0], [PI / 2, 0, 0]), piece(hose([[0.1, 0.93, 0.13], [0.18, 0.86, 0.2], [0.2, 0.7, 0.36], [0.24, 0.56, 0.42]], 0.02, 24, 8), plain('#D8B878', 0.8)));
  return it;
}
