import { SCREENS, SCREEN_FLOOR as F } from '../../app/domain/journey.ts';
import { nudge } from '../puppet.ts';
import type { LiveSet, Moment, Rig } from '../world.ts';
import { clamp, lerp } from './common.ts';
import { singing } from './gigs.ts';

/** Where the people are who receive the two brothers. All of them stay behind the path. */
export const JO = { x: 77.3, z: -2.6 } as const;
export const RATINHO = { x: 89.5, z: -0.62 } as const;
/** The producer sits with his console at his left, and looks at the room where they record. */
export const PRODUCER = { x: SCREENS.estudio[0] + 2.35, z: -1.5 } as const;
export const RONNIE = { x: (SCREENS.todo[0] + SCREENS.todo[1]) / 2 - 0.04, z: -1.2 } as const;
/** The preacher of the film, on the step of his altar. */
export const MURILO = { x: (SCREENS.filme[0] + SCREENS.filme[1]) / 2 - 2.05, z: -1.45, step: 0.3 } as const;
/** The twins of the soap opera, one on each side of the same mirror. */
export const TWINS = { x: SCREENS.novela[0] + 3.35, z: -2.05, apart: 0.78 } as const;

export function playHosts(set: LiveSet, m: Moment): void {
  const { x } = m;
  const { time, tick } = m.pulse;
  const beat = tick / 4;
  /** Puts somebody on the mark, and says how far the visitor is, from -1 to 1. */
  const at = (name: string, mark: { x: number; z: number }, y: number, turn: number, wide: number): { it: Rig; near: number } | undefined => {
    const it = set.rigs.get(name);
    if (!it) return undefined;
    it.visible = Math.abs(x - mark.x) < 13;
    if (!it.visible) return undefined;
    it.reset();
    it.root.position.set(mark.x, y, mark.z);
    const near = clamp((x - 0.5 - mark.x) / wide, -1, 1);
    it.root.rotation.set(0, turn, 0);
    return { it, near };
  };
  const sway = Math.sin(beat * Math.PI);

  const jo = at('jo', JO, F, 0, 3.4);
  if (jo) {
    const { it, near } = jo;
    // While they talk he only looks at the couch.
    const talk = singing('jo', x);
    it.root.rotation.y = lerp(near * 0.22, -0.34, talk);
    it.get('neck').rotation.y += lerp(near * 0.62 + 0.36, 0.02, talk);
    it.get('neck').rotation.x += Math.sin(time * 1.7) * 0.035;
    const t = time * 1.5;
    nudge(it.person, 1, [0.03 * Math.sin(t), 0.045 * Math.sin(t * 1.3 + 0.7), 0.035 * Math.cos(t)], [0.16 * Math.sin(t * 1.3 + 0.2), 0.14 * Math.sin(t - 0.4), 0]);
    nudge(it.person, 0, [0, 0.006 * Math.sin(time * 1.1), 0], [0.05 * Math.sin(time * 1.1), 0, 0]);
    it.get('spine').rotation.x += Math.sin(time * 1.1) * 0.012;
  }
  const ratinho = at('ratinho', RATINHO, F + Math.abs(sway) * 0.035, 0, 3);
  if (ratinho) {
    const { it, near } = ratinho;
    const song = singing('ratinho', x);
    it.root.rotation.y = lerp(near * 0.5 - 0.1, -0.42, song);
    it.get('neck').rotation.y += near * 0.3 * (1 - song);
    it.get('neck').rotation.z += sway * 0.06;
    it.get('spine').rotation.z += sway * 0.035;
    nudge(it.person, 0, [0.03 * sway, 0.05 * Math.sin(beat * Math.PI * 2), 0.03 * Math.cos(beat * Math.PI)], [0, 0.12 * sway, 0.12 * Math.sin(beat * Math.PI * 2 - 0.5)]);
  }
  // He listens, and follows the drums with his head.
  const producer = at('cersosimo', PRODUCER, F, Math.PI / 2 - 0.12, 3);
  if (producer) {
    const { it } = producer;
    it.get('neck').rotation.x += Math.cos(beat * Math.PI * 2) * 0.035;
    it.get('neck').rotation.y += -0.2 + Math.sin(time * 0.6) * 0.08;
    it.get('spine').rotation.x += Math.sin(time * 1.2) * 0.012;
    nudge(it.person, 0, [0.012 * Math.sin(time * 0.7), 0.004 * Math.sin(time * 1.9), 0.02 * Math.sin(time * 0.9)], [0, 0.06 * Math.sin(time * 0.7), 0]);
  }
  const ronnie = at('ronnie', RONNIE, F, 0, 3.2);
  if (ronnie) {
    const { it, near } = ronnie;
    it.root.rotation.y = near * 0.24;
    it.get('neck').rotation.y += near * 0.45;
    it.get('neck').rotation.z += sway * 0.03;
    it.get('spine').rotation.z += sway * 0.018;
    nudge(it.person, 0, [0.02 * Math.sin(time * 1.3), 0.028 * Math.sin(time * 1.6), 0.02 * Math.cos(time * 1.3)], [0, 0.08 * Math.sin(time * 1.3), 0.1 * Math.sin(time * 1.6 - 0.5)]);
    nudge(it.person, 1, [0.018 * Math.sin(time * 1.1 + 2), 0.024 * Math.sin(time * 1.6 + 0.9), 0.018 * Math.cos(time * 1.1)], [0, 0.08 * Math.sin(time * 1.1), 0.1 * Math.sin(time * 1.6 + 0.4)]);
  }
  const murilo = at('murilo', MURILO, F + MURILO.step, 0.2, 3);
  if (murilo) {
    const { it, near } = murilo;
    const song = singing('filme', x);
    it.root.rotation.y = lerp(near * 0.3, 0.3, song);
    it.get('neck').rotation.x += Math.sin(beat * Math.PI * 2) * 0.04;
    it.get('neck').rotation.z += sway * 0.05;
    it.get('spine').rotation.z += sway * 0.035;
    const lift = 0.5 + 0.5 * Math.sin(time * 1.4);
    nudge(it.person, 0, [0.03 * lift, 0.07 * lift, 0.02 * Math.cos(time * 1.4)], [0, 0, 0.18 * Math.sin(time * 1.4 - 0.6)]);
  }
  for (const [i, name] of ['gemea-1', 'gemea-2'].entries()) {
    // One does what the other does, as in a mirror.
    const s = i ? 1 : -1;
    const twin = at(name, { x: TWINS.x + s * TWINS.apart, z: TWINS.z }, F, -s * 0.34, 3);
    if (!twin) continue;
    twin.it.get('neck').rotation.z += s * Math.sin(time * 1.5) * 0.05;
    twin.it.get('spine').rotation.z += s * Math.sin(time * 1.5) * 0.02;
    nudge(twin.it.person, i ? 1 : 0, [s * 0.035 * Math.sin(time * 3.6), 0.012 * Math.cos(time * 7.2), 0], [0, 0, s * 0.24 * Math.sin(time * 3.6 - 0.5)]);
  }
}
