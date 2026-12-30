import { Feet, haste, stretch } from '../../app/domain/gait.ts';
import type { Track } from '../../app/domain/track.ts';
import type { Shot } from '../look.ts';
import { PART, type Row, cycle, leap, mixRows, run, stand, surf, walk, wear } from '../puppet.ts';
import type { Moment, Rig } from '../world.ts';

export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
export const ease = (v: number): number => { const t = clamp(v); return t * t * (3 - 2 * t); };
/** 0 before `a`, 1 after `b`, and smooth between them. */
export const ramp = (x: number, a: number, b: number): number => ease((x - a) / (b - a));
/** 1 between `a` and `b`, with soft edges of the given size. */
export const window = (x: number, a: number, b: number, soft = 0.5): number => ramp(x, a - soft, a + soft) * (1 - ramp(x, b - soft, b + soft));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const STEPS = new WeakMap<Rig, Feet>();
/** The feet of a figure, that go on from one frame to the next. */
export const feetOf = (rig: Rig): Feet => { let it = STEPS.get(rig); if (!it) STEPS.set(rig, (it = new Feet())); return it; };

export interface Walk {
  z?: number;
  /** Without them, the arms stay as they were sculpted: around an instrument. */
  arms?: boolean;
  /** To which side the figure looks: 0 to the camera, and 1 straight ahead. */
  aside?: number;
  /** How much the chest opens to the camera, in radians, while the legs go ahead. */
  chest?: number;
  size?: number;
  energy?: number;
  /** Height on top of the ground. */
  lift?: number;
  /** Changes the pose after the walk is ready. */
  then?: (r: Row, rig: Rig) => Row;
  shift?: number;
  floor?: (x: number) => number;
}

/** Puts a figure on the path, in the pose that the ground asks for. */
export function travel(rig: Rig, track: Track, x: number, m: Moment, { z = 0, aside = 0.74, chest = 0, size = 1, energy = 1, lift = 0, then, shift = 0, floor, arms = true }: Walk = {}): void {
  // Past the ends of a set, the next one has its own copy of everybody.
  if (m.x < 0 || m.x >= track.length) return void (rig.visible = false);
  const person = rig.person;
  const b = person.build;
  const here = track.at(x);
  const short = { walk: cycle(b, 'walk') * size, run: cycle(b, 'run') * size };
  const long = stretch(m.speed, here.move === 'run' ? short.run : short.walk, b.leg * size);
  const phase = feetOf(rig).step(track.strides(x, short) + shift, long);
  const hurry = ease((long - 1.05) / 0.95);
  // Who is in a hurry stops walking, and runs.
  const runs = here.move === 'run' ? 1 : haste(m.speed);
  const ground = floor ?? ((at: number) => track.floor(at));
  const under = (ahead: number) => clamp((ground(x + ahead * size * m.way) - here.y) / size, -0.4, 0.5);
  const breath = Math.sin(m.pulse.time * 2.1 + shift);
  const pose = (move: string, t: number, tilt: number): Row => {
    if (move === 'leap') return leap(b, t);
    if (move === 'slide') return surf(b, tilt, Math.sin(x * 1.2 + shift));
    const still = stand(b, breath, under);
    if (move === 'play' || move === 'ride') return still;
    const go = runs <= 0 ? walk(b, phase, under, energy, hurry) : runs >= 1 || move === 'run' ? run(b, phase, under, energy) : mixRows(walk(b, phase, under, energy, hurry), run(b, phase, under, energy), runs);
    return m.rest > 0 ? mixRows(go, still, ease(m.rest)) : go;
  };
  let r = pose(here.move, here.t, here.tilt);
  // The change from one kind of ground to another takes a third of a metre.
  const soft = 0.3;
  const next = track.at(x + soft);
  if (next.leg !== here.leg && next.move !== here.move) {
    let [a, c] = [0, soft];
    for (let i = 0; i < 6; i++) { const mid = (a + c) / 2; if (track.at(x + mid).leg === here.leg) a = mid; else c = mid; }
    r = mixRows(r, pose(next.move, 0, next.tilt), ease(1 - a / soft) * 0.6);
  }
  if (chest) r[PART.SPINE * 3 + 1] -= chest * m.way;
  if (then) r = then(r, rig);
  rig.visible = true;
  rig.root.scale.setScalar(size);
  rig.root.position.set(x, here.y + lift, z);
  rig.root.rotation.set(0, (Math.PI / 2) * aside * m.way + (1 - Math.abs(m.way)) * 0.2, 0);
  wear(person, r, arms);
}

/** In the clothes of work he looks a little more to who is watching, above all when he stops: the red mark on the chest can be seen. */
export const office = (m: Moment): Pick<Walk, 'aside' | 'chest'> => ({ aside: lerp(0.66, 0.4, m.rest), chest: 0.42 });

/** The first dog runs this far ahead of the two brothers. */
export const LEAD = 1.15;
/** The house from where the dogs come out, on the screen of “O Meu Cão”. */
export const HOUSE = { x: 50.85, z: -1.35, opens: 49.5 } as const;

/** A dog on its four legs. */
export function trot(rig: Rig, track: Track, x: number, m: Moment, { z = 0.35, size = 1, lift = 0, sit = 0, look = 0, y }: { z?: number; size?: number; lift?: number; sit?: number; look?: number; y?: number } = {}): void {
  if (m.x < 0 || m.x >= track.length) return void (rig.visible = false);
  const here = track.at(x);
  const short = 0.62 * size;
  const phase = feetOf(rig).step(x / short, stretch(m.speed, short, 0.3 * size));
  const go = (1 - m.rest) * (1 - sit);
  rig.visible = true;
  rig.reset();
  const air = here.move === 'leap' ? Math.sin(here.t * Math.PI) : 0;
  rig.root.position.set(x, (y ?? here.y) + lift + Math.abs(Math.sin(phase * Math.PI * 2)) * 0.03 * go * size, z);
  rig.root.scale.setScalar(size);
  rig.root.rotation.set(0, m.way >= 0 ? -0.22 * (1 - sit) - sit * 0.75 : Math.PI + 0.22, 0);
  const body = rig.get('body');
  // Sitting is the chest up over straight arms, and the hips on the ground, with the hocks flat.
  body.rotation.z = Math.atan(clamp(here.tilt, -0.8, 0.8)) * 0.7 * (1 - sit) + sit * 0.9 + air * 0.15;
  body.position.y -= sit * 0.082;
  for (const [name, shift, back] of [['frontLeft', 0, 0], ['frontRight', 0.5, 0], ['backLeft', 0.5, 1], ['backRight', 0, 1]] as const) {
    const a = (phase + shift) * Math.PI * 2;
    const lifted = Math.max(0, Math.cos(a)) * go;
    const swing = Math.sin(a) * (back ? 0.46 : 0.5) * go + air * (back ? -0.9 : 0.9);
    rig.get(name).rotation.z = swing + sit * (back ? 0.4 : -0.9);
    rig.get(`${name}Shin`).rotation.z = -lifted * (back ? 0.55 : 1.05) + (back ? -1.235 * sit : 0) - air * 0.3;
    if (!back) continue;
    rig.get(`${name}Foot`).rotation.z = lifted * 0.5 + 1.157 * sit;
    rig.get(`${name}Paw`).rotation.z = -lifted * 0.7 - 1.22 * sit;
  }
  const beat = Math.sin(m.pulse.tick * (Math.PI / 2));
  rig.get('tail').rotation.set(0.6 * beat, 0, 0.06 + air * 0.4 - sit * 0.82);
  rig.get('head').rotation.set(beat * 0.05, -0.55 * (1 - Math.abs(look)) + look, 0.06 - sit * 0.72 + Math.sin(m.pulse.time * 2) * 0.02);
}

/** Height that the camera follows: the ground, without the bumps. */
export function calm(track: Track, x: number, reach = 1.8): number {
  let sum = 0;
  for (let i = -4; i <= 4; i++) sum += track.at(clamp(x + (i / 4) * reach, 0, track.length)).y;
  return sum / 9;
}

/** The usual frame: from the side, with a long lens. On a phone it comes closer and the scenery grows upwards. */
export function side(x: number, y: number, tall: number, { ahead = 0.9, wide = 9.6, near = 10.4, fov = 30, up = 0, blur = 1, height = 1.55 } = {}): Shot {
  const d = lerp(wide, near, tall);
  const to = x + lerp(ahead, 0.28, tall);
  return {
    at: [to, y + lerp(height + 0.4, height + 0.75, tall) + up, d],
    look: [to, y + lerp(height, height + 0.75, tall) + up, 0],
    fov: lerp(fov, fov + 5, tall),
    focus: [d, 4.4, lerp(1, 0.7, tall) * blur],
  };
}
export const mixShots = (a: Shot, b: Shot, t: number): Shot => ({
  at: a.at.map((v, i) => lerp(v, b.at[i], t)) as Shot['at'],
  look: a.look.map((v, i) => lerp(v, b.look[i], t)) as Shot['look'],
  fov: lerp(a.fov, b.fov, t),
  focus: a.focus.map((v, i) => lerp(v, b.focus[i], t)) as Shot['focus'],
});
export const hide = (...rigs: Rig[]): void => rigs.forEach((r) => (r.visible = false));
