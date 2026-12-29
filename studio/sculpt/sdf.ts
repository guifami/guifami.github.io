import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';

/** Distance from a point to a surface: negative inside. Everything soft in this world is made of these. */
export type Sdf = (x: number, y: number, z: number) => number;
export type P3 = readonly [number, number, number];

const { min, max, abs, sqrt, hypot } = Math;

export const sphere =
  ([cx, cy, cz]: P3, r: number): Sdf =>
  (x, y, z) =>
    hypot(x - cx, y - cy, z - cz) - r;

export const ellipsoid =
  ([cx, cy, cz]: P3, [rx, ry, rz]: P3): Sdf =>
  (x, y, z) => {
    const [px, py, pz] = [x - cx, y - cy, z - cz];
    const k0 = hypot(px / rx, py / ry, pz / rz);
    const k1 = hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
    return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };

/** A stick with a different radius at each end. */
export const stick = ([ax, ay, az]: P3, [bx, by, bz]: P3, ra: number, rb = ra): Sdf => {
  const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
  const len2 = dx * dx + dy * dy + dz * dz || 1e-9;
  return (x, y, z) => {
    const [px, py, pz] = [x - ax, y - ay, z - az];
    const t = max(0, min(1, (px * dx + py * dy + pz * dz) / len2));
    return hypot(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t);
  };
};

export const box =
  ([cx, cy, cz]: P3, [hx, hy, hz]: P3, r = 0.02): Sdf =>
  (x, y, z) => {
    const qx = abs(x - cx) - hx + r;
    const qy = abs(y - cy) - hy + r;
    const qz = abs(z - cz) - hz + r;
    return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
  };

/** A ring lying on the XZ plane. */
export const ring =
  ([cx, cy, cz]: P3, R: number, r: number, squash = 1): Sdf =>
  (x, y, z) =>
    hypot(hypot(x - cx, (z - cz) / squash) - R, y - cy) - r;

export const above =
  (h: number): Sdf =>
  (_x, y) =>
    h - y;
export const below =
  (h: number): Sdf =>
  (_x, y) =>
    y - h;

export const join =
  (...parts: Sdf[]): Sdf =>
  (x, y, z) => {
    let d = Infinity;
    for (const part of parts) d = min(d, part(x, y, z));
    return d;
  };

/** Joins like clay pressed with a thumb: `k` is how wide the seam gets. */
export const melt =
  (k: number, ...parts: Sdf[]): Sdf =>
  (x, y, z) => {
    let d = parts[0](x, y, z);
    for (let i = 1; i < parts.length; i++) {
      const e = parts[i](x, y, z);
      const h = max(k - abs(d - e), 0) / k;
      d = min(d, e) - h * h * k * 0.25;
    }
    return d;
  };

export const carve =
  (k: number, body: Sdf, ...holes: Sdf[]): Sdf =>
  (x, y, z) => {
    let d = body(x, y, z);
    for (const hole of holes) {
      const e = -hole(x, y, z);
      const h = max(k - abs(d - e), 0) / k;
      d = max(d, e) + h * h * k * 0.25;
    }
    return d;
  };

export const common = (k: number, a: Sdf, b: Sdf): Sdf => carve(k, a, (x, y, z) => -b(x, y, z));

export const inflate =
  (part: Sdf, by: number): Sdf =>
  (x, y, z) =>
    part(x, y, z) - by;

export const mirror =
  (part: Sdf): Sdf =>
  (x, y, z) =>
    min(part(x, y, z), part(-x, y, z));

export const moved = (part: Sdf, matrix: Matrix4): Sdf => {
  const e = matrix.clone().invert().elements;
  return (x, y, z) =>
    part(
      e[0] * x + e[4] * y + e[8] * z + e[12],
      e[1] * x + e[5] * y + e[9] * z + e[13],
      e[2] * x + e[6] * y + e[10] * z + e[14],
    );
};

/** Pushes the surface in and out, for folds and dents. */
export const dented =
  (part: Sdf, by: Sdf): Sdf =>
  (x, y, z) =>
    part(x, y, z) + by(x, y, z);

export interface Bounds {
  from: P3;
  to: P3;
}

/** Turns a distance into a smooth mesh (naive surface nets), skipping the empty air. */
let coarse = 1;
/** Bigger cells make lighter figures. The page needs fewer points than a poster. */
export const setCoarse = (k: number): void => void (coarse = k);

export function mesh(sdf: Sdf, { from, to }: Bounds, size: number): BufferGeometry {
  const cell = size * coarse;
  const n = [0, 1, 2].map((i) => Math.ceil((to[i] - from[i]) / cell) + 1);
  const [nx, ny, nz] = n;
  const values = new Float32Array(nx * ny * nz).fill(1e3);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const B = 4;
  const reach = B * cell * sqrt(3) * 0.5 * 1.6 + cell;
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const mid = sdf(
          from[0] + (i + B / 2) * cell,
          from[1] + (j + B / 2) * cell,
          from[2] + (k + B / 2) * cell,
        );
        const far = abs(mid) > reach;
        for (let c = k; c < min(k + B, nz); c++)
          for (let b = j; b < min(j + B, ny); b++)
            for (let a = i; a < min(i + B, nx); a++)
              values[at(a, b, c)] = far
                ? mid
                : sdf(from[0] + a * cell, from[1] + b * cell, from[2] + c * cell);
      }
  const index = new Int32Array(nx * ny * nz).fill(-1);
  const points: number[] = [];
  const corner = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          corner[c] = values[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
          if (corner[c] < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let [sx, sy, sz, count] = [0, 0, 0, 0];
        for (let c = 0; c < 8; c++)
          for (const bit of [1, 2, 4]) {
            const d = c | bit;
            if (d === c || corner[c] < 0 === corner[d] < 0) continue;
            const t = corner[c] / (corner[c] - corner[d]);
            sx += (c & 1) + (bit === 1 ? t : 0);
            sy += ((c >> 1) & 1) + (bit === 2 ? t : 0);
            sz += (c >> 2) + (bit === 4 ? t : 0);
            count++;
          }
        index[at(i, j, k)] = points.length / 3;
        points.push(
          from[0] + (i + sx / count) * cell,
          from[1] + (j + sy / count) * cell,
          from[2] + (k + sz / count) * cell,
        );
      }
  const faces: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) faces.push(a, c, b, a, d, c);
    else faces.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const here = values[at(i, j, k)] < 0;
        if (here !== values[at(i + 1, j, k)] < 0)
          quad(index[at(i, j - 1, k - 1)], index[at(i, j, k - 1)], index[at(i, j, k)], index[at(i, j - 1, k)], !here);
        if (here !== values[at(i, j + 1, k)] < 0)
          quad(index[at(i - 1, j, k - 1)], index[at(i - 1, j, k)], index[at(i, j, k)], index[at(i, j, k - 1)], !here);
        if (here !== values[at(i, j, k + 1)] < 0)
          quad(index[at(i - 1, j - 1, k)], index[at(i, j - 1, k)], index[at(i, j, k)], index[at(i - 1, j, k)], !here);
      }
  // One Newton step puts each point exactly on the surface, and the slope there is the normal.
  const normals = new Float32Array(points.length);
  const h = cell * 0.35;
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = [points[i], points[i + 1], points[i + 2]];
    const gx = sdf(x + h, y, z) - sdf(x - h, y, z);
    const gy = sdf(x, y + h, z) - sdf(x, y - h, z);
    const gz = sdf(x, y, z + h) - sdf(x, y, z - h);
    const len = hypot(gx, gy, gz) || 1;
    const push = max(-cell * 0.4, min(cell * 0.4, sdf(x, y, z)));
    points[i] -= (gx / len) * push;
    points[i + 1] -= (gy / len) * push;
    points[i + 2] -= (gz / len) * push;
    normals[i] = gx / len;
    normals[i + 1] = gy / len;
    normals[i + 2] = gz / len;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setIndex(faces);
  geometry.userData.sculpted = true;
  return geometry;
}

/** Walks from the front of a shape until it touches the surface. Used to rest eyes and brows on a face. */
export function touch(sdf: Sdf, x: number, y: number, from = 2): number {
  let z = from;
  for (let i = 0; i < 80; i++) {
    const d = sdf(x, y, z);
    if (d < 1e-4) break;
    z -= d * 0.8;
  }
  return z;
}

export function slope(sdf: Sdf, x: number, y: number, z: number, h = 0.01): Vector3 {
  return new Vector3(
    sdf(x + h, y, z) - sdf(x - h, y, z),
    sdf(x, y + h, z) - sdf(x, y - h, z),
    sdf(x, y, z + h) - sdf(x, y, z - h),
  ).normalize();
}
