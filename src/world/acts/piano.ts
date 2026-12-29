import { BENCH, JOURNEY, PICK } from '../../app/domain/journey.ts';
import { PART, type Row, mixRows, put, sit, strumming } from '../puppet.ts';
import type { Act } from '../world.ts';
import { hide, lerp, mixShots, ramp, side, travel, window } from './common.ts';

const { track } = JOURNEY.find((s) => s.id === 'piano')!;

/** How much he is on the bench. Before it and after it he walks. */
export const seat = (x: number): number => window(x, BENCH.from - 0.25, BENCH.to + 0.35, 0.35);
/** How much he stands still in front of his bass. */
export const picking = (x: number): number => ramp(x, PICK.from - 0.4, PICK.from) * (1 - ramp(x, PICK.leave, PICK.leave + 0.5));
/** The piano, and then the bass, are ahead of him whatever way the visitor goes: he only turns to walk back once he is away from them. */
export const turned = (x: number, way: number): number => lerp(way, 1, Math.max(picking(x), window(x, BENCH.from - 1, BENCH.to + 1.1, 0.4)));
/** Where he is while the path goes on: at the keys, and then in front of the bass. */
export function place(x: number): number {
  if (x < BENCH.from || x >= PICK.back) return x;
  if (x < PICK.from) return lerp(BENCH.at, PICK.stop, ramp(x, BENCH.to, PICK.from));
  return lerp(PICK.stop, PICK.back, ramp(x, PICK.leave, PICK.back));
}

export const piano: Act = {
  length: track.length,
  camera({ x, tall }) {
    const near = side(BENCH.at + lerp(0.95, 1.4, tall), 0, tall, { wide: 7.9, near: 11.4, fov: 30, height: 1.95, ahead: 0.1 });
    return mixShots(side(place(x), 0, tall), near, window(x, BENCH.from - 0.5, BENCH.to + 0.9, 1.5));
  },
  play(set, m) {
    const { x, pulse } = m;
    const seated = seat(x);
    const px = place(x);
    const alone = seated > 0.5;
    const has = x >= PICK.at;
    const still = picking(x);
    hide(set.rig('gui-hoje'), set.rig('gui-piano'), set.rig('gui-show'));
    const close = x < PICK.leave ? ramp(px, 19.2, PICK.stop) : 1 - ramp(px, PICK.stop, 20.9);
    const z = lerp(lerp(0.12, BENCH.z, window(x, BENCH.from - 1, BENCH.to + 0.3, 0.8)), PICK.front, close);
    const aside = lerp(lerp(0.74, 1, seated), 1.2, still);
    const reach = window(x, PICK.from + 0.1, PICK.at + 0.1, 0.25);
    const lifts = ramp(x, PICK.at - 0.5, PICK.at);
    const who = set.rig(has ? 'gui-show' : alone ? 'gui-piano' : 'gui-hoje');
    travel(who, track, px, { ...m, way: turned(x, m.way), rest: Math.max(m.rest, still) }, {
      z, aside,
      then: (r, rig) => {
        const b = rig.person.build;
        if (has) return strumming(r, b, Math.sin(Math.floor(pulse.tick) * (Math.PI / 4)));
        if (reach > 0) {
          const s = r.slice() as Row;
          const y = b.leg + b.torso;
          put(s, PART.ARM0, b.shoulder * 0.7, y - 0.12 + lifts * 0.1, 0.42); put(s, PART.ARM0 + 1, 1, -0.6, -0.2);
          put(s, PART.ARM1, -b.shoulder * 0.5, y - 0.34 + lifts * 0.1, 0.42); put(s, PART.ARM1 + 1, -1, -0.6, -0.2);
          return mixRows(r, s, reach);
        }
        if (seated <= 0) return r;
        const s = sit(b, 0.72);
        // Each step of the visitor is a note: the hands follow the path, and not the clock.
        const step = x * 2.4 + pulse.tick * 0.25 * m.rest;
        const [one, two] = [Math.sin(step * Math.PI), Math.sin(step * Math.PI + 2)];
        const y = 1.075;
        put(s, PART.ARM0, 0.24 + Math.sin(step * 0.7) * 0.1, y + Math.max(0, one) * 0.05, 0.66); put(s, PART.ARM0 + 1, 1, -0.8, -0.2);
        put(s, PART.ARM1, -0.24 + Math.sin(step * 0.45) * 0.1, y + Math.max(0, two) * 0.05, 0.66); put(s, PART.ARM1 + 1, -1, -0.8, -0.2);
        s[PART.SPINE * 3] = 0.1 + Math.sin(step * 0.5) * 0.04;
        s[PART.NECK * 3] = 0.14 + Math.sin(step * 0.5 + 0.6) * 0.05;
        return mixRows(r, s, seated);
      },
    });
    // From the stand to his hands: it arrives exactly where he holds it from then on, all the way to the show.
    const bass = set.rig('baixo-no-tripe');
    bass.visible = !has;
    const b = who.person.build;
    const turn = (Math.PI / 2) * aside;
    const [dx, dz] = [-0.06, b.depth + 0.075];
    bass.root.position.set(lerp(PICK.x, px + dx * Math.cos(turn) + dz * Math.sin(turn), lifts), lerp(PICK.y, b.leg + b.torso * 0.24, lifts) + Math.sin(lifts * Math.PI) * 0.12, lerp(PICK.z, z - dx * Math.sin(turn) + dz * Math.cos(turn), lifts));
    bass.root.rotation.set(-0.2 * (1 - lifts), lerp(-0.1, turn, lifts), lerp(0.06, -1.12, lifts));
    bass.root.scale.setScalar(lerp(1.16, 1, lifts));
    // The backpack stays by the bench while he plays, and by the stand once he has the bass.
    const load = set.rig('mochila');
    load.visible = alone || has;
    load.root.position.set(has ? PICK.x + 0.62 : BENCH.at - 0.95, 0.36, has ? PICK.z - 0.1 : BENCH.z - 0.1);
  },
};
