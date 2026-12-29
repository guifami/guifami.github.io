import { FIRST, JOURNEY, PLAYERS } from '../../app/domain/journey.ts';
import type { Act } from '../world.ts';
import { lerp, mixShots, side, travel, window } from './common.ts';

const { track } = JOURNEY.find((s) => s.id === 'loja')!;

export const loja: Act = {
  length: track.length,
  camera({ x, tall }) {
    const at = PLAYERS.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
    const near = window(x, at - 1.5, at + 1.5, 0.9);
    // The first one is bigger, and has a sign above it.
    const big = at === PLAYERS[0] ? 1 : 0;
    return mixShots(side(x, 0, tall, { height: 1.65 }), side(lerp(x, at, 0.6), 0, tall, { height: 1.7 + big * 0.55, wide: 8.4 + big * 1.6, near: 9.6 + big * 1.3, fov: 30, ahead: 0.2 - big * 1.1, up: big * 0.25 }), near * 0.9);
  },
  play(set, m) {
    const { x, pulse, tall } = m;
    travel(set.rig('gui-hoje'), track, x, m, { z: 0.15 + tall * 0.1 });
    PLAYERS.forEach((at, i) => {
      // The pages stand up while he gets close, and lie down again when he leaves.
      const k = i ? 1 : FIRST;
      const up = window(x, at - 2.1 * k, at + 2.3 * k, 0.9);
      const spring = up < 1 ? up * (1 + Math.sin(up * Math.PI) * 0.16) : 1 + pulse.kick * 0.012;
      const book = set.rig(`mundo${i}`);
      book.visible = up > 0.004;
      book.root.scale.set(lerp(0.55, 1, Math.min(1, up * 1.6)) * k, Math.max(0.002, spring) * k, k);
      book.root.rotation.set((1 - up) * 1.1, (1 - up) * -0.8, 0);
      set.rig(`disco${i}`).root.rotation.y = -(pulse.time * 3.49 * up + x * 1.2);
    });
    const cd = set.rig('cd').root;
    const here = window(x, 43.3, 46.1, 0.8);
    cd.rotation.y = lerp(-0.25, 0.12 + Math.sin(pulse.time * 0.9) * 0.08, here);
    cd.position.y = 1.46 + here * 0.24;
    cd.scale.setScalar(1 + here * 0.25);
  },
};
