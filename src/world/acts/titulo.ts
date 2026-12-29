import { CatmullRomCurve3, Vector3 } from 'three/webgpu';
import { JOURNEY, PLUG, looseAt } from '../../app/domain/journey.ts';
import type { P3 } from '../puppet.ts';
import { mixInfo } from '../look.ts';
import type { Act, Rig } from '../world.ts';
import { AVENUE, type City, city, flight } from './avenida.ts';
import { clamp, ease, lerp, ramp } from './common.ts';

const { track } = JOURNEY.find((s) => s.id === 'titulo')!;
const AHEAD = new Vector3(1, 0, 0);
const MORNING = { sky: { top: '#6FB4DE', horizon: '#DDF1F4', ground: '#A9C8B4', power: 0.62, seen: 1.15 }, fog: { color: '#D3ECF2', from: 22, to: 62 } };
/** How many letters the sign has. */
export const COUNT = 13;

/** Who goes along the avenue has plugged the cable: the same place is always the same scene. */
const lit = (x: number, on = 0): number => Math.max(on, ramp(x, 0.4, 3));

/** Moves the plug, straight in at the end, and lays the links of the cable behind it without a gap. */
function lead(rig: Rig, pull: number, tall: number): void {
  const [fly, push] = [ease(pull / 0.8), ease((pull - 0.72) / 0.28)];
  const { k, links } = PLUG;
  const jack = rig.get('jack');
  const loose = new Vector3(...looseAt(tall));
  const [x, y, z] = PLUG.in.at;
  jack.position.copy(loose).lerp(new Vector3(x - 0.85 * (1 - push), y, z), fly);
  jack.position.y += Math.sin(fly * Math.PI) * 0.25;
  jack.rotation.set(0, lerp(PLUG.turn, PLUG.in.turn, fly), 0);
  const back = (out: number, down = 0) => new Vector3(-out, -down, 0).applyEuler(jack.rotation).add(jack.position);
  // The cable comes from the right, in one long bend. Where it starts it never moves.
  const from: P3[] = [[-9.4, 0.1, 9.6], [-8.6, 0.1, 6.6], [-8.4, 0.1, 4.6]];
  const [near, far] = [back(k * 1.9, k * 0.05), back(k * 1.2, 0.02)];
  near.y = Math.max(0.1, lerp(0.1, near.y - 0.45, fly));
  const mid = from.map((p) => new Vector3(...p));
  const way = loose.clone().sub(mid[2]);
  const bend = mid[2].clone().addScaledVector(way, 0.45).add(new Vector3(-0.7 - tall * 0.8, 0, 0.35)).lerp(new Vector3(-5.6, 0.1, 3.7), fly);
  bend.y = 0.1;
  const line = new CatmullRomCurve3([...mid, bend, near, far, back(k * 0.72)], false, 'centripetal');
  const points = line.getSpacedPoints(links);
  for (let i = 0; i < links; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const it = rig.get(`link${i}`);
    const step = b.clone().sub(a);
    const long = step.length();
    it.position.copy(a).addScaledVector(step, 0.5);
    it.quaternion.setFromUnitVectors(AHEAD, step.divideScalar(long));
    // A little longer than the gap, so that the links go into each other at the bends.
    it.scale.set(long * 1.18, 1, 1);
  }
}

/** The cover: the name as the sign of an office, in front of a city that is still dark. The plug turns it on. */
export const titulo: Act = {
  length: track.length,
  camera: ({ x, tall }) => flight(x - track.length, track.length, tall, AVENUE),
  // Through the window it is already the morning of the next set.
  light: ({ x }, info) => mixInfo(info, MORNING, ramp(x, 13.2, 16)),
  dress(set, air) {
    set.loose['city'] = city(set, air);
  },
  play(set, { x, state, tall, pulse }) {
    const on = lit(x, state['on']);
    const lights: City = set.loose['city'];
    lights.power.value = ease(on * 0.92 + 0.04 * Math.min(1, on * 10));
    // Behind each letter there is a light, and they come on one after the other, from the side of the plug.
    const glow = set.rig('brilho');
    glow.visible = x < 14;
    for (let i = 0; i < COUNT; i++) {
      const t = clamp((on * 2.4 - (COUNT - 1 - i) * 0.07) / 0.22);
      // It fails for a moment before it stays, as real ones do.
      const k = t <= 0 ? 0 : t < 0.35 ? 1 : t < 0.55 ? 0 : 1;
      glow.get(`letra${i}`).scale.setScalar(k || 0.0001);
    }
    glow.get('viga').scale.set(1, 1, Math.max(0.0001, ease(on * 3)));
    // The blind of the only window with a warm light goes up when one gets near.
    const blind = set.rig('persiana');
    const up = ramp(x, 11.5, 16.5);
    blind.visible = up < 0.995;
    blind.get('pano').scale.set(1, Math.max(0.02, 1 - up), 1);
    blind.get('vara').position.y = -1.56 * (1 - up);
    lead(set.rig('plug'), clamp(Math.max(state['pull'] ?? 0, on * 3)), tall);
    const spark = on > 0.02 && on < 0.3 ? 1 - on / 0.3 : 0;
    return { exposure: lerp(0.86, 1.04, on) * (1 + 0.015 * Math.sin(pulse.time * 0.7) * on), flash: spark * 0.07 };
  },
};
