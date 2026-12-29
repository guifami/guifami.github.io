import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import { BufferAttribute, BufferGeometry } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { Key, Lamp, SceneInfo } from '../src/world/look.ts';

export interface BakeJob {
  position: Float32Array; normal: Float32Array; index: Uint32Array; tone: Float32Array; glow: Float32Array;
  direct: Float32Array; bounce: Float32Array; result: Float32Array; bvh: unknown;
  lamps: Lamp[]; key: Key; sky: SceneInfo['sky']; rays: number;
  probes?: Float32Array; probeLight?: Float32Array;
}

const shared = (n: number) => new Float32Array(new SharedArrayBuffer(n * 4));
const share = (a: ArrayLike<number>) => { const s = shared(a.length); s.set(a); return s; };

/**
 * Writes on each point of the scenery how much light gets there: the lamps, and what bounces off the
 * walls, twice. The key light is left out, because the page calculates it live, with shadows.
 */
export async function bake(
  mesh: { position: Float32Array; normal: Float32Array; index: Uint32Array; tone: Float32Array; glow: Float32Array },
  info: SceneInfo, lamps: Lamp[], probes: Float32Array, rays: number,
): Promise<{ light: Float32Array; probeLight: Float32Array }> {
  const geometry = new BufferGeometry();
  const position = share(mesh.position);
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setIndex(new BufferAttribute(mesh.index, 1));
  const bvh = new MeshBVH(geometry, { useSharedArrayBuffer: true, targetLeafSize: 6 } as any);
  const n = position.length;
  const job: BakeJob = {
    position, normal: share(mesh.normal), index: geometry.index!.array as Uint32Array, tone: share(mesh.tone), glow: share(mesh.glow),
    direct: shared(n), bounce: shared(n), result: shared(n), bvh: MeshBVH.serialize(bvh, { cloneBuffers: false } as any),
    lamps, key: info.key, sky: info.sky, rays, probes: share(probes), probeLight: shared((probes.length / 3) * 18),
  };
  const crew = Array.from({ length: Math.max(2, availableParallelism() - 2) }, () => new Worker(new URL('./bake-worker.ts', import.meta.url), { workerData: job }));
  await Promise.all(crew.map((w) => new Promise((ok, no) => { w.once('message', ok); w.once('error', no); })));
  for (const pass of ['direct', 'first', 'second', 'probes']) {
    const total = pass === 'probes' ? probes.length / 3 : n / 3;
    const step = pass === 'probes' ? 4 : 1500;
    let next = 0;
    await Promise.all(crew.map((w) => new Promise<void>((ok, no) => {
      const more = () => {
        if (next >= total) { w.off('message', more); return ok(); }
        w.postMessage({ pass, from: next, to: Math.min(total, next + step) });
        next += step;
      };
      w.on('message', more);
      w.once('error', no);
      more();
    })));
  }
  await Promise.all(crew.map((w) => w.terminate()));
  return { light: new Float32Array(job.result), probeLight: new Float32Array(job.probeLight!) };
}
