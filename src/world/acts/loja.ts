import { INDEX, JOURNEY, TABLES } from '../../app/domain/journey.ts';
import type { Act } from '../world.ts';
import { clamp, ease, lerp, mixShots, ramp, side, travel, window } from './common.ts';

/** How many repositories there are in `content/crates.json`: each one has a drawer in the card index. */
export const REPOS = 22;
/** How high the tables are: over his shoulders, so that he never hides the works for long. */
export const BASE = 0.82;
/** The first table is the one of this very site, and it is bigger. */
export const FIRST = 1.2;
/** The object of each project on its table: at the right of the picture of the site. On a phone it comes to the front of it. */
export const WORK = { x: 1.92, z: -2.0, size: 0.68, tall: { x: 1.12, z: -1.66, size: 0.46 } } as const;
export const DRAWER = { columns: 6, rows: 4, w: 0.56, h: 0.4, z: -2.32 } as const;
/** From the middle of the front of the cabinet. */
export const drawerAt = (i: number): readonly [number, number] => [((i % DRAWER.columns) - (DRAWER.columns - 1) / 2) * DRAWER.w, 2.2 - Math.floor(i / DRAWER.columns) * DRAWER.h];

const { track } = JOURNEY.find((s) => s.id === 'loja')!;
const STOPS = [...TABLES, INDEX];

export const loja: Act = {
  length: track.length,
  camera({ x, tall }) {
    const at = STOPS.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
    const near = window(x, at - 2.4, at + 1.3, 0.9);
    const big = at === TABLES[0] ? 1 : 0;
    return mixShots(side(x, 0, tall, { height: 1.75 }), side(lerp(x, at - lerp(0.62, 0.2, tall), lerp(0.72, 0.9, tall)), 0, tall, { height: 1.95 + big * 0.35, wide: 8.9 + big * 1.4, near: 11.4 + big * 1.6, fov: 30, ahead: 0.1 * (1 - tall), up: 0.1 + big * 0.15 }), near * 0.92);
  },
  play(set, m) {
    const { x, pulse, tall } = m;
    travel(set.rig('gui-hoje'), track, x, m, { z: 0.15 + tall * 0.1 });
    TABLES.forEach((at, i) => {
      // Each work waits turned away. When he comes, it turns to the visitor and grows to its size.
      const k = i ? 1 : FIRST;
      const up = window(x, at - 2.5 * k, at + 2.6 * k, 1.1);
      const { root } = set.rig(`obra${i}`);
      root.position.set(at + lerp(WORK.x, WORK.tall.x, tall) * k, BASE * k, lerp(WORK.z, WORK.tall.z, tall));
      root.scale.setScalar(k * lerp(WORK.size, WORK.tall.size, tall) * (0.84 + 0.16 * up + Math.sin(up * Math.PI) * 0.05 + up * pulse.kick * 0.006));
      root.rotation.y = (1 - up) * (x < at ? -0.7 : 0.45) + up * (-0.1 + Math.sin(pulse.time * 0.7 + i) * 0.06);
    });
    // The drawers open one after the other, look around, and most of them go back: a few stay a little open.
    const index = set.rig('fichario');
    for (let i = 0; i < REPOS; i++) {
      const from = INDEX - 3.1 + ((i * 7) % REPOS) * 0.09;
      const open = ramp(x, from, from + 0.7) - ease(clamp((x - from - 1.1) / 0.8)) * (i % 3 ? 0.88 : 0.45);
      index.get(`gaveta${i}`).position.z = open * 0.42;
    }
  },
};
