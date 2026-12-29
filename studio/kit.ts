import { CylinderGeometry, Group, PlaneGeometry, Shape, Vector3 } from 'three';
import { PLATE } from '../src/app/domain/journey.ts';
import type { Track } from '../src/app/domain/track.ts';
import { type Look, PALETTE } from '../src/world/look.ts';
import { chrome } from './cast/instruments.ts';
import { plain } from './cast/people.ts';
import type { P3 } from './sculpt/sdf.ts';
import { ball, block, fine, group, hoop, hose, letters, piece, pill, rod, slab } from './sculpt/shapes.ts';

export const Q = Math.PI / 2;
export const lamp = (color: string, glow = 4, more: Partial<Look> = {}): Look => ({ kind: 'lamp', color, glow, rough: 0.3, ...more });
export const metal = (color = '#C9CCD2', rough = 0.28): Look => ({ kind: 'metal', color, rough, metal: 1 });
export const wood = (color: string, color2: string, axis: 'x' | 'y' | 'z' = 'x', scale = 3, more: Partial<Look> = {}): Look => ({ kind: 'wood', color, color2, axis, scale, rough: 0.5, ...more });
export const CABLE: Look = { ...plain(PALETTE.cable, 0.36), coat: 0.4 };

/** The cable of the whole game, laid along the way. */
export function cable(points: P3[], r = 0.05): Group {
  const len = points.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - points[i][0], p[1] - points[i][1], p[2] - points[i][2]), 0);
  return group([0, 0, 0], piece(hose(points, r, Math.ceil(len * 9), 8), CABLE));
}
export function cableOn(track: Track, from: number, to: number, z = 0.5, lift = 0.05, step = 0.7): P3[] {
  const out: P3[] = [];
  for (let x = from; x < to + step / 2; x += step) out.push([Math.min(x, to), track.floor(Math.min(x, to - 0.01)) + lift, z + Math.sin(x * 1.1) * 0.13 + Math.sin(x * 0.37) * 0.1]);
  return out;
}

/** A wall between two rooms, seen from its edge, as in a doll's house. */
export function partition(x: number, side: 1 | -1, face: Look, edge: Look = plain('#E9DDC2', 0.55), { h = 11, front = -1.15, back = -6.4, t = 0.2 } = {}): Group {
  const it = group([x + (side * t) / 2, h / 2, (front + back) / 2]);
  it.add(piece(fine(block(t, h, front - back, 0.01, 1), 0.5), face));
  it.add(piece(fine(block(t + 0.002, h, 0.12, 0.02, 2), 0.5), edge, [0, 0, (front - back) / 2 + 0.05]));
  return it;
}
export const floor = (from: number, to: number, look: Look, { near = 4.6, far = -6.4, cell = 0.3, y = 0 } = {}): Group =>
  group([0, 0, 0], piece(fine(new PlaneGeometry(to - from, near - far).rotateX(-Q), cell), look, [(from + to) / 2, y, (near + far) / 2]), piece(block(to - from, 0.5, 0.1, 0.01, 1), look, [(from + to) / 2, y - 0.25, near]));
export const wall = (from: number, to: number, look: Look, { h = 11, z = -6.4, cell = 0.55, y = 0 } = {}): Group =>
  group([0, 0, 0], piece(fine(new PlaneGeometry(to - from, h), cell), look, [(from + to) / 2, y + h / 2, z]));

const roundedRect = (w: number, h: number, r: number): Shape => {
  const s = new Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
};
export { roundedRect };

export interface TvTones { skin: Look; bezel: string; back: Look; floor: Look; trim?: string; /** Without the knobs and the aerials, it is only a frame around a small world. */ bare?: boolean }
/** A television as big as a stage. The figures go in on one side and come out on the other. */
export function giantTv(x0: number, x1: number, y: number, { skin, bezel, back, floor: ground, trim = '#C9CCD2', bare = false }: TvTones): Group {
  const w = x1 - x0;
  const [front, deep] = [1.45, -3.4];
  const H = 5.3;
  const it = group([(x0 + x1) / 2, 0, 0]);
  const [sw, sh] = [w - 1.15, H - y - 1.0];
  const cy = y + sh / 2 + 0.02;
  const frame = roundedRect(w, H, 0.42);
  const hole = roundedRect(sw, sh, 0.55);
  hole.curves.forEach(() => undefined);
  const cut = new Shape(hole.getPoints(8).map((p) => p.clone().add({ x: 0, y: cy - H / 2 } as any)));
  frame.holes.push(cut as any);
  it.add(piece(fine(slab(frame, 0.34, 0.06, 3, 8), 0.45), skin, [0, H / 2, front]));
  const lip = roundedRect(sw + 0.16, sh + 0.16, 0.6);
  lip.holes.push(new Shape(roundedRect(sw - 0.03, sh - 0.03, 0.54).getPoints(8)) as any);
  it.add(piece(fine(slab(lip, 0.1, 0.04, 2, 8), 0.5), plain(bezel, 0.25), [0, cy, front + 0.19]));
  // The room behind the glass.
  it.add(piece(fine(block(w - 0.2, y, front - deep, 0.02, 1), 0.3), ground, [0, y / 2, (front + deep) / 2 - 0.1]));
  it.add(piece(fine(new PlaneGeometry(w - 0.2, H - y), 0.3), back, [0, y + (H - y) / 2, deep]));
  it.add(piece(fine(block(w - 0.1, 0.24, front - deep, 0.02, 1), 0.5), skin, [0, H - 0.12, (front + deep) / 2 - 0.1]));
  if (bare) return it;
  // Controls, and a pair of feet.
  for (let i = 0; i < 3; i++) it.add(piece(pill(0.13 - i * 0.02, 0.1, 0.3, 20), i ? plain('#20242B', 0.4) : metal(trim), [w / 2 - 0.62 - i * 0.42, H - 0.52, front + 0.17], [Q, 0, 0]));
  for (let i = 0; i < 9; i++) it.add(piece(block(0.05, 0.26, 0.03, 0.01, 1), plain('#15171B', 0.6), [-w / 2 + 0.7 + i * 0.12, H - 0.52, front + 0.17]));
  it.add(piece(ball(0.045, 10), lamp('#FF3B1E', 5, { react: 'kick' }), [w / 2 - 1.9, H - 0.52, front + 0.18]));
  for (const s of [-1, 1]) it.add(piece(rod(0.035, 1.9, 8, 0.012), metal(), [s * 0.62, H + 0.82, -0.6], [0, 0, -s * 0.6]), piece(ball(0.07, 12), metal(), [s * 1.15, H + 1.6, -0.6]));
  it.add(piece(pill(0.5, 0.16, 0.6, 28, 0.36), skin, [0, H - 0.02, -0.6]));
  return it;
}

/** A set of the size of a crate, with something on the screen. */
export function smallTv(w: number, h: number, d: number, skin: Look, screen: string, rnd: () => number): Group {
  const it = group();
  it.add(piece(fine(block(w, h, d, 0.08, 3), 0.6), skin, [0, h / 2, 0]));
  const [sw, sh] = [w * 0.66, h * 0.7];
  it.add(piece(block(sw + 0.1, sh + 0.1, 0.05, 0.09, 3), plain('#15171B', 0.3), [-w * 0.1, h * 0.52, d / 2]));
  it.add(piece(block(sw, sh, 0.06, 0.1, 3), lamp(screen, 1.1, { rough: 0.12, react: 'tune', phase: rnd() }), [-w * 0.1, h * 0.52, d / 2 + 0.012]));
  // Somebody small is on the air.
  const dark = lamp('#FFFFFF', 0.9);
  const k = sh * 0.5;
  it.add(piece(ball(k * 0.26, 10), dark, [-w * 0.1, h * 0.52 + k * 0.28, d / 2 + 0.04], [0, 0, 0], [1, 1, 0.2]), piece(block(k * 0.7, k * 0.5, 0.02, 0.01, 2), dark, [-w * 0.1, h * 0.52 - k * 0.36, d / 2 + 0.042]));
  for (let i = 0; i < 2; i++) it.add(piece(pill(h * 0.075, 0.05, 0.3, 14), i ? plain('#15171B', 0.4) : metal(), [w * 0.36, h * (0.72 - i * 0.22), d / 2], [Q, 0, 0]));
  for (let i = 0; i < 4; i++) it.add(piece(block(w * 0.14, 0.018, 0.02, 0.005, 1), plain('#15171B', 0.6), [w * 0.36, h * (0.34 - i * 0.05), d / 2 + 0.005]));
  return it;
}

/** A moving light that stands on the floor and looks up: its foot, its arms, its head, and the beam. */
export function movingHead(at: P3, lean: number, color: string): Group {
  const it = group(at);
  const [pale, dark] = [plain('#A3A6B4', 0.4), plain('#4C4F5C', 0.45)];
  it.add(piece(block(0.52, 0.09, 0.4, 0.03, 2), dark, [0, 0.045, 0]), piece(block(0.44, 0.13, 0.34, 0.04, 2), pale, [0, 0.15, 0]));
  for (const s of [-1, 1]) it.add(piece(block(0.07, 0.36, 0.16, 0.03, 2), pale, [s * 0.21, 0.36, 0]));
  const head = group([0, 0.48, 0]);
  head.rotation.set(0.3, 0, -lean);
  head.add(piece(rod(0.15, 0.3, 18, 0.165), pale), piece(hoop(0.165, 0.02, 20), dark, [0, 0.15, 0], [Q, 0, 0]), piece(rod(0.14, 0.02, 18), lamp(color, 4), [0, 0.155, 0]));
  const beam = new CylinderGeometry(0.42, 0.13, 2.6, 22, 1, true);
  // The strength of a beam goes from its lower end to the upper one, so this one is turned.
  head.add(piece(beam.rotateX(Math.PI), { kind: 'beam', color, glow: 0.085, scale: 1 / 2.6 }, [0, 1.46, 0], [Math.PI, 0, 0]));
  it.add(head);
  return it;
}

/** A stage light, with its light in the air. */
export function spotlight(at: P3, to: P3, color: string, { spread = 0.2, glow = 0.16, size = 0.22, react }: { spread?: number; glow?: number; size?: number; react?: Look['react'] } = {}): Group {
  const it = group(at);
  const dir = new Vector3(to[0] - at[0], to[1] - at[1], to[2] - at[2]);
  const len = dir.length();
  it.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), dir.normalize());
  const dark = plain('#1A1C21', 0.5);
  it.add(piece(rod(size, size * 1.9, 18, size * 0.78), dark, [0, size * 0.6, 0]), piece(rod(size * 0.88, 0.03, 18), lamp(color, 7, { react }), [0, -size * 0.38, 0]), piece(hoop(size * 1.12, 0.03, 20), dark, [0, 0.1, 0], [0, 0, 0]));
  const cone = new CylinderGeometry(size * 0.8, size * 0.8 + len * spread, len, 28, 1, true);
  const p = cone.attributes.position;
  void p;
  // The pattern says how strong the light is: 1 at the lamp, 0 at the end.
  const beam = piece(cone, { kind: 'beam', color, glow, scale: 1 / len, react }, [0, -len / 2 - size * 0.4, 0]);
  it.add(beam);
  return it;
}

export function truss(from: number, to: number, y: number, z: number): Group {
  const it = group();
  const look = metal('#5A606B', 0.4);
  const k = 0.32;
  for (const [a, b] of [[0, 0], [k, 0], [k / 2, k * 0.86]]) it.add(piece(rod(0.028, to - from, 6), look, [(from + to) / 2, y + b, z + a], [0, 0, Q]));
  const n = Math.round((to - from) / 0.55);
  for (let i = 0; i < n; i++) {
    const x = from + ((to - from) * (i + 0.5)) / n;
    it.add(piece(rod(0.013, 0.56, 5), look, [x, y + k * 0.43, z + k * 0.25], [0.5, 0, i % 2 ? 0.95 : -0.95]));
  }
  return it;
}

export function word(text: string, size: number, look: Look, { wdth = 90, wght = 900, depth = 0.16, gap = 0.03 } = {}): Group {
  const it = group();
  const row = letters(text, size, wght, wdth, gap);
  const w = row.at(-1)!.x + row.at(-1)!.width;
  for (const { shapes, x } of row) if (shapes.length) it.add(piece(slab(shapes, depth, Math.min(0.025, depth * 0.2), 2, 6), look, [x - w / 2, 0, 0]));
  it.userData.width = w;
  return it;
}

/** Curtain in folds, `w` by `h`, hanging from the top. */
export function curtain(w: number, h: number, look: Look, folds = 2.2): Group {
  const g = new PlaneGeometry(w, h, Math.ceil(w * 14), 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.11 * Math.sin(p.getX(i) * folds * Math.PI) + 0.03 * Math.sin(p.getX(i) * 5.1 + p.getY(i)));
  g.computeVertexNormals();
  return group([0, 0, 0], piece(g, look, [0, h / 2, 0]));
}

/** A camera on wheels, of the kind that weighs more than the person who pushes it. */
export function studioCamera(): Group {
  const it = group();
  const [dark, grey] = [plain('#24272E', 0.45), plain('#59606C', 0.45)];
  it.add(piece(rod(0.11, 1.15, 16), metal('#8A9099'), [0, 0.7, 0]), piece(pill(0.42, 0.16, 0.4, 28, 0.36), dark, [0, 0.1, 0]));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; it.add(piece(pill(0.1, 0.09, 0.4, 14), grey, [Math.sin(a) * 0.36, 0.1, Math.cos(a) * 0.36], [0, 0, Q])); }
  const head = group([0, 1.5, 0]);
  head.add(piece(block(0.95, 0.52, 0.46, 0.06, 3), grey), piece(rod(0.2, 0.42, 22, 0.24), dark, [0.64, 0, 0], [0, 0, -Q]), piece(rod(0.19, 0.02, 22), { ...plain('#10141C', 0.05), coat: 1 }, [0.855, 0, 0], [0, 0, -Q]));
  head.add(piece(block(0.3, 0.24, 0.24, 0.03, 2), dark, [-0.42, 0.36, 0]), piece(ball(0.05, 10), lamp('#FF2A1A', 7, { react: 'kick' }), [0.32, 0.31, 0]));
  it.add(head);
  return it;
}
export { chrome };

/** The plate of the lift of the stage: old boards, an edge of gold and the bulbs of a theatre. Its zero is in the middle, where the feet are. */
export function plate(): Group {
  const [w, d] = [PLATE.x[1] - PLATE.x[0] - 0.05, PLATE.z[1] - PLATE.z[0] - 0.05];
  const it = group([0, 0, 0]);
  it.add(piece(fine(block(w, 0.1, d, 0.02, 2), 0.35), { kind: 'wood', color: '#B97A46', color2: '#7D4722', rough: 0.36, scale: 1.7, axis: 'x', coat: 0.5 }, [0, -0.05, 0]));
  it.add(piece(fine(block(w - 0.04, 0.2, d - 0.04, 0.03, 2), 0.35), plain('#8E1220', 0.5), [0, -0.19, 0]), piece(fine(block(w + 0.02, 0.05, d + 0.02, 0.02, 2), 0.4), metal('#E2B65A', 0.3), [0, -0.1, 0]), piece(fine(block(w + 0.02, 0.05, d + 0.02, 0.02, 2), 0.4), metal('#E2B65A', 0.3), [0, -0.29, 0]));
  for (let i = 0; i < 15; i++) it.add(piece(ball(0.042, 10), lamp('#FFE2A0', 5, { react: 'chase', phase: (i % 4) / 4 }), [-w / 2 + 0.1 + (i / 14) * (w - 0.2), -0.195, d / 2]));
  return it;
}
