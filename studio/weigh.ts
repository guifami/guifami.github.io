// node studio/weigh.ts <set>: which shapes have more points.
import { Mesh } from 'three';
import type { Set3D } from './build.ts';
const set: Set3D = (await import(`./scenes/${process.argv[2]}.ts`)).default();
const by = new Map<string, [number, number]>();
set.world.traverse((it) => {
  if (!(it instanceof Mesh)) return;
  const n = it.geometry.attributes.position.count;
  it.geometry.computeBoundingBox();
  const b = it.geometry.boundingBox!;
  const key = `${it.userData.look?.color} ${[b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].map((v) => v.toFixed(1)).join('x')} (${n})`;
  const at = by.get(key) ?? [0, 0];
  by.set(key, [at[0] + n, at[1] + 1]);
});
const all = [...by].sort((a, b) => b[1][0] - a[1][0]);
console.log('total', all.reduce((s, [, v]) => s + v[0], 0));
for (const [k, [n, c]] of all.slice(0, 26)) console.log(n, `${c}×`, k);
