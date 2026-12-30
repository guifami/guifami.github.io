import { Quaternion, Vector3 } from 'three/webgpu';
import { SCREENS, SCREEN_FLOOR as F } from '../../app/domain/journey.ts';
import type { Track } from '../../app/domain/track.ts';
import type { Shot } from '../look.ts';
import { nudge, plays } from '../puppet.ts';
import type { LiveSet, Moment, Rig } from '../world.ts';
import { clamp, lerp, mixShots, ramp, travel, window } from './common.ts';

/** Where one of the two sings: the place, to where he looks, and how far to the side the microphone is. */
export interface Mark { x: number; z: number; turn: number; mic: number; y?: number }
/** Each time that the two of them stop to play on a screen. `at` is the middle of the song, for who follows the path. */
interface Gig { at: number; gui: Mark; rafa: Mark; /** They sit down and talk, instead of playing. */ talk?: boolean; view: (t: number) => { wide: Shot; phone: Shot } }
export type GigId = 'raul' | 'estudio' | 'todo' | 'jo' | 'ratinho' | 'teleton' | 'filme';
/** From the microphone to who sings. */
export const REACH = 0.38;

const middle = (id: GigId): number => (SCREENS[id][0] + SCREENS[id][1]) / 2;
const [RAUL, TODO, JO, RATINHO, TELETON, FILM] = (['raul', 'todo', 'jo', 'ratinho', 'teleton', 'filme'] as const).map(middle);
/** How high the couch of the talk is, and where the two instruments wait. */
export const COUCH = { x: JO - 0.86, z: -1.55, seat: 0.42, cort: [JO + 0.62, 0, -1.02], strat: [JO - 2.62, 0, -1.2] } as const;
/** In the studio they are in the room behind the glass, at the right side of the screen. */
const ROOM = 24.35;
const DESK = SCREENS.estudio[0] + 3.3;

export const GIGS: Record<GigId, Gig> = {
  // From in front of the stage, and slowly to the side. On a phone it passes in front of everybody.
  raul: {
    at: RAUL, gui: { x: RAUL - 1.02, z: 0.42, turn: 0.1, mic: -0.03 }, rafa: { x: RAUL + 0.84, z: 0.42, turn: -0.04, mic: 0.07 },
    view: (t) => ({
      wide: { at: [RAUL + lerp(-0.5, 0.3, t), F + 1.5, 8.1], look: [RAUL + lerp(-0.2, 0, t), F + 1.56, -0.5], fov: 26, focus: [8.4, 4.2, 0.55] },
      phone: { at: [RAUL + lerp(-0.85, 0.75, t), F + 1.75, 10.3], look: [RAUL + lerp(-0.85, 0.75, t), F + 1.72, 0], fov: 35, focus: [10.6, 4.8, 0.5] },
    }),
  },
  // From above, to see all the knobs. On a phone, first the desk, and then the two of them.
  estudio: {
    at: ROOM, gui: { x: ROOM - 0.88, z: 0.0, turn: -0.06, mic: -0.04 }, rafa: { x: ROOM + 0.98, z: 0.0, turn: -0.22, mic: 0.06 },
    view: (t) => ({
      wide: { at: [22.2 + lerp(-0.25, 0.25, t), F + 2.75, 8.9], look: [22.25, F + 1.28, -1.1], fov: 29.5, focus: [9.7, 5, 0.55] },
      phone: { at: [lerp(DESK + 0.2, ROOM + 0.05, ramp(t, 0.1, 0.5)), F + 2.6, 10], look: [lerp(DESK + 0.2, ROOM + 0.05, ramp(t, 0.1, 0.5)), F + 1.5, -1], fov: 35, focus: [10.6, 5, 0.5] },
    }),
  },
  todo: {
    at: TODO, gui: { x: TODO - 1.2, z: 0.34, turn: 0.12, mic: -0.04 }, rafa: { x: TODO + 1.12, z: 0.34, turn: -0.1, mic: 0.06 },
    view: (t) => ({
      wide: { at: [TODO + lerp(-0.9, -0.1, t), F + 1.6, 8.5], look: [TODO + lerp(-0.57, -0.37, t), F + 1.55, -0.5], fov: 27.5, focus: [8.9, 4.6, 0.55] },
      // On a phone the whole name first, and then closer to who plays.
      phone: { at: [TODO, F + 3.3, lerp(14, 12.8, ramp(t, 0.2, 0.7))], look: [TODO, F + 3.15, 0], fov: lerp(40, 38, ramp(t, 0.2, 0.7)), focus: [13.6, 6, 0.5] },
    }),
  },
  // The couch and the desk of a late night, near enough to see who is talking.
  jo: {
    at: JO, talk: true, gui: { x: JO - 0.36, z: COUCH.z, turn: 0.3, mic: 0 }, rafa: { x: JO - 1.42, z: COUCH.z, turn: 0.38, mic: 0 },
    view: (t) => ({
      wide: { at: [JO + lerp(-0.9, 0.2, t), F + 1.75, 7.3], look: [JO + lerp(-0.28, -0.12, t), F + 1.2, -1.6], fov: 26, focus: [9, 4.2, 0.55] },
      phone: { at: [JO + 0.55, F + 2.75, lerp(14.6, 13.4, t)], look: [JO + 0.55, F + 2.45, -1.6], fov: 36, focus: [15.4, 6, 0.45] },
    }),
  },
  // The bar of the noisy show, from the middle of its chequered floor.
  ratinho: {
    at: RATINHO, gui: { x: RATINHO - 0.92, z: 0.34, turn: 0.2, mic: 0 }, rafa: { x: RATINHO + 0.62, z: 0.34, turn: -0.12, mic: 0 },
    view: (t) => ({
      wide: { at: [RATINHO + lerp(-1.2, -0.62, t), F + 1.75, 9.1], look: [RATINHO + lerp(-1.05, -0.97, t), F + 1.5, -0.5], fov: 27.5, focus: [8.9, 4.8, 0.55] },
      phone: { at: [RATINHO + lerp(0.1, 0.45, t), F + 2.7, 14.2], look: [RATINHO + lerp(0.1, 0.45, t), F + 2.6, 0], fov: 37, focus: [14.4, 6, 0.45] },
    }),
  },
  // From low, so that its name stays above their heads.
  teleton: {
    at: TELETON, gui: { x: TELETON - 0.62, z: 0.36, turn: 0.08, mic: -0.04 }, rafa: { x: TELETON + 1.28, z: 0.36, turn: -0.12, mic: 0.06 },
    view: (t) => ({
      wide: { at: [TELETON + lerp(-0.9, -0.2, t), F + 1.45, 8.9], look: [TELETON + lerp(-0.55, -0.4, t), F + 1.78, -0.5], fov: 29, focus: [9.4, 5, 0.55] },
      phone: { at: [TELETON + 0.3, F + 2.3, lerp(15, 13.8, ramp(t, 0.2, 0.7))], look: [TELETON + 0.3, F + 2.7, 0], fov: 41, focus: [14.6, 6, 0.5] },
    }),
  },
  // From below, as in a church, and as on a stage.
  filme: {
    at: FILM, gui: { x: FILM - 0.42, z: 0.36, turn: 0.06, mic: -0.04 }, rafa: { x: FILM + 1.42, z: 0.36, turn: -0.1, mic: 0.06 },
    view: (t) => ({
      wide: { at: [FILM + lerp(-1.0, -0.1, t), F + 1.2, 8.9], look: [FILM + lerp(-0.63, -0.45, t), F + 1.72, -0.6], fov: 29.5, focus: [9.4, 5, 0.55] },
      phone: { at: [FILM - 0.12, F + 2.3, lerp(15.2, 14, ramp(t, 0.2, 0.7))], look: [FILM - 0.12, F + 2.75, 0], fov: 41, focus: [14.8, 6, 0.5] },
    }),
  },
};
const ALL = Object.keys(GIGS) as GigId[];
/** The same steps in each of them, measured from the middle of the song. */
const [FROM, TO] = [-1.45, 1.25];
/** From 0 to 1 while they sing there. */
export const singing = (id: GigId, x: number): number => { const t = x - GIGS[id].at; return ramp(t, FROM, FROM + 0.4) * (1 - ramp(t, TO, TO + 0.4)); };
/** Who asks from the path to be on one of these stages. */
export const gigAt = (x: number): GigId | undefined => ALL.find((id) => x > SCREENS[id][0] + 0.3 && x < SCREENS[id][1] - 0.3);

/** The camera of each program. */
export function program(shot: Shot, x: number, tall: number): Shot {
  for (const id of ALL) {
    const { at, view } = GIGS[id];
    // The studio has more to see before the song.
    const early = id === 'estudio' ? 2.1 : 0;
    const on = ramp(x - at, -2.6 - early, -1.2 - early) * (1 - ramp(x - at, 1.2, 2.7));
    if (!on) continue;
    const { wide, phone } = view(clamp((x - at + 1.5 + early) / (3 + early)));
    return mixShots(shot, tall > 0.5 ? phone : wide, on);
  }
  return shot;
}

const [Q1, V1, S1] = [new Quaternion(), new Vector3(), new Vector3()];
/** Takes a figure from the pose in which it is to the one in which it was sculpted. */
export function settle(rig: Rig, t: number): void {
  rig.joints.forEach((joint, i) => {
    if (!i) return;
    rig.rest[i].decompose(V1, Q1, S1);
    joint.position.lerp(V1, t);
    joint.quaternion.slerp(Q1, t);
  });
}

/** Goes to the microphone, swings the instrument from the back to the front with a spin, sings, and leaves. */
function sings(rig: Rig, track: Track, at: number, z: number, m: Moment, mark: Mark, on: number, near: number, shift: number, talk = false): void {
  travel(rig, track, at, { ...m, rest: Math.max(m.rest, on) }, { z: lerp(z, mark.z, near), shift });
  const { root } = rig;
  const spin = on * on * (3 - 2 * on);
  root.rotation.y = lerp(root.rotation.y, mark.turn + Math.PI * 2 * Math.sign(m.way || 1), spin);
  root.position.y = lerp(root.position.y, F + (mark.y ?? 0), near) + Math.sin(spin * Math.PI) * (talk ? 0.34 : 0.17);
  settle(rig, ramp(on, 0.35, 1));
  const front = on > 0.5;
  rig.get('behind').scale.setScalar(front ? 1e-4 : 1);
  if (!talk) rig.get('ahead').scale.setScalar(front ? 1 : 1e-4);
  if (!on) return;
  if (talk) return void chats(rig, m, on * on, shift);
  const beat = m.pulse.tick / 4;
  const go = on * on;
  rig.get('neck').rotation.x += Math.sin(beat * Math.PI * 2) * 0.05 * go;
  rig.get('neck').rotation.z += Math.sin(beat * Math.PI + shift * 4) * 0.055 * go;
  rig.get('spine').rotation.z += Math.sin(beat * Math.PI + shift * 4) * 0.025 * go;
  plays(rig.person, m.pulse.tick, go, { bass: !shift, shift: shift * 3 });
}

/** On the couch: who talks moves the hands, who listens nods, and the feet never reach the floor. */
function chats(rig: Rig, m: Moment, go: number, shift: number): void {
  const { time } = m.pulse;
  const says = clamp(0.5 + Math.sin(time * 0.62 + shift * 9) * 1.7);
  for (const [i, side] of ['Left', 'Right'].entries()) rig.get(`shin${side}`).rotation.x += (Math.sin(time * 1.7 + i * 2.4 + shift * 5) * 0.16 - 0.1) * go;
  rig.get('neck').rotation.x += (Math.sin(time * 5.2 + shift) * 0.035 * says + Math.sin(time * 1.6) * 0.03) * go;
  rig.get('neck').rotation.z += Math.sin(time * 1.15 + shift * 3) * 0.05 * go;
  rig.get('spine').rotation.x += (Math.sin(time * 1.2 + shift) * 0.018 + 0.05 * says) * go;
  rig.get('spine').rotation.y += Math.sin(time * 0.9 + shift * 4) * 0.05 * says * go;
  // The hand that tells the story draws small circles in the air, now wider and now shorter, and comes back to the leg when the other one talks.
  const t = time * 1.9 + shift * 6;
  const wide = 0.6 + 0.4 * Math.sin(time * 0.47 + shift);
  const quiet = 1 - says;
  nudge(rig.person, 1, [
    ((0.035 * Math.sin(t) + 0.018 * Math.sin(t * 1.7)) * wide * says + 0.09 * quiet) * go,
    ((0.05 * Math.sin(t * 1.3 + 0.8) + 0.02) * wide * says - 0.185 * quiet) * go,
    (0.04 * Math.cos(t) * wide * says - 0.1 * quiet) * go,
  ], [(0.18 * Math.sin(t * 1.3 + 0.2) * says + 0.95 * quiet) * go, 0.2 * Math.sin(t - 0.4) * says * go, 0.14 * Math.sin(t * 0.9) * says * go]);
  // The other one stays on the knee, and rises a little with the best parts.
  const best = says * clamp(Math.sin(time * 0.8 + shift * 7) * 2 - 0.9);
  nudge(rig.person, 0, [0.02 * best * go, (0.09 * best + 0.004 * Math.sin(time * 1.2)) * go, 0.03 * best * go], [-0.35 * best * go, 0, 0.25 * best * go]);
}
/** What was on the back goes down to its stand, while who carried it sits down. */
function rests(set: LiveSet, name: string, from: Rig | undefined, to: readonly number[], on: number): void {
  const it = set.rigs.get(name);
  if (!it) return;
  it.visible = !!from?.visible && on > 0.5;
  if (!it.visible) return;
  it.reset();
  const t = ramp(on, 0.5, 1);
  const { x, y, z } = from!.root.position;
  it.root.position.set(lerp(x, to[0], t), lerp(y + 0.5, F + to[1], t) + Math.sin(t * Math.PI) * 0.5, lerp(z, to[2], t));
  it.root.rotation.y += (1 - t) * 5;
}

/** The two of them on all of these stages. */
export function playGigs(set: LiveSet, track: Track, m: Moment, behind: number): void {
  for (const id of ALL) {
    const { at, gui: g, rafa: r, talk } = GIGS[id];
    const [gui, rafa] = [set.rigs.get(`gui-${id}`), set.rigs.get(`rafa-${id}`)];
    if (!gui || !rafa) continue;
    gui.visible = gigAt(m.x) === id;
    rafa.visible = gigAt(behind) === id;
    const t = m.x - at;
    if (gui.visible) {
      const near = ramp(t, -2.2, FROM + 0.3) * (1 - ramp(t, TO, 3));
      const on = ramp(t, FROM, FROM + 0.55) * (1 - ramp(t, TO, TO + 0.45));
      sings(gui, track, lerp(m.x, g.x, near), 0.08, m, g, on, near, 0, talk);
      if (talk) rests(set, 'baixo-jo', gui, COUCH.cort, on);
    }
    if (rafa.visible) {
      const near = ramp(t, -2.85, FROM + 0.35) * (1 - ramp(t, 1.6, 3.2));
      const on = ramp(t, FROM + 0.1, FROM + 0.65) * (1 - ramp(t, 1.5, 1.95));
      sings(rafa, track, lerp(behind, r.x, near), -0.62, m, r, on, near, 0.31, talk);
      if (talk) rests(set, 'guitarra-jo', rafa, COUCH.strat, on);
    }
    if (id !== 'estudio') continue;
    // The headphones are only on their ears while they record.
    const listen = window(t, FROM + 0.35, 1.55, 0.12);
    for (const it of [gui, rafa]) if (it.visible) it.get('phones').scale.setScalar(Math.max(1e-4, listen));
  }
}
