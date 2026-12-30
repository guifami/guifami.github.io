import { CatmullRomCurve3, Vector3 } from 'three/webgpu';
import { JOURNEY, PLUG, looseAt } from '../../app/domain/journey.ts';
import type { P3 } from '../puppet.ts';
import { mixInfo } from '../look.ts';
import type { Act, Pool, Rig } from '../world.ts';
import { AVENUE, POSTS, flight } from './avenida.ts';
import { clamp, ease, lerp, ramp } from './common.ts';
import { type City, city } from './noite.ts';

const { track } = JOURNEY.find((s) => s.id === 'titulo')!;
const MORNING = { sky: { top: '#6FB4DE', horizon: '#DDF1F4', ground: '#A9C8B4', power: 0.62, seen: 1.15 }, fog: { color: '#D3ECF2', from: 22, to: 62 } };
/** How many letters the sign has. */
export const COUNT = 13;

/** Who goes along the avenue has plugged the cable: the same place is always the same scene. */
const lit = (x: number, on = 0): number => Math.max(on, ramp(x, 0.4, 3));

/** Moves the plug, straight in at the end, and lays the cable behind it. */
function lead(rig: Rig, rope: City['rope'], pull: number, tall: number): void {
  const [fly, push] = [ease(pull / 0.8), ease((pull - 0.72) / 0.28)];
  const { k } = PLUG;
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
  rope(new CatmullRomCurve3([...mid, bend, near, far, back(k * 0.72)], false, 'centripetal'));
}

/** The cover: the name as the sign of an office, in front of a city that is still dark. The plug turns it on. */
export const titulo: Act = {
  length: track.length,
  camera: ({ x, tall }) => flight(x - track.length, track.length, tall, AVENUE),
  // The light from the end of the avenue grows with the city. Through the window it is already the morning of the next set.
  light: ({ x, state, tall }, info) => mixInfo({ ...info, key: { ...info.key, power: info.key.power * lerp(0.55, 1, lit(x, state['on'])) * lerp(1, 0.72, tall) * lerp(1, 0.4, ramp(x, 4, 10)) } }, MORNING, ramp(x, 13.2, 16)),
  dress(set, air, _fine, tier) {
    set.loose['city'] = city(set, air, tier);
  },
  play(set, { x, state, tall, pulse }) {
    const on = lit(x, state['on']);
    const lights: City = set.loose['city'];
    lights.power.value = ease(on * 0.92 + 0.04 * Math.min(1, on * 10));
    lights.name.value = clamp(on * 2.2);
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
    // Then the lights of the avenue, two by two, until the house.
    const posts = set.rig('postes');
    for (let i = 0; i < POSTS.count; i++) posts.get(`luz${i}`).scale.y = Math.max(0.0001, ease((lights.power.value * (AVENUE + 6) - POSTS.from - i * POSTS.step) / 3));
    if (set.pond) set.pond.awake = x < 18.6;
    // The blind of the only window with a warm light goes up when one gets near.
    const up = ramp(x, 11.5, 16.5);
    const bar = set.rig('persiana');
    bar.visible = lights.blind.visible = up < 0.995;
    lights.blind.scale.y = Math.max(0.02, 1 - up);
    bar.get('vara').position.y = -1.56 * (1 - up);
    lead(set.rig('plug'), lights.rope, clamp(Math.max(state['pull'] ?? 0, on * 3)), tall);
    const spark = on > 0.02 && on < 0.3 ? 1 - on / 0.3 : 0;
    // The light from the end of the avenue dies slowly on its way back to the house: the circle is so big that its edge is a line.
    const pool: Pool = [-45, -1.2, 70, 0];
    return { exposure: lerp(0.98, 1.04, on) * (1 + 0.015 * Math.sin(pulse.time * 0.7) * on), flash: spark * 0.07, dim: 0, pools: [pool, pool], alone: true };
  },
};
