import { BufferAttribute, BufferGeometry, Color, Mesh, MeshStandardNodeMaterial } from 'three/webgpu';
import { attribute, color, cos, float, sin, uniform, varying, vec3 } from 'three/tsl';
import { JOURNEY, LIFT, PLATE } from '../../app/domain/journey.ts';
import { type SceneInfo, type Shot, mixInfo } from '../look.ts';
import type { Air } from '../paint.ts';
import { PART, type Row, cheer, mixRows } from '../puppet.ts';
import type { Act, LiveSet, Rig } from '../world.ts';
import { lerp, ramp, side, travel, window } from './common.ts';

type N = any;
const { track } = JOURNEY.find((s) => s.id === 'teatro')!;

/** What they go through on the way up, in metres over the stage: the loft of the painted scenery, the roof, the open air, and the floor of the television. */
export const LEVELS = { loft: 7.6, roof: 12.2, air: 13, studio: 19.3 } as const;
const DUSK: Partial<SceneInfo> = {
  key: { from: [-6, 8, 8], to: [0, 0.7, -1.4], color: '#FFC79A', power: 1.15, reach: 8, soft: 3 },
  rim: { from: [0.6, 0.5, -0.9], color: '#8FB4FF', power: 2.4 },
  sky: { top: '#1B2A66', horizon: '#F08A4E', ground: '#3A2A4A', power: 0.5 },
  fog: { color: '#7A4A6A', from: 26, to: 70 },
  exposure: 1.02,
};

/** Both look to where they are going, and lift their arms when the roof opens. */
function up(r: Row, rig: Rig, look: number, joy: number): Row {
  const s = (joy > 0 ? cheer(r, rig.person.build, joy) : r.slice()) as Row;
  s[PART.NECK * 3] -= 0.42 * look;
  s[PART.SPINE * 3] -= 0.1 * look;
  return mixRows(r, s, 1);
}

export const teatro: Act = {
  length: track.length,
  light: ({ x }, info) => mixInfo(info, DUSK, window(track.at(x).y, LEVELS.roof + 0.4, LEVELS.studio - 0.6, 1.4)),
  camera({ x, tall }) {
    const { y } = track.at(x);
    // It goes up with them. On the way it stays a little behind, and looks to what is coming.
    const way = window(y, 2.6, LIFT.high - 3, 2.4);
    const shot = side(Math.min(x, LIFT.x), y, tall, { fov: lerp(31, 36, way), height: lerp(1.6, 1.55, ramp(y, 0, 3)) });
    return { ...shot, at: [shot.at[0], shot.at[1] - 0.9 * way, shot.at[2] + 0.5 * way], look: [shot.look[0], shot.look[1] + 0.75 * way, shot.look[2]] } as Shot;
  },
  dress(set, air, fine) {
    set.loose['spring'] = spring(set, air, fine);
  },
  play(set, m) {
    const { x, pulse } = m;
    const { y } = track.at(x);
    const [thanks, stop] = [window(x, 9.2, 11.2, 0.5), ramp(x, LIFT.from - 0.05, LIFT.from + 0.5)];
    const joy = window(y, LEVELS.roof - 1.2, LEVELS.studio - 2.4, 0.9) * 0.9;
    const look = ramp(y, 0.1, 1.6) * (1 - ramp(y, LIFT.high - 1.6, LIFT.high - 0.2));
    const still = { ...m, rest: Math.max(m.rest, stop) };
    const flat = () => 0;
    const [gui, rafa] = [set.rig('gui-festival'), set.rig('rafa-festival')];
    const place = Math.min(x, LIFT.x);
    travel(gui, track, place, still, { z: 0.08, floor: flat, then: (r, rig) => up(r, rig, look, Math.max(thanks, joy)) });
    travel(rafa, track, place - 1.05, still, { z: lerp(-0.62, -0.42, stop), floor: flat, shift: 0.31, then: (r, rig) => up(r, rig, look, Math.max(thanks, joy)) });
    // On the plate they open a little to who is looking.
    for (const [rig, turn] of [[gui, 0.52], [rafa, 0.72]] as const) { rig.root.position.y = y; rig.root.rotation.y = lerp(rig.root.rotation.y, turn, stop * (1 - ramp(y, LIFT.high - 1.2, LIFT.high - 0.05))); }
    // At the top it is the one of the television that stays there.
    const plate = set.rig('plataforma');
    plate.visible = x < track.length;
    plate.root.position.set(PLATE.middle[0], y, PLATE.middle[1]);
    set.loose['spring'].value = Math.max(0.12, y - 0.16 + 0.42) + Math.sin(pulse.time * 6) * 0.004;
  },
};

/** What pushes the plate: the cable of the guitar, coiled like the old ones, that lets go. */
function spring(set: LiveSet, air: Air, fine: boolean): N {
  const long = uniform(0.2);
  const [turns, around, sides] = [24, fine ? 36 : 30, 8];
  const n = turns * around;
  const [spot, index]: number[][] = [[], []];
  for (let i = 0; i <= n; i++) for (let s = 0; s < sides; s++) {
    spot.push(i / n, (s / sides) * Math.PI * 2, 0);
    if (i < n) { const [q, t] = [i * sides + s, i * sides + ((s + 1) % sides)]; index.push(q, t, q + sides, t, t + sides, q + sides); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(spot), 3));
  g.setAttribute('spot', new BufferAttribute(new Float32Array(spot), 3));
  g.setIndex(index);
  const it = new MeshStandardNodeMaterial();
  const at: N = attribute('spot', 'vec3');
  const turn: N = at.x.mul(Math.PI * 2 * turns);
  const out: N = vec3(cos(turn), 0, sin(turn));
  const normal: N = out.mul(cos(at.y)).add(vec3(0, sin(at.y), 0));
  const [cx, cz] = PLATE.middle;
  it.positionNode = vec3(cx, -0.42, cz).add(out.mul(0.86)).add(vec3(0, at.x.mul(long), 0)).add(normal.mul(0.062));
  const run: N = varying(sin(at.x.mul(34).sub(air.time.mul(7))).mul(0.5).add(0.5).pow(6));
  it.colorNode = color(new Color('#FFD21A'));
  it.roughnessNode = float(0.36);
  it.emissiveNode = color(new Color('#FFB21A')).mul(run.mul(0.9).add(0.16)).mul(varying(normal.y.mul(0.3).add(0.8)));
  const mesh = new Mesh(g, it);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  set.extra.add(mesh);
  return long;
}
