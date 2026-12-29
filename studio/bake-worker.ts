import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { parentPort, workerData } from 'node:worker_threads';
import type { BakeJob } from './bake.ts';

const job = workerData as BakeJob;
const geometry = new BufferGeometry();
geometry.setAttribute('position', new BufferAttribute(job.position, 3));
geometry.setIndex(new BufferAttribute(job.index, 1));
const bvh = MeshBVH.deserialize(job.bvh as any, geometry, { setIndex: true });
const index = geometry.index!.array;
const { position, normal, tone, glow, direct, bounce, result } = job;

const ray = new Ray();
const [N, T, B, P, D] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];

const linear = (hex: string, power: number): [number, number, number] =>
  [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * power;
  }) as [number, number, number];

const lamps = job.lamps.map((lamp) => ({ ...lamp, rgb: linear(lamp.color, lamp.power) }));
const key = { dir: new Vector3(...job.key.from).sub(new Vector3(...job.key.to)).normalize(), rgb: linear(job.key.color, job.key.power) };
const sky = { top: linear(job.sky.top, job.sky.power), horizon: linear(job.sky.horizon, job.sky.power), ground: linear(job.sky.ground, job.sky.power) };

const halton = (i: number, b: number) => {
  let [f, r] = [1, 0];
  for (; i > 0; i = Math.floor(i / b)) r += (f /= b) * (i % b);
  return r;
};
const COS = Array.from({ length: 512 }, (_, i) => {
  const [u, v] = [halton(i + 1, 2), halton(i + 1, 3) * Math.PI * 2];
  const r = Math.sqrt(u);
  return [r * Math.cos(v), r * Math.sin(v), Math.sqrt(1 - u)];
});
const BALL = Array.from({ length: 384 }, (_, i) => {
  const z = 1 - 2 * ((i + 0.5) / 384);
  const a = i * 2.399963;
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(a), r * Math.sin(a), z];
});

function frame(): void {
  const s = N.z >= 0 ? 1 : -1;
  const a = -1 / (s + N.z);
  const b = N.x * N.y * a;
  T.set(1 + s * N.x * N.x * a, s * b, -s * N.x);
  B.set(b, s + N.y * N.y * a, -N.y);
}

function blocked(far: number): boolean {
  ray.origin.copy(P);
  ray.direction.copy(D);
  return bvh.raycastFirst(ray, DoubleSide, 0, far) !== null;
}

/** Light that comes from `D` into `P`, reading what the last pass left on the walls. */
function incoming(second: boolean, out: number[]): void {
  ray.origin.copy(P);
  ray.direction.copy(D);
  const hit = bvh.raycastFirst(ray, DoubleSide);
  if (!hit) {
    const t = D.y;
    const [a, b, k] = t > 0 ? [sky.horizon, sky.top, Math.sqrt(t)] : [sky.horizon, sky.ground, Math.min(1, -t * 4)];
    for (let c = 0; c < 3; c++) out[c] = a[c] + (b[c] - a[c]) * k;
    return;
  }
  const f = hit.faceIndex! * 3;
  const [i, j, k] = [index[f], index[f + 1], index[f + 2]];
  const n = hit.face!.normal;
  if (n.x * D.x + n.y * D.y + n.z * D.z > 0) {
    out[0] = out[1] = out[2] = 0;
    return;
  }
  // Weights of the three corners.
  const q = hit.point;
  const [ax, ay, az] = [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]];
  const [e1x, e1y, e1z] = [position[j * 3] - ax, position[j * 3 + 1] - ay, position[j * 3 + 2] - az];
  const [e2x, e2y, e2z] = [position[k * 3] - ax, position[k * 3 + 1] - ay, position[k * 3 + 2] - az];
  const [px, py, pz] = [q.x - ax, q.y - ay, q.z - az];
  const d11 = e1x * e1x + e1y * e1y + e1z * e1z;
  const d12 = e1x * e2x + e1y * e2y + e1z * e2z;
  const d22 = e2x * e2x + e2y * e2y + e2z * e2z;
  const dp1 = px * e1x + py * e1y + pz * e1z;
  const dp2 = px * e2x + py * e2y + pz * e2z;
  const det = d11 * d22 - d12 * d12 || 1e-12;
  const u = (d22 * dp1 - d12 * dp2) / det;
  const v = (d11 * dp2 - d12 * dp1) / det;
  const w = 1 - u - v;
  for (let c = 0; c < 3; c++) {
    let light = direct[i * 3 + c] * w + direct[j * 3 + c] * u + direct[k * 3 + c] * v;
    if (second) light += bounce[i * 3 + c] * w + bounce[j * 3 + c] * u + bounce[k * 3 + c] * v;
    out[c] = Math.min(3, Math.max(0, light) * tone[i * 3 + c] + glow[i * 3 + c]);
  }
}

function fromLamps(out: number[], samples: number, facing = true): void {
  for (const lamp of lamps) {
    let [seen, reach] = [0, 0];
    for (let s = 0; s < samples; s++) {
      const o = BALL[(s * 37) % BALL.length];
      const k = samples > 1 ? lamp.radius : 0;
      D.set(lamp.at[0] + o[0] * k - P.x, lamp.at[1] + o[1] * k - P.y, lamp.at[2] + o[2] * k - P.z);
      const len = D.length();
      D.divideScalar(len);
      const cos = facing ? D.dot(N) : 1;
      if (cos <= 0) continue;
      reach = cos / Math.max(len * len, 0.05);
      if (!blocked(Math.max(0.01, len - lamp.radius * 1.3 - 0.05))) seen += reach;
    }
    for (let c = 0; c < 3; c++) out[c] += (lamp.rgb[c] * seen) / samples;
  }
}

const light = [0, 0, 0];
function work(pass: string, from: number, to: number): void {
  if (pass === 'probes') {
    for (let p = from; p < to; p++) {
      const at = [job.probes![p * 3], job.probes![p * 3 + 1], job.probes![p * 3 + 2]];
      const sum = new Float64Array(18);
      const weight = new Float64Array(6);
      P.set(at[0], at[1], at[2]);
      for (const [x, y, z] of BALL) {
        D.set(x, y, z);
        incoming(true, light);
        [x, -x, y, -y, z, -z].forEach((cos, side) => {
          if (cos <= 0) return;
          weight[side] += cos;
          for (let c = 0; c < 3; c++) sum[side * 3 + c] += light[c] * cos;
        });
      }
      for (let side = 0; side < 6; side++) for (let c = 0; c < 3; c++) sum[side * 3 + c] /= weight[side];
      for (const lamp of lamps) {
        D.set(lamp.at[0] - at[0], lamp.at[1] - at[1], lamp.at[2] - at[2]);
        const len = D.length();
        D.divideScalar(len);
        if (blocked(Math.max(0.01, len - lamp.radius * 1.3 - 0.05))) continue;
        [D.x, -D.x, D.y, -D.y, D.z, -D.z].forEach((cos, side) => {
          if (cos > 0) for (let c = 0; c < 3; c++) sum[side * 3 + c] += (lamp.rgb[c] * cos) / (len * len);
        });
      }
      for (let i = 0; i < 18; i++) job.probeLight![p * 18 + i] = sum[i];
    }
    return;
  }
  for (let v = from; v < to; v++) {
    N.set(normal[v * 3], normal[v * 3 + 1], normal[v * 3 + 2]);
    P.set(position[v * 3], position[v * 3 + 1], position[v * 3 + 2]).addScaledVector(N, 0.006);
    if (pass === 'direct') {
      const sum = [0, 0, 0];
      fromLamps(sum, 14);
      for (let c = 0; c < 3; c++) result[v * 3 + c] = sum[c];
      const cos = N.dot(key.dir);
      if (cos > 0) {
        D.copy(key.dir);
        if (!blocked(Infinity)) for (let c = 0; c < 3; c++) sum[c] += key.rgb[c] * cos;
      }
      for (let c = 0; c < 3; c++) direct[v * 3 + c] = sum[c];
      continue;
    }
    frame();
    const second = pass === 'second';
    const rays = second ? job.rays : Math.ceil(job.rays / 3);
    const sum = [0, 0, 0];
    for (let r = 0; r < rays; r++) {
      const [x, y, z] = COS[r];
      D.set(T.x * x + B.x * y + N.x * z, T.y * x + B.y * y + N.y * z, T.z * x + B.z * y + N.z * z);
      incoming(second, light);
      for (let c = 0; c < 3; c++) sum[c] += light[c];
    }
    const out = second ? result : bounce;
    for (let c = 0; c < 3; c++) {
      const g = sum[c] / rays;
      if (second) out[v * 3 + c] += g;
      else out[v * 3 + c] = g;
    }
  }
}

parentPort!.on('message', ({ pass, from, to }) => {
  work(pass, from, to);
  parentPort!.postMessage('done');
});
parentPort!.postMessage('ready');
