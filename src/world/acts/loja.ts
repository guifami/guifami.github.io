import { FIRST, JOURNEY, PLAYERS } from '../../app/domain/journey.ts';
import type { Act } from '../world.ts';
import { lerp, mixShots, ramp, side, travel, window } from './common.ts';

/** How many other repositories there are in `content/crates.json`, and where the plate of each one is. */
export const REPOS = 15;
/** How high the works stand: over his shoulders, so that he never hides them for long. */
export const BASE = 0.82;
export const tileAt = (i: number): readonly [number, number] => [49.3 + ((i % 5) - 2) * 0.92, 2.88 - Math.floor(i / 5) * 0.62];

const { track } = JOURNEY.find((s) => s.id === 'loja')!;

export const loja: Act = {
  length: track.length,
  camera({ x, tall }) {
    const at = PLAYERS.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
    const near = window(x, at - 2.4, at + 1.3, 0.9);
    // The first one is bigger.
    const big = at === PLAYERS[0] ? 1 : 0;
    return mixShots(side(x, 0, tall, { height: 1.65 }), side(lerp(x, at - lerp(1.1, 0.5, tall), 0.62), 0, tall, { height: 1.8 + big * 0.5, wide: 8.8 + big * 1.4, near: 9.8 + big * 1.3, fov: 30, ahead: 0.2 - big * 0.3, up: 0.1 + big * 0.2 }), near * 0.9);
  },
  play(set, m) {
    const { x, pulse, tall } = m;
    travel(set.rig('gui-hoje'), track, x, m, { z: 0.15 + tall * 0.1 });
    PLAYERS.forEach((at, i) => {
      // Each work waits small and turned away. When he comes, it turns to the visitor and grows to its size.
      const k = i ? 1 : FIRST;
      const up = window(x, at - 2.3 * k, at + 2.5 * k, 1.1);
      const { root } = set.rig(`mundo${i}`);
      root.scale.setScalar(k * (0.8 + 0.2 * up + Math.sin(up * Math.PI) * 0.05 + up * pulse.kick * 0.006));
      root.rotation.y = (1 - up) * (x < at ? -0.55 : 0.55) + up * Math.sin(pulse.time * 0.7 + i) * 0.05;
    });
    // One plate for each of the other repositories.
    for (let i = 0; i < REPOS; i++) set.rig('placas').get(`placa${i}`).scale.set(1, 1, 1).multiplyScalar(Math.max(0.0001, ramp(x, 45 + i * 0.13, 45.4 + i * 0.13)));
    const cd = set.rig('cd').root;
    const here = window(x, 43.3, 46.1, 0.8);
    cd.rotation.y = lerp(-0.25, 0.12 + Math.sin(pulse.time * 0.9) * 0.08, here);
    cd.position.y = 1.8 + here * 0.18;
    cd.scale.setScalar(1 + here * 0.25);
  },
};
