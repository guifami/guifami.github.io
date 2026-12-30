import { Mesh, MeshBasicNodeMaterial, PlaneGeometry } from 'three/webgpu';
import { abs, cameraPosition, color, dot, exp, float, max, mix, normalize, positionGeometry, positionWorld, pow, saturate, smoothstep, step, uniform, vec2, vec3 } from 'three/tsl';
import { SCREENS, SCREEN_FLOOR as F } from '../../app/domain/journey.ts';
import { nudge, plays } from '../puppet.ts';
import type { LiveSet, Moment } from '../world.ts';
import { GIGS, singing } from './gigs.ts';

type N = any;
type At = readonly [x: number, y: number];
const [A, B] = SCREENS.raul;
const X = (A + B) / 2;

/** The stage of the Raul Gil, after the picture. The studio builds it, and this file makes its people play and its floor shine. */
export const RAUL = {
  x: X,
  /** Distance of the backdrop. */
  deep: -3.28,
  /** The lines of violet light, from the middle of the floor: a roof, that on both sides goes on to the walls. */
  lines: [
    [[-0.3, 3.52], [-2.3, 1.62]], [[-2.3, 1.62], [-4.2, 1.62]],
    [[-0.3, 3.52], [2.55, 1.62]], [[2.55, 1.62], [4.2, 3.3]], [[2.55, 1.62], [4.2, 0.55]],
  ] as readonly (readonly [At, At])[],
  /** The blue and purple house under the roof. */
  house: [[-0.3, 3.2], [-1.86, 1.71], [-1.86, 0.5], [1.98, 0.5], [1.98, 1.7]] as readonly At[],
  /** Where the four of the band stand: across, and in depth. */
  band: [[-1.98, -1.35, 0.16], [-0.62, -1.62, 0.08], [0.5, -1.66, -0.04], [2.12, -1.35, -0.2]],
} as const;
export function playRaul(set: LiveSet, m: Moment): void {
  const { x } = m;
  const { tick } = m.pulse;
  const beat = tick / 4;
  const names = ['banda-baixo', 'banda-guitarra', 'banda-pandeiro', 'banda-voz'];
  const seen = x > A - 9 && x < B + 9;
  names.forEach((name, i) => {
    const rig = set.rigs.get(name);
    if (!rig) return;
    rig.visible = seen;
    if (!seen) return;
    rig.reset();
    const [dx, z, turn] = RAUL.band[i];
    rig.root.position.set(X + dx, F, z);
    rig.root.rotation.set(0, turn, 0);
    // They shake their heads together, as such bands do.
    const own = i * 0.5;
    rig.get('neck').rotation.z += Math.sin(beat * Math.PI + own) * 0.075;
    rig.get('neck').rotation.x += Math.cos(beat * Math.PI * 2 + own) * 0.03;
    rig.get('spine').rotation.z += Math.sin(beat * Math.PI + own) * 0.028;
    rig.get('spine').rotation.y += Math.sin(beat * Math.PI * 0.5 + own) * 0.05;
    // The one of the bass is left-handed, and that hand holds the microphone.
    if (i < 2) plays(rig.person, tick, 1, { busy: !i, side: i ? 1 : -1, shift: i * 0.4 });
    if (i === 2) {
      // The tambourine shakes twice in each beat, and meets the open hand on the second one.
      const shake = Math.sin(tick * Math.PI);
      const meet = Math.max(0, Math.sin(beat * Math.PI * 2 - 1));
      nudge(rig.person, 1, [0.014 * shake, 0.006 * Math.cos(tick * Math.PI * 2), 0], [0, 0, 0.13 * shake]);
      nudge(rig.person, 0, [0.085 * (1 - meet), -0.02 * (1 - meet), 0.02 * (1 - meet)], [0, 0.25 * (1 - meet), 0]);
    }
  });

  if (set.loose['song']) set.loose['song'].value = singing('raul', x);
}

/** The floor of the picture shines like a table of glass: the light and the people are seen again in it. */
export function polish(set: LiveSet, fine: boolean): void {
  if (!fine) return;
  const song = (set.loose['song'] = uniform(0));
  const it = new Mesh(new PlaneGeometry(B - A - 1.2, 4.72).rotateX(-Math.PI / 2).translate(X, F + 0.012, -0.94), new MeshBasicNodeMaterial({ transparent: true, depthWrite: false }));
  const here: N = positionGeometry;
  const eye: N = (cameraPosition as N).sub(positionWorld);
  const out: N = normalize(eye).mul(vec3(-1, 1, -1));
  /** Where the ray that comes back from the floor meets a plane: across, up, and how far it went. */
  const meets = (z: number): { x: N; y: N; far: N } => { const t: N = float(z).sub(here.z).div(out.z); return { x: here.x.add(out.x.mul(t)).sub(X), y: out.y.mul(t), far: max(t, 0) }; };
  const wall = meets(RAUL.deep);
  const soft: N = wall.far.mul(0.055).add(0.03);
  const segment = ([ax, ay]: At, [bx, by]: At): N => {
    const [dx, dy] = [bx - ax, by - ay];
    const p: N = (vec2 as N)(wall.x.sub(ax), wall.y.sub(ay));
    const t: N = saturate(p.x.mul(dx).add(p.y.mul(dy)).div(dx * dx + dy * dy));
    return (vec2 as N)(p.x.sub(t.mul(dx)), p.y.sub(t.mul(dy))).length();
  };
  // The house is what is on the inner side of its five walls.
  let inside: N = float(1);
  RAUL.house.forEach(([ax, ay], i) => {
    const [bx, by] = RAUL.house[(i + 1) % RAUL.house.length];
    const long = Math.hypot(bx - ax, by - ay);
    const d: N = wall.x.sub(ax).mul(-(by - ay) / long).add(wall.y.sub(ay).mul((bx - ax) / long));
    inside = inside.mul(smoothstep(soft.negate(), soft, d));
  });
  const paint: N = mix(mix(color('#8A1F9A'), color('#4A2BA8'), smoothstep(0.5, 1.7, wall.y)), color('#1F63B4'), smoothstep(1.5, 3, wall.y));
  let glass: N = mix((color as N)('#9C9CB4').mul(0.5), paint.mul(1.1), inside);
  for (const [a, b] of RAUL.lines) { const d: N = segment(a, b); glass = glass.add((color as N)('#8B2BFF').mul(exp(d.div(soft.add(0.05)).pow(2).negate()).mul(1.3))); }
  // The people, as they are seen in a polished floor: soft, and standing on their own feet.
  const person = (dx: number, z: number, tall: number, cloth: string, legs: string, on: N): void => {
    const p = meets(z);
    const s: N = p.far.mul(0.05).add(0.025);
    const wide: N = mix(float(0.2), float(0.29), smoothstep(tall * 0.62, tall * 0.7, p.y));
    const body: N = smoothstep(wide.add(s), wide.sub(s), abs(p.x.sub(dx))).mul(smoothstep(tall + 0.1, tall - 0.1, p.y)).mul(step(0, p.y)).mul(step(z, here.z)).mul(on);
    const tone: N = mix(mix(color('#101014'), color(legs), smoothstep(0.1, 0.2, p.y)), mix(color(cloth), color('#E0A98A'), smoothstep(tall * 0.62, tall * 0.7, p.y)), smoothstep(tall * 0.36, tall * 0.42, p.y));
    glass = mix(glass, tone.mul(0.62), body);
  };
  for (const [dx, z] of RAUL.band) person(dx, z, 1.62, '#A9ACB3', '#A9ACB3', float(1));
  person(GIGS.raul.gui.x - X, GIGS.raul.gui.z, 1.26, '#D4182B', '#8FB3D3', song);
  person(GIGS.raul.rafa.x - X, GIGS.raul.rafa.z, 1.26, '#B9C2CB', '#8FB3D3', song);
  const facing: N = saturate(dot(normalize(eye), vec3(0, 1, 0)));
  const strong: N = float(0.42).add(pow(float(1).sub(facing), 4).mul(0.45));
  const near: N = exp(wall.far.mul(-0.05));
  const material = it.material as MeshBasicNodeMaterial;
  material.colorNode = glass;
  material.opacityNode = strong.mul(near).mul(smoothstep(0, 0.35, abs(here.x.sub(X)).sub((B - A - 1.2) / 2).negate()));
  it.frustumCulled = false;
  it.renderOrder = 1;
  set.extra.add(it);
}
