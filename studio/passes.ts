/** Walks, runs, leaps and surfs with an instrument or a backpack on the back, and fails if arms, legs or head go into it. `node studio/passes.ts [who…]` */
import { Matrix4, Mesh, Object3D, Vector3 } from 'three';
import { raulDuo } from './cast/guests.ts';
import type { Person } from '../src/world/puppet.ts';
import { DUO, GUI, dressed } from './cast/wardrobe.ts';
import { leap, run, stand, surf, walk, wear } from '../src/world/puppet.ts';
const C = 0.012;
const each = (from: Object3D, into: Matrix4, f: (v: Vector3) => void) => from.traverse((n) => { const g = (n as Mesh).geometry; if (!g) return; const m = new Matrix4().multiplyMatrices(into, n.matrixWorld); const p = g.attributes['position']; const v = new Vector3(); for (let i = 0; i < p.count; i++) f(v.fromBufferAttribute(p as any, i).applyMatrix4(m)); });
let bad = 0;
const who: [string, Person][] = [
  ...([['gui-licao', DUO.licao.gui, 'violao'], ['rafa-licao', DUO.licao.rafa, 'violao'], ['gui-crianca', DUO.festival.gui, 'cort'], ['rafa-crianca', DUO.festival.rafa, 'strat'], ['gui-trabalho', GUI.lead, 'backpack'], ['gui-hoje', GUI.today, 'stingray']] as const).map(([name, recipe, kind]): [string, Person] => [name, dressed(name, recipe, kind)]),
  ...raulDuo().map((it): [string, Person] => [it.root.name, it]),
];
const only = process.argv.slice(2);
for (const [name, it] of who.filter(([name]) => !only.length || only.includes(name))) {
  const inst = (it.spine.getObjectByName('behind') ?? it.spine).children.find((c) => c.userData['pins'] || c.userData['load'])!;
  const b = it.build; const flat = () => 0;
  const rows: [string, any][] = [['parado', stand(b, 0, flat)]];
  for (let i = 0; i < 12; i++) rows.push([`anda ${i}`, walk(b, i / 12, flat, 1)], [`aperta ${i}`, walk(b, i / 12, flat, 1, 1)], [`corre ${i}`, run(b, i / 12, flat, 1)]);
  for (let i = 0; i <= 8; i++) rows.push([`salta ${i}`, leap(b, i / 8)]);
  // Nobody surfs with a violão: it stays at the stand, long before the cables.
  if (!name.endsWith('-licao')) for (const t of [-0.5, 0, 0.5]) rows.push([`surfa ${t}`, surf(b, t, 0.5)]);
  // the instrument as heights: front and back for each square
  it.root.updateMatrixWorld(true);
  const lo = new Map<string, number>(); const hi = new Map<string, number>();
  each(inst, inst.matrixWorld.clone().invert(), (v) => { const k = `${Math.round(v.x / C)},${Math.round(v.y / C)}`; lo.set(k, Math.min(lo.get(k) ?? 9, v.z)); hi.set(k, Math.max(hi.get(k) ?? -9, v.z)); });
  const worst: Record<string, [number, string]> = {};
  for (const [pose, row] of rows) {
    wear(it, row); it.root.updateMatrixWorld(true);
    const inv = inst.matrixWorld.clone().invert();
    for (const [part, node] of [['braço d', it.arms[1].top], ['braço e', it.arms[0].top], ['perna', it.legs[0].top], ['perna2', it.legs[1].top], ['cabeça', it.neck]] as const) {
      let deep = 0;
      each(node, inv, (v) => { const k = `${Math.round(v.x / C)},${Math.round(v.y / C)}`; const a = lo.get(k); if (a === undefined) return; deep = Math.max(deep, Math.min(v.z - a, hi.get(k)! - v.z) * inst.scale.x); });
      const key = `${part} ${pose.split(' ')[0]}`;
      if (deep > (worst[key]?.[0] ?? 0.002)) worst[key] = [+deep.toFixed(4), pose];
    }
  }
  bad += Object.keys(worst).length;
  console.log(name, Object.keys(worst).length ? worst : `livre em ${rows.length} poses`);
}
if (bad) process.exitCode = 1;
