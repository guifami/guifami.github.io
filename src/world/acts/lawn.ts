import { BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardNodeMaterial, Sphere, Vector3 } from 'three/webgpu';
import { attribute, color, float, mix, positionGeometry, positionWorld, sin, smoothstep, transformNormalToView, varying, vec3 } from 'three/tsl';
import type { Air } from '../paint.ts';

type N = any;

/**
 * Grass, blade by blade. It is made here and not in the studio, because it would weigh a lot on the way, and because it
 * moves with the wind. `tall` says how high it is in each place, and nothing grows where that is zero.
 */
export function lawn(air: Air, [x0, x1]: readonly [number, number], [z0, z1]: readonly [number, number], count: number, tall: (x: number, z: number) => number): InstancedMesh[] {
  const luck = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  // One tuft: seven blades that lean away from the middle.
  const [at, index]: number[][] = [[], []];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + luck();
    const [cx, cz, r] = [Math.cos(a), Math.sin(a), 0.012 + luck() * 0.05];
    const [high, lean, w] = [0.65 + luck() * 0.5, 0.18 + luck() * 0.4, 0.0085];
    const first = at.length / 3;
    at.push(cx * r - cz * w, 0, cz * r + cx * w, cx * r + cz * w, 0, cz * r - cx * w);
    at.push(cx * (r + lean * 0.35) - cz * w * 0.8, high * 0.6, cz * (r + lean * 0.35) + cx * w * 0.8, cx * (r + lean * 0.35) + cz * w * 0.8, high * 0.6, cz * (r + lean * 0.35) - cx * w * 0.8);
    at.push(cx * (r + lean), high, cz * (r + lean));
    index.push(first, first + 1, first + 2, first + 2, first + 1, first + 3, first + 2, first + 3, first + 4);
  }
  const material = new MeshStandardNodeMaterial({ side: 2 });
  const place: N = attribute('place', 'vec4');
  const high: N = positionGeometry.y;
  const gust: N = sin(place.x.mul(1.3).add(place.y.mul(0.7)).add(air.time.mul(1.5))).mul(0.5).add(sin(place.x.mul(3.1).sub(air.time.mul(2.3)).add(place.w.mul(6))).mul(0.25));
  material.positionNode = vec3(
    place.x.add(positionGeometry.x.mul(mix(float(1), place.z.mul(7), smoothstep(0, 0.6, high)))).add(gust.mul(high).mul(high).mul(place.z).mul(0.32)),
    high.mul(place.z),
    place.y.add(positionGeometry.z.mul(mix(float(1), place.z.mul(7), smoothstep(0, 0.6, high)))),
  );
  // Lit as the ground on which it stands, so that it is one lawn and not many needles.
  material.normalNode = transformNormalToView(vec3(0, 1, 0)) as N;
  const patch: N = sin(positionWorld.x.mul(1.1).add(sin(positionWorld.z.mul(1.7)))).mul(0.5).add(0.5);
  const tint: N = mix(mix(color('#4F8A41'), color('#6FA84F'), patch), color('#B4D67C'), smoothstep(0.25, 1.05, varying(high)).mul((varying(place.w) as N).mul(0.55).add(0.35)));
  const shade: N = mix(float(0.5), float(1), smoothstep(0, 0.55, varying(high)));
  material.colorNode = tint.mul(shade);
  material.roughnessNode = float(0.9);
  material.emissiveNode = tint.mul(shade).mul(vec3(0.4, 0.47, 0.5));
  material.envMapIntensity = 0;

  // In pieces, so that only the ones in the picture are drawn.
  const pieces = 5;
  const wide = (x1 - x0) / pieces;
  return Array.from({ length: pieces }, (_, k) => {
    const rows: number[] = [];
    for (let i = 0; i < count / pieces; i++) {
      const [x, z] = [x0 + (k + luck()) * wide, z0 + luck() * (z1 - z0)];
      const h = tall(x, z) * (0.7 + luck() * 0.6);
      if (h > 0.01) rows.push(x, z, h, luck());
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(at.map((_v, i) => (i % 3 === 1 ? 1 : 0))), 3));
    g.setIndex(index);
    g.setAttribute('place', new InstancedBufferAttribute(new Float32Array(rows), 4));
    const mesh = new InstancedMesh(g, material, rows.length / 4);
    const still = new Matrix4();
    for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, still);
    mesh.boundingSphere = new Sphere(new Vector3(x0 + (k + 0.5) * wide, 0.1, (z0 + z1) / 2), Math.hypot(wide, z1 - z0) / 2 + 0.3);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData['later'] = true;
    return mesh;
  });
}
