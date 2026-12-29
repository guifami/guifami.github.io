import { type Group, Path, Shape, ShapeGeometry, Vector2 } from 'three';
import type { Look } from '../../src/world/look.ts';
import { crease, letters, outline, piece, rod } from '../sculpt/shapes.ts';

/**
 * The bench where the two instruments of today are built. Their numbers are in millimetres, measured on photographs:
 * X from the middle of the neck, and Y from the nut, up to the head and down to the body. The bass and the guitar share
 * one scale, so that beside each other they have their real sizes.
 */
export type At = [number, number];
const K = 0.943 / 864;
/** Front of the wood. */
export const FACE = 0.0275;
export const mm = (v: number): number => v * K;
/** Heights over the wood. */
export const over = (z: number): number => FACE + z * K;
/** Something flat, laid on a face. */
export const sticker = (shapes: Shape | Shape[], look: Look, z: number) => piece(crease(new ShapeGeometry(shapes, 3)), look, [0, 0, z]);

/** `nut` is the height of the nut, from the middle of the body. */
export function bench(nut: number) {
  const up = (y: number): number => nut + y * K;
  return {
    up,
    drawn: (points: At[], samples: number): Shape => outline(points.map(([x, y]): At => [mm(x), up(y)]), samples),
    path: (points: At[]): Shape => new Shape(points.map(([x, y]) => new Vector2(mm(x), up(y)))),
    /** Letters `tall` millimetres high, that start in `at`, turned and with a slant. */
    sign(it: Group, text: string, tall: number, wght: number, wdth: number, at: At, turn: number, lean: number, z: number, look: Look): void {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const flat = letters(text, mm(tall), wght, wdth, mm(tall * 0.06)).flatMap(({ shapes, x }) => shapes.map((shape) => {
        const place = (p: Vector2) => { const u = p.x + x + p.y * lean; return new Vector2(mm(at[0]) + u * c - p.y * s, up(at[1]) + u * s + p.y * c); };
        const own = new Shape(shape.getPoints(2).map(place));
        own.holes.push(...shape.holes.map((hole) => new Path(hole.getPoints(2).map(place))));
        return own;
      }));
      it.add(sticker(flat, look, z));
    },
    /** A string between two points: X and Y in millimetres, and Z already in the scale of the world. */
    taut(it: Group, a: [number, number, number], b: [number, number, number], r: number, look: Look): void {
      const [p, q] = [a, b].map(([x, y, z]) => [mm(x), up(y), z]);
      const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
      const long = Math.hypot(...d);
      const s = piece(rod(mm(r), long, 6), look, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]);
      s.rotation.set(Math.atan2(d[2], d[1]), 0, -Math.asin(d[0] / long));
      it.add(s);
    },
  };
}
