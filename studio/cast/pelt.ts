import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';
import { type Bounds, type P3, type Sdf, slope } from '../sculpt/sdf.ts';
import { dice } from '../sculpt/shapes.ts';

export interface Hair {
  /** How long it is here, in metres. Nothing grows where this is zero. */
  long: (p: P3, n: Vector3) => number;
  /** Where it is combed to. */
  way: (p: P3, n: Vector3) => P3;
  /** How much it stands out of the skin, and how much it falls. */
  lift?: number; fall?: number;
  wide: number;
  /** The colour from the root (0) to the tip (1); `luck` is different for each lock. */
  tone: (p: P3, t: number, luck: number, out: Color) => Color;
}

/** A coat of thin locks over a skin. Each one is lit as the skin under it, and that is what makes the whole look soft. */
export function pelt(skin: Sdf, area: Bounds, count: number, seed: number, { long, way, lift = 0.32, fall = 0.25, wide, tone }: Hair): BufferGeometry {
  const rnd = dice(seed);
  const [at, normal, tones, index]: number[][] = [[], [], [], []];
  const [n, d, side, p, out] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Color()];
  for (let tries = 0, done = 0; tries < count * 5 && done < count; tries++) {
    const q = [0, 1, 2].map((i) => area.from[i] + rnd() * (area.to[i] - area.from[i])) as [number, number, number];
    let far = 1;
    for (let i = 0; i < 14; i++) { far = skin(...q); if (Math.abs(far) < 4e-4) break; const s = slope(skin, ...q, 0.004); q[0] -= s.x * far; q[1] -= s.y * far; q[2] -= s.z * far; }
    if (Math.abs(far) > 2e-3) continue;
    n.copy(slope(skin, ...q, 0.006));
    const size = long(q, n) * (0.72 + rnd() * 0.56);
    if (size < 1e-3) continue;
    done++;
    const luck = rnd();
    d.set(...way(q, n)).normalize();
    // Along the skin, and then a little out of it.
    d.addScaledVector(n, -d.dot(n) * 0.85).normalize().addScaledVector(n, lift * (0.7 + rnd() * 0.6));
    d.x += (rnd() - 0.5) * 0.34; d.y += (rnd() - 0.5) * 0.34; d.z += (rnd() - 0.5) * 0.34;
    d.normalize();
    side.crossVectors(d, n).normalize().multiplyScalar(wide * (0.7 + rnd() * 0.6));
    const first = at.length / 3;
    for (const [t, w] of [[0, 0.8], [0.45, 1], [1, 0]] as const) {
      for (const s of w ? [-1, 1] : [0]) {
        p.set(...q).addScaledVector(n, -0.002).addScaledVector(d, size * t).addScaledVector(side, s * w);
        p.y -= size * fall * t * t;
        at.push(p.x, p.y, p.z);
        normal.push(n.x, n.y, n.z);
        tone(q, t, luck, out);
        tones.push(out.r, out.g, out.b);
      }
    }
    // Both sides of it are seen.
    for (const [a, b, c] of [[0, 1, 2], [2, 1, 3], [2, 3, 4]]) index.push(first + a, first + b, first + c, first + a, first + c, first + b);
  }
  const it = new BufferGeometry();
  it.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  it.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  it.setIndex(index);
  it.setAttribute('tone', new BufferAttribute(new Float32Array(tones), 3));
  return it;
}
