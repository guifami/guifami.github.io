import { BELT, FLOORS, JOURNEY, PRESS, ROBOT, RUSH } from '../../app/domain/journey.ts';
import { cheer } from '../puppet.ts';
import type { Act } from '../world.ts';
import { calm, clamp, hide, lerp, office, ramp, side, travel, window } from './common.ts';
import { mixInfo } from '../look.ts';

const { track } = JOURNEY.find((s) => s.id === 'cidade')!;
const { aprendiz: A, estagio: E, junior: J, pleno: P } = FLOORS;
/** On the stairs he becomes who he is on the next floor. */
const AGES = [['gui-aprendiz', (A[1] + E[0]) / 2], ['gui-estagio', (E[1] + J[0]) / 2], ['gui-junior', (J[1] + P[0]) / 2], ['gui-hoje', Infinity]] as const;
const frac = (v: number) => v - Math.floor(v);

export const cidade: Act = {
  length: track.length,
  camera({ x, tall }) {
    const down = window(x, P[1], 61.4, 1);
    return side(x, calm(track, x, 2.4), tall, { fov: 32 + down * 5, wide: 10.2, height: 1.7, ahead: 0.9 + down * 1.2 });
  },
  light(m, info) {
    // A thin fog hides the way until the lighthouse is on.
    return mixInfo(info, { fog: { color: '#EFE7DF', from: 9, to: 19, high: '#E6E6E8' } }, window(m.x, 50.8, 53.4, 0.9) * 0.8);
  },
  play(set, m) {
    const { x, pulse } = m;
    const who = AGES.find(([, to]) => x < to)![0];
    hide(...AGES.map(([name]) => set.rig(name)));
    const won = window(x, 12.2, 14, 0.4) * m.rest;
    travel(set.rig(who), track, x, m, { ...office(m), z: 0.06, then: won ? (r, rig) => cheer(r, rig.person.build, won) : undefined });

    // The paper goes by itself after he passes by the press.
    const speed = lerp(0.16, 0.62, ramp(x, 7, PRESS));
    const long = BELT.to - BELT.from - 0.4;
    const roll = (x * 0.55 + pulse.time * speed * 0.35) / long;
    for (let i = 0; i < 4; i++) {
      const it = set.rig(`papel${i}`).root;
      const at = frac(roll + i / 4) * long;
      it.position.set(BELT.from + 0.2 + at, 0.65, -1.05);
      it.scale.setScalar(clamp(Math.min(at, long - at) * 4, 0.01, 1));
    }
    set.rig('carimbo').root.position.y = 1.42 - pulse.kick * 0.42;

    // The robot is put together while he gets there, and then it works to the beat.
    const robot = set.rig('robo');
    robot.reset();
    const built = ramp(x, ROBOT.x - 4.4, ROBOT.x - 1.6);
    const work = Math.sin(pulse.tick * (Math.PI / 4)) * built;
    robot.get('corpo').position.y = lerp(0.36, 0.62, built) + pulse.kick * 0.03;
    robot.get('corpo').rotation.y = lerp(0, 0.55, built) + work * 0.12;
    robot.get('cabeca').position.y = lerp(1.9, 0.46, built);
    robot.get('cabeca').rotation.z = (1 - built) * 1.2 + pulse.snare * 0.12;
    robot.get('bracoE').position.x = lerp(1.1, 0.4, built);
    robot.get('bracoD').position.x = lerp(-1.1, -0.4, built);
    robot.get('bracoE').rotation.set(-1.2 * built - work * 0.55, 0, 0.12);
    robot.get('bracoD').rotation.set(-1.2 * built + work * 0.55, 0, -0.12);

    const run = RUSH.to - RUSH.from - 0.4;
    const fast = (x * 0.8 + pulse.time * 1.5) / run;
    for (let i = 0; i < 6; i++) {
      const it = set.rig(`pacote${i}`).root;
      const at = frac(fast + i / 6) * run;
      it.position.set(RUSH.from + 0.2 + at, P[2] + 0.65, -1.05);
      it.scale.setScalar(clamp(Math.min(at, run - at) * 4, 0.01, 1));
    }
    const beam = set.rig('feixe').root;
    beam.rotation.y = pulse.time * 1.1;
    beam.scale.setScalar(ramp(x, 51, 53.2) + 0.001);
  },
};
