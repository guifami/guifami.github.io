import { BufferAttribute, BufferGeometry, CatmullRomCurve3, type Group, Matrix4, type Mesh, type Object3D, Vector3 } from 'three';
import type { Look } from '../../src/world/look.ts';
import { type P3, slope } from '../sculpt/sdf.ts';
import { crease, piece, pill } from '../sculpt/shapes.ts';
import type { Figure } from './people.ts';

/** Side of the squares in which the back and the instrument are compared, in metres. */
const CELL = 0.012;
/** Air between the hair and the neck of the instrument, when he stands. */
const HAIR = 0.03;
type Relief = Map<string, number>;

/** The face of some pieces towards +Z or -Z, seen from the space of `space`, as a height for each square. */
function relief(space: Object3D, from: Object3D, way: 1 | -1, skip: (it: Object3D) => boolean = () => false): Relief {
  const out: Relief = new Map();
  const into = space.matrixWorld.clone().invert();
  const [a, b, c, p] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const visit = (node: Object3D): void => {
    if (skip(node)) return;
    const { geometry } = node as Mesh<BufferGeometry>;
    if (geometry) {
      const m = new Matrix4().multiplyMatrices(into, node.matrixWorld);
      const at = geometry.attributes['position'];
      const index = geometry.index;
      for (let i = 0; i < (index?.count ?? at.count); i += 3) {
        [a, b, c].forEach((v, k) => v.fromBufferAttribute(at, index ? index.getX(i + k) : i + k).applyMatrix4(m));
        const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (CELL * 0.7)));
        for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
          p.copy(a).multiplyScalar(1 - (u + v) / n).addScaledVector(b, u / n).addScaledVector(c, v / n);
          const key = `${Math.round(p.x / CELL)},${Math.round(p.y / CELL)}`;
          const known = out.get(key);
          if (known === undefined || p.z * way > known * way) out.set(key, p.z);
        }
      }
    }
    node.children.forEach(visit);
  };
  visit(from);
  return out;
}

/** A band of leather or cloth along a path, with its flat side on the body. */
function ribbon(points: Vector3[], outward: Vector3[], width: (t: number) => number, thick: number | ((t: number) => number)): BufferGeometry {
  const ring = [[-0.5, 0.15], [-0.44, 0.5], [0.44, 0.5], [0.5, 0.15], [0.5, -0.5], [-0.5, -0.5]];
  const [position, index]: number[][] = [[], []];
  points.forEach((p, i) => {
    const along = points[Math.min(i + 1, points.length - 1)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
    const out = outward[i].clone().addScaledVector(along, -outward[i].dot(along)).normalize();
    const across = new Vector3().crossVectors(along, out);
    const t = i / (points.length - 1);
    const [w, d] = [width(t), typeof thick === 'number' ? thick : thick(t)];
    for (const [x, z] of ring) position.push(...p.clone().addScaledVector(across, x * w).addScaledVector(out, z * d).toArray());
    if (i) for (let k = 0; k < ring.length; k++) {
      const [q, r] = [(i - 1) * ring.length + k, (i - 1) * ring.length + ((k + 1) % ring.length)];
      index.push(q, r, q + ring.length, r, r + ring.length, q + ring.length);
    }
  });
  const it = new BufferGeometry();
  it.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  it.setIndex(index);
  return crease(it, 0.7);
}

/** Where a strap holds an instrument, in its own space: at the upper horn, and at the bottom. */
export type Pins = [P3, P3];

/** A way over the clothes, pulled at its two ends until it has nowhere to go. */
function tight(person: Figure, knots: Vector3[], air: number, turns = 60): Vector3[] {
  const { shirt } = person;
  const way = new CatmullRomCurve3(knots, false, 'centripetal').getSpacedPoints(90);
  const settle = (p: Vector3) => { for (let i = 0; i < 4; i++) { const d = shirt(p.x, p.y, p.z) - air; if (d < 0) p.addScaledVector(slope(shirt, p.x, p.y, p.z), -d); } };
  for (let turn = 0; turn < turns; turn++) {
    for (let i = 1; i < way.length - 1; i++) {
      way[i].lerp(way[i - 1].clone().add(way[i + 1]).multiplyScalar(0.5), 0.5);
      settle(way[i]);
    }
  }
  return way;
}
/** One of the two straps of a backpack: it only settles on the shoulder, without sliding to the neck. */
export function band(person: Figure, knots: Vector3[], look: Look, width: (t: number) => number, thick: (t: number) => number, ends: Vector3): void {
  const { shirt, spine } = person;
  const way = tight(person, knots, 0.009, 14);
  const out = way.map((p, i) => slope(shirt, p.x, p.y, p.z).lerp(ends, Math.max(0, 0.5 - Math.min(i, way.length - 1 - i) / 12)).normalize());
  spine.add(piece(ribbon(way, out, width, thick), look));
}

/** Pulls a strap tight over the clothes: from the horn, over one shoulder (1 is the left one, and -1 the right one), and under the other arm. */
export function fasten(person: Figure, it: Group, strap: Look, shoulder: 1 | -1, back: boolean): void {
  const { spine, shirt, build } = person;
  const { torso: T, shoulder: S } = build;
  const face = back ? 1 : -1;
  person.root.updateMatrixWorld(true);
  const [horn, end] = (it.userData['pins'] as Pins).map((p) => spine.worldToLocal(it.localToWorld(new Vector3(...p))));
  const way = tight(person, [
    horn, new Vector3(shoulder * S * 0.5, T * 0.86, -build.depth * 0.7 * face), new Vector3(shoulder * S * 0.53, T * 0.96, 0), new Vector3(shoulder * S * 0.4, T * 0.74, build.depth * 0.9 * face),
    new Vector3(-shoulder * S * 0.2, T * 0.45, build.depth * face), new Vector3(-shoulder * S * 0.78, T * 0.2, build.depth * 0.6 * face), new Vector3(-shoulder * S, T * 0.1, 0), end,
  ], 0.007);
  // On the body it lies on the shirt, and at the pins it lies on the instrument.
  const out = way.map((p, i) => slope(shirt, p.x, p.y, p.z).lerp(new Vector3(0, 0, -face), Math.max(0, 1 - Math.min(i, way.length - 1 - i) / 9)).normalize());
  const w = S * 0.19;
  spine.add(piece(ribbon(way, out, (t) => w * (0.55 + 0.45 * Math.min(1, Math.min(t, 1 - t) * 14)), 0.007), strap));
  for (const p of [horn, end]) spine.add(piece(pill(w * 0.36, 0.012, 0.4, 14), strap, p.toArray() as P3, [Math.PI / 2, 0, 0]));
}

/**
 * Hangs an instrument on the back of someone, as musicians do: its back lies on his back, the neck goes up over the
 * right shoulder, and the strap comes over that shoulder, crosses the chest and goes under the other arm. `room` is the
 * air between the hair and the neck of the instrument: a violão, with its deep body, asks for more.
 */
export function carry(person: Figure, it: Group, strap: Look, room = HAIR): void {
  const { root, spine, build } = person;
  const { torso: T, shoulder: S } = build;
  spine.add(it);
  root.updateMatrixWorld(true);
  const limbs = new Set<Object3D>([...person.arms, ...person.legs].map((l) => l.top));
  const back = relief(spine, person.hips, -1, (node) => limbs.has(node) || node === it || node === person.neck);
  const hair = relief(spine, person.neck, -1);
  const row = (key: string) => +key.split(',')[1] * CELL;
  let y = 0;
  const pose = (lean: number, pitch: number, z: number) => {
    const up = new Vector3(-Math.sin(lean), Math.cos(lean), -Math.sin(pitch)).normalize();
    const face = new Vector3(0, 0, -1);
    face.addScaledVector(up, -face.dot(up)).normalize();
    it.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(up, face), up, face));
    it.position.set(0.1 * S, y, z);
    it.updateMatrixWorld(true);
  };
  // The two backs meet. Of all the places, it comes to rest at the one with the least air between them, where the hair
  // has room to move above, and the thighs, which go back at each step, have room below.
  let best = { cost: Infinity, air: 0, lean: 0, pitch: 0, y: 0, z: 0 };
  for (let lean = 0.42; lean < (room > HAIR ? 0.95 : 0.75); lean += 0.08) {
    y = 0;
    pose(lean, 0, 0);
    const low = Math.min(...[...relief(spine, it, 1).keys()].map(row));
    for (const drop of [0.12, 0.17, 0.22]) for (let pitch = 0; pitch < 0.13; pitch += 0.03) {
      y = -drop * T - low;
      pose(lean, pitch, 0);
      const front = [...relief(spine, it, 1)];
      const under = front.flatMap(([key, z]) => (back.has(key) && row(key) < T * 0.85 ? [back.get(key)! - z] : []));
      const gap = Math.min(...front.map(([key, z]) => (back.get(key) ?? Infinity) - z));
      const air = under.reduce((sum, v) => sum + v - gap, 0) / under.length;
      const tight = Math.max(0, room - Math.min(...front.map(([key, z]) => (hair.get(key) ?? Infinity) - z - gap)));
      const cost = air + tight * 1.5 + (drop - 0.12) * 0.1 + (lean - 0.42) * 0.02;
      if (cost < best.cost) best = { cost, air, lean, pitch, y, z: gap };
    }
  }
  // Clothes give in a little under the weight.
  y = best.y;
  pose(best.lean, best.pitch, best.z + 0.008);
  build.pack = 1;
  if (best.air > 0.04) throw new Error(`${root.name}: ${(best.air * 100).toFixed(1)} cm of air behind the instrument`);
  fasten(person, it, strap, -1, true);
}
